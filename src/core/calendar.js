// 11단계 백 일 달력: 회귀한 아침이 1일, 그날 밤(객잔 습격)이 100일
// 이동·수련·배우기·쉬기에 날을 쓰고(travel.js·gates.js), 100일이 되면 어디에 있든 그날 밤
export const DAY_LIMIT = 100;

export function daysLeft(run) {
  return Math.max(0, DAY_LIMIT - run.day);
}

// 그날 밤이 왔는가
export function nightHasCome(run) {
  return run.day >= DAY_LIMIT;
}
