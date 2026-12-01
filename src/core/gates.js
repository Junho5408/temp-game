// 16단계 관문·맹세·전선·배우기 (docs/DESIGN-14.md 「관문과 진행 순서」「무공 배우기와 세력」)
// 관문은 정해진 순서가 아니라 그래프: 비무대회·녹림 산채·마교 서열전 가운데 무엇을 먼저 하느냐가 생마다 다른 계획.
// 녹림(토벌=정·가입=사)과 서열전(마)은 맹세 — 한 생에 하나뿐. 맹세한 편의 전선 하나에서 핵심 단서.
// 수치는 처음 값이며 밸런스에서 조정.
import { ENEMIES } from './enemies.js';
import { EVENTS } from './events.js';
import { CARDS, cardsByRarity } from './cards.js';
import { PLACES } from './world.js';
import { toMap, addCard, scaleForRow } from './run.js';
import { statPerks } from './stats.js';

// 관문 한 칸(step): { enemy } 또는 { pool: [...] } (무작위 하나) 또는 { event } (이야기 장면)
// oath: 다 넘으면 맹세하는 편 / opens: 열리는 장소 / window: [시작일, 끝일] / from: 이 날부터 / need: 맹세 조건
// expel: 지면 죽지 않고 쫓겨남 (관문·시험) — 전선은 죽음
// skipKnown: 지난 생에 넘어 본 관문이면 이 칸부터 (회귀 지식 — 지름길)
export const GATES = {
  tourney: {
    name: '비무대회', place: 'city', window: [14, 22], until: 25, expel: true, skipKnown: 1, // 예선은 14~22일에 들어가고, 결승은 25일 무렵까지
    desc: '후기지수 비무대회. 예선 → 본선 → 결승. 입상하면 무림맹 지부, 우승하면 남궁세가 초청장',
    steps: [{ pool: ['ironFist', 'ronin', 'inspector'] }, { enemy: 'masked' }, { enemy: 'spy' }],
    stepNames: ['예선', '본선', '결승'],
    // 본선을 넘으면(입상) 지부가 열림 — 마지막까지 가지 않아도
    milestones: { 2: { opens: ['alliance'], text: '입상! 무림맹 지부의 문이 열렸다' } },
    opens: ['alliance'], invite: 'namgung',
  },
  banditRaid: {
    name: '녹림 토벌', place: 'bandit', from: 15, oath: 'orthodox', expel: true, skipKnown: 1, rival: 'banditJoin',
    desc: '무림맹 토벌대에 끼어 녹림 산채를 친다. 넘으면 정파에 맹세 — 화산·무당의 길이 열린다',
    steps: [{ enemy: 'twinBlade' }, { enemy: 'nokrimKing' }],
    stepNames: ['산채 행동대장', '총채주'],
    opens: ['huashan', 'alliance', 'wudang'],
  },
  banditJoin: {
    name: '녹림 가입', place: 'bandit', from: 15, oath: 'unorthodox', expel: true, skipKnown: 1, rival: 'banditRaid',
    desc: '산채의 서열전에 끼어든다. 넘으면 사파에 맹세 — 녹림의 무공과 산채 수련이 열린다',
    steps: [{ pool: ['bandit', 'blackWind'] }, { enemy: 'twinBlade' }, { enemy: 'nokrimRival' }],
    stepNames: ['말단 서열전', '행동대장', '총채주'],
    opens: [],
  },
  cultTrial: {
    name: '마교 서열전', place: 'cult', from: 30, oath: 'demonic', expel: true, skipKnown: 1,
    desc: '혈공 장로의 시험을 넘어 서열전에 오른다. 넘으면 마교에 맹세 — 총단 안쪽이 열린다',
    steps: [{ pool: ['cultNovice', 'cultSword', 'cultShadow'] }, { pool: ['twinFang', 'redLash'] }, { enemy: 'rivalProdigy' }],
    stepNames: ['서열 말석', '서열 상위', '서열 1위'],
    opens: [],
  },
  // 3막 전선 (편마다 하나) — 핵심 단서. 지면 죽음
  frontNorth: {
    name: '북쪽 관문 전선', place: 'northPass', from: 61, until: 90, need: 'orthodox', front: true,
    desc: '정마 전선. 혈마 장로를 막아 선다 — 배신자의 흔적',
    steps: [{ enemy: 'bloodWolf' }, { enemy: 'bloodElder' }],
    stepNames: ['혈영대 부대주', '혈마 장로'],
  },
  frontAlliance: {
    name: '무림맹 지부 습격', place: 'alliance', from: 61, until: 90, need: 'unorthodox', front: true,
    desc: '연합의 습격에 섞여 지부를 친다 — 돈을 댄 자의 장부',
    steps: [{ enemy: 'patrolCaptain' }, { enemy: 'allianceElder' }],
    stepNames: ['순찰대장', '맹 장로'],
  },
  frontCamp: {
    name: '혈영대 막사', place: 'cult', from: 61, until: 90, need: 'demonic', front: true,
    desc: '교주의 명 없이 움직이는 혈영대의 막사 — 누가 그들을 불렀나',
    steps: [{ enemy: 'bloodWolfD' }, { event: 'bloodCamp' }],
    stepNames: ['혈영대 부대주', '막사 안'],
  },
  // ── 17단계 관문 B·C·D ─────────────────
  gangBoss: {
    name: '흑도 맹주의 인정', place: 'heukdo', from: 8, expel: true, test: true,
    desc: '흑도 맹주 조광에게 눈도장을 받는다 — 하오문 객잔이 열리고 흑도 무공의 희귀까지',
    steps: [{ pool: ['gangThug', 'gambler'] }, { enemy: 'gangLord' }],
    stepNames: ['맹주의 부하', '흑도 맹주'],
  },
  shaolinPath: {
    name: '소림 산문', place: 'shaolin', expel: true, test: true,
    desc: '산문을 지키는 파계승을 넘어 소림에 든다 — 소림 수련과 무공',
    steps: [{ enemy: 'fallenMonk' }],
    stepNames: ['파계승'],
  },
  snakeGate: {
    name: '독사방 길목', place: 'snakePass', from: 20, expel: true,
    desc: '독사방과 만독수를 넘는다 — 정파 쪽이면 사천당가, 아니면 독곡이 열린다',
    steps: [{ enemy: 'snakeWoman' }, { enemy: 'poisonKing' }],
    stepNames: ['독사방 독수', '만독수'],
    opensFn: (run) => [leansOrthodox(run) ? 'tang' : 'valley'],
  },
  // ── 17단계 문파 시험 (E): 이기면 그곳 류파의 희귀 무공 + 장경각 보물 (고수 보상) ─────────────────
  hwasanTest: { name: '화산 시험', place: 'huashan', expel: true, test: true, desc: '화산 이대제자와 겨룬다', steps: [{ enemy: 'hwasanElder' }], stepNames: ['화산 이대제자'] },
  wudangTest: { name: '무당 시험', place: 'wudang', expel: true, test: true, desc: '팔괘 교두와 무당 장문제자', steps: [{ enemy: 'ironInstructor' }, { enemy: 'wudangElder' }], stepNames: ['팔괘 교두', '무당 장문제자'] },
  allianceTest: { name: '비영각 시험', place: 'alliance', expel: true, test: true, need: 'notHostile', desc: '순찰대장과 겨룬다', steps: [{ enemy: 'patrolCaptain' }], stepNames: ['순찰대장'] },
  namgungTest: { name: '남궁 시험', place: 'namgungHouse', expel: true, test: true, desc: '남궁세가 소가주와 겨룬다', steps: [{ enemy: 'namgungHeir' }], stepNames: ['소가주'] },
  beggarTest: { name: '개방 시험', place: 'beggars', expel: true, test: true, desc: '취한 장로의 타구봉을 견딘다', steps: [{ enemy: 'beggarElder' }], stepNames: ['개방 장로'] },
  haomunTest: { name: '하오문 시험', place: 'haomunInn', expel: true, test: true, desc: '하오문 정보상을 잡는다', steps: [{ enemy: 'haomunBoss' }], stepNames: ['정보상'] },
  tangTest: { name: '당가 시험', place: 'tang', expel: true, test: true, desc: '당가의 암기 고수와 겨룬다', steps: [{ enemy: 'tangHeir' }], stepNames: ['당가 고수'] },
  diancangTest: { name: '점창 시험', place: 'diancang', expel: true, test: true, desc: '점창 쾌검수와 겨룬다', steps: [{ enemy: 'diancangSword' }], stepNames: ['쾌검수'] },
  wineDuel: { name: '주막 결투', place: 'wineshop', expel: true, test: true, desc: '낭인과 술값을 걸고 칼을 겨룬다', steps: [{ enemy: 'roninU' }], stepNames: ['낭인'] },
};
export const GATE_IDS = Object.keys(GATES);
export const GATE_STEP_DAYS = 1;
// 관문에서 지면: 최대 체력의 35%·피로 100·3일 (쫓겨나기)
// BUG-094: 체력 1 이면 맹세 전 산채·총단(쉴 수 없음)에서 위험 높은 길을 그 몸으로 걸어야 해 길 위 죽음으로 이어졌음 — 사흘 몸을 추스른 만큼
export const EXPEL = { hpRatio: 0.35, fatigue: 100, days: 3 };

// 맹세 특전 (옛 세력 고유 규칙 passive 를 옮김)
export const OATH_GOLD = { unorthodox: 40 };
export const FACTION_NAMES = { orthodox: '정파', unorthodox: '사파', demonic: '마교' };

// 장소가 가르치는 류파 (1차 9곳) — 고른 계열의 류파만 보임
// 17단계: 27개 류파가 모두 어딘가에서 (DESIGN-14 장소 표)
export const TEACH = {
  heukdo: ['heukdo', 'heukho', 'jeonjang'],
  bandit: ['nokrim', 'hamjeong'],
  huashan: ['hwasan'],
  alliance: ['biyeong'],
  cult: ['cheonma', 'hyeolgeom', 'magum', 'hyeolsu', 'maryeong', 'hyeoltu', 'hyeolyeong', 'dokhyeol', 'geurimja'],
  wineshop: ['nangin'],
  shaolin: ['sorim'],
  wudang: ['mudang', 'palgwae'],
  namgungHouse: ['namgung'],
  beggars: ['gaebang'],
  haomunInn: ['haomun'],
  tang: ['danga'],
  valley: ['dokmun', 'cheolsa'],
  diancang: ['jeomchang'],
};
// 그 장소의 시험(test 관문)을 넘으면 그곳 류파의 희귀 무공까지 (두 단계 풀)
export function placeTestDone(run, placeId) {
  return Object.entries(GATES).some(([id, g]) => g.place === placeId && (g.test || g.oath) && (run.gatesDone ?? []).includes(id));
}
// 독사방 길목 뒤 당가/독곡: 정파에 맹세했거나, 맹세 전이면 정파 류파를 더 배웠으면 당가
function leansOrthodox(run) {
  if (run.faction) return run.faction === 'orthodox';
  const n = (f) => (run.learned ?? []).filter((s) => schoolFaction(s) === f).length;
  return n('orthodox') >= n('unorthodox') + n('demonic');
}
export const ENTRY_FEE = 40; // 그 류파에서 처음 배울 때 (입문 사례)

// 류파 → 세력
export function schoolFaction(school) {
  const c = Object.values(CARDS).find((x) => x.school === school);
  return c?.faction ?? null;
}

// ── 관문 진행 ─────────────────────────
export function gateState(run, id) {
  return (run.gateProgress ?? {})[id] ?? 0;
}
// 다음에 싸울 칸: 넘은 칸 수, 아직 하나도 못 넘었으면 지름길(지난 생에 넘어 본 관문) — 화면과 startGate 가 같이 씀
// 지름길은 실제로 이기기 전까지는 진행으로 치지 않음 (리뷰 16: 지고 쫓겨나도 반대쪽 관문이 잠기던 문제)
export function nextGateStep(run, id) {
  const g = GATES[id];
  const done = gateState(run, id);
  if (done === 0 && g.skipKnown && (run.knownGates ?? []).includes(id)) return g.skipKnown;
  return done;
}
export function gateDone(run, id) {
  return (run.gatesDone ?? []).includes(id);
}

// 이 장소에서 지금 할 수 있는 관문들 [{ id, gate, step, open, why }]
export function gatesAt(run, placeId = run.place) {
  const out = [];
  for (const [id, g] of Object.entries(GATES)) {
    if (g.place !== placeId) continue;
    out.push({ id, gate: g, step: gateState(run, id), ...gateOpen(run, id) });
  }
  return out;
}

export function gateOpen(run, id) {
  const g = GATES[id];
  if (gateDone(run, id)) return { open: false, why: '이미 넘었다', done: true };
  if (gateState(run, id) >= g.steps.length) return { open: false, why: '이미 넘었다', done: true };
  // 창(window)은 첫 칸에 들어갈 때만, 그 뒤로는 until 까지 (비무대회 결승 25일 무렵)
  if (g.window && gateState(run, id) === 0 && (run.day < g.window[0] || run.day > g.window[1])) {
    return { open: false, why: run.day < g.window[0] ? `${g.window[0]}일에 열린다` : '이번 생에는 이미 끝났다' };
  }
  if (g.until && run.day > g.until) return { open: false, why: '이번 생에는 이미 끝났다' };
  if (g.from && run.day < g.from) return { open: false, why: `${g.from}일부터` };
  if (g.need === 'notHostile') {
    if (run.faction === 'unorthodox' || run.faction === 'demonic') return { open: false, why: '적대 — 맹 사람들이 상대해 주지 않는다' };
  } else if (g.need && run.faction !== g.need) return { open: false, why: `${FACTION_NAMES[g.need]} 편만` };
  if (g.oath && run.faction && run.faction !== g.oath) return { open: false, why: `이미 ${FACTION_NAMES[run.faction]}에 맹세했다` };
  if (g.rival && gateState(run, g.rival) > 0 && !gateDone(run, g.rival)) return { open: false, why: `${GATES[g.rival].name} 쪽에 이미 끼었다` };
  return { open: true, why: '' };
}

// 관문의 다음 칸 시작: 전투면 battle, 이야기면 event. 날이 1일 감
export function startGate(run, id) {
  if (run.mode !== 'world' || run.phase !== 'place' || !gateOpen(run, id).open) return false;
  const g = GATES[id];
  run.gateProgress ??= {};
  const i = nextGateStep(run, id); // 회귀 지식: 지난 생에 넘어 본 관문은 지름길
  const step = g.steps[i];
  if (!step) return false;
  run.day += GATE_STEP_DAYS;
  if (step.event) {
    run.seenEvents.push(step.event);
    run.event = { id: step.event, result: null, gate: id, gateStep: i };
    run.phase = 'event';
    return true;
  }
  const pool = step.pool ?? [step.enemy];
  const enemyId = pool[Math.floor(run.rng() * pool.length)];
  const tier = ENEMIES[enemyId].tier;
  run.lastEnemy = enemyId;
  run.encounter = { enemyId, tier, scale: gateScale(run.day, tier), gate: id, gateStep: i };
  run.phase = 'battle';
  return true;
}

// 관문 적 세기: 날짜로 (두목은 그대로)
export function gateScale(day, tier) {
  if (tier === 'boss') return { hp: 1, strength: 0 };
  const zone = day <= 33 ? 0 : day <= 66 ? 1 : 2;
  return scaleForRow(Math.min(12, Math.floor((((day - 1) % 33) / 33) * 13)), tier, zone);
}

// 관문 한 칸을 넘음 (run.js finishBattle·leaveEvent 가 부름). 결과 문장들
export function advanceGate(run, id, step = null) {
  const g = GATES[id];
  run.gateProgress ??= {};
  const i = Math.max(run.gateProgress[id] ?? 0, Number.isInteger(step) ? step : run.gateProgress[id] ?? 0) + 1;
  run.gateProgress[id] = i;
  const notes = [];
  const ms = g.milestones?.[i];
  if (ms) {
    for (const p of ms.opens ?? []) if (!run.gates.includes(p)) run.gates.push(p);
    notes.push(ms.text);
  }
  if (i >= g.steps.length) {
    (run.gatesDone ??= []).push(id);
    for (const p of [...(g.opens ?? []), ...(g.opensFn?.(run) ?? [])]) if (!run.gates.includes(p)) run.gates.push(p);
    if (g.invite) (run.invites ??= []).push(g.invite);
    if (g.oath && !run.faction) {
      run.faction = g.oath;
      if (OATH_GOLD[g.oath]) run.gold += OATH_GOLD[g.oath];
      notes.push(`${FACTION_NAMES[g.oath]}에 맹세했다`);
    }
    notes.push(`${g.name}을 넘었다`);
    run.gateJustDone = id; // 화면이 done 대사(script.js gateLines(id, meta, run, 'done'))를 보여 주고 비움
  }
  (run.gateNotes ??= []).push(...notes);
  return notes;
}

// 관문에서 짐: 쫓겨남 (죽지 않음)
export function expelFromGate(run) {
  run.hp = Math.max(1, Math.round(run.maxHp * EXPEL.hpRatio));
  run.fatigue = EXPEL.fatigue;
  run.day += EXPEL.days;
  (run.gateNotes ??= []).push('쫓겨났다 — 몸을 추스르는 데 사흘이 걸렸다');
  run.encounter = null;
  toMap(run);
}

// ── 배우기 ─────────────────────────
// 이 장소에서 고른 계열이 배울 수 있는 류파
export function teachableSchools(run, placeId = run.place) {
  if (!placeTeaches(run, placeId)) return [];
  return (TEACH[placeId] ?? []).filter((sch) => Object.values(CARDS).some((c) => c.school === sch && c.cls === run.cls));
}
// 배울 수 있는 곳인가: 총단은 안쪽(서열전 뒤), 산채는 가입한 뒤, 화산·지부는 그 문이 열린 뒤
function placeTeaches(run, placeId) {
  if (placeId === 'cult') return gateDone(run, 'cultTrial');
  if (placeId === 'bandit') return gateDone(run, 'banditJoin');
  if (placeId === 'shaolin') return gateDone(run, 'shaolinPath');
  if (placeId === 'alliance') return run.faction === 'orthodox' || (run.gates ?? []).includes('alliance') && run.faction !== 'unorthodox' && run.faction !== 'demonic';
  return true;
}

export function learnDays(run) {
  return statPerks(run.stats).learnDays;
}
export function entryFee(run, school) {
  return (run.learned ?? []).includes(school) ? 0 : ENTRY_FEE;
}

// 배울 무공 후보: 그 류파의 같은 계열 무공 (맹세한 편의 류파면 희귀까지), 처음 그 세력에서 배우면 입문 무공(그 세력 기본)도 섞임
export function learnPool(run, school) {
  const fac = schoolFaction(school);
  // 희귀는 맹세한 편의 류파이거나, 그곳 시험을 넘었을 때 (두 단계 풀)
  const rare = run.faction === fac || placeTestDone(run, run.place);
  const rarities = rare ? ['common', 'uncommon', 'rare'] : ['common', 'uncommon'];
  const ids = rarities.flatMap((r) => cardsByRarity(r)).filter((id) => CARDS[id].school === school && CARDS[id].cls === run.cls);
  const firstOfFaction = fac !== 'orthodox' && !(run.learned ?? []).some((s) => schoolFaction(s) === fac);
  const basics = firstOfFaction ? cardsByRarity('common').filter((id) => CARDS[id].faction === fac && CARDS[id].cls === run.cls && !CARDS[id].school) : [];
  return [...ids, ...basics];
}

// 배우기 시작: 날을 쓰고 후보를 보여 줌 (phase 'learn')
export function startLearn(run, school) {
  if (run.mode !== 'world' || run.phase !== 'place' || !teachableSchools(run).includes(school)) return false;
  const fee = entryFee(run, school);
  if (run.gold < fee) return false;
  const pool = learnPool(run, school);
  if (!pool.length) return false;
  run.gold -= fee;
  run.day += learnDays(run);
  if (!(run.learned ??= []).includes(school)) run.learned.push(school);
  const n = statPerks(run.stats).learnChoices;
  const picked = [];
  for (let k = 0; k < 40 && picked.length < n && picked.length < pool.length; k++) {
    const id = pool[Math.floor(run.rng() * pool.length)];
    if (!picked.includes(id)) picked.push(id);
  }
  run.learn = { school, cards: picked, fee };
  run.phase = 'learn';
  return true;
}

export function chooseLearn(run, index) {
  if (run.phase !== 'learn') return false;
  if (index !== null && index !== undefined) {
    const id = run.learn.cards[index];
    if (!id) return false;
    addCard(run, id);
  }
  run.learn = null;
  toMap(run);
  return true;
}

export function gateEventOk(id) {
  return Object.hasOwn(EVENTS, id);
}
export function placeName(id) {
  return PLACES[id]?.name ?? id;
}
