// 11단계 백 일 달력: 회귀한 아침이 1일, 그날 밤(객잔 습격)이 100일
// 지도 칸에 들어갈 때마다 날이 지나고, 100일이 되면 남은 칸을 건너뛰고 그날 밤으로 끌려감
export const DAY_LIMIT = 100;
// 칸마다 걸리는 날 (보통 길로 가면 3구역을 90일 안팎에 끝냄 — 남는 열흘 남짓이 고를 거리)
export const NODE_DAYS = { shop: 1, battle: 2, event: 2, elite: 3, boss: 3, rest: 3 };
// 운기조식에서 "오래 머문다": 회복과 연마를 둘 다, 대신 날이 더 감
export const LONG_REST_DAYS = 3;

export function nodeDays(node) {
  return NODE_DAYS[node?.type] ?? 2;
}

export function daysLeft(run) {
  return Math.max(0, DAY_LIMIT - run.day);
}

// 그날 밤이 왔는가 (아직 3구역을 다 못 끝냈는데 100일)
export function nightHasCome(run) {
  return run.day >= DAY_LIMIT;
}
