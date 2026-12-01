// 15단계 능력치 (docs/DESIGN-14.md 「능력치와 수련」)
// 다섯 능력치는 모두 10에서 시작한다. 다섯 다 10이면 지금 게임과 숫자가 같다 —
// 전투 효과는 언제나 「10과의 차이」로만 계산 (기존 전투 테스트가 그대로 통과하게).
// 수치는 모두 처음 값이며 밸런스에서 조정한다.

export const STAT_KEYS = ['body', 'qi', 'power', 'agility', 'insight'];
export const STAT_BASE = 10;
export const STAT_MAX = 99;
export const STAT_INFO = {
  body: { name: '근골', glyph: '筋', desc: '최대 체력 +2/점. 경지 20·35 첫 턴 호신, 50 쉬기 회복 +20%' },
  qi: { name: '내력', glyph: '氣', desc: '30·50 에서 내공 +1. 경지 20 쉬기 피로 회복 +10, 35 전투의 첫 심법 유지 내공 -1' },
  power: { name: '완력', glyph: '力', desc: '10점마다 초식 피해 +1 (최대 +4). 경지 20 치명 +5%, 35 첫 턴 기세 +1, 50 치명 +10%' },
  agility: { name: '신법', glyph: '身', desc: '명중 +¼%·회피 +½%/점 (회피 최대 20%). 경지 20 첫 턴 경공 +1, 35 반격 +1, 50 회피 최대 25%' },
  insight: { name: '오성', glyph: '悟', desc: '전투 효과 없음. 경지 20 배울 때 4장 중 고름, 35 배우기 2일, 50 첫 턴 손패 +1' },
};
export const REALMS = [20, 35, 50]; // 경지

export function createStats(init = {}) {
  const s = {};
  for (const k of STAT_KEYS) s[k] = clampStat(init[k] ?? STAT_BASE);
  return s;
}

export function clampStat(v) {
  return Math.max(1, Math.min(STAT_MAX, Math.round(Number(v) || STAT_BASE)));
}

// 저장에서 읽은 값 바로잡기 (없는 키는 10)
export function parseStats(raw) {
  return createStats(raw && typeof raw === 'object' ? raw : {});
}

// 경지를 넘을 때 얻는 것 (18-D 경지 돌파 연출 — 숫자는 statBonusFx·statPerks 와 같게)
export const REALM_PERKS = {
  body: { 20: '첫 턴 호신 3', 35: '첫 턴 호신 6', 50: '쉬기 회복 +20%' },
  qi: { 20: '쉬기 피로 회복 +10', 35: '첫 심법 유지 내공 -1', 50: '내공 상한 +1' },
  power: { 20: '치명 +5%', 35: '첫 턴 기세 +1', 50: '치명 +10%' },
  agility: { 20: '첫 턴 경공 +1', 35: '반격 +1', 50: '회피 최대 25%' },
  insight: { 20: '배울 때 4장 중 고름', 35: '배우기 2일', 50: '첫 턴 손패 +1' },
};

// before → after 사이에 새로 넘은 경지 [{ key, realm(20·35·50), perk }]
export function realmsCrossed(before, after) {
  const out = [];
  for (const key of Object.keys(STAT_INFO)) {
    const a = before?.[key] ?? STAT_BASE;
    const b = after?.[key] ?? STAT_BASE;
    for (const r of REALMS) if (a < r && b >= r) out.push({ key, realm: r, perk: REALM_PERKS[key][r] });
  }
  return out;
}

// 이 능력치가 넘은 경지 수 (0~3)
export function realmOf(v) {
  return REALMS.filter((r) => v >= r).length;
}

// 근골: 최대 체력 보정 (run.maxHp 에 더함 — 영약의 최대 체력과 같이 씀)
export function statMaxHp(stats) {
  return 2 * ((stats?.body ?? STAT_BASE) - STAT_BASE);
}

// 신법: 고정 회피 % (경지 50 이면 상한 25)
export function statEvasion(stats) {
  const a = stats?.agility ?? STAT_BASE;
  const cap = a >= 50 ? 25 : 20;
  return Math.max(0, Math.min(cap, Math.floor((a - STAT_BASE) / 2)));
}

// 전투에 넘기는 효과 (battle.js createBattle 의 bonusFx — 보물 fx 와 같은 키로 더해짐)
export function statBonusFx(stats) {
  if (!stats) return null;
  const { body, qi, power, agility, insight } = createStats(stats);
  const fx = {};
  const startStatus = {};
  const add = (obj, k, v) => { if (v) obj[k] = (obj[k] ?? 0) + v; };
  // 근골: 첫 턴 호신 (최대 체력은 run 쪽 statMaxHp)
  add(startStatus, 'guard', body >= 35 ? 6 : body >= 20 ? 3 : 0);
  // 내력: 내공 상한
  add(fx, 'maxEnergy', qi >= 50 ? 2 : qi >= 30 ? 1 : 0);
  add(fx, 'powerDiscount', qi >= 35 ? 1 : 0); // 내력 35: 이 전투 첫 심법 유지 카드 내공 -1
  // 완력: 초식 피해, 치명, 첫 턴 기세
  add(fx, 'attackBonus', Math.max(0, Math.min(4, Math.floor((power - STAT_BASE) / 10))));
  add(fx, 'critBonus', power >= 50 ? 10 : power >= 20 ? 5 : 0);
  add(startStatus, 'strength', power >= 35 ? 1 : 0);
  // 신법: 명중, 고정 회피, 첫 턴 경공, 반격
  add(fx, 'accuracyBonus', Math.max(0, Math.floor((agility - STAT_BASE) / 4)));
  add(fx, 'evasionPct', statEvasion({ agility }));
  add(startStatus, 'evasion', agility >= 20 ? 1 : 0);
  add(fx, 'riposteBonus', agility >= 35 ? 1 : 0);
  // 오성: 첫 턴 손패
  add(startStatus, 'draw', insight >= 50 ? 1 : 0);
  if (Object.keys(startStatus).length) fx.startStatus = startStatus;
  return Object.keys(fx).length ? fx : null;
}

// 능력치 밖(전투 밖)에서 쓰는 경지 효과 — 쉬기·배우기 (15-C·16-A)
export function statPerks(stats) {
  const s = createStats(stats);
  return {
    restHealMul: s.body >= 50 ? 1.2 : 1, // 근골 50: 쉬기 회복 +20%
    restFatigueBonus: s.qi >= 20 ? 10 : 0, // 내력 20: 쉬기 피로 회복 +10
    learnChoices: s.insight >= 20 ? 4 : 3, // 오성 20: 배울 때 4장 중
    learnDays: s.insight >= 35 ? 2 : 3, // 오성 35: 배우기 2일
  };
}

// ── 수련 오름 (15-C) ─────────────────────────
export const TRAIN_DAYS = 2;
export const GRADE_MUL = { low: 1, mid: 1.4, high: 1.8, secret: 2.2 };
export const GRADE_CAP = { low: 25, mid: 40, high: 55, secret: 70 }; // 이 장소에서 오를 수 있는 상한
export const GRADE_FATIGUE = { low: 18, mid: 18, high: 22, secret: 28 };
export const GRADE_NAME = { low: '하', mid: '중', high: '상', secret: '비전' };

export function heightMul(v) {
  return v >= 50 ? 0.4 : v >= 35 ? 0.6 : v >= 20 ? 0.8 : 1;
}
// 같은 종목 연속 n 번째 (1부터)
export function streakMul(n) {
  return n >= 4 ? 0.5 : n === 3 ? 0.7 : 1;
}
export function fatigueMul(fatigue) {
  return fatigue >= 50 ? 0.7 : 1;
}

// 한 번 수련으로 오르는 양 { main, sub } (상한에 닿으면 그만큼만)
// opts: { grade, main, sub, streak(이번이 같은 종목 몇 번째), fatigue, knack(수련 요령 ×1.5) }
export function trainGain(stats, { grade = 'low', main, sub = null, streak = 1, fatigue = 0, knack = false } = {}) {
  const cap = GRADE_CAP[grade] ?? GRADE_CAP.low;
  const cur = stats[main] ?? STAT_BASE;
  let raw = 4 * (GRADE_MUL[grade] ?? 1) * heightMul(cur) * fatigueMul(fatigue) * streakMul(streak) * (knack ? 1.5 : 1);
  let mainGain = Math.max(1, Math.round(raw));
  mainGain = Math.max(0, Math.min(mainGain, cap - cur));
  let subGain = 0;
  if (sub) {
    const sc = stats[sub] ?? STAT_BASE;
    subGain = Math.max(0, Math.min(Math.max(mainGain > 0 ? 1 : 0, Math.round(mainGain / 2)), cap - sc));
  }
  return { main: mainGain, sub: subGain, capped: cur >= cap };
}
