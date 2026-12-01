// 15단계 중원 지도 판의 하루: 이동(길 위 사건)·수련·쉬기·객잔 (docs/DESIGN-14.md 「하루의 흐름과 백 일」)
// 날을 쓰는 행동은 모두 여기서. 끝나면 run.js toMap 이 그 장소(place)로, 100일이면 그날 밤(nightfall)으로.
// 수치는 처음 값이며 밸런스에서 조정.
import { PLACES, roadBetween, neighbors, placeOpen } from './world.js';
import {
  toMap, makeShop, pickEvent, scaleForRow, restHealAmount, addCard,
} from './run.js';
import { ENEMIES } from './enemies.js';
import { canUpgrade } from './cards.js';
import {
  trainGain, statPerks, TRAIN_DAYS, GRADE_FATIGUE,
} from './stats.js';
import { hasKnack, rollMaster } from './regress.js';

// 길 위 사건: 길마다 한 번만 굴림 (심사: 하루마다 굴리면 먼 길에서 전투가 지나치게 잦음)
export const ROAD_EVENT = {
  low: { ambush: 0.15, event: 0.15 },
  mid: { ambush: 0.25, event: 0.2 }, // 18-C: 0.3 → 0.25
  high: { ambush: 0.35, event: 0.2 }, // 18-C: 0.45 → 0.35 (봇 죽음의 대부분이 위험 높은 길)
};
export const ELITE_CHANCE = { low: 0, mid: 0.08, high: 0.2 }; // 18-C: 높음 0.3 → 0.2 (2막 길의 당철·쌍도귀가 죽음의 대부분)

// 날짜에 따라 길에 나오는 적 (옛 구역 1·2·3 의 무리를 시기별로)
export const ERA_FOES = [
  { normal: ['ironFist', 'ronin', 'brawler', 'inspector', 'gangThug', 'gambler'], elite: ['oneEye', 'axeLord'] },
  { normal: ['bandit', 'snakeWoman', 'blackWind', 'fallenMonk'], elite: ['twinBlade', 'poisonKing'] },
  { normal: ['bloodCultist', 'demonSword', 'renegade', 'allianceScout', 'jiangshi'], elite: ['bloodWolf', 'heavenDemon', 'patrolCaptain'] },
];
// 18-C: 막(幕)과 같게 — 1막 1~41 · 2막 42~71 · 3막 72~ (33일마다 바뀌던 것: 34일부터 2막 적이 나와 봇 죽음이 몰렸음)
const ERA_START = [1, 42, 72];
export function eraOf(day) {
  return day <= 41 ? 0 : day <= 71 ? 1 : 2;
}
// 적 세기: 옛 층·구역 곡선을 막 안의 날짜에 맞춤 (막 하나 = 한 구역 13층)
export function scaleForDay(day, tier) {
  const era = eraOf(day);
  const len = era === 0 ? 41 : 30;
  const row = Math.min(12, Math.floor(((day - ERA_START[era]) / len) * 13));
  return scaleForRow(row, tier, era);
}

// 길 이름 (회귀 기록 meta.roads 에 남김)
export const roadKey = (a, b) => [a, b].sort().join('|');
const LOWER = { high: 'mid', mid: 'low', low: 'low' };

// 지금 갈 수 있는 길들 [{ to, name, days, risk, open, why, known, ambushKnown }]
// 지난 생에 걸어 본 길은 위험이 한 단계 아래 (16단계 회귀 지식)
// ambushKnown: 지난 생에 이 길에서 습격당했음 (18-A 「여기서 당했다」 — 떠날 때 APPROACHES 셋 중 고름)
export function travelOptions(run) {
  if (run.mode !== 'world' || run.phase !== 'place') return [];
  return neighbors(run.place).map((to) => {
    const road = roadBetween(run.place, to);
    const { ok, why } = placeOpen(run, to, run.day + road.days);
    const key = roadKey(run.place, to);
    const known = (run.knownRoads ?? []).includes(key);
    const ambushKnown = (run.knownAmbush ?? []).includes(key);
    return { to, name: PLACES[to].name, days: road.days, risk: known ? LOWER[road.risk] : road.risk, open: ok, why, known, ambushKnown };
  });
}

// 「여기서 당했다」 길을 떠나는 법 (18-A, DESIGN-14 길 위 사건)
//   detour: 돌아간다 — +1일, 이번 길에 습격·기연 없음 / normal: 그대로 / hunt: 매복을 노린다 — 습격 확정, 첫 턴 기세 +2, 은자 ×1.5
export const APPROACHES = ['detour', 'normal', 'hunt'];
export const DETOUR_DAYS = 1;
export const HUNT_STRENGTH = 2;
export const HUNT_GOLD_MUL = 1.5;

// 이동: 날이 가고, 길에서 한 번 사건을 굴림. 결과 { kind: 'arrive'|'ambush'|'event'|'night'|'story', days }
// approach 는 ambushKnown 길에서만 듣고, 다른 길에서는 언제나 normal
export function travel(run, to, { approach = 'normal' } = {}) {
  const opt = travelOptions(run).find((o) => o.to === to);
  if (!opt || !opt.open) return null;
  const how = opt.ambushKnown && APPROACHES.includes(approach) ? approach : 'normal';
  const days = opt.days + (how === 'detour' ? DETOUR_DAYS : 0);
  run.day += days;
  const key = roadKey(run.place, to);
  if (!(run.roadsWalked ??= []).includes(key)) run.roadsWalked.push(key);
  run.place = to;
  run.lastTrain = null;
  run.trainStreak = 0;
  run.fatigue = Math.max(0, run.fatigue - 5 * days); // 길을 걷는 동안 조금 풀림
  toMap(run, { quiet: true }); // 닿은 곳의 이야기는 길 위 사건 뒤에
  if (run.phase === 'nightfall') return { kind: 'night', days, approach: how };
  if (how !== 'detour') {
    const roll = how === 'hunt' ? 0 : run.rng();
    const p = ROAD_EVENT[opt.risk];
    if (roll < p.ambush) {
      startAmbush(run, opt.risk);
      if (how === 'hunt') run.encounter.hunt = true;
      if (!(run.ambushRoads ??= []).includes(key)) run.ambushRoads.push(key); // 회귀 기록 meta.ambushRoads 로
      return { kind: 'ambush', days, approach: how };
    }
    if (roll < p.ambush + p.event) {
      const id = pickEvent(run, 6);
      run.seenEvents.push(id);
      run.event = { id, result: null };
      run.phase = 'event';
      return { kind: 'event', days, approach: how };
    }
  }
  toMap(run); // 닿았다: 그곳의 이야기·날짜 사건 (17-B)
  if (run.phase === 'place') rollMaster(run); // 18-A 숨은 스승 (처음 생엔 우연히)
  return { kind: run.phase === 'event' ? 'story' : 'arrive', days, approach: how };
}

// 길 위 습격
export function startAmbush(run, risk = 'low') {
  const era = ERA_FOES[eraOf(run.day)];
  const elite = run.rng() < (ELITE_CHANCE[risk] ?? 0);
  const pool = elite ? era.elite : era.normal;
  const choices = pool.length > 1 ? pool.filter((e) => e !== run.lastEnemy) : pool;
  const enemyId = choices[Math.floor(run.rng() * choices.length)];
  run.lastEnemy = enemyId;
  const tier = ENEMIES[enemyId].tier;
  run.encounter = { enemyId, tier, scale: scaleForDay(run.day, tier), road: true };
  run.phase = 'battle';
}

// ── 장소에서 하는 일 ─────────────────────────
export function placeOf(run) {
  return PLACES[run.place];
}
export function canDo(run, facility) {
  const p = placeOf(run);
  if (p?.needGate && !(run.gatesDone ?? []).includes(p.needGate)) return false; // 관문을 넘어야 쓰는 시설 (산채·총단 안쪽)
  if (run.place === 'alliance' && run.faction === 'unorthodox') return false; // 습격하러 온 곳
  return run.mode === 'world' && run.phase === 'place' && (p?.facilities ?? []).includes(facility);
}

// 수련 미리보기 { main, sub, capped } (화면이 버튼에 보여 줌)
export function trainPreview(run, trainId) {
  const t = (placeOf(run)?.train ?? []).find((x) => x.id === trainId);
  if (!t) return null;
  const streak = run.lastTrain === trainId ? run.trainStreak + 1 : 1;
  const knack = hasKnack(run, trainId); // 18-A 수련 요령: 지난 생에 해 본 종목은 첫 3회 ×1.5
  return { ...trainGain(run.stats, { grade: t.grade, main: t.main, sub: t.sub, streak, fatigue: run.fatigue, knack }), train: t, streak, knack };
}

// 수련 한 번 (2일): 능력치가 오르고 피로가 쌓임. 결과 { main, sub, train } 또는 null
export function train(run, trainId) {
  if (!canDo(run, 'train')) return null;
  const pv = trainPreview(run, trainId);
  if (!pv || pv.capped) return null;
  const t = pv.train;
  run.day += TRAIN_DAYS;
  run.lastTrain = trainId;
  run.trainStreak = pv.streak;
  run.trainCount ??= {};
  run.trainCount[trainId] = (run.trainCount[trainId] ?? 0) + 1; // 해 본 종목 → meta.trains (수련 요령)
  applyStat(run, t.main, pv.main);
  if (t.sub) applyStat(run, t.sub, pv.sub);
  const tired = run.fatigue;
  run.fatigue = Math.min(100, run.fatigue + (GRADE_FATIGUE[t.grade] ?? 18));
  toMap(run);
  const result = { main: pv.main, sub: pv.sub, train: t, interrupted: false, curse: false, knack: pv.knack, master: null };
  // 마교 비전 수련: 지친 몸(피로 curseRisk 이상)으로 하면 절반 확률로 입마가 덱에 (DESIGN-14)
  if (t.curseRisk && tired >= t.curseRisk && run.rng() < 0.5) {
    addCard(run, 'qiDeviation');
    result.curse = true;
  }
  // 수련 중 끼어드는 사건 (사형의 도발·장경각 쪽지·지나가는 인물 등 — 지금은 일반 기연에서)
  if (run.phase === 'place' && run.rng() < TRAIN_EVENT_CHANCE) {
    const id = pickEvent(run, 6);
    run.seenEvents.push(id);
    run.event = { id, result: null };
    run.phase = 'event';
    result.interrupted = true;
  }
  if (run.phase === 'place') result.master = rollMaster(run); // 18-A 숨은 스승
  return result;
}
export const TRAIN_EVENT_CHANCE = 0.12;

// 묶음 수련: 같은 수련을 times 번까지 이어서 (사건·그날 밤·상한이면 멈춤). 결과는 한 장으로 합침
export function trainMany(run, trainId, times) {
  const total = { main: 0, sub: 0, sessions: 0, interrupted: false, train: null, knack: 0, master: null };
  for (let i = 0; i < times; i++) {
    const r = train(run, trainId);
    if (!r) break;
    total.main += r.main;
    total.sub += r.sub;
    total.sessions += 1;
    total.train = r.train;
    if (r.knack) total.knack += 1;
    if (r.master) {
      total.master = r.master; // 스승을 만나면 멈춤
      break;
    }
    if (r.interrupted) {
      total.interrupted = true;
      break;
    }
    if (run.phase !== 'place') break;
  }
  return total.sessions ? total : null;
}

// 능력치를 올림 (근골이면 최대 체력도 함께)
export function applyStat(run, key, n) {
  if (!n) return;
  run.stats[key] += n;
  if (key === 'body') {
    run.maxHp += 2 * n;
    run.hp += 2 * n;
  }
}

// 쉬기 (1일): 피로 −40·체력 회복 + 무공 1장 복습(연마). 은자가 모자라면 노숙(무료, 피로 −25)
export const REST_FATIGUE = 40;
export const ROUGH_FATIGUE = 25;
export function restCost(run) {
  return placeOf(run)?.restCost ?? 0;
}
export function rest(run, { upgradeUid = null, rough = false } = {}) {
  if (!canDo(run, 'rest')) return null;
  const cost = rough ? 0 : restCost(run);
  if (run.gold < cost) return null;
  const perks = statPerks(run.stats);
  run.gold -= cost;
  run.day += 1;
  const before = { hp: run.hp, fatigue: run.fatigue };
  run.fatigue = Math.max(0, run.fatigue - (rough ? ROUGH_FATIGUE : REST_FATIGUE) - perks.restFatigueBonus);
  run.hp = Math.min(run.maxHp, run.hp + Math.ceil(restHealAmount(run) * perks.restHealMul));
  let upgraded = null;
  const card = upgradeUid != null ? run.deck.find((c) => c.uid === upgradeUid) : null;
  if (card && canUpgrade(card)) {
    card.upgraded = true;
    upgraded = card.id;
  }
  toMap(run);
  const result = { healed: run.hp - before.hp, fatigue: before.fatigue - run.fatigue, upgraded, cost, ambush: false };
  // 노숙: 밤 습격 ROUGH_AMBUSH
  if (rough && run.phase === 'place' && run.rng() < ROUGH_AMBUSH) {
    startAmbush(run, 'low');
    result.ambush = true;
  }
  if (run.phase === 'place') result.master = rollMaster(run); // 18-A 숨은 스승
  return result;
}
export const ROUGH_AMBUSH = 0.1;

// 객잔·시전 (날이 가지 않음): 옛 객잔 화면 그대로, 나오면 장소로
export function openShop(run) {
  if (!canDo(run, 'shop')) return false;
  run.shop = makeShop(run);
  run.phase = 'shop';
  return true;
}

export { addCard };
