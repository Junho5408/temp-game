// 전투 규칙 (화면과 무관한 순수 로직)
// 화면은 state.events 를 읽어 연출하고 비운다.
//
// 방어 개념은 없음: 체력은 깎이기만 하고 지도의 운기조식에서 회복. 대신 경공으로 피한다.
//
// 명중 · 회피 · 치명
//   - 공격은 한 타마다 명중을 굴림. 기본 명중 90%, 상대 회피율만큼 깎임 (최저 20%)
//   - 플레이어가 연달아 빗나가면 다음 명중 +10%씩 (불운 보정)
//   - 치명: 피해 1.5배. 플레이어 기본 10%, 적 기본 5%
//   - 필중(sure) 카드와 간파 상태는 반드시 명중
//
// 상태 효과
//   기세(strength)      공격 피해 +n (전투 내내)
//   내상(vulnerable)    받는 피해 1.5배, 남은 턴 수 (자기 차례가 끝날 때 1 감소)
//   흐트러짐(weak)      주는 피해 0.75배, 남은 턴 수 (자기 차례가 끝날 때 1 감소)
//   중독(poison)        자기 차례 시작에 n 피해, 그 뒤 1 감소
//   경공(evasion)       플레이어: 적 공격 회피율 +10%×n (최대 70%). 내 다음 차례가 시작되면 사라짐
//   간파(insight)       플레이어: 다음 초식 한 장이 반드시 명중하고 치명
//   반격(counter)       적: 이 상태에서 초식으로 공격하면 카드마다 n 피해를 되받음. 적이 움직이면 풀림
//   점혈(point)         적: 게이지가 가득 차면 다음 차례 동안 몸이 굳음(stun)
//
// 적 패턴
//   - pattern 을 순서대로(cycle) 또는 무작위(random, 같은 수 연속 없음) 사용
//   - charge: 필살기. 예고된 턴에 breakAt 이상 피해를 주면 파기(破氣) → 몸이 굳음
//   - phase2: 체력이 일정 이하가 되면 패턴·특성이 바뀜 (두목)
//   - 특성(traits): enemies.js 의 TRAITS 참고
//
// 세력 기믹 (cards.js)
//   암기(thrown)        사파: 쓰지 않고 손에서 버려지면(턴 종료·칼 바꿔 쥐기·비도 난사) 저절로 던져져 피해·중독
//   매수(bribe)         사파: 은자를 써서 일반·고수는 한 차례 묶고, 두목은 흐트러뜨림. 은자는 판의 은자에서 나감
//   마기(magi)          마교: 체력을 대가로 쓰거나 적의 공격을 맞으면 쌓임 (최대 MAGI_MAX). magiSpend 무공이 모두 써서 피해로 바꿈
//   입마(curse)         마교: 강한 마공을 쓰면 이번 전투 덱에 '입마'가 섞임. 쓸 수 없고, 턴 끝에 손에 있으면 체력 -2 · 마기 +1
//   사라짐(exhaust)     쓰면 이번 전투에서 빠짐
//   (7-C) 심법 유지(power)   쓰면 사라지고, 이번 전투 동안 매 턴 시작에 효과 { strength, evasion, draw, insight, point, magi, poison, energy }
//   (7-C) 검기(swordQi)      이번 턴에 앞서 쓴 카드(초식·심법) 한 장마다 한 타 피해 +n
//   (7-C) 함정(trap)         다음에 적이 공격하는 순간 먼저 발동 { damage, poison, weak, vulnerable, point } — 깔아 둔 것은 다 터짐
//   (7-C) 훔치기(steal)      적 기세 -n, 적에게 있던 만큼(최대 n) 내 기세 +
//   (7-C) 혈계(bloodPact)    내가 잃은 체력 10마다 한 타 피해 +n
//   (7-C) 입마 연료(consumeCurse) 손패의 입마 1장을 태워 이번 초식 한 타 피해 +n
//   (8-A) 반격(riposte)      다음 적 차례 동안 적이 한 타 칠 때마다 n 피해로 되받아침 (피하면 2배)
//   (8-A) 호신(guard)        다음 적 차례 동안 받는 피해를 합계 n 까지 막음
//   (8-B) 발도(opener)       이번 턴에 처음 쓰는 초식이면 한 타 피해 +n (심법·물품은 세지 않음)
//
// 13단계 전투 깊이 (적 데이터 react / foil / rule, enemies.js 의 RULES)
//   응수(應, react)   이번 턴 내 행동이 조건(when)을 채우는 순간 적의 지금 의도가 다른 수로 바뀜.
//                     한 턴에 한 번, 필살·굳은 턴에는 없음, 확률 없음. 원래 수는 다음 차례로 밀림(pending)
//   끊기(foil)        정해진 수(필살 아님)를 예고한 턴에 피해·타수를 채우면 그 수가 무산됨
//   고유 게이지(rule) 적마다 하나. 정해진 일(on)이 생기면 차오르고, 가득 차면 효과(full) 한 번
//
// 아이템 (items.js)
//   - 행낭 물품(bag): useItem 으로 내 차례에 한 번 쓰고 사라짐 (내공 안 씀)
//   - 보물(treasures): 전투 내내 자동 적용
import { CARDS, STARTER_DECK, cardStats } from './cards.js';
import { ENEMIES, POINT_MAX, RULES } from './enemies.js';
import { CONSUMABLES, TREASURES } from './items.js';
import { createRng, shuffle } from './rng.js';

export const HAND_SIZE = 5;
export const MAX_HAND = 10;
export const MAX_ENERGY = 3;
export const PLAYER_MAX_HP = 70;
export const BASE_ACCURACY = 90;
export const PLAYER_CRIT = 10;
export const ENEMY_CRIT = 5;
export const CRIT_MULT = 1.5;
export const EVASION_PER_STACK = 10;
export const MAX_EVASION = 70;
export const MIN_HIT = 20;
export const POINT_STEP = 6; // 점혈로 한 번 굳을 때마다 게이지 최대치 증가
export const MAGI_MAX = 20;
export const MAGI_PER_BONUS = 6; // 마기 자체 효과: 마기 6마다 초식 피해 +1 (최대 +3)
export const CURSE_HP = 2; // 입마가 손에 남았을 때 잃는 체력

const newStatus = () => ({
  strength: 0, vulnerable: 0, weak: 0, poison: 0, evasion: 0, insight: 0, counter: 0, stun: 0, point: 0, riposte: 0, guard: 0,
  bind: 0, // (13-B) 포박: 다음 내 턴 내공 -n
});
const newTurnLog = () => ({ attacks: 0, hits: 0, skills: 0, cards: [], intoCounter: 0, cardDmg: {} });

// scale: 위층 적일수록 강하게 { hp: 배율, strength: 처음부터 붙은 기세 }
// luck: false 면 빗나감·치명·허초 없음 (테스트용)
export function createBattle({
  enemyId,
  seed = 1,
  deck = STARTER_DECK,
  playerHp = PLAYER_MAX_HP,
  playerMaxHp = PLAYER_MAX_HP,
  scale = { hp: 1, strength: 0 },
  luck = true,
  bag = [],
  treasures = [],
  gold = 0, // 판의 은자 (매수·전낭 던지기에 씀)
  faction = 'orthodox',
  cls = 'sword',
  foresight = 0, // 회귀 지식 (11-C): 1 = 그다음 수까지 보임, 2 = 나를 죽인 적 — 허초도 안 속음
  phase2Strength = 0, // 인연 (12단계): 두목 2단계 기세 가감 (연화가 혈영대를 막으면 -2)
  bonusFx = null, // 15단계 능력치 효과 (stats.js statBonusFx) — 보물 fx 와 같은 키로 더해짐
  magiOnHit = faction === 'demonic', // 맞으면 마기 +1 (16단계: 중원 지도 판은 덱 기준)
} = {}) {
  const def = ENEMIES[enemyId];
  if (!def) throw new Error(`알 수 없는 적: ${enemyId}`);
  const rng = createRng(seed);
  // 덱은 카드 id 문자열 또는 { uid, id, upgraded } 객체
  const cards = deck.map((c, i) => (typeof c === 'string'
    ? { uid: i + 1, id: c, upgraded: false }
    : { uid: c.uid ?? i + 1, id: c.id, upgraded: !!c.upgraded }));
  const maxHp = Math.round(def.maxHp * scale.hp);

  const s = {
    rng,
    luck,
    turn: 0,
    phase: 'start', // start → player → enemy → player ... → won | lost
    turnAttacks: 0, // 이번 턴에 쓴 초식 수 (연계)
    goldGained: 0, // 협박 등으로 얻은(쓰면 음수) 은자 (전투가 끝나면 판에 더함)
    purse: gold,
    faction,
    cls,
    poisonKeep: false, // 오독수
    bloodSea: false, // 혈해
    nextUid: 100000, // 전투 중 새로 생기는 카드(입마)
    exhausted: [],
    powers: [], // 심법 유지 효과
    traps: [], // 깔아 둔 함정
    turnCards: 0, // 이번 턴에 쓴 카드 수 (검기)
    bag: [...bag], // 행낭 물품 id
    bonusFx, // 15단계 능력치 효과
    magiOnHit,
    treasures: new Set(treasures), // 보물 id
    player: {
      hp: playerHp,
      maxHp: playerMaxHp,
      energy: 0,
      maxEnergy: MAX_ENERGY + (treasures.includes('daeHwan') ? 1 : 0)
        + treasures.reduce((a, id) => a + (TREASURES[id]?.fx?.maxEnergy ?? 0), 0) + (bonusFx?.maxEnergy ?? 0),
      status: newStatus(),
      missStreak: 0,
      shield: treasures.includes('silkArmor'), // 천잠보의: 첫 일격 무효
      magi: (treasures.includes('magiOrb') ? 3 : 0) // 마령주
        + treasures.reduce((a, id) => a + (TREASURES[id]?.fx?.startMagi ?? 0), 0),
    },
    enemy: {
      id: def.id,
      name: def.name,
      title: def.title,
      art: def.art,
      tier: def.tier,
      hp: maxHp,
      maxHp,
      status: { ...newStatus(), strength: scale.strength },
      evasion: def.evasion ?? 0,
      crit: def.crit ?? ENEMY_CRIT,
      traits: [...(def.traits ?? [])],
      pattern: def.pattern,
      patternMode: def.patternMode ?? 'cycle',
      patternIndex: 0,
      intent: def.pattern[0],
      intentHidden: false,
      pointMax: def.pointMax ?? POINT_MAX[def.tier] ?? 12, // 적마다 따로 (BUG-057: 귀면 34)
      phase2Done: false,
      berserkDone: false,
      turnDamage: 0, // 이번 내 턴에 받은 피해 (파기 판정)
      ironUsed: false,
      // 13단계
      react: def.react ?? null,
      reactMoves: def.reactMoves ?? {},
      foil: def.foil ?? null,
      crack: def.crack ?? null,
      rule: def.rule && RULES[def.rule] ? { id: def.rule, v: 0, max: def.ruleMax ?? RULES[def.rule].max, done: false } : null,
      pending: null, // 응수로 밀린 원래 수
      reactedTurn: 0,
      foiled: false,
      breakOverride: null, // 다음 필살의 파기 문턱 (독안귀)
      ironOff: 0, // 철포삼이 꺼진 남은 차례
      counterOnce: false, // 반격 자세가 첫 초식 한 장에만 (쌍아)
      crackedTurn: 0,
      postTick: null, // 적 차례가 끝난 뒤 스스로 붙는 상태 (마삼 무방비)
      // 18-B 두목 규칙
      snares: 0, // 곽패 덫
      aegis: 0, // 우문혁 호신강기
      bloodMark: 0, // 위극 혈지
      readCard: null, // 연화가 외운 카드
      bigTurnHit: false, // 연무혁: 이번 턴 큰 피해를 이미 셈
      riposteGauge: false, // 귀면: 이번 적 차례 반격으로 금을 이미 셈
    },
    turnLog: newTurnLog(),
    drawPile: shuffle(cards, rng),
    hand: [],
    discard: [],
    events: [],
  };
  if (s.enemy.traits.includes('killer')) s.enemy.crit = 25;
  s.foresight = foresight;
  s.enemy.p2Strength = phase2Strength;
  return s;
}

const owns = (s, id) => s.treasures?.has(id);

// 7-D 보물 공통 효과(fx): 가진 보물들의 fx[key] 합
function tfx(s, key) {
  let v = s.bonusFx?.[key] ?? 0; // 능력치 효과도 같은 키로 (15단계)
  for (const id of s.treasures ?? []) v += TREASURES[id]?.fx?.[key] ?? 0;
  return v;
}
// 가진 보물들의 fx[key] 객체를 합침 ({ strength: 1 } + { strength: 1, evasion: 2 })
function tfxObj(s, key) {
  const out = {};
  for (const [k, v] of Object.entries(s.bonusFx?.[key] ?? {})) out[k] = (out[k] ?? 0) + v;
  for (const id of s.treasures ?? []) {
    for (const [k, v] of Object.entries(TREASURES[id]?.fx?.[key] ?? {})) out[k] = (out[k] ?? 0) + v;
  }
  return out;
}
function treasureFxIds(s, key) {
  return [...(s.treasures ?? [])].filter((id) => TREASURES[id]?.fx?.[key]);
}

// 보물 효과로 상태가 붙을 때 (연출용 이벤트에 보물 id 를 같이 실음)
function treasureStatus(s, id, kind, amount) {
  emit(s, { type: 'treasure', id });
  addStatus(s, 'player', kind, amount);
}

function emit(s, event) {
  // at: 이 일이 일어난 순간의 체력·턴 (화면이 연출 도중에 최종 값을 먼저 보여 주지 않게 — BUG-067)
  event.at = { php: s.player.hp, ehp: s.enemy.hp, turn: s.turn };
  s.events.push(event);
}

const has = (unit, trait) => !!unit.traits?.includes(trait);

export function drawCards(s, n) {
  for (let i = 0; i < n; i++) {
    if (s.hand.length >= MAX_HAND) break;
    if (s.drawPile.length === 0) {
      if (s.discard.length === 0) break;
      s.drawPile = shuffle(s.discard, s.rng);
      s.discard = [];
      emit(s, { type: 'reshuffle' });
    }
    s.hand.push(s.drawPile.pop());
  }
}

export function startPlayerTurn(s) {
  if (s.phase === 'won' || s.phase === 'lost') return;
  s.turn += 1;
  const p = s.player;
  p.status.evasion = 0; // 경공은 적의 한 차례 동안만
  p.status.riposte = 0; // 반격·호신도 적의 한 차례 동안만 (8-A)
  p.status.guard = 0;
  s.turnAttacks = 0;
  s.turnCards = 0;
  s.enemy.turnDamage = 0;
  s.enemy.ironUsed = false;
  s.enemy.foiled = false;
  s.enemy.bigTurnHit = false;
  // 연화 「손목이 먼저 알아」: 지난 턴 가장 센 초식을 외움 (기본 무공·덱에 3장 이상인 것은 빼고)
  if (ENEMIES[s.enemy.id]?.readsCards) s.enemy.readCard = bestReadable(s);
  s.turnLog = newTurnLog();
  emit(s, { type: 'turnStart', turn: s.turn });
  if (tickPoison(s, 'player')) return;
  if (s.turn === 1) {
    if (owns(s, 'stoneMilk')) treasureStatus(s, 'stoneMilk', 'strength', 1);
    if (owns(s, 'farSight')) treasureStatus(s, 'farSight', 'insight', 1);
    if (owns(s, 'demonMask')) {
      emit(s, { type: 'treasure', id: 'demonMask' });
      addStatus(s, 'enemy', 'weak', 2);
    }
  }
  if (owns(s, 'taiji')) treasureStatus(s, 'taiji', 'evasion', 1);
  applyTreasureFx(s);
  applyPowers(s);
  p.energy = Math.max(0, p.maxEnergy + (s.pendingEnergy ?? 0) - p.status.bind);
  if (p.status.bind) p.status.bind = 0;
  s.pendingEnergy = 0;
  drawCards(s, HAND_SIZE + (s.pendingDraw ?? 0));
  s.pendingDraw = 0;
  s.phase = 'player';
}

// ── 13단계: 응수·끊기·고유 게이지 ─────────────────────────
// 응수 조건(when)의 지금 값
function whenValue(s, key) {
  const p = s.player;
  const L = s.turnLog;
  switch (key) {
    case 'attacks': return L.attacks;
    case 'hits': return L.hits;
    case 'dmg': return s.enemy.turnDamage;
    case 'skills': return L.skills;
    case 'intoCounter': return L.intoCounter;
    case 'guardGte': return p.status.guard;
    case 'evasionGte': return p.status.evasion;
    case 'magiGte': return p.magi ?? 0;
    case 'hpPctLt': return p.hp / p.maxHp;
    default: return 0;
  }
}
function whenMet(s, when) {
  return Object.entries(when).every(([k, need]) => (k === 'hpPctLt' ? whenValue(s, k) < need : whenValue(s, k) >= need));
}
// 응수가 바꿔 넣을 수: 지금 단계 pattern 의 이름, 또는 reactMoves
export function resolveMove(e, name) {
  return e.pattern.find((a) => a.name === name) ?? e.reactMoves?.[name] ?? null;
}
// 내 상태를 보는 조건은 턴이 끝날 때 판정 (그 턴 안에 회복·마기 소모로 피할 수 있게)
const STATE_KEYS = new Set(['hpPctLt', 'magiGte', 'guardGte', 'evasionGte']);
export const isStateReact = (r) => Object.keys(r.when).some((k) => STATE_KEYS.has(k));
// 응수로 바뀐 수의 위력 상한: 원래 수보다 총피해가 REACT_CAP 넘게 크면 걸리지 않음 (capExempt 는 데이터에서 따로 정한 예외)
export const REACT_CAP = 6;
const totalDmg = (a) => (a?.damage ?? 0) * (a?.hits ?? 1);
// 지금 의도에 걸 수 있는 응수들 (from 이 있으면 그 수일 때만)
function liveReacts(s) {
  const e = s.enemy;
  if (!e.react || e.hp <= 0 || e.status.stun > 0 || e.intent?.charge) return [];
  return e.react.filter((r) => {
    if (r.from && r.from !== e.intent?.name) return false;
    const to = resolveMove(e, r.to);
    if (!to || to === e.intent || to.name === e.intent?.name) return false;
    return r.capExempt || totalDmg(to) <= totalDmg(e.intent) + REACT_CAP;
  });
}
function checkReact(s, final = false) {
  const e = s.enemy;
  if (s.phase !== 'player' || e.reactedTurn === s.turn) return;
  for (const r of liveReacts(s)) {
    if (isStateReact(r) && !final) continue;
    if (!whenMet(s, r.when)) continue;
    const to = resolveMove(e, r.to);
    const from = e.intent;
    // replace: 그 수 "대신" (원래 수는 사라짐). 이미 한 번 밀렸던 수도 다시 밀지 않음 (끝없이 밀리지 않게)
    e.pending = r.replace || e.fromPending ? null : from;
    e.fromPending = false;
    e.intent = to;
    e.intentHidden = false;
    e.reactedTurn = s.turn;
    if (to.charge) e.turnDamage = 0; // 웃음이 멎은 뒤부터 파기를 셈 (조광)
    emit(s, { type: 'react', from: from.name, to: to.name, label: r.label, text: r.text });
    return;
  }
}

// 끊기: 이 수를 예고한 내 턴에 피해·타수를 채우면 무산
function checkFoil(s) {
  const e = s.enemy;
  const f = e.foil;
  if (!f || s.phase !== 'player' || e.foiled || e.hp <= 0 || e.status.stun > 0 || e.intent?.name !== f.move) return;
  if ((f.dmg && e.turnDamage >= f.dmg) || (f.hits && s.turnLog.hits >= f.hits)) {
    e.foiled = true;
    if (f.nextBreakAt) e.breakOverride = f.nextBreakAt;
    if (f.resetBloodMark) e.bloodMark = 0;
    emit(s, { type: 'foil', name: f.move, text: f.text });
  }
}

// 필살의 파기 문턱 (끊기로 낮아질 수 있음)
export function breakAtOf(e, it = e.intent) {
  return it?.charge && e.breakOverride ? Math.min(it.breakAt, e.breakOverride) : it?.breakAt;
}

// 고유 게이지: src 일이 n 번 생김
function addGauge(s, src, n = 1) {
  const r = s.enemy.rule;
  if (!r || r.done || s.enemy.hp <= 0) return;
  const R = RULES[r.id];
  const k = R.on?.[src];
  if (!k || n <= 0) return;
  r.v = Math.min(r.max, r.v + k * n);
  const full = r.v >= r.max;
  emit(s, { type: 'rule', id: r.id, v: r.v, max: r.max, full });
  if (full) {
    r.done = true;
    ruleFull(s, R);
  }
}
function ruleFull(s, R) {
  const e = s.enemy;
  const f = R.full ?? {};
  if (f.removeTraits) {
    e.removedTraits = [...(e.removedTraits ?? []), ...f.removeTraits];
    e.traits = e.traits.filter((t) => !f.removeTraits.includes(t));
    if (f.removeTraits.includes('feint')) e.intentHidden = false;
  }
  if (f.title) e.title = f.title;
  if (f.addMove) e.pattern = [...e.pattern, f.addMove];
  if (f.strength) addStatus(s, 'enemy', 'strength', f.strength);
  if (f.p2StrengthDelta) {
    // 2단계 전이면 2단계 기세를 덜 받고, 이미 2단계면 지금 기세에서 바로 뺌
    if (e.phase2Done) addStatus(s, 'enemy', 'strength', f.p2StrengthDelta);
    else e.p2Strength = (e.p2Strength ?? 0) + f.p2StrengthDelta;
  }
  if (f.forcePhase2 && !e.phase2Done && ENEMIES[e.id]?.phase2) enterPhase2(s, { noStrength: true });
  if (f.stun && e.status.stun === 0) {
    e.status.stun = 1;
    emit(s, { type: 'stun', reason: 'rule', next: s.phase === 'enemy' });
  }
}

// 18-B 연화: 지난 턴 가장 센 초식 (기본 무공·덱에 3장 이상인 것은 외우지 않음)
function bestReadable(s) {
  const dmg = s.turnLog?.cardDmg ?? {};
  const all = [...s.drawPile, ...s.discard, ...s.hand, ...(s.exhausted ?? [])];
  const count = (id) => all.filter((x) => x.id === id).length;
  let best = null;
  let bestV = 0;
  for (const [id, v] of Object.entries(dmg)) {
    if (CARDS[id]?.rarity === 'starter' || count(id) >= 3) continue;
    if (v > bestV) { best = id; bestV = v; }
  }
  return best;
}

// 18-B 곽패 덫 걷기
function clearSnares(s, n) {
  const e = s.enemy;
  const k = Math.min(e.snares, n);
  if (!k) return;
  e.snares -= k;
  emit(s, { type: 'ruleFx', id: 'snare', text: `덫 ${k}개를 걷어 냈다 (남은 덫 ${e.snares})` });
}

// 철피 균열 (석무): 한 턴에 n 타 이상 맞으면 철포삼이 꺼짐
function checkCrack(s) {
  const e = s.enemy;
  const c = e.crack;
  if (!c || e.crackedTurn === s.turn || s.turnLog.hits < c.hits || e.hp <= 0) return;
  e.crackedTurn = s.turn;
  e.ironOff = Math.max(e.ironOff, c.off + 1); // 이번 턴은 이미 첫 일격을 막았으므로, 다음 내 턴 off 번
  emit(s, { type: 'ruleFx', id: 'crack', text: c.text });
}

// 화면·봇용: 적의 고유 규칙 상태
export function rulePreview(s) {
  const e = s.enemy;
  const r = e.rule;
  const R = r ? RULES[r.id] : null;
  const reacts = (e.react ?? []).map((x) => {
    const live = liveReacts(s).includes(x) && e.reactedTurn !== s.turn;
    const [key, need] = Object.entries(x.when)[0] ?? [];
    const now = key === 'hpPctLt' ? Math.round(whenValue(s, key) * 100) : whenValue(s, key);
    return { label: x.label, hint: x.hint ?? 'avoid', live, met: live && whenMet(s, x.when), atEnd: isStateReact(x), key, need: key === 'hpPctLt' ? Math.round(need * 100) : need, now, from: x.from ?? null, to: x.to };
  });
  const f = e.foil;
  return {
    rule: R ? { id: r.id, glyph: R.glyph, name: R.name, desc: R.desc, v: r.v, max: r.max, done: r.done, hint: R.hint ?? 'fill', display: !!R.display } : null,
    react: reacts,
    reacted: e.reactedTurn === s.turn,
    foil: f ? { move: f.move, need: f.dmg ?? f.hits, by: f.dmg ? 'dmg' : 'hits', now: f.dmg ? e.turnDamage : s.turnLog.hits, live: e.intent?.name === f.move && e.status.stun === 0, done: e.foiled, label: f.label } : null,
    ironOff: e.ironOff,
    // 18-B 두목 규칙의 눈에 보이는 값 (화면 칩·smart 봇)
    snares: e.snares,
    aegis: e.aegis,
    bloodMark: ENEMIES[e.id]?.bloodAltar ? e.bloodMark : null,
    readCard: e.readCard,
  };
}

// 스모크·테스트용: 이 전투에서 적의 13단계 규칙을 모두 끔
export function muteEnemyRules(s) {
  const e = s.enemy;
  e.react = null;
  e.foil = null;
  e.crack = null;
  if (e.rule) e.rule.done = true;
  e.pending = null;
  e.breakOverride = null;
  e.snares = 0;
  e.aegis = 0;
  e.readCard = null;
}

// 중독 피해. 쓰러졌으면 true
function tickPoison(s, key) {
  const u = s[key];
  if (u.status.poison <= 0) return false;
  const amount = u.status.poison;
  if (!(key === 'enemy' && s.poisonKeep)) u.status.poison -= 1;
  u.hp = Math.max(0, u.hp - amount);
  emit(s, { type: 'damage', target: key, amount, poison: true });
  if (key === 'enemy') afterEnemyHurt(s, amount);
  checkEnd(s);
  return s.phase === 'won' || s.phase === 'lost';
}

// 상태 효과를 반영한 한 타 피해 (치명 제외)
export function computeDamage(attacker, defender, base) {
  let dmg = base + attacker.status.strength;
  if (attacker.status.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (defender.status.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

// ── 명중 확률 ─────────────────────────
// 플레이어 카드의 명중률 (%). 필중·간파면 100
export function playerHitChance(s, c) {
  if (c.sure || s.player.status.insight > 0) return 100;
  const chance = (c.accuracy ?? BASE_ACCURACY) - s.enemy.evasion + s.player.missStreak * 10 + tfx(s, 'accuracyBonus');
  return Math.max(MIN_HIT, Math.min(100, chance));
}

export function playerEvasion(s) {
  // 경공 + 능력치(신법)의 고정 회피 (15단계)
  return Math.min(MAX_EVASION, s.player.status.evasion * EVASION_PER_STACK + (s.bonusFx?.evasionPct ?? 0));
}

// 적 공격의 명중률 (%)
export function enemyHitChance(s, act = s.enemy.intent) {
  const chance = (act.accuracy ?? BASE_ACCURACY) - playerEvasion(s);
  return Math.max(MIN_HIT, Math.min(100, chance));
}

function roll(s, chancePct) {
  if (!s.luck) return chancePct > 0;
  return s.rng() * 100 < chancePct;
}

function rollCrit(s, chancePct) {
  if (!s.luck) return false;
  return s.rng() * 100 < chancePct;
}

function addStatus(s, targetKey, kind, amount) {
  if (targetKey === 'player' && kind === 'poison' && owns(s, 'poisonProof')) {
    emit(s, { type: 'treasure', id: 'poisonProof' });
    return;
  }
  s[targetKey].status[kind] += amount;
  emit(s, { type: 'status', target: targetKey, kind, amount });
}

function tickStatus(unit) {
  if (unit.status.vulnerable > 0) unit.status.vulnerable -= 1;
  if (unit.status.weak > 0) unit.status.weak -= 1;
}

function checkEnd(s) {
  if (s.phase === 'won' || s.phase === 'lost') return;
  if (s.enemy.hp <= 0) {
    s.phase = 'won';
    emit(s, { type: 'won' });
  } else if (s.player.hp <= 0) {
    s.phase = 'lost';
    emit(s, { type: 'lost' });
  }
}

// 적이 피해를 받은 뒤: 파기, 광폭, 2단계
function afterEnemyHurt(s, amount) {
  const e = s.enemy;
  if (e.hp <= 0) return;
  e.turnDamage += amount;
  const it = e.intent;
  if (s.phase === 'player' && it.charge && e.status.stun === 0 && e.turnDamage >= breakAtOf(e, it)) {
    e.status.stun = 1;
    emit(s, { type: 'break', name: it.name });
    addGauge(s, 'break');
  }
  checkFoil(s);
  if (e.hp <= 0) return;
  const def = ENEMIES[e.id];
  // 연무혁 위장 균열: 1단계에서 한 턴에 큰 피해를 줄 때마다 (턴마다 한 번)
  const R = e.rule && RULES[e.rule.id];
  if (R?.bigTurn && s.phase === 'player' && !e.bigTurnHit && !e.phase2Done && e.turnDamage >= R.bigTurn) {
    e.bigTurnHit = true;
    addGauge(s, 'bigTurn');
    if (e.hp <= 0 || e.phase2Done) return;
  }
  if (has(e, 'berserk') && !e.berserkDone && e.hp <= e.maxHp / 2) {
    e.berserkDone = true;
    emit(s, { type: 'trait', trait: 'berserk' });
    addStatus(s, 'enemy', 'strength', 3);
  }
  const p2 = def.phase2;
  if (p2 && !e.phase2Done && e.hp <= e.maxHp * p2.at) enterPhase2(s);
}

// 두목 2단계로 (체력 문턱, 또는 13단계 규칙이 앞당김 — noStrength 면 2단계 기세를 받지 못함)
function enterPhase2(s, { noStrength = false } = {}) {
  const e = s.enemy;
  const p2 = ENEMIES[e.id].phase2;
  if (!p2 || e.phase2Done) return;
  e.phase2Done = true;
  if (p2.title) e.title = p2.title;
  if (p2.traits) e.traits = [...new Set([...e.traits, ...p2.traits])].filter((t) => !(e.removedTraits ?? []).includes(t));
  if (p2.evasion !== undefined) e.evasion = p2.evasion;
  e.pattern = p2.pattern;
  e.patternMode = p2.patternMode ?? 'cycle';
  e.patternIndex = 0;
  e.intent = e.pattern[0];
  e.intentHidden = false;
  e.pending = null;
  e.breakOverride = null;
  if (p2.react !== undefined) e.react = p2.react;
  if (p2.reactMoves) e.reactMoves = { ...e.reactMoves, ...p2.reactMoves };
  if (p2.foil !== undefined) e.foil = p2.foil;
  emit(s, { type: 'phase', text: p2.text, title: e.title });
  const p2s = noStrength ? 0 : Math.max(0, (p2.strength ?? 0) + (e.p2Strength ?? 0));
  if (p2s) addStatus(s, 'enemy', 'strength', p2s);
}

// 점혈 게이지
function addPoint(s, n) {
  const e = s.enemy;
  if (e.status.stun > 0) {
    e.status.point = Math.min(e.pointMax - 1, e.status.point + n);
    emit(s, { type: 'status', target: 'enemy', kind: 'point', amount: n });
    return;
  }
  e.status.point += n;
  emit(s, { type: 'status', target: 'enemy', kind: 'point', amount: n });
  if (e.status.point >= e.pointMax) {
    e.status.point = 0;
    e.pointMax += POINT_STEP;
    e.status.stun = 1;
    // 적 차례(함정) 중에 차면 이번 수는 그대로, 다음 차례에 굳음 (BUG-045)
    emit(s, { type: 'stun', reason: 'point', next: s.phase === 'enemy' });
    addGauge(s, 'pointFull');
  }
}

export function canPlay(s, uid) {
  if (s.phase !== 'player') return false;
  const card = s.hand.find((c) => c.uid === uid);
  if (!card) return false;
  const c = cardStats(card);
  if (c.unplayable) return false;
  if (c.goldCost && purse(s) < c.goldCost) return false;
  // 체력을 대가로 쓰는 무공은 대가보다 체력이 많아야 함 (스스로 쓰러지지 않게)
  return cardCost(s, c) <= s.player.energy && (!c.hpCost || s.player.hp > c.hpCost);
}

// 이번에 낼 때 드는 내공 (15단계 내력 35: 이 전투 첫 심법 유지 카드 -1)
export function cardCost(s, c) {
  if (c.power && s.bonusFx?.powerDiscount && !s.powerDiscountUsed) return Math.max(0, c.cost - s.bonusFx.powerDiscount);
  return c.cost;
}

// 전투 중 쓸 수 있는 은자
export function purse(s) {
  return Math.max(0, (s.purse ?? 0) + s.goldGained);
}

// 혈투: 내 체력이 절반 이하
export function desperateActive(s) {
  return s.player.hp <= s.player.maxHp / 2;
}

export function addMagi(s, n) {
  const p = s.player;
  const before = p.magi;
  p.magi = Math.max(0, Math.min(MAGI_MAX, p.magi + n));
  if (p.magi !== before) emit(s, { type: 'magi', amount: p.magi - before, total: p.magi });
}

// 7-D 보물 공통 효과: 첫 턴(start*)과 매 턴(turn*)
function applyTreasureFx(s) {
  const groups = s.turn === 1 ? ['startStatus', 'turnStatus'] : ['turnStatus'];
  for (const g of groups) {
    const fx = tfxObj(s, g);
    if (!Object.keys(fx).length) continue;
    for (const id of treasureFxIds(s, g)) emit(s, { type: 'treasure', id });
    for (const k of ['strength', 'evasion', 'insight', 'guard']) if (fx[k]) addStatus(s, 'player', k, fx[k]);
    if (fx.magi) addMagi(s, fx.magi);
    if (fx.draw) s.pendingDraw = (s.pendingDraw ?? 0) + fx.draw;
    if (fx.energy) s.pendingEnergy = (s.pendingEnergy ?? 0) + fx.energy;
  }
  const eg = s.turn === 1 ? ['startEnemy', 'turnEnemy'] : ['turnEnemy'];
  for (const g of eg) {
    const fx = tfxObj(s, g);
    if (!Object.keys(fx).length || s.enemy.hp <= 0) continue;
    for (const id of treasureFxIds(s, g)) emit(s, { type: 'treasure', id });
    if (fx.weak) addStatus(s, 'enemy', 'weak', fx.weak);
    if (fx.vulnerable) addStatus(s, 'enemy', 'vulnerable', fx.vulnerable);
    if (fx.poison) poisonEnemy(s, fx.poison);
    if (fx.point) addPoint(s, fx.point);
  }
}

// 심법 유지: 매 턴 시작에 적용
function applyPowers(s) {
  for (const pw of s.powers ?? []) {
    emit(s, { type: 'power', card: pw.card });
    const f = pw.fx;
    if (f.strength) addStatus(s, 'player', 'strength', f.strength);
    if (f.evasion) addStatus(s, 'player', 'evasion', f.evasion);
    if (f.riposte) addStatus(s, 'player', 'riposte', f.riposte);
    if (f.guard) addStatus(s, 'player', 'guard', f.guard);
    if (f.insight) addStatus(s, 'player', 'insight', f.insight);
    if (f.magi) addMagi(s, f.magi);
    if (f.energy) s.pendingEnergy = (s.pendingEnergy ?? 0) + f.energy;
    if (f.draw) s.pendingDraw = (s.pendingDraw ?? 0) + f.draw;
    if (s.enemy.hp > 0 && f.poison) poisonEnemy(s, f.poison);
    if (s.enemy.hp > 0 && f.point) addPoint(s, f.point);
  }
}

// 함정: 적이 공격하는 순간 먼저 발동. 적이 쓰러지면 true
function springTraps(s) {
  const e = s.enemy;
  if (!s.traps?.length) return false;
  const traps = s.traps;
  s.traps = [];
  for (const t of traps) {
    if (e.hp <= 0) break;
    emit(s, { type: 'trap', card: t.card });
    if (t.damage) {
      const dmg = computeDamage(s.player, e, t.damage + tfx(s, 'trapBonus'));
      e.hp = Math.max(0, e.hp - dmg);
      emit(s, { type: 'damage', target: 'enemy', amount: dmg, thrown: true, trap: true });
      afterEnemyHurt(s, dmg);
    }
    if (e.hp > 0) {
      if (t.poison) poisonEnemy(s, t.poison);
      if (t.weak) addStatus(s, 'enemy', 'weak', t.weak);
      if (t.vulnerable) addStatus(s, 'enemy', 'vulnerable', t.vulnerable);
      if (t.point) addPoint(s, t.point);
    }
  }
  checkEnd(s);
  return s.phase === 'won';
}

// 손에서 버려지는 카드: 암기면 던져짐
function discardFromHand(s, card) {
  const c = cardStats(card);
  s.discard.push(card);
  if (!c.thrown || s.enemy.hp <= 0) return;
  const p = s.player;
  const e = s.enemy;
  emit(s, { type: 'thrown', card: card.id });
  const dmg = computeDamage(p, e, c.thrown + (owns(s, 'knifePouch') ? 3 : 0) + tfx(s, 'thrownBonus'));
  e.hp = Math.max(0, e.hp - dmg);
  emit(s, { type: 'damage', target: 'enemy', amount: dmg, thrown: true });
  if (s.phase === 'player') s.turnLog.hits += 1; // 암기도 한 타 (독안귀 끊기·석무 균열)
  afterEnemyHurt(s, dmg);
  checkCrack(s);
  if (e.hp > 0 && c.thrownPoison) poisonEnemy(s, c.thrownPoison);
  checkEnd(s);
}

// 입마를 이번 전투 덱(뽑을 패)에 섞음
function addCurse(s, n) {
  for (let i = 0; i < n; i++) {
    const card = { uid: s.nextUid++, id: 'qiDeviation', upgraded: false };
    const at = Math.floor(s.rng() * (s.drawPile.length + 1));
    s.drawPile.splice(at, 0, card);
  }
  emit(s, { type: 'curse', amount: n });
}

// 연계 조건: 이번 턴에 이미 초식을 썼는가
export function comboActive(s) {
  return s.turnAttacks > 0;
}

// 카드 한 타의 기본 피해 (조건부 추가 피해 포함)
export function cardBaseDamage(s, c) {
  let base = c.damage ?? 0;
  if (c.bonusIfAttacking && s.enemy.intent.damage && !s.enemy.intentHidden) base += c.bonusIfAttacking;
  if (c.combo && comboActive(s)) base += c.combo;
  if (c.perAttack) base += c.perAttack * s.turnAttacks;
  if (c.dirty && isDebuffed(s.enemy)) base *= 2;
  if (c.dirtyBonus && isDebuffed(s.enemy)) base += c.dirtyBonus;
  if (c.hpCost && s.treasures?.has('bloodJade')) base += 3;
  if (c.desperate && desperateActive(s)) base += c.desperate;
  if (c.swordQi) base += c.swordQi * (s.turnCards ?? 0);
  if (c.opener && !(s.turnAttacks > 0)) base += c.opener; // 발도: 이번 턴 첫 초식이면 (BUG-063, 심법·물품은 세지 않음)
  if (c.bloodPact) base += c.bloodPact * Math.floor((s.player.maxHp - s.player.hp) / 10);
  if (c.consumeCurse && s.hand.some((x) => CARDS[x.id].unplayable)) base += c.consumeCurse;
  if (c.magiSpend) base += c.magiSpend * (s.player.magi ?? 0);
  return base;
}

// 마기 자체 효과: 쌓인 마기 6마다(MAGI_PER_BONUS) 초식 한 타 피해 +1 (마기를 쓰는 무공은 쓰기 전 마기 기준)
export function magiBonus(s) {
  return Math.min(3, Math.floor((s.player.magi ?? 0) / MAGI_PER_BONUS));
}

// 보물까지 더한 한 타 기본 피해 (기세·내상 적용 전)
function cardDamageBase(s, c) {
  let base = cardBaseDamage(s, c) + magiBonus(s);
  if (owns(s, 'chainArt') && comboActive(s)) base += 2;
  if (owns(s, 'drunkenFist')) base += s.player.missStreak * 3;
  base += tfx(s, 'attackBonus');
  if (s.cls !== 'assassin') base += tfx(s, 'nonThrowerAttack'); // 암기를 안 쓰는 계열 (BUG-065)
  if (comboActive(s)) base += tfx(s, 'comboBonus');
  if (c.hpCost) base += tfx(s, 'hpCostBonus');
  if (isDebuffed(s.enemy)) base += tfx(s, 'debuffBonus');
  if (purse(s) >= 60) base += tfx(s, 'richBonus');
  if (desperateActive(s)) base += tfx(s, 'desperateBonus');
  return base;
}

// 손패에 보여 줄 한 타 실제 피해 (치명·철포삼 제외) — BUG-015
export function cardPreviewDamage(s, c) {
  if (!c.damage) return 0;
  return computeDamage(s.player, s.enemy, cardDamageBase(s, c));
}

// 비열한 수의 조건: 흐트러짐·중독·굳음
export function isDebuffed(unit) {
  return unit.status.weak > 0 || unit.status.poison > 0 || unit.status.stun > 0;
}

// 적에게 거는 중독 (독낭이 있으면 +1 — BUG-036)
function poisonEnemy(s, n) {
  addStatus(s, 'enemy', 'poison', n + (owns(s, 'poisonSac') ? 1 : 0) + tfx(s, 'poisonBonus'));
}

export function cardHits(s, c) {
  return (c.hits ?? 1) + (c.comboHits && comboActive(s) ? c.comboHits : 0);
}

// 카드 사용. 성공하면 true.
export function playCard(s, uid) {
  if (!canPlay(s, uid)) return false;
  const idx = s.hand.findIndex((c) => c.uid === uid);
  const card = s.hand[idx];
  const c = cardStats(card);
  const p = s.player;
  const e = s.enemy;

  p.energy -= cardCost(s, c);
  if (c.power && s.bonusFx?.powerDiscount && !s.powerDiscountUsed) s.powerDiscountUsed = true;
  s.hand.splice(idx, 1);
  emit(s, { type: 'play', card: card.id, attack: !!(c.damage || c.burst) });
  s.turnLog.cards.push(card.id);
  if (!c.damage && !c.burst) {
    s.turnLog.skills += 1;
    // 곽패 덫: 심법·물품을 쓰면 하나 걷힘 (사파 함정은 더 — 덫 대 덫)
    if (e.snares > 0) clearSnares(s, c.trap ? (ENEMIES[e.id]?.trapClears ?? 1) : 1);
  } else {
    s.turnLog.attacks += 1;
    if (e.status.counter > 0) s.turnLog.intoCounter += 1;
    // 남은 덫은 초식을 쓸 때 하나씩 밟힘
    if (e.snares > 0 && e.hp > 0) {
      e.snares -= 1;
      const hurt = 5;
      p.hp = Math.max(0, p.hp - hurt);
      emit(s, { type: 'ruleFx', id: 'snare', text: `덫을 밟았다! (남은 덫 ${e.snares})` });
      emit(s, { type: 'damage', target: 'player', amount: hurt, snare: true });
      checkEnd(s);
      if (s.phase === 'lost') return true;
    }
  }
  if (c.goldCost) {
    s.goldGained -= c.goldCost;
    emit(s, { type: 'gold', amount: -c.goldCost });
  }
  if (c.hpCost) {
    p.hp -= c.hpCost;
    emit(s, { type: 'damage', target: 'player', amount: c.hpCost, blood: true });
    addMagi(s, 1 + (s.bloodSea ? 2 : 0)); // 피를 내주면 마기가 쌓임
  }
  if (c.burst && e.hp > 0) {
    // 독 터뜨리기: 쌓인 중독을 한 번에 피해로
    let dmg = e.status.poison * c.burst;
    if (e.status.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
    e.status.poison = 0;
    e.hp = Math.max(0, e.hp - dmg);
    emit(s, { type: 'damage', target: 'enemy', amount: dmg, poison: true, burst: true });
    afterEnemyHurt(s, dmg);
    s.turnAttacks += 1;
  }

  if (c.strength) addStatus(s, 'player', 'strength', c.strength);
  if (c.evasion) addStatus(s, 'player', 'evasion', c.evasion);
  if (c.riposte) addStatus(s, 'player', 'riposte', c.riposte + tfx(s, 'riposteBonus'));
  if (c.guard) addStatus(s, 'player', 'guard', c.guard);
  if (c.damage) {
    const insight = p.status.insight > 0;
    if (insight) p.status.insight -= 1;
    const hits = cardHits(s, c);
    const base = cardDamageBase(s, c);
    if (c.consumeCurse) {
      const ci = s.hand.findIndex((x) => CARDS[x.id].unplayable);
      if (ci >= 0) {
        s.exhausted.push(...s.hand.splice(ci, 1));
        emit(s, { type: 'purge', amount: 1 });
      }
    }
    const critChance = PLAYER_CRIT + (c.crit ?? 0) + (owns(s, 'blueSteel') ? 10 : 0) + tfx(s, 'critBonus');
    let landed = 0;
    let dealt = 0;
    // 연화가 외운 초식을 또 쓰면 받아침: 피해 절반, 끝나고 3 되받음
    const read = e.readCard && e.readCard === card.id;
    if (read) emit(s, { type: 'ruleFx', id: 'read', text: '「손목이 먼저 알아」 — 연화가 받아친다' });
    for (let h = 0; h < hits && e.hp > 0; h++) {
      if (!roll(s, insight || c.sure ? 100 : playerHitChance(s, c))) {
        p.missStreak += 1;
        emit(s, { type: 'miss', target: 'enemy', hit: h, of: hits });
        continue;
      }
      p.missStreak = 0;
      landed += 1;
      const crit = insight || rollCrit(s, critChance);
      let dmg = computeDamage(p, e, base);
      if (crit) dmg = Math.floor(dmg * CRIT_MULT);
      let guarded = false;
      if (read) dmg = Math.floor(dmg / 2);
      if (has(e, 'ironBody') && !e.ironUsed && !(e.ironOff > 0) && dmg > 0) {
        e.ironUsed = true;
        dmg = Math.ceil(dmg / 2);
        guarded = true;
      }
      if (e.aegis > 0 && dmg > 0) {
        // 우문혁 호신강기: 초식 피해만 먼저 깎음 (마기를 쓴 초식은 강기를 두 배로 깎음 — 정마 결전)
        const rate = c.magiSpend && ENEMIES[e.id]?.magiBreaksAegis ? 2 : 1;
        const blocked = Math.min(dmg, Math.ceil(e.aegis / rate));
        e.aegis = Math.max(0, e.aegis - blocked * rate);
        dmg -= blocked;
        guarded = true;
        emit(s, { type: 'ruleFx', id: 'aegis', text: e.aegis > 0 ? `호신강기가 막았다 (남은 강기 ${e.aegis})` : '호신강기가 깨졌다!' });
      }
      dealt += dmg;
      e.hp = Math.max(0, e.hp - dmg);
      emit(s, { type: 'damage', target: 'enemy', amount: dmg, crit, guarded, hit: h, of: hits });
      s.turnLog.hits += 1;
      afterEnemyHurt(s, dmg);
      if (crit) addGauge(s, 'crit');
      checkCrack(s);
      if (c.lifesteal && dmg > 0) {
        const before = p.hp;
        p.hp = Math.min(p.maxHp, p.hp + Math.floor(dmg * (c.lifesteal + tfx(s, 'lifestealBonus'))));
        if (p.hp > before) emit(s, { type: 'heal', target: 'player', amount: p.hp - before });
      }
    }
    s.turnLog.cardDmg[card.id] = Math.max(s.turnLog.cardDmg[card.id] ?? 0, dealt);
    if (read && e.hp > 0 && p.hp > 0) {
      p.hp = Math.max(0, p.hp - 3);
      emit(s, { type: 'damage', target: 'player', amount: 3, counter: true });
      checkEnd(s);
    }
    if (e.hp > 0 && landed > 0) {
      if (c.vulnerable) addStatus(s, 'enemy', 'vulnerable', c.vulnerable);
      if (c.weak) addStatus(s, 'enemy', 'weak', c.weak);
      if (c.poison) poisonEnemy(s, c.poison);
      if (c.point) addPoint(s, c.point + (owns(s, 'meridianChart') ? 3 : 0));
    }
    // 반격 자세: 초식 한 장마다 되받아침
    if (e.hp > 0 && e.status.counter > 0) {
      const dmg = computeDamage(e, p, e.status.counter);
      p.hp = Math.max(0, p.hp - dmg);
      emit(s, { type: 'damage', target: 'player', amount: dmg, counter: true });
      if (e.counterOnce) {
        // 서툰 반격 (쌍아): 첫 초식 한 장에만 되받고 풀림
        e.status.counter = 0;
        e.counterOnce = false;
        emit(s, { type: 'ruleFx', id: 'counterOnce', text: '반격 자세가 풀렸다' });
      }
    }
    s.turnAttacks += 1;
    if (c.magiSpend && p.magi > 0) addMagi(s, -p.magi);
  } else if (e.hp > 0) {
    // 심법으로 거는 약화 (모래 뿌리기 등)
    if (c.weak) addStatus(s, 'enemy', 'weak', c.weak);
    if (c.vulnerable) addStatus(s, 'enemy', 'vulnerable', c.vulnerable);
    if (c.poison) poisonEnemy(s, c.poison);
    if (c.point) addPoint(s, c.point + (owns(s, 'meridianChart') ? 3 : 0));
  }
  if (c.gold) {
    s.goldGained += c.gold;
    emit(s, { type: 'gold', amount: c.gold });
  }
  if (c.insight) addStatus(s, 'player', 'insight', c.insight);
  if (c.energy) p.energy += c.energy;
  if (c.bribe && e.hp > 0) {
    // 매수: 두목은 돈으로 안 움직임 → 흐트러뜨리는 데 그침
    if (e.tier === 'boss') addStatus(s, 'enemy', 'weak', 2);
    else {
      e.status.stun = 1;
      emit(s, { type: 'stun', reason: 'bribe' });
    }
  }
  if (c.poisonKeep) s.poisonKeep = true;
  if (c.steal && e.hp > 0) {
    if (e.aegis > 0) {
      e.aegis = 0; // 흰 학의 전낭 — 훔치면 강기가 흩어짐
      emit(s, { type: 'ruleFx', id: 'aegis', text: '강기의 맥을 훔쳤다 — 호신강기가 흩어진다' });
    }
    const had = Math.max(0, e.status.strength);
    e.status.strength -= c.steal;
    emit(s, { type: 'status', target: 'enemy', kind: 'strength', amount: -c.steal });
    const gain = Math.min(c.steal, had);
    if (gain) addStatus(s, 'player', 'strength', gain);
  }
  if (c.trap) {
    s.traps.push({ ...c.trap, card: card.id });
    emit(s, { type: 'trapSet', card: card.id });
  }
  if (c.power) {
    s.powers.push({ fx: c.power, card: card.id });
    emit(s, { type: 'powerSet', card: card.id });
  }
  if (c.bloodSea) s.bloodSea = true;
  if (c.magiDouble) addMagi(s, p.magi);
  if (c.magi) addMagi(s, c.magi);
  if (c.purge) {
    const curses = s.hand.filter((x) => CARDS[x.id].unplayable);
    s.hand = s.hand.filter((x) => !CARDS[x.id].unplayable);
    s.exhausted.push(...curses);
    if (curses.length) {
      emit(s, { type: 'purge', amount: curses.length });
      addMagi(s, curses.length * 2);
    }
  }
  if (c.curse) addCurse(s, c.curse);
  if (c.exhaust || c.power) s.exhausted.push(card);
  else s.discard.push(card);
  s.turnCards = (s.turnCards ?? 0) + 1;
  let draw = c.draw ?? 0;
  if (c.redraw) {
    // 칼 바꿔 쥐기: 손패를 모두 버리고(암기는 던져짐) 그만큼 다시 뽑음
    const hand = s.hand;
    s.hand = [];
    for (const x of hand) discardFromHand(s, x);
    draw += hand.length;
  }
  if (c.throwAll) {
    const knives = s.hand.filter((x) => CARDS[x.id].thrown);
    s.hand = s.hand.filter((x) => !CARDS[x.id].thrown);
    for (const x of knives) discardFromHand(s, x);
  }
  if (draw && s.phase === 'player') drawCards(s, draw);

  checkEnd(s);
  checkReact(s);
  return true;
}

// 행낭 물품 사용 (내 차례, 내공 안 씀). 성공하면 true
export function useItem(s, index) {
  if (s.phase !== 'player') return false;
  const id = s.bag[index];
  const it = CONSUMABLES[id];
  if (!it) return false;
  s.bag.splice(index, 1);
  const p = s.player;
  const e = s.enemy;
  emit(s, { type: 'item', id });
  s.turnLog.skills += 1;
  if (it.heal) {
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + it.heal);
    emit(s, { type: 'heal', target: 'player', amount: p.hp - before });
  }
  if (it.cleanse) {
    p.status.poison = 0;
    p.status.vulnerable = 0;
    p.status.weak = 0;
    emit(s, { type: 'status', target: 'player', kind: 'cleanse', amount: 0 });
  }
  if (it.evasion) addStatus(s, 'player', 'evasion', it.evasion);
  if (it.energy) p.energy += it.energy;
  if (it.draw) drawCards(s, it.draw);
  if (it.damage) {
    let dmg = it.damage;
    if (e.status.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
    e.hp = Math.max(0, e.hp - dmg);
    emit(s, { type: 'damage', target: 'enemy', amount: dmg, item: true });
    afterEnemyHurt(s, dmg);
  }
  if (e.hp > 0) {
    if (it.poison) poisonEnemy(s, it.poison);
    if (it.point) addPoint(s, it.point);
  }
  checkEnd(s);
  checkReact(s);
  return true;
}

// 턴 종료: 손패를 버리고(암기는 던져지고, 입마는 대가를 치름) 적 차례로 넘어감
// 암기로 적이 쓰러지면 phase 는 'won'
export function endPlayerTurn(s) {
  if (s.phase !== 'player') return false;
  const hand = s.hand;
  s.hand = [];
  const p = s.player;
  for (const card of hand) {
    // 암기로 이미 이겼으면 남은 카드는 그냥 버림 (승리 뒤 대가 없음) — BUG-026
    if (s.phase !== 'player') {
      s.discard.push(card);
      continue;
    }
    if (CARDS[card.id].unplayable) {
      const loss = Math.min(CURSE_HP, p.hp - 1); // 입마로는 쓰러지지 않음
      if (loss > 0) {
        p.hp -= loss;
        emit(s, { type: 'damage', target: 'player', amount: loss, blood: true, curse: true });
      }
      addMagi(s, 1 + tfx(s, 'curseMagi'));
    }
    discardFromHand(s, card);
  }
  if (s.phase !== 'player') return true;
  // 반격 자세를 초식 없이 넘김 (무명 간파)
  if (s.enemy.status.counter > 0 && s.turnLog.attacks === 0) addGauge(s, 'counterIgnored');
  checkReact(s, true); // 턴 끝: 내 상태(체력·마기·호신)로 거는 응수
  if (s.phase !== 'player') return true;
  tickStatus(s.player);
  s.phase = 'enemy';
  return true;
}

function setNextIntent(s) {
  const e = s.enemy;
  const n = e.pattern.length;
  e.fromPending = false;
  if (e.pending) {
    // 응수로 밀린 원래 수가 이번 차례 (패턴 자리는 그대로)
    e.intent = e.pending;
    e.pending = null;
    e.fromPending = true;
  } else if (e.patternMode === 'random' && n > 1) {
    let next = Math.floor(s.rng() * (n - 1));
    if (next >= e.patternIndex) next += 1; // 같은 수 연속 금지
    e.patternIndex = next;
  } else {
    e.patternIndex = (e.patternIndex + 1) % n;
  }
  e.intent = e.pattern[e.patternIndex];
  e.intentHidden = s.luck && has(e, 'feint') && !e.intent.charge && s.rng() < 0.4;
  if (s.foresight >= 2) e.intentHidden = false; // 나를 죽인 적의 허초는 이미 겪어 봤다
}

// 적 행동 실행 후, 전투가 계속되면 다음 플레이어 턴 시작
export function runEnemyTurn(s) {
  if (s.phase !== 'enemy') return false;
  const e = s.enemy;
  const p = s.player;
  e.status.counter = 0; // 반격 자세는 적이 움직이면 풀림
  e.counterOnce = false;
  e.riposteGauge = false;
  if (e.ironOff > 0) e.ironOff -= 1;
  let phaseShift = false;
  const wasCharge = !!e.intent?.charge;

  e.poisonBefore = e.status.poison; // 만독 역류는 차례 시작의 중독이 줄기 전 값으로 (화면에 보이던 값)
  if (tickPoison(s, 'enemy')) return true;

  if (e.status.stun > 0) {
    e.status.stun = 0;
    emit(s, { type: 'enemyAct', name: '몸이 굳어 움직이지 못한다', stunned: true });
  } else {
    const act = e.intent;
    const wasPhase2 = e.phase2Done;
    if (act.damage && springTraps(s)) return true;
    // 함정 피해로 2단계에 들어가면 이 차례는 전환으로 끝나고, 2단계 첫 수를 다음 의도로 보여 줌 (BUG-038)
    if (!wasPhase2 && e.phase2Done) phaseShift = true;
    else {
      enemyAct(s, act);
      // 반격으로 2단계에 들어가면 2단계 첫 수를 다음 의도로
      if (!wasPhase2 && e.phase2Done) phaseShift = true;
    }
  }
  tickStatus(e);
  if (e.postTick && e.hp > 0) {
    // 적이 스스로 드러낸 틈 (마삼: 돌진 뒤 무방비) — 다음 내 턴 동안
    for (const [k, v] of Object.entries(e.postTick)) addStatus(s, 'enemy', k, v);
  }
  e.postTick = null;
  if (wasCharge) e.breakOverride = null;
  if (!phaseShift) setNextIntent(s);

  checkEnd(s);
  if (s.phase === 'enemy') startPlayerTurn(s);
  return true;
}

// 반격(8-A, 무당 등): 적이 한 타 공격할 때마다 n 피해로 되받아침, 피하면 2배
function riposte(s, dodged) {
  const p = s.player;
  const e = s.enemy;
  if (p.status.riposte <= 0 || e.hp <= 0 || p.hp <= 0) return;
  const dmg = computeDamage(p, e, p.status.riposte * (dodged ? 2 : 1));
  e.hp = Math.max(0, e.hp - dmg);
  emit(s, { type: 'damage', target: 'enemy', amount: dmg, riposte: true, dodged });
  afterEnemyHurt(s, dmg);
  if (!e.riposteGauge) {
    e.riposteGauge = true;
    addGauge(s, 'riposte');
  }
  checkEnd(s);
}

// 적의 한 수 (공격·기세·회복·디버프·반격 자세)
function enemyAct(s, act) {
  const e = s.enemy;
  const p = s.player;
  if (e.foiled && act === e.intent) {
    // 끊기: 예고한 수가 무산됨
    emit(s, { type: 'enemyAct', name: act.name, foiled: true });
    return;
  }
  emit(s, { type: 'enemyAct', name: act.name, charge: !!act.charge });
  const heal = enemyHealAmount(s, act);
  if (backlashOn(s, act, e.poisonBefore ?? e.status.poison)) {
    // 만독 역류 (당철): 몸에 독이 너무 많으면 흡독이 거꾸로 — 회복 대신 피해, 한 차례 굳음
    e.hp = Math.max(0, e.hp - heal);
    emit(s, { type: 'ruleFx', id: 'backlash', text: act.backlashText ?? '독이 역류한다' });
    emit(s, { type: 'damage', target: 'enemy', amount: heal, poison: true });
    checkEnd(s);
    if (e.hp > 0) {
      e.status.stun = 1;
      emit(s, { type: 'stun', reason: 'rule', next: true });
    }
    return;
  }
  if (act.strength) addStatus(s, 'enemy', 'strength', act.strength);
  if (act.snares) {
    e.snares += act.snares;
    emit(s, { type: 'ruleFx', id: 'snare', text: `길목에 덫 ${act.snares}개 — 심법·물품으로 걷어 낼 수 있다` });
  }
  if (act.aegis) {
    e.aegis = Math.max(e.aegis, act.aegis);
    emit(s, { type: 'ruleFx', id: 'aegis', text: `호신강기 ${e.aegis} — 초식 피해를 먼저 막는다` });
  }
  if (heal) {
    const before = e.hp;
    e.hp = Math.min(e.maxHp, e.hp + heal);
    emit(s, { type: 'heal', target: 'enemy', amount: e.hp - before });
  }
  if (act.damage) {
    const hits = act.hits ?? 1;
    let landed = 0;
    // 공격 도중 반격으로 2단계·광폭이 켜져도 이 공격은 예고대로 (BUG-054):
    // 2단계로 넘어가면 남은 타는 멈추고, 기세는 공격을 시작할 때 값으로 셈
    const wasPhase2 = e.phase2Done;
    const atk = { ...e, status: { ...e.status } };
    for (let h = 0; h < hits && p.hp > 0 && e.hp > 0 && !(e.phase2Done && !wasPhase2); h++) {
      if (!roll(s, enemyHitChance(s, act))) {
        emit(s, { type: 'miss', target: 'player', dodge: p.status.evasion > 0, hit: h, of: hits });
        riposte(s, true);
        continue;
      }
      if (p.shield) {
        p.shield = false;
        emit(s, { type: 'shield', target: 'player' });
        continue;
      }
      const crit = !owns(s, 'mirror') && rollCrit(s, e.crit);
      atk.status.weak = e.status.weak;
      let dmg = computeDamage(atk, p, act.damage);
      if (crit) dmg = Math.floor(dmg * CRIT_MULT);
      let fullyGuarded = false;
      if (p.status.guard > 0 && dmg > 0 && !act.pierceGuard) {
        // 호신: 이번 적 차례 동안 받는 피해를 남은 만큼 막음. 다 막으면 안 맞은 것 (BUG-055: 독·흐트러짐도 안 묻음)
        const blocked = Math.min(p.status.guard, dmg);
        p.status.guard -= blocked;
        dmg -= blocked;
        fullyGuarded = dmg === 0;
        emit(s, { type: 'guard', amount: blocked });
      }
      if (!fullyGuarded) {
        landed += 1;
        if (ENEMIES[e.id]?.bloodAltar && dmg > 0) e.bloodMark += 1; // 위극 피의 제단: 내가 맞을 때마다 혈지
      }
      p.hp = Math.max(0, p.hp - dmg);
      emit(s, { type: 'damage', target: 'player', amount: dmg, crit, hit: h, of: hits });
      riposte(s, false);
      if (s.magiOnHit && dmg > 0) addMagi(s, 1);
      if (has(e, 'drain') && dmg > 0) {
        const before = e.hp;
        e.hp = Math.min(e.maxHp, e.hp + Math.ceil(dmg / 2));
        if (e.hp > before) emit(s, { type: 'heal', target: 'enemy', amount: e.hp - before });
        addGauge(s, 'drain', e.hp - before); // 실제로 회복한 양만
      }
      if (has(e, 'venom') && p.hp > 0 && !fullyGuarded) addStatus(s, 'player', 'poison', 1);
    }
    if (e.hp <= 0 || (e.phase2Done && !wasPhase2)) return;
    if (p.hp > 0 && landed > 0) {
      if (act.weak) addStatus(s, 'player', 'weak', act.weak);
      if (act.vulnerable) addStatus(s, 'player', 'vulnerable', act.vulnerable);
      if (act.poison) addStatus(s, 'player', 'poison', act.poison);
      if (act.bind) addStatus(s, 'player', 'bind', act.bind);
    }
    // 숨긴 공격을 다 막거나 피함 (무명 간파)
    if (landed === 0 && e.intentHidden && act === e.intent) addGauge(s, 'feintDodged');
    if (act.selfAfter) {
      // 큰 수 뒤의 틈 (마삼 돌진): 철포삼이 꺼지고 무방비, 빗나가거나 다 막히면 더 길게
      const a = act.selfAfter;
      e.ironOff = Math.max(e.ironOff, landed === 0 && a.ironOffMiss ? a.ironOffMiss : a.ironOff ?? 0);
      const st = landed === 0 && a.statusMiss ? a.statusMiss : a.status;
      if (st) e.postTick = { ...st };
      emit(s, { type: 'ruleFx', id: 'selfAfter', text: a.text });
    }
  } else if (p.hp > 0) {
    if (act.weak) addStatus(s, 'player', 'weak', act.weak);
    if (act.vulnerable) addStatus(s, 'player', 'vulnerable', act.vulnerable);
    if (act.poison) addStatus(s, 'player', 'poison', act.poison);
  }
  if (act.counter) {
    addStatus(s, 'enemy', 'counter', act.counter);
    e.counterOnce = !!act.counterOnce;
  }
}

// 만독 역류가 걸리는가 (당철)
export function backlashOn(s, act, poison = s.enemy.status.poison) {
  return !!act.backlash && poison >= act.backlash && enemyHealAmount(s, act) > 0;
}

// 적 회복량 (당철 흡독공: 내 중독 × n, 최소 m)
export function enemyHealAmount(s, act) {
  if (act.bloodHeal) return (act.heal ?? 0) + act.bloodHeal * (s.enemy.bloodMark ?? 0); // 피의 제단
  if (act.healPerPoison) return Math.max(act.healMin ?? 0, s.player.status.poison * act.healPerPoison);
  return act.heal ?? 0;
}

// 반격 자세 한 번에 실제로 되받는 피해 (적 기세·흐트러짐, 내 내상 반영) — BUG-023
// counter 를 주지 않으면 지금 걸려 있는 반격 자세 기준
export function counterDamage(s, counter = s.enemy.status.counter) {
  return counter > 0 ? computeDamage(s.enemy, s.player, counter) : 0;
}

// 화면에 보여줄 적의 다음 행동 (상태 효과 반영한 실제 피해)
export function intentPreview(s) {
  const e = s.enemy;
  if (e.status.stun > 0) return { name: '몸이 굳었다', stunned: true, damage: 0, hits: 1 };
  if (e.intentHidden) return { name: '허초', hidden: true, damage: 0, hits: 1 };
  const it = e.intent;
  const heal = enemyHealAmount(s, it);
  return {
    ...it,
    damage: it.damage ? computeDamage(e, s.player, it.damage) : 0,
    hits: it.hits ?? 1,
    hitChance: it.damage ? enemyHitChance(s, it) : 0,
    breakAt: breakAtOf(e, it),
    breakProgress: it.charge ? e.turnDamage : 0,
    counter: it.counter ? counterDamage(s, it.counter) : 0,
    ...(heal ? (backlashOn(s, it) ? { backlashDamage: heal, heal: 0 } : { heal }) : {}),
    foiled: e.foiled,
    reacted: e.reactedTurn === s.turn, // 응수로 바뀐 수
  };
}

// 회귀 지식 (11-C): 지난 생에 싸워 본 고수·두목은 그다음 수까지 보임. 무작위로 수를 고르는 적은 알 수 없음
export function foresightPreview(s) {
  if (!s.foresight) return null;
  const e = s.enemy;
  if (!e.pending && e.patternMode === 'random' && e.pattern.length > 1) return { unknown: true };
  // 응수로 밀린 수가 있으면 그것이 그다음 (13-A)
  const it = e.pending ?? e.pattern[(e.patternIndex + 1) % e.pattern.length];
  // 이번 수가 기세를 올리면 그다음 수는 오른 기세로 (BUG-085)
  const gain = e.intent?.strength && !e.intentHidden ? e.intent.strength : 0;
  const next = gain ? { ...e, status: { ...e.status, strength: e.status.strength + gain } } : e;
  return {
    ...it,
    damage: it.damage ? computeDamage(next, s.player, it.damage) : 0,
    // 두목 2단계가 남았거나 아직 안 걸린 응수가 있으면 바뀔 수 있음
    maybe: !!(ENEMIES[e.id]?.phase2 && !e.phase2Done) || (!!e.react?.length && e.reactedTurn !== s.turn),
    hits: it.hits ?? 1,
    counter: it.counter ? counterDamage(s, it.counter) : 0,
  };
}

export function takeEvents(s) {
  const ev = s.events;
  s.events = [];
  return ev;
}
