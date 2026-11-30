// 17-A 넓힌 중원: 27개 류파 모두 배울 곳, 관문 B·C·D·문파 시험
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, startEncounter, finishBattle, chooseTreasure, chooseReward } from '../src/core/run.js';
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
