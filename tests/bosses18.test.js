// 18-B 두목 고유 규칙 (13-C 를 관문 두목에)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBattle, startPlayerTurn, playCard, endPlayerTurn, runEnemyTurn, intentPreview, rulePreview, takeEvents,
} from '../src/core/battle.js';
import { CARDS } from '../src/core/cards.js';

const fight = (id, o = {}) => {
  const s = createBattle({ enemyId: id, seed: 1, luck: false, ...o });
  startPlayerTurn(s);
  return s;
};
const hand = (s, ids) => {
  s.hand = ids.map((id, i) => ({ uid: 2000 + i, id, upgraded: false }));
  s.player.energy = 9;
};
const playAll = (s) => { for (const c of [...s.hand]) playCard(s, c.uid); };
const next = (s) => { s.hand = []; endPlayerTurn(s); runEnemyTurn(s); };
const setIntent = (s, name) => {
  const i = s.enemy.pattern.findIndex((a) => a.name === name);
  assert.ok(i >= 0, name);
  s.enemy.patternIndex = i;
  s.enemy.intent = s.enemy.pattern[i];
  s.enemy.intentHidden = false;
};

test('연무혁 위장 균열: 한 턴 18 피해 셋이면 바로 2단계, 굳음, 2단계 기세 없음', () => {
  const s = fight('spy');
  for (let k = 0; k < 3; k++) {
    s.enemy.hp = s.enemy.maxHp;
    s.enemy.status.stun = 0;
    hand(s, ['strike', 'strike', 'strike']); // 18
    playAll(s);
    if (k < 2) {
      assert.equal(s.enemy.rule.v, k + 1);
      assert.equal(s.enemy.phase2Done, false);
      next(s);
    }
  }
  assert.ok(s.enemy.phase2Done, '정체를 드러냄');
  assert.equal(s.enemy.status.stun, 1);
  assert.equal(s.enemy.status.strength, 0, '2단계 기세 없음');
});

test('조광 웃음이 멎을 때: 한 턴 20 피해면 파산도(필살), 그 뒤 피해로 파기 / 마교 쪽은 반격 자세에 초식만 넣어도', () => {
  const s = fight('gangLord');
  setIntent(s, '대감도');
  hand(s, ['strike', 'strike', 'strike', 'strike']); // 24
  playAll(s);
  assert.equal(s.enemy.intent.name, '파산도 · 웃음이 멎다');
  assert.ok(s.enemy.intent.charge);
  assert.ok(s.enemy.turnDamage < 14, '파기는 바뀐 뒤부터 셈');
  const d = fight('gangLordD');
  d.enemy.status.counter = 6;
  setIntent(d, '대감도');
  hand(d, ['strike']);
  playAll(d);
  assert.equal(d.enemy.intent.name, '파산도 · 웃음이 멎다');
});

test('연화 손목이 먼저 알아: 지난 턴 가장 센 초식을 또 쓰면 피해 절반·3 되받음, 기본 무공은 외우지 않음', () => {
  const big = Object.keys(CARDS).find((id) => CARDS[id].cls === 'sword' && CARDS[id].rarity === 'common' && CARDS[id].damage >= 7 && !CARDS[id].hits && !CARDS[id].hpCost);
  const s = fight('rivalProdigy');
  hand(s, [big, 'strike']);
  playAll(s);
  next(s);
  assert.equal(rulePreview(s).readCard, big);
  const hp = s.enemy.hp;
  const php = s.player.hp;
  hand(s, [big]);
  playAll(s);
  const full = CARDS[big].damage;
  assert.ok(hp - s.enemy.hp <= Math.ceil(full / 2) + 1, '절반');
  assert.equal(php - s.player.hp, 3);
  const t = fight('rivalProdigy');
  hand(t, ['strike']);
  playAll(t);
  next(t);
  assert.equal(rulePreview(t).readCard, null, '기본 무공은 안 외움');
});

test('곽패 길목의 덫: 산적들아! 마다 덫 2, 심법이 걷고 초식은 밟아 5 / 사파 쪽 함정은 둘을 걷음', () => {
  const s = fight('nokrimKing');
  setIntent(s, '산적들아! · 기를 모은다');
  next(s);
  assert.equal(s.enemy.snares, 2);
  const skill = Object.keys(CARDS).find((id) => CARDS[id].cls === 'sword' && !CARDS[id].damage && !CARDS[id].burst && CARDS[id].cost <= 1 && !CARDS[id].unplayable && !CARDS[id].trap);
  hand(s, [skill]);
  playAll(s);
  assert.equal(s.enemy.snares, 1);
  const php = s.player.hp;
  hand(s, ['strike']);
  playAll(s);
  assert.equal(s.enemy.snares, 0);
  assert.equal(php - s.player.hp, 5);
  const r = fight('nokrimRival');
  r.enemy.snares = 2;
  const trap = Object.keys(CARDS).find((id) => CARDS[id].trap && !CARDS[id].damage);
  hand(r, [trap]);
  playAll(r);
  assert.equal(r.enemy.snares, 0);
});

test('위극 피의 제단: 맞을 때마다 혈지, 피를 마신다 회복 = 20 + 혈지×2, 15 피해면 무산·혈지 0', () => {
  const s = fight('bloodElder');
  setIntent(s, '혈수 연환');
  next(s); // 6×3 맞음
  assert.equal(s.enemy.bloodMark, 3);
  s.enemy.hp = Math.floor(s.enemy.maxHp * 0.4);
  hand(s, ['strike']);
  playAll(s); // 2단계로
  assert.ok(s.enemy.phase2Done);
  setIntent(s, '피를 마신다');
  assert.equal(intentPreview(s).heal, 26);
  hand(s, ['strike', 'strike', 'strike']);
  playAll(s);
  assert.ok(s.enemy.foiled);
  assert.equal(s.enemy.bloodMark, 0);
});

test('우문혁 호신강기: 정기 회복에 강기 15, 초식만 깎임, 훔치면 흩어짐 / 마교 쪽은 마기 초식이 두 배로', () => {
  const s = fight('allianceElder');
  setIntent(s, '정기 회복');
  s.enemy.hp = 100;
  next(s);
  assert.equal(s.enemy.aegis, 15);
  const hp = s.enemy.hp;
  s.enemy.ironUsed = true; // 철포삼은 이번 턴 이미 씀 (첫 타 절반은 따로)
  hand(s, ['strike']);
  playAll(s);
  assert.equal(s.enemy.hp, hp, '6 피해를 강기가 다 막음');
  assert.equal(s.enemy.aegis, 9);
  const steal = Object.keys(CARDS).find((id) => CARDS[id].steal);
  hand(s, [steal]);
  playAll(s);
  assert.equal(s.enemy.aegis, 0);
  const d = fight('allianceElderD', { faction: 'demonic' });
  d.enemy.aegis = 15;
  const spend = Object.keys(CARDS).find((id) => CARDS[id].magiSpend && CARDS[id].damage);
  d.player.magi = 4;
  hand(d, [spend]);
  playAll(d);
  assert.ok(d.enemy.aegis <= 15 - 2 * Math.min(15, 1), '두 배로 깎임');
});

test('귀면 가면 금: 치명·파기·점혈·반격으로 다섯이면 허초 없음·굳음·2단계 기세 -3', () => {
  const s = fight('gwimyeon');
  s.player.status.insight = 3;
  hand(s, ['strike', 'strike', 'strike']); // 치명 3
  playAll(s);
  assert.equal(s.enemy.rule.v, 3);
  setIntent(s, '귀면일섬');
  s.enemy.turnDamage = 0;
  s.enemy.status.stun = 0;
  hand(s, Array(8).fill('strike'));
  playAll(s); // 파기 +2
  assert.ok(s.enemy.rule.done);
  assert.ok(!s.enemy.traits.includes('feint'));
  assert.equal(s.enemy.p2Strength, -3);
});

test('백리현 짜 둔 판: 초식 5장이면 반격 자세, 턴 끝 호신 10 이상이면 흡정검(호신 무시), 먼저 채운 하나만', () => {
  const s = fight('baekri');
  setIntent(s, '청명검 · 일검');
  hand(s, ['strike', 'strike', 'strike', 'strike']);
  playAll(s);
  assert.notEqual(s.enemy.intent.name, '반격 자세', '4장으로는 안 바뀜 (BUG-099)');
  hand(s, ['strike']);
  playAll(s);
  assert.equal(s.enemy.intent.name, '반격 자세');
  s.player.status.guard = 20;
  s.hand = [];
  endPlayerTurn(s);
  assert.equal(s.enemy.intent.name, '반격 자세', '한 턴에 하나');
  const t = fight('baekri');
  setIntent(t, '청명검 · 일검');
  t.player.status.guard = 12;
  t.hand = [];
  endPlayerTurn(t);
  assert.equal(t.enemy.intent.name, '흡정검');
  const hp = t.player.hp;
  runEnemyTurn(t);
  assert.ok(hp - t.player.hp >= 14, '호신 무시');
});

test('BUG-091: 귀면·백리현의 반격 자세는 패턴·2단계·응수 어디서든 같은 값', async () => {
  const { ENEMIES } = await import('../src/core/enemies.js');
  for (const id of ['gwimyeon', 'baekri']) {
    const e = ENEMIES[id];
    const moves = [...e.pattern, ...(e.phase2?.pattern ?? []), ...Object.values(e.reactMoves ?? {})].filter((m) => m.counter);
    assert.ok(moves.length, id);
    for (const m of moves) assert.equal(m.counter, 6, `${id} ${m.name}`);
  }
});
