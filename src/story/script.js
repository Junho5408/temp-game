// 대사 데이터
// 한 줄: { who: 화자 id, text: 대사 } — who 가 'me' 면 주인공, 'narr' 면 지문(화자 없음)
// thought: true 면 속마음 (괄호로 표시)
// 장면 사이의 전투·연출은 main.js 가 순서대로 이어 붙임
import { josa } from '../core/josa.js';
import { TRUE_CLUES } from '../core/routes.js';
import { finaleAllies } from '../core/bonds.js';

export const SPEAKERS = {
  redCord: { name: '붉은 끈의 여인', art: 'boss-rival', glyph: '華' }, // 12단계: 아직 이름을 모르는 연화 (붉은 머리끈)
  crane: { glyph: '鶴', name: '흰 학의 귀빈' }, // 11단계 날짜 사건. 정체(백리현)는 진엔딩 전까지 숨김 — 그림 없음
  me: { name: '나', art: 'orthodox-sword' },
  narr: { name: '' },
  boki: { name: '복이', art: 'npc-boki', glyph: '福' },
  juno: { name: '주노', art: 'npc-juno' },
  thug: { name: '왕삼', art: 'npc-drunk-thug' },
  assassin: { name: '혈영대원', art: 'foe-demonic-assassin' },
  gwimyeon: { name: '귀면', art: 'boss-gwimyeon' },
  sooha: { name: '흰 옷의 사내', art: 'npc-sooha' }, // 진소하 (아직 이름 모름)
  clerk: { name: '맹 서기', art: 'npc-clerk', glyph: '盟' },
  oneEye: { name: '독안귀', art: 'elite-one-eye' },
  masked: { name: '무명', art: 'elite-masked' },
  spy: { name: '연무혁', art: 'boss-spy' },
  soohaNamed: { name: '진소하', art: 'npc-sooha' },
  twinBlade: { name: '쌍도귀', art: 'elite-twin-blade' },
  poisonKing: { name: '당철', art: 'elite-poison-king' },
  nokrimKing: { name: '곽패', art: 'boss-nokrim' },
  bloodWolf: { name: '혈랑', art: 'elite-blood-wolf' },
  heavenDemon: { name: '천마검귀', art: 'elite-heaven-demon' },
  bloodElder: { name: '위극', art: 'boss-blood-elder' },
  officer: { name: '토벌대장', art: 'npc-officer', glyph: '令' },
  gangLord: { name: '조광', art: 'boss-gang', glyph: '黑' },
  allianceElder: { name: '우문혁', art: 'boss-elder', glyph: '盟' },
  innkeeper: { name: '객잔 주인', art: 'npc-innkeeper', glyph: '店' },
  axeLord: { name: '마삼', art: 'elite-axe-lord' },
  patrolCaptain: { name: '한소', art: 'elite-patrol-captain' },
  gangBro: { name: '흑도 졸개', art: 'npc-gangbro', glyph: '卒' },
  rival: { name: '연화', art: 'boss-rival', glyph: '華' },
  baekri: { name: '백리현', art: 'boss-baekri', glyph: '鶴' },
  cultElder: { name: '혈공 장로', art: 'npc-cult-elder', glyph: '魔' },
  cultHerald: { name: '마교 집사', art: 'npc-cult-herald', glyph: '令' },
  // ── 17단계 새 화자 (관문·문파 시험의 문지기) — 그림은 적 그림을 그대로 씀 (초안 GATE_SPEAKERS) ──
  fallenMonk: { name: '혜광', art: 'foe-orthodox-fist', glyph: '僧' },
  snakeWoman: { name: '여독사', art: 'foe-unorthodox-assassin', glyph: '蛇' },
  hwasanElder: { name: '매향', art: 'foe-orthodox-sword', glyph: '梅' },
  ironInstructor: { name: '석무', art: 'elite-iron-instructor', glyph: '卦' },
  wudangElder: { name: '현진', art: 'foe-orthodox-sword', glyph: '太' },
  namgungHeir: { name: '남궁호', art: 'foe-orthodox-sword', glyph: '帝' },
  beggarElder: { name: '취개', art: 'npc-drunk-thug', glyph: '丐' },
  // ── 18-A 숨은 스승 (그림 없음, 한자 인장) — 당철은 poisonKing 그대로 ──
  masterMonk: { name: '혜광', glyph: '僧' },
  masterRonin: { name: '떠돌이 낭인', glyph: '浪' },
  masterBeggar: { name: '거지 노인', glyph: '丐' },
  haomunBoss: { name: '쥐꼬리', art: 'foe-unorthodox-assassin', glyph: '鼠' },
  tangHeir: { name: '당소', art: 'foe-orthodox-assassin', glyph: '唐' },
  diancangSword: { name: '사마령', art: 'foe-unorthodox-sword', glyph: '風' },
  ronin: { name: '마철', art: 'foe-unorthodox-sword', glyph: '浪' },
};
// 17단계 새 화자 id (테스트·도구용)
export const GATE_SPEAKER_IDS = ['fallenMonk', 'snakeWoman', 'hwasanElder', 'ironInstructor', 'wudangElder', 'namgungHeir', 'beggarElder', 'haomunBoss', 'tangHeir', 'diancangSword', 'ronin'];

// ── 프롤로그 ─────────────────────────
export const PROLOGUE_INTRO = [
  { who: 'narr', text: '비가 사흘째 그치지 않던 밤.\n산길 끝, 청운객잔에만 불이 켜져 있었다.' },
  { who: 'boki', text: '손님! 국수 한 그릇 더 하실래요? 오늘 같은 날엔 뜨끈한 게 최고죠!' },
  { who: 'me', text: '…됐다.' },
  { who: 'boki', text: '에이, 무사님들은 다 그렇게 말씀하시더라. 근데 그 흰 옷, 비 맞으면 얼룩 안 져요?' },
  { who: 'me', text: '(말이 많은 점소이군.)', thought: true },
  { who: 'juno', text: '(딸꾹) 젊은이… 흰 옷은 비 오는 날 입는 게 아니야. 눈에 띄거든.' },
  { who: 'me', text: '(무슨 소리야, 저 노인네.)', thought: true },
  { who: 'juno', text: '말 나온 김에 한 잔 받게. 오래 묵힌 술이야. 이런 밤엔 약이 되지.' },
  { who: 'me', text: '…안 마신다.' },
  { who: 'juno', text: '노인이 따른 잔을 물리면 재수가 없다네. 딱 한 잔만. (딸꾹)' },
  { who: 'narr', text: '마지못해 받아 넘긴 술은 쓰고, 이상하리만치 뜨거웠다.' },
  { who: 'thug', text: '어이, 거기 흰둥이! 내 술상에 물 튀었잖아! 이거 어쩔 거야?' },
  { who: 'me', text: '…튄 적 없다.' },
  { who: 'thug', text: '튀었다면 튄 거야! 주먹 맛 좀 볼래?' },
];

// 튜토리얼 전투 1 도움말 (전투 진행에 맞춰 차례로)
export const TUTORIAL_1_HINTS = {
  start: '아래 카드를 눌러 초식을 펼치시오.\n카드 왼쪽 위 숫자는 필요한 내공. 내공은 매 턴 3씩 차오른다.',
  afterPlay: '상대 머리 위 말풍선이 상대의 다음 행동이다. 카드 아래 숫자는 명중률 — 칼은 빗나가기도 한다.\n공격이 오는 턴에는 "견제"로 기혈을 흐트러뜨리면 덜 아프다.',
  noEnergy: '내공을 다 썼으면 "턴 종료". 이 세계에 방어는 없다.\n대신 "경신법"으로 경공을 쌓으면 적의 칼을 피할 수 있다.',
};

export const PROLOGUE_AFTER_THUG = [
  { who: 'thug', text: '크윽… 이, 이거 생각보다 맵네…' },
  { who: 'boki', text: '와아! 손님 대단하세요! 왕삼 형님 저렇게 뻗는 거 처음 봐요!' },
  { who: 'me', text: '…국수가 식었군.' },
  { who: 'narr', text: '쾅―!\n객잔 문이 부서지며 비바람과 함께 검은 그림자들이 들이닥쳤다.' },
  { who: 'assassin', text: '흰 옷에 검을 찬 놈이다! 놓치지 마라!' },
  { who: 'me', text: '…나?' },
  { who: 'boki', text: '으아아! 귀, 귀신이다! 가면 쓴 귀신!' },
  { who: 'juno', text: '…쯧. 그러게 내가 뭐랬나.' },
];

export const TUTORIAL_2_HINTS = {
  start: '적이 "기세(勢)"를 끌어올리면 그만큼 공격이 강해진다.\n기를 모으는 턴은 숨 돌릴 틈 — 그때 몰아쳐라.',
  afterPlay: '"흐트러짐(亂)"에 걸린 상대는 피해가 줄고, "내상(傷)"에 걸린 상대는 더 아프게 맞는다.\n붉게 빛나는 "필살" 예고는, 그 턴에 충분히 때리면 끊을(파기) 수 있다.',
};

export const PROLOGUE_DEATH = [
  { who: 'assassin', text: '크헉… 이놈, 생각보다…' },
  { who: 'narr', text: '그 순간, 등 뒤에서 차가운 것이 가슴을 꿰뚫었다.' },
  { who: 'gwimyeon', text: '…시간 끌지 마라. 밀서부터 찾아.' },
  { who: 'me', text: '(밀…서…? 무슨…)', thought: true },
  { who: 'narr', text: '쓰러지는 눈에 비친 것은, 뒷문으로 빠져나가는 사내.\n나와 똑같은 흰 옷에, 똑같이 검을 찬.' },
  { who: 'assassin', text: '대주님, 이놈 품에 아무것도 없습니다!' },
  { who: 'gwimyeon', text: '…가짜인가. 쫓아라!' },
  { who: 'me', text: '…나는… 그냥 국수를 먹고 있었을 뿐인데…' },
  { who: 'narr', text: '억울하다.\n억울해서, 이대로는 눈을 감을 수가 없다―' },
  { who: 'narr', text: '혀끝에 남은 쓴 술맛만이, 꺼져 가는 숨을 붙들고 있었다.' },
];

// ── 회귀 직후 (회차 · 직전 죽음 · 알아낸 단서에 따라) ─────────────────────────
// meta.lastDeath: 직전 생에서 나를 죽인 적 id, meta.lastEnd: 직전 생이 끝난 방식 (death·abandon·normal·true)
// 다른 길에서 다시 만나는 같은 인물(…D, nokrimRival)은 본래 id 의 대사를 씀
// 다른 길의 같은 인물은 그 길에서 본 장면으로 따로 (설정 감수 S-LR-03)
const DEATH_ALIAS = {};
const WAKE_AFTER_DEATH = {
  gwimyeon: [
    { who: 'me', text: '…그날 밤. 또 그 칼이었다.' },
    { who: 'me', text: '(앞에서 오라고 해 놓고, 한 발 늦은 건 나였다.)', thought: true },
  ],
  spy: [
    { who: 'me', text: '부채 끝이 목을 스치던 감각이 아직 남아 있다.' },
    { who: 'me', text: '(연무혁. 웃는 얼굴로 사람을 베는 놈이다.)', thought: true },
  ],
  masked: [
    { who: 'me', text: '귀면 가면… 하필 그 가면 앞에서 무릎을 꿇었다.' },
    { who: 'me', text: '(가면만 보면 몸이 굳는다. 그날 밤이 떠올라서다.)', thought: true },
  ],
  oneEye: [
    { who: 'me', text: '목덜미가 시리다. 외눈의 비도가 들어온 자리다.' },
    { who: 'me', text: '(그림자에 숨을 때가 위험하다. 다음엔 그 틈에 몰아친다.)', thought: true },
  ],
  nokrimKing: [
    { who: 'me', text: '산채 꼭대기의 도끼. 거기까지 가는 길부터 지옥이었다.' },
    { who: 'me', text: '(길목마다 함정이었다. 우리가 올 길을 미리 안 것처럼.)', thought: true },
  ],
  twinBlade: [
    { who: 'me', text: '칼 두 자루. 하나를 막으면 하나가 들어왔다.' },
    { who: 'me', text: '(쌍도귀가 살기를 끌어올릴 때, 그때가 끝이었다.)', thought: true },
  ],
  poisonKing: [
    { who: 'me', text: '…아직도 숨이 비릿하다.' },
    { who: 'me', text: '(당철의 독. 다음엔 해독산부터 챙긴다.)', thought: true },
  ],
  bloodElder: [
    { who: 'me', text: '불타는 관문. 핏빛 노인의 웃음소리가 귓가에 남았다.' },
    { who: 'me', text: '(관문이 너무 쉽게 열렸다. 그게 자꾸 걸린다.)', thought: true },
  ],
  bloodWolf: [
    { who: 'me', text: '혈랑의 이빨. "흰 옷이 둘일 필요는 없다"고 했지.' },
    { who: 'me', text: '(놈들은 처음부터 흰 옷을 찾고 있었다. 내가 아니라.)', thought: true },
  ],
  heavenDemon: [
    { who: 'me', text: '천마검귀. 피 맛이 싱겁다더니.' },
    { who: 'me', text: '(싱거운 피라… 그 피를 흘린 건 나였다. 분하군.)', thought: true },
  ],
  gangLordD: [
    { who: 'me', text: '강 건너 흑도의 골목. 금니가 웃는 걸 마지막으로 봤다.' },
    { who: 'me', text: '(조광. 어느 편에 서도 만만한 놈이 아니다.)', thought: true },
  ],
  nokrimRival: [
    { who: 'me', text: '녹림 총채주의 도끼. 자리를 넘보다 목이 먼저 날아갈 뻔했다.' },
    { who: 'me', text: '(산군은 산군이다.)', thought: true },
  ],
  bloodWolfD: [
    { who: 'me', text: '혈랑의 이빨. 교주의 명도 듣지 않는 놈이었다.' },
    { who: 'me', text: '(혈영대 안에도 다른 손이 있다.)', thought: true },
  ],
  allianceElderD: [
    { who: 'me', text: '쇠지팡이 끝에서 숨이 멎었다. 맹의 이름으로 벤다던 그 노인.' },
    { who: 'me', text: '(맹의 이름이라… 그 맹이 무슨 짓을 했는지도 모르고.)', thought: true },
  ],
  gangLord: [
    { who: 'me', text: '곰방대 연기와 금니. 도박장 이층에서 끝났다.' },
    { who: 'me', text: '(조광은 웃으면서 친다. 웃음이 멎을 때를 조심하자.)', thought: true },
  ],
  axeLord: [
    { who: 'me', text: '도끼파 두목 마삼. …도끼에 졌다.' },
    { who: 'me', text: '(어디 가서 말도 못 하겠군.)', thought: true },
  ],
  allianceElder: [
    { who: 'me', text: '쇠지팡이 끝에서 숨이 멎었다. 정의는 맹에 있다던 그 노인.' },
    { who: 'me', text: '(그 품에서 반짝이던 것. 다음엔 꼭 확인한다.)', thought: true },
  ],
  rivalProdigy: [
    { who: 'me', text: '붉은 끈의 곡도. 서열 1위 자리는 정말 싸지 않았다.' },
    { who: 'me', text: '(…다음엔 이기고 나서 묻는다.)', thought: true },
  ],
  baekri: [
    { who: 'me', text: '흰 학의 검. 다 와서, 마지막에 또 졌다.' },
    { who: 'me', text: '(백리현. 여기까지 몇 번을 돌아왔다. 한 번 더 간다.)', thought: true },
  ],
};

// 알아낸 단서에 따른 마음가짐 (백일취는 진상 조각으로 세지 않음)
function wakeResolve(clues) {
  if (Object.values(TRUE_CLUES).every((id) => clues.includes(id))) {
    return { who: 'me', text: '흰 학의 전낭, 혈영대를 부른 서찰, 맹의 높은 자리. 조각은 다 모였다. 이번 생에서 끝낸다.' };
  }
  if (clues.filter((id) => id !== 'wine' && !SIDE_CLUES.includes(id)).length >= 3) {
    return { who: 'me', text: '(조각이 하나씩 맞물린다. 그날 밤의 모양이 조금씩 보인다.)', thought: true };
  }
  return { who: 'me', text: '(아직 아는 게 너무 적다. 이번엔 하나라도 더 건져 온다.)', thought: true };
}

export function wakeLines(runNumber, meta = {}) {
  const clues = meta.clues ?? [];
  const lastDeath = meta.lastDeath ?? null;
  const header = { who: 'narr', text: `― 百日前 · ${runNumber}번째 아침 ―` };
  if (runNumber === 1) {
    return [
      { who: 'narr', text: '― 百日前 ―' },
      { who: 'me', text: '…햇빛?' },
      { who: 'me', text: '(가슴을 만져 본다. 구멍이 없다. 피도 없다.)', thought: true },
      { who: 'narr', text: '낯익은 여인숙 천장. 벽에 걸린 달력은 그날 밤으로부터 꼭 백 일 전을 가리키고 있었다.' },
      { who: 'me', text: '꿈이었나…? 아니. 그 칼의 차가움은 진짜였다.' },
      { who: 'me', text: '(…입 안이 쓰다. 그 밤의 한 잔이 아직 혀끝에 남아 있다.)', thought: true },
      { who: 'me', text: '흰 옷의 사내, 밀서, 귀면 가면… 그리고 나는 엉뚱하게 죽었다.' },
      { who: 'me', text: '…좋다. 백 일이다. 이번엔 그냥 당하지 않는다.' },
    ];
  }
  // 진엔딩 뒤 다시 시작한 생 (이야기는 끝났지만 판은 계속된다)
  if (meta.lastEnd === 'true') {
    return [
      header,
      { who: 'me', text: '…백 일 전? 분명 끊겼을 텐데.' },
      { who: 'me', text: '(그 노인네, 한 잔 더 따른 게 틀림없다.)', thought: true },
      { who: 'me', text: '…좋다. 국수 한 그릇 더 먹는 셈 치지.' },
    ];
  }
  // 일반 엔딩 뒤: 살아남았지만 원한이 풀리지 않아 다시 백 일 전
  if (meta.lastEnd === 'normal') {
    return [
      header,
      { who: 'me', text: '…햇빛. 살았다. 그날 밤을 넘겼으니―' },
      { who: 'narr', text: '낯익은 여인숙 천장. 달력은 다시, 그날 밤으로부터 백 일 전을 가리키고 있었다.' },
      { who: 'me', text: '…아니, 아직이다.' },
      { who: 'me', text: '(귀면은 쓰러졌는데 억울함은 그대로다. 그놈들을 보낸 자가 남아 있으니까.)', thought: true },
      ...(clues.includes('wine') ? [{ who: 'me', text: '(…백일취. 살아남는 것만으론 깨지 않는다.)', thought: true }] : []),
      wakeResolve(clues),
    ];
  }
  if (runNumber === 2) {
    return [
      { who: 'narr', text: '― 百日前 ―' },
      { who: 'me', text: '…또다.' },
      { who: 'me', text: '죽는 감각은 몇 번을 겪어도 익숙해지지 않는군.' },
      { who: 'me', text: '그래도 몸이 기억하는 초식이 있다. 이걸로 다시 간다.' },
    ];
  }
  const pool = [
    ['다시 아침. 이번이 몇 번째더라.', '세다 보면 미쳐 버릴 것 같으니, 세지 말자.'],
    ['국수는… 당분간 먹지 말자.', '…아니, 그건 국수 잘못이 아니지.'],
    ['백 일. 길다면 길고, 짧다면 짧다.', '이번 생은 조금 더 멀리 가 보자.'],
    ['손에 익은 검이 조금 가볍게 느껴진다.', '죽으면서도 배우는 게 있긴 한가 보군.'],
  ];
  const death = WAKE_AFTER_DEATH[DEATH_ALIAS[lastDeath] ?? lastDeath];
  const [a, b] = pool[runNumber % pool.length];
  const lines = [header, ...(death ?? [{ who: 'me', text: a }, { who: 'me', text: b }])];
  const allTrue = Object.values(TRUE_CLUES).every((id) => clues.includes(id));
  if (clues.includes('wine') && !allTrue) {
    lines.push({ who: 'me', text: '(백일취. 원한이 풀리지 않는 한, 이 아침은 몇 번이고 온다.)', thought: true });
  }
  lines.push(wakeResolve(clues));
  return lines;
}

// ── 죽음 ─────────────────────────
export function deathLines(enemyName) {
  return [
    { who: 'me', text: `…${enemyName}에게… 여기서…` },
    { who: 'narr', text: '눈앞이 어두워진다.\n그러나 이번에도, 억울함이 숨을 놓아주지 않았다.' },
  ];
}

// ── 단서 (회귀해도 남음) ─────────────────────────
export const CLUES = {
  // ── 곁 단서 (11단계 날짜 사건): 진엔딩 조건에 들지 않음 ──
  crane: { title: '흰 학의 귀빈', text: '비무대회 귀빈은 흰 학을 수놓은 도포를 입었다. 학 문양을 묻자 손이 잠깐 멈췄다. "맹의 어른들이 두루 쓰는 문양"이라 했다.' },
  tryst: { title: '그믐 밤의 접선', text: '흰 옷의 밀사는 학 인장이 찍힌 밀명을 받았다. "다음다음 그믐 밤 청운객잔에서 맹주의 사람에게 맡은 것을 넘길 것." 그 그믐이 그날 밤이다.' },
  drill: { title: '흰 옷만 보고 벤다', text: '혈영대는 버려진 역참에 가짜 객잔을 짓고 그날 밤을 연습했다. 귀면의 명은 하나, "흰 옷에 검. 얼굴은 볼 것 없다." 손가락 셋을 접으면 대주의 명이다.' },
  advance: { title: '문 잠그는 값의 선금', text: '그날 밤 쉰 날쯤 전, 전장 수레가 청운객잔 주인에게 선금을 실어 왔다. 나머지는 "문을 잠근 뒤". 전표의 보낸 이 이름은 먹으로 지워져 있었다.' },
  craneLeft: { title: '먼저 떠난 흰 학', text: '사파 연합이 무림맹 지부를 치던 날, 흰 학 휘장의 가마가 뒷문으로 먼저 빠져나갔다. 가마 속 목소리는 "뒷일은 우문 장로가 치를 것"이라 했다.' },
  mask: { title: '귀면 가면 = 혈영대', text: '그날 밤 자객들이 쓴 뿔 달린 귀면 가면은 마교 혈영대의 표식이다.' },
  envoy: { title: '흰 옷의 사내 = 무림맹', text: '나 대신 살아 나간 흰 옷의 사내는 무림맹의 패를 지니고 있었다.' },
  note: { title: '백 일 뒤, 청운객잔', text: '객잔 습격은 백 일 전부터 계획된 일이다. 노린 것은 흰 옷의 밀사와 그가 가진 밀서.' },
  leak: { title: '무림맹 안에서 정보가 샌다', text: '녹림 총채주는 토벌대의 진로를 미리 알고 있었다. 맹 안의 누군가가 흘렸다.' },
  traitor: { title: '배신자는 맹의 높은 자리', text: '혈마 장로는 "맹의 높으신 분"과 약속을 했다고 했다. 배신자는 말단이 아니다.' },
  innkeeper: { title: '객잔 주인이 돈을 받았다', text: '청운객잔 주인은 "그날 밤 문을 잠그면 큰돈을 준다"는 말에 넘어갔다. 습격은 안에서부터 준비되어 있었다.' },
  payer: { title: '돈을 준 쪽은 정파', text: '무림맹 장로의 품에서 흰 학 문양 전낭과 "청운객잔 주인에게 은자 오백 냥" 이라 적힌 장부가 나왔다. 흰 학은 무림맹 수뇌부의 문양이다.' },
  request: { title: '혈영대를 부른 것은 무림맹', text: '혈영대 막사의 서찰: "백 일 뒤 청운객잔, 흰 옷의 밀사. 밀서를 회수해 주면 약조대로 관문을 열겠소." 찍힌 인장은 흰 학 — 무림맹이었다.' },
  traitorName: { title: '배신자는 부맹주 백리현', text: '밀서의 첩자 명단 맨 위에 적힌 이름 — 무림맹 부맹주 백리현. 그날 밤 객잔의 문, 혈영대, 밀사의 길은 모두 그의 손에서 나왔다.' },
  wine: { title: '백일취(百日醉)', text: '그날 밤 주노가 따라 준 술. 원한을 품고 죽은 자를 그날로부터 백 일 전 아침으로 돌려보낸다. 원한이 풀려야 깬다. 노인도 오래전 이 술을 마셨다.' },
  sender: { title: '귀면을 보낸 자', text: '귀면은 죽기 전에 "누가 우리를 보냈는지 아느냐"고 물었다. 혈영대를 움직인 것은 교주가 아니다.' },
};

// 곁 단서: 기록 화면엔 보이지만 진상 조각(wakeResolve "맞물린다")으로는 세지 않음
export const SIDE_CLUES = ['crane', 'tryst', 'drill', 'advance', 'craneLeft'];


// ── 구역 시작 (2구역부터) ─────────────────────────
// 세력별 구역 이름·배경 (마지막은 그날 밤의 객잔)
export const ROUTE_TEXT = {
  orthodox: {
    zones: ['제1구역 · 후기지수 비무대회', '제2구역 · 녹림 토벌', '제3구역 · 마교 침공 저지', '그날 밤 · 청운객잔'],
    backgrounds: ['arena', 'forest', 'gate', 'inn'],
    // 지도 안내: 구역 끝에서 기다리는 자 (BUG-028)
    bosses: ['우승 후보', '녹림 총채주', '혈마 장로'],
  },
  unorthodox: {
    zones: ['제1구역 · 흑도 패권 다툼', '제2구역 · 녹림 통합', '제3구역 · 무림맹 지부 습격', '그날 밤 · 청운객잔'],
    backgrounds: ['alley', 'forest', 'hall', 'inn'],
    bosses: ['흑도 맹주', '녹림 총채주', '무림맹 장로'],
  },
  demonic: {
    zones: ['제1구역 · 서열 혈투', '제2구역 · 중원 진출', '제3구역 · 정마 결전', '그날 밤 · 청운객잔'],
    backgrounds: ['altar', 'forest', 'gate', 'inn'],
    bosses: ['서열 1위', '흑도 맹주', '무림맹 장로'],
  },
};
export const ZONE_NAMES = ROUTE_TEXT.orthodox.zones;
export const ZONE_BACKGROUNDS = ROUTE_TEXT.orthodox.backgrounds;

export function zoneName(faction, zone) {
  return (ROUTE_TEXT[faction] ?? ROUTE_TEXT.orthodox).zones[zone];
}

export function zoneBackground(faction, zone) {
  return (ROUTE_TEXT[faction] ?? ROUTE_TEXT.orthodox).backgrounds[zone];
}

// 사파 루트 구역 대사
const UNORTHODOX_TEXT = {
  start: (meta) => [
    { who: 'narr', text: '흑도의 밤거리. 도박장과 주먹패가 골목마다 영역을 다툰다.' },
    { who: 'me', text: '(정파의 길은 이미 걸어 봤다. 이번엔 그늘에서 그날 밤을 본다.)', thought: true },
    { who: 'gangBro', text: '어이, 흰 옷. 여긴 조광 맹주님 땅이다. 통행세 내고 가.' },
    { who: 'me', text: '…통행세는 칼로 내지.' },
    ...(meta.clues.includes('innkeeper')
      ? [{ who: 'me', text: '(청운객잔 주인이 이 근처 도박장에 드나든다. 이번에도.)', thought: true }]
      : []),
  ],
  intro: {
    1: (meta) => [
      { who: 'narr', text: '흑도를 손에 넣자 녹림 칠십이채가 술렁였다.\n산채들을 하나로 묶으면, 그날 밤까지 누구도 함부로 못 한다.' },
      { who: 'me', text: '(녹림 총채주 곽패. 정파의 길에서는 토벌할 적이었지. 이번엔 자리를 두고 겨룰 상대다.)', thought: true },
      ...(meta.clues.includes('payer') ? [{ who: 'me', text: '(흰 학의 전낭. 끝은 무림맹이다.)', thought: true }] : []),
    ],
    2: () => [
      { who: 'narr', text: '녹림을 묶은 사파 연합이 무림맹 지부로 향한다.\n명분은 복수, 속셈은 약탈. 내 목적은 하나다.' },
      { who: 'me', text: '그날 밤 객잔에 돈을 댄 자. 그 흔적이 맹 안에 있다.' },
    ],
  },
  clear: {
    0: [
      { who: 'narr', text: '조광이 쓰러지고, 흑도의 골목들이 새 주인을 맞았다.' },
      { who: 'me', text: '흑도는 손에 넣었다. 하지만 그날 밤의 돈줄은 이보다 높은 곳에 있다.' },
    ],
    1: [
      { who: 'narr', text: '곽패가 무릎을 꿇었다. 녹림 칠십이채의 깃발이 하나로 바뀌었다.' },
      { who: 'me', text: '이제 무림맹이다. 그날 밤 돈을 댄 자가 거기 있다.' },
    ],
    2: [
      { who: 'narr', text: '불타는 지부를 뒤로하고, 하늘에서 비가 내리기 시작했다.\n사흘 동안 그치지 않을 비가.' },
      { who: 'me', text: '…오늘 밤이다. 이번엔 객잔 문이 잠기기 전에 간다.' },
    ],
  },
};

// 마교 루트 구역 대사
const DEMONIC_TEXT = {
  start: (meta) => [
    { who: 'narr', text: '마교 총단. 핏빛 등불 아래 젊은 고수들이 서열을 두고 생사 비무를 벌인다.' },
    { who: 'cultHerald', text: '이름 없는 떠돌이가 서열전에 들겠다고? 죽어도 원망 말거라.' },
    { who: 'me', text: '(그날 밤 나를 벤 귀면 가면. 그 뿌리가 이곳이다. 안에서부터 본다.)', thought: true },
    ...(meta.clues.includes('request')
      ? [{ who: 'me', text: '(혈영대를 부른 건 교주가 아니었다. 이번엔 그 서찰을 더 빨리 손에 넣는다.)', thought: true }]
      : []),
  ],
  intro: {
    1: () => [
      { who: 'narr', text: '서열 1위를 꺾은 이름 없는 자. 마교는 그를 앞세워 중원으로 나섰다.' },
      { who: 'me', text: '(정파와 사파를 동시에 상대해야 한다. …그날 밤 객잔을 둘러싼 것도 이 셋이었지.)', thought: true },
    ],
    2: () => [
      { who: 'narr', text: '정파와 마교가 마침내 정면으로 부딪친다. 그런데 혈영대 일부가 교주의 명을 따르지 않고 따로 움직인다.' },
      { who: 'me', text: '혈영대를 움직이는 다른 손. 그 서찰을 찾는다.' },
    ],
  },
  clear: {
    0: [
      { who: 'narr', text: '서열전이 끝났다. 총단의 젊은 고수들이 이름 없는 자에게 고개를 숙였다.' },
      { who: 'me', text: '마교 안에서도 혈영대는 따로 논다. 누가 그들을 부리는지 알아야 한다.' },
    ],
    1: [
      { who: 'narr', text: '중원 흑도가 무너지고, 마교의 깃발이 강을 건넜다.' },
      { who: 'me', text: '이제 정마 결전이다. 그 판 위에서 혈영대가 어디로 가는지 본다.' },
    ],
    2: [
      { who: 'narr', text: '결전의 불길이 잦아들었다. 그리고 비가 내리기 시작했다. 사흘 동안 그치지 않을 비가.' },
      { who: 'me', text: '…오늘 밤이다. 이번엔 귀면이 누구의 부름을 받고 왔는지 알고 간다.' },
    ],
  },
};

export function zoneIntro(zone, meta, faction = 'orthodox') {
  if (faction === 'demonic') return DEMONIC_TEXT.intro[zone]?.(meta) ?? [];
  if (faction === 'unorthodox') return UNORTHODOX_TEXT.intro[zone]?.(meta) ?? [];
  if (zone === 1) {
    return [
      { who: 'narr', text: '비무대회가 끝나고 며칠 뒤.\n무림맹은 녹림 칠십이채를 치기 위해 토벌대를 꾸렸다.' },
      { who: 'officer', text: '비무대회에서 이름 없이 올라온 자가 너인가. 쓸 만한 칼이면 신분은 묻지 않는다.' },
      { who: 'me', text: '(연무혁의 쪽지. 마교는 맹 안까지 손을 뻗고 있다. 맹 가까이에 있어야 한다.)', thought: true },
      ...(meta.clues.includes('leak')
        ? [{ who: 'me', text: '(이번엔 안다. 이 토벌대의 진로는 이미 새어 나가 있다.)', thought: true }]
        : [{ who: 'officer', text: '산채는 험하다. 독을 쓰는 놈들이 많으니 해독산을 챙겨라.' }]),
    ];
  }
  if (zone === 2) {
    return [
      { who: 'narr', text: '녹림을 친 지 며칠 만에, 북쪽 관문에서 봉화가 올랐다.\n마교가 움직였다.' },
      { who: 'me', text: '백 일이 거의 다 됐다. 그날 밤까지, 이제 얼마 남지 않았다.' },
      { who: 'me', text: '(혈영대도 이 전장 어딘가에 있다. 그리고 맹 안의 누군가도.)', thought: true },
    ];
  }
  return [];
}

// 구역을 깬 뒤 넘어가는 대사
export function zoneClearLines(zone, faction = 'orthodox') {
  if (faction === 'demonic') return DEMONIC_TEXT.clear[zone] ?? [];
  if (faction === 'unorthodox') return UNORTHODOX_TEXT.clear[zone] ?? [];
  if (zone === 0) {
    return [
      { who: 'narr', text: '비무대회는 주인 없는 우승으로 끝났다.\n누구도 무명씨의 이름을 기억하지 못했다.' },
      { who: 'me', text: '마교 첩자, 혈영대, 흰 옷의 밀사. 실마리는 무림맹으로 이어진다.' },
    ];
  }
  if (zone === 1) {
    return [
      { who: 'narr', text: '녹림 칠십이채가 무너졌다. 그러나 토벌대도 절반을 잃었다.' },
      { who: 'me', text: '진로를 아는 자가 산적들에게 흘렸다. …맹 안에 쥐가 있다.' },
    ];
  }
  return [
    { who: 'narr', text: '관문의 불길이 잦아들었다.\n그리고 하늘에서 비가 내리기 시작했다. 사흘 동안 그치지 않을 비가.' },
    { who: 'me', text: '…오늘 밤이다.' },
  ];
}

// ── 최종 결전: 그날 밤의 청운객잔 ─────────────────────────
export const FINAL_INTRO = [
  { who: 'narr', text: '비가 사흘째 그치지 않던 밤.\n산길 끝, 청운객잔에만 불이 켜져 있었다.' },
  { who: 'boki', text: '손님! 국수 한 그릇 하실래요? 오늘 같은 날엔 뜨끈한 게 최고죠!' },
  { who: 'me', text: '…그래. 이번엔 다 먹고 싶군.' },
  { who: 'juno', text: '(딸꾹) 흰 옷은 비 오는 날 입는 게 아니라니까. …뭐, 이번엔 괜찮겠지.' },
  { who: 'narr', text: '구석 자리, 흰 옷의 사내가 품속의 서찰을 감싸 쥐고 있다.' },
  { who: 'narr', text: '쾅―!\n문이 부서지며 비바람과 함께 귀면 가면이 들어섰다.' },
  { who: 'gwimyeon', text: '흰 옷에 검을 찬 놈. …둘이군. 둘 다 벤다.' },
  { who: 'me', text: '백 일을 기다렸다. 이번엔 앞에서 와라.' },
];

// ── 진엔딩 ─────────────────────────
// 귀면이 쓰러진 뒤 (세 길의 단서를 모두 모은 판)
// 100일: 3구역을 다 끝내지 못했는데 그날 밤이 옴 (11단계)
export function nightfallLines(zone, faction = 'orthodox') {
  const where = { orthodox: '무림맹의 일', unorthodox: '흑도의 일', demonic: '교의 일' }[faction] ?? '하던 일';
  return [
    { who: 'narr', text: '― 第 百 日 ―' },
    { who: 'me', text: `…벌써 백 일째인가. ${where}이 아직 ${['한참', '절반', '조금'][Math.min(zone, 2)]} 남았는데.` },
    { who: 'narr', text: '저녁부터 비가 내리기 시작했다. 남은 길을 돌아갈 틈은 없다.' },
    { who: 'me', text: '(이 판의 끝을 보는 놈 하나만 넘고, 곧장 청운객잔으로 간다.)', thought: true },
    { who: 'me', text: '(준비가 됐든 안 됐든, 그날 밤은 기다려 주지 않는다.)', thought: true },
  ];
}

export const TRUE_BRIDGE = [
  { who: 'gwimyeon', text: '크윽… 어리석은 놈. 누가 우리를 보냈는지… 아느냐…' },
  { who: 'me', text: '안다.' },
  { who: 'narr', text: '빗소리 사이로, 느린 박수 소리가 들려왔다.\n문간에 흰 학 문양의 도포를 입은 사내가 서 있었다.' },
  { who: 'baekri', text: '수고했네, 귀면. …아니, 이젠 쓸모가 없겠군.' },
  { who: 'soohaNamed', text: '부맹주님…? 어째서 여기에…' },
  { who: 'me', text: '흰 학 문양 전낭. 객잔 주인에게 건넨 은자 오백 냥. 혈영대를 부른 서찰의 인장.' },
  { who: 'me', text: '그리고 맹의 높은 자리. 백 일을 몇 번이나 다시 살면서 모은 조각이다.' },
  { who: 'baekri', text: '…재미있는 떠돌이로군. 밀서만 조용히 넘어왔으면 아무도 다치지 않았을 텐데.' },
  { who: 'baekri', text: '좋네. 오늘 밤 이 객잔에서 일어난 일은, 마교의 습격으로 기록될 걸세. 자네들 모두의 이름과 함께.' },
  { who: 'juno', text: '(딸꾹) 젊은이. 이번엔 하나도 남기지 말고 다 풀고 가게.' },
];

export const TRUE_ENDING = [
  { who: 'baekri', text: '크헉… 백 일… 백 일 전부터 짠 판이… 이름 없는 놈에게…' },
  { who: 'narr', text: '진소하가 떨리는 손으로 밀서를 펼쳤다.\n마교가 맹에 심어 둔 첩자 명단. 그 맨 위에 적힌 이름.' },
  { who: 'soohaNamed', text: '…백리현. 부맹주가 첩자의 우두머리였다니.' },
  { who: 'soohaNamed', text: '당신이 아니었으면 이 밀서는 오늘 밤 사라졌을 거요. 대체 당신은 누구요?' },
  { who: 'me', text: '국수 먹던 떠돌이.' },
  { who: 'narr', text: '그 말을 하는 순간, 가슴 한복판에 박혀 있던 것이 스르르 풀려 나갔다.\n칼에 찔린 자리가 아니었다. 그보다 훨씬 오래된 자리였다.' },
  { who: 'juno', text: '(딸꾹) …풀렸구먼.' },
  { who: 'me', text: '…무엇이 말입니까.' },
  { who: 'juno', text: '백일취(百日醉). 그날 밤 내가 따라 준 술 이름일세.\n원한을 품고 죽은 자를 백 일 전 아침으로 돌려보내지. 원한이 풀릴 때까지.' },
  { who: 'juno', text: '나도 젊을 적에 마셨네. 몇 번을 죽고 몇 번을 깨어났는지는… 세다가 말았지.' },
  { who: 'me', text: '…왜 하필 나였습니까.' },
  { who: 'juno', text: '흰 옷에 검 차고 하필 그 자리에 앉았길래. 오늘 밤 억울하게 갈 얼굴이더군.' },
  { who: 'me', text: '(…그럼 말리든가.)', thought: true },
  { who: 'juno', text: '말렸잖나. 흰 옷은 비 오는 날 입는 게 아니라고. 허허.' },
  { who: 'juno', text: '…말로는 안 들을 얼굴이라, 한 잔 따랐지. 억울한 채로 끝나지는 말라고.' },
  { who: 'boki', text: '소, 손님…! 국수가 아직 따뜻해요! 한 그릇 더 하실래요?' },
  { who: 'me', text: '…그래. 이번엔 다 먹고 가지.' },
  { who: 'narr', text: '면을 건지고, 국물을 들이켜고, 마지막 한 가닥까지.\n백 일을 몇 번이나 돌아서야 비운 그릇은, 생각보다 짰다.' },
  { who: 'boki', text: '와… 국물까지 싹 비우신 손님은 처음이에요!' },
  { who: 'juno', text: '(딸꾹) 백 일을 묵혔더니… 이번엔 술이 잘 익었군.' },
  { who: 'me', text: '(…끝까지 술 얘기군, 이 노인네.)', thought: true },
  { who: 'narr', text: '비가 그쳤다.\n그리고 나는 처음으로, 백 일 뒤의 아침을 맞았다.' },
  { who: 'narr', text: '― 진엔딩 · 백일회귀 ―' },
];

// 백일취를 이미 아는 회귀자는 진엔딩에서 같은 설명을 다시 듣지 않음 (대사 감수 S-DL-01)
export function trueEndingLines(clues = []) {
  if (!clues.includes('wine')) return TRUE_ENDING;
  return TRUE_ENDING.map((l) => {
    if (l.who === 'me' && l.text === '…무엇이 말입니까.') return { who: 'me', text: '…술이, 깼습니까.' };
    if (l.who === 'juno' && l.text.startsWith('백일취(百日醉).')) return { who: 'juno', text: '깼지. 얼굴에서 억울한 기가 싹 가셨어.' };
    return l;
  });
}

export const ENDING = [
  { who: 'gwimyeon', text: '크윽… 이름도 없는 놈에게…' },
  { who: 'gwimyeon', text: '…어리석은 놈. 누가 우리를 보냈는지… 아느냐…' },
  { who: 'narr', text: '귀면은 끝내 대답하지 않고 숨을 거두었다.\n깨진 가면 아래의 얼굴은, 아무도 알아보지 못했다.' },
  { who: 'soohaNamed', text: '…목숨을 빚졌소. 당신은 대체 누구요?' },
  { who: 'me', text: '국수 먹던 떠돌이.' },
  { who: 'juno', text: '허허. 이번엔 국수가 식지 않았구먼. …그런데 얼굴은 아직 억울해 보이는군.' },
  { who: 'juno', text: '(딸꾹) 한 길만 걸어서는 안 보이는 대답도 있지. 술도 여러 독을 열어 봐야 맛을 아는 법이야.' },
  { who: 'narr', text: '비가 그치고, 처음 보는 새벽빛이 객잔 문틈으로 스며들었다.\n그런데 눈꺼풀이 자꾸만 무거워진다. 혀끝에 그 쓴 술맛이 돌아온다.' },
  { who: 'me', text: '(누가 놈들을 보냈는지… 그 대답을, 나는 아직 모른다.)', thought: true },
  { who: 'me', text: '…아직, 끝나지 않았다.' },
  { who: 'narr', text: '― 일반 엔딩 · 그날 밤을 넘기다 ―' },
];


// ── 1구역 · 후기지수 비무대회 ─────────────────────────
// 구역 시작: 처음 / 그 뒤
export function zone1Start(meta, faction = 'orthodox') {
  if (faction === 'demonic') return DEMONIC_TEXT.start(meta);
  if (faction === 'unorthodox') return UNORTHODOX_TEXT.start(meta);
  if (meta.runs <= 1) {
    return [
      { who: 'narr', text: '무림맹이 주최하는 후기지수 비무대회.\n이름을 알리려는 젊은 고수들이 구름처럼 모여들었다.' },
      { who: 'me', text: '(백 일 뒤, 그 객잔. 그때까지 할 수 있는 건 강해지는 것뿐이다.)', thought: true },
      { who: 'clerk', text: '다음! 이름과 소속은?' },
      { who: 'me', text: '…없다. 그냥 떠돌이다.' },
      { who: 'clerk', text: '(한숨) "무명 소속 무명씨"라고 적겠소. 다음!' },
    ];
  }
  const lines = [
    { who: 'clerk', text: '다음! 이름과 소속은?' },
    { who: 'me', text: '…무명. 떠돌이.' },
    { who: 'clerk', text: '어째 낯익은 얼굴인데… 우리 어디서 본 적 있소?' },
    { who: 'me', text: `(${meta.runs}번은 봤을 거다.)`, thought: true },
  ];
  if (meta.clues.includes('note')) lines.push({ who: 'me', text: '(연무혁. 이번에도 결승에서 기다리고 있겠지.)', thought: true });
  return lines;
}

// 고수·두목 전투 전 (known = 그 적의 단서를 이미 알고 있음). meta·run 은 관문 갈래·단서 갈래 (17-C)
export function battleIntro(enemyId, known, meta = {}, run = null) {
  switch (enemyId) {
    case 'oneEye':
      return [
        { who: 'narr', text: '외눈의 사내가 비도를 손끝에서 굴리며 히죽 웃는다.' },
        { who: 'oneEye', text: '흰 옷이라… 피 묻히기 딱 좋겠군.' },
      ];
    case 'masked':
      return known
        ? [
          { who: 'narr', text: '복면객이 천천히 가면을 고쳐 쓴다.' },
          { who: 'me', text: '혈영대. 이번엔 처음부터 알고 있다.' },
        ]
        : [
          { who: 'narr', text: '복면객이 천천히 가면을 고쳐 쓴다. 뿔 달린 귀면 가면.' },
          { who: 'me', text: '(저 가면… 어디서 봤더라. 등줄기가 서늘하다.)', thought: true },
        ];
    case 'spy':
      return known
        ? [
          { who: 'narr', text: '결승 비무대. 연무혁이 부채를 접으며 올라선다.' },
          { who: 'spy', text: '무명 소속 무명씨라… 여기까지 올라올 줄은 몰랐소.' },
          { who: 'me', text: '쪽지는 잘 간직하고 있나.' },
          { who: 'spy', text: '…! 무슨 소리를―' },
          { who: 'me', text: '말은 끝나고 하자.' },
        ]
        : [
          { who: 'narr', text: '결승 비무대. 우승 후보 연무혁이 부채를 접으며 올라선다.\n관중석이 떠나갈 듯 함성이 터진다.' },
          { who: 'spy', text: '무명 소속 무명씨라… 재미있군. 여기까지 올라올 줄은 몰랐소.' },
          { who: 'me', text: '(웃고 있는데 눈이 웃지 않는다. 저건 정파의 눈빛이 아니다.)', thought: true },
          { who: 'spy', text: '마지막 비무요. 손속에 사정은 두지 않겠소.' },
        ];
    case 'twinBlade':
      if (run?.encounter?.gate === 'banditJoin') {
        return [{ who: 'twinBlade', text: '식구 자리를 넘보는 놈이 또 왔군. 칼 두 자루면 충분하다!' }];
      }
      return [{ who: 'twinBlade', text: '맹의 개가 하나 더 왔군. 칼 두 자루면 충분하다!' }];
    case 'poisonKing': // 독사방 길목·옛 산채 둘 다
      return [
        { who: 'poisonKing', text: '숨 쉬는 것도 조심하게. 여기 공기엔 내 독이 섞여 있으니까.' },
      ];
    case 'nokrimKing':
      return known
        ? [
          { who: 'nokrimKing', text: '토벌대가 올 줄 알고 있었다! 길까지 다 알려 줬거든!' },
          { who: 'me', text: '누가 알려 줬는지, 이번엔 끝나고 듣겠다.' },
        ]
        : [
          { who: 'narr', text: '산채 꼭대기. 거한이 도끼를 어깨에 걸치고 기다리고 있었다.' },
          { who: 'nokrimKing', text: '크하하! 토벌대가 올 줄 알고 있었다. 길목마다 함정을 파 뒀지!' },
          { who: 'me', text: '(알고 있었다…? 진로는 토벌대장만 알았을 텐데.)', thought: true },
          { who: 'nokrimKing', text: '네놈 목을 걸어 두면 맹의 높으신 분들도 정신 좀 차리겠지!' },
        ];
    case 'bloodWolf':
      return [{ who: 'bloodWolf', text: '흰 옷에 검이라. 쫓기만 하라는 명이지만… 흰 옷이 둘일 필요는 없지. 끝내 주마.' }];
    case 'heavenDemon':
      return [{ who: 'heavenDemon', text: '정파의 검이라… 피 맛이 싱겁겠구나.' }];
    case 'bloodElder':
      return known
        ? [
          { who: 'bloodElder', text: '여기까지 왔느냐. 맹의 개들은 다 죽었을 텐데.' },
          { who: 'me', text: '약속한 분께 안부 전해라. 이번엔 직접 찾아가겠다고.' },
        ]
        : [
          { who: 'narr', text: '불타는 관문 위, 백발의 노인이 핏빛 기운을 두르고 서 있다.' },
          { who: 'bloodElder', text: '관문은 이미 열렸다. 안에서 열어 준 자가 있었으니까. 크크크.' },
          { who: 'me', text: '(안에서…? 맹 안에서 마교를 들였다고?)', thought: true },
          { who: 'bloodElder', text: '네 피로 이 혈마공을 마무리하마!' },
        ];
    case 'axeLord':
      return [{ who: 'axeLord', text: '흰 옷 입은 애송이가 도끼파 구역을 휘젓고 다닌다고? 도끼 맛을 보여 주마!' }];
    case 'gangLord':
      return [
        { who: 'narr', text: '도박장 이층. 금니를 번뜩이며 곰방대를 문 사내가 웃는다.' },
        { who: 'gangLord', text: '내 골목을 이렇게 시끄럽게 만든 놈이 너냐. 배짱 하나는 마음에 드는군.' },
        // innkeeper 를 모르면 객잔 주인의 빚을 묻지 않는다 (흑도 맹주 관문은 8일부터, 누구나)
        ...(knows(meta, 'innkeeper')
          ? [
            { who: 'me', text: '청운객잔. 그 주인장이 누구한테 돈을 빌렸지?' },
            { who: 'gangLord', text: '크크. 그걸 알고 싶으면 내 목부터 가져가 봐라!' },
          ]
          : [
            { who: 'me', text: '흑도 맹주의 눈도장. 그거 하나 받으러 왔다.' },
            { who: 'gangLord', text: '크크. 내 눈도장은 주먹으로 찍는다. 와 봐라!' },
          ]),
      ];
    case 'nokrimRival':
      if (run?.encounter?.gate === 'banditJoin') {
        return [
          { who: 'nokrimKing', text: '말단 서열전을 다 쓸고 총채주 앞까지 왔어? 크하하, 배짱은 인정하마!' },
          { who: 'me', text: '술 한 사발 받으러 왔다.' },
        ];
      }
      return [
        { who: 'nokrimKing', text: '흑도에서 굴러먹던 놈이 녹림 총채주 자리를 넘봐? 크하하, 배짱은 인정하마!' },
        { who: 'me', text: '자리는 관심 없다. 산채들이 그날 밤까지 내 말을 들으면 된다.' },
      ];
    case 'patrolCaptain': // 비영각 시험(무소속·정 편)에선 GATE_LINES.allianceTest 가 말함
      return run?.mode === 'world' && run.faction !== 'unorthodox'
        ? []
        : [{ who: 'patrolCaptain', text: '사파 잡배가 맹의 문턱을 넘다니. 여기서 끝이다.' }];
    case 'allianceElder':
      return known
        ? [
          { who: 'allianceElder', text: '사파 잡배가 맹의 장로 앞에 서다니.' },
          { who: 'me', text: '흰 학 문양 전낭. 품에 있겠지. 오늘은 그것만 가져간다.' },
        ]
        : [
          { who: 'narr', text: '불길 속 지부 대청. 백발의 장로가 쇠지팡이를 짚고 서 있다.' },
          { who: 'allianceElder', text: '맹의 지부를 불태우다니. 사파 잡배의 죄는 목숨으로 씻어야 한다.' },
          { who: 'me', text: '(이 노인의 품에서 무언가가 반짝였다. 흰 학 문양…?)', thought: true },
          { who: 'allianceElder', text: '정의는 맹에 있다. 오너라.' },
        ];
    case 'rivalProdigy':
      return [
        { who: 'narr', text: '서열전 마지막 비무대. 붉은 끈으로 머리를 묶은 여인이 곡도를 늘어뜨리고 서 있다.' },
        { who: 'rival', text: '이름도 없는 떠돌이가 여기까지? 서열 1위 자리는 그렇게 싸지 않아.' },
        // 서열전은 30일부터 무소속도 → mask 없이 「혈영대」를 말하지 않음
        ...(knows(meta, 'mask')
          ? [
            { who: 'me', text: '자리는 필요 없다. 혈영대를 누가 움직이는지만 알면 된다.' },
            { who: 'rival', text: '…혈영대? 흥, 그건 이기고 나서 물어봐.' },
          ]
          : [
            { who: 'me', text: '자리는 필요 없다. 그날 밤 가면 쓴 놈들이 어디서 왔는지만 알면 된다.' },
            { who: 'rival', text: '…가면? 흥, 그건 이기고 나서 물어봐.' },
          ]),
      ];
    case 'gangLordD':
      return [
        { who: 'gangLord', text: '마교 놈들이 중원까지 밀고 들어와? 흑도도 만만하진 않다!' },
        { who: 'me', text: '(조광… 사파의 길에서 만났던 얼굴이다. 이번엔 적의 편에서.)', thought: true },
      ];
    case 'allianceElderD':
      return [
        { who: 'allianceElder', text: '마교의 앞잡이가 된 정파 출신이라니. 맹의 이름으로 너를 벤다.' },
        { who: 'me', text: '맹의 이름이라. 그 맹이 혈영대를 불렀다는 건 아나?' },
        { who: 'allianceElder', text: '…무슨 헛소리를!' },
      ];
    case 'baekri':
      return [{ who: 'baekri', text: '청명검이 무엇인지 보여 주지. 맹의 이름으로.' }];
    case 'gwimyeon':
      return FINAL_INTRO;
    default:
      return null;
  }
}

// 고수·두목을 쓰러뜨린 뒤 (known = 이번에 얻기 전부터 알던 단서)
export function battleOutro(enemyId, known) {
  switch (enemyId) {
    case 'masked':
      return known
        ? [
          { who: 'masked', text: '크윽… 혈영대는… 네 얼굴을 기억할 것이다…' },
          { who: 'me', text: '기억하는 쪽은 나다.' },
        ]
        : [
          { who: 'narr', text: '쓰러진 복면객의 가면이 비무대 바닥을 구른다.' },
          { who: 'me', text: '그 가면…! 그날 밤 객잔에 들이닥친 놈들과 같은…' },
          { who: 'masked', text: '…혈영대의 일에… 끼어들지 마라…' },
          { who: 'me', text: '(혈영대. 마교의 살수 집단. 그놈들이 나를 죽였다.)', thought: true },
          { who: 'narr', text: '― 단서: 귀면 가면 = 마교 혈영대 ―' },
        ];
    case 'spy':
      return known
        ? [
          { who: 'spy', text: '…어떻게… 내 초식을… 전부…' },
          { who: 'me', text: '몇 번 맞아 봤거든.' },
          { who: 'narr', text: '품에서 떨어진 쪽지에는 이미 아는 글귀가 적혀 있었다.\n『백 일 뒤, 청운객잔.』' },
        ]
        : [
          { who: 'spy', text: '크헉… 이 내가… 이름도 없는 놈에게…' },
          { who: 'narr', text: '쓰러진 연무혁의 품에서 접힌 쪽지 한 장이 떨어졌다.' },
          { who: 'narr', text: '『백 일 뒤, 청운객잔.\n흰 옷의 밀사. 밀서를 회수할 것.』' },
          { who: 'me', text: '…백 일 뒤. 그날 밤이다.' },
          { who: 'me', text: '우연이 아니었어. 그날의 습격은 처음부터 계획된 거다.' },
          { who: 'narr', text: '― 단서: 백 일 뒤, 청운객잔 ―' },
        ];
    case 'nokrimKing':
      return known
        ? [
          { who: 'nokrimKing', text: '크윽… 맹 안의 그놈이… 이번엔 왜 말이 없었지…' },
          { who: 'me', text: '말이 없었던 게 아니다. 이번엔 내가 먼저 왔을 뿐.' },
        ]
        : [
          { who: 'nokrimKing', text: '크헉… 젠장… 길을 알려 준 놈이… 너 같은 게 있다는 말은 안 했는데…' },
          { who: 'me', text: '누구냐. 누가 토벌대의 길을 알려 줬지?' },
          { who: 'nokrimKing', text: '맹에서… 서찰이 왔다… 그 이상은… 몰라…' },
          { who: 'narr', text: '― 단서: 무림맹 안에서 정보가 샌다 ―' },
        ];
    case 'bloodElder':
      return known
        ? [
          { who: 'bloodElder', text: '크크… 늦었다… 오늘 밤… 객잔에서…' },
          { who: 'me', text: '알고 있다. 그래서 가는 거다.' },
        ]
        : [
          { who: 'bloodElder', text: '크헉… 이 혈마가… 애송이에게…' },
          { who: 'bloodElder', text: '…맹의 높으신 분께 전해라… 약속은 지켰다고… 관문도 열었고… 밀사의 길도 알려 줬다고…' },
          { who: 'me', text: '(밀사의 길… 그날 밤의 일까지 다 한 줄로 이어져 있다. 높은 자리의 누군가가.)', thought: true },
          { who: 'narr', text: '― 단서: 배신자는 맹의 높은 자리 ―' },
        ];
    case 'gangLord':
      return [
        { who: 'gangLord', text: '크윽… 졌다, 졌어. 흑도는 네 것이다.' },
        { who: 'gangLord', text: '청운객잔 주인장 말이냐… 그 노름꾼한테 큰손이 붙었다더군. 정파 냄새가 나는 놈이었다고 하던데…' },
        { who: 'me', text: '(정파… 사파의 길에서도 결국 그쪽으로 이어진다.)', thought: true },
      ];
    case 'nokrimRival':
      return [
        { who: 'nokrimKing', text: '크윽… 좋다, 녹림은 네 깃발을 따르마. 대신 무림맹 놈들 목은 우리가 먼저다!' },
      ];
    case 'allianceElder':
      return known
        ? [
          { who: 'allianceElder', text: '크헉… 이 늙은이가… 사파에게…' },
          { who: 'narr', text: '품에서 떨어진 흰 학 문양 전낭. 이미 아는 장부가 들어 있다.' },
        ]
        : [
          { who: 'allianceElder', text: '크헉… 이 늙은이가… 사파 잡배에게…' },
          { who: 'narr', text: '쓰러진 장로의 품에서 전낭 하나가 굴러 나왔다. 흰 학 문양이 수놓아져 있다.' },
          { who: 'narr', text: '안에는 접힌 장부 한 장.\n『청운객잔 주인에게 은자 오백 냥. 문은 그날 밤 해시에.』' },
          { who: 'me', text: '…객잔에 돈을 댄 건 정파였다. 흰 학은 맹 수뇌부의 문양이다.' },
          { who: 'narr', text: '― 단서: 돈을 준 쪽은 정파 ―' },
        ];
    case 'rivalProdigy':
      return [
        { who: 'rival', text: '…졌네. 좋아, 약속은 약속이지.' },
        { who: 'rival', text: '혈영대는 요즘 교주님 명이 아니라 대주의 판단으로 움직여. 대주에게 서찰이 자주 온다던데… 어디서 오는지는 아무도 몰라.' },
      ];
    case 'gangLordD':
      return [{ who: 'gangLord', text: '크윽… 마교가 중원을 먹는다고 끝날 것 같으냐… 정파 높으신 분들도 다 제 몫을 챙기고 있다고…' }];
    case 'allianceElderD':
      return [
        { who: 'allianceElder', text: '크헉… 마교가… 맹의 요청으로 움직였다고…? 그런 일은… 부맹주께서 허락하실 리가…' },
        { who: 'me', text: '(부맹주…)', thought: true },
      ];
    case 'baekri':
      return TRUE_ENDING;
    case 'gwimyeon':
      return ENDING;
    default:
      return null;
  }
}

// 이야기 기연 앞 대사 (n = 이번 포함 만난 횟수, 회차를 넘어 누적)
// ── 날짜 사건 앞 대사 (11단계). n = 이번 포함 그 npc 를 만난 횟수, meta.clues 로 갈림 ──
const knows = (meta, id) => (meta.clues ?? []).includes(id);
const soohaWho = (meta) => ((meta.met?.soohaNamed ?? 0) > 0 ? 'soohaNamed' : 'sooha');
const think = (text) => ({ who: 'me', text, thought: true });
const narr = (text) => ({ who: 'narr', text });

const DATED_INTRO = {
  // 정파 1구역 · 귀빈석의 흰 학
  craneArena: (n, meta) => [
    { who: 'narr', text: '예선을 마친 날. 귀빈석에서 내려온 사내가 승자들의 어깨를 하나하나 두드린다.' },
    ...(n <= 1 ? [{ who: 'clerk', text: '(소곤) 맹에서 오신 큰 어른이오. 고개 숙이시오, 무명씨.' }] : []),
    { who: 'crane', text: '이름 없는 참가자라… 좋네. 이름은 이기면서 생기는 법이지.' },
    knows(meta, 'craneLeft') ? think('(이 목소리… 사파의 길에서, 장로를 버리고 지부를 먼저 빠져나간 가마 속 목소리다.)')
      : knows(meta, 'payer') ? think('(흰 학. 객잔 주인 몫 장부가 든 그 전낭에도 이 문양이 있었다.)')
        : knows(meta, 'request') ? think('(흰 학. 혈영대를 부른 서찰의 인장도 이 문양이었다.)')
          : n >= 2 ? think('(이 목소리. 어디서 들은 적이 있다.)')
            : think('(점잖은 말씨다. 그런데 눈은 내 얼굴보다 흰 옷을 먼저 본다.)'),
    think('(그날 밤까지 여든 날 남짓. 맹의 큰 어른이 예선까지 챙기는군.)'),
  ],
  // 정파 2구역 · 밤에 온 전령
  soohaOrder: (n, meta) => {
    const who = soohaWho(meta);
    return [
      { who: 'narr', text: '맹 사람들이 쉬는 밤. 젖은 장작 연기 사이로 말발굽 소리가 났다.' },
      who === 'soohaNamed'
        ? think('(진소하에게 온 전령이다. 비 오는 그 밤까지 두 달이 채 안 남았다… 무슨 명일까.)')
        : think('(흰 옷의 순찰사에게 온 전령이다. 나처럼 흰 옷이군.)'),
      ...(knows(meta, 'tryst') ? [think('(저 서찰. 다음다음 그믐, 청운객잔의 접선 명령일 것이다.)')] : []),
      ...(n >= 4 ? [{ who, text: '…거기 누구요. 처음 보는 얼굴인데, 이상하게 놀랍지가 않소.' }] : []),
    ];
  },
  // 정파 3구역 · 남쪽 산길의 척후
  scoutMap: (n, meta) => [
    { who: 'narr', text: '관문의 함성이 멀다. 남쪽 산길로, 전장을 등진 발자국이 이어진다.' },
    think('(마교 척후가 왜 전장 반대쪽으로…? 이 길 끝엔 그 객잔밖에 없다.)'),
    { who: 'assassin', text: '한 달이 안 남았다. 대주께선 길을 한 치도 틀리지 말라 하셨다.' },
    ...(knows(meta, 'drill') ? [think('(마교의 길에서 본 그 연습판. 놈들은 그날 밤의 길까지 미리 걸어 보고 있다.)')] : []),
  ],
  // 사파 1구역 · 쇠빗장 심부름
  bokiErrand: (n, meta) => [
    { who: 'narr', text: '골목 끝 대장간. 망치 소리 사이로 귀에 익은 수다가 들린다.' },
    { who: 'boki', text: '아저씨, 좀 깎아 주세요! 저 청운객잔 점소이예요. 국수 맛있는 데요!' },
    n <= 1
      ? think('(복이다. 그날 밤 내게 국수를 권하던. …지금은 나를 모른다.)')
      : think('(복이. 이번 생에도 이맘때 빗장을 사러 왔군.)'),
    { who: 'boki', text: '어, 손님 흰 옷이네요? 이런 데서 흰 옷은 엄청 눈에 띄어요. 아, 칭찬이에요!' },
    ...(knows(meta, 'innkeeper') ? [think('(쇠빗장. 객잔 앞문을 잠글 물건이다.)')] : []),
    ...(knows(meta, 'advance') ? [think('(주인은 벌써 선금을 기다리고 있겠지. 서른 날쯤 뒤면 그 수레가 온다.)')] : []),
  ],
  // 사파 2구역 · 선금 수레
  advanceCart: (n, meta) => [
    { who: 'narr', text: '산채로 이어지는 길목. 흑도 졸개가 침을 뱉으며 아래 길을 가리켰다.' },
    { who: 'gangBro', text: '저 수레 말입죠. 돈놀이하는 전장(錢莊) 거라 손대면 뒤탈 난다고, 산채마다 그냥 보낸답니다.' },
    knows(meta, 'advance') ? think('(그 선금 수레다. 이번 생에도 이날, 이 길로 지난다.)')
      : knows(meta, 'innkeeper') ? think('(청운객잔 주인 앞… 그 밤은 아직 쉰 날 안팎 남았는데, 문 잠그는 값이 벌써 길 위에 있다.)')
        : think('(청운객잔 주인 앞이라. 산길 끝 작은 객잔에 무슨 큰돈이 가지?)'),
  ],
  // 사파 3구역 · 먼저 떠나는 가마 (같은 판 안의 추론은 허용, 증명은 진엔딩에서 — STORY.md 복선 방침)
  craneHall: (n, meta) => [
    { who: 'narr', text: '지부 외곽에 불길이 오른다. 연합 졸개들이 앞문에 몰린 사이, 뒷길은 이상할 만큼 조용하다.' },
    { who: 'narr', text: '흰 가마 한 채가 숲길로 접어든다. 휘장 너머에서 낮고 느긋한 목소리가 흘러나왔다.' },
    { who: 'crane', text: '달이 아직 차지도 않았군. …서두를 것 없지. 스무 날은 더 남았네.' },
    knows(meta, 'crane') ? think('(이 목소리… 비무대회에서 상을 내리던 흰 학의 귀빈이다.)')
      : knows(meta, 'tryst') ? think('(달이 다 지는 밤, 그믐. 그날 밤이다. …저자가 그걸 왜 세고 있지?)')
        : n >= 2 ? think('(…이 목소리, 어디서 들었더라.)')
          : think('(…무엇이 스무 날 남았다는 거지. 그날 밤까지가 얼추 그만큼인데.)'),
  ],
  // 마교 2구역 · 혈영대의 연습판
  bloodDrill: (n, meta) => [
    { who: 'narr', text: '중원 길목의 폐역참. 그날 밤까지 쉰 날 남짓, 밤마다 판자 부수는 소리가 난다는 소문을 따라왔다.' },
    { who: 'narr', text: '가짜 객잔 구석 탁자에, 흰 옷을 입히고 목검을 채운 허수아비가 앉아 있다.' },
    knows(meta, 'drill')
      ? think('(또 이 연습판이다. 허수아비는 이번에도 흰 옷이군.)')
      : think('(…저 자리. 내가 국수를 먹던 그 자리 바로 옆이다.)'),
    { who: 'gwimyeon', text: '흰 옷에 검. 그것만 보고 벤다. 얼굴은 볼 것 없다.' },
    think('(…그래서 나였군. 놈들은 벌써 나를 몇 번이나 베고 있다.)'),
  ],
  // 마교 3구역 · 전선을 넘는 흰 옷 (run: 같은 판 2구역에서 soohaCaptive 를 봤으면 서로 알아봄 — 12단계)
  soohaFront: (n, meta, run = null) => {
    const who = soohaWho(meta);
    const seen = (run?.seenEvents ?? []).includes('soohaCaptive');
    return [
      { who: 'narr', text: '싸움이 한창인 날. 혈영대 전령이 진영마다 같은 말을 외치고 다닌다.' },
      { who: 'assassin', text: '흰 옷에 검을 찬 자를 보면 알려라! 베지는 말고, 어디로 가는지만!' },
      { who: 'assassin', text: '…흰 옷? 아, 서열 1위 나리시군. 실례했습니다.' },
      { who: 'me', text: '…됐다.' },
      who === 'soohaNamed'
        ? think('(베지 말라고? …저 흰 옷은 진소하다. 놈들은 그를 그날 밤 객잔까지 몰고 갈 셈이다.)')
        : think('(베지 말라고? 놈들은 저 흰 옷을 그날 밤 객잔까지 몰고 갈 셈이다.)'),
      ...(seen ? [think('(포로 우리에서 빠져나간 그 사내다. 그 몸으로 용케 여기까지 왔군.)')] : []),
      think('(남은 날은 스무 날 남짓.)'),
      ...(knows(meta, 'tryst') ? [think('(그믐 밤의 접선. 저 사내는 위에서 부른 길을 그대로 걷고 있다.)')] : []),
      ...(seen
        ? [{ who: 'narr', text: '진영 너머, 흰 옷의 사내가 이쪽을 알아보고 잠깐 걸음을 멈춘다.' }]
        : n >= 4 ? [{ who: 'narr', text: '진영 너머, 흰 옷의 사내가 걸음을 멈추고 이쪽을 오래 바라본다.' }] : []),
    ];
  },
};

// 진엔딩 다리: 날짜 사건에서 흰 학·밀명을 봤으면 몇 줄 더 (진소하 "부맹주님…?" 다음)
export function trueBridgeLines(clues = []) {
  const lines = [...TRUE_BRIDGE];
  const at = lines.findIndex((l) => l.who === 'soohaNamed') + 1;
  const extra = [];
  if (clues.includes('crane') && clues.includes('craneLeft')) {
    extra.push(think('(비무대회 귀빈석의 흰 학, 지부를 먼저 빠져나간 가마 속 목소리. …백 일 내내 거기 있었다.)'));
  } else if (clues.includes('crane')) {
    extra.push(think('(흰 학의 귀빈. 비무대회에서 상을 내리던 그 손이다.)'));
  } else if (clues.includes('craneLeft')) {
    extra.push(think('(이 목소리. 장로를 버리고 먼저 떠난 가마 속 그 목소리다.)'));
  }
  if (clues.includes('tryst')) {
    extra.push({ who: 'soohaNamed', text: '…그믐 밤 이 객잔으로 나를 부른 학 인장의 밀명. 그것도 부맹주님이었소?' });
    extra.push({ who: 'baekri', text: '맹주님 이름은 쓰기 편하지. 자네처럼 곧은 사람일수록 의심 없이 오네.' });
  }
  lines.splice(at, 0, ...extra);
  return lines;
}

// 12단계: 연화와 겨뤄 본 적이 있는가 (마교 길 1구역 두목전 — 싸우면 meta.foes 에 그림 키가 남음)
const foughtRival = (meta) => (meta.foes ?? []).includes('boss-rival');
// 내가 연화를 아는가: 겨뤄 봤거나, 다른 길에서 이름을 들었거나 (n = 이번 포함 연화 장면을 본 횟수)
const rivalWho = (n, meta) => (foughtRival(meta) || n >= 2 ? 'rival' : 'redCord');

// ── 인연 장면 앞 대사 (12단계). npcIntro 에서 DATED_INTRO 다음에 찾음 ──
const BOND_INTRO = {
  // 정파 2구역 · 산길의 국수 지게
  bokiRoad: (n, meta) => [
    { who: 'narr', text: '좁은 길목. 엎어진 지게 옆에서 낯익은 점소이가 왈패 둘에게 붙잡혀 있다.' },
    { who: 'boki', text: '그, 그건 청운객잔 국수 면이에요! 드셔도 배만 불러요! 돈 될 건 하나도 없다니까요!' },
    n <= 1
      ? think('(복이. 그 밤에 국수를 권하던 점소이가, 여기까지 면을 지고 왔나.)')
      : think('(복이. 이번 생엔 여기서 쩔쩔매고 있었군.)'),
    ...(knows(meta, 'innkeeper') ? [think('(저 면이 그날 밤 국수가 된다. 문이 잠기는 그 밤의.)')] : []),
  ],
  // 정파 3구역 · 벼랑 위의 붉은 끈
  rivalGate: (n, meta) => {
    const who = rivalWho(n, meta);
    return [
      { who: 'narr', text: '관문 서쪽 벼랑. 붉은 끈으로 머리를 묶은 여인이 곡도를 무릎에 걸치고 바위에 앉아 있다.' },
      { who, text: '정파 나부랭이가 혼자 여기까지? 길 잃었으면 돌아가. 오늘은 너희랑 놀 기분 아니야.' },
      ...(foughtRival(meta)
        ? [
          think('(연화. 마교의 길에서, 서열전 마지막 비무대에 서 있던 곡도다.)'),
          { who, text: '…너. 우리 어디서 겨뤄 본 적 있어? 아니, 그럴 리 없지. 근데 손목이 먼저 알아.' },
        ]
        : n >= 2
          ? [think('(연화. 다른 생에서도 혈영대의 뒤를 쫓던 여자다.)')]
          : [think('(붉은 끈에 곡도. 마교 쪽인데 싸움엔 끼지 않는다. 무얼 보는 거지?)')]),
      { who: 'narr', text: '여인의 눈은 관문이 아니라, 남쪽 산길로 빠지는 검은 옷들을 좇고 있었다.' },
    ];
  },
  // 사파 3구역 · 분타 서고의 붉은 끈 (본 지부 습격 datedCraneLeaves 보다 앞서 무너진 작은 분타)
  rivalHall: (n, meta) => {
    const who = rivalWho(n, meta);
    return [
      { who: 'narr', text: '지부로 가는 길목의 맹 분타. 불길이 번지는 서고에서, 붉은 머리끈의 여인이 고개를 든다.' },
      { who, text: '사파 연합? 금고는 저쪽이야. 여긴 종이밖에 없어. 방해하지 말고 가.' },
      ...(foughtRival(meta)
        ? [
          think('(연화. 마교 서열전의 그 곡도가, 사파의 길에선 맹 분타 서고에 있다.)'),
          { who, text: '…잠깐. 너, 손 쓰는 게 낯이 익어. 왜 이렇게 거슬리지.' },
        ]
        : n >= 2
          ? [think('(연화. 이번 생에도 혈영대의 서찰을 쫓고 있군.)')]
          : [think('(마교 냄새가 나는 여자다. 맹 분타 서고에서 무얼 찾는 거지?)')]),
    ];
  },
  // 사파 3구역 · 불길 속의 흰 옷 (같은 분타)
  soohaHall: (n, meta) => {
    const who = soohaWho(meta);
    return [
      { who: 'narr', text: '분타 마당에 불똥이 비처럼 떨어진다. 졸개들 너머로 흰 옷이 보인다.' },
      { who, text: '다친 사람은 건드리지 마시오. 칼을 쓸 거면 나한테 쓰시오.' },
      { who: 'gangBro', text: '형님, 저기 흰 옷이 하나 더 있는뎁쇼. 저건 우리 편입니까, 저쪽 편입니까?' },
      who === 'soohaNamed'
        ? think('(진소하. 그날 밤 그 자리에 앉을 사람이다. 여기서 죽게 둘 순 없다.)')
        : think('(그날 밤 뒷문으로 빠져나가던 그 흰 옷이다. 여기서 죽게 둘 순 없다.)'),
      ...(n >= 4 ? [{ who, text: '…또 당신이오? 아니, 처음 보는 얼굴인데. 왜 "또"라는 말이 먼저 나오지.' }] : []),
    ];
  },
  // 마교 2구역 · 행렬 끝의 붉은 끈 (이번 생 서열전에서 꺾은 뒤 — 나를 아는 연화)
  rivalRiver: (n) => [
    { who: 'narr', text: '총단을 나선 첫 야영지. 모닥불 곁에서 붉은 머리끈의 연화가 곡도를 닦고 있다.' },
    { who: 'rival', text: '뭘 봐. 서열 1위가 됐으면 앞에 서 있어. 난 네가 어디까지 가나 보려고 따라온 거야.' },
    think('(서열을 잃고도 기가 하나도 안 죽었군.)'),
    ...(n >= 3 ? [{ who: 'rival', text: '…이상하지. 너한테 진 게 처음이 아닌 것 같아. 기분 나쁘게.' }] : []),
  ],
  // 마교 2구역 · 포로 우리의 흰 옷
  soohaCaptive: (n, meta) => {
    const who = soohaWho(meta);
    return [
      { who: 'narr', text: '진영 뒤 포로 우리. 횃불 아래, 흰 옷에 피가 번진 사내가 기둥에 묶여 있다.' },
      { who: 'cultHerald', text: '맹의 순찰사입니다. 품을 다 뒤졌는데 패 하나 말고는 아무것도 없더군요.' },
      { who: 'cultHerald', text: '날이 밝으면 혈공 장로님께 넘깁니다. 피가 맑아 보인다고 좋아하시겠지요.' },
      who === 'soohaNamed'
        ? think('(진소하다. 품이 비었다고? …그날 밤 감싸 쥐던 그 서찰은 어디 숨겼지.)')
        : think('(그날 밤 뒷문으로 빠져나가던 흰 옷이다. 장로의 단지에 들어가게 둘 순 없다.)'),
      ...(n >= 4 ? [{ who, text: '…마교에 아는 얼굴이 있을 리 없는데. 우리, 어디서 본 적 있소?' }] : []),
    ];
  },
};

// run: 이번 판 (같은 판에서 본 장면에 따라 갈리는 대사 — 12단계)
export function npcIntro(npc, n, meta, run = null) {
  if (DATED_INTRO[npc]) return DATED_INTRO[npc](n, meta, run); // 11단계 날짜 사건
  if (BOND_INTRO[npc]) return BOND_INTRO[npc](n, meta, run); // 12단계 인연 장면
  if (npc === 'juno') {
    // 1: 의심 → 2: 술 얘기를 슬쩍 → 3+: 고백 (백일취 단서를 얻기 전엔 자기 과거까지만)
    if (n === 1) {
      return [
        { who: 'narr', text: '술독 옆에, 낯익은 노인이 드러누워 있다.' },
        { who: 'me', text: '(…객잔의 그 노인이다. 백 일 전인데 왜 여기에?)', thought: true },
        { who: 'juno', text: '(딸꾹) 응? 자네… 어디서 본 것 같은데… 꿈에서였나?' },
        { who: 'me', text: '…흰 옷은 비 오는 날 입지 말라고 하셨죠.' },
        { who: 'juno', text: '내가? 허허, 좋은 말을 했구먼. 근데 오늘은 해가 쨍쨍한데?' },
      ];
    }
    if (n === 2) {
      return [
        { who: 'juno', text: '처음 보는 얼굴인데 이상하지, 자네만 보면 술이 확 깨는 기분이야.' },
        { who: 'juno', text: '(킁킁) …그리고 자네한테선 술 냄새가 나. 오래 묵힌 놈으로, 딱 한 잔.' },
        { who: 'me', text: '…마신 적 없습니다. 오늘은.' },
        { who: 'juno', text: '오늘은, 이라. 허허. 앉게, 앉아. 한 번 크게 데인 얼굴이구먼.' },
      ];
    }
    if (!meta.clues.includes('wine')) {
      return [
        { who: 'narr', text: '노인이 웬일로 호리병을 내려놓았다. 눈빛이 맑다.' },
        { who: 'juno', text: '자네, 몇 번째 아침인지 세다가 그만뒀지? 나도 그랬네.' },
        { who: 'me', text: '…노인장도?' },
        { who: 'juno', text: '아주 오래전 일이야. 같은 백 일을, 같은 원한을 안고 몇 번이고 살았지.' },
        { who: 'juno', text: '"백 일"이란 숫자가 어디서 또 나오는지 알게 되면, 그때 물어보게. (딸꾹)' },
      ];
    }
    const pool = [
      [
        { who: 'juno', text: '(딸꾹) 왔나. 원한은 좀 덜었나? …얼굴 보니 아직이구먼.' },
        { who: 'me', text: '(백일취. 이 노인이 따른 한 잔에서 이 모든 아침이 시작됐다.)', thought: true },
      ],
      [
        { who: 'juno', text: '술은 원한을 먹고 익는다네. 자네 술은 아직 덜 익었어.' },
        { who: 'me', text: '…다 익으면 어떻게 됩니까.' },
        { who: 'juno', text: '깨지. 술이든, 꿈이든. 허허.' },
      ],
      [
        { who: 'juno', text: '(킁킁) 자네 냄새, 또 짙어졌군. 그사이 몇 번이나 죽었나.' },
        { who: 'me', text: '(기억할 리 없는데… 이 노인은 술 냄새로 그걸 안다.)', thought: true },
      ],
    ];
    return pool[n % pool.length];
  }
  if (npc === 'soohaCamp') {
    // n = 진소하를 만난 횟수 (비무대회·막사·산길 모두 셈). 만날수록 기시감
    if (n >= 3) {
      return [
        { who: 'narr', text: '토벌대 막사. 낯익은 흰 옷이 지도를 들여다보고 있다.' },
        { who: 'soohaNamed', text: '무림맹 순찰사 진소하라 하오. …이상하군. 처음 보는 얼굴인데, 목소리가 귀에 익소.' },
        ...(n >= 6
          ? [{ who: 'soohaNamed', text: '…비 오는 밤, 꿈에서 본 얼굴 같기도 하고.' }]
          : []),
        { who: 'me', text: '(진소하. 그날 밤, 내 대신 살아 나간 사내의 이름.)', thought: true },
      ];
    }
    return [
      { who: 'narr', text: '토벌대 막사. 낯익은 흰 옷이 지도를 들여다보고 있다.' },
      { who: 'me', text: '(그 사내다. 그날 밤 뒷문으로 빠져나가던.)', thought: true },
      { who: 'soohaNamed', text: '…어디서 본 얼굴 같소만. 무림맹 순찰사 진소하라 하오.' },
      { who: 'me', text: '(진소하. 드디어 이름을 알았다.)', thought: true },
    ];
  }
  if (npc === 'cultElder') {
    return [
      { who: 'narr', text: '총단 지하, 비린내가 진동하는 수련실. 늙은 장로가 핏빛 단지를 젓고 있다.' },
      { who: 'cultElder', text: '서열전을 기웃거리는 떠돌이로군. 혈공을 알고 싶나? 대가는 피다.' },
    ];
  }
  if (npc === 'bloodCamp') {
    return [
      { who: 'narr', text: '싸움의 함성이 멀어진 틈, 혈영대 막사에 불이 꺼져 있다.' },
      { who: 'me', text: '(대주의 탁자. 그날 밤의 명령이 여기 있을 것이다.)', thought: true },
    ];
  }
  if (npc === 'innkeeperDebt') {
    return [
      { who: 'narr', text: '자욱한 담배 연기 속, 낯익은 얼굴이 빚쟁이들에게 둘러싸여 있다.' },
      { who: 'me', text: '(청운객잔 주인… 그날 밤 객잔 문은 왜 잠겨 있었을까.)', thought: true },
      { who: 'innkeeper', text: '조, 조금만! 석 달만 기다려 주시오! 큰돈이 들어올 데가 있다니까!' },
    ];
  }
  if (npc === 'soohaAmbush') {
    return [
      { who: 'narr', text: '산길 아래로 무림맹 행렬이 지나간다. 녹림 무리가 숨을 죽이고 신호를 기다린다.' },
      (meta.met?.soohaNamed ?? 0) > 0
        ? { who: 'me', text: '(행렬 맨 앞의 흰 옷… 진소하다. 여기서 죽으면 그날 밤도 없다.)', thought: true }
        : { who: 'me', text: '(행렬 맨 앞의 흰 옷… 그날 밤의 그 사내다. 여기서 죽으면 그날 밤도 없다.)', thought: true },
      ...(n >= 3
        ? [
          { who: 'narr', text: '흰 옷의 사내가 문득 이쪽 숲을 돌아본다. 누가 있는 줄 안다는 듯이.' },
          { who: 'me', text: '(…설마. 기억할 리가 없다.)', thought: true },
        ]
        : []),
    ];
  }
  if (npc === 'junoGate') {
    if (meta.clues.includes('wine')) {
      return [
        { who: 'narr', text: '불타는 관문 뒤, 무너진 담벼락에 노인이 기대앉아 있다.' },
        { who: 'juno', text: '(딸꾹) 또 만났군. 이번 생은 꽤 멀리까지 왔어.' },
        { who: 'me', text: '백일취는 아직 깨지 않았습니다.' },
        { who: 'juno', text: '그건 술이 아니라 자네가 정하는 거야. 그날 밤 자네를 벤 칼 뒤에 누가 있었는지, 끝까지 알아냈나?' },
      ];
    }
    return [
      { who: 'narr', text: '불타는 관문 뒤, 무너진 담벼락에 노인이 기대앉아 있다.' },
      { who: 'juno', text: '(딸꾹) 또 만났군. 이번 생은 꽤 멀리까지 왔어.' },
      { who: 'me', text: '…이번 생이라고 하셨습니까.' },
      n >= 3
        ? { who: 'juno', text: '말했잖나, 나도 돌아 봤다고. 숫자 "백 일"이 어디서 또 나오는지, 아직 못 찾았나? (딸꾹)' }
        : { who: 'juno', text: '내가? 술김에 헛소리를 했나 보구먼. 허허.' },
    ];
  }
  if (npc === 'junoDen') {
    // 사파 1구역 도박장 뒷방. n = 주노를 만난 횟수 (정파 juno·junoGate 와 함께 셈)
    if (n === 1) {
      return [
        { who: 'narr', text: '도박장 뒷방. 술값 내기 판 한가운데, 낯익은 노인이 호리병을 끌어안고 있다.' },
        { who: 'me', text: '(청운객잔의 그 노인… 이런 노름판에서 뭘 하는 거지?)', thought: true },
        { who: 'juno', text: '(딸꾹) 거기 흰 옷. 낄 거면 앉고, 안 낄 거면 문 닫게. 바람 들어와.' },
        { who: 'juno', text: '…응? 자네, 낯이 익은데. 판돈 떼먹고 달아난 놈이었나?' },
        { who: 'me', text: '…처음 뵙습니다.' },
        { who: 'me', text: '(거짓말은 아니다. 이 노인이 나를 처음 볼 날은 백 일 뒤니까.)', thought: true },
      ];
    }
    if (n === 2) {
      return [
        { who: 'juno', text: '(킁킁) 이 방엔 싸구려 술 냄새뿐인데… 자네 쪽에서 좋은 냄새가 나.' },
        { who: 'juno', text: '오래 묵힌 놈이야. 딱 한 잔. 이런 노름판에서 맡을 냄새가 아닌데.' },
        { who: 'me', text: '…술은 안 합니다.' },
        { who: 'juno', text: '허허, 냄새는 패처럼 숨겨지지가 않아. 앉게, 한 판 하지.' },
      ];
    }
    if (!meta.clues.includes('wine')) {
      return [
        { who: 'narr', text: '노인이 주사위를 쥔 채 굴리지 않는다. 웬일로 눈빛이 맑다.' },
        { who: 'juno', text: '자네, 판이 끝날 때마다 처음으로 돌아가는 기분이지? 나도 그런 판을 오래 했네.' },
        { who: 'me', text: '…노인장도?' },
        { who: 'juno', text: '같은 백 일을, 같은 원한을 쥐고 몇 번이고 다시 굴렸지. 몇 판째인지는 세다가 말았어.' },
        { who: 'juno', text: '판을 다시 짜고 싶으면, 그 판에 누가 돈 받고 끼었는지부터 알아 오게. (딸꾹)' },
      ];
    }
    const pool = [
      [
        { who: 'juno', text: '(딸꾹) 또 왔나. 이번 판은 끗발이 좀 서나? …냄새 보니 아직이구먼.' },
        { who: 'me', text: '(백일취. 이 노인이 따른 한 잔에서 시작된 판이다.)', thought: true },
      ],
      [
        { who: 'juno', text: '백일취는 정직한 노름이야. 판돈이 원한이거든.' },
        { who: 'me', text: '…다 잃어야 끝난다는 말입니까.' },
        { who: 'juno', text: '다 털어야 이기는 판이지. 허허, 세상에 이런 노름이 또 없어.' },
      ],
      [
        { who: 'juno', text: '(킁킁) 냄새가 꽤 짙구먼. 그사이 판을 몇 번이나 엎었나.' },
        { who: 'me', text: '(이 노인은 지난 판을 기억하지 못한다. 냄새로 셀 뿐이다.)', thought: true },
      ],
    ];
    return pool[n % pool.length];
  }
  if (npc === 'junoInn') {
    // 마교 2구역 중원 길목 주막. n = 주노를 만난 횟수 (정파 juno·junoGate 와 함께 셈)
    if (n === 1) {
      return [
        { who: 'narr', text: '길목의 허름한 주막. 마교 복색을 보자 손님들이 하나둘 자리를 뜬다.\n구석에서 호리병을 베고 자는 노인 하나만 빼고.' },
        { who: 'me', text: '(객잔의 그 노인… 마교 사람 앞에서 태평하게 낮잠이라니.)', thought: true },
        { who: 'juno', text: '(딸꾹) …시끄럽구먼. 마교든 정파든, 주막에선 술값만 내면 다 손님이야.' },
        { who: 'juno', text: '응? 자네 얼굴… 어느 술독에 비친 걸 본 것 같은데.' },
        { who: 'me', text: '…잘못 보셨습니다.' },
      ];
    }
    if (n === 2) {
      return [
        { who: 'juno', text: '(킁킁) 이 피비린내 속에서… 술 냄새가 나는구먼. 자네한테서.' },
        { who: 'juno', text: '마교 놈들 냄새는 아니야. 오래 묵힌 술, 딱 한 잔 분량이지.' },
        { who: 'me', text: '…피 냄새를 잘못 맡으신 겁니다.' },
        { who: 'juno', text: '피는 금방 마르지. 이건 안 말라. 허허, 앉게.' },
      ];
    }
    if (!meta.clues.includes('wine')) {
      return [
        { who: 'narr', text: '노인이 주막 문밖, 길을 지나는 마교 무리를 오래 바라본다.' },
        { who: 'juno', text: '칼 든 무리를 보면 생각나는 게 있지. 나도 같은 백 일을 몇 번이고 걸었네.' },
        { who: 'me', text: '…노인장도 돌아왔다는 겁니까.' },
        { who: 'juno', text: '아주 오래전에. 같은 길, 같은 원한, 같은 아침. 몇 번째인지는 세다가 말았지.' },
        { who: 'juno', text: '그날 밤 칼이 어디서 왔는지 알게 되면, 그때 물어보게. (딸꾹)' },
      ];
    }
    const pool = [
      [
        { who: 'juno', text: '(딸꾹) 마교 깃발 아래서도 냄새는 똑같구먼. 원한은 좀 덜었나?' },
        { who: 'me', text: '…아직입니다.' },
      ],
      [
        { who: 'juno', text: '주막 술은 하룻밤이면 깨. 자네 술은 원한이 다 빠져야 깨지.' },
        { who: 'me', text: '(백일취. 그날 밤 이 노인이 따른 한 잔.)', thought: true },
      ],
      [
        { who: 'juno', text: '(킁킁) 냄새가 짙게 익었구먼. 몇 번째 아침인가?' },
        { who: 'me', text: '…세다가 말았습니다.' },
        { who: 'juno', text: '허허, 그건 내 대사야.' },
      ],
    ];
    return pool[n % pool.length];
  }
  if (npc === 'sooha') {
    const deja = n >= 3; // 여러 번 스친 뒤로는 그쪽도 걸음을 멈춘다
    if (meta.clues.includes('envoy')) {
      return [
        { who: 'narr', text: '관중석 끝, 흰 옷의 사내가 서둘러 자리를 뜬다.' },
        { who: 'me', text: '(무림맹의 그 사내다. 이번 생에서도 아무것도 모르는 얼굴이군.)', thought: true },
        ...(deja
          ? [
            { who: 'sooha', text: '…실례지만, 우리 어디서 본 적 있소?' },
            { who: 'me', text: '(있지. 당신은 기억 못 하겠지만.)', thought: true },
          ]
          : []),
      ];
    }
    return [
      { who: 'narr', text: '관중석 끝, 흰 옷에 검을 찬 사내가 서둘러 자리를 뜬다.' },
      { who: 'me', text: '(흰 옷… 검… 그날 밤 뒷문으로 빠져나가던 그 사내?!)', thought: true },
      { who: 'sooha', text: deja ? '……우리, 어디서 본 적 있소?' : '……' },
      { who: 'narr', text: '눈이 마주치자, 사내는 품속의 무언가를 감싸 쥐고 몸을 돌렸다.' },
    ];
  }
  return [];
}

// ── 그날 밤 (12단계): 문턱을 넘은 인연이 함께하는 조각. allies = run.allies (startNight 에서 정해짐) ──
// giftKept = 복이의 금창약이 행낭에 들어갔는지 (run.bokiGift, 가득 찼으면 false)
// 진소하는 늘 'soohaNamed' — 뒤에 이어지는 ENDING·TRUE_BRIDGE 와 같은 이름. 이름을 모르는 판이면 스스로 밝힘
export function finaleLines(meta = {}, { allies = finaleAllies(meta), giftKept = true } = {}) {
  const has = (id) => allies.includes(id);
  const lines = [...FINAL_INTRO];
  const after = (pred, extra) => {
    const at = lines.findIndex(pred) + 1;
    if (at > 0) lines.splice(at, 0, ...extra);
  };
  // 복이: 국수를 내려놓으며 (문이 부서지기 전)
  if (has('boki')) {
    after((l) => l.who === 'me' && l.text.startsWith('…그래. 이번엔'), [
      { who: 'narr', text: '국수를 내려놓던 복이가, 그릇 밑으로 무언가를 슬쩍 밀어 넣었다.' },
      // giftKept: 행낭에 들어간 금창약 수 (옛 저장의 true 는 다 들어간 것)
      giftKept === true || giftKept >= 2
        ? { who: 'boki', text: '(소곤) 부엌에서 몰래 챙긴 금창약 두 개예요. 비밀이에요! 오늘따라 주인 어른 얼굴이 무서워서요. …손님 얼굴도요.' }
        : giftKept === 1
          ? { who: 'boki', text: '(소곤) 금창약 두 개 챙겼는데… 하나밖에 안 들어가네요? 나머지는 제가 잘 갖고 있을게요!' }
          : { who: 'boki', text: '(소곤) 금창약인데… 어, 짐이 꽉 찼네요? 그럼 국수라도 많이 드세요!' },
    ]);
  }
  // 진소하·연화: 귀면이 "둘 다 벤다" 한 뒤 (순서: 진소하 → 연화)
  const extra = [];
  if (has('sooha')) {
    const named = soohaWho(meta) === 'soohaNamed';
    extra.push(
      { who: 'narr', text: '뒷문 쪽으로 몸을 틀던 흰 옷의 사내가 걸음을 멈췄다. 그리고 돌아서서 검을 뽑았다.' },
      { who: named ? 'soohaNamed' : 'sooha', text: '…모르겠소. 오늘 밤 저 문으로 나가면, 평생 등이 시릴 것 같소.' },
      { who: named ? 'soohaNamed' : 'sooha', text: '흰 옷이 둘이면 칼도 둘이오. 등은 내가 맡겠소.' },
      ...(named ? [] : [{ who: 'soohaNamed', text: '무림맹 순찰사 진소하요. 통성명은 살아서 마저 합시다.' }]),
    );
  }
  if (has('yeonhwa')) {
    extra.push(
      { who: 'assassin', text: '대주님! 남쪽 고개로 오던 조가 소식이 끊겼습니다. 붉은 끈 맨 계집 하나가 길을 막았답니다!' },
      { who: 'gwimyeon', text: '…그 계집이 왜 거기에. 상관없다. 여기 있는 칼로 충분하다.' },
      think('(붉은 끈… 연화인가. 그 고개까지 와 줄 줄은 몰랐다.)'),
    );
  }
  after((l) => l.who === 'gwimyeon', extra);
  return lines;
}

// ── 편 없는 생 (맹세하지 않고 그날 밤까지, 17-C) ──
// 일반 엔딩 변주: ENDING 의 주노 「(딸꾹) 한 길만 걸어서는…」 줄을 이 줄로 바꿔 끼운다 (딸꾹 한 번, 힌트 유지)
export const ALONE_LINE = {
  who: 'juno',
  text: '(딸꾹) 깃발 하나 없이 여기까지 왔어? 홀로 선 칼은 무겁지. 그래도 한 길만 걸어선 안 보이는 대답이 있어.',
};
// 결말 조각 — 편 없는 생이고 인연 조각이 하나도 없을 때만 (「손도 없었다」와 인연 조각이 부딪치지 않게)
export const ALONE_FRAGMENT = {
  id: 'aloneDawn', title: '깃발 없는 새벽',
  lines: () => [
    narr('흐려지는 눈에 칼날만 보였다. 칼을 바칠 깃발도, 등을 받쳐 줄 손도 없었다.'),
    think('(어느 편에도 서지 않았다. 그래서 아무도 나를 묶지 못했다.)'),
    think('(…묶는 것이 없으니, 붙잡아 주는 것도 없었다.)'),
  ],
};

// ── 결말 조각 (12단계): 엔딩에 붙는 짧은 장면. 기록 화면 "모은 결말" ──
// 일반 엔딩은 "눈꺼풀이 무거워진다" 지문 뒤·"(누가 놈들을 보냈는지…)" 앞, 진엔딩은 "― 진엔딩 ―" 바로 앞 (withFragments)
const ENDING_FRAGMENTS = {
  // 일반 엔딩: 새벽에 다시 정신을 잃기 직전
  normal: {
    sooha: {
      id: 'soohaTogether', title: '등을 맡긴 밤',
      lines: () => [
        { who: 'narr', text: '무너지는 어깨를 누군가 받쳤다. 함께 칼을 뽑았던 흰 옷이었다.' },
        { who: 'soohaNamed', text: '정신 차리시오! 등을 맡긴 사람이 이렇게 쓰러지면 곤란하오.' },
        { who: 'soohaNamed', text: '…어째서인지, 당신 등을 지킨 게 오늘이 처음이 아닌 것 같소.' },
        think('(다음 생에도, 그 등을 믿어 보지.)'),
      ],
    },
    yeonhwa: {
      id: 'yeonhwaPromise', title: '붉은 끈의 약속',
      lines: () => [
        { who: 'narr', text: '흐려지는 문간에, 빗물을 털며 기대선 붉은 끈이 보였다.' },
        { who: 'rival', text: '남쪽 고개 놈들은 내가 돌려보냈어. 왜 그랬는지는 묻지 마. 나도 몰라.' },
        { who: 'rival', text: '대신 몸 추스르면 나랑 제대로 한 판 붙어. 도망가면 쫓아간다.' },
        { who: 'me', text: '…다음에.' },
        think('(그다음이 백 일 전이라는 게 문제지만.)'),
      ],
    },
    boki: {
      id: 'bokiNoodle', title: '식지 않은 국수',
      lines: () => [
        { who: 'boki', text: '손님? 손님! 주무시면 안 돼요, 국수 새로 말았단 말이에요!' },
        { who: 'narr', text: '국물 냄새가 멀어진다. 복이의 목소리도.' },
        think('(…또 못 먹는군.)'),
      ],
    },
    alone: ALONE_FRAGMENT, // 편 없는 생 (17-C) — FRAGMENT_ORDER 밖, endingFragments 가 따로 붙임
  },
  // 진엔딩: 처음 맞는 백 일 뒤의 아침
  true: {
    sooha: {
      id: 'soohaRoad', title: '함께 가는 길',
      lines: () => [
        { who: 'narr', text: '해가 오르자 진소하가 밀서를 품에 넣고 말고삐를 쥐었다.' },
        { who: 'soohaNamed', text: '맹으로 가오. 이 명단을 내밀려면, 그날 밤을 본 사람이 하나 더 있어야 하오.' },
        { who: 'soohaNamed', text: '같이 가 주겠소? 등을 맡길 사람을, 이제 와서 따로 찾고 싶지는 않소.' },
        { who: 'me', text: '…좋다. 이번엔 앞문으로 나가지.' },
      ],
    },
    yeonhwa: {
      id: 'yeonhwaTomorrow', title: '내일의 한 판',
      lines: () => [
        { who: 'narr', text: '남쪽 고갯길에서, 붉은 머리끈의 연화가 곡도를 어깨에 걸치고 내려왔다.' },
        { who: 'rival', text: '밤새 고개에서 혈영대랑 놀아 줬어. 대주 놈 쓰러뜨린 건 너지? 그럼 서찰 끝도 봤겠네.' },
        { who: 'me', text: '…봤다. 맹으로 간다.' },
        { who: 'rival', text: '흥, 그럼 그건 정파 놈들 몫이네. 넌 나랑 한 판 붙고.' },
        { who: 'me', text: '…내일.' },
        { who: 'rival', text: '내일? 무슨 대단한 약속이라도 하는 얼굴이네.' },
        think('(대단한 약속이다. 내일이 온다는 건.)'),
      ],
    },
    boki: {
      id: 'bokiMorning', title: '아침 국수',
      lines: () => [
        { who: 'boki', text: '손님, 아침이에요! 어젯밤 그릇은 싹 비우셨으니까, 아침은 곱빼기예요!' },
        { who: 'me', text: '…아침 국수는, 처음이군.' },
        think('(정말로, 처음이다.)'),
      ],
    },
  },
};
const FRAGMENT_ORDER = ['sooha', 'yeonhwa', 'boki'];

// kind: 'normal' | 'true'. run.allies (그 판의 그날 밤에 함께한 이들) 기준, 없으면 meta.bonds 문턱
export function endingFragments(kind, meta = {}, run = null) {
  const allies = run?.allies ?? finaleAllies(meta);
  const set = ENDING_FRAGMENTS[kind === 'true' ? 'true' : 'normal'];
  const frags = FRAGMENT_ORDER.filter((id) => allies.includes(id))
    .map((id) => ({ id: set[id].id, title: set[id].title, lines: set[id].lines(meta) }));
  // 편 없는 생 (중원 지도 판, 맹세 없이 그날 밤): 인연 조각이 하나도 없을 때만 「깃발 없는 새벽」
  if (kind !== 'true' && run?.mode === 'world' && !run.faction && !frags.length) {
    return [{ id: ALONE_FRAGMENT.id, title: ALONE_FRAGMENT.title, lines: ALONE_FRAGMENT.lines(meta) }];
  }
  return frags;
}

// 모은 결말 (기록 화면): 결말·결말 조각 id → 제목
export const ENDING_TITLES = {
  normal: '그날 밤을 넘기다',
  true: '백 일 뒤의 아침',
  ...Object.fromEntries(Object.values(ENDING_FRAGMENTS).flatMap((set) => Object.values(set).map((f) => [f.id, f.title]))),
};

// 엔딩 대사 + 결말 조각 (이음 문장 없음 — 대사 감수 S-DL-04·12)
// 일반: "눈꺼풀이 자꾸만 무거워진다" 지문 바로 뒤 → 그 뒤로 "(누가 놈들을 보냈는지…)" "…아직, 끝나지 않았다." 제목
// 진: 마지막 "― 진엔딩 · 백일회귀 ―" 줄 바로 앞. 자리를 못 찾으면 늘 마지막 줄(제목) 바로 앞
export function withFragments(base, kind, meta = {}, run = null) {
  const frags = endingFragments(kind, meta, run);
  if (!frags.length) return base;
  const lines = [...base];
  let at = lines.length - 1;
  if (kind !== 'true') {
    const eyes = lines.findIndex((l) => l.who === 'narr' && l.text.includes('눈꺼풀'));
    if (eyes >= 0) at = eyes + 1;
  }
  lines.splice(at, 0, ...frags.flatMap((f) => f.lines));
  return lines;
}

// ── 15·17단계 중원 지도 판 (17-C 대사: docs/story/drafts/draft-world-lines.md) ─────────────────────────
// ── 그믐 장면 (그믐날, 한 번씩) ──
// 그믐 = 그날의 밤: 12일 밤 첫째 · 41일 밤 둘째(2막) · 71일 밤 셋째(3막) · 100일 밤 넷째 = 그날 밤
// 편 열쇠: none(맹세 전) · orthodox · unorthodox · demonic. 12일에는 맹세할 수 없으므로 none 만
// 71일: 전선(61~90일)은 이미 열려 있다 → 그 편의 전선을 넘었는지(run.gatesDone)로 두 갈래
const FRONT_OF = { orthodox: 'frontNorth', unorthodox: 'frontAlliance', demonic: 'frontCamp' };
const frontDone = (run, f) => (run?.gatesDone ?? []).includes(FRONT_OF[f]);

export const ACT_LINES = {
  12: {
    none: (meta) => [
      narr('― 첫째 그믐 ―'),
      narr('오늘 밤은 달이 뜨지 않는다. 백 일 가운데 열이틀째.'),
      knows(meta, 'tryst')
        ? think('(그믐은 세 번 더 온다. 세 번째 그믐이 그날 밤이다.)')
        : think('(오늘이 첫 그믐. 백 일은 생각보다 빨리 간다.)'),
      think('(아직 어느 깃발 아래도 서지 않았다. 몸이 가벼운 지금, 배울 수 있는 건 다 배운다.)'),
    ],
  },
  41: {
    none: () => [
      narr('― 둘째 그믐 ―'),
      narr('산채 쪽에선 토벌의 북소리가, 서쪽 바위산에선 서열전의 징 소리가 들린다.'),
      think('(혼자 걷는 길은 가볍다. 열리는 문이 적을 뿐.)'),
      think('(맹이든 녹림이든 교든. 고를 거라면 지금이다.)'),
    ],
    orthodox: (meta, run) => [
      narr('― 둘째 그믐 ―'),
      narr('맹의 명부에 「무명」 두 글자가 한 줄 올랐다. 화산과 무당으로 가는 산길이 열려 있다.'),
      think('(명부의 한 줄. 맹 안에서 보면, 밖에서 안 보이던 것이 보이겠지.)'),
      // 밀명 장면(datedSoohaOrder)을 이번 생에 이미 봤으면 앞일처럼 말하지 않는다
      ...(knows(meta, 'tryst') && !(run?.seenEvents ?? []).includes('datedSoohaOrder')
        ? [think('(이 그믐이 지나면 흰 옷의 밀사에게 밀명이 닿는다. 다음다음 그믐, 청운객잔.)')]
        : []),
    ],
    unorthodox: (meta) => [
      narr('― 둘째 그믐 ―'),
      narr('산채 술자리가 사흘째 이어진다. 녹림의 새 식구에게 따라 주는 술은 독하고 싸다.'),
      think('(맹의 깃발 아래로는 이제 못 간다. 그늘이 다 내 길이 됐을 뿐이다.)'),
      ...(knows(meta, 'advance') ? [think('(며칠 뒤면 선금 수레가 산길을 지난다. 이번 생에도.)')] : []),
    ],
    demonic: (meta) => [
      narr('― 둘째 그믐 ―'),
      narr('총단의 등불이 하룻밤 사이 하나 늘었다. 새 서열 1위의 이름 칸은 비어 있다.'),
      { who: 'cultHerald', text: '서열 1위 칸이 언제까지 비어 있을 것 같으냐. 이름을 새기든, 피로 지우든 해라.' },
      knows(meta, 'mask')
        ? think('(정파의 문도, 녹림의 문도 닫혔다. 그날 밤의 가면이 나온 곳에서 끝을 본다.)')
        : think('(정파의 문도, 녹림의 문도 닫혔다. 이 피 냄새 속에서 길을 찾는다.)'),
    ],
  },
  71: {
    none: () => [
      narr('― 셋째 그믐 ―'),
      narr('북쪽 봉화가 열흘째 꺼지지 않는다. 맹 지부 담장 밑엔 낯선 무리가 모여든다.'),
      think('(깃발을 들지 않으면 들어갈 전선도 없다. 깃발 없는 칼은 어느 진영에서 봐도 남의 칼이다.)'),
      think('(남은 서른 날. 고르든 안 고르든, 갈 수 있는 데까지 간다.)'),
    ],
    orthodox: (meta, run) => frontDone(run, 'orthodox')
      ? [
        narr('― 셋째 그믐 ―'),
        narr('북쪽 관문의 봉화가 잦아들었다. 돌아온 맹의 칼들이 공을 다툰다.'),
        think('(공은 남들 몫이다. 남은 서른 날, 나는 그날 밤만 본다.)'),
      ]
      : [
        narr('― 셋째 그믐 ―'),
        narr('북쪽 관문의 봉화가 열흘째 꺼지지 않는다. 맹의 칼들이 하나둘 북으로 떠난다.'),
        think('(맹의 칼이 모두 북쪽을 볼 때, 누가 남쪽을 보는지 본다.)'),
        ...(knows(meta, 'leak') ? [think('(토벌대의 진로가 샜던 것처럼, 관문도 안에서 샐지 모른다.)')] : []),
      ],
    unorthodox: (meta, run) => frontDone(run, 'unorthodox')
      ? [
        narr('― 셋째 그믐 ―'),
        narr('산채마다 지부에서 끌어온 상자를 푸느라 시끄럽다.'),
        { who: 'gangBro', text: '형님! 형님 몫은 왜 안 챙기셨습니까?' },
        { who: 'me', text: '…챙길 건 챙겼다.' },
      ]
      : [
        narr('― 셋째 그믐 ―'),
        narr('산채마다 칼을 간다. 연합의 깃발이 무림맹 지부 쪽으로 기운 지 열흘째다.'),
        { who: 'gangBro', text: '형님, 맹 지부를 친답니다! 날만 잡으면 된대요!' },
        knows(meta, 'innkeeper')
          ? think('(졸개들은 지부의 돈을 본다. 나는 객잔 주인에게 간 돈이 어디서 나왔는지를 본다.)')
          : think('(졸개들은 지부의 돈을 본다. 나는 맹의 안쪽을 본다.)'),
      ],
    demonic: (meta, run) => frontDone(run, 'demonic')
      ? [
        narr('― 셋째 그믐 ―'),
        narr('총단 뒤편, 불탄 막사 자리에 재만 날린다. 그 일을 입에 올리는 자는 없다.'),
        think('(교는 조용하다. 너무 조용하다. 남은 서른 날, 등 뒤를 조심한다.)'),
      ]
      : [
        narr('― 셋째 그믐 ―'),
        narr('총단 뒤편 막사엔 오늘 밤도 불이 켜져 있다. 교주의 명을 받았다는 자는 아무도 없다.'),
        think('(교 안에 있으면서 교주의 명은 듣지 않는 칼. …저 막사부터 본다.)'),
        ...(knows(meta, 'sender') ? [think('(혈영대를 움직이는 건 교주가 아니다. 그 손이 저 안에 닿아 있다.)')] : []),
      ],
  },
};
export const ACT_LATE_LIMIT = 3; // 그믐날보다 3일 넘게 늦게 닿으면 장면을 건너뛴다
export function actLines(day, faction, meta = {}, run = null) {
  const set = ACT_LINES[day];
  if (!set) return [];
  return (set[faction ?? 'none'] ?? set.none)(meta, run);
}

// 비: 98일에 시작 → 100일 밤이 「사흘째」 (FINAL_INTRO·STORY.md 와 같음)
export const RAIN_DAY = 98;
export const RAIN_LINES = {
  start: [ // 98일
    narr('하늘이 낮게 내려앉더니, 굵은 빗방울이 떨어지기 시작했다.'),
    think('(…이 비다. 그날 밤까지 그치지 않는다.)'),
  ],
  late: [ // 99일에 처음 보는 경우 (100일은 worldNightfallLines 가 맡음)
    narr('어제부터 내린 비가 그치지 않는다. 길마다 진창이다.'),
    think('(…이 비다. 그날 밤까지 그치지 않는다.)'),
  ],
};

// 100일: 넷째 그믐 = 그날 밤. 어디에 있든 청운 마을로 (편 넷)
const NIGHTFALL_MIND = {
  none: '(깃발도 없이 백 일을 걸었다. 들고 가는 건 이 몸과 칼뿐이다.)',
  orthodox: '(맹의 칼로 백 일을 살았다. 오늘 밤만은 누구의 칼도 아니다.)',
  unorthodox: '(그늘에서 백 일. 이번엔 객잔 문이 잠기기 전에 간다.)',
  demonic: '(피 냄새 속에서 백 일을 버텼다. 오늘 밤은 빚을 받으러 간다.)',
};
export function worldNightfallLines(run = null) {
  return [
    narr('― 第 百 日 · 넷째 그믐 ―'),
    narr('비가 사흘째 그치지 않는다. 달 없는 하늘 아래, 모든 길이 청운으로 기운다.'),
    think(NIGHTFALL_MIND[run?.faction ?? 'none'] ?? NIGHTFALL_MIND.none),
    think('(준비가 됐든 안 됐든, 비는 그치지 않고 밤은 온다.)'),
  ];
}

// ── 장소에 처음 닿을 때 (이번 생 처음) — first: 처음 보는 곳 / known: 지난 생에 와 본 곳 ──
// 여인숙은 worldStartLines 가 씀 (첫날 아침). 이번 생에 다시 들르면 대사 없음
export const PLACE_LINES = {
  inn: {
    first: [
      narr('운봉 여인숙의 다락방. 창밖으로 산안개가 걷히고 있다.'),
      narr('뒤뜰에는 낡은 목인장 하나. 산길 아래로 성도와 흑도 거리로 갈리는 길이 보인다.'),
    ],
    known: [
      narr('…또 이 다락방. 삐걱거리는 계단 소리까지 그대로다.'),
      think('(목인장 왼팔은 이번에도 금이 가 있겠지. 세게 치면 부러진다.)'),
    ],
  },
  city: {
    first: [
      narr('성도. 장터 소리 너머로 비무대의 징이 울린다. 젊은 무인들이 날마다 겨루는 곳이다.'),
      think('(사람이 많으면 소문도 많다. 그날 밤에 닿는 실마리도 어딘가 섞여 있겠지.)'),
    ],
    known: [
      narr('성도 장터. 같은 자리에서 같은 장꾼이 같은 값을 부른다.'),
      think('(비무대회 접수는 열나흘째부터다. 그 전에 몸을 만들어 둔다.)'),
    ],
  },
  heukdo: {
    first: [
      narr('흑도 거리. 도박장 간판 아래로 주먹패들이 어깨를 부딪치며 지나간다.'),
      { who: 'gangBro', text: '어이, 흰 옷. 여긴 조광 맹주님 땅이다. 구경만 할 거면 통행세는 반값이다.' },
      think('(…구경에도 값을 매기는군.)'),
    ],
    known: [
      { who: 'gangBro', text: '어이, 흰 옷. 여긴 조광 맹주님 땅이다. 통행세―' },
      { who: 'me', text: '…알고 있다. 구경만 하면 반값이지.' },
      { who: 'gangBro', text: '…어, 어떻게 알았어?' },
    ],
  },
  village: {
    first: [
      narr('청운 마을. 객잔 처마 밑에선 장꾼들이 소금 짐을 푼다.'),
      think('(산길 끝, 불 켜진 객잔 하나. 그날 밤엔 빗발에 간판도 보이지 않았다.)'),
      think('(지금은 그냥 조용한 마을이다.)'),
    ],
    known: [
      narr('청운 마을. 객잔 간판은 이번에도 한쪽으로 기울어 있다.'),
      think('(몇 번을 와도 낯설다. 살아서, 해가 떠 있을 때 보는 이 거리는.)'),
    ],
  },
  bandit: {
    first: [
      narr('녹림 산채로 오르는 길. 산 아래엔 토벌대가 진을 쳤고, 목책 위엔 산적들이 침을 뱉는다.'),
      think('(토벌대에 끼면 맹의 칼, 목책을 넘으면 녹림의 칼. 어느 쪽이든 돌아설 수는 없다.)'),
    ],
    known: [
      narr('토벌대의 깃발과 산채의 목책. 이번 생에도 같은 거리를 두고 마주 서 있다.'),
      think('(지난 생엔 어느 문을 두드렸더라. 이번엔 어느 쪽인가.)'),
    ],
  },
  huashan: {
    first: [
      narr('화산. 바위틈마다 매화가 피고, 벼랑에 박은 잔도가 구름 속으로 사라진다.'),
      think('(발 디딜 곳이 손바닥만 하다. …떨어져 죽으면 그것도 회귀인가.)'),
      think('(시험해 볼 생각은 없다.)'),
    ],
    known: [
      narr('매화 향과 잔도의 바람. 몸이 먼저 기억해서, 발끝이 벼랑 쪽 판자를 피한다.'),
      think('(셋째 판자는 썩었다. 이번에도.)'),
    ],
  },
  cult: {
    first: [
      narr('서쪽 끝 붉은 바위산. 바람에 쇠 냄새가 섞이고, 바위마다 핏빛 등불이 걸렸다.'),
      { who: 'cultHerald', text: '길 잃은 떠돌이냐, 서열전에 목숨 걸러 온 자냐. 어느 쪽이든 문 안은 같다.' },
      think('(…돌아갈 문은 없다는 소리군.)'),
    ],
    known: [
      narr('붉은 바위산의 총단. 등불 아래 늘어선 얼굴들이 지난 생과 하나도 다르지 않다.'),
      think('(이 피 냄새는 몇 번을 맡아도 익숙해지지 않는다.)'),
    ],
  },
  alliance: {
    first: [
      narr('무림맹 동쪽 지부. 토벌대와 순찰대가 쉴 새 없이 드나든다.'),
      think('(정파의 한복판이다. 여기선 칼 찬 떠돌이가 오히려 눈에 띈다.)'),
    ],
    known: [
      narr('맹 지부의 대문. 문지기는 이번에도 명부부터 들이민다.'),
      think('(이름 칸은 이번에도 비워 둔다. 적을 이름이 없으니.)'),
    ],
  },
  northPass: {
    first: [
      narr('북쪽 관문. 불탄 성벽 위로 붉은 깃발이 오르내리고, 화살이 비처럼 오간다.'),
      think('(여기서 죽으면, 이번 생의 그날 밤도 없다.)'),
    ],
    known: [
      narr('불탄 성벽. 몇 번을 와도 같은 자리에 같은 깃대가 꺾여 있다.'),
      think('(…바뀌는 건 나뿐이다.)'),
    ],
  },
  wineshop: {
    first: [
      narr('산길 어귀의 허름한 주막. 낭인들이 칼집으로 탁자를 두드리며 술값을 다툰다.'),
      think('(술값 대신 칼이라. 돈 없는 떠돌이한텐 괜찮은 셈법이다.)'),
    ],
    known: [
      narr('산길 주막. 문을 열자 시큼한 탁주 냄새가 먼저 맞는다.'),
      think('(구석 술독 곁에 노인이 있는지부터 본다. …버릇이 됐다.)'),
    ],
  },
  westStation: {
    first: [
      narr('버려진 서쪽 역참. 지붕은 내려앉았는데, 마당의 발자국은 이상하게 새것이다.'),
      think('(사람 안 사는 역참에 발자국이 이렇게 많을 리가.)'),
    ],
    known: [
      narr('서쪽 역참. 무너진 마구간 너머로 붉은 바위산이 보인다.'),
      think('(여기서부턴 길이 하나뿐이다. 총단까지 이틀.)'),
    ],
  },
  shaolin: {
    first: [
      narr('숭산 소림. 천 년 된 산문 돌계단에, 승복을 반쯤 풀어헤친 중이 드러누워 있다.'),
      think('(산문을 지키는 게 아니라 막고 있는 것 같은데.)'),
    ],
    known: [
      narr('소림 산문. 파계승은 이번에도 같은 계단에서 같은 자세로 졸고 있다.'),
      think('(돌아누울 때 왼발이 빈다. 기억해 둔 대로다.)'),
    ],
  },
  wudang: {
    first: [
      narr('무당산. 구름이 발밑으로 흐르고, 도관 마당에서 도사들이 느릿느릿 검을 돌린다.'),
      think('(저렇게 느린데 빈틈이 안 보인다. …이상한 동네다.)'),
    ],
    known: [
      narr('구름 위 도관. 종소리가 한 번 울리는 동안, 검 끝이 한 바퀴 돈다.'),
      think('(느린 검이 빠른 검을 이긴다. 지난 생엔 그 말을 몸으로 들었다.)'),
    ],
  },
  namgungHouse: {
    first: [
      narr('남궁세가. 높은 담 너머로 쇠 부딪는 소리가 끊이지 않는다.'),
      narr('문지기가 초청장을 두 번 읽고, 내 흰 옷을 세 번 훑었다.'),
      think('(…옷값은 초청장에 안 적혀 있을 텐데.)'),
    ],
    known: [
      narr('남궁세가 대문. 문지기의 눈길이 이번에도 초청장보다 옷자락에 오래 머문다.'),
      think('(이 집에선 칼보다 옷이 먼저 검사를 받는다.)'),
    ],
  },
  beggars: {
    first: [
      narr('성도 뒷골목 끝. 거지들이 볕 드는 담벼락을 따라 줄지어 누워 있다.'),
      narr('하나가 눈도 뜨지 않고 손바닥을 내민다. "나그네 양반, 엽전 한 닢에 소문 하나요."'),
      think('(눈을 감고도 나그네인 줄 안다. 개방은 개방이군.)'),
    ],
    known: [
      narr('개방 분타 담벼락. 거지들의 줄은 이번에도 볕을 따라 조금씩 옮겨 간다.'),
      think('(이 골목 소문은 성도 장터보다 하루 빠르다.)'),
    ],
  },
  haomunInn: {
    first: [
      narr('하오문 객잔. 손님은 술을 시키지 않고, 점원은 술 대신 쪽지를 나른다.'),
      think('(여기선 말 한마디에도 값이 붙는다. 입은 닫고 귀만 열자.)'),
    ],
    known: [
      narr('점원이 빈 탁자에 쪽지 한 장을 놓고 간다. 『처음 오신 손님, 첫 소문은 반값.』'),
      think('(…처음 아닌데. 그걸 알면 값을 더 받겠지.)'),
    ],
  },
  snakePass: {
    first: [
      narr('남쪽 길목. 풀숲이 사람 키만큼 자랐고, 바위마다 뱀 허물이 걸려 있다.'),
      think('(숨 쉴 때마다 혀끝이 저리다. 독사방 길목답군.)'),
    ],
    known: [
      narr('독사방 길목. 달큰한 풀 냄새가 먼저 코를 찌른다.'),
      think('(이 냄새부터가 독이다. 해독산은 챙겼던가.)'),
    ],
  },
  tang: {
    first: [
      narr('사천당가. 담장 위 기와마다 바늘구멍 같은 틈이 나 있다.'),
      think('(저 틈마다 뭐가 날아올지 생각하면, 걸음이 저절로 느려진다.)'),
    ],
    known: [
      narr('당가의 담장. 기와 틈을 세다 말고 그만둔다.'),
      think('(지난번엔 세다가 손등에 하나 맞았다. 세지 말자.)'),
    ],
  },
  valley: {
    first: [
      narr('독곡. 골짜기 바닥에 푸른 안개가 고여, 무릎 아래가 보이지 않는다.'),
      think('(발밑에 뭐가 있는지 모르는 땅에서 손을 단련한다니. 제정신들이 아니군.)'),
    ],
    known: [
      narr('독곡의 안개. 이번에도 정강이까지 차올라 있다.'),
      think('(안개가 무릎을 넘는 날엔 수련을 쉰다. 지난 생에 배운 것이다.)'),
    ],
  },
  diancang: {
    first: [
      narr('먼 남쪽, 점창산. 바람이 거세서 나뭇잎이 땅에 닿기 전에 흩어진다.'),
      think('(이 바람보다 빠른 검이라니. 말이 되는 소린가.)'),
    ],
    known: [
      narr('점창의 바람. 몇 생을 걸어 닿아도, 이 바람은 늘 나보다 먼저 와 있다.'),
      think('(이번엔 저 바람에 칼끝이라도 닿게 해 보자.)'),
    ],
  },
};
// 이번 생에 처음 닿았을 때만 (run.placesSeen 에 없을 때). 지난 생에 와 봤으면 known
export function placeLines(id, run) {
  const set = PLACE_LINES[id];
  if (!set) return [];
  return (run?.knownPlaces ?? []).includes(id) ? set.known : set.first;
}

// 첫날 아침 (회귀 직후 wakeLines 다음)
export function worldStartLines(meta) {
  const first = (meta.worldRuns ?? 0) <= 1;
  return [
    narr('― 第 一 日 ―'),
    ...(first ? PLACE_LINES.inn.first : PLACE_LINES.inn.known),
    first
      ? think('(백 일. 그날 밤까지 남은 날이다. 닥치는 대로 버티지 말고, 배울 곳에서 배운다.)')
      : think('(어디서 무엇을 익힐지, 이번 백 일은 그것부터 정한다.)'),
  ];
}

// 청운 마을 둘러보기 (10~22일, 대화만). 같은 방문의 PLACE_LINES.village 뒤에 나와도 겹치지 않게
export function villageLines(run) {
  return [
    narr('객잔 마당. 점소이가 물동이를 이고 뛰어다니며 혼자 떠든다.'),
    { who: 'boki', text: '어서 오세요, 손님! 국수는 저녁부터예요. 지금은 면 미는 중이라서요!' },
    think(`(${100 - run.day}일 뒤, 이 마당이 피로 젖는다. 지금은 아무도 모른다.)`),
    think('(앞문과 쪽문, 부엌으로 난 뒷길. 눈에 새겨 둔다.)'),
  ];
}

// ── 관문 대사: start(처음 들어설 때) · known(지난 생에 넘어 본 관문 — 지름길 한 줄) · done(다 넘었을 때) ──
// start·done 은 배열이거나 (meta, run) => 배열
// 18-A 숨은 스승 (src/core/regress.js MASTERS): meet = 처음 생 우연히 만남(뒤에 받기·사양), visit = 알고 찾아감, done = 특별 수련 뒤
export const MASTER_LINES = {
  hyegwang: {
    meet: [
      narr('주막 구석에서 승복을 풀어 헤친 중 하나가 술잔을 기울인다.'),
      { who: 'masterMonk', text: '빈승은 혜광이오. 젊은이, 뼈는 쓸 만한데 숨이 짧구려.' },
      { who: 'masterMonk', text: '마침 심심하던 참이오. 사흘쯤 굴려 주겠소. 싫으면 말고. 빈승은 어차피 게으르니.' },
    ],
    visit: [
      narr('주막 구석 그 자리. 승복을 풀어 헤친 혜광이 오늘도 술잔을 기울인다.'),
      think('(이 무렵 이 중은 여기서 술을 마신다. 지난 생에 사흘 동안 뼈를 굴려 줬다.)'),
      { who: 'masterMonk', text: '처음 보는 얼굴인데 빈승 술버릇을 아는 눈이오. 좋소, 굴려 드리지.' },
    ],
    done: [narr('사흘 내내 구르고 버티고 숨을 골랐다. 뼈마디가 단단해지고 숨이 길어졌다.')],
  },
  ronin: {
    meet: [
      narr('역참 마구간 옆, 낡은 삿갓을 쓴 낭인이 말없이 칼을 닦는다.'),
      { who: 'masterRonin', text: '…발이 무겁군. 칼 쥔 손보다 발이 먼저 죽는다.' },
      { who: 'masterRonin', text: '사흘. 내 칼을 받아 내면 발이 가벼워진다. 할 텐가.' },
    ],
    visit: [
      narr('역참 마구간 옆. 삿갓 쓴 낭인이 그때처럼 칼을 닦고 있다.'),
      think('(사흘 동안 저 칼을 받아 냈다. 이번엔 첫날부터 발을 먼저 뺀다.)'),
      { who: 'masterRonin', text: '…처음부터 발이 빠르군. 누구한테 배웠나. 됐다, 시작하지.' },
    ],
    done: [narr('사흘 동안 칼을 받아 냈다. 팔에 힘이 붙고 발이 먼저 움직인다.')],
  },
  beggar: {
    meet: [
      narr('개방 분타 담벼락 아래, 누더기 노인이 졸다 말고 한쪽 눈을 뜬다.'),
      { who: 'masterBeggar', text: '어허, 숨을 그렇게 쉬어서야 밥 한 술도 못 삭이겠네.' },
      { who: 'masterBeggar', text: '마침 심심하던 참이네. 사흘 동안 숨 쉬는 법이랑 보는 법을 일러 주지.' },
    ],
    visit: [
      narr('개방 분타 담벼락 아래. 누더기 노인이 같은 자리에서 졸고 있다.'),
      think('(이 노인은 고기만두 냄새에 눈을 뜬다. 오는 길에 하나 사 왔다.)'),
      { who: 'masterBeggar', text: '허, 고기만두를 알고 사 왔어? 거지 입맛을 아는 놈은 오랜만이네.' },
    ],
    done: [narr('사흘 동안 숨을 고르고 저잣거리를 지켜봤다. 단전이 따뜻하고 눈이 밝아졌다.')],
  },
  tangChul: {
    meet: [
      narr('독사방 길목의 바위 위, 검푸른 손을 한 사내가 뱀 껍질을 벗기고 있다.'),
      { who: 'poisonKing', text: '독 냄새를 맡고도 도망을 안 가? 몸은 무른데 배짱은 쓸 만하군.' },
      { who: 'poisonKing', text: '사흘만 내 독무 속에서 굴러 봐라. 살아남으면 몸이 기억한다.' },
    ],
    visit: [
      narr('독사방 길목의 그 바위. 당철이 뱀 껍질을 벗기다 고개를 든다.'),
      think('(사흘 동안 저 독무 속을 굴렀다. 숨을 반 박자 늦게 들이쉬면 버틴다.)'),
      { who: 'poisonKing', text: '…독무에서 숨 고르는 법을 어디서 배웠지? 흥, 재미있군. 따라와라.' },
    ],
    done: [narr('사흘 동안 독무 속을 굴렀다. 몸이 가벼워지고 살갗이 독에 덜 놀란다.')],
  },
};
// 우연히 만난 제안을 사양할 때
export const MASTER_DECLINE = [think('(지금은 갈 길이 바쁘다. …이 사람이 이 무렵 여기 있다는 것만은 기억해 두자.)')];

export function masterLines(id, kind) {
  return MASTER_LINES[id]?.[kind] ?? [];
}

export const GATE_LINES = {
  tourney: {
    start: [
      narr('성도 비무대. 이름을 알리려는 후기지수들이 접수대 앞에 줄을 섰다.'),
      { who: 'clerk', text: '다음! 이름과 소속은?' },
      { who: 'me', text: '…없다. 그냥 떠돌이다.' },
      { who: 'clerk', text: '(한숨) "무명 소속 무명씨"라고 적겠소. 다음!' },
    ],
    known: think('(예선 상대들의 버릇은 다 안다. 본선부터가 진짜다.)'),
    done: [
      narr('결승 비무대에 징이 세 번 울렸다. 이름 없는 우승자에게 박수가 머뭇거리다 쏟아진다.'),
      { who: 'clerk', text: '우승자 무명씨… 남궁세가에서 초청장이 왔소. 이름 칸이 비었는데 괜찮겠소?' },
      { who: 'me', text: '…괜찮다.' },
    ],
  },
  banditRaid: {
    start: [
      narr('산 아래 무림맹 토벌대의 진. 깃발마다 「討」 자가 펄럭인다.'),
      { who: 'officer', text: '이름 없는 칼이라도 좋다. 산채 목책을 넘는 자는 맹이 거둔다.' },
      think('(산채를 치고 나면 맹의 사람이다. 한번 고른 깃발은 이번 생에 다시 못 바꾼다.)'),
    ],
    known: think('(행동대장의 칼 두 자루는 길목에서 따돌린다. 곧장 꼭대기로 간다.)'),
    done: [
      narr('녹림의 깃발이 내려가고 맹의 깃발이 올라갔다. 토벌대장이 명부를 펼친다.'),
      { who: 'officer', text: '오늘부터 맹의 칼이다. 이름은?' },
      { who: 'me', text: '…무명.' },
      { who: 'officer', text: '맹엔 무명이 많지. 이름은 공으로 채워라.' },
      think('(이 깃발 아래에서 그날 밤을 본다. 산채 쪽으로 돌아설 길은 이제 없다.)'),
    ],
  },
  banditJoin: {
    start: [
      narr('산채 목책 앞. 칼자국투성이 문지기가 침을 뱉는다.'),
      { who: 'gangBro', text: '식구가 되고 싶으면 서열전이다. 지면 산 밑에 묻히고, 이기면 술이다.' },
      think('(녹림의 식구가 되면 사파의 사람이다. 맹의 문은 그날로 닫힌다.)'),
    ],
    known: think('(말단 서열전은 지난 생에 다 겪었다. 행동대장부터 상대한다.)'),
    done: (meta) => [
      narr('곽패가 도끼를 땅에 꽂고 술 사발을 내밀었다. 산채가 떠나갈 듯 함성이 터진다.'),
      { who: 'nokrimKing', text: '크하하! 피 섞은 술이다. 마시면 칠십이채가 네 등 뒤고, 맹이 네 원수다!' },
      { who: 'me', text: '…마시지.' },
      knows(meta, 'wine')
        ? think('(…술 한 잔 잘못 받았다가 백 일을 몇 번째 도는 몸인데.)')
        : think('(술맛이 쓰다. 그 밤의 한 잔만큼은 아니다.)'),
      think('(이제 맹의 깃발을 보면 칼부터 쥐어야 한다.)'),
    ],
  },
  cultTrial: {
    start: [
      narr('붉은 바위산 총단의 입구. 피 냄새가 바람에 섞여 온다.'),
      { who: 'cultHerald', text: '이름 없는 떠돌이가 서열전에 들겠다고? 죽어도 원망 말거라.' },
      think('(서열전을 넘으면 교의 사람이다. 정파로도 녹림으로도 돌아갈 길은 없다.)'),
    ],
    known: think('(말석의 칼들은 이미 겪어 봤다. 위쪽 서열부터 친다.)'),
    done: [
      narr('서열 1위의 비무대 위에 내가 섰다. 아래에서 젊은 고수들이 하나둘 무릎을 꿇는다.'),
      { who: 'cultHerald', text: '오늘부터 네 피는 교의 피다. 교를 등지면, 그 피를 돌려받는다.' },
      think('(…이 피 냄새가 내 냄새가 된다.)'),
    ],
  },
  frontNorth: {
    start: [
      narr('불탄 성벽. 붉은 깃발이 관문 너머에서 흔들린다.'),
      { who: 'officer', text: '맹의 칼들은 앞으로! 관문을 내주면 뒤에 성은 없다!' },
      think('(이 전선 뒤 어딘가에, 그날 밤으로 이어지는 실이 있다.)'),
    ],
    done: [
      narr('관문의 불길이 잦아들었다. 붉은 깃발이 하나씩 쓰러진다.'),
      think('(전선은 막았다. 이제 남은 건 청운으로 가는 길뿐이다.)'),
    ],
  },
  frontAlliance: {
    start: (meta) => [
      narr('밤. 연합의 무리가 지부 담장 아래 숨을 죽인다.'),
      { who: 'gangBro', text: '형님, 신호 떨어지면 저흰 금고부터입죠. 형님은요?' },
      { who: 'me', text: '…맹의 안쪽.' },
      knows(meta, 'innkeeper')
        ? think('(객잔 주인에게 간 돈의 끝이 맹 안에 있다면, 오늘 밤 그걸 본다.)')
        : think('(맹 안을 들여다볼 기회는 오늘 밤뿐이다.)'),
    ],
    done: [
      narr('지부 대청이 무너졌다. 불길 속에서 연합 졸개들이 상자를 끌어낸다.'),
      think('(다들 상자를 끌어낼 때, 나는 다른 것을 찾았다.)'),
    ],
  },
  frontCamp: {
    start: [
      narr('총단 뒤편, 교주의 명 없이 세운 막사. 경계가 지나치게 삼엄하다.'),
      think('(교주의 명도 없이 칼을 든 자들. 누가 저들을 부리는지 본다.)'),
    ],
    done: [
      narr('막사의 불이 꺼졌다. 빈 탁자 위로 재만 날린다.'),
      think('(이걸로 됐다. 남은 날은 그날 밤을 위해 쓴다.)'),
    ],
  },
  gangBoss: {
    start: [
      narr('도박장 이층으로 오르는 계단. 졸개들이 길을 막고 어깨를 편다.'),
      { who: 'gangBro', text: '맹주님 눈도장? 그거 받으려다 굴러떨어진 놈이 이 계단에만 백은 된다.' },
      think('(…백 하나 더 채우러 온 건 아니다.)'),
    ],
    done: [
      narr('조광이 피 섞인 침을 뱉고 곰방대를 다시 물었다. 금니가 웃는다.'),
      { who: 'gangLord', text: '크크, 마음에 든다. 하오문에 가서 내 이름을 대라. 문이 열릴 거다.' },
      think('(흑도의 눈도장. 뒷골목의 문이 하나 더 열렸다.)'),
    ],
  },
  shaolinPath: {
    start: [
      narr('소림 산문 돌계단. 파계승 혜광이 드러누운 채 한쪽 눈만 뜬다.'),
      { who: 'fallenMonk', text: '빈승은 계율을 버렸으니 시주를 막을 까닭도 없소. 다만 심심해서 막소.' },
      think('(…가장 귀찮은 까닭이다.)'),
    ],
    done: [
      { who: 'fallenMonk', text: '허허, 지나가시오. 빈승은 다시 낮잠이나 자야겠소.' },
      narr('산문 안쪽에서 목탁 소리가 한 번 울렸다. 문이 열렸다는 뜻이다.'),
      think('(천 년 된 문이 떠돌이 하나에 열렸다. 오래 살고 볼 일이다. …오래 산 적은 없지만.)'),
    ],
  },
  snakeGate: {
    start: [
      narr('독사방 길목. 풀숲 사이로 뱀 문신을 한 여인이 나른하게 웃는다.'),
      { who: 'snakeWoman', text: '곱게 생겼네. 독이 번지면 얼마나 곱게 물드는지 보고 싶었어.' },
      think('(…얼굴 걱정을 할 때가 아니다.)'),
    ],
    done: [
      narr('만독수 당철이 쓰러지자 여독사는 웃음을 거두고 풀숲으로 사라졌다.'),
      narr('독안개가 한 꺼풀 걷힌다.'),
      think('(남쪽 길이 열렸다. 당가든 독곡이든, 이제 문을 두드릴 수 있다.)'),
    ],
  },
  hwasanTest: {
    start: [
      narr('잔도 끝 연무장. 화산 이대제자 매향이 매화 가지를 검처럼 쥐고 기다린다.'),
      { who: 'hwasanElder', text: '화산에선 매화 한 송이 피는 동안 세 번 찌르지 못하면 검객이 아니오.' },
    ],
    done: [
      { who: 'hwasanElder', text: '…세 번이 아니라 네 번이었소. 인정하겠소. 매화림 연무장에 드시오.' },
      think('(꽃이 늦게 핀 건지, 내가 빨랐던 건지.)'),
    ],
  },
  wudangTest: {
    start: [
      narr('도관 마당. 철권문을 떠나 무당에 의탁한 교두 석무가 먼저 나선다.'),
      narr('장문제자 현진은 처마 밑에서 차를 따른다.'),
      { who: 'ironInstructor', text: '무당에 들려면 내 팔괘부터 지나라. 말은 그다음이다.' },
      { who: 'wudangElder', text: '천천히 하시오. 차가 식기 전에만 끝나면 되오.' },
    ],
    done: [
      { who: 'wudangElder', text: '차가 아직 따뜻하구려. 느린 검을 배울 자격이 있소.' },
      think('(서두르지 않았는데 이겼다. …이 동네는 정말 이상하다.)'),
    ],
  },
  allianceTest: {
    start: [
      narr('지부 뒤뜰 비영각. 순찰대장 한소가 소매를 걷으며 나온다.'),
      { who: 'patrolCaptain', text: '비영각 무공은 순찰대의 발이다. 내 발을 못 따라오면 배울 것도 없다.' },
    ],
    done: [
      { who: 'patrolCaptain', text: '…발이 빠르군. 순찰대에 들 생각은 없나? 순찰대 패 하나 내주지.' },
      think('(패는 사양한다. 새벽 점호가 따라올 테니.)'),
    ],
  },
  namgungTest: {
    start: [
      narr('남궁세가 연무장. 소가주 남궁호가 초청장을 손가락 끝으로 집어 든다.'),
      { who: 'namgungHeir', text: '비무대회 우승자라더니 옷부터 시골티가 나는군. 검도 그런지 보세.' },
    ],
    done: [
      { who: 'namgungHeir', text: '…옷은 그래도 검은 쓸 만하군그래. 세가의 연무장을 내주겠네.' },
      think('(옷 얘기는 끝까지 하는군.)'),
    ],
  },
  beggarTest: {
    start: [
      narr('분타 담벼락 밑. 개방 장로 취개가 타구봉으로 술병을 굴리며 앉아 있다.'),
      { who: 'beggarElder', text: '얼씨구, 깨끗한 놈이 왔네. 이 봉에 열 대 맞고 서 있으면 식구 해 주지.' },
    ],
    done: [
      { who: 'beggarElder', text: '끄윽, 열 대 맞고도 서 있네? 좋아, 거지 무공도 무공이다. 배워 가.' },
      think('(맞는 게 수련이라니. …몸은 확실히 단단해졌다.)'),
    ],
  },
  haomunTest: {
    start: [
      narr('하오문 객잔 이층. 정보상 쥐꼬리가 주판알을 튕기며 고개도 들지 않는다.'),
      { who: 'haomunBoss', text: '시험값은 공짜요, 날 잡기만 하면. 못 잡으면 댁의 소문을 팔아 받겠소.' },
    ],
    done: [
      { who: 'haomunBoss', text: '아이고, 잡혔소. …단골 명부에 올리겠소. 소문값도 단골 값으로 쳐 드리리다.' },
      think('(내 소문이 얼마에 팔리는지는 묻지 말자.)'),
    ],
  },
  tangTest: {
    start: [
      narr('당가 연무장. 당소가 손가락 사이에 바늘 셋을 끼운 채 서 있다.'),
      { who: 'tangHeir', text: '움직이지 마시오. 바늘이 어디로 갈지 나도 모르니.' },
    ],
    done: [
      { who: 'tangHeir', text: '…셋 다 피했소. 당가의 손끝을 보여 주겠소. 독은 빼고.' },
      think('(독은 빼고, 라는 말이 이렇게 반가울 줄이야.)'),
    ],
  },
  diancangTest: {
    start: [
      narr('점창산 바람 언덕. 쾌검수 사마령이 칼집에 손을 얹은 채 말이 없다.'),
      { who: 'diancangSword', text: '…말은 느리다. 검으로.' },
    ],
    done: [
      narr('바람 소리 사이로, 칼이 칼집에 들어가는 소리가 한 번 났다.'),
      { who: 'diancangSword', text: '…보였다. 네 검이.' },
      think('(한 마디도 안 했는데, 다 배운 기분이다.)'),
    ],
  },
  wineDuel: {
    start: [
      narr('주막 마당. 술값이 밀린 낭인 마철이 칼집으로 탁자를 두드린다.'),
      { who: 'ronin', text: '이긴 쪽이 술값을 낸다. …아니, 진 쪽이. 아무튼 칼부터 뽑아.' },
    ],
    done: [
      { who: 'ronin', text: '졌다, 졌어. 술값은… 다음 생에 갚지.' },
      think('(그 말, 나한테는 농담이 아니다.)'),
    ],
  },
};
// when: 'start' | 'done'. 지난 생에 넘어 본 관문이면 start 뒤에 known 한 줄
export function gateLines(id, meta = {}, run = null, when = 'start') {
  const g = GATE_LINES[id];
  if (!g) return [];
  const pick = (x) => (typeof x === 'function' ? x(meta, run) : x ?? []);
  if (when === 'done') return pick(g.done);
  const lines = [...pick(g.start)];
  if (g.known && (run?.knownGates ?? []).includes(id)) lines.push(g.known);
  return lines;
}

// ── 이번 생의 이름: 가장 높은 능력치 × 편 (같으면 STAT_KEYS 순서 앞쪽). 계열과 상관없게 무기 이름은 피함 ──
export const LIFE_TITLES = {
  body: { none: '맨몸의 바위', orthodox: '무너지지 않는 벽', unorthodox: '맞고도 웃는 자', demonic: '피를 삼키는 몸' },
  qi: { none: '고요한 우물', orthodox: '흐트러지지 않는 숨', unorthodox: '숨은 물길', demonic: '끓는 단전' },
  power: { none: '무거운 손의 떠돌이', orthodox: '산을 미는 힘', unorthodox: '골목의 쇠뭉치', demonic: '피로 벼린 팔' },
  agility: { none: '바람 같은 나그네', orthodox: '구름을 밟는 발', unorthodox: '지붕 위의 그림자', demonic: '핏빛 잔상' },
  insight: { none: '길에서 배운 자', orthodox: '한 수를 꿰뚫는 눈', unorthodox: '판을 읽는 눈', demonic: '마도를 들여다본 눈' },
};
export function lifeTitle(stats = {}, faction = null) {
  const keys = ['body', 'qi', 'power', 'agility', 'insight']; // stats.js STAT_KEYS 와 같은 순서
  const top = keys.reduce((a, k) => ((stats[k] ?? 10) > (stats[a] ?? 10) ? k : a), keys[0]);
  return LIFE_TITLES[top][faction ?? 'none'];
}
export function lifeTitleLine(stats, faction) {
  return narr(`― 이번 생의 이름 · ${lifeTitle(stats, faction)} ―`);
}

// 일반 엔딩 대사: 편 없는 생(중원 지도 판, 맹세 없음)은 주노 둘째 줄을 ALONE_LINE 으로 바꿔 끼움 (더하지 않음 — 딸꾹 두 번 방지)
export function endingLines(run = null) {
  if (run?.mode !== 'world' || run.faction) return ENDING;
  return ENDING.map((l) => (l.who === 'juno' && l.text.startsWith('(딸꾹) 한 길만') ? ALONE_LINE : l));
}
// 중원 지도 판 엔딩(일반·진): 마지막 제목 줄 바로 앞에 「― 이번 생의 이름 · ○○ ―」
export function withLifeTitle(lines, run = null) {
  if (run?.mode !== 'world' || !run.stats || !lines.length) return lines;
  return [...lines.slice(0, -1), lifeTitleLine(run.stats, run.faction), lines[lines.length - 1]];
}
// 엔딩 한 벌: 기본 대사 → 결말 조각 → 이번 생의 이름 (main.js 가 부름)
export function endingScene(kind, meta = {}, run = null) {
  const base = kind === 'true' ? trueEndingLines(meta.clues ?? []) : endingLines(run);
  return withLifeTitle(withFragments(base, kind === 'true' ? 'true' : 'normal', meta, run), run);
}

// 지도 위 이름 (위쪽 막대)
// 그날 밤 이름표 (applyZoneLook · 엔딩 다시 보기 — BUG-103)
export const NIGHT_ZONE_NAME = '청운객잔 · 그날 밤';

export function worldZoneName(placeName, day) {
  const act = day <= 41 ? '一幕' : day <= 71 ? '二幕' : '三幕';
  return `${act} · ${placeName}`;
}

