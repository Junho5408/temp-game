// 18-B 두목 고유 규칙 (docs/PLAN-13.md 13-C 를 중원 지도 판의 관문 두목에 맞춰 넣음)
// enemies.js 맨 끝에서 applyBossRules(ENEMIES, RULES) — 변형(nokrimRival·gangLordD·allianceElderD)은
// 수(pattern)를 원본과 함께 쓰므로 수 필드는 저절로 따라가고, 적 단위 필드는 따로 정한다.
// 수치는 처음 값이며 밸런스(18-C)에서 조정.

export function applyBossRules(ENEMIES, RULES) {
  const move = (id, name, stage = 'pattern') => {
    const list = stage === 'phase2' ? ENEMIES[id].phase2.pattern : ENEMIES[id].pattern;
    const m = list.find((a) => a.name === name);
    if (!m) throw new Error(`${id} 에 ${name} 수가 없음`);
    return m;
  };

  // 연무혁 (비무대회 결승) — 위장 균열: 1단계에서 한 턴 18 이상 피해 셋이면 정체를 드러내고(2단계) 굳음, 2단계 기세 없음
  RULES.maskSplit = {
    glyph: '僞', name: '위장 균열', max: 3, hint: 'fill', bigTurn: 18,
    desc: '1단계에서 한 턴에 18 이상 피해를 줄 때마다 금이 간다. 셋이면 정체를 드러내며(2단계) 한 차례 굳고, 2단계 기세를 받지 못한다',
    on: { bigTurn: 1 },
    full: { forcePhase2: true, stun: 1 },
    fullText: '위장이 벗겨졌다 — 준비도 없이 마공을 드러낸다',
  };
  ENEMIES.spy.rule = 'maskSplit';

  // 조광 (흑도 맹주) — 웃음이 멎을 때: 1단계에서 한 턴 20 이상 피해를 주면 파산도(필살)로. 마교 쪽 조광은 반격 자세에 초식을 넣어도
  const laugh = { name: '파산도 · 웃음이 멎다', damage: 18, charge: true, breakAt: 14 };
  ENEMIES.gangLord.reactMoves = { [laugh.name]: laugh };
  ENEMIES.gangLord.react = [{ when: { dmg: 20 }, to: laugh.name, allowCharge: true, capExempt: true, label: '20 피해 → 파산도', hint: 'avoid', text: '조광의 웃음이 멎었다 — 파산도!' }];
  ENEMIES.gangLord.phase2.react = [];
  ENEMIES.gangLordD.reactMoves = { [laugh.name]: laugh };
  ENEMIES.gangLordD.react = [
    ...ENEMIES.gangLord.react,
    { when: { intoCounter: 1 }, to: laugh.name, allowCharge: true, capExempt: true, label: '반격에 초식 → 파산도', hint: 'avoid', text: '조광의 웃음이 멎었다 — 파산도!' },
  ];

  // 연화 (마교 서열전 1위) — 손목이 먼저 알아: 지난 턴 가장 센 초식을 또 쓰면 받아침 (battle.js readsCards)
  RULES.readWrist = {
    glyph: '讀', name: '손목이 먼저 알아', max: 1, hint: 'avoid', display: true,
    desc: '지난 턴 가장 센 초식을 외운다. 그 카드를 또 쓰면 피해가 절반, 내가 3을 되받는다 (기본 무공·덱에 3장 이상인 카드는 외우지 않음)',
    on: {},
  };
  ENEMIES.rivalProdigy.readsCards = true;
  ENEMIES.rivalProdigy.rule = 'readWrist';

  // 곽패 (녹림 산채) — 길목의 덫: 산적들아! 마다 덫 2개, 심법·물품으로 걷고 초식은 밟아 5 피해. 사파 쪽은 함정 카드가 덫 둘을 걷음
  move('nokrimKing', '산적들아! · 기를 모은다').snares = 2;
  RULES.snare = {
    glyph: '阱', name: '길목의 덫', max: 1, hint: 'avoid', display: true,
    desc: '「산적들아!」마다 덫 2개. 심법·물품을 쓰면 하나씩 걷히고, 남은 덫은 초식을 쓸 때마다 밟혀 5 피해',
    on: {},
  };
  ENEMIES.nokrimKing.rule = 'snare';
  ENEMIES.nokrimRival.rule = 'snare';
  ENEMIES.nokrimRival.trapClears = 2;

  // 위극 (북쪽 관문 전선) — 피의 제단: 내가 맞을 때마다 혈지, 피를 마신다 회복 = 20 + 혈지×2, 그 차례 15 피해면 무산·혈지 0
  ENEMIES.bloodElder.bloodAltar = true;
  move('bloodElder', '피를 마신다', 'phase2').bloodHeal = 2;
  ENEMIES.bloodElder.phase2.foil = { move: '피를 마신다', dmg: 15, resetBloodMark: true, label: '15 피해 → 끊음', text: '피의 제단을 끊었다! 회복이 무산되고 혈지가 마른다' };
  RULES.bloodAltar = {
    glyph: '祭', name: '피의 제단', max: 1, hint: 'avoid', display: true,
    desc: '내가 맞을 때마다 혈지 +1. 2단계 「피를 마신다」의 회복 = 20 + 혈지×2. 그 차례에 15 이상 피해를 주면 무산되고 혈지가 0',
    on: {},
  };
  ENEMIES.bloodElder.rule = 'bloodAltar';

  // 우문혁 (무림맹 지부 습격) — 호신강기: 정기 회복마다 강기 15, 초식 피해만 먼저 깎음. 훔치면 흩어짐. 마교 쪽은 마기 초식이 두 배로 깎음
  move('allianceElder', '정기 회복').aegis = 15;
  RULES.aegis = {
    glyph: '罡', name: '호신강기', max: 1, hint: 'avoid', display: true,
    desc: '「정기 회복」마다 강기 15. 초식 피해만 먼저 깎고 암기·독·함정은 통과. 훔치기에 성공하면 흩어진다',
    on: {},
  };
  ENEMIES.allianceElder.rule = 'aegis';
  ENEMIES.allianceElderD.rule = 'aegis';
  ENEMIES.allianceElderD.magiBreaksAegis = true;

  // 귀면 (그날 밤) — 가면 금: 점혈 가득 +2·필살 파기 +2·치명 +1·반격 적중 +1(차례마다 한 번). 다섯이면 허초가 사라지고 굳으며 2단계 기세 -3
  RULES.maskCrack = {
    glyph: '裂', name: '가면 금', max: 5, hint: 'fill',
    desc: '점혈이 가득 차면 +2, 필살을 끊으면 +2, 치명 +1, 반격 적중 +1(차례마다 한 번). 다섯이면 가면이 깨져 허초가 사라지고 굳으며, 2단계 기세 -3',
    on: { pointFull: 2, break: 2, crit: 1, riposte: 1 },
    full: { removeTraits: ['feint'], stun: 1, p2StrengthDelta: -3 },
    fullText: '가면이 깨졌다 — 더는 수를 숨기지 못한다',
  };
  ENEMIES.gwimyeon.rule = 'maskCrack';

  // 백리현 (진엔딩) — 짜 둔 판: 초식 5장이면 (BUG-099: 4→5) 반격 자세, 턴 끝에 호신 10 이상이면 호신을 무시하는 흡정검. 먼저 채운 하나만
  const pierce = { name: '흡정검', damage: 14, pierceGuard: true };
  const stance = { name: '반격 자세', counter: 6 }; // BUG-091: 패턴 쪽과 같이 6 (BUG-075 결정)
  ENEMIES.baekri.reactMoves = { 흡정검: pierce, '반격 자세': stance };
  ENEMIES.baekri.react = [
    { when: { attacks: 5 }, to: '반격 자세', label: '초식 5장 → 반격 자세', hint: 'avoid', text: '「짜 둔 판이다」 — 백리현이 검을 거둔다 (다음 턴 반격)' },
    { when: { guardGte: 10 }, to: '흡정검', capExempt: true, label: '호신 10↑ → 흡정검', hint: 'avoid', text: '「막을 줄 알았다」 — 호신을 꿰뚫는 흡정검' },
  ];
  move('baekri', '흡정검', 'phase2').pierceGuard = true;
}
