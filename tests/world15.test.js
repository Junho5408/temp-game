// 15-B·C 중원 지도 판: 이동·수련·쉬기·저장·그날 밤
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun, serializeRun, parseRun, startEncounter, finishBattle, chooseReward, chooseTreasure, beginNight,
  leaveEvent, chooseEventOption, leaveShop,
} from '../src/core/run.js';
import {
  travel, travelOptions, train, trainMany, rest, openShop, scaleForDay, startAmbush, trainPreview,
} from '../src/core/travel.js';
import { PLACES, ROADS, neighbors, placeOpen, actOf } from '../src/core/world.js';
import { CARDS } from '../src/core/cards.js';
import * as battleMod from '../src/core/battle.js';
import { EVENTS } from '../src/core/events.js';

const world = (seed = 1, cls = 'sword') => createRun({ mode: 'world', seed, cls });

test('지도 데이터: 길 양 끝이 있는 장소, 모든 장소가 이어짐, 위치는 0~100', () => {
  for (const [a, b, d, r] of ROADS) {
    assert.ok(PLACES[a] && PLACES[b], `${a}-${b}`);
    assert.ok(Number.isInteger(d) && d >= 1);
    assert.ok(['low', 'mid', 'high'].includes(r));
  }
  const seen = new Set(['inn']);
  const q = ['inn'];
  while (q.length) for (const n of neighbors(q.shift())) if (!seen.has(n)) { seen.add(n); q.push(n); }
  assert.equal(seen.size, Object.keys(PLACES).length);
  for (const p of Object.values(PLACES)) assert.ok(p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100);
});

test('새 판: 무소속, 여인숙 1일, 무소속 기본 덱, 능력치 10', () => {
  const run = world(1, 'fist');
  assert.equal(run.faction, null);
  assert.equal(run.place, 'inn');
  assert.equal(run.phase, 'place');
  assert.equal(run.day, 1);
  assert.ok(run.deck.every((c) => CARDS[c.id].faction === 'orthodox' && CARDS[c.id].cls === 'fist'));
  assert.deepEqual(Object.values(run.stats), [10, 10, 10, 10, 10]);
});

test('관문 장소·날짜 창: 잠긴 곳은 못 감', () => {
  const run = world();
  run.place = 'city';
  const opts = Object.fromEntries(travelOptions(run).map((o) => [o.to, o]));
  assert.equal(opts.bandit.open, false);
  assert.equal(opts.village.open, false, '청운 마을은 10~22일');
  run.day = 12;
  assert.equal(placeOpen(run, 'village').ok, true);
  assert.equal(travel(run, 'bandit'), null);
});

test('이동: 날이 가고 장소가 바뀜, 길 위 사건 세 갈래가 모두 나옴', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const run = world(seed);
    const r = travel(run, 'city');
    assert.equal(run.day, 3);
    assert.equal(run.place, 'city');
    kinds.add(r.kind);
    if (r.kind === 'ambush') {
      assert.equal(run.phase, 'battle');
      assert.ok(run.encounter.road);
    }
    if (r.kind === 'event') assert.ok(EVENTS[run.event.id] && !EVENTS[run.event.id].story);
  }
  assert.deepEqual([...kinds].sort(), ['ambush', 'arrive', 'event']);
});

test('습격 전투를 이기면 보상 뒤 그 장소로, 보상 무공은 무소속 기본 풀', () => {
  const run = world(3);
  run.place = 'city';
  startAmbush(run, 'high');
  const b = startEncounter(run);
  b.phase = 'won';
  finishBattle(run, b);
  if (run.phase === 'treasure') chooseTreasure(run, null);
  assert.equal(run.phase, 'reward');
  for (const id of run.reward.cards) assert.ok(CARDS[id].faction === 'orthodox' && !CARDS[id].school && CARDS[id].cls === 'sword', id);
  chooseReward(run, 0);
  assert.equal(run.phase, 'place');
  assert.equal(run.place, 'city');
});

test('수련: 2일, 능력치·피로, 연속 보정, 근골은 최대 체력, 상한', () => {
  const run = world();
  const r = train(run, 'woodman');
  assert.ok(r);
  assert.equal(run.day, 3);
  assert.equal(run.stats.body, 14);
  assert.equal(run.stats.power, 12);
  assert.equal(run.maxHp, 78);
  assert.equal(run.fatigue, 18);
  if (run.phase === 'event') { run.phase = 'place'; run.event = null; }
  train(run, 'woodman');
  if (run.phase === 'event') { run.phase = 'place'; run.event = null; }
  assert.equal(trainPreview(run, 'woodman').streak, 3);
  run.stats.body = 25;
  assert.equal(trainPreview(run, 'woodman').capped, true, '하급은 25 까지');
  assert.equal(train(run, 'woodman'), null);
});

test('묶음 수련: 여러 번을 한 번에, 사건이 끼면 멈춤', () => {
  let stopped = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const run = world(seed);
    const r = trainMany(run, 'zazen', 3);
    assert.ok(r.sessions >= 1 && r.sessions <= 3);
    if (r.interrupted) {
      stopped += 1;
      assert.equal(run.phase, 'event');
    } else if (run.phase === 'place') assert.equal(r.sessions, 3);
    else {
      assert.equal(run.phase, 'event', '이야기 기연이 끼어듦 (17-B)');
      stopped += 1;
    }
  }
  assert.ok(stopped > 0);
});

test('쉬기: 1일, 피로·체력 회복, 은자, 노숙, 복습(연마)', () => {
  const run = world();
  run.fatigue = 60;
  run.hp = 40;
  const gold = run.gold;
  const card = run.deck[0];
  const r = rest(run, { upgradeUid: card.uid });
  assert.equal(run.day, 2);
  assert.equal(run.fatigue, 20);
  assert.equal(run.hp, 40 + 21);
  assert.equal(run.gold, gold - 2);
  assert.ok(card.upgraded);
  assert.equal(r.upgraded, card.id);
  run.gold = 0;
  run.fatigue = 60;
  assert.equal(rest(run), null, '은자가 없으면 여인숙은 못 씀');
  rest(run, { rough: true });
  assert.equal(run.fatigue, 35);
});

test('객잔: 날이 가지 않고, 나오면 장소로', () => {
  const run = world();
  assert.equal(openShop(run), false, '여인숙엔 객잔 없음');
  run.place = 'city';
  assert.ok(openShop(run));
  assert.equal(run.phase, 'shop');
  leaveShop(run);
  assert.equal(run.phase, 'place');
  assert.equal(run.day, 1);
});

test('100일이면 어디에 있든 그날 밤 (청운객잔)', () => {
  const run = world();
  run.day = 99;
  travel(run, 'city');
  assert.equal(run.phase, 'nightfall');
  assert.ok(beginNight(run, null));
  assert.equal(run.phase, 'battle');
  assert.ok(run.encounter.final);
  assert.equal(run.place, 'village');
});

test('저장 v2: 불러오면 같은 판, 망가진 값은 바로잡거나 버림, 옛 v1 은 읽지 않음', () => {
  const run = world(7);
  train(run, 'woodman');
  if (run.phase === 'event') { chooseEventOption(run, 0); leaveEvent(run); }
  const text = serializeRun(run);
  assert.equal(JSON.parse(text).v, 2);
  const back = parseRun(text);
  assert.deepEqual(back.stats, run.stats);
  assert.equal(back.place, run.place);
  assert.equal(back.rng(), run.rng());
  const bad = JSON.parse(text);
  bad.place = 'toString';
  assert.equal(parseRun(JSON.stringify(bad)), null);
  const odd = JSON.parse(text);
  odd.stats = { body: 'x' };
  odd.fatigue = -3;
  odd.gates = ['bandit', 'nowhere', 5];
  const fixed = parseRun(JSON.stringify(odd));
  assert.equal(fixed.stats.body, 10);
  assert.deepEqual(fixed.gates, ['bandit']);
  const old = JSON.parse(text);
  old.v = 1;
  assert.equal(parseRun(JSON.stringify(old)), null);
});

test('적 세기는 날짜로, 막(幕)은 41·71일에 바뀜', () => {
  assert.deepEqual(scaleForDay(1, 'normal'), { hp: 1, strength: 0 });
  assert.ok(scaleForDay(70, 'normal').hp > scaleForDay(45, 'normal').hp, '막 안에서는 날이 갈수록 셈');
  assert.deepEqual(scaleForDay(50, 'boss'), { hp: 1, strength: 0 });
  assert.deepEqual([actOf(41), actOf(42), actOf(71), actOf(72)], [0, 1, 1, 2]);
});

test('무작위 정책으로 1일부터 그날 밤까지 막힘 없이 돎 (40판)', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const run = world(seed, ['sword', 'fist', 'assassin'][seed % 3]);
    let k = seed;
    for (let step = 0; step < 300 && run.phase !== 'nightfall'; step++) {
      const pick = (k = (k * 13 + 7) % 101);
      if (run.phase === 'place') {
        const opts = travelOptions(run).filter((o) => o.open);
        if (pick % 3 === 0 && opts.length) travel(run, opts[pick % opts.length].to);
        else if (pick % 3 === 1 && PLACES[run.place].train) { if (!trainMany(run, PLACES[run.place].train[pick % PLACES[run.place].train.length].id, 2)) rest(run, { rough: true }); }
        else if (PLACES[run.place].facilities?.includes('rest')) rest(run, { rough: true });
        else travel(run, opts[0].to);
      } else if (run.phase === 'battle') {
        const b = startEncounter(run);
        b.phase = 'won';
        finishBattle(run, b);
      } else if (run.phase === 'treasure') chooseTreasure(run, null);
      else if (run.phase === 'reward') chooseReward(run, null);
      else if (run.phase === 'event') {
        const i = EVENTS[run.event.id].options.findIndex((o) => !o.disabled?.(run) && !o.needClue);
        chooseEventOption(run, i);
        leaveEvent(run);
      } else if (run.phase === 'shop') leaveShop(run);
      assert.ok(['place', 'battle', 'treasure', 'reward', 'event', 'shop', 'nightfall'].includes(run.phase), `${seed} ${run.phase}`);
      assert.ok(parseRun(serializeRun(run)), `${seed} 저장`);
    }
    assert.equal(run.phase, 'nightfall', `${seed} day ${run.day}`);
  }
});

test('리뷰 15: 청운 마을 창은 도착일, 그날 밤은 100일, 지친 몸 습격, 노숙 습격', () => {
  const run = world();
  run.place = 'city';
  run.day = 8; // 2일 길 → 10일 도착
  assert.equal(travelOptions(run).find((o) => o.to === 'village').open, true);
  run.day = 21; // 23일 도착
  assert.equal(travelOptions(run).find((o) => o.to === 'village').open, false);
  const n = world();
  n.day = 99;
  train(n, 'woodman');
  if (n.phase === 'nightfall') beginNight(n, null);
  assert.equal(n.day, 100);
  const t = world(4);
  t.fatigue = 70;
  startAmbush(t, 'low');
  const b = startEncounter(t);
  b.player.status.evasion = 0;
  const { startPlayerTurn } = battleMod;
  startPlayerTurn(b);
  assert.equal(b.player.energy, 2, '피로 60 이상 습격: 첫 턴 내공 -1');
  let ambushed = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const r = world(seed);
    if (rest(r, { rough: true }).ambush) {
      ambushed += 1;
      assert.equal(r.phase, 'battle');
    }
  }
  assert.ok(ambushed > 0 && ambushed < 25, String(ambushed));
});

test('리뷰 15: 객잔 진열에 빈 무공이 없고, 두목 보상도 무공이 나옴', async () => {
  const { makeShop, cardPool } = await import('../src/core/run.js');
  for (const cls of ['sword', 'fist', 'assassin']) {
    const run = world(5, cls);
    run.place = 'city';
    const shop = makeShop(run);
    assert.ok(shop.items.every((it) => it.id && (it.kind !== 'card' || CARDS[it.id])));
    assert.ok(cardPool(run, 'rare').length > 0);
    run.encounter = { enemyId: 'spy', tier: 'boss', scale: { hp: 1, strength: 0 } };
    run.phase = 'battle';
    const b = startEncounter(run);
    b.phase = 'won';
    finishBattle(run, b);
    if (run.phase === 'treasure') chooseTreasure(run, null);
    assert.ok(run.reward.cards.length > 0);
  }
});

test('리뷰 15: 내력 35 — 이 전투 첫 심법 유지 카드만 내공 -1', async () => {
  const { createStats, statBonusFx } = await import('../src/core/stats.js');
  const { createBattle, startPlayerTurn, playCard, cardCost } = battleMod;
  const powerId = Object.keys(CARDS).find((id) => CARDS[id].power && CARDS[id].cost >= 1);
  const s = createBattle({ enemyId: 'dummy', seed: 1, bonusFx: statBonusFx(createStats({ qi: 35 })) });
  startPlayerTurn(s);
  s.hand = [{ uid: 900, id: powerId, upgraded: false }, { uid: 901, id: powerId, upgraded: false }];
  s.player.energy = 9;
  const c = CARDS[powerId];
  assert.equal(cardCost(s, c), c.cost - 1);
  playCard(s, 900);
  assert.equal(s.player.energy, 9 - (c.cost - 1));
  assert.equal(cardCost(s, c), c.cost);
});
