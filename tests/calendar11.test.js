// 11-A 백 일 달력
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun, enterNode, availableNodes, leaveRest, restLong, canRestLong, beginNight, serializeRun, parseRun, leaveShop,
  chooseReward, advanceZone,
} from '../src/core/run.js';
import { DAY_LIMIT, NODE_DAYS, LONG_REST_DAYS } from '../src/core/calendar.js';

function enterType(run, type) {
  const n = availableNodes(run).find((x) => x.type === type) ?? availableNodes(run)[0];
  enterNode(run, n.id);
  return n;
}

test('판은 1일에 시작, 칸에 들어가면 그 칸의 날만큼 지남', () => {
  const run = createRun({ seed: 1 });
  assert.equal(run.day, 1);
  const n = enterType(run, 'battle');
  assert.equal(run.day, 1 + NODE_DAYS[n.type]);
});

test('100일이 되면 남은 칸을 건너뛰고 이 구역 두목 → 이기면 숨 한 번 고르고 그날 밤 (BUG-082 A안·BUG-081)', async () => {
  const { finishBattle, startEncounter, runFloor } = await import('../src/core/run.js').then(async (m) => ({ ...m, runFloor: (await import('../src/core/meta.js')).runFloor }));
  const run = createRun({ seed: 2 });
  run.phase = 'rest';
  run.day = DAY_LIMIT;
  leaveRest(run);
  assert.equal(run.phase, 'nightfall');
  assert.deepEqual(availableNodes(run), []);
  assert.ok(beginNight(run, null));
  assert.equal(run.phase, 'battle');
  assert.equal(run.zone, 0, '아직 그 구역');
  assert.equal(run.encounter.tier, 'boss');
  assert.equal(beginNight(run, null), false, '한 번만');
  const b = startEncounter(run);
  b.phase = 'won';
  finishBattle(run, b);
  while (run.phase === 'treasure' || run.phase === 'reward') {
    if (run.phase === 'treasure') run.phase = 'reward', run.reward = { cards: [] };
    chooseReward(run, null);
  }
  assert.equal(run.phase, 'zoneClear');
  run.hp = 20;
  advanceZone(run);
  assert.equal(run.phase, 'battle');
  assert.ok(run.encounter.final, '바로 그날 밤');
  assert.equal(run.hp, 20 + Math.ceil((run.maxHp - 20) * 0.5), '숨 고르기는 한 번');
  assert.equal(runFloor(run), 13, '오른 층은 1구역 두목까지');
});

test('99일이면 아직 지도, 두목 직후 100일이면 다음 구역 대신 그날 밤 (회복 한 번)', () => {
  const run = createRun({ seed: 3 });
  run.phase = 'shop';
  run.shop = { items: [] };
  run.day = DAY_LIMIT - 1;
  leaveShop(run);
  assert.equal(run.phase, 'map');
  run.phase = 'reward';
  run.reward = { cards: [] };
  run.pendingAdvance = true;
  run.day = DAY_LIMIT + 2;
  chooseReward(run, null);
  assert.equal(run.phase, 'zoneClear');
  run.hp = 20;
  advanceZone(run);
  assert.equal(run.phase, 'battle');
  assert.ok(run.encounter.final);
  assert.equal(run.hp, 45);
});

test('오래 머문다: 절반 회복 + 연마, 날이 더 감, 구역마다 한 번 (BUG-082)', async () => {
  const { restHealAmount, longRestHeal } = await import('../src/core/run.js');
  const run = createRun({ seed: 4 });
  run.phase = 'rest';
  run.hp = 30;
  const day = run.day;
  assert.ok(canRestLong(run));
  assert.equal(longRestHeal(run), Math.ceil(restHealAmount(run) / 2));
  const card = run.deck[0];
  assert.ok(restLong(run, card.uid));
  assert.equal(run.hp, 30 + longRestHeal(run));
  assert.ok(card.upgraded);
  assert.equal(run.day, day + LONG_REST_DAYS);
  run.phase = 'rest';
  assert.equal(canRestLong(run), false, '같은 구역 두 번째는 안 됨');
  const back = parseRun(serializeRun(run));
  assert.equal(canRestLong(back), false, '저장 뒤에도');
  run.zone = 1;
  assert.ok(canRestLong(run), '다음 구역에서는 다시');
  const full = createRun({ seed: 4 });
  full.phase = 'rest';
  assert.equal(canRestLong(full), false);
});

test('날짜는 저장·불러오기에 남고, 날짜 없는 옛 저장은 짐작', () => {
  const run = createRun({ seed: 5 });
  enterType(run, 'battle');
  const back = parseRun(serializeRun(run));
  assert.equal(back.day, run.day);
  const data = JSON.parse(serializeRun(run));
  delete data.day;
  data.zone = 1;
  const old = parseRun(JSON.stringify(data));
  assert.ok(old.day > 30 && old.day < 40, String(old.day));
  data.phase = 'nightfall';
  assert.ok(parseRun(JSON.stringify(data)), 'nightfall 저장도 이어짐');
});

test('11-B 날짜 사건: 창이 열리면 갈 수 있는 칸 하나가 금색 기연, 들어가면 그 사건, 창이 닫히면 원래 칸', async () => {
  const { EVENTS, EVENT_IDS } = await import('../src/core/events.js');
  EVENTS.__dated = { story: true, dated: [3, 6], zone: 0, route: 'orthodox', title: '시험', text: '', options: [{ label: 'a', effect: () => 'ok' }] };
  EVENT_IDS.push('__dated');
  try {
    const run = createRun({ seed: 7 });
    assert.ok(!run.map.rows.flat().some((n) => n.dated), '1일에는 아직');
    enterType(run, 'battle'); // 3일
    run.phase = 'shop';
    run.shop = { items: [] };
    leaveShop(run);
    const host = availableNodes(run).find((n) => n.dated === '__dated');
    assert.ok(host, '다음 칸 중 하나에 올라옴');
    assert.equal(host.type, 'event');
    // 창이 닫히면 원래대로
    run.day = 7;
    run.phase = 'shop';
    leaveShop(run);
    assert.ok(!availableNodes(run).some((n) => n.dated));
    // 다시 열고 들어가 봄
    run.day = 4;
    run.phase = 'shop';
    leaveShop(run);
    const h2 = availableNodes(run).find((n) => n.dated === '__dated');
    enterNode(run, h2.id);
    assert.equal(run.event.id, '__dated');
    assert.equal(run.phase, 'event');
  } finally {
    delete EVENTS.__dated;
    EVENT_IDS.splice(EVENT_IDS.indexOf('__dated'), 1);
  }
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

test('BUG-078·079: 날짜 사건은 운기조식을 차지하지 않고, 지도에 한 칸만 (무작위 길 300판)', async () => {
  const { EVENTS } = await import('../src/core/events.js');
  const { leaveEvent, chooseEventOption } = await import('../src/core/run.js');
  for (const faction of ['orthodox', 'unorthodox']) {
    for (let seed = 1; seed <= 150; seed++) {
      const run = createRun({ seed, faction });
      let k = seed;
      for (let step = 0; step < 40 && run.zone < 3; step++) {
        if (run.phase !== 'map') break;
        const avail = availableNodes(run);
        if (!avail.length) break;
        const row = avail[0].row;
        if (row === 5 || row === 11) assert.ok(avail.some((n) => n.type === 'rest'), `${faction} ${seed} ${row}층 휴식`);
        const marks = run.map.rows.flat().filter((n) => n.dated && !run.visited.includes(n.id));
        assert.ok(marks.every((n) => avail.includes(n)), `${faction} ${seed} 지나친 금색 칸`);
        assert.equal(new Set(marks.map((n) => n.dated)).size, marks.length, '같은 사건 두 칸');
        for (const n of marks) assert.notEqual(n.origType, 'rest');
        const pick = avail[(k = (k * 7 + 3) % 97) % avail.length];
        enterNode(run, pick.id);
        // 칸 내용은 바로 끝냄
        if (run.phase === 'battle' || run.phase === 'rest') { run.phase = 'rest'; leaveRest(run); }
        else if (run.phase === 'shop') leaveShop(run);
        else if (run.phase === 'event') { chooseEventOption(run, EVENTS[run.event.id].options.findIndex((o) => !o.disabled?.(run) && !o.needClue)); leaveEvent(run); }
        if (run.phase === 'nightfall') break;
      }
    }
  }
});
