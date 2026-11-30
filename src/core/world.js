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
    bg: 'forest', name: '녹림 산채', short: '산채', lean: null, x: 50, y: 38, gate: '녹림 산채 토벌·가입 (다음 단계에 열림)',
  },
  huashan: {
    bg: 'forest', name: '화산', short: '화산', lean: 'orthodox', x: 64, y: 22, gate: '녹림 산채를 토벌하면 길이 열린다',
  },
  cult: {
    bg: 'altar', name: '마교 총단', short: '총단', lean: 'demonic', x: 10, y: 30, gate: '30일부터 혈공 장로의 시험 (다음 단계에 열림)',
  },
  alliance: {
    bg: 'hall', name: '무림맹 지부', short: '맹 지부', lean: 'orthodox', x: 76, y: 52, gate: '비무대회 입상 또는 정파 맹세',
  },
  northPass: {
    bg: 'gate', name: '북쪽 관문', short: '관문', lean: 'orthodox', x: 86, y: 18, gate: '61일 뒤, 정파 편의 전선',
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
  ['heukdo', 'cult', 5, 'high'],
  ['alliance', 'northPass', 3, 'high'],
  ['huashan', 'northPass', 3, 'high'],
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
  if (p.gate && !(run.gates ?? []).includes(placeId)) return { ok: false, why: p.gate };
  if (p.window && (arriveDay < p.window[0] || arriveDay > p.window[1])) {
    return { ok: false, why: `${p.window[0]}~${p.window[1]}일에만 들를 수 있다` };
  }
  return { ok: true, why: '' };
}

// 막(幕): 1막 1~41일 · 2막 42~71일 · 3막 72~100일 — 구역 이름·배경·화면이 쓰는 run.zone 도 이것으로
export function actOf(day) {
  return day <= 41 ? 0 : day <= 71 ? 1 : 2;
}
