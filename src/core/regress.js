// 18-A 회귀 다듬기 (docs/DESIGN-14.md 「회귀가 남기는 것」): 숨은 스승·하오문 소문·첫 생 추천 일정
// 수련 요령은 travel.js trainPreview/train, 「여기서 당했다」 매복 선택은 travel.js travel(approach).
// 수치는 처음 값이며 밸런스에서 조정.
import { EVENTS } from './events.js';
import { WORLD_EVENTS } from './world-events.js';
import { PLACES } from './world.js';
import { GATES } from './gates.js';
import { STAT_INFO } from './stats.js';
import { toMap } from './run.js';
import { applyStat, canDo } from './travel.js';

// ── 수련 요령 ─────────────────────────
export const KNACK_SESSIONS = 3; // 지난 생에 해 본 종목은 이번 생 첫 3회 오름 ×1.5
export function hasKnack(run, trainId) {
  return (run.knownTrains ?? []).includes(trainId) && (run.trainCount?.[trainId] ?? 0) < KNACK_SESSIONS;
}

// ── 숨은 스승 넷 ─────────────────────────
// place·window 안에서 일을 마치면 처음 생에는 MASTER_CHANCE 로 우연히 만남. 만난 스승은 meta.masters →
// 다음 생부터는 장소 메뉴의 「스승을 찾아간다」로 확정. 한 생에 스승마다 한 번 (받든 사양하든)
export const MASTERS = {
  hyegwang: { name: '혜광', place: 'wineshop', window: [20, 40], stats: ['body', 'qi'] },
  ronin: { name: '떠돌이 낭인', place: 'westStation', window: [30, 60], stats: ['power', 'agility'] },
  beggar: { name: '거지 노인', place: 'beggars', window: [10, 50], stats: ['qi', 'insight'] },
  tangChul: { name: '당철', place: 'snakePass', window: [40, 70], stats: ['agility', 'body'] },
};
export const MASTER_IDS = Object.keys(MASTERS);
export const MASTER_CHANCE = 0.25;
export const MASTER_DAYS = 3;
export const MASTER_GAIN = 6;
export const MASTER_CAP = 70;
export const MASTER_FATIGUE = 20;

const inWindow = (m, day) => day >= m.window[0] && day <= m.window[1];

// 지금 이곳·이 날에 있을 스승 (이번 생에 아직 안 만난 이)
export function mastersHere(run) {
  return MASTER_IDS.filter((id) => {
    const m = MASTERS[id];
    return m.place === run.place && inWindow(m, run.day) && !(run.mastersMet ?? []).includes(id);
  });
}

// 「스승을 찾아간다」 단추에 보일 스승 (지난 생에 만나 봤고, 지금 이곳에 있음)
export function masterVisits(run) {
  if (run.mode !== 'world' || run.phase !== 'place' || run.masterOffer) return [];
  return mastersHere(run).filter((id) => (run.knownMasters ?? []).includes(id));
}

// 이곳에서 일(수련·쉬기·이동해 닿기)을 마친 뒤: 모르는 스승을 우연히 만날지 굴림 → run.masterOffer
export function rollMaster(run) {
  if (run.mode !== 'world' || run.phase !== 'place' || run.masterOffer) return null;
  const id = mastersHere(run).find((x) => !(run.knownMasters ?? []).includes(x));
  if (!id) return null;
  if (run.rng() >= MASTER_CHANCE) return null;
  run.masterOffer = id;
  return id;
}

// 특별 수련 (3일, 두 능력치 각 +6, 상한 70, 피로 +20). 우연히 만난 제안(masterOffer)이나 찾아가기(masterVisits)
export function trainWithMaster(run, id) {
  const m = MASTERS[id];
  if (!m || run.mode !== 'world' || run.phase !== 'place') return null;
  if (run.masterOffer !== id && !masterVisits(run).includes(id)) return null;
  if (!mastersHere(run).includes(id)) return null;
  const gains = {};
  for (const k of m.stats) {
    gains[k] = Math.max(0, Math.min(MASTER_GAIN, MASTER_CAP - run.stats[k]));
    applyStat(run, k, gains[k]);
  }
  run.day += MASTER_DAYS;
  run.fatigue = Math.min(100, run.fatigue + MASTER_FATIGUE);
  run.lastTrain = null;
  run.trainStreak = 0;
  (run.mastersMet ??= []).push(id);
  run.masterOffer = null;
  toMap(run);
  return { id, gains, days: MASTER_DAYS };
}

// 제안을 사양함 (만난 것으로 침 — 다음 생엔 찾아갈 수 있음)
export function declineMaster(run) {
  const id = run.masterOffer;
  if (!id) return false;
  if (!(run.mastersMet ??= []).includes(id)) run.mastersMet.push(id);
  run.masterOffer = null;
  return true;
}

// ── 하오문 소문 ─────────────────────────
export const RUMOR_COST = 20;
export const RUMOR_LIMIT = 2; // 생마다

// 아직 모르는, 이번 생에 아직 열릴 수 있는 날짜 사건 (가장 이른 창부터)
// 맹세 전이면 편 조건이 있는 사건도 (아직 그 편에 맹세할 수 있으므로)
export function rumorCandidates(run) {
  return Object.entries(WORLD_EVENTS).filter(([id, w]) => {
    const ev = EVENTS[id];
    if (!ev?.dated || (run.knownDated ?? []).includes(id) || run.seenEvents.includes(id)) return false;
    if (run.day > ev.dated[1]) return false;
    return !w.side || !run.faction || w.side.includes(run.faction);
  }).map(([id]) => id).sort((a, b) => EVENTS[a].dated[0] - EVENTS[b].dated[0]);
}

export function rumorState(run) {
  const bought = run.rumorsBought ?? 0;
  const left = RUMOR_LIMIT - bought;
  const candidates = rumorCandidates(run);
  let why = null;
  if (left <= 0) why = '이번 생에 들을 소문은 다 들었다';
  else if (!candidates.length) why = '새로 들을 소문이 없다';
  else if (run.gold < RUMOR_COST) why = `은자 ${RUMOR_COST}냥이 모자라다`;
  return { ok: canDo(run, 'rumor') && !why, why, left, cost: RUMOR_COST };
}

// 소문을 삼 (날이 가지 않음). 결과 { id, from, to, place, title } — 화면이 meta.dated 에 옮김
export function buyRumor(run) {
  if (!canDo(run, 'rumor') || !rumorState(run).ok) return null;
  const id = rumorCandidates(run)[0];
  run.gold -= RUMOR_COST;
  run.rumorsBought = (run.rumorsBought ?? 0) + 1;
  run.knownDated.push(id);
  const ev = EVENTS[id];
  return { id, from: ev.dated[0], to: ev.dated[1], place: PLACES[WORLD_EVENTS[id].place[0]].name, title: ev.title };
}

// ── 첫 생 추천 일정 ─────────────────────────
export const FIRST_LIFE_RUNS = 3; // meta.worldRuns 가 이 이하이면 보여 줌
const touched = (run, id) => (run.gateProgress?.[id] ?? 0) > 0 || (run.gatesDone ?? []).includes(id);

// [{ id, text, done, missed }] — missed: 기한이 지났는데 못 함
export function firstLifeGoals(run) {
  const d = run.day;
  return [
    { id: 'body20', text: `15일까지 ${STAT_INFO.body.name} 20`, done: run.stats.body >= 20, end: 15 },
    { id: 'tourney', text: '비무대회 출전 (14~22일)', done: touched(run, 'tourney'), end: 22 },
    { id: 'oath', text: '45일까지 맹세', done: !!run.faction, end: 45 },
    { id: 'front', text: '61~90일 전선', done: Object.keys(GATES).some((id) => GATES[id].front && touched(run, id)), end: 90 },
  ].map(({ end, ...g }) => ({ ...g, missed: !g.done && d > end }));
}
