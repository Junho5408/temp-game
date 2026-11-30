import { TREASURES } from '../src/core/items.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun, startEncounter, finishBattle, chooseReward, makeShop, pickEvent, toMap,
  buyCard, removeCard, leaveShop, chooseEventOption, leaveEvent, chooseTreasure,
  beginNight, serializeRun, parseRun,
  START_GOLD,
} from '../src/core/run.js';
import { startAmbush, travelOptions, travel } from '../src/core/travel.js';
import { DAY_LIMIT } from '../src/core/calendar.js';
import {
  startPlayerTurn, playCard, endPlayerTurn, runEnemyTurn, intentPreview,
} from '../src/core/battle.js';
import { cardStats } from '../src/core/cards.js';
import { EVENTS } from '../src/core/events.js';

// ── 진행 (17-D: 옛 3구역 갈림길 지도 판은 지움 — 판은 언제나 중원 지도 판) ─────────────────────────
test('새 판: 시작 덱 10장, 은자, 운봉 여인숙에서 출발', () => {
  const run = createRun({ seed: 3 });
  assert.equal(run.mode, 'world');
  assert.equal(run.deck.length, 10);
  assert.equal(run.gold, START_GOLD);
  assert.equal(run.place, 'inn');
  assert.equal(run.phase, 'place');
  assert.equal(run.faction, null);
});

function autoBattle(battle) {
  startPlayerTurn(battle);
  let guard = 0;
  while (battle.phase === 'player' && guard++ < 200) {
    const attacking = intentPreview(battle).damage > 0;
    let played = true;
    while (played && battle.phase === 'player') {
      played = false;
      const order = [...battle.hand].sort((a, b) => score(b, attacking) - score(a, attacking));
      for (const c of order) {
        if (playCard(battle, c.uid)) { played = true; break; }
      }
    }
    if (battle.phase !== 'player') break;
    endPlayerTurn(battle);
    runEnemyTurn(battle);
  }
}

function score(card, attacking) {
  const c = cardStats(card);
  const v = (c.damage ?? 0) * (c.hits ?? 1) + (c.strength ?? 0) * 6 + (c.draw ?? 0) * 3 + (c.energy ?? 0) * 8
    + (c.weak ?? 0) * (attacking ? 4 : 1.5) + (c.vulnerable ?? 0) * 3
    + (c.evasion ?? 0) * (attacking ? 3 : 0.5) + (c.point ?? 0) * 0.7 + (c.insight ?? 0) * 6;
  return v / Math.max(1, c.cost);
}

test('전투 승리 → 은자와 비급 3장 보상 → 고르면 덱에 추가', () => {
  const run = createRun({ seed: 5 });
  startAmbush(run);
  const battle = startEncounter(run);
  autoBattle(battle);
  assert.equal(battle.phase, 'won');
  const goldBefore = run.gold;
  finishBattle(run, battle);
  assert.equal(run.phase, 'reward');
  assert.ok(run.gold > goldBefore);
  assert.equal(run.reward.cards.length, 3);
  assert.equal(new Set(run.reward.cards).size, 3);
  chooseReward(run, 0);
  assert.equal(run.deck.length, 11);
  assert.ok(['place', 'event'].includes(run.phase), run.phase); // 그 장소로 (이야기가 있으면 바로 기연)
  assert.equal(run.hp, battle.player.hp); // 체력 유지
});

test('보상 건너뛰기', () => {
  const run = createRun({ seed: 5 });
  startAmbush(run);
  const battle = startEncounter(run);
  autoBattle(battle);
  finishBattle(run, battle);
  chooseReward(run, null);
  assert.equal(run.deck.length, 10);
});

function forceShop(run) {
  run.shop = makeShop(run);
  run.phase = 'shop';
}

test('객잔: 은자가 있으면 구매, 부족하면 실패, 제거는 한 번만 + 비용 증가', () => {
  const run = createRun({ seed: 9 });
  forceShop(run);
  assert.equal(run.phase, 'shop');
  assert.equal(run.shop.items.length, 8); // 무공 5 + 행낭 물품 2 + 보물 1
  assert.deepEqual(run.shop.items.map((it) => it.kind), ['card', 'card', 'card', 'card', 'card', 'item', 'item', 'treasure']);
  run.gold = 1000;
  assert.ok(buyCard(run, 0));
  assert.equal(buyCard(run, 0), false); // 이미 팔림
  assert.equal(run.deck.length, 11);
  const cost = run.removeCost;
  assert.ok(removeCard(run, run.deck[0].uid));
  assert.equal(run.deck.length, 10);
  assert.equal(run.removeCost, cost + 25);
  assert.equal(removeCard(run, run.deck[0].uid), false);
  run.gold = 0;
  assert.equal(buyCard(run, 1), false);
  assert.ok(leaveShop(run));
  assert.ok(['place', 'event'].includes(run.phase), run.phase);
});

test('기연: 모든 선택지가 오류 없이 결과를 돌려줌', () => {
  for (const [id, ev] of Object.entries(EVENTS)) {
    ev.options.forEach((_, i) => {
      const run = createRun({ seed: 11 + i, knownClues: ev.options[i].needClue ? [ev.options[i].needClue] : [] });
      run.gold = 100;
      run.phase = 'event';
      run.event = { id, result: null };
      const text = chooseEventOption(run, i);
      assert.ok(typeof text === 'string' && text.length > 0, `${id}/${i}`);
      assert.ok(run.hp >= 1);
      assert.ok(leaveEvent(run));
    });
  }
});

test('기연: 은자가 부족하면 해당 선택지 불가', () => {
  const run = createRun({ seed: 2 });
  run.gold = 0;
  run.phase = 'event';
  run.event = { id: 'herbSeller', result: null };
  assert.equal(chooseEventOption(run, 0), null);
});

// ── 3-C: 이야기 기연 · 단서 ─────────────────────────
test('길 위·수련 중의 기연은 일반 기연만 (이야기 기연·날짜 사건은 장소에서)', () => {
  const run = createRun({ seed: 6 });
  for (let i = 0; i < 200; i++) {
    const id = pickEvent(run);
    assert.ok(EVENTS[id], id);
    assert.ok(!EVENTS[id].story && !EVENTS[id].dated, id);
  }
});

test('흰 옷의 사내를 쫓으면 단서 envoy', () => {
  const run = createRun({ seed: 7 });
  run.phase = 'event';
  run.event = { id: 'sooha', result: null };
  chooseEventOption(run, 0);
  assert.deepEqual(run.cluesFound, ['envoy']);
});

test('복면객 무명을 쓰러뜨리면 단서 mask', () => {
  const run = createRun({ seed: 8 });
  run.encounter = { enemyId: 'masked', tier: 'elite', scale: { hp: 1, strength: 0 } };
  run.phase = 'battle';
  const b = startEncounter(run);
  b.enemy.hp = 0;
  b.phase = 'won';
  finishBattle(run, b);
  assert.deepEqual(run.cluesFound, ['mask']);
});

// ── 관문 두목 · 그날 밤 · 판 저장 ─────────────────────────
test('두목을 이기면 보물(두목 보물 하나 포함) → 무공 → 그 장소로', () => {
  const run = createRun({ seed: 12 });
  run.encounter = { enemyId: 'spy', tier: 'boss', scale: { hp: 1, strength: 0 } };
  run.phase = 'battle';
  const b = startEncounter(run);
  b.player.hp = 30;
  b.enemy.hp = 0;
  b.phase = 'won';
  finishBattle(run, b);
  assert.equal(run.phase, 'treasure');
  assert.equal(TREASURES[run.treasureChoice[0]].rarity, 'boss');
  chooseTreasure(run, 0);
  assert.equal(run.phase, 'reward');
  chooseReward(run, 0);
  assert.ok(['place', 'event'].includes(run.phase), run.phase);
  assert.equal(run.hp, 30);
});

test('100일이면 그날 밤 최종 결전 (귀면), 이기면 승리', () => {
  const run = createRun({ seed: 14 });
  run.day = DAY_LIMIT;
  toMap(run);
  assert.equal(run.phase, 'nightfall');
  assert.ok(beginNight(run));
  assert.equal(run.phase, 'battle');
  assert.equal(run.encounter.enemyId, 'gwimyeon');
  const b = startEncounter(run);
  b.enemy.hp = 0;
  b.phase = 'won';
  finishBattle(run, b);
  assert.equal(run.phase, 'victory');
  assert.ok(run.cluesFound.includes('sender'));
});

test('판 저장 → 불러오기: 상태와 난수 흐름이 그대로 이어짐', () => {
  const a = createRun({ seed: 21, extraCards: ['flash'] });
  const opt = travelOptions(a).find((o) => o.open);
  travel(a, opt.to);
  a.gold = 77;
  const text = serializeRun(a);
  const b = parseRun(text);
  assert.ok(b);
  assert.equal(b.gold, 77);
  assert.deepEqual(b.deck, a.deck);
  assert.equal(b.place, a.place);
  assert.equal(b.day, a.day);
  assert.equal(b.phase, a.phase);
  assert.equal(b.rng(), a.rng()); // 같은 다음 난수
  assert.equal(parseRun('망가진 저장'), null);
  assert.equal(parseRun(JSON.stringify({ v: 999 })), null);
  // 옛 3구역 지도 판(v1) 저장은 이어갈 수 없음 (17-D)
  const { v, ...rest } = JSON.parse(text);
  assert.equal(parseRun(JSON.stringify({ ...rest, v: 1 })), null);
});
