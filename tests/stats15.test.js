// 15-A 능력치와 전투 연결
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createStats, statBonusFx, statMaxHp, statEvasion, realmOf, trainGain, parseStats, statPerks, STAT_KEYS,
} from '../src/core/stats.js';
import {
  createBattle, startPlayerTurn, playCard, playerHitChance, playerEvasion, cardPreviewDamage, endPlayerTurn, runEnemyTurn,
} from '../src/core/battle.js';
import { cardStats } from '../src/core/cards.js';

test('능력치가 모두 10이면 전투 효과 없음 (지금 게임과 같음)', () => {
  const st = createStats();
  assert.deepEqual(Object.keys(st), STAT_KEYS);
  assert.equal(statBonusFx(st), null);
  assert.equal(statMaxHp(st), 0);
  assert.equal(statEvasion(st), 0);
  const a = createBattle({ enemyId: 'dummy', seed: 3 });
  const b = createBattle({ enemyId: 'dummy', seed: 3, bonusFx: statBonusFx(st) });
  startPlayerTurn(a);
  startPlayerTurn(b);
  assert.deepEqual(a.hand, b.hand);
  assert.equal(a.player.energy, b.player.energy);
});

test('근골: 최대 체력 +2/점, 경지 20·35 첫 턴 호신 3·6', () => {
  assert.equal(statMaxHp({ body: 30 }), 40);
  assert.deepEqual(statBonusFx(createStats({ body: 20 })), { startStatus: { guard: 3 } });
  const s = createBattle({ enemyId: 'dummy', seed: 1, luck: false, bonusFx: statBonusFx(createStats({ body: 35 })) });
  startPlayerTurn(s);
  assert.equal(s.player.status.guard, 6);
  s.hand = [];
  endPlayerTurn(s);
  runEnemyTurn(s); // 타격 7 → 호신 6 이 막음
  assert.equal(s.player.hp, 70 - 1);
  assert.equal(s.player.status.guard, 0, '둘째 턴부터는 없음');
});

test('내력: 30·50 에서 내공 +1·+2', () => {
  for (const [qi, e] of [[29, 3], [30, 4], [50, 5]]) {
    const s = createBattle({ enemyId: 'dummy', seed: 1, bonusFx: statBonusFx(createStats({ qi })) });
    startPlayerTurn(s);
    assert.equal(s.player.energy, e, `내력 ${qi}`);
  }
});

test('완력: 10점마다 초식 피해 +1 (최대 4), 20 치명 +5, 35 첫 턴 기세 +1', () => {
  const s = createBattle({ enemyId: 'dummy', seed: 1, luck: false, bonusFx: statBonusFx(createStats({ power: 35 })) });
  startPlayerTurn(s);
  assert.equal(s.player.status.strength, 1);
  // 기본 검법 6 + 완력 2 + 기세 1
  assert.equal(cardPreviewDamage(s, cardStats({ id: 'strike' })), 9);
  assert.equal(statBonusFx(createStats({ power: 99 })).attackBonus, 4);
  assert.equal(statBonusFx(createStats({ power: 20 })).critBonus, 5);
  assert.equal(statBonusFx(createStats({ power: 50 })).critBonus, 10);
});

test('신법: 명중·고정 회피(최대 20, 경지 50이면 25), 20 첫 턴 경공, 35 반격 +1', () => {
  assert.equal(statEvasion({ agility: 30 }), 10);
  assert.equal(statEvasion({ agility: 49 }), 19);
  assert.equal(statEvasion({ agility: 99 }), 25);
  const s = createBattle({ enemyId: 'dummy', seed: 1, bonusFx: statBonusFx(createStats({ agility: 30 })) });
  startPlayerTurn(s);
  assert.equal(s.player.status.evasion, 1);
  assert.equal(playerEvasion(s), 10 + 10);
  assert.equal(playerHitChance(s, cardStats({ id: 'strike' })), Math.min(100, 90 + 5));
  assert.equal(statBonusFx(createStats({ agility: 35 })).riposteBonus, 1);
});

test('오성: 전투 효과는 경지 50 첫 턴 손패 +1 뿐, 배우기 특전', () => {
  assert.equal(statBonusFx(createStats({ insight: 49 })), null);
  const s = createBattle({ enemyId: 'dummy', seed: 1, bonusFx: statBonusFx(createStats({ insight: 50 })) });
  startPlayerTurn(s);
  assert.equal(s.hand.length, 6);
  assert.deepEqual(statPerks({ insight: 35 }), { restHealMul: 1, restFatigueBonus: 0, learnChoices: 4, learnDays: 2 });
});

test('경지·저장 바로잡기', () => {
  assert.equal(realmOf(19), 0);
  assert.equal(realmOf(35), 2);
  assert.deepEqual(parseStats({ body: '25', qi: -5, x: 3 }), { body: 25, qi: 1, power: 10, agility: 10, insight: 10 });
  assert.deepEqual(parseStats(null), createStats());
});

test('수련 오름: 등급·높이·연속·피로·상한', () => {
  const st = createStats();
  assert.deepEqual(trainGain(st, { grade: 'low', main: 'body', sub: 'power' }), { main: 4, sub: 2, capped: false });
  assert.equal(trainGain(st, { grade: 'high', main: 'body' }).main, 7); // 4×1.8
  assert.equal(trainGain(createStats({ body: 36 }), { grade: 'high', main: 'body' }).main, 4); // ×0.6
  assert.equal(trainGain(st, { grade: 'mid', main: 'body', streak: 4 }).main, 3); // 5.6×0.5
  assert.equal(trainGain(st, { grade: 'low', main: 'body', fatigue: 60 }).main, 3); // 2.8
  // 상한: 하급은 25 까지
  const top = trainGain(createStats({ body: 24 }), { grade: 'low', main: 'body' });
  assert.equal(top.main, 1);
  assert.equal(trainGain(createStats({ body: 25 }), { grade: 'low', main: 'body' }).capped, true);
  assert.equal(trainGain(st, { grade: 'low', main: 'body', knack: true }).main, 6);
});
