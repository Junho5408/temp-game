// 한 판(런) 진행: 지도 이동, 칸별 처리, 보상, 휴식, 객잔, 기연
// 전투 자체는 battle.js 가 맡고, 여기서는 전투 전후만 다룸.
import { statBonusFx, createStats, parseStats, statMaxHp } from './stats.js';
import { PLACES, START_PLACE, NIGHT_PLACE, actOf } from './world.js';
import { GATES, advanceGate, expelFromGate } from './gates.js';
import { WORLD_EVENTS, bondLifeCap } from './world-events.js';
import { createBattle, PLAYER_MAX_HP } from './battle.js';
import { CARDS, STARTER_DECK, canUpgrade, cardsByRarity } from './cards.js';
import { ENEMIES, TRUE_BOSS } from './enemies.js';
import { FACTION_IDS, ROUTES, routeOf, classOf, hasTrueClues } from './routes.js';
import { EVENTS, EVENT_IDS } from './events.js';
import {
  BAG_SIZE, CONSUMABLES, TREASURES, consumablesByRarity, treasuresByRarity,
} from './items.js';
import { createRng } from './rng.js';
import { DAY_LIMIT, nightHasCome } from './calendar.js';
import { BOND_IDS, FINALE_EFFECT, finaleAllies } from './bonds.js';
import { MASTER_IDS, MASTERS } from './regress.js';
import { HUNT_STRENGTH, HUNT_GOLD_MUL } from './travel.js';

export const START_GOLD = 60;
export const REST_HEAL_RATIO = 0.3;

// 위층으로 갈수록 적이 강해짐: 체력 배율, 처음부터 붙은 기세
// 구역이 올라갈수록(zone) 덱도 커지므로 일반·고수에게 기세와 체력을 더 붙임. 두목은 따로 설계
export function scaleForRow(row, tier, zone = 0) {
  if (tier === 'boss') return { hp: 1, strength: 0 };
  return { hp: 1 + 0.05 * row + [0, 0.1, 0.15][zone], strength: Math.floor(row / 4) + (zone > 0 ? 1 : 0) };
}
export const REMOVE_COST_START = 50;
export const REMOVE_COST_STEP = 25;

const REWARD_WEIGHTS = {
  normal: [['common', 60], ['uncommon', 33], ['rare', 7]],
  elite: [['common', 35], ['uncommon', 45], ['rare', 20]],
  boss: [['uncommon', 30], ['rare', 70]],
};
// 18-C: 그날 밤의 적은 백 일 수련한 몸을 상대함 — 귀면·백리현 체력·기세 (봇: 밤에 닿은 판의 95% 이상이 이겼음)
export const NIGHT_SCALE = { hp: 2.1, strength: 6 };
export const TRUE_BOSS_HEAL = 0.75; // 귀면을 쓰러뜨린 뒤 백리현 전에 잃은 체력의 이만큼 회복
const GOLD_REWARD = { normal: [12, 20], elite: [28, 36], boss: [55, 70] };
export const ZONE_COUNT = 3; // 구역 셋을 지나면 그날 밤의 최종 결전
const PRICE = { common: [45, 55], uncommon: [70, 85], rare: [135, 155] };
const ITEM_PRICE = { common: [28, 36], uncommon: [45, 55], rare: [70, 80] };
const TREASURE_PRICE = { common: [100, 120], uncommon: [135, 155], rare: [175, 195] };
const ITEM_WEIGHTS = [['common', 65], ['uncommon', 28], ['rare', 7]];
const TREASURE_WEIGHTS = [['common', 45], ['uncommon', 40], ['rare', 15]];
export const ITEM_DROP_CHANCE = { normal: 0.35, elite: 0.6 };
export const SNOW_LOTUS_HEAL = 6;

// extraCards: 회귀하며 기억한 무공 (시작 덱에 추가), faction: 몸을 담은 세력 (routes.js)
// knownClues: 회귀 기록이 아는 단서 (미래를 아는 자의 선택지 needClue 에 씀)
// knownFoes: 지난 생에 싸워 본 고수·두목(그림 키), nemesis: 직전 생에 나를 죽인 적의 그림 키, knownDated: 본 적 있는 날짜 사건 (11-C 회귀 지식)
// mode: 'zones' = 옛 3구역 갈림길 지도 / 'world' = 15단계 중원 지도 (세력은 맹세 전까지 없음, 계열만 고름)
// 17-D: 판은 중원 지도 판 하나 (옛 3구역 지도 판은 지움). faction 을 주면 이미 그 편에 맹세한 것으로 (테스트·회귀 편의)
export function createRun({
  seed = 1, extraCards = [], faction = null, cls = 'sword', knownClues = [], knownFoes = [], nemesis = null, knownDated = [],
  knownGates = [], knownRoads = [], knownPlaces = [], knownTrains = [], knownAmbush = [], knownMasters = [],
} = {}) {
  const run = createWorldRun({ seed, extraCards, cls, knownClues, knownFoes, nemesis, knownDated, knownGates, knownRoads, knownPlaces });
  // 18-A 회귀 다듬기: 해 본 수련 종목(수련 요령)·습격당한 길(매복 선택)·만나 본 숨은 스승
  run.knownTrains = strings(knownTrains);
  run.knownAmbush = strings(knownAmbush);
  run.knownMasters = strings(knownMasters).filter((id) => MASTER_IDS.includes(id));
  if (FACTION_IDS.includes(faction)) run.faction = faction;
  return run;
}

const strings = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string'))] : []);

// 15단계 중원 지도 판: 무소속 떠돌이로 운봉 여인숙에서 1일. 시작 덱은 무소속 기본 무공(옛 정파 기본)
function createWorldRun({ seed, extraCards, cls, knownClues, knownFoes, nemesis, knownDated, knownGates = [], knownRoads = [], knownPlaces = [] }) {
  const classes = ROUTES.orthodox.classes ?? {};
  const run = {
    mode: 'world',
    seed,
    knownClues: [...knownClues],
    knownFoes: [...knownFoes],
    nemesis: typeof nemesis === 'string' ? nemesis : null,
    knownDated: [...knownDated],
    faction: null, // 맹세하기 전에는 무소속 (16단계)
    cls: Object.hasOwn(classes, cls) ? cls : 'sword',
    rng: null,
    rngCount: 0,
    zone: 0, // 막(幕) — world.js actOf(day), 화면의 구역 이름·배경이 씀
    day: 1,
    zonesCleared: 0,
    pendingAdvance: false,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    gold: START_GOLD,
    deck: [],
    nextUid: 1,
    place: START_PLACE,
    stats: createStats(),
    fatigue: 0, // 피로 0~100 (15-C)
    lastTrain: null, // 같은 종목 연속 수련 (연속 보정)
    trainStreak: 0,
    gates: [], // 관문이 연 장소 (16단계)
    gateProgress: {}, // 관문마다 넘은 칸 수
    gatesDone: [], // 다 넘은 관문
    gateNotes: [], // 화면이 띄울 관문 소식 (보여 주면 비움)
    invites: [], // 초청장 (17단계 장소)
    knownGates: [...knownGates], // 지난 생에 넘어 본 관문 (지름길)
    knownRoads: [...knownRoads], // 지난 생에 걸어 본 길 (위험 한 단계 아래)
    roadsWalked: [], // 이번 생에 걸은 길
    knownPlaces: [...knownPlaces].filter((id) => typeof id === 'string'), // 지난 생에 와 본 장소 (meta.places 스냅숏 — 장소 첫 대사 first/known, 17-C)
    placesSeen: [START_PLACE], // 이번 생에 첫 대사를 본 장소 (여인숙은 첫날 아침 대사가 맡음)
    moons: [], // 본 그믐 장면 (12·41·71일)
    rainSeen: false, // 98~99일 비 대사를 봤는지
    gateJustDone: null, // 방금 다 넘은 관문 (화면이 done 대사를 보여 주고 비움)
    knownTrains: [], // 18-A 지난 생에 해 본 수련 종목 (첫 3회 ×1.5)
    trainCount: {}, // 이번 생 종목별 수련 횟수
    knownAmbush: [], // 지난 생에 습격당한 길 (「여기서 당했다」)
    ambushRoads: [], // 이번 생에 습격당한 길
    rumorsBought: 0, // 하오문 소문 (생마다 두 번까지)
    knownMasters: [], // 지난 생에 만난 숨은 스승 (찾아가기)
    mastersMet: [], // 이번 생에 만난 스승 (스승마다 한 번)
    masterOffer: null, // 우연히 만난 스승의 제안 (화면이 받기·사양을 물음)
    learned: [], // 배운 류파 (16단계)
    learn: null, // 배우기 후보 { school, cards, fee }
    phase: 'place',
    encounter: null,
    reward: null,
    shop: null,
    event: null,
    removeCost: REMOVE_COST_START,
    lastEnemy: null,
    seenEvents: [],
    bag: [],
    treasures: [],
    treasureChoice: null,
    cluesFound: [],
    battlesWon: 0,
  };
  attachRng(run);
  for (const id of classOf({ faction: 'orthodox', cls: run.cls }).deck) addCard(run, id);
  for (const id of extraCards) addCard(run, id);
  return run;
}

// 이 판에서 나올 수 있는 무공: 내 세력 · 내 계열 무공만
export function cardPool(run, rarity) {
  const cls = run.cls ?? 'sword';
  if (run.mode === 'world') {
    // 중원 지도 판: 무소속 기본(정파 계열 무공 중 류파 없는 것) + 배운 류파
    const learned = new Set(run.learned ?? []);
    // 입문한 세력의 기본 무공도 (사파·마교 류파를 하나라도 배웠으면 그 세력 기본)
    const factions = new Set(['orthodox', ...[...learned].map((sch) => Object.values(CARDS).find((c) => c.school === sch)?.faction)]);
    const pick = (r) => cardsByRarity(r).filter((id) => CARDS[id].cls === cls
      && ((factions.has(CARDS[id].faction) && !CARDS[id].school) || (CARDS[id].school && learned.has(CARDS[id].school))));
    const pool = pick(rarity);
    // 류파를 배우기 전에는 고급·희귀가 없음 → 일반으로 (리뷰 15: 객잔 빈칸·두목 보상 0장)
    return pool.length || !['uncommon', 'rare'].includes(rarity) ? pool : pick('common');
  }
  return cardsByRarity(rarity).filter((id) => CARDS[id].faction === run.faction && CARDS[id].cls === cls);
}

// 류파 쏠림 (8-A): 덱에 이미 있는 류파의 무공은 SCHOOL_WEIGHT 배로 잘 나옴 → 한 갈래로 덱을 짜기 쉽게
export const SCHOOL_WEIGHT = 3;
export function deckSchools(run) {
  return new Set(run.deck.map((c) => CARDS[c.id]?.school).filter(Boolean));
}
export function pickFromPool(run, pool) {
  if (!pool.length) return undefined;
  const mine = deckSchools(run);
  const w = pool.map((id) => (mine.has(CARDS[id].school) ? SCHOOL_WEIGHT : 1));
  let r = run.rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= w[i];
    if (r < 0) return pool[i];
  }
  return pool[pool.length - 1];
}

// 세력 고유 규칙으로 바뀐 객잔 값
function shopPrice(run, price) {
  // 중원 지도 판: 사파 맹세 할인은 흑도 시전에서만 (DESIGN-14 맹세 특전)
  const factionOff = run.mode === 'world' && run.place !== 'heukdo' ? 0 : (routeOf(run).passive.shopDiscount ?? 0);
  const off = Math.min(0.6, factionOff
    + run.treasures.reduce((a, t) => a + (TREASURES[t]?.fx?.shopDiscount ?? 0), 0));
  return Math.max(1, Math.round(price * (1 - off)));
}

// 난수: 몇 번 썼는지 세어 두면 저장한 판을 같은 흐름으로 되살릴 수 있음
function attachRng(run) {
  const base = createRng(run.seed);
  for (let i = 0; i < run.rngCount; i++) base();
  run.rng = () => {
    run.rngCount += 1;
    return base();
  };
}

// ── 판 중간 저장 ─────────────────────────
export const WORLD_SAVE_VERSION = 2; // 15단계 중원 지도 판 (v1 = 지운 옛 3구역 지도 판)
export const RUN_SAVE_VERSION = WORLD_SAVE_VERSION;

export function serializeRun(run) {
  const { rng, ...data } = run;
  return JSON.stringify({ v: WORLD_SAVE_VERSION, ...data });
}

const WORLD_PHASES = ['place', 'battle', 'reward', 'treasure', 'shop', 'event', 'nightfall', 'learn'];
const finiteNum = (v, min = 0) => typeof v === 'number' && Number.isFinite(v) && v >= min;

// 깨졌거나 버전이 다르면 null. 모르는 행낭 물품·보물은 버리고(업데이트 대비), 빠진 목록은 빈 목록으로
// 깨졌거나 버전이 다르면 null (옛 3구역 지도 판 v1 저장은 이어갈 수 없음 — 17-D)
export function parseRun(text) {
  try {
    const data = JSON.parse(text);
    if (data?.v === WORLD_SAVE_VERSION) return parseWorldRun(data);
    return null;
  } catch {
    return null;
  }
}

// 중원 지도 판 불러오기 (v2): 장소·능력치·피로·관문을 확인하고, 공통 목록은 옛 판과 같은 식으로 바로잡음
function parseWorldRun(data) {
  if (!Array.isArray(data.deck) || data.deck.length === 0 || !data.deck.every((c) => c && CARDS[c.id])) return null;
  if (!finiteNum(data.hp) || !finiteNum(data.maxHp, 1) || !finiteNum(data.gold) || !finiteNum(data.seed, -Infinity)) return null;
  if (!WORLD_PHASES.includes(data.phase)) return null;
  if (typeof data.place !== 'string' || !Object.hasOwn(PLACES, data.place)) return null;
  const { v, ...run } = data;
  run.mode = 'world';
  if (!FACTION_IDS.includes(run.faction)) run.faction = null;
  const classes = ROUTES.orthodox.classes ?? {};
  if (typeof run.cls !== 'string' || !Object.hasOwn(classes, run.cls)) run.cls = 'sword';
  for (const key of ['bag', 'treasures', 'cluesFound', 'seenEvents', 'knownClues', 'knownFoes', 'knownDated', 'gates', 'learned', 'gatesDone', 'gateNotes', 'invites', 'knownGates', 'knownRoads', 'roadsWalked', 'knownPlaces', 'placesSeen', 'knownTrains', 'knownAmbush', 'ambushRoads', 'knownMasters', 'mastersMet']) {
    run[key] = Array.isArray(run[key]) ? run[key].filter((x) => typeof x === 'string') : [];
  }
  run.gates = run.gates.filter((id) => Object.hasOwn(PLACES, id));
  run.gatesDone = run.gatesDone.filter((id) => Object.hasOwn(GATES, id));
  run.knownPlaces = run.knownPlaces.filter((id) => Object.hasOwn(PLACES, id));
  run.placesSeen = run.placesSeen.filter((id) => Object.hasOwn(PLACES, id));
  // 18-A 회귀 다듬기
  for (const key of ['knownTrains', 'knownAmbush', 'ambushRoads', 'knownMasters', 'mastersMet']) run[key] = [...new Set(run[key])];
  run.knownMasters = run.knownMasters.filter((id) => MASTER_IDS.includes(id));
  run.mastersMet = run.mastersMet.filter((id) => MASTER_IDS.includes(id));
  const tc = {};
  for (const [id, n] of Object.entries(run.trainCount && typeof run.trainCount === 'object' && !Array.isArray(run.trainCount) ? run.trainCount : {})) {
    if (Number.isInteger(n) && n > 0) tc[id] = n;
  }
  run.trainCount = tc;
  run.rumorsBought = Number.isInteger(run.rumorsBought) && run.rumorsBought >= 0 ? Math.min(run.rumorsBought, 2) : 0;
  if (!MASTER_IDS.includes(run.masterOffer) || run.mastersMet.includes(run.masterOffer)) run.masterOffer = null;
  run.gold = Math.max(0, Math.floor(run.gold)); // BUG-107: 은자는 정수
  if (!run.placesSeen.includes(START_PLACE)) run.placesSeen.unshift(START_PLACE);
  run.moons = Array.isArray(run.moons) ? [...new Set(run.moons.filter((d) => [12, 41, 71].includes(d)))] : [];
  run.rainSeen = run.rainSeen === true;
  if (typeof run.gateJustDone !== 'string' || !Object.hasOwn(GATES, run.gateJustDone)) run.gateJustDone = null;
  const gp = {};
  for (const [id, n] of Object.entries(run.gateProgress && typeof run.gateProgress === 'object' ? run.gateProgress : {})) {
    if (!Object.hasOwn(GATES, id) || !Number.isInteger(n) || n < 0) continue;
    if (n >= GATES[id].steps.length) {
      // 다 넘은 진행인데 목록에 없으면 넘은 것으로 (리뷰 16: 없는 칸을 시작하다 멈춤)
      gp[id] = GATES[id].steps.length;
      if (!run.gatesDone.includes(id)) run.gatesDone.push(id);
    } else gp[id] = n;
  }
  run.gateProgress = gp;
  for (const k of ['encounter', 'event']) if (run[k] && run[k].gateStep !== undefined && !Number.isInteger(run[k].gateStep)) delete run[k].gateStep;
  run.learned = run.learned.filter((sch) => Object.values(CARDS).some((c) => c.school === sch));
  run.bag = run.bag.filter((id) => CONSUMABLES[id]).slice(0, BAG_SIZE);
  run.treasures = run.treasures.filter((id) => TREASURES[id]);
  if (!Number.isInteger(run.rngCount) || run.rngCount < 0) run.rngCount = 0;
  if (run.hp < 1) return null;
  run.hp = Math.min(run.hp, run.maxHp);
  run.stats = parseStats(run.stats);
  run.fatigue = finiteNum(run.fatigue) ? Math.min(100, run.fatigue) : 0;
  if (!(typeof run.lastTrain === 'string')) run.lastTrain = null;
  if (!Number.isInteger(run.trainStreak) || run.trainStreak < 0) run.trainStreak = 0;
  if (!Number.isInteger(run.day) || run.day < 1) run.day = 1;
  run.day = Math.min(run.day, DAY_LIMIT + 10);
  run.trueEnding = run.trueEnding === true;
  run.trueWin = run.trueWin === true;
  if (typeof run.nemesis !== 'string') run.nemesis = null;
  // BUG-107: 막은 날로 다시 셈 — 그날 밤(ZONE_COUNT)은 100일이 된 뒤에만. 해 지기(nightfall)도 100일 전이면 장소로
  if (!(run.zone === ZONE_COUNT && run.day >= DAY_LIMIT)) run.zone = actOf(run.day);
  if (run.phase === 'nightfall' && run.day < DAY_LIMIT) run.phase = 'place';
  // BUG-107: 스승 제안은 그 스승의 장소·기간 안에서만 (아니면 「받는다」가 아무 일도 못 함)
  const mo = MASTERS[run.masterOffer];
  if (mo && (mo.place !== run.place || run.day < mo.window[0] || run.day > mo.window[1])) run.masterOffer = null;
  const need = {
    battle: () => ENEMIES[run.encounter?.enemyId]
      && finiteNum(run.encounter.scale?.hp) && finiteNum(run.encounter.scale?.strength, -Infinity),
    event: () => typeof run.event?.id === 'string' && Object.hasOwn(EVENTS, run.event.id),
    reward: () => Array.isArray(run.reward?.cards) && run.reward.cards.every((id) => CARDS[id]),
    treasure: () => Array.isArray(run.treasureChoice) && run.treasureChoice.every((id) => TREASURES[id]),
    shop: () => Array.isArray(run.shop?.items) && run.shop.items.every((it) => it
      && ({ card: CARDS, item: CONSUMABLES, treasure: TREASURES }[it.kind] ?? {})[it.id] && finiteNum(it.price)),
    learn: () => typeof run.learn?.school === 'string' && Array.isArray(run.learn.cards) && run.learn.cards.every((id) => CARDS[id]),
  }[run.phase];
  if (need && !need()) return null;
  if (run.encounter?.gate && !Object.hasOwn(GATES, run.encounter.gate)) delete run.encounter.gate;
  if (run.event?.gate && !Object.hasOwn(GATES, run.event.gate)) delete run.event.gate;
  run.allies = Array.isArray(run.allies) ? run.allies.filter((id) => BOND_IDS.includes(id)) : [];
  run.pendingBonds = Array.isArray(run.pendingBonds) ? run.pendingBonds.filter((b) => b && BOND_IDS.includes(b.id) && Number.isInteger(b.n) && b.n > 0) : [];
  if (run.reward && run.reward.item != null && !Object.hasOwn(CONSUMABLES, run.reward.item)) run.reward.item = null;
  const uids = new Set();
  for (const c of run.deck) {
    if (!Number.isInteger(c.uid) || uids.has(c.uid)) c.uid = null;
    else uids.add(c.uid);
  }
  let next = Math.max(0, ...uids) + 1;
  for (const c of run.deck) if (c.uid === null) c.uid = next++;
  if (!Number.isInteger(run.nextUid) || run.nextUid < next) run.nextUid = next;
  if (!finiteNum(run.removeCost)) run.removeCost = REMOVE_COST_START;
  attachRng(run);
  if (run.phase === 'place') toMap(run, { quiet: true });
  return run;
}

// 이야기 기연의 인물과 만남: 판(introDone·metCount)과 회귀 기록(met)을 함께 갱신. 같은 만남은 한 번만 셈
export function meetEventNpc(run, meta) {
  const ev = run.event && EVENTS[run.event.id];
  if (!ev?.npc) return null;
  if (!run.event.introDone) {
    run.event.introDone = true;
    meta.met[ev.npc] = (meta.met[ev.npc] ?? 0) + 1;
    if (ev.intro === 'soohaCamp') meta.met.soohaNamed = (meta.met.soohaNamed ?? 0) + 1; // 이름을 알게 됨
    run.event.metCount = meta.met[ev.npc];
  }
  return run.event.metCount;
}

function randInt(rng, [lo, hi]) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function pickWeighted(rng, weights) {
  const total = weights.reduce((a, [, w]) => a + w, 0);
  let r = rng() * total;
  for (const [k, w] of weights) {
    r -= w;
    if (r < 0) return k;
  }
  return weights.at(-1)[0];
}

export function addCard(run, id, upgraded = false) {
  const card = { uid: run.nextUid++, id, upgraded };
  run.deck.push(card);
  return card;
}

// 한 일을 마치고 그 장소로 (이름은 옛 지도 때의 것): 100일이면 그날 밤(nightfall → beginNight)
export function toMap(run, { quiet = false } = {}) {
  if (run.mode === 'world') {
    // 중원 지도 판: 한 일을 마치면 그 장소로. 100일이면 어디에 있든 그날 밤 (nightfall → beginNight → startNight)
    if (run.zone < ZONE_COUNT) run.zone = actOf(run.day);
    run.phase = nightHasCome(run) && run.zone < ZONE_COUNT ? 'nightfall' : 'place';
    // 17-B: 그곳에 이야기·날짜 사건이 있으면 바로 (quiet: 길을 떠나는 중·불러오기)
    if (run.phase === 'place' && !quiet && !run.gateJustDone) { // 관문을 막 넘었으면 그 대사 뒤에 (startPlaceStory)
      const id = worldStoryAt(run);
      if (id) {
        run.seenEvents.push(id);
        run.event = { id, result: null };
        run.phase = 'event';
      }
    }
    return;
  }
}

// 17-B 중원 지도 판: 지금 이곳에서 일어날 이야기 기연·날짜 사건 (날짜 사건 먼저)
export function worldStoryOpen(run, id, place = run.place, day = run.day) {
  const w = WORLD_EVENTS[id];
  const ev = EVENTS[id];
  if (!w || !ev || !w.place.includes(place) || run.seenEvents.includes(id)) return false;
  if (w.side && !w.side.includes(run.faction ?? null)) return false;
  if (ev.dated) return day >= ev.dated[0] && day <= ev.dated[1];
  return day >= (w.from ?? 0) && day <= (w.until ?? Infinity);
}
// 장소 화면이 관문 대사를 보여 준 뒤 부름: 그곳 이야기가 있으면 시작 (리뷰 17)
export function startPlaceStory(run) {
  if (run.phase !== 'place') return false;
  const id = worldStoryAt(run);
  if (!id) return false;
  run.seenEvents.push(id);
  run.event = { id, result: null };
  run.phase = 'event';
  return true;
}
export function worldStoryAt(run) {
  const ids = Object.keys(WORLD_EVENTS).filter((id) => worldStoryOpen(run, id));
  return ids.find((id) => EVENTS[id].dated) ?? ids[0] ?? null;
}

// 이야기 기연(주노, 흰 옷의 사내)은 조건이 맞으면 그 판에서 먼저 한 번씩 나오고, 나머지는 무작위
export function pickEvent(run) {
  // 길 위·수련 중의 일반 기연 (이야기 기연·날짜 사건은 장소에서 — world-events.js)
  const normal = EVENT_IDS.filter((e) => !EVENTS[e].story && !EVENTS[e].dated);
  const fresh = normal.filter((e) => !run.seenEvents.includes(e));
  const pool = fresh.length ? fresh : normal;
  return pool[Math.floor(run.rng() * pool.length)];
}

// ── 아이템 ─────────────────────────
// 행낭에 넣기. 가득 차면 false
export function addItem(run, id) {
  if (!CONSUMABLES[id] || run.bag.length >= BAG_SIZE) return false;
  run.bag.push(id);
  return true;
}

export function discardItem(run, index) {
  if (index < 0 || index >= run.bag.length) return false;
  run.bag.splice(index, 1);
  return true;
}

// 보물 얻기 (같은 보물은 하나만). 소환단은 얻는 즉시 몸에 적용
export function addTreasure(run, id) {
  if (!TREASURES[id] || run.treasures.includes(id)) return false;
  run.treasures.push(id);
  if (id === 'soHwan') {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  }
  const fx = TREASURES[id].fx ?? {};
  if (fx.maxHp) {
    run.maxHp += fx.maxHp;
    run.hp = Math.min(run.maxHp, run.hp + Math.max(0, fx.maxHp));
  }
  if (fx.gold) run.gold += fx.gold;
  return true;
}

export function rollItem(run) {
  const pool = consumablesByRarity(pickWeighted(run.rng, ITEM_WEIGHTS));
  return pool[Math.floor(run.rng() * pool.length)];
}

// 아직 없는 보물 n개 (두목 전용 제외)
function rollTreasures(run, n) {
  const picked = [];
  let guard = 0;
  while (picked.length < n && guard++ < 100) {
    const pool = treasuresByRarity(pickWeighted(run.rng, TREASURE_WEIGHTS))
      .filter((id) => !run.treasures.includes(id) && !picked.includes(id))
      .filter((id) => !TREASURES[id].faction || TREASURES[id].faction === run.faction);
    if (pool.length) picked.push(pool[Math.floor(run.rng() * pool.length)]);
  }
  return picked;
}

// ── 전투 ─────────────────────────
export function startEncounter(run) {
  return createBattle({
    enemyId: run.encounter.enemyId,
    seed: Math.floor(run.rng() * 2 ** 31),
    deck: run.deck,
    playerHp: run.hp,
    playerMaxHp: run.maxHp,
    scale: run.encounter.scale,
    bag: run.bag,
    treasures: run.treasures,
    gold: run.gold,
    faction: run.faction,
    cls: run.cls ?? 'sword',
    foresight: foresightFor(run, run.encounter.enemyId),
    phase2Strength: run.encounter.p2Strength ?? 0,
    bonusFx: encounterFx(run), // 15단계 능력치 (없거나 모두 10이면 null) + 지친 몸
    // 맞으면 마기 +1: 옛 판은 마교 세력, 중원 지도 판은 덱에 마기 무공이 넉넉할 때 (DESIGN-14)
    magiOnHit: run.mode === 'world' ? magiDeck(run) : run.faction === 'demonic',
  });
}

export const MAGI_DECK_MIN = 4;
export function magiDeck(run) {
  return run.deck.filter((c) => { const d = CARDS[c.id]; return d && (d.magi || d.magiSpend || d.magiDouble); }).length >= MAGI_DECK_MIN;
}

// 능력치 효과 + 피로 60 이상에서 습격당하면 첫 턴 내공 -1 (DESIGN-14 길 위 사건)
export const TIRED_FATIGUE = 60;
// 18-A 「매복을 노린다」(encounter.hunt): 첫 턴 기세 +HUNT_STRENGTH
export function encounterFx(run) {
  const fx = statBonusFx(run.stats);
  const tired = run.encounter?.road && (run.fatigue ?? 0) >= TIRED_FATIGUE;
  const hunt = run.encounter?.road && run.encounter?.hunt;
  if (!tired && !hunt) return fx;
  const out = { ...(fx ?? {}) };
  out.startStatus = { ...(out.startStatus ?? {}) };
  if (tired) out.startStatus.energy = (out.startStatus.energy ?? 0) - 1;
  if (hunt) out.startStatus.strength = (out.startStatus.strength ?? 0) + HUNT_STRENGTH;
  return out;
}

// 회귀 지식으로 적의 수를 얼마나 아는가 (고수·두목만)
// 회귀 지식의 열쇠: 그림 키 (변형은 같은 적으로 침). 그림을 빌려 쓰는 시험 고수는 knowKey 로 따로 (리뷰 17)
export function foeKey(def) {
  return def?.knowKey ?? def?.art ?? null;
}
export function foresightFor(run, enemyId) {
  const def = ENEMIES[enemyId];
  if (!def || (def.tier !== 'elite' && def.tier !== 'boss')) return 0;
  const key = foeKey(def);
  if (run.nemesis && run.nemesis === key) return 2;
  return (run.knownFoes ?? []).includes(key) ? 1 : 0;
}

export function finishBattle(run, battle) {
  // 한 전투는 한 번만 (BUG-068: 화면이 승패 확정 순간과 연출 뒤에 두 번 부를 수 있음)
  if (battle.finished) return false;
  // 싸워 본 고수·두목은 기억에 남음 (같은 생의 다음 만남부터, 다음 생에도 — 화면이 회귀 기록에 옮김)
  const foe = ENEMIES[battle.enemy.id];
  if (foe && (foe.tier === 'elite' || foe.tier === 'boss') && !(run.knownFoes ??= []).includes(foeKey(foe))) run.knownFoes.push(foeKey(foe));
  if (battle.phase === 'lost') {
    battle.finished = true;
    if (run.mode === 'world' && GATES[run.encounter?.gate]?.expel) {
      // 관문·시험에서 지면 죽지 않고 쫓겨남 (DESIGN-14 결정 2). 싸움 중 쓴·번 은자는 그대로 (리뷰 16)
      run.bag = [...battle.bag];
      run.gold = Math.max(0, run.gold + (battle.goldGained ?? 0));
      expelFromGate(run);
      return;
    }
    run.hp = 0;
    run.phase = 'defeat';
    return;
  }
  if (battle.phase !== 'won') throw new Error('전투가 끝나지 않음');
  battle.finished = true;
  run.hp = battle.player.hp;
  run.bag = [...battle.bag]; // 쓴 물품은 사라짐
  run.gold = Math.max(0, run.gold + (battle.goldGained ?? 0)); // 협박(+)·매수(-) 등
  if (run.treasures.includes('gangSeal')) run.gold += 8;
  if (run.treasures.includes('snowLotus')) run.hp = Math.min(run.maxHp, run.hp + SNOW_LOTUS_HEAL);
  const tfxRun = (k) => run.treasures.reduce((a, t) => a + (TREASURES[t]?.fx?.[k] ?? 0), 0);
  if (tfxRun('winHeal')) run.hp = Math.min(run.maxHp, run.hp + tfxRun('winHeal'));
  run.gold += tfxRun('winGold');
  const winHeal = routeOf(run).passive.winHeal ?? 0; // 마교 혈공
  if (winHeal) run.hp = Math.min(run.maxHp, run.hp + winHeal);
  run.battlesWon += 1;
  const tier = run.encounter.tier;
  const final = !!run.encounter.final;
  const beaten = run.encounter.enemyId;
  const clue = ENEMIES[run.encounter.enemyId].clue;
  if (clue && !run.cluesFound.includes(clue)) run.cluesFound.push(clue);
  const gate = run.mode === 'world' ? run.encounter.gate : null;
  const gateStep = run.encounter.gateStep;
  const hunt = !!run.encounter.hunt;
  run.encounter = null;
  if (gate) advanceGate(run, gate, gateStep); // 관문 한 칸을 넘음 (16단계)
  if (final) {
    // 진엔딩 조건을 갖춘 판: 귀면 뒤에 백리현이 나타남 (잃은 체력의 TRUE_BOSS_HEAL 회복)
    if (run.trueEnding && beaten !== TRUE_BOSS) {
      run.hp = Math.min(run.maxHp, run.hp + Math.ceil((run.maxHp - run.hp) * TRUE_BOSS_HEAL));
      // bridge: 백리현 등장 장면을 아직 안 봄 (새로고침해도 다시 보여 줌 — BUG-030)
      run.encounter = { enemyId: TRUE_BOSS, tier: 'boss', final: true, scale: { ...NIGHT_SCALE }, bridge: true };
      run.phase = 'battle';
      return;
    }
    run.trueWin = beaten === TRUE_BOSS;
    run.phase = 'victory';
    return;
  }
  const base = randInt(run.rng, GOLD_REWARD[tier]);
  const gold = hunt ? Math.round(base * HUNT_GOLD_MUL) : base; // 18-A 매복을 노려 이긴 싸움
  run.gold += gold;
  if (tier === 'boss') {
    // 중원 지도 판의 두목(관문 — 16단계): 보물 셋 중 하나(두목 보물 하나 포함) → 무공
    run.reward = { gold, cards: rollCards(run, REWARD_WEIGHTS.boss, 3), item: null, itemKept: false };
    const bossPool = treasuresByRarity('boss')
      .filter((id) => !run.treasures.includes(id) && (!TREASURES[id].faction || TREASURES[id].faction === run.faction));
    const first = bossPool.length ? [bossPool[Math.floor(run.rng() * bossPool.length)]] : [];
    run.treasureChoice = [...first, ...rollTreasures(run, 3 - first.length)];
    run.phase = run.treasureChoice.length ? 'treasure' : 'reward';
    return;
  }
  // 행낭 물품은 확률로 떨어지고, 자리가 있으면 바로 챙김
  let item = null;
  let itemKept = false;
  if (run.rng() < ITEM_DROP_CHANCE[tier]) {
    item = rollItem(run);
    itemKept = addItem(run, item);
  }
  run.reward = { gold, cards: rollCards(run, REWARD_WEIGHTS[tier], 3), item, itemKept };
  // 고수를 이기면 보물 셋 중 하나를 먼저 고름
  if (tier === 'elite') {
    run.treasureChoice = rollTreasures(run, 3);
    if (run.treasureChoice.length) {
      run.phase = 'treasure';
      return;
    }
  }
  run.phase = 'reward';
}

// 고수 보상: 보물 고르기 (index = null 이면 건너뜀) → 무공 보상으로
export function chooseTreasure(run, index) {
  if (run.phase !== 'treasure') return false;
  if (index !== null && index !== undefined) {
    const id = run.treasureChoice[index];
    if (!id) return false;
    addTreasure(run, id);
  }
  run.treasureChoice = null;
  run.phase = 'reward';
  return true;
}

function rollCards(run, weights, n) {
  const picked = [];
  let guard = 0;
  while (picked.length < n && guard++ < 100) {
    const pool = cardPool(run, pickWeighted(run.rng, weights));
    const id = pickFromPool(run, pool);
    if (id && !picked.includes(id)) picked.push(id); // 빈 풀이면 건너뜀 (BUG-052)
  }
  return picked;
}

// index = 고른 카드 번호, null = 건너뛰기
export function chooseReward(run, index) {
  if (run.phase !== 'reward') return false;
  if (index !== null && index !== undefined) {
    const id = run.reward.cards[index];
    if (!id) return false;
    addCard(run, id);
  }
  run.reward = null;
  toMap(run);
  return true;
}

// 그날 밤의 객잔: 최종 결전 (진엔딩 조건이면 귀면 뒤 백리현)
function startNight(run, meta) {
  run.place = NIGHT_PLACE;
  run.day = DAY_LIMIT; // 길·수련이 100일을 넘겨도 그날 밤은 100일 (리뷰 15)
  run.zone = ZONE_COUNT;
  run.encounter = { enemyId: routeOf(run).finalBoss, tier: 'boss', final: true, scale: { ...NIGHT_SCALE } };
  run.trueEnding = !!meta && hasTrueClues(meta.clues ?? []);
  // 인연 (12단계): 문턱을 넘은 인물이 그날 밤을 바꿈
  run.allies = meta ? finaleAllies(meta) : [];
  for (const id of run.allies) {
    const fx = FINALE_EFFECT[id];
    if (fx.bossHp) run.encounter.scale.hp *= fx.bossHp;
    if (fx.phase2Strength) run.encounter.p2Strength = (run.encounter.p2Strength ?? 0) + fx.phase2Strength;
    if (fx.items) run.bokiGift = fx.items.map((it) => addItem(run, it)).filter(Boolean).length; // 행낭에 들어간 수 (0·1·2) — 대사가 달라짐 (리뷰: 하나만 들어가도 「두 개」라 하던 것)
  }
  run.phase = 'battle';
}

// 100일: 어디에서 무엇을 하던 중이든 그날 밤 청운객잔으로
export function beginNight(run, meta = null) {
  if (run.phase !== 'nightfall') return false;
  startNight(run, meta); // 어디에 있든 청운객잔으로
  return true;
}

// 행낭이 가득해서 못 챙긴 보상 물품을 행낭 한 칸과 바꿈 — BUG-013
export function swapRewardItem(run, bagIndex) {
  const r = run.reward;
  if (run.phase !== 'reward' || !r?.item || r.itemKept) return false;
  if (bagIndex < 0 || bagIndex >= run.bag.length) return false;
  if (run.bag[bagIndex] === r.item) return false; // 같은 물품끼리는 바꿀 의미가 없음 — BUG-025
  run.bag[bagIndex] = r.item;
  r.itemKept = true;
  return true;
}

// ── 운기조식 ─────────────────────────
export function restHealAmount(run) {
  const bonus = run.treasures.reduce((a, t) => a + (TREASURES[t]?.fx?.restBonus ?? 0), 0);
  // 중원 지도 판: 정파 맹세 특전 쉬기 회복 +20% (마교 편의 회복 감소는 옮기지 않음 — DESIGN-14)
  if (run.mode === 'world') return Math.ceil(run.maxHp * REST_HEAL_RATIO * (run.faction === 'orthodox' ? 1.2 : 1)) + bonus;
  return Math.ceil(run.maxHp * (routeOf(run).passive.restHealRatio ?? REST_HEAL_RATIO)) + bonus;
}

// ── 객잔 ─────────────────────────
// 객잔 진열: 무공 5 + 행낭 물품 2 + 보물 1
export function makeShop(run) {
  const items = [];
  const plan = ['common', 'common', 'uncommon', 'uncommon', 'rare'];
  for (const rarity of plan) {
    const pool = cardPool(run, rarity).filter((id) => !items.some((it) => it.id === id));
    const id = pickFromPool(run, pool);
    if (!id) continue; // 풀이 비면 그 칸은 비움 (리뷰 15)
    items.push({ kind: 'card', id, price: shopPrice(run, randInt(run.rng, PRICE[rarity])), sold: false });
  }
  for (let i = 0; i < 2; i++) {
    let id = rollItem(run);
    if (items.some((it) => it.id === id)) id = rollItem(run);
    items.push({ kind: 'item', id, price: shopPrice(run, randInt(run.rng, ITEM_PRICE[CONSUMABLES[id].rarity])), sold: false });
  }
  const [tid] = rollTreasures(run, 1);
  if (tid) items.push({ kind: 'treasure', id: tid, price: shopPrice(run, randInt(run.rng, TREASURE_PRICE[TREASURES[tid].rarity])), sold: false });
  return { items, removed: false };
}

export function canBuy(run, index) {
  const item = run.shop?.items[index];
  if (!item || item.sold || run.gold < item.price) return false;
  if (item.kind === 'item' && run.bag.length >= BAG_SIZE) return false;
  if (item.kind === 'treasure' && run.treasures.includes(item.id)) return false;
  return true;
}

// 객잔에서 사기 (무공·행낭 물품·보물 공용)
export function buyCard(run, index) {
  if (run.phase !== 'shop' || !canBuy(run, index)) return false;
  const item = run.shop.items[index];
  run.gold -= item.price;
  item.sold = true;
  if (item.kind === 'item') addItem(run, item.id);
  else if (item.kind === 'treasure') addTreasure(run, item.id);
  else addCard(run, item.id);
  return true;
}

// 카드 제거는 객잔 한 번에 한 장, 쓸수록 비싸짐
export function removeCard(run, uid) {
  if (run.phase !== 'shop' || run.shop.removed || !Number.isFinite(run.removeCost) || !(run.gold >= run.removeCost)) return false;
  const idx = run.deck.findIndex((c) => c.uid === uid);
  if (idx < 0 || run.deck.length <= 5) return false;
  run.gold -= run.removeCost;
  run.deck.splice(idx, 1);
  run.removeCost += REMOVE_COST_STEP;
  run.shop.removed = true;
  return true;
}

export function leaveShop(run) {
  if (run.phase !== 'shop') return false;
  run.shop = null;
  toMap(run);
  return true;
}

// ── 기연 ─────────────────────────
// 미래를 아는 자의 선택지: needClue 단서를 회귀 기록이 알고 있어야 보임
export function optionKnown(run, option) {
  return !option.needClue || (run.knownClues ?? []).includes(option.needClue);
}

export function chooseEventOption(run, index) {
  if (run.phase !== 'event' || run.event.result) return null;
  const option = EVENTS[run.event.id].options[index];
  if (!option || option.disabled?.(run) || !optionKnown(run, option)) return null;
  const api = {
    addCard: (id) => addCard(run, id),
    removeFirst: (id) => {
      const i = run.deck.findIndex((c) => c.id === id);
      if (i < 0 || run.deck.length <= 5) return false;
      run.deck.splice(i, 1);
      return true;
    },
    addClue: (id) => {
      if (!run.cluesFound.includes(id)) run.cluesFound.push(id);
    },
    addItem: (id) => addItem(run, id),
    addTreasure: (id) => addTreasure(run, id),
    randomItem: () => rollItem(run),
    // 인연 (12단계): 한 사건에서 같은 인물은 한 번만. 화면이 pendingBonds 를 회귀 기록에 옮김
    addBond: (id, n = 1) => {
      if (!BOND_IDS.includes(id) || (run.event.bonded ??= []).includes(id)) return false;
      run.bondsLife ??= {};
      // 중원 지도 판: 한 생에 오르는 인연에 상한 (17-B — 첫 생에 모든 문턱을 넘지 않게)
      if (run.mode === 'world') n = Math.min(n, bondLifeCap(id, run.faction) - (run.bondsLife[id] ?? 0));
      if (n <= 0) return false;
      run.event.bonded.push(id);
      (run.pendingBonds ??= []).push({ id, n });
      run.bondsLife[id] = (run.bondsLife[id] ?? 0) + n;
      return true;
    },
  };
  run.event.result = option.effect(run, run.rng, api);
  return run.event.result;
}

export function leaveEvent(run) {
  if (run.phase !== 'event' || !run.event.result) return false;
  const gate = run.mode === 'world' ? run.event.gate : null;
  const gateStep = run.event.gateStep;
  run.event = null;
  if (gate) advanceGate(run, gate, gateStep); // 관문의 이야기 칸 (혈영대 막사)
  toMap(run);
  return true;
}

export function cardName(id) {
  return CARDS[id].name;
}
