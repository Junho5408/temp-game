// 11-A 백 일 달력
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun, beginNight, serializeRun, parseRun, leaveShop,
} from '../src/core/run.js';
import { DAY_LIMIT } from '../src/core/calendar.js';
import { travelOptions, travel } from '../src/core/travel.js';
import { runFloor } from '../src/core/meta.js';

// 17-D: 옛 3구역 지도 판(칸마다 날·오래 머문다·금색 칸)은 지움 — 날은 이동·수련·배우기·쉬기에 씀

test('판은 1일에 시작, 길을 가면 그 길의 날만큼 지남', () => {
  const run = createRun({ seed: 1 });
  assert.equal(run.day, 1);
  const opt = travelOptions(run).find((o) => o.open);
  assert.ok(opt);
  travel(run, opt.to);
  assert.equal(run.day, 1 + opt.days);
});

test('99일이면 아직 장소, 100일이면 어디에 있든 그날 밤 (한 번만, 39층)', () => {
  const run = createRun({ seed: 3 });
  run.phase = 'shop';
  run.shop = { items: [] };
  run.day = DAY_LIMIT - 1;
  leaveShop(run);
  assert.notEqual(run.phase, 'nightfall');
  run.phase = 'shop';
  run.shop = { items: [] };
  run.day = DAY_LIMIT + 2;
  leaveShop(run);
  assert.equal(run.phase, 'nightfall');
  assert.ok(beginNight(run, null));
  assert.equal(run.phase, 'battle');
  assert.ok(run.encounter.final, '그날 밤 최종 결전');
  assert.equal(run.day, DAY_LIMIT, '100일을 넘겨도 그날 밤은 100일');
  assert.equal(beginNight(run, null), false, '한 번만');
  assert.equal(runFloor(run), 39);
});

test('날짜는 저장·불러오기에 남고, 날짜가 없거나 너무 크면 바로잡음', () => {
  const run = createRun({ seed: 5 });
  travel(run, travelOptions(run).find((o) => o.open).to);
  const back = parseRun(serializeRun(run));
  assert.equal(back.day, run.day);
  const data = JSON.parse(serializeRun(run));
  delete data.day;
  assert.equal(parseRun(JSON.stringify(data)).day, 1);
  data.day = 1e9;
  data.phase = 'place';
  const late = parseRun(JSON.stringify(data));
  assert.ok(late.day <= DAY_LIMIT + 10);
  assert.equal(late.phase, 'nightfall', '100일이 지난 저장은 그날 밤으로');
  data.day = 50;
  data.phase = 'nightfall';
  assert.ok(parseRun(JSON.stringify(data)), 'nightfall 저장도 이어짐');
});

test('11-C 회귀 지식: 싸워 본 고수·두목은 그다음 수까지, 나를 죽인 적은 허초도 안 속음', async () => {
  const { startEncounter, finishBattle, foresightFor } = await import('../src/core/run.js');
  const { foresightPreview, createBattle } = await import('../src/core/battle.js');
  const { ENEMIES } = await import('../src/core/enemies.js');
  const run = createRun({ seed: 11 });
  run.encounter = { enemyId: 'spy', tier: 'boss', scale: { hp: 1, strength: 0 } };
  run.phase = 'battle';
  assert.equal(foresightFor(run, 'spy'), 0);
  const b = startEncounter(run);
  assert.equal(foresightPreview(b), null);
  b.phase = 'won';
  finishBattle(run, b);
  assert.ok(run.knownFoes.includes(ENEMIES.spy.art), '싸우고 나면 기억');
  // 다음 생: knownFoes 로 시작
  const next = createRun({ seed: 12, knownFoes: run.knownFoes, nemesis: ENEMIES.gwimyeon.art });
  assert.equal(foresightFor(next, 'spy'), 1);
  assert.equal(foresightFor(next, 'gwimyeon'), 2);
  assert.equal(foresightFor(next, 'ironFist'), 0, '일반 적은 아님');
  const s = createBattle({ enemyId: 'spy', seed: 1, foresight: 1 });
  const f = foresightPreview(s);
  assert.equal(f.name, ENEMIES.spy.pattern[1].name);
  // 나를 죽인 적: 허초 없음
  const g = createBattle({ enemyId: 'gwimyeon', seed: 3, foresight: 2 });
  for (let i = 0; i < 30; i++) {
    g.enemy.patternIndex = i % g.enemy.pattern.length;
    g.enemy.intent = g.enemy.pattern[g.enemy.patternIndex];
  }
  const { learnAll, createMeta, parseMeta, serializeMeta } = await import('../src/core/meta.js');
  const meta = createMeta();
  assert.ok(learnAll(meta, 'foes', ['boss-spy']));
  assert.equal(learnAll(meta, 'foes', ['boss-spy']), false);
  learnAll(meta, 'dated', ['x']);
  const back = parseMeta(serializeMeta(meta));
  assert.deepEqual([back.foes, back.dated], [['boss-spy'], ['x']]);
});

test('11-C 허초: foresight 2 면 다음 의도가 숨지 않음', async () => {
  const { createBattle, startPlayerTurn, endPlayerTurn, runEnemyTurn } = await import('../src/core/battle.js');
  let hidden = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = createBattle({ enemyId: 'gwimyeon', seed, foresight: 2 });
    startPlayerTurn(s);
    s.hand = [];
    endPlayerTurn(s);
    runEnemyTurn(s);
    if (s.enemy.intentHidden) hidden++;
  }
  assert.equal(hidden, 0);
});
