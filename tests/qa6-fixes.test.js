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
  const { createRun, startEncounter, finishBattle, enterNode, availableNodes } = await import('../src/core/run.js');
  const run = createRun({ seed: 3 });
  enterNode(run, availableNodes(run)[0].id);
  const b = startEncounter(run);
  b.phase = 'won';
  const gold = run.gold;
  finishBattle(run, b);
  const after = { phase: run.phase, gold: run.gold, battles: run.battlesWon };
  assert.equal(finishBattle(run, b), false);
  assert.deepEqual({ phase: run.phase, gold: run.gold, battles: run.battlesWon }, after);
  assert.ok(run.gold >= gold);
});
