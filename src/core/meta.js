// 회귀 기록 (판과 판 사이에 남는 것)
//   - 회차 수, 프롤로그를 봤는지
//   - 기억한 무공: 죽을 때마다 그 판에서 익힌 무공 1개를 영구히 기억
//   - 알아낸 단서
// 저장은 화면 쪽(localStorage)에서 하고, 여기서는 데이터와 규칙만 다룸.
import { CARDS } from './cards.js';

export const META_VERSION = 1;
export const MAX_MEMORY_SLOTS = 3;

export function createMeta() {
  return {
    version: META_VERSION,
    prologueDone: false,
    runs: 0, // 회귀 후 시작한 판 수
    worldRuns: 0, // 그중 중원 지도 판 (15단계)
    deaths: 0,
    clears: { zone1: 0, zone2: 0, zone3: 0, final: 0, trueEnd: 0 },
    memories: [], // 기억한 무공 id (중복 없음)
    clues: [], // 알아낸 단서 id
    bestFloor: 0,
    met: {}, // 이야기 인물을 만난 횟수 (회차를 넘어 누적) { juno: 2, ... }
    pendingMemory: null, // 쓰러진 뒤 아직 고르지 않은 기억 후보 (새로고침해도 다시 고르게)
    lastDeath: null, // 마지막으로 나를 죽인 적 id (회귀 직후 대사)
    lastEnd: null, // 직전 생이 끝난 방식: death(전투에서 쓰러짐) · abandon(포기) · normal(일반 엔딩) · true(진엔딩)
    pendingEnding: null, // 아직 끝까지 보지 못한 엔딩 { kind: 'true'|'normal', floor, battlesWon, deck, gold } — BUG-030
    routeStats: {}, // 세력별 { runs, bestZone, wins }
    foes: [], // 싸워 본 고수·두목 (그림 키) — 다음 생에 그다음 수까지 보임 (11-C)
    dated: [], // 본 적 있는 날짜 사건 id — 다음 생 달력에 날짜와 함께 (11-C)
    bonds: { sooha: 0, yeonhwa: 0, boki: 0 }, // 인연 (12단계, bonds.js)
    endings: [], // 본 결말·결말 조각 id (12단계, 기록 화면 "모은 결말")
    gates: [], // 넘어 본 관문 (16단계 — 다음 생 지름길)
    places: [], // 가 본 장소 (16단계)
    roads: [], // 걸어 본 길 'a|b' (16단계 — 다음 생 위험 한 단계 아래)
    trains: [], // 해 본 수련 종목 id (18-A 수련 요령 — 다음 생 첫 3회 ×1.5)
    ambushRoads: [], // 습격당한 길 'a|b' (18-A 「여기서 당했다」 매복 선택)
    masters: [], // 만난 숨은 스승 id (18-A — 다음 생엔 찾아가기)
  };
}

const count = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
const strList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

// BUG-108: 저장 문자열을 기록으로 읽을 수 있는가 (깨졌거나 버전이 다르면 false — 화면은 원본을 따로 남기고 알림)
export function metaReadable(text) {
  try {
    const data = JSON.parse(text);
    return !!data && typeof data === 'object' && !Array.isArray(data) && data.version === META_VERSION;
  } catch {
    return false;
  }
}

// 저장된 문자열 → 기록. 깨졌거나 버전이 다르면 새 기록, 값이 이상하면 기본값으로
export function parseMeta(text) {
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || data.version !== META_VERSION) return createMeta();
    const base = createMeta();
    const meta = { ...base };
    meta.prologueDone = data.prologueDone === true;
    meta.runs = count(data.runs);
    meta.worldRuns = count(data.worldRuns);
    meta.deaths = count(data.deaths);
    meta.bestFloor = count(data.bestFloor);
    meta.clears = { ...base.clears };
    for (const k of Object.keys(base.clears)) meta.clears[k] = count(data.clears?.[k]);
    meta.memories = [...new Set(strList(data.memories).filter((id) => CARDS[id]))];
    meta.clues = [...new Set(strList(data.clues))];
    meta.foes = [...new Set(strList(data.foes))];
    meta.dated = [...new Set(strList(data.dated))];
    meta.endings = [...new Set(strList(data.endings))];
    meta.gates = strList(data.gates);
    meta.places = strList(data.places);
    meta.roads = strList(data.roads);
    // 18-A: 새 항목은 없으면 빈 목록 (META_VERSION 1 그대로)
    meta.trains = [...new Set(strList(data.trains))];
    meta.ambushRoads = [...new Set(strList(data.ambushRoads))];
    meta.masters = [...new Set(strList(data.masters))];
    meta.bonds = { sooha: 0, yeonhwa: 0, boki: 0 };
    for (const k of Object.keys(meta.bonds)) meta.bonds[k] = Math.min(99, count(data.bonds?.[k]));
    meta.met = {};
    for (const [k, v] of Object.entries(data.met && typeof data.met === 'object' ? data.met : {})) {
      if (Number.isInteger(v) && v > 0) meta.met[k] = v;
    }
    setPendingMemory(meta, strList(data.pendingMemory));
    meta.lastDeath = typeof data.lastDeath === 'string' ? data.lastDeath : null;
    meta.lastEnd = ['death', 'abandon', 'normal', 'true'].includes(data.lastEnd) ? data.lastEnd : null;
    const pe = data.pendingEnding;
    meta.pendingEnding = pe && typeof pe === 'object' && ['true', 'normal'].includes(pe.kind)
      ? {
        kind: pe.kind, floor: count(pe.floor), day: Math.min(100, count(pe.day)) || 100, battlesWon: count(pe.battlesWon), deck: count(pe.deck), gold: count(pe.gold),
        allies: strList(pe.allies).filter((id) => ['sooha', 'yeonhwa', 'boki'].includes(id)),
        // 17-C: 다시 보기에도 편 없는 생 변주·이번 생의 이름이 같게
        mode: pe.mode === 'world' ? 'world' : null,
        faction: ['orthodox', 'unorthodox', 'demonic'].includes(pe.faction) ? pe.faction : null,
        stats: pe.stats && typeof pe.stats === 'object'
          ? Object.fromEntries(Object.entries(pe.stats).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)))
          : null,
      }
      : null;
    for (const [f, st] of Object.entries(data.routeStats && typeof data.routeStats === 'object' ? data.routeStats : {})) {
      if (st && typeof st === 'object') meta.routeStats[f] = { runs: count(st.runs), bestZone: count(st.bestZone), wins: count(st.wins) };
    }
    return meta;
  } catch {
    return createMeta();
  }
}

export function serializeMeta(meta) {
  return JSON.stringify(meta);
}

// 들고 시작할 수 있는 기억 무공 개수: 1개에서 3회차마다 1개씩, 최대 3개
// upcoming = 1 이면 "곧 시작할 판" 기준으로 미리 계산 (세력 선택 화면은 판 시작 전이라)
export function memorySlots(meta, upcoming = 0) {
  const runs = Number.isFinite(meta.runs) ? meta.runs : 0;
  return Math.min(MAX_MEMORY_SLOTS, 1 + Math.floor((runs + upcoming) / 3));
}

// 죽은 판에서 기억할 수 있는 무공 후보: 그 판에서 새로 얻은 무공 (시작 덱 카드 제외, 중복 제거)
export function memoryCandidates(run) {
  const ids = [];
  for (const card of run.deck) {
    if (CARDS[card.id].rarity === 'starter') continue;
    if (!ids.includes(card.id)) ids.push(card.id);
  }
  return ids;
}

export function rememberCard(meta, id) {
  if (!CARDS[id] || CARDS[id].rarity === 'starter') return false;
  if (!meta.memories.includes(id)) meta.memories.push(id);
  return true;
}

// 쓰러진 뒤 고를 기억 후보를 남겨 둠 (시작 덱·모르는 카드 제외, 없으면 null)
export function setPendingMemory(meta, ids) {
  const list = [...new Set(ids)].filter((id) => CARDS[id] && CARDS[id].rarity !== 'starter');
  meta.pendingMemory = list.length ? list : null;
}

// 고르기 끝 (id = null 이면 고르지 않음)
export function resolvePendingMemory(meta, id) {
  if (id && meta.pendingMemory?.includes(id)) rememberCard(meta, id);
  meta.pendingMemory = null;
}

export function finishPrologue(meta) {
  meta.prologueDone = true;
}

export function startNewRun(meta, { world = false } = {}) {
  meta.runs += 1;
  if (world) meta.worldRuns = (meta.worldRuns ?? 0) + 1;
}

// abandoned: 이어하지 않고 버린 판 — 전투 중 저장이어도 그 적에게 쓰러진 것이 아님 (BUG-074)
export function recordRunEnd(meta, run, { abandoned = false } = {}) {
  meta.bestFloor = Math.max(meta.bestFloor, runFloor(run));
  if (run.phase === 'defeat') {
    meta.deaths += 1;
    meta.lastDeath = abandoned ? null : run.encounter?.enemyId ?? null;
  }
  if (run.phase === 'victory') meta.lastDeath = null;
  meta.lastEnd = run.phase === 'victory' ? (run.trueWin ? 'true' : 'normal') : (meta.lastDeath ? 'death' : 'abandon');
  for (let z = 1; z <= Math.min(3, run.zonesCleared ?? 0); z++) meta.clears[`zone${z}`] += 1;
  if (run.phase === 'victory') meta.clears.final += 1;
  if (run.phase === 'victory' && run.trueWin) meta.clears.trueEnd += 1;
  const f = run.faction ?? 'orthodox';
  const st = meta.routeStats[f] ?? { runs: 0, bestZone: 0, wins: 0 };
  st.runs += 1;
  st.bestZone = Math.max(st.bestZone, run.phase === 'victory' ? 3 : 0); // 중원 지도 판: 그날 밤을 넘겼는가 (리뷰 17)
  if (run.phase === 'victory') st.wins += 1;
  meta.routeStats[f] = st;
  if (run.phase === 'victory') {
    meta.pendingEnding = {
      kind: run.trueWin ? 'true' : 'normal', floor: runFloor(run), day: Math.min(100, run.day ?? 100), battlesWon: run.battlesWon ?? 0, deck: run.deck?.length ?? 0, gold: run.gold ?? 0,
      allies: [...(run.allies ?? [])], // 결말 조각 다시 보기 (12단계)
      mode: run.mode === 'world' ? 'world' : null, faction: run.faction ?? null, stats: run.stats ? { ...run.stats } : null, // 17-C
    };
  }
}

// 엔딩 대사와 결과 화면을 끝까지 봤음
export function clearPendingEnding(meta) {
  meta.pendingEnding = null;
}

// 지금까지 오른 층 (구역마다 13층: 12층 + 두목)
export function runFloor(run) {
  // 중원 지도 판 (15단계): 층 대신 지낸 날로 (100일 = 39층에 맞춤 — 옛 기록과 견줄 수 있게)
  return Math.min(39, Math.floor((run.day ?? 1) * 0.39));
}

export function addClue(meta, id) {
  if (meta.clues.includes(id)) return false;
  meta.clues.push(id);
  return true;
}

// 고른 기억 무공이 슬롯 수를 넘지 않고, 실제로 기억한 것인지 확인
export function validateLoadout(meta, ids, upcoming = 0) {
  if (ids.length > memorySlots(meta, upcoming)) return false;
  return ids.every((id) => meta.memories.includes(id)) && new Set(ids).size === ids.length;
}

// 이야기 인물과 만남: 만난 횟수(이번 포함)를 돌려줌 → 회차마다 다른 대사
export function meetNpc(meta, id) {
  meta.met[id] = (meta.met[id] ?? 0) + 1;
  return meta.met[id];
}

// 회귀 지식 (11-C): 새로 알게 된 것만 더하고, 더한 게 있으면 true
export function learnAll(meta, key, ids) {
  const list = meta[key] ?? (meta[key] = []);
  let added = false;
  for (const id of ids ?? []) {
    if (typeof id === 'string' && !list.includes(id)) {
      list.push(id);
      added = true;
    }
  }
  return added;
}

// 인연 쌓기 (12단계): 판에서 생긴 인연을 회귀 기록에 옮김
export function addBonds(meta, gained) {
  meta.bonds ??= { sooha: 0, yeonhwa: 0, boki: 0 };
  let added = false;
  for (const { id, n } of gained ?? []) {
    if (!Object.hasOwn(meta.bonds, id) || !Number.isInteger(n) || n <= 0) continue;
    meta.bonds[id] = Math.min(99, meta.bonds[id] + n);
    added = true;
  }
  return added;
}
