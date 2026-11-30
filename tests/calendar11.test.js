// 11-A 백 일 달력
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun, enterNode, availableNodes, leaveRest, restLong, canRestLong, beginNight, serializeRun, parseRun, leaveShop,
  chooseReward, advanceZone,
} from '../src/core/run.js';
import { DAY_LIMIT, NODE_DAYS, LONG_REST_DAYS } from '../src/core/calendar.js';

function enterType(run, type) {
  const n = availableNodes(run).find((x) => x.type === type) ?? availableNodes(run)[0];
  enterNode(run, n.id);
  return n;
}

test('판은 1일에 시작, 칸에 들어가면 그 칸의 날만큼 지남', () => {
  const run = createRun({ seed: 1 });
  assert.equal(run.day, 1);
  const n = enterType(run, 'battle');
  assert.equal(run.day, 1 + NODE_DAYS[n.type]);
});

test('100일이 되면 지도 대신 그날 밤 → beginNight 로 최종 결전', () => {
  const run = createRun({ seed: 2 });
  run.phase = 'rest';
  run.day = DAY_LIMIT;
  leaveRest(run);
  assert.equal(run.phase, 'nightfall');
  assert.deepEqual(availableNodes(run), []);
  run.hp = 20;
  assert.ok(beginNight(run, null));
  assert.equal(run.phase, 'battle');
  assert.equal(run.zone, 3);
  assert.ok(run.encounter.final);
  assert.ok(run.hp > 20, '구역을 넘어갈 때처럼 숨을 고름');
  assert.equal(beginNight(run, null), false, '한 번만');
});

test('99일이면 아직 지도, 두목을 이긴 구역 돌파는 날과 상관없이 먼저', () => {
  const run = createRun({ seed: 3 });
  run.phase = 'shop';
  run.shop = { items: [] };
  run.day = DAY_LIMIT - 1;
  leaveShop(run);
  assert.equal(run.phase, 'map');
  run.phase = 'reward';
  run.reward = { cards: [] };
  run.pendingAdvance = true;
  run.day = DAY_LIMIT + 2;
  chooseReward(run, null);
  assert.equal(run.phase, 'zoneClear');
  advanceZone(run);
  assert.equal(run.phase, 'nightfall', '다음 구역 지도 대신 그날 밤');
});

test('오래 머문다: 회복 + 연마, 날이 더 감', () => {
  const run = createRun({ seed: 4 });
  run.phase = 'rest';
  run.hp = 30;
  const day = run.day;
  assert.ok(canRestLong(run));
  const card = run.deck[0];
  assert.ok(restLong(run, card.uid));
  assert.ok(run.hp > 30);
  assert.ok(card.upgraded);
  assert.equal(run.day, day + LONG_REST_DAYS);
  // 체력이 가득하면 못 함
  const full = createRun({ seed: 4 });
  full.phase = 'rest';
  assert.equal(canRestLong(full), false);
});

test('날짜는 저장·불러오기에 남고, 날짜 없는 옛 저장은 짐작', () => {
  const run = createRun({ seed: 5 });
  enterType(run, 'battle');
  const back = parseRun(serializeRun(run));
  assert.equal(back.day, run.day);
  const data = JSON.parse(serializeRun(run));
  delete data.day;
  data.zone = 1;
  const old = parseRun(JSON.stringify(data));
  assert.ok(old.day > 30 && old.day < 40, String(old.day));
  data.phase = 'nightfall';
  assert.ok(parseRun(JSON.stringify(data)), 'nightfall 저장도 이어짐');
});
