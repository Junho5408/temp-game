// 6-B: 사파 루트
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBattle, startPlayerTurn, playCard, cardPreviewDamage,
} from '../src/core/battle.js';
import { cardStats, CARDS } from '../src/core/cards.js';
import { ENEMIES } from '../src/core/enemies.js';
import { ROUTES } from '../src/core/routes.js';
import {
  createRun, startEncounter, finishBattle, chooseEventOption, cardPool, worldStoryOpen,
} from '../src/core/run.js';
import { startGate } from '../src/core/gates.js';

function battle(opts = {}) {
  const s = createBattle({ enemyId: 'dummy', seed: 1, luck: false, ...opts });
  startPlayerTurn(s);
  return s;
}
const hand = (s, ids) => { s.hand = ids.map((id, i) => ({ uid: 900 + i, id, upgraded: false })); s.player.energy = 9; };

test('독 바른 칼: 맞으면 중독, 모래 뿌리기: 심법으로 흐트러짐', () => {
  const s = battle();
  hand(s, ['venomBlade', 'sandThrow']);
  playCard(s, 900);
  assert.equal(s.enemy.status.poison, 2);
  playCard(s, 901);
  assert.equal(s.enemy.status.weak, 1);
});

test('비열한 일격: 흐트러짐·중독·굳음이면 2배 (미리보기도 같게)', () => {
  const s = battle();
  hand(s, ['lowBlow', 'lowBlow']);
  const c = cardStats({ id: 'lowBlow' });
  assert.equal(cardPreviewDamage(s, c), 7); // 흑도 피해 +1 (BUG-058)
  let hp = s.enemy.hp;
  playCard(s, 900);
  assert.equal(hp - s.enemy.hp, 7);
  s.enemy.status.poison = 1;
  assert.equal(cardPreviewDamage(s, c), 14);
  hp = s.enemy.hp;
  playCard(s, 901);
  assert.equal(hp - s.enemy.hp, 14);
});

test('협박: 전투가 끝나면 은자가 판에 더해짐, 흑도 인장은 이길 때 +8', () => {
  const run = createRun({ seed: 2, faction: 'unorthodox' });
  run.treasures.push('gangSeal');
  run.encounter = { enemyId: 'dummy', tier: 'normal', scale: { hp: 1, strength: 0 } };
  run.phase = 'battle';
  const b = startEncounter(run);
  startPlayerTurn(b);
  hand(b, ['extort']);
  playCard(b, 900);
  assert.equal(b.goldGained, 12);
  const gold = run.gold;
  b.enemy.hp = 0;
  b.phase = 'won';
  finishBattle(run, b);
  assert.equal(run.gold - gold - run.reward.gold, 12 + 8);
});

test('독낭: 적에게 거는 중독 +1 (BUG-036)', () => {
  const s = battle({ treasures: ['poisonSac'] });
  hand(s, ['venomBlade']);
  playCard(s, 900);
  assert.equal(s.enemy.status.poison, 3);
});

test('사파 무공은 정파 류파만 배운 판에 나오지 않음', () => {
  const sapa = Object.values(CARDS).filter((c) => c.faction === 'unorthodox').map((c) => c.id);
  assert.ok(sapa.length >= 16);
  for (const learned of [[], ['hwasan']]) {
    const run = createRun({ seed: 1 });
    run.learned = learned;
    for (const r of ['common', 'uncommon', 'rare']) {
      assert.ok(cardPool(run, r).every((id) => !sapa.includes(id)));
    }
  }
});

test('사파 루트: 열려 있고, 흑도 맹주는 조광, 사파 전선 끝은 무림맹 장로(돈을 준 쪽)', () => {
  assert.ok(ROUTES.unorthodox.ready);
  const run = createRun({ seed: 3 });
  run.place = 'heukdo';
  run.day = 10;
  run.gateProgress.gangBoss = 1;
  assert.ok(startGate(run, 'gangBoss'));
  assert.equal(run.encounter.enemyId, 'gangLord');
  const u = createRun({ seed: 3, faction: 'unorthodox' });
  u.place = 'alliance';
  u.day = 61;
  u.gateProgress.frontAlliance = 1;
  assert.ok(startGate(u, 'frontAlliance'));
  assert.equal(u.encounter.enemyId, 'allianceElder');
  assert.equal(ENEMIES.allianceElder.clue, 'payer');
});

test('사파 단서: 객잔 주인(기연), 돈을 준 쪽(무림맹 장로)', () => {
  const run = createRun({ seed: 4, faction: 'unorthodox' });
  run.phase = 'event';
  run.event = { id: 'innkeeperDebt', result: null };
  chooseEventOption(run, 1);
  assert.ok(run.cluesFound.includes('innkeeper'));
  run.encounter = { enemyId: 'allianceElder', tier: 'boss', scale: { hp: 1, strength: 0 } };
  run.phase = 'battle';
  const b = startEncounter(run);
  b.enemy.hp = 0;
  b.phase = 'won';
  finishBattle(run, b);
  assert.ok(run.cluesFound.includes('payer'));
});

test('객잔 주인의 빚(사파 이야기 기연)은 흑도 거리에서 5일부터', async () => {
  const { EVENTS } = await import('../src/core/events.js');
  assert.equal(EVENTS.innkeeperDebt.route, 'unorthodox');
  const run = createRun({ seed: 5 });
  run.day = 5;
  assert.ok(worldStoryOpen(run, 'innkeeperDebt', 'heukdo'));
  assert.ok(!worldStoryOpen(run, 'innkeeperDebt', 'inn'));
  run.day = 4;
  assert.ok(!worldStoryOpen(run, 'innkeeperDebt', 'heukdo'));
  run.day = 5;
  run.seenEvents.push('innkeeperDebt');
  assert.ok(!worldStoryOpen(run, 'innkeeperDebt', 'heukdo'));
});
