// qa-20261130-0100 티켓 (BUG-067~077) 규칙 확인
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBattle, startPlayerTurn, endPlayerTurn, runEnemyTurn, takeEvents,
} from '../src/core/battle.js';

test('BUG-067: 이벤트마다 그 순간의 체력·턴 — 연타는 한 타씩, 턴은 turnStart 에서', () => {
  const s = createBattle({ enemyId: 'dummyMulti', seed: 1, luck: false });
  startPlayerTurn(s);
  s.enemy.status.poison = 4;
  const hp0 = s.player.hp;
  const ehp0 = s.enemy.hp;
  takeEvents(s);
  endPlayerTurn(s);
  runEnemyTurn(s);
  const evs = takeEvents(s);
  const poison = evs.find((e) => e.type === 'damage' && e.target === 'enemy' && e.poison);
  assert.equal(poison.at.ehp, ehp0 - 4);
  assert.equal(poison.at.php, hp0, '독 피해 때는 아직 안 맞음');
  assert.equal(poison.at.turn, 1);
  const hits = evs.filter((e) => e.type === 'damage' && e.target === 'player');
  assert.ok(hits.length >= 2);
  for (let i = 1; i < hits.length; i++) assert.ok(hits[i].at.php < hits[i - 1].at.php, '한 타씩 줄어듦');
  assert.equal(hits[0].at.php, hp0 - hits[0].amount);
  for (const h of hits) assert.equal(h.at.turn, 1);
  const ts = evs.find((e) => e.type === 'turnStart');
  assert.equal(ts.at.turn, 2);
});

test('BUG-068: finishBattle 은 한 전투에 한 번만 (두 번째는 무시)', async () => {
  const { createRun, startEncounter, finishBattle } = await import('../src/core/run.js');
  const { startAmbush } = await import('../src/core/travel.js');
  const run = createRun({ seed: 3 });
  startAmbush(run, 'low');
  const b = startEncounter(run);
  b.phase = 'won';
  const gold = run.gold;
  finishBattle(run, b);
  const after = { phase: run.phase, gold: run.gold, battles: run.battlesWon };
  assert.equal(finishBattle(run, b), false);
  assert.deepEqual({ phase: run.phase, gold: run.gold, battles: run.battlesWon }, after);
  assert.ok(run.gold >= gold);
});

test('BUG-074: 전투 중 저장을 버리면 포기로 기록 (그 적에게 쓰러짐 아님)', async () => {
  const { createMeta, recordRunEnd } = await import('../src/core/meta.js');
  const { createRun } = await import('../src/core/run.js');
  const { wakeLines } = await import('../src/story/script.js');
  const meta = createMeta();
  const run = createRun({ seed: 1 });
  run.encounter = { enemyId: 'gwimyeon', tier: 'boss', final: true, scale: { hp: 1, strength: 0 } };
  run.phase = 'defeat';
  recordRunEnd(meta, run, { abandoned: true });
  assert.equal(meta.lastEnd, 'abandon');
  assert.equal(meta.lastDeath, null);
  assert.equal(meta.deaths, 1);
  const died = createMeta();
  recordRunEnd(died, run);
  assert.equal(died.lastDeath, 'gwimyeon');
  const a = JSON.stringify(wakeLines(5, meta));
  const d = JSON.stringify(wakeLines(5, died));
  assert.notEqual(a, d, '포기와 귀면에게 쓰러짐은 깨어난 대사가 다름');
});

test('BUG-073: parseRun 이 보상 물품·nextUid·removeCost 를 바로잡음', async () => {
  const R = await import('../src/core/run.js');
  const run = R.createRun({ seed: 5 });
  run.phase = 'reward';
  run.reward = { cards: [R.cardPool(run, 'common')[0]], item: 'nope' };
  const data = JSON.parse(R.serializeRun(run));
  delete data.nextUid;
  data.removeCost = 'free';
  data.deck[1].uid = data.deck[0].uid; // 겹친 번호
  const back = R.parseRun(JSON.stringify(data));
  assert.ok(back);
  assert.equal(back.reward.item, null);
  assert.equal(back.removeCost, R.REMOVE_COST_START);
  const uids = back.deck.map((c) => c.uid);
  assert.equal(new Set(uids).size, uids.length);
  assert.ok(uids.every(Number.isInteger));
  assert.ok(back.nextUid > Math.max(...uids));
  R.chooseReward(back, 0);
  assert.ok(Number.isInteger(back.deck.at(-1).uid));
  // 규칙 쪽 안전장치: 제거 비용이 숫자가 아니면 거부
  const shopRun = R.createRun({ seed: 6 });
  shopRun.phase = 'shop';
  shopRun.shop = { items: [], removed: false };
  shopRun.removeCost = 'free';
  shopRun.gold = 0;
  assert.equal(R.removeCard(shopRun, shopRun.deck[0].uid), false);
  assert.ok(Number.isFinite(shopRun.gold));
});

test('BUG-075·076: 귀면 반격 6·체력 270·2단계 상향, 백리현 반격 6', async () => {
  const { ENEMIES } = await import('../src/core/enemies.js');
  const g = ENEMIES.gwimyeon;
  assert.equal(g.maxHp, 270);
  assert.ok([...g.pattern, ...g.phase2.pattern].filter((a) => a.counter).every((a) => a.counter === 6));
  const p2 = Object.fromEntries(g.phase2.pattern.map((a) => [a.name, a]));
  assert.deepEqual([p2['혈영난무'].damage, p2['혈영난무'].hits, p2['귀면멸살'].damage, p2['혈인'].damage], [6, 5, 46, 17]);
  assert.ok(ENEMIES.baekri.pattern.filter((a) => a.counter).every((a) => a.counter === 6));
});
