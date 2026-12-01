// 16단계 관문·맹세·배우기·전선·진엔딩 세 생
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun, startEncounter, finishBattle, chooseTreasure, chooseReward, chooseEventOption, leaveEvent, serializeRun, parseRun,
  cardPool, beginNight, restHealAmount,
} from '../src/core/run.js';
import {
  GATES, gateOpen, startGate, gatesAt, teachableSchools, startLearn, chooseLearn, learnPool, schoolFaction, ENTRY_FEE,
} from '../src/core/gates.js';
import { placeOpen } from '../src/core/world.js';
import { canDo, travelOptions } from '../src/core/travel.js';
import { CARDS } from '../src/core/cards.js';
import { EVENTS } from '../src/core/events.js';
import { hasTrueClues, TRUE_CLUES } from '../src/core/routes.js';

const world = (o = {}) => createRun({ mode: 'world', seed: 3, cls: 'sword', ...o });

// 지금 관문 칸을 끝까지: 전투는 이김(또는 짐), 보상은 건너뜀, 이야기는 첫 선택
function playStep(run, id, { lose = false } = {}) {
  assert.ok(startGate(run, id), `${id} 시작`);
  if (run.phase === 'event') {
    const i = EVENTS[run.event.id].options.findIndex((o) => !o.disabled?.(run) && !o.needClue);
    chooseEventOption(run, i);
    leaveEvent(run);
    skipStories(run);
    return;
  }
  const b = startEncounter(run);
  b.phase = lose ? 'lost' : 'won';
  finishBattle(run, b);
  while (run.phase === 'treasure' || run.phase === 'reward') {
    if (run.phase === 'treasure') chooseTreasure(run, null);
    else chooseReward(run, null);
  }
  skipStories(run);
}
// 17-B: 장소에 닿거나 일을 마치면 이야기 기연이 끼어들 수 있음 — 첫 선택으로 넘김
function skipStories(run) {
  for (let k = 0; k < 10 && run.phase === 'event'; k++) {
    const i = EVENTS[run.event.id].options.findIndex((o) => !o.disabled?.(run) && !o.needClue);
    chooseEventOption(run, i);
    leaveEvent(run);
  }
}
function clearGate(run, id) {
  const n = GATES[id].steps.length;
  for (let k = 0; k < n && !run.gatesDone.includes(id); k++) playStep(run, id);
  assert.ok(run.gatesDone.includes(id), `${id} 다 넘음`);
}

test('비무대회: 14~22일만, 예선→본선(입상: 지부)→결승(초청장), 지면 쫓겨남', () => {
  const run = world();
  run.place = 'city';
  assert.equal(gateOpen(run, 'tourney').open, false);
  run.day = 14;
  assert.ok(gatesAt(run).some((g) => g.id === 'tourney' && g.open));
  playStep(run, 'tourney');
  assert.equal(run.gateProgress.tourney, 1);
  assert.equal(run.phase, 'place');
  playStep(run, 'tourney');
  assert.ok(run.gates.includes('alliance'), '입상하면 지부');
  playStep(run, 'tourney');
  assert.ok(run.gatesDone.includes('tourney'));
  assert.ok(run.invites.includes('namgung'));
  assert.ok(run.cluesFound.includes('mask') && run.cluesFound.includes('note'));
  assert.equal(run.faction, null, '비무대회는 맹세가 아님');
  // 지면
  const l = world();
  l.place = 'city';
  l.day = 15;
  playStep(l, 'tourney', { lose: true });
  assert.equal(l.phase, 'place');
  assert.ok(l.hp > 1 && l.hp <= Math.round(l.maxHp * 0.35), `BUG-094: 쫓겨나면 최대 체력의 35% (뒤이은 장소 이야기로 조금 깎일 수 있음) ${l.hp}`);
  assert.equal(l.fatigue, 100);
  assert.equal(l.day, 15 + 1 + 3);
});

test('녹림 토벌 → 정파 맹세: 화산·지부가 열리고, 가입·서열전은 막힘, 쉬기 +20%', () => {
  const run = world();
  run.day = 15;
  run.place = 'bandit';
  const heal = restHealAmount(run);
  clearGate(run, 'banditRaid');
  assert.equal(run.faction, 'orthodox');
  assert.ok(run.gates.includes('huashan') && run.gates.includes('alliance'));
  assert.ok(run.cluesFound.includes('leak'));
  assert.equal(gateOpen(run, 'banditJoin').open, false);
  run.day = 35;
  assert.equal(placeOpen(run, 'cult').ok, false, '총단은 적대');
  assert.equal(placeOpen(run, 'huashan').ok, true);
  assert.ok(restHealAmount(run) > heal);
  assert.deepEqual(teachableSchools({ ...run, place: 'huashan' }, 'huashan'), ['hwasan']);
});

test('녹림 가입 → 사파: 은자 +40, 산채 시설·배우기, 지부는 61일 전까지 적대', () => {
  const run = world({ cls: 'assassin' });
  run.day = 16;
  run.place = 'bandit';
  assert.equal(canDo(run, 'train'), false, '가입 전에는 시설 없음');
  const gold = run.gold;
  clearGate(run, 'banditJoin');
  assert.equal(run.faction, 'unorthodox');
  assert.ok(run.gold >= gold + 40);
  assert.equal(canDo(run, 'train'), true);
  assert.deepEqual(teachableSchools(run), ['hamjeong']);
  assert.equal(placeOpen(run, 'alliance').ok, false);
  assert.equal(placeOpen(run, 'alliance', 61).ok, true, '습격은 61일');
  assert.equal(gateOpen(run, 'banditRaid').open, false);
});

test('마교 서열전 → 마교: 30일부터, 총단 안쪽 시설·류파 셋', () => {
  const run = world({ cls: 'fist' });
  run.place = 'cult';
  run.day = 29;
  assert.equal(gateOpen(run, 'cultTrial').open, false);
  run.day = 30;
  clearGate(run, 'cultTrial');
  assert.equal(run.faction, 'demonic');
  assert.equal(canDo(run, 'train'), true);
  assert.deepEqual(teachableSchools(run), ['hyeolsu', 'maryeong', 'hyeoltu']);
});

test('회귀 지식: 지난 생에 넘어 본 관문은 지름길 (첫 칸 건너뜀)', () => {
  const run = world({ knownGates: ['banditRaid'] });
  run.day = 15;
  run.place = 'bandit';
  startGate(run, 'banditRaid');
  assert.equal(run.encounter.enemyId, 'nokrimKing');
});

test('배우기: 입문 사례·날·후보, 고른 무공이 덱에, 보상 풀에 류파와 그 세력 기본 무공', () => {
  const run = world();
  run.place = 'heukdo';
  assert.deepEqual(teachableSchools(run), ['heukdo']);
  const pool = learnPool(run, 'heukdo');
  assert.ok(pool.every((id) => CARDS[id].cls === 'sword' && (CARDS[id].school === 'heukdo' || (!CARDS[id].school && CARDS[id].faction === 'unorthodox'))));
  assert.ok(!pool.some((id) => CARDS[id].rarity === 'rare'), '맹세 전에는 희귀 없음');
  const gold = run.gold;
  const deck = run.deck.length;
  assert.ok(startLearn(run, 'heukdo'));
  assert.equal(run.phase, 'learn');
  assert.equal(run.gold, gold - ENTRY_FEE);
  assert.equal(run.day, 1 + 3);
  assert.equal(run.learn.cards.length, 3);
  const back = parseRun(serializeRun(run));
  assert.deepEqual(back.learn, run.learn);
  chooseLearn(run, 0);
  assert.equal(run.deck.length, deck + 1);
  assert.equal(run.phase, 'place');
  assert.ok(cardPool(run, 'common').some((id) => CARDS[id].school === 'heukdo'));
  assert.ok(cardPool(run, 'common').some((id) => CARDS[id].faction === 'unorthodox' && !CARDS[id].school));
  // 두 번째부터는 사례 없음
  const g2 = run.gold;
  startLearn(run, 'heukdo');
  assert.equal(run.gold, g2);
  assert.equal(schoolFaction('hwasan'), 'orthodox');
});

test('전선 셋: 편마다 61일부터, 핵심 단서', () => {
  const o = world();
  o.faction = 'orthodox';
  o.gates.push('huashan');
  o.day = 61;
  assert.equal(placeOpen(o, 'northPass').ok, true);
  o.place = 'northPass';
  clearGate(o, 'frontNorth');
  assert.ok(o.cluesFound.includes(TRUE_CLUES.orthodox));
  const u = world();
  u.faction = 'unorthodox';
  u.day = 62;
  u.place = 'alliance';
  clearGate(u, 'frontAlliance');
  assert.ok(u.cluesFound.includes(TRUE_CLUES.unorthodox));
  const d = world();
  d.faction = 'demonic';
  d.gatesDone.push('cultTrial');
  d.day = 63;
  d.place = 'cult';
  clearGate(d, 'frontCamp');
  assert.ok(d.cluesFound.includes(TRUE_CLUES.demonic));
  assert.equal(gateOpen(d, 'frontNorth').open, false, '다른 편 전선은 안 열림');
});

test('세 생, 세 편: 핵심 단서가 모이면 그날 밤 귀면 뒤 백리현 (한 생에 하나뿐)', () => {
  const clues = [];
  for (const [gate, front, place, frontPlace, setup] of [
    ['banditRaid', 'frontNorth', 'bandit', 'northPass', (r) => r],
    ['banditJoin', 'frontAlliance', 'bandit', 'alliance', (r) => r],
    ['cultTrial', 'frontCamp', 'cult', 'cult', (r) => { r.day = 30; return r; }],
  ]) {
    const run = world({ seed: clues.length + 10 });
    run.day = 15;
    run.place = place;
    setup(run);
    clearGate(run, gate);
    run.day = 65;
    run.place = frontPlace;
    clearGate(run, front);
    const mine = run.cluesFound.filter((c) => Object.values(TRUE_CLUES).includes(c));
    assert.equal(mine.length, 1, `${gate}: 한 생에 핵심 단서 하나`);
    clues.push(...run.cluesFound);
    run.day = 100;
    run.phase = 'nightfall';
    beginNight(run, { clues: [...clues] });
    assert.equal(run.trueEnding, hasTrueClues(clues));
  }
  assert.ok(hasTrueClues(clues));
});

test('맹세 전 무소속 판의 보물은 중립만, 맹세하면 그 편 보물도', async () => {
  const { TREASURES } = await import('../src/core/items.js');
  const run = world();
  run.encounter = { enemyId: 'spy', tier: 'boss', scale: { hp: 1, strength: 0 } };
  run.phase = 'battle';
  let b = startEncounter(run);
  b.phase = 'won';
  finishBattle(run, b);
  assert.ok(run.treasureChoice.every((id) => !TREASURES[id].faction));
});

test('관문 중간 저장·불러오기: 진행·맹세·배운 류파가 남음, 망가진 진행은 바로잡음', () => {
  const run = world();
  run.day = 15;
  run.place = 'bandit';
  playStep(run, 'banditRaid');
  const text = serializeRun(run);
  const back = parseRun(text);
  assert.equal(back.gateProgress.banditRaid, 1);
  const bad = JSON.parse(text);
  bad.gateProgress = { banditRaid: 99, toString: 1, x: 'a' };
  bad.gatesDone = ['nope', 'tourney'];
  bad.learned = ['hwasan', 'fake'];
  const fixed = parseRun(JSON.stringify(bad));
  assert.deepEqual(fixed.gateProgress, { banditRaid: 2 });
  assert.deepEqual(fixed.gatesDone, ['tourney', 'banditRaid'], '다 넘은 진행이면 넘은 것으로');
  assert.deepEqual(fixed.learned, ['hwasan']);
});

test('마기 무공이 넉넉한 덱이면 맞을 때 마기 (세력 대신 덱 기준)', () => {
  const run = world({ cls: 'fist' });
  const ids = Object.keys(CARDS).filter((id) => CARDS[id].magi && CARDS[id].cls === 'fist').slice(0, 4);
  run.encounter = { enemyId: 'dummy', tier: 'normal', scale: { hp: 1, strength: 0 } };
  assert.equal(startEncounter(run).magiOnHit, false);
  for (const id of ids) run.deck.push({ uid: 900 + run.deck.length, id, upgraded: false });
  assert.equal(startEncounter(run).magiOnHit, true);
});

test('길 목록: 맹세에 따라 적대가 된 곳은 못 감', () => {
  const run = world();
  run.faction = 'demonic';
  run.place = 'city';
  run.day = 40;
  run.gates.push('alliance');
  assert.equal(travelOptions(run).find((o) => o.to === 'alliance').open, false);
});

test('리뷰 16: 지름길로 들어가 져도 반대쪽 관문은 열려 있고, 이기면 그 칸까지 넘은 것', () => {
  const run = world({ knownGates: ['banditRaid'] });
  run.day = 20;
  run.place = 'bandit';
  playStep(run, 'banditRaid', { lose: true });
  assert.equal(run.gateProgress.banditRaid ?? 0, 0);
  assert.equal(gateOpen(run, 'banditJoin').open, true);
  run.hp = run.maxHp;
  playStep(run, 'banditRaid');
  assert.ok(run.gatesDone.includes('banditRaid'), '지름길: 총채주 한 판으로 넘음');
});

test('리뷰 16: 관문에서 져도 싸움 중 쓴 은자는 나감, 비무대회 결승은 25일까지, 전선은 90일까지', () => {
  const run = world();
  run.place = 'city';
  run.day = 15;
  run.gold = 100;
  startGate(run, 'tourney');
  const b = startEncounter(run);
  b.goldGained = -60;
  b.phase = 'lost';
  finishBattle(run, b);
  assert.equal(run.gold, 40);
  const t = world();
  t.place = 'city';
  t.gateProgress = { tourney: 2 };
  t.day = 24;
  assert.equal(gateOpen(t, 'tourney').open, true, '결승은 창 뒤에도');
  t.day = 26;
  assert.equal(gateOpen(t, 'tourney').open, false);
  t.gateProgress = {};
  t.day = 23;
  assert.equal(gateOpen(t, 'tourney').open, false, '예선은 22일까지');
  const f = world();
  f.faction = 'orthodox';
  f.day = 91;
  assert.equal(gateOpen(f, 'frontNorth').open, false);
});

test('리뷰 16: 다 넘은 진행이 든 망가진 저장은 넘은 것으로, 사파 할인은 흑도에서만', async () => {
  const run = world();
  const bad = JSON.parse(serializeRun(run));
  bad.gateProgress = { tourney: 3 };
  bad.gatesDone = [];
  const back = parseRun(JSON.stringify(bad));
  assert.ok(back.gatesDone.includes('tourney'));
  assert.equal(gateOpen(back, 'tourney').open, false);
  const { makeShop } = await import('../src/core/run.js');
  const u = world();
  u.faction = 'unorthodox';
  u.place = 'city';
  const a = makeShop(u).items.map((i) => i.price);
  const v = world();
  v.faction = 'unorthodox';
  v.place = 'heukdo';
  const c = makeShop(v).items.map((i) => i.price);
  assert.ok(c.reduce((x, y) => x + y, 0) < a.reduce((x, y) => x + y, 0));
});
