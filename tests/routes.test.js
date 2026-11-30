// 6-A: 세력 루트 공통 구조
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUTES, isFactionOpen } from '../src/core/routes.js';
import {
  createMeta, parseMeta, serializeMeta, recordRunEnd,
} from '../src/core/meta.js';
import {
  createRun, serializeRun, parseRun, startEncounter, finishBattle, restHealAmount, START_GOLD, cardPool,
} from '../src/core/run.js';
import { CARDS } from '../src/core/cards.js';
import { GATES, advanceGate } from '../src/core/gates.js';
import { openShop } from '../src/core/travel.js';

test('세력 해금: 정파는 처음부터, 사파는 1구역 돌파, 마교는 2구역 돌파 (내용이 준비된 루트만)', () => {
  const meta = createMeta();
  assert.ok(isFactionOpen(meta, 'orthodox'));
  const ready = { u: ROUTES.unorthodox.ready, d: ROUTES.demonic.ready };
  ROUTES.unorthodox.ready = true;
  ROUTES.demonic.ready = true;
  try {
    assert.equal(isFactionOpen(meta, 'unorthodox'), false);
    meta.clears.zone1 = 1;
    assert.ok(isFactionOpen(meta, 'unorthodox'));
    assert.equal(isFactionOpen(meta, 'demonic'), false);
    meta.clears.zone2 = 1;
    assert.ok(isFactionOpen(meta, 'demonic'));
  } finally {
    ROUTES.unorthodox.ready = ready.u;
    ROUTES.demonic.ready = ready.d;
  }
});

test('사파 맹세: 녹림 가입을 넘으면 은자 +40, 흑도 시전에서만 값 20% 할인', () => {
  const a = createRun({ seed: 5 });
  const b = createRun({ seed: 5 });
  assert.equal(a.gold, START_GOLD);
  // 녹림 가입 마지막 칸을 넘음 → 사파 맹세
  b.gateProgress.banditJoin = GATES.banditJoin.steps.length - 1;
  advanceGate(b, 'banditJoin');
  assert.equal(b.faction, 'unorthodox');
  assert.equal(b.gold, START_GOLD + 40);
  // 같은 시드라 같은 진열 → 값만 비교
  const shopAt = (place) => {
    const r1 = createRun({ seed: 5 });
    const r2 = createRun({ seed: 5, faction: 'unorthodox' });
    for (const r of [r1, r2]) { r.place = place; assert.ok(openShop(r)); }
    return [r1, r2];
  };
  const [x, y] = shopAt('heukdo');
  assert.equal(x.shop.items.length, y.shop.items.length);
  x.shop.items.forEach((it, i) => {
    assert.equal(y.shop.items[i].price, Math.max(1, Math.round(it.price * 0.8)));
  });
  const [p, q] = shopAt('city');
  p.shop.items.forEach((it, i) => assert.equal(q.shop.items[i].price, it.price));
});

test('마교 혈공: 이길 때마다 체력 6 회복 / 쉬기 회복: 정파 +20%, 다른 편은 30%', () => {
  const run = createRun({ seed: 6, faction: 'demonic' });
  assert.equal(restHealAmount(run), Math.ceil(run.maxHp * 0.3));
  assert.equal(restHealAmount(createRun({ seed: 6 })), Math.ceil(70 * 0.3));
  assert.equal(restHealAmount(createRun({ seed: 6, faction: 'orthodox' })), Math.ceil(70 * 0.3 * 1.2));
  run.encounter = { enemyId: 'dummy', tier: 'normal', scale: { hp: 1, strength: 0 } };
  run.phase = 'battle';
  const b = startEncounter(run);
  b.player.hp = 40;
  b.enemy.hp = 0;
  b.phase = 'won';
  finishBattle(run, b);
  assert.equal(run.hp, 46);
});

test('세력 기본 무공은 그 세력 류파에 입문해야 나옴 (맹세만으로는 아님)', () => {
  CARDS.__testOnly = { id: '__testOnly', name: '시험', type: 'attack', rarity: 'common', faction: 'demonic', cls: 'sword', cost: 1, damage: 1 };
  try {
    assert.ok(!cardPool(createRun({ seed: 1 }), 'common').includes('__testOnly'));
    assert.ok(!cardPool(createRun({ seed: 1, faction: 'demonic' }), 'common').includes('__testOnly'));
    const run = createRun({ seed: 1 });
    run.learned = ['cheonma'];
    assert.ok(cardPool(run, 'common').includes('__testOnly'));
  } finally {
    delete CARDS.__testOnly;
  }
});

test('세력은 판 저장에 남고, 맹세 전(무소속)은 null, 옛 v1 저장은 읽지 않음', () => {
  const run = createRun({ seed: 7, faction: 'unorthodox' });
  assert.equal(parseRun(serializeRun(run)).faction, 'unorthodox');
  assert.equal(parseRun(serializeRun(createRun({ seed: 7 }))).faction, null);
  const bad = JSON.parse(serializeRun(run));
  bad.faction = 'nope';
  assert.equal(parseRun(JSON.stringify(bad)).faction, null);
  const old = JSON.parse(serializeRun(run));
  old.v = 1;
  assert.equal(parseRun(JSON.stringify(old)), null);
});

test('세력별 기록 (판 수, 그날 밤을 넘긴 수) — 중원 지도 판 (리뷰 17)', () => {
  const meta = createMeta();
  const run = createRun({ seed: 8, faction: 'unorthodox' });
  run.phase = 'defeat';
  recordRunEnd(meta, run);
  const won = createRun({ seed: 9, faction: 'unorthodox' });
  won.phase = 'victory';
  recordRunEnd(meta, won);
  const back = parseMeta(serializeMeta(meta));
  assert.deepEqual(back.routeStats.unorthodox, { runs: 2, bestZone: 3, wins: 1 });
});
