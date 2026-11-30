// 13단계 전투 깊이: 응수(react)·끊기(foil)·고유 게이지(rule) 엔진과 고수 규칙
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBattle, startPlayerTurn, playCard, endPlayerTurn, runEnemyTurn, intentPreview, foresightPreview,
  rulePreview, muteEnemyRules, takeEvents, useItem,
} from '../src/core/battle.js';
import { ENEMIES, RULES } from '../src/core/enemies.js';
import { CARDS } from '../src/core/cards.js';

// 손패를 원하는 카드로 (uid 1000~)
function setHand(s, ids) {
  s.hand = ids.map((id, i) => ({ uid: 1000 + i, id, upgraded: false }));
  s.player.energy = 9;
}
function playAll(s) {
  for (const c of [...s.hand]) playCard(s, c.uid);
}
function nextTurn(s) {
  s.hand = [];
  endPlayerTurn(s);
  runEnemyTurn(s);
}
const types = (s) => takeEvents(s).map((e) => e.type);

test('응수: 초식 3장째에 의도가 바뀌고, 원래 수는 다음 차례, 패턴 자리는 그대로', () => {
  const s = createBattle({ enemyId: 'dummyReact', seed: 1, luck: false });
  startPlayerTurn(s);
  assert.equal(s.enemy.intent.name, '타격');
  setHand(s, ['strike', 'strike']);
  playAll(s);
  assert.equal(s.enemy.intent.name, '타격', '2장까지는 그대로');
  assert.equal(rulePreview(s).react[0].now, 2);
  takeEvents(s);
  setHand(s, ['strike']);
  playAll(s);
  assert.equal(s.enemy.intent.name, '받아치기');
  assert.ok(types(s).includes('react'));
  assert.ok(intentPreview(s).reacted);
  assert.equal(s.enemy.patternIndex, 0);
  // 한 턴에 한 번
  setHand(s, ['strike', 'strike', 'strike']);
  playAll(s);
  assert.equal(s.enemy.pending.name, '타격');
  const hp = s.player.hp;
  nextTurn(s);
  assert.equal(hp - s.player.hp, 9, '받아치기 9');
  assert.equal(s.enemy.intent.name, '타격', '밀린 원래 수');
  assert.equal(s.enemy.patternIndex, 0);
  nextTurn(s);
  assert.equal(s.enemy.intent.name, '기 모으기', '그다음은 원래 순서');
});

test('응수: 필살·굳은 턴에는 없음, foresight 는 밀린 수를 그다음으로', () => {
  const s = createBattle({ enemyId: 'dummyReact', seed: 1, luck: false, foresight: 1 });
  startPlayerTurn(s);
  s.enemy.patternIndex = 2;
  s.enemy.intent = s.enemy.pattern[2]; // 강타 (필살)
  setHand(s, ['strike', 'strike', 'strike']);
  playAll(s);
  assert.equal(s.enemy.intent.name, '강타');
  const t = createBattle({ enemyId: 'dummyReact', seed: 1, luck: false, foresight: 1 });
  startPlayerTurn(t);
  t.enemy.status.stun = 1;
  setHand(t, ['strike', 'strike', 'strike']);
  playAll(t);
  assert.equal(t.enemy.intent.name, '타격', '굳은 턴');
  const u = createBattle({ enemyId: 'dummyReact', seed: 1, luck: false, foresight: 1 });
  startPlayerTurn(u);
  assert.equal(foresightPreview(u).name, '기 모으기');
  assert.ok(foresightPreview(u).maybe, '응수가 남아 있으면 바뀔 수 있음');
  setHand(u, ['strike', 'strike', 'strike']);
  playAll(u);
  assert.equal(foresightPreview(u).name, '타격');
  nextTurn(u);
  assert.equal(u.enemy.intent.name, '타격');
});

test('응수: 허초로 숨긴 수가 바뀌면 드러남', () => {
  const s = createBattle({ enemyId: 'dummyReact', seed: 1, luck: false });
  startPlayerTurn(s);
  s.enemy.intentHidden = true;
  setHand(s, ['strike', 'strike', 'strike']);
  playAll(s);
  assert.equal(s.enemy.intentHidden, false);
  assert.equal(intentPreview(s).name, '받아치기');
});

test('끊기: 필살이 아닌 수를 예고한 턴에 피해를 채우면 무산, 다음 필살 파기 문턱이 내려감', () => {
  const s = createBattle({ enemyId: 'dummyFoil', seed: 1, luck: false });
  startPlayerTurn(s);
  setHand(s, ['strike']);
  playAll(s);
  assert.equal(s.enemy.foiled, false);
  assert.ok(rulePreview(s).foil.live);
  setHand(s, ['strike']);
  playAll(s);
  assert.ok(s.enemy.turnDamage >= 10);
  assert.equal(s.enemy.foiled, true);
  assert.ok(intentPreview(s).foiled);
  nextTurn(s);
  assert.equal(s.enemy.status.strength, 0, '기세를 못 얻음');
  assert.equal(intentPreview(s).breakAt, 6);
  setHand(s, ['strike']);
  playAll(s);
  assert.equal(s.enemy.status.stun, 1, '낮아진 문턱으로 파기');
  nextTurn(s);
  assert.equal(s.enemy.breakOverride, null, '필살이 지나가면 원래 문턱');
  assert.equal(s.enemy.foiled, false);
});

test('고유 게이지: 출처별로 쌓이고, 가득 차면 효과 한 번 (반격 자세 넘기기·치명)', () => {
  const s = createBattle({ enemyId: 'dummyGauge', seed: 1, luck: false });
  startPlayerTurn(s);
  s.hand = [];
  endPlayerTurn(s);
  assert.equal(s.enemy.rule.v, 0, '반격 자세는 적이 움직인 뒤에 걸림');
  runEnemyTurn(s); // 반격 자세를 잡음 → 이번 내 턴 동안
  assert.ok(s.enemy.status.counter > 0);
  s.hand = [];
  endPlayerTurn(s);
  assert.equal(s.enemy.rule.v, 1, '반격 턴을 초식 없이 넘김');
  runEnemyTurn(s);
  // 간파(insight)로 치명 2번
  s.player.status.insight = 2;
  setHand(s, ['strike', 'strike']);
  playAll(s);
  assert.equal(s.enemy.rule.v, 3);
  assert.ok(s.enemy.rule.done);
  assert.ok(!s.enemy.traits.includes('feint'));
  assert.equal(s.enemy.status.stun, 1);
  assert.equal(s.enemy.status.strength, 1);
  assert.equal(rulePreview(s).rule.done, true);
  s.player.status.insight = 1;
  setHand(s, ['strike']);
  playAll(s);
  assert.equal(s.enemy.status.strength, 1, '한 번만');
});

test('muteEnemyRules: 뒤에는 응수·끊기·게이지가 동작하지 않음', () => {
  for (const id of ['dummyReact', 'dummyFoil', 'dummyGauge']) {
    const s = createBattle({ enemyId: id, seed: 1, luck: false });
    startPlayerTurn(s);
    muteEnemyRules(s);
    const intent = s.enemy.intent;
    s.player.status.insight = 3;
    setHand(s, ['strike', 'strike', 'strike']);
    playAll(s);
    assert.equal(s.enemy.intent, intent, id);
    assert.equal(s.enemy.foiled, false, id);
    if (s.enemy.rule) assert.equal(s.enemy.rule.v, 0, id);
  }
});

test('행낭 물품도 심법·물품 장수로 셈', () => {
  const s = createBattle({ enemyId: 'dummyReact', seed: 1, luck: false, bag: ['geumchang'] });
  startPlayerTurn(s);
  useItem(s, 0);
  assert.equal(s.turnLog.skills, 1);
});

test('데이터 검사: 응수·끊기가 가리키는 수가 실제로 있고, 응수 수의 위력은 그 단계 최대 수 +6 이하', () => {
  const total = (a) => (a.damage ?? 0) * (a.hits ?? 1);
  for (const [id, def] of Object.entries(ENEMIES)) {
    for (const stage of [def, def.phase2].filter(Boolean)) {
      const react = stage === def ? def.react : stage.react ?? def.react;
      const moves = { ...(def.reactMoves ?? {}), ...(stage.reactMoves ?? {}) };
      const pattern = stage.pattern;
      const top = Math.max(...pattern.filter((a) => !a.charge).map(total));
      for (const r of react ?? []) {
        const to = pattern.find((a) => a.name === r.to) ?? moves[r.to];
        assert.ok(to, `${id} 응수 대상 ${r.to}`);
        assert.ok(!to.charge || r.allowCharge, `${id} 응수로 필살 금지 (allowCharge 만 예외 — 조광)`);
        if (!r.capExempt) assert.ok(total(to) <= top + 6, `${id} ${r.to} ${total(to)} > ${top}+6`);
        if (r.from) assert.ok(pattern.some((a) => a.name === r.from), `${id} from ${r.from}`);
        assert.ok(r.label && [...r.label].length <= 14, `${id} label ${r.label}`);
      }
      const foil = stage === def ? def.foil : stage.foil ?? def.foil;
      if (foil) {
        const m = pattern.find((a) => a.name === foil.move);
        if (stage === def || stage.foil) {
          assert.ok(m, `${id} foil ${foil.move}`);
          assert.ok(!m.charge, `${id} foil 은 필살이 아닌 수`);
        }
      }
    }
    if (def.rule) assert.ok(RULES[def.rule], `${id} rule ${def.rule}`);
  }
});

// ── 13-B 고수 ─────────────────
function setIntent(s, name) {
  const i = s.enemy.pattern.findIndex((a) => a.name === name);
  assert.ok(i >= 0, name);
  s.enemy.patternIndex = i;
  s.enemy.intent = s.enemy.pattern[i];
  s.enemy.intentHidden = false;
}
function fight(id, opt = {}) {
  const s = createBattle({ enemyId: id, seed: 1, luck: false, ...opt });
  startPlayerTurn(s);
  return s;
}

test('독안귀: 숨는 턴에 4타 → 기세 없음, 목 베기 파기 문턱 8', () => {
  const s = fight('oneEye');
  setIntent(s, '그림자 숨기 · 살기를 모은다');
  s.enemy.evasion = 0;
  setHand(s, ['chain']);
  playAll(s);
  assert.ok(!s.enemy.foiled, '2타로는 아직');
  setHand(s, ['chain']); // 연계 3타
  playAll(s);
  assert.ok(s.enemy.foiled);
  nextTurn(s);
  assert.equal(s.enemy.status.strength, 0);
  assert.equal(s.enemy.intent.name, '목 베기');
  assert.equal(intentPreview(s).breakAt, 8);
});

test('무명: 반격 자세를 두 번 초식 없이 넘기면 복면이 벗겨짐 (허초 없음·굳음)', () => {
  const s = fight('masked');
  for (let k = 0; k < 2; k++) {
    s.enemy.status.counter = 6;
    s.hand = [];
    endPlayerTurn(s);
    if (k === 0) runEnemyTurn(s);
  }
  assert.ok(s.enemy.rule.done);
  assert.ok(!s.enemy.traits.includes('feint'));
  assert.equal(s.enemy.status.stun, 1);
});

test('무명: 숨긴 공격을 다 막으면 간파 +1', () => {
  const s = createBattle({ enemyId: 'masked', seed: 1, luck: false });
  startPlayerTurn(s);
  setIntent(s, '혈인쌍참');
  s.enemy.intentHidden = true;
  s.hand = [];
  endPlayerTurn(s);
  s.player.status.guard = 99;
  runEnemyTurn(s);
  assert.equal(s.enemy.rule.v, 1);
});

test('쌍아: 반격 자세는 첫 초식 한 장에만 8 되받음', () => {
  const s = fight('twinFang');
  setIntent(s, '반격 자세');
  nextTurn(s);
  assert.ok(s.enemy.status.counter > 0);
  const hp = s.player.hp;
  setHand(s, ['strike', 'strike']);
  playAll(s);
  assert.equal(hp - s.player.hp, 8);
});

test('적편: 초식 3장째에 흡혈검으로 (위력 상한: 피해 0인 마공 운기에서는 안 바뀜)', () => {
  const s = fight('redLash');
  setIntent(s, '혈편검');
  setHand(s, ['strike', 'strike', 'strike']);
  playAll(s);
  assert.equal(s.enemy.intent.name, '흡혈검');
  assert.equal(s.enemy.pending.name, '혈편검');
  const t = fight('redLash');
  setIntent(t, '마공 운기');
  assert.ok(!rulePreview(t).react[0].live);
  setHand(t, ['strike', 'strike', 'strike']);
  playAll(t);
  assert.equal(t.enemy.intent.name, '마공 운기');
  const u = fight('redLash');
  setIntent(u, '흡혈검');
  assert.ok(!rulePreview(u).react[0].live, '이미 흡혈검이면 응수 줄 없음');
});

test('마삼: 돌진 뒤 철포삼이 꺼지고 무방비, 다 막으면 두 차례', () => {
  for (const [guard, turns] of [[0, 1], [99, 2]]) {
    const s = fight('axeLord');
    setIntent(s, '돌진');
    s.hand = [];
    endPlayerTurn(s);
    s.player.status.guard = guard;
    runEnemyTurn(s);
    assert.equal(s.enemy.ironOff, turns, `guard ${guard}`);
    assert.equal(s.enemy.status.vulnerable, turns, '무방비도 같은 차례 수');
    s.enemy.status.vulnerable = 0;
    setHand(s, ['strike']);
    playAll(s);
    assert.equal(takeEvents(s).find((e) => e.type === 'damage' && e.target === 'enemy').guarded, false);
    nextTurn(s);
    assert.equal(s.enemy.ironOff, turns - 1);
  }
});

test('쌍도귀: 살기 개방 턴에 24 피해면 기세를 못 얻음', () => {
  const s = fight('twinBlade');
  setIntent(s, '살기 개방');
  setHand(s, ['strike', 'strike', 'strike', 'strike']);
  playAll(s);
  assert.ok(s.enemy.foiled);
  nextTurn(s);
  assert.equal(s.enemy.status.strength, 0);
});

test('당철: 흡독공 회복은 내 중독 × 3 (최소 4), 몸에 독 10 이상이면 역류해 피해·굳음', () => {
  const s = fight('poisonKing');
  setIntent(s, '해독 · 흡독공');
  s.player.status.poison = 5;
  assert.equal(intentPreview(s).heal, 15);
  s.player.status.poison = 0;
  assert.equal(intentPreview(s).heal, 4);
  s.enemy.hp = 50;
  s.player.status.poison = 2;
  s.hand = [];
  endPlayerTurn(s);
  runEnemyTurn(s);
  assert.ok(s.enemy.hp > 50);
  const t = fight('poisonKing');
  setIntent(t, '해독 · 흡독공');
  t.enemy.status.poison = 12;
  t.player.status.poison = 5;
  t.hand = [];
  endPlayerTurn(t);
  const before = t.enemy.hp;
  runEnemyTurn(t);
  // 차례 시작에 중독 12, 역류 피해 = 내 중독 (턴 시작에 4로 줄었다면 그 값) × 3
  assert.ok(t.enemy.hp < before - 12);
  assert.equal(t.enemy.status.stun, 1);
  assert.equal(t.enemy.status.strength, 0);
});

test('한소: 포박에 맞으면 다음 턴 내공 -1, 호신으로 다 막으면 무효', () => {
  for (const [guard, energy] of [[0, 2], [99, 3]]) {
    const s = fight('patrolCaptain');
    setIntent(s, '포박');
    s.hand = [];
    endPlayerTurn(s);
    s.player.status.guard = guard;
    runEnemyTurn(s);
    assert.equal(s.player.energy, energy, `guard ${guard}`);
    assert.equal(s.player.status.bind, 0);
  }
});

test('석무: 한 턴에 4타 맞으면 철포삼이 두 차례 꺼짐', () => {
  const s = fight('ironInstructor');
  setHand(s, ['chain', 'chain']); // 2타 + (연계) 3타
  playAll(s);
  assert.ok(s.turnLog.hits >= 4);
  for (let k = 0; k < 2; k++) {
    nextTurn(s);
    takeEvents(s);
    setHand(s, ['strike']);
    playAll(s);
    assert.equal(takeEvents(s).filter((e) => e.type === 'damage' && e.target === 'enemy').at(-1).guarded, false, `다음 ${k + 1}번째 턴`);
  }
  nextTurn(s);
  takeEvents(s);
  setHand(s, ['strike']);
  playAll(s);
  assert.equal(takeEvents(s).filter((e) => e.type === 'damage' && e.target === 'enemy').at(-1).guarded, true, '세 번째 턴엔 다시');
});

test('혈랑: 턴이 끝날 때 내 체력이 절반 아래면 반격 자세 대신 추격 물기 (그 턴에 회복하면 피함) / 마교 혈랑은 마기 6', () => {
  const s = createBattle({ enemyId: 'bloodWolf', seed: 1, luck: false, playerHp: 30 });
  setIntentBefore(s, '반격 자세');
  startPlayerTurn(s);
  assert.equal(s.enemy.intent.name, '반격 자세', '턴 중에는 그대로');
  assert.ok(rulePreview(s).react[0].met);
  s.hand = [];
  endPlayerTurn(s);
  assert.equal(s.enemy.intent.name, '추격 물기');
  const t = createBattle({ enemyId: 'bloodWolf', seed: 1, luck: false, playerHp: 30 });
  setIntentBefore(t, '반격 자세');
  startPlayerTurn(t);
  t.player.hp = 40; // 회복
  t.hand = [];
  endPlayerTurn(t);
  assert.equal(t.enemy.intent.name, '반격 자세');
  const d = createBattle({ enemyId: 'bloodWolfD', seed: 1, luck: false, playerHp: 20, faction: 'demonic' });
  setIntentBefore(d, '반격 자세');
  startPlayerTurn(d);
  d.hand = [];
  endPlayerTurn(d);
  assert.equal(d.enemy.intent.name, '반격 자세', '마교 길은 체력이 아니라 마기');
  const d2 = createBattle({ enemyId: 'bloodWolfD', seed: 1, luck: false, playerHp: 20, faction: 'demonic' });
  setIntentBefore(d2, '반격 자세');
  startPlayerTurn(d2);
  d2.player.magi = 6;
  d2.hand = [];
  endPlayerTurn(d2);
  assert.equal(d2.enemy.intent.name, '추격 물기');
});
function setIntentBefore(s, name) {
  const i = s.enemy.pattern.findIndex((a) => a.name === name);
  s.enemy.patternIndex = i;
  s.enemy.intent = s.enemy.pattern[i];
}

test('천마검귀: 흡혈 24에서 각성 — 기세 +3, 천마혈검이 수에 들어감', () => {
  const s = fight('heavenDemon');
  s.enemy.hp = 50;
  for (let k = 0; k < 8 && !s.enemy.rule.done; k++) {
    setIntent(s, '천마검');
    s.hand = [];
    endPlayerTurn(s);
    s.player.hp = 70;
    runEnemyTurn(s);
  }
  assert.ok(s.enemy.rule.done);
  assert.ok(s.enemy.pattern.some((a) => a.name === '천마혈검' && a.charge));
  assert.equal(ENEMIES.heavenDemon.pattern.length, 4, '원본 데이터는 그대로');
  assert.ok(s.enemy.status.strength >= 3);
});

test('응수가 끝없이 밀리지 않음: 대신(replace)은 원래 수를 버리고, 밀렸던 수는 다시 밀리지 않음', () => {
  const s = createBattle({ enemyId: 'bloodWolf', seed: 1, luck: false, playerHp: 30 });
  const seen = [];
  startPlayerTurn(s);
  for (let k = 0; k < 8; k++) {
    s.hand = [];
    endPlayerTurn(s);
    seen.push(s.enemy.intent.name);
    s.player.hp = 30;
    s.enemy.status.stun = 0;
    runEnemyTurn(s);
  }
  assert.ok(new Set(seen).size >= 3, seen.join(','));
  assert.ok(!seen.includes('반격 자세'));
  // 밀린 수가 다시 조건을 채워도 또 밀리지 않음
  const t = createBattle({ enemyId: 'dummyReact', seed: 1, luck: false });
  startPlayerTurn(t);
  setHand(t, ['strike', 'strike', 'strike']);
  playAll(t);
  nextTurn(t);
  assert.equal(t.enemy.intent.name, '타격');
  setHand(t, ['strike', 'strike', 'strike']);
  playAll(t);
  assert.equal(t.enemy.intent.name, '받아치기');
  assert.equal(t.enemy.pending, null);
  nextTurn(t);
  assert.equal(t.enemy.intent.name, '기 모으기');
});

test('당철 역류는 화면에 보이던(차례 시작 전) 독 기준: 정확히 10이면 역류', () => {
  const t = fight('poisonKing');
  setIntent(t, '해독 · 흡독공');
  t.enemy.status.poison = 10;
  t.player.status.poison = 2;
  assert.equal(intentPreview(t).backlashDamage, 6);
  assert.equal(intentPreview(t).heal, 0);
  t.hand = [];
  endPlayerTurn(t);
  runEnemyTurn(t);
  assert.equal(t.enemy.status.stun, 1);
});

test('천마검귀 혈미 게이지는 실제로 회복한 양만', () => {
  const s = fight('heavenDemon');
  setIntent(s, '천마검');
  s.hand = [];
  endPlayerTurn(s);
  runEnemyTurn(s);
  assert.equal(s.enemy.hp, s.enemy.maxHp);
  assert.equal(s.enemy.rule.v, 0);
});

test('사파 암기도 한 타: 독안귀 숨기 끊기', () => {
  const s = fight('oneEye', { faction: 'unorthodox' });
  setIntent(s, '그림자 숨기 · 살기를 모은다');
  s.enemy.evasion = 0;
  const knife = Object.entries(CARDS).find(([, c]) => c.thrown && !c.damage)[0];
  s.hand = [1, 2, 3, 4].map((uid) => ({ uid, id: knife, upgraded: false }));
  endPlayerTurn(s);
  assert.ok(s.enemy.foiled);
});
