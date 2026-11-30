// 17-A 넓힌 중원: 27개 류파 모두 배울 곳, 관문 B·C·D·문파 시험
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, startEncounter, finishBattle, chooseTreasure, chooseReward, chooseEventOption, leaveEvent } from '../src/core/run.js';
import { EVENTS } from '../src/core/events.js';
import {
  GATES, TEACH, gateOpen, startGate, learnPool, teachableSchools, placeTestDone,
} from '../src/core/gates.js';
import { PLACES, ROADS, placeOpen, neighbors } from '../src/core/world.js';
import { SCHOOLS } from '../src/core/schools.js';
import { ENEMIES } from '../src/core/enemies.js';
import { CARDS } from '../src/core/cards.js';

const world = (o = {}) => createRun({ mode: 'world', seed: 7, cls: 'sword', ...o });
function clear(run, id) {
  for (let k = 0; k < 5 && !run.gatesDone.includes(id); k++) {
    assert.ok(startGate(run, id), `${id} ${run.day} ${JSON.stringify(gateOpen(run, id))}`);
    const b = startEncounter(run);
    b.phase = 'won';
    finishBattle(run, b);
    while (run.phase === 'treasure' || run.phase === 'reward') {
      if (run.phase === 'treasure') chooseTreasure(run, null);
      else chooseReward(run, null);
    }
    for (let j = 0; j < 10 && run.phase === 'event'; j++) {
      chooseEventOption(run, EVENTS[run.event.id].options.findIndex((o) => !o.disabled?.(run) && !o.needClue));
      leaveEvent(run);
    }
  }
  assert.ok(run.gatesDone.includes(id));
}

test('27개 류파가 모두 어딘가에서 배울 수 있고, 장소마다 계열이 맞음', () => {
  const taught = new Set(Object.values(TEACH).flat());
  for (const [key, list] of Object.entries(SCHOOLS)) for (const s of list) assert.ok(taught.has(s.id), `${key} ${s.id}`);
  for (const place of Object.keys(TEACH)) assert.ok(PLACES[place], place);
});

test('장소 20곳이 모두 이어지고, 관문 적·장소가 실제로 있음', () => {
  const seen = new Set(['inn']);
  const q = ['inn'];
  while (q.length) for (const n of neighbors(q.shift())) if (!seen.has(n)) { seen.add(n); q.push(n); }
  assert.equal(seen.size, Object.keys(PLACES).length);
  assert.ok(Object.keys(PLACES).length >= 20);
  for (const [a, b] of ROADS) assert.ok(PLACES[a] && PLACES[b]);
  for (const [id, g] of Object.entries(GATES)) {
    assert.ok(PLACES[g.place], `${id} place`);
    for (const st of g.steps) for (const e of st.pool ?? (st.enemy ? [st.enemy] : [])) assert.ok(ENEMIES[e], `${id} ${e}`);
    assert.equal((g.stepNames ?? []).length, g.steps.length, `${id} stepNames`);
  }
});

test('흑도 맹주의 인정 → 하오문 객잔, 흑도 희귀', () => {
  const run = world();
  run.place = 'heukdo';
  run.day = 10;
  assert.equal(placeOpen(run, 'haomunInn').ok, false);
  assert.ok(!learnPool(run, 'heukdo').some((id) => CARDS[id].rarity === 'rare'));
  clear(run, 'gangBoss');
  assert.equal(placeOpen(run, 'haomunInn').ok, true);
  assert.ok(placeTestDone(run, 'heukdo'));
  assert.ok(learnPool(run, 'heukdo').some((id) => CARDS[id].rarity === 'rare'));
});

test('소림 산문을 넘어야 소림 수련·배우기 (권사)', () => {
  const run = world({ cls: 'fist' });
  run.place = 'shaolin';
  assert.deepEqual(teachableSchools(run), []);
  clear(run, 'shaolinPath');
  assert.deepEqual(teachableSchools(run), ['sorim']);
});

test('독사방 길목: 정파 쪽이면 당가, 아니면 독곡', () => {
  const o = world({ cls: 'assassin' });
  o.place = 'snakePass';
  o.day = 25;
  o.faction = 'orthodox';
  clear(o, 'snakeGate');
  assert.ok(placeOpen(o, 'tang').ok && !placeOpen(o, 'valley').ok);
  const u = world({ cls: 'assassin' });
  u.place = 'snakePass';
  u.day = 25;
  u.learned = ['haomun'];
  clear(u, 'snakeGate');
  assert.ok(placeOpen(u, 'valley').ok && !placeOpen(u, 'tang').ok);
});

test('남궁은 비무대회 우승 초청장, 점창은 61일 뒤 남궁·당가 소개, 녹림 토벌은 무당도 엶', () => {
  const run = world();
  assert.equal(placeOpen(run, 'namgungHouse').ok, false);
  run.invites.push('namgung');
  assert.equal(placeOpen(run, 'namgungHouse').ok, true);
  run.day = 60;
  assert.equal(placeOpen(run, 'diancang').ok, false);
  run.day = 61;
  assert.equal(placeOpen(run, 'diancang').ok, true);
  const r = world();
  r.place = 'bandit';
  r.day = 15;
  clear(r, 'banditRaid');
  assert.equal(placeOpen(r, 'wudang').ok, true);
});

test('문파 시험을 넘으면 그곳 류파의 희귀까지 (맹세 전에도)', () => {
  const run = world();
  run.gates.push('huashan');
  run.place = 'huashan';
  assert.ok(!learnPool(run, 'hwasan').some((id) => CARDS[id].rarity === 'rare'));
  clear(run, 'hwasanTest');
  assert.ok(learnPool(run, 'hwasan').some((id) => CARDS[id].rarity === 'rare'));
});

test('사파·마교 편은 비영각 시험을 볼 수 없음', () => {
  const run = world();
  run.faction = 'demonic';
  assert.equal(gateOpen(run, 'allianceTest').open, false);
});

test('17-B 이야기·날짜 사건 배치: 모든 항목이 있는 사건·장소, 밀명은 41~70 안', async () => {
  const { WORLD_EVENTS } = await import('../src/core/world-events.js');
  for (const [id, w] of Object.entries(WORLD_EVENTS)) {
    assert.ok(EVENTS[id] && (EVENTS[id].story || EVENTS[id].dated), id);
    for (const p of w.place) assert.ok(PLACES[p], `${id} ${p}`);
  }
  const d = EVENTS.datedSoohaOrder.dated;
  assert.ok(d[0] >= 41 && d[1] <= 70);
  // 옛 판의 이야기 기연은 (전선의 한 칸인 혈영대 막사 말고) 모두 어딘가에 놓임
  for (const [id, ev] of Object.entries(EVENTS)) if ((ev.story || ev.dated) && id !== 'bloodCamp') assert.ok(WORLD_EVENTS[id], `${id} 장소 없음`);
});

test('17-B 그곳에 닿으면 이야기가 일어나고, 편이 다르면 안 일어남', async () => {
  const { travel } = await import('../src/core/travel.js');
  const run = world();
  run.day = 15; // 성도 흰 학의 귀빈 (14~22)
  run.place = 'inn';
  run.seenEvents.push('juno');
  run.rngCount = 0;
  let hit = false;
  for (let seed = 1; seed <= 20 && !hit; seed++) {
    const r = createRun({ mode: 'world', seed, cls: 'sword' });
    r.day = 15;
    r.seenEvents.push('juno');
    const res = travel(r, 'city');
    if (res.kind === 'story') {
      hit = true;
      assert.equal(r.event.id, 'datedCraneGuest');
    }
  }
  assert.ok(hit);
  const { worldStoryOpen } = await import('../src/core/run.js');
  const d = world();
  d.faction = 'demonic';
  d.day = 50;
  assert.equal(worldStoryOpen(d, 'datedSoohaOrder', 'alliance'), false);
  d.faction = null;
  assert.equal(worldStoryOpen(d, 'datedSoohaOrder', 'alliance'), true);
});

test('17-B 인연은 한 생에 상한 (진소하 정 편 3·그 밖 1, 연화·복이 1)', () => {
  const run = world();
  run.phase = 'event';
  for (let k = 0; k < 3; k++) {
    run.event = { id: 'sooha', result: null };
    const opt = EVENTS.sooha.options.findIndex((o) => String(o.effect).includes('addBond'));
    if (opt >= 0) chooseEventOption(run, opt);
  }
  assert.ok((run.bondsLife?.sooha ?? 0) <= 1, '무소속은 1');
  const o = world();
  o.faction = 'orthodox';
  o.bondsLife = { sooha: 2 };
  o.phase = 'event';
  o.event = { id: 'soohaCamp', result: null };
  const i = EVENTS.soohaCamp.options.findIndex((x) => String(x.effect).includes('addBond'));
  chooseEventOption(o, i);
  assert.equal(o.bondsLife.sooha, 3);
});

test('리뷰 17: 독사방을 넘거나 쫓겨나도 흑도로 빠져나옴, 초청장이면 남궁에서 점창으로', () => {
  const run = world();
  run.place = 'snakePass';
  run.day = 27;
  run.phase = 'place';
  const opts = travelOptionsOf(run);
  assert.ok(opts.heukdo, '흑도로 가는 길');
  const n = world();
  n.invites.push('namgung');
  n.day = 70;
  n.place = 'namgungHouse';
  assert.ok(travelOptionsOf(n).diancang, '남궁 → 점창');
});
import { travelOptions as _travelOptions } from '../src/core/travel.js';
function travelOptionsOf(run) {
  return Object.fromEntries(_travelOptions(run).filter((o) => o.open).map((o) => [o.to, o]));
}

test('리뷰 17: 그림을 빌려 쓰는 시험 고수는 회귀 지식이 따로', async () => {
  const { foresightFor } = await import('../src/core/run.js');
  const run = world();
  run.encounter = { enemyId: 'hwasanElder', tier: 'elite', scale: { hp: 1, strength: 0 } };
  run.phase = 'battle';
  const b = startEncounter(run);
  b.phase = 'won';
  finishBattle(run, b);
  assert.equal(foresightFor(run, 'hwasanElder'), 1);
  assert.equal(foresightFor(run, 'wudangElder'), 0);
  assert.equal(foresightFor(run, 'namgungHeir'), 0);
});

test('리뷰 17: 관문을 막 넘었으면 장소 이야기는 그 대사 뒤에 (startPlaceStory)', async () => {
  const { startPlaceStory } = await import('../src/core/run.js');
  const run = world();
  run.place = 'bandit';
  run.day = 55; // 선금 수레(44~52)가 지난 뒤
  run.gateProgress = { banditJoin: 2 };
  startGate(run, 'banditJoin');
  const b = startEncounter(run);
  b.phase = 'won';
  finishBattle(run, b);
  while (run.phase === 'treasure' || run.phase === 'reward') {
    if (run.phase === 'treasure') chooseTreasure(run, null);
    else chooseReward(run, null);
  }
  assert.equal(run.faction, 'unorthodox');
  assert.equal(run.phase, 'place', '맹세 대사 전에는 이야기 없음');
  run.gateJustDone = null; // 화면이 다 넘음 대사를 보여 줌
  assert.ok(startPlaceStory(run));
  assert.equal(run.event.id, 'soohaAmbush');
});
