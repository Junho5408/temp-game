// 17-B 이야기 기연·날짜 사건을 중원 지도의 장소로 (docs/DESIGN-14.md 「이야기·단서·인연 배치」)
// 옛 판은 events.js 의 route·zone 으로 고르고, 중원 지도 판은 이 표의 장소·편·날짜로 고른다.
// place: 일어나는 곳들 / side: 이 편만 (null = 맹세 전 무소속도) — 없으면 누구나
// from·until: 이 날 사이 (날짜 사건은 events.js 의 dated 창을 그대로 씀)
// 그 장소에 닿거나 그곳에서 한 일을 마칠 때 조건이 맞으면 일어남 (run.js toMap)
export const WORLD_EVENTS = {
  // 주노: 여인숙·산길 주막 — 생마다 처음 만나는 곳, 두 번째는 흑도 뒷방, 마교 편은 주막에서
  juno: { place: ['inn', 'wineshop'], from: 3 },
  junoDen: { place: ['heukdo', 'haomunInn'], from: 20, side: [null, 'unorthodox'] },
  junoInn: { place: ['wineshop', 'westStation'], from: 41, side: ['demonic'] },
  junoGate: { place: ['northPass'], from: 61, side: ['orthodox'] },
  // 진소하: 비무대 → 녹림 토벌대 → 전선
  sooha: { place: ['city'], from: 8, until: 35 },
  soohaCamp: { place: ['bandit'], from: 15, side: [null, 'orthodox'] },
  soohaAmbush: { place: ['bandit', 'city'], from: 41, until: 70, side: ['unorthodox'] },
  soohaCaptive: { place: ['cult'], from: 45, side: ['demonic'] },
  soohaHall: { place: ['alliance'], from: 64, side: ['unorthodox'] },
  // 흑도·마교 쪽 인물
  innkeeperDebt: { place: ['heukdo'], from: 5, side: [null, 'unorthodox'] }, // 원래 사파 이야기 — 정파·마교에 맹세한 뒤엔 없음 (사용자 결정)
  cultElder: { place: ['cult'], from: 30, side: [null, 'demonic'] },
  // 복이: 청운 마을·길
  bokiRoad: { place: ['village', 'beggars'], from: 25 },
  // 연화: 서쪽 역참·총단·전선
  rivalRiver: { place: ['westStation'], from: 41, side: ['demonic'] },
  rivalGate: { place: ['northPass'], from: 62, side: ['orthodox'] },
  rivalHall: { place: ['alliance'], from: 62, side: ['unorthodox'] },
  // 날짜 사건 (창은 events.js dated)
  datedCraneGuest: { place: ['city'] },
  datedBokiErrand: { place: ['village'] },
  datedSoohaOrder: { place: ['alliance', 'bandit'], side: [null, 'orthodox'] }, // 밀명: 41~70 안 (「다음다음 그믐」이 100일)
  datedAdvanceCart: { place: ['heukdo', 'bandit'], side: [null, 'unorthodox'] },
  datedBloodDrill: { place: ['westStation', 'cult'], side: [null, 'demonic'] },
  datedScoutMap: { place: ['northPass'], side: ['orthodox'] },
  datedCraneLeaves: { place: ['alliance'], side: ['unorthodox'] },
  datedSoohaFront: { place: ['cult'], side: ['demonic'] },
  // bloodCamp 는 혈영대 막사 전선(gates.js frontCamp)의 한 칸 — 따로 일어나지 않음
};

// 인연 (12단계)이 한 생에 오르는 양 (DESIGN-14: 첫 생에 모든 문턱을 넘지 않게)
export function bondLifeCap(id, faction) {
  if (id === 'sooha') return faction === 'orthodox' ? 3 : 1;
  return 1;
}
