// 15단계 중원 지도: 장소와 길 (docs/DESIGN-14.md 「중원 지도」, 1차 9곳)
// 손으로 그린 고정 그래프 — 「어디에 무엇이 있는지 안다」는 회귀 지식이 뜻을 가지게.
// 장소 이름은 무협 일반 문파·지명, 인물·사건은 이 게임의 것.
// 수치(날·위험·등급)는 처음 값이며 밸런스에서 조정.

// facilities: rest(쉬기) train(수련) shop(객잔·시전) talk(대화만)
// train: [{ id, name, main, sub, grade }] — stats.js 의 GRADE_*
// restCost: 쉬기 은자 (0 이면 노숙처럼 싸게)
// lean: 세력 성향 (16단계 배우기·맹세)
// x, y: 지도 화면 위치 (0~100)
// gate: 열리는 조건 설명 (16단계 관문 — 15단계에서는 잠김)
export const PLACES = {
  inn: {
    bg: 'inn', name: '운봉 여인숙', short: '여인숙', lean: null, x: 18, y: 70,
    desc: '회귀한 아침에 눈을 뜨는 산자락 여인숙. 뒤뜰에 낡은 목인장이 서 있다.',
    facilities: ['rest', 'train'], restCost: 2,
    train: [
      { id: 'woodman', name: '목인장 치기', main: 'body', sub: 'power', grade: 'low' },
      { id: 'zazen', name: '뒷산 좌선', main: 'qi', sub: 'insight', grade: 'low' },
    ],
  },
  city: {
    bg: 'arena', name: '성도', short: '성도', lean: 'orthodox', x: 40, y: 58,
    desc: '사람과 소문이 모이는 큰 고을. 비무대에서는 젊은 무인들이 날마다 겨룬다.',
    facilities: ['rest', 'train', 'shop'], restCost: 5,
    train: [{ id: 'arena', name: '비무대 연습', main: 'agility', sub: 'power', grade: 'mid' }],
  },
  heukdo: {
    bg: 'alley', name: '흑도 거리', short: '흑도', lean: 'unorthodox', x: 30, y: 82,
    desc: '도박장과 뒷골목. 주먹으로 시비를 가리는 곳이라 몸 쓰는 법은 빨리 는다.',
    facilities: ['rest', 'train', 'shop'], restCost: 5,
    train: [{ id: 'brawl', name: '뒷골목 주먹다짐', main: 'power', sub: 'body', grade: 'mid' }],
  },
  village: {
    bg: 'inn', name: '청운 마을', short: '청운', lean: null, x: 58, y: 74,
    desc: '청운객잔이 있는 작은 마을. 백 일째 밤, 모든 것이 이곳에서 일어난다.',
    facilities: ['talk'], window: [10, 22],
  },
  bandit: {
    bg: 'forest', name: '녹림 산채', short: '산채', lean: null, x: 50, y: 38,
    desc: '산적 칠십이채를 거느린 녹림의 본채. 무림맹 토벌대가 산 아래 진을 쳤다.',
    // 가입(사 맹세)한 뒤에만 수련·쉬기·배우기 (needGate)
    facilities: ['train', 'rest'], restCost: 0, needGate: 'banditJoin',
    train: [{ id: 'banditDrill', name: '산채 훈련장', main: 'body', sub: 'power', grade: 'mid' }],
  },
  huashan: {
    bg: 'forest', name: '화산', short: '화산', lean: 'orthodox', x: 64, y: 22,
    desc: '매화 향이 나는 험한 산. 낭떠러지 잔도에서 몸을 다룬다.',
    facilities: ['train', 'rest'], restCost: 5,
    train: [{ id: 'cliffPath', name: '잔도 수련', main: 'agility', sub: 'power', grade: 'high' }],
  },
  cult: {
    bg: 'altar', name: '마교 총단', short: '총단', lean: 'demonic', x: 6, y: 22,
    desc: '서쪽 끝 붉은 바위산. 서열전에서 이긴 자만 안쪽으로 들어간다.',
    // 서열전을 넘은 뒤 안쪽: 비전 수련 (피로 80 이상에서 하면 입마)
    facilities: ['train', 'rest'], restCost: 0, needGate: 'cultTrial',
    train: [{ id: 'bloodPool', name: '혈지 운공', main: 'qi', sub: 'power', grade: 'mid', curseRisk: 80 }], // 18-C: 비전 → 중급 (마교 편은 맹세 뒤 총단에서 길을 나서지 않고 수련해 능력치 합 195 vs 다른 편 140)
  },
  alliance: {
    bg: 'hall', name: '무림맹 지부', short: '맹 지부', lean: 'orthodox', x: 76, y: 52,
    desc: '무림맹의 동쪽 지부. 토벌대와 순찰대가 드나든다.',
    facilities: ['train', 'rest', 'shop'], restCost: 5,
    train: [{ id: 'meditation', name: '정좌 운기', main: 'qi', sub: 'insight', grade: 'mid' }],
  },
  northPass: {
    bg: 'gate', name: '북쪽 관문', short: '관문', lean: 'orthodox', x: 88, y: 16,
    desc: '정파와 마교가 맞선 전선. 불탄 성벽 위로 혈영대의 깃발이 보인다.',
    facilities: [],
  },
  // ── 17단계: 넓힌 곳 ─────────────────
  wineshop: {
    bg: 'inn', name: '산길 주막', short: '주막', lean: null, x: 6, y: 60,
    desc: '산길 어귀의 허름한 주막. 떠돌이 낭인들이 술값 대신 칼을 겨룬다.',
    facilities: ['rest'], restCost: 3,
  },
  westStation: {
    bg: 'gate', name: '서쪽 역참', short: '역참', lean: null, x: 12, y: 42,
    desc: '버려진 역참. 서쪽 붉은 바위산으로 가는 마지막 쉼터다.',
    facilities: [],
  },
  shaolin: {
    bg: 'hall', name: '숭산 소림', short: '소림', lean: 'orthodox', x: 26, y: 30,
    desc: '천 년 고찰. 산문을 지키는 파계승을 넘어야 문 안에 든다.',
    facilities: ['train', 'rest'], restCost: 0, needGate: 'shaolinPath',
    train: [{ id: 'arhat', name: '나한 수련', main: 'body', sub: 'qi', grade: 'high' }],
  },
  wudang: {
    bg: 'forest', name: '무당산', short: '무당', lean: 'orthodox', x: 42, y: 14,
    desc: '구름 위의 도관. 느린 검이 빠른 검을 이기는 이치를 가르친다.',
    facilities: ['train', 'rest'], restCost: 5,
    train: [{ id: 'taiji', name: '태극 운기', main: 'qi', sub: 'agility', grade: 'high' }],
  },
  namgungHouse: {
    bg: 'hall', name: '남궁세가', short: '남궁', lean: 'orthodox', x: 62, y: 60,
    desc: '검으로 이름난 세가. 초청장 없이는 대문이 열리지 않는다.',
    facilities: ['train', 'rest'], restCost: 8,
    train: [{ id: 'emperorSword', name: '제왕검 대련', main: 'power', sub: 'insight', grade: 'high' }],
  },
  beggars: {
    bg: 'alley', name: '개방 분타', short: '개방', lean: 'orthodox', x: 48, y: 68,
    desc: '성도 뒷골목의 거지 소굴. 소문이 가장 먼저 닿는 곳.',
    facilities: ['train', 'rest'], restCost: 0,
    train: [{ id: 'beggarStaff', name: '타구봉 맞기', main: 'qi', sub: 'body', grade: 'mid' }],
  },
  haomunInn: {
    bg: 'alley', name: '하오문 객잔', short: '하오문', lean: 'unorthodox', x: 40, y: 94,
    desc: '정보를 사고파는 뒷골목 객잔. 흑도 맹주의 눈도장이 있어야 문을 연다.',
    facilities: ['rest', 'train', 'shop', 'rumor'], restCost: 5, // rumor: 하오문 소문 (18-A regress.js)
    train: [{ id: 'rooftop', name: '지붕 타기', main: 'agility', sub: 'insight', grade: 'mid' }],
  },
  snakePass: {
    bg: 'forest', name: '독사방 길목', short: '독사방', lean: 'unorthodox', x: 72, y: 88,
    desc: '독사방이 막아선 남쪽 길목. 넘으면 사천의 독문들이 기다린다.',
    facilities: [],
  },
  tang: {
    bg: 'hall', name: '사천당가', short: '당가', lean: 'orthodox', x: 88, y: 72,
    desc: '암기와 독의 세가. 손끝 하나 허투루 쓰지 않는다.',
    facilities: ['train', 'rest'], restCost: 6,
    train: [{ id: 'hiddenWeapon', name: '암기 던지기', main: 'agility', sub: 'insight', grade: 'high' }],
  },
  valley: {
    bg: 'forest', name: '독곡', short: '독곡', lean: 'unorthodox', x: 60, y: 94,
    desc: '독안개가 고인 골짜기. 독에 절인 손으로 철사장을 익힌다.',
    facilities: ['train', 'rest'], restCost: 0,
    train: [{ id: 'poisonHand', name: '독수 단련', main: 'body', sub: 'power', grade: 'high' }],
  },
  diancang: {
    bg: 'forest', name: '점창', short: '점창', lean: 'orthodox', x: 94, y: 92,
    desc: '먼 남쪽의 검문. 바람보다 빠른 검을 쫓는다.',
    facilities: ['train', 'rest'], restCost: 5,
    train: [{ id: 'windSword', name: '쾌검 수련', main: 'agility', sub: 'power', grade: 'secret' }],
  },
};
export const PLACE_IDS = Object.keys(PLACES);
export const START_PLACE = 'inn';
export const NIGHT_PLACE = 'village'; // 100일째 밤은 어디에 있든 이곳

// 길: [가, 나, 날, 위험] — 위험 low/mid/high (travel.js ROAD_EVENT)
export const ROADS = [
  ['inn', 'city', 2, 'low'],
  ['inn', 'heukdo', 2, 'low'],
  ['city', 'heukdo', 1, 'low'],
  ['city', 'village', 2, 'low'],
  ['city', 'bandit', 2, 'high'],
  ['heukdo', 'bandit', 2, 'high'],
  ['bandit', 'huashan', 3, 'mid'],
  ['city', 'alliance', 3, 'mid'],
  ['alliance', 'northPass', 3, 'high'],
  ['huashan', 'northPass', 3, 'high'],
  // 17단계
  ['inn', 'wineshop', 1, 'low'],
  ['wineshop', 'westStation', 2, 'mid'],
  ['heukdo', 'westStation', 3, 'high'],
  ['westStation', 'cult', 2, 'high'],
  ['wineshop', 'shaolin', 2, 'mid'],
  ['shaolin', 'bandit', 3, 'mid'],
  ['bandit', 'wudang', 3, 'mid'],
  ['wudang', 'huashan', 2, 'mid'],
  ['city', 'beggars', 1, 'low'],
  ['beggars', 'village', 1, 'low'],
  ['city', 'namgungHouse', 2, 'mid'],
  ['namgungHouse', 'alliance', 2, 'mid'],
  ['heukdo', 'haomunInn', 1, 'low'],
  ['village', 'snakePass', 2, 'high'],
  ['snakePass', 'tang', 3, 'high'],
  ['snakePass', 'valley', 2, 'high'],
  ['tang', 'diancang', 3, 'high'],
  ['heukdo', 'snakePass', 3, 'high'], // 리뷰 17: 독사방이 청운 마을(10~22일)만 거쳐 닿아 갇히던 것 (DESIGN-14 흑도–독사방)
  ['namgungHouse', 'diancang', 4, 'high'], // 리뷰 17: 초청장으로 점창에 갈 길 (DESIGN-14 남궁–점창)
  ['tang', 'alliance', 3, 'mid'],
];

export function roadBetween(a, b) {
  const r = ROADS.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
  return r ? { from: a, to: b, days: r[2], risk: r[3] } : null;
}

export function neighbors(placeId) {
  return ROADS.filter(([a, b]) => a === placeId || b === placeId).map(([a, b]) => (a === placeId ? b : a));
}

// 이 장소에 지금 들어갈 수 있는가 { ok, why }
// arriveDay: 길을 떠나면 닿는 날 (창은 도착일로 판정 — 리뷰 15)
export function placeOpen(run, placeId, arriveDay = run.day) {
  const p = PLACES[placeId];
  if (!p) return { ok: false, why: '알 수 없는 곳' };
  const rule = PLACE_RULES[placeId]?.(run, arriveDay);
  if (rule) return { ok: false, why: rule };
  if (p.window && (arriveDay < p.window[0] || arriveDay > p.window[1])) {
    return { ok: false, why: `${p.window[0]}~${p.window[1]}일에만 들를 수 있다` };
  }
  return { ok: true, why: '' };
}

// 관문이 여는 장소 (16단계) — 막혀 있으면 까닭, 열려 있으면 null
const opened = (run, id) => (run.gates ?? []).includes(id);
export const PLACE_RULES = {
  bandit: (run, day) => (day < 15 ? '15일부터 토벌대가 산채를 친다' : null),
  huashan: (run) => (opened(run, 'huashan') ? null : '녹림 산채를 토벌하면 길이 열린다'),
  cult: (run, day) => (run.faction && run.faction !== 'demonic' ? `적대 — 이미 ${FACTION_KO[run.faction]}에 맹세했다`
    : day < 30 ? '30일부터 혈공 장로의 시험' : null),
  alliance: (run, day) => (run.faction === 'demonic' ? '적대 — 마교에 맹세했다'
    : run.faction === 'unorthodox' ? (day < 61 ? '적대 — 61일 뒤 습격에 섞여서만' : null)
      : opened(run, 'alliance') ? null : '비무대회 입상 또는 녹림 토벌'),
  northPass: (run, day) => (run.faction !== 'orthodox' ? '정파 편의 전선' : day < 61 ? '61일 뒤 전선이 열린다' : null),
  // 17단계
  wudang: (run) => (opened(run, 'wudang') ? null : '녹림 산채를 토벌하면 길이 열린다'),
  namgungHouse: (run) => ((run.invites ?? []).includes('namgung') ? null : '비무대회 우승자의 초청장이 있어야'),
  haomunInn: (run) => ((run.gatesDone ?? []).includes('gangBoss') ? null : '흑도 맹주의 눈도장이 있어야'),
  tang: (run) => (opened(run, 'tang') ? null : '독사방 길목을 넘어야'),
  valley: (run) => (opened(run, 'valley') ? null : '독사방 길목을 넘어야'),
  diancang: (run, day) => (day < 61 ? '61일 뒤 남쪽 길이 열린다'
    : opened(run, 'tang') || (run.invites ?? []).includes('namgung') ? null : '남궁 또는 당가의 소개가 있어야'),
};
const FACTION_KO = { orthodox: '정파', unorthodox: '사파', demonic: '마교' };

// 막(幕): 1막 1~41일 · 2막 42~71일 · 3막 72~100일 — 구역 이름·배경·화면이 쓰는 run.zone 도 이것으로
export function actOf(day) {
  return day <= 41 ? 0 : day <= 71 ? 1 : 2;
}
