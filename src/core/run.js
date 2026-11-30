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
import { findNode, generateMap, ROWS, NODE_TYPES } from './map.js';
import {
  BAG_SIZE, CONSUMABLES, TREASURES, consumablesByRarity, treasuresByRarity,
} from './items.js';
import { createRng } from './rng.js';
import { DAY_LIMIT, LONG_REST_DAYS, nightHasCome, nodeDays } from './calendar.js';
import { BOND_IDS, FINALE_EFFECT, finaleAllies } from './bonds.js';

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
export const TRUE_BOSS_HEAL = 0.75; // 귀면을 쓰러뜨린 뒤 백리현 전에 잃은 체력의 이만큼 회복
const GOLD_REWARD = { normal: [12, 20], elite: [28, 36], boss: [55, 70] };
export const ZONE_COUNT = 3; // 구역 셋을 지나면 그날 밤의 최종 결전
export const ZONE_HEAL_RATIO = 0.5; // 구역을 넘어갈 때 잃은 체력의 절반 회복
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
export function createRun({
  seed = 1, extraCards = [], faction = 'orthodox', cls = 'sword', knownClues = [], knownFoes = [], nemesis = null, knownDated = [],
  mode = 'zones', knownGates = [], knownRoads = [],
} = {}) {
  if (mode === 'world') return createWorldRun({ seed, extraCards, cls, knownClues, knownFoes, nemesis, knownDated, knownGates, knownRoads });
  const route = ROUTES[faction] ?? ROUTES.orthodox;
  const run = {
    seed,
    knownClues: [...knownClues],
    knownFoes: [...knownFoes],
    nemesis: typeof nemesis === 'string' ? nemesis : null,
    knownDated: [...knownDated],
    faction: ROUTES[faction] ? faction : 'orthodox',
    cls: route.classes?.[cls] ? cls : 'sword', // 계열 (8-A)
    rng: null,
    rngCount: 0, // 저장·불러오기 때 난수 위치를 되살리기 위해 센다
    zone: 0, // 0~2 = 1~3구역, 3 = 최종 결전
    day: 1, // 백 일 달력 (11단계): 칸에 들어갈 때마다 지남, 100일이면 그날 밤
    zonesCleared: 0,
    pendingAdvance: false, // 두목을 이겨서 다음 구역으로 넘어갈 차례
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    gold: START_GOLD + (route.passive.startGold ?? 0),
    deck: [],
    nextUid: 1,
    map: generateMap(seed),
    position: null, // 현재 칸 id (출발 전 null)
    visited: [],
    phase: 'map', // map | battle | reward | rest | shop | event | victory | defeat
    encounter: null,
    reward: null,
    shop: null,
    event: null,
    removeCost: REMOVE_COST_START,
    lastEnemy: null,
    seenEvents: [],
    bag: [], // 행낭 물품 (일시적, 최대 BAG_SIZE)
    treasures: [], // 보물 (영구적)
    treasureChoice: null, // 고수를 이긴 뒤 고를 보물 후보
    cluesFound: [], // 이번 판에서 알아낸 단서 id (화면 쪽이 회귀 기록에 옮겨 담음)
    battlesWon: 0,
  };
  attachRng(run);
  for (const id of classOf(run).deck) addCard(run, id);
  for (const id of extraCards) addCard(run, id);
  markDated(run);
  return run;
}

// 15단계 중원 지도 판: 무소속 떠돌이로 운봉 여인숙에서 1일. 시작 덱은 무소속 기본 무공(옛 정파 기본)
function createWorldRun({ seed, extraCards, cls, knownClues, knownFoes, nemesis, knownDated, knownGates = [], knownRoads = [] }) {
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

// 세력별 시작 덱: 공통 시작 덱에서 starter.remove 를 빼고 starter.add 를 넣음
export function starterDeck(route) {
  return [...(route.deck ?? STARTER_DECK)];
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
    return pool.length || rarity === 'common' ? pool : pick('common');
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
export const RUN_SAVE_VERSION = 1; // 옛 3구역 지도 판
export const WORLD_SAVE_VERSION = 2; // 15단계 중원 지도 판

export function serializeRun(run) {
  const { rng, ...data } = run;
  return JSON.stringify({ v: run.mode === 'world' ? WORLD_SAVE_VERSION : RUN_SAVE_VERSION, ...data });
}

const PHASES = ['map', 'battle', 'reward', 'treasure', 'rest', 'shop', 'event', 'zoneClear', 'nightfall'];
const WORLD_PHASES = ['place', 'battle', 'reward', 'treasure', 'shop', 'event', 'nightfall', 'learn'];
const finiteNum = (v, min = 0) => typeof v === 'number' && Number.isFinite(v) && v >= min;

// 계열이 없는 옛 저장: 덱에 든 같은 세력 무공의 계열 중 가장 많은 것 (옛 사파 단검 덱 → 살수, 마교 혈조 덱 → 권사)
function guessClass(run, classes) {
  const count = {};
  for (const c of run.deck) {
    const def = CARDS[c.id];
    if (def?.faction === run.faction && Object.hasOwn(classes, def.cls)) count[def.cls] = (count[def.cls] ?? 0) + 1;
  }
  const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : 'sword';
}

// 깨졌거나 버전이 다르면 null. 모르는 행낭 물품·보물은 버리고(업데이트 대비), 빠진 목록은 빈 목록으로
export function parseRun(text) {
  try {
    const data = JSON.parse(text);
    if (data?.v === WORLD_SAVE_VERSION) return parseWorldRun(data);
    if (!data || data.v !== RUN_SAVE_VERSION || !Array.isArray(data.deck) || data.deck.length === 0) return null;
    if (!data.deck.every((c) => c && CARDS[c.id])) return null;
    if (!Array.isArray(data.map?.rows) || data.map.rows.length === 0) return null;
    if (!Number.isInteger(data.zone) || data.zone < 0 || data.zone > ZONE_COUNT) return null;
    if (!finiteNum(data.hp) || !finiteNum(data.maxHp, 1) || !finiteNum(data.gold) || !finiteNum(data.seed, -Infinity)) return null;
    if (!PHASES.includes(data.phase)) return null;
    const { v, ...run } = data;
    if (!FACTION_IDS.includes(run.faction)) run.faction = 'orthodox'; // 세력이 없던 옛 저장
    // 계열: 문자열이고 그 세력에 열린 계열만 (BUG-052: toString·배열 등 거름)
    const classes = ROUTES[run.faction].classes ?? {};
    if (typeof run.cls !== 'string' || !Object.hasOwn(classes, run.cls)) run.cls = guessClass(run, classes); // 계열이 없던 옛 저장 (BUG-051)
    for (const key of ['bag', 'treasures', 'cluesFound', 'visited', 'seenEvents', 'knownClues', 'knownFoes', 'knownDated']) {
      if (!Array.isArray(run[key])) run[key] = [];
    }
    run.bag = run.bag.filter((id) => CONSUMABLES[id]).slice(0, BAG_SIZE);
    run.treasures = run.treasures.filter((id) => TREASURES[id]);
    if (!Number.isInteger(run.rngCount) || run.rngCount < 0) run.rngCount = 0;
    // 값의 범위·연결도 확인 (BUG-029): 살아 있는 판은 체력 1 이상, 최대 체력 넘으면 깎음, 위치는 지도 안
    if (run.hp < 1) return null;
    run.hp = Math.min(run.hp, run.maxHp);
    if (run.position != null && !run.map.rows.flat().some((n) => n?.id === run.position)) return null;
    run.trueEnding = run.trueEnding === true;
    for (const key of ['knownFoes', 'knownDated', 'knownClues', 'seenEvents', 'cluesFound', 'visited']) run[key] = run[key].filter((x) => typeof x === 'string');
    if (typeof run.nemesis !== 'string') run.nemesis = null;
    // 날짜가 없던 옛 저장 (11단계 전): 구역과 지나온 칸으로 짐작
    if (!Number.isInteger(run.day) || run.day < 1) {
      run.day = 1 + Math.min(run.zone, ZONE_COUNT) * 30
        + run.visited.reduce((a, id) => a + nodeDays(run.map.rows.flat().find((n) => n?.id === id)), 0);
    }
    run.trueWin = run.trueWin === true;
    // 단계별로 꼭 필요한 데이터
    const need = {
      battle: () => ENEMIES[run.encounter?.enemyId]
        && finiteNum(run.encounter.scale?.hp) && finiteNum(run.encounter.scale?.strength, -Infinity),
      event: () => typeof run.event?.id === 'string' && Object.hasOwn(EVENTS, run.event.id), // BUG-080: constructor 등
      reward: () => Array.isArray(run.reward?.cards) && run.reward.cards.every((id) => CARDS[id]),
      treasure: () => Array.isArray(run.treasureChoice) && run.treasureChoice.every((id) => TREASURES[id]),
      shop: () => Array.isArray(run.shop?.items) && run.shop.items.every((it) => it
        && ({ card: CARDS, item: CONSUMABLES, treasure: TREASURES }[it.kind] ?? {})[it.id] && finiteNum(it.price)),
    }[run.phase];
    if (need && !need()) return null;
    // BUG-080: 지도 칸 종류·날짜 사건 표시를 확인 (모르는 종류면 버림, 엉뚱한 날짜 사건은 원래 칸으로)
    for (const n of run.map.rows.flat()) {
      if (!n || typeof n.type !== 'string' || !Object.hasOwn(NODE_TYPES, n.type)) return null;
      if (n.origType !== undefined && (typeof n.origType !== 'string' || !Object.hasOwn(NODE_TYPES, n.origType))) delete n.origType;
      if (n.dated !== undefined) {
        const ev = typeof n.dated === 'string' && Object.hasOwn(EVENTS, n.dated) ? EVENTS[n.dated] : null;
        if (!ev?.dated || (ev.route ?? 'orthodox') !== run.faction) {
          n.type = n.origType ?? 'event';
          delete n.dated;
          delete n.origType;
        }
      }
    }
    run.day = Math.min(run.day, DAY_LIMIT + 10);
    run.nightBound = run.nightBound === true;
    if (typeof run.bokiGift !== 'boolean') delete run.bokiGift;
    run.allies = Array.isArray(run.allies) ? run.allies.filter((id) => BOND_IDS.includes(id)) : [];
    run.pendingBonds = Array.isArray(run.pendingBonds) ? run.pendingBonds.filter((b) => b && BOND_IDS.includes(b.id) && Number.isInteger(b.n) && b.n > 0) : [];
    if (run.encounter && !Number.isFinite(run.encounter.p2Strength)) delete run.encounter.p2Strength;
    if (!Number.isInteger(run.longRestZone)) delete run.longRestZone;
    if (run.nightFrom && !(Number.isInteger(run.nightFrom.zone) && Number.isInteger(run.nightFrom.row))) delete run.nightFrom;
    // BUG-073: 보상 물품·카드 번호·제거 비용도 바로잡음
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
    // 지도 단계면 날짜 사건 칸을 지금 날짜에 맞게 정리하고, 100일이 지났으면 그날 밤 (BUG-080)
    if (run.phase === 'map') toMap(run);
    return run;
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
  for (const key of ['bag', 'treasures', 'cluesFound', 'seenEvents', 'knownClues', 'knownFoes', 'knownDated', 'gates', 'learned', 'gatesDone', 'gateNotes', 'invites', 'knownGates', 'knownRoads', 'roadsWalked']) {
    run[key] = Array.isArray(run[key]) ? run[key].filter((x) => typeof x === 'string') : [];
  }
  run.gates = run.gates.filter((id) => Object.hasOwn(PLACES, id));
  run.gatesDone = run.gatesDone.filter((id) => Object.hasOwn(GATES, id));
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
  if (!Number.isInteger(run.zone) || run.zone < 0 || run.zone > ZONE_COUNT) run.zone = actOf(run.day);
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

export function zonePools(run) {
  const pools = routeOf(run).pools;
  return pools[Math.min(run.zone, pools.length - 1)];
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

export function currentNode(run) {
  return run.position ? findNode(run.map, run.position) : null;
}

// 지금 갈 수 있는 칸들
export function availableNodes(run) {
  if (run.phase !== 'map') return [];
  const node = currentNode(run);
  if (!node) return run.map.rows[0];
  return node.next.map((id) => findNode(run.map, id));
}

// 한 칸을 마치고 지도로: 100일이 되었으면 남은 칸을 건너뛰고 그날 밤으로 (nightfall → beginNight)
// BUG-082: 100일이 와도 그 구역 두목은 거침 — nightfall → beginNight 가 그 구역 두목 칸으로 보내고, 두목을 이기면 그날 밤
export function toMap(run, { quiet = false } = {}) {
  if (run.mode === 'world') {
    // 중원 지도 판: 한 일을 마치면 그 장소로. 100일이면 어디에 있든 그날 밤 (nightfall → beginNight → startNight)
    if (run.zone < ZONE_COUNT) run.zone = actOf(run.day);
    run.phase = nightHasCome(run) && run.zone < ZONE_COUNT ? 'nightfall' : 'place';
    // 17-B: 그곳에 이야기·날짜 사건이 있으면 바로 (quiet: 길을 떠나는 중·불러오기)
    if (run.phase === 'place' && !quiet) {
      const id = worldStoryAt(run);
      if (id) {
        run.seenEvents.push(id);
        run.event = { id, result: null };
        run.phase = 'event';
      }
    }
    return;
  }
  run.phase = nightHasCome(run) && run.zone < ZONE_COUNT && !run.nightBound ? 'nightfall' : 'map';
  if (run.phase === 'map') markDated(run);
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
export function worldStoryAt(run) {
  const ids = Object.keys(WORLD_EVENTS).filter((id) => worldStoryOpen(run, id));
  return ids.find((id) => EVENTS[id].dated) ?? ids[0] ?? null;
}

// ── 날짜 사건 (11-B) ─────────────────────────
// 그 날짜 범위에 그 구역에 있을 때만 열리는 이야기 사건 (events.js 의 dated: [시작일, 끝일])
export function datedEventsOpen(run) {
  return EVENT_IDS.filter((id) => {
    const ev = EVENTS[id];
    return ev.dated && (ev.route ?? 'orthodox') === run.faction && (ev.zone ?? 0) === run.zone
      && run.day >= ev.dated[0] && run.day <= ev.dated[1] && !run.seenEvents.includes(id);
  });
}

// 열린 날짜 사건을 다음에 갈 수 있는 칸 하나에 올려 둠 (금색 緣). 창이 닫히면 원래 칸으로
// 운기조식은 자리로 쓰지 않음 (BUG-078: 5층·11층 휴식이 사라짐). 자리가 없으면 다음 칸으로 미룸
const DATED_HOST = ['event', 'battle', 'shop'];
export function markDated(run) {
  const open = datedEventsOpen(run);
  const availIds = new Set(availableNodes(run).map((n) => n.id));
  for (const n of run.map.rows.flat()) {
    // 창이 닫혔거나, 지나쳐서 이제 갈 수 없는 금색 칸은 원래 칸으로 (BUG-079: 같은 사건이 두 칸으로 보임)
    if (n.dated && !run.visited.includes(n.id) && (!open.includes(n.dated) || !availIds.has(n.id))) {
      n.type = n.origType ?? n.type;
      delete n.dated;
      delete n.origType;
    }
  }
  const avail = availableNodes(run);
  for (const id of open) {
    if (avail.some((n) => n.dated === id)) continue;
    const hosts = avail.filter((n) => !n.dated && DATED_HOST.includes(n.type));
    if (!hosts.length) continue;
    const host = hosts[Math.floor(hosts.length / 2)];
    host.origType = host.type;
    host.type = 'event';
    host.dated = id;
  }
}

export function enterNode(run, id) {
  if (!availableNodes(run).some((n) => n.id === id)) return false;
  const node = findNode(run.map, id);
  run.position = id;
  run.visited.push(id);
  run.day += nodeDays(node);

  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const pools = zonePools(run);
    const pool = node.type === 'boss' ? pools.boss
      : node.type === 'elite' ? pools.elite
        : node.row <= 2 ? pools.easy : pools.normal;
    const choices = pool.length > 1 ? pool.filter((e) => e !== run.lastEnemy) : pool;
    const enemyId = choices[Math.floor(run.rng() * choices.length)];
    run.lastEnemy = enemyId;
    const tier = ENEMIES[enemyId].tier;
    run.encounter = { enemyId, tier, scale: scaleForRow(node.row, tier, run.zone) };
    run.phase = 'battle';
  } else if (node.type === 'rest') {
    run.phase = 'rest';
  } else if (node.type === 'shop') {
    run.shop = makeShop(run);
    run.phase = 'shop';
  } else if (node.type === 'event') {
    const eventId = node.dated ?? pickEvent(run, node.row);
    run.seenEvents.push(eventId);
    run.event = { id: eventId, result: null };
    run.phase = 'event';
  }
  return true;
}

// 이야기 기연(주노, 흰 옷의 사내)은 조건이 맞으면 그 판에서 먼저 한 번씩 나오고, 나머지는 무작위
export function pickEvent(run, row) {
  if (run.mode === 'world') {
    // 중원 지도 판 (15단계): 이야기 기연·날짜 사건은 17단계에 장소로 옮김 — 지금은 일반 기연만
    const normal = EVENT_IDS.filter((e) => !EVENTS[e].story && !EVENTS[e].dated);
    const fresh = normal.filter((e) => !run.seenEvents.includes(e));
    const pool = fresh.length ? fresh : normal;
    return pool[Math.floor(run.rng() * pool.length)];
  }
  const story = EVENT_IDS.find((e) => EVENTS[e].story && !EVENTS[e].dated && (EVENTS[e].zone ?? 0) === run.zone
    && (EVENTS[e].route ?? 'orthodox') === run.faction
    && !run.seenEvents.includes(e) && row >= (EVENTS[e].minRow ?? 0));
  if (story) return story;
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
export function encounterFx(run) {
  const fx = statBonusFx(run.stats);
  if (!(run.encounter?.road && (run.fatigue ?? 0) >= TIRED_FATIGUE)) return fx;
  const out = { ...(fx ?? {}) };
  out.startStatus = { ...(out.startStatus ?? {}), energy: (out.startStatus?.energy ?? 0) - 1 };
  return out;
}

// 회귀 지식으로 적의 수를 얼마나 아는가 (고수·두목만)
export function foresightFor(run, enemyId) {
  const def = ENEMIES[enemyId];
  if (!def || (def.tier !== 'elite' && def.tier !== 'boss')) return 0;
  if (run.nemesis && run.nemesis === def.art) return 2;
  return (run.knownFoes ?? []).includes(def.art) ? 1 : 0;
}

export function finishBattle(run, battle) {
  // 한 전투는 한 번만 (BUG-068: 화면이 승패 확정 순간과 연출 뒤에 두 번 부를 수 있음)
  if (battle.finished) return false;
  // 싸워 본 고수·두목은 기억에 남음 (같은 생의 다음 만남부터, 다음 생에도 — 화면이 회귀 기록에 옮김)
  const foe = ENEMIES[battle.enemy.id];
  if (foe && (foe.tier === 'elite' || foe.tier === 'boss') && !(run.knownFoes ??= []).includes(foe.art)) run.knownFoes.push(foe.art);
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
  run.encounter = null;
  if (gate) advanceGate(run, gate, gateStep); // 관문 한 칸을 넘음 (16단계)
  if (final) {
    // 진엔딩 조건을 갖춘 판: 귀면 뒤에 백리현이 나타남 (잃은 체력의 TRUE_BOSS_HEAL 회복)
    if (run.trueEnding && beaten !== TRUE_BOSS) {
      run.hp = Math.min(run.maxHp, run.hp + Math.ceil((run.maxHp - run.hp) * TRUE_BOSS_HEAL));
      // bridge: 백리현 등장 장면을 아직 안 봄 (새로고침해도 다시 보여 줌 — BUG-030)
      run.encounter = { enemyId: TRUE_BOSS, tier: 'boss', final: true, scale: { hp: 1, strength: 0 }, bridge: true };
      run.phase = 'battle';
      return;
    }
    run.trueWin = beaten === TRUE_BOSS;
    run.phase = 'victory';
    return;
  }
  if (tier === 'boss' && run.mode !== 'world') {
    // 구역 돌파: 보물(대환단 포함) → 무공 → 다음 구역
    run.zonesCleared = Math.max(run.zonesCleared, run.zone + 1);
    const gold = randInt(run.rng, GOLD_REWARD.boss);
    run.gold += gold;
    run.reward = { gold, cards: rollCards(run, REWARD_WEIGHTS.boss, 3), item: null, itemKept: false };
    // 두목 보물(대환단 + 세력 두목 보물) 중 아직 없는 것 하나를 후보 맨 앞에
    const bossPool = treasuresByRarity('boss')
      .filter((id) => !run.treasures.includes(id) && (!TREASURES[id].faction || TREASURES[id].faction === run.faction));
    const choice = bossPool.length ? [bossPool[Math.floor(run.rng() * bossPool.length)]] : [];
    run.treasureChoice = [...choice, ...rollTreasures(run, 3 - choice.length)];
    run.pendingAdvance = true;
    run.phase = 'treasure';
    return;
  }
  const gold = randInt(run.rng, GOLD_REWARD[tier]);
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
  if (run.pendingAdvance) run.phase = 'zoneClear';
  else toMap(run);
  return true;
}

// 다음 구역으로 (마지막 구역 뒤에는 그날 밤의 최종 결전)
// meta 를 주면: 세 길의 핵심 단서를 모두 모은 회귀라면 진엔딩 판이 됨
export function advanceZone(run, meta = null) {
  if (run.phase !== 'zoneClear') return false;
  run.pendingAdvance = false;
  run.hp = Math.min(run.maxHp, run.hp + Math.ceil((run.maxHp - run.hp) * ZONE_HEAL_RATIO));
  // 100일이 지났으면 남은 구역을 건너뛰고 바로 그날 밤 (숨 고르기는 한 번만 — BUG-081). 오른 층은 이 구역 두목까지 (BUG-081)
  if (nightHasCome(run) && run.zone + 1 < ZONE_COUNT) {
    run.nightFrom = { zone: run.zone, row: ROWS };
    run.lastEnemy = null;
    startNight(run, meta);
    return true;
  }
  run.zone += 1;
  run.position = null;
  run.visited = [];
  run.lastEnemy = null;
  if (run.zone >= ZONE_COUNT) {
    startNight(run, meta);
    return true;
  }
  run.map = generateMap(run.seed + run.zone * 7919);
  toMap(run);
  return true;
}

// 그날 밤의 객잔: 최종 결전 (진엔딩 조건이면 귀면 뒤 백리현)
function startNight(run, meta) {
  if (run.mode === 'world') {
    run.place = NIGHT_PLACE;
    run.day = DAY_LIMIT; // 길·수련이 100일을 넘겨도 그날 밤은 100일 (리뷰 15)
  }
  run.zone = ZONE_COUNT;
  run.position = null;
  run.visited = [];
  run.day = Math.max(run.day, DAY_LIMIT);
  run.encounter = { enemyId: routeOf(run).finalBoss, tier: 'boss', final: true, scale: { hp: 1, strength: 0 } };
  run.trueEnding = !!meta && hasTrueClues(meta.clues ?? []);
  // 인연 (12단계): 문턱을 넘은 인물이 그날 밤을 바꿈
  run.allies = meta ? finaleAllies(meta) : [];
  for (const id of run.allies) {
    const fx = FINALE_EFFECT[id];
    if (fx.bossHp) run.encounter.scale.hp *= fx.bossHp;
    if (fx.phase2Strength) run.encounter.p2Strength = (run.encounter.p2Strength ?? 0) + fx.phase2Strength;
    if (fx.item) run.bokiGift = addItem(run, fx.item); // 행낭이 가득하면 false — 대사가 달라짐
  }
  run.phase = 'battle';
}

// 100일: 3구역을 다 끝내지 못했어도 그날 밤이 온다. 남은 일반 칸은 건너뛰고 이 구역 두목부터 (BUG-082 A안 —
// 두목을 건너뛰면 오히려 이득이었음). 두목을 이기면 advanceZone 이 숨을 한 번 고르고 그날 밤으로
export function beginNight(run, meta = null) {
  if (run.phase !== 'nightfall') return false;
  if (run.mode === 'world') {
    // 중원 지도 판: 어디에 있든 바로 청운객잔으로
    startNight(run, meta);
    return true;
  }
  run.nightBound = true;
  const boss = run.map.rows[run.map.rows.length - 1][0];
  run.position = boss.id;
  run.visited.push(boss.id);
  const pool = zonePools(run).boss;
  const enemyId = pool[Math.floor(run.rng() * pool.length)];
  run.lastEnemy = enemyId;
  run.encounter = { enemyId, tier: ENEMIES[enemyId].tier, scale: scaleForRow(boss.row, ENEMIES[enemyId].tier, run.zone) };
  run.phase = 'battle';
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

export function canRestHeal(run) {
  return run.hp < run.maxHp;
}

// 체력이 가득하면 아무것도 바꾸지 않고 false (휴식 대신 leaveRest) — BUG-025
export function restHeal(run) {
  if (run.phase !== 'rest' || !canRestHeal(run)) return false;
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + restHealAmount(run));
  toMap(run);
  return run.hp - before;
}

// 휴식도 연마도 하지 않고 지나감
export function leaveRest(run) {
  if (run.phase !== 'rest') return false;
  toMap(run);
  return true;
}

export function restUpgrade(run, uid) {
  if (run.phase !== 'rest') return false;
  const card = run.deck.find((c) => c.uid === uid);
  if (!card || !canUpgrade(card)) return false;
  card.upgraded = true;
  toMap(run);
  return true;
}

// 오래 머문다 (11단계): 회복과 연마를 둘 다, 대신 LONG_REST_DAYS 만큼 날이 더 감
// BUG-082: 회복은 보통 휴식의 절반, 구역마다 한 번
export function longRestHeal(run) {
  return Math.ceil(restHealAmount(run) / 2);
}

export function canRestLong(run) {
  return run.phase === 'rest' && run.longRestZone !== run.zone && canRestHeal(run) && run.deck.some(canUpgrade);
}

export function restLong(run, uid) {
  if (!canRestLong(run)) return false;
  const card = run.deck.find((c) => c.uid === uid);
  if (!card || !canUpgrade(card)) return false;
  run.hp = Math.min(run.maxHp, run.hp + longRestHeal(run));
  card.upgraded = true;
  run.day += LONG_REST_DAYS;
  run.longRestZone = run.zone;
  toMap(run);
  return true;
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
