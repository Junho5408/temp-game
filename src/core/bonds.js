// 12단계 인연: 생을 넘어 쌓이는 점수 (회귀 기록 meta.bonds). 이야기 기연의 선택이 그 인물과의 인연을 쌓고,
// 문턱을 넘으면 그날 밤이 달라짐 (진소하가 함께 싸움 · 복이가 금창약 · 연화가 혈영대를 막음)
export const BOND_IDS = ['sooha', 'yeonhwa', 'boki'];
export const BOND_THRESHOLD = { sooha: 3, yeonhwa: 2, boki: 2 };
export const BOND_NAMES = { sooha: '진소하', yeonhwa: '연화', boki: '복이' };

// 그날 밤 효과 (startNight 가 encounter·행낭에 반영)
export const FINALE_EFFECT = {
  sooha: { bossHp: 0.88 }, // 함께 싸움 → 귀면 체력 ×0.88 (BUG-101: 0.85 → 0.88)
  boki: { items: ['geumchang', 'geumchang'] }, // 부엌에서 몰래 금창약 둘 (BUG-101: 하나 → 둘, 인연 셋의 무게를 비슷하게)
  yeonhwa: { phase2Strength: -2 }, // 혈영대 일부를 막아 귀면이 덜 달아오름
};

export function bondOf(meta, id) {
  const v = meta?.bonds?.[id];
  return Number.isInteger(v) && v > 0 ? v : 0;
}

// 문턱을 넘은 인물 (그날 밤 함께하는 이들)
export function finaleAllies(meta) {
  return BOND_IDS.filter((id) => bondOf(meta, id) >= BOND_THRESHOLD[id]);
}
