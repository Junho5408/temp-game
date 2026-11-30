// qa-20261130-1400 티켓 (BUG-078~089) 규칙 확인
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, serializeRun, parseRun } from '../src/core/run.js';
import { runFloor } from '../src/core/meta.js';
import { createBattle, startPlayerTurn, foresightPreview, endPlayerTurn, runEnemyTurn, intentPreview } from '../src/core/battle.js';
import { ENEMIES } from '../src/core/enemies.js';
import { CARDS } from '../src/core/cards.js';
import { TREASURES } from '../src/core/items.js';

// 17-D: 옛 지도 칸 type·dated 검사(BUG-080 앞부분)는 옛 3구역 지도 판과 함께 지움
function worldSave(mut) {
  const run = createRun({ seed: 21, faction: 'orthodox' });
  run.day = 16;
  const data = JSON.parse(serializeRun(run));
  mut(data);
  return parseRun(JSON.stringify(data));
}

test('BUG-080: event id, day 를 불러올 때 확인', () => {
  assert.ok(worldSave(() => {}));
  // 기연 id 가 프로토타입 키면 버림
  assert.equal(worldSave((d) => { d.phase = 'event'; d.event = { id: 'constructor' }; }), null);
  // 100일이 지난 저장은 그날 밤으로, 큰 수는 깎음
  for (const day of [100, 150, 1e9]) {
    const back = worldSave((d) => { d.day = day; });
    assert.equal(back.phase, 'nightfall', String(day));
    assert.ok(back.day <= 110);
  }
});

test('BUG-081: 그날 밤(100일)은 39층', () => {
  const run = createRun({ seed: 5 });
  run.day = 100;
  assert.equal(runFloor(run), 39);
});

test('BUG-085: 回 그다음 피해는 이번 수의 기세 상승을 반영', () => {
  const s = createBattle({ enemyId: 'masked', seed: 1, luck: false, foresight: 1 });
  startPlayerTurn(s);
  // 기세를 올리는 수를 지금 의도로
  const idx = s.enemy.pattern.findIndex((a) => a.strength && !a.damage);
  s.enemy.patternIndex = idx;
  s.enemy.intent = s.enemy.pattern[idx];
  const f = foresightPreview(s);
  s.hand = [];
  endPlayerTurn(s);
  runEnemyTurn(s);
  const it = intentPreview(s);
  assert.equal(it.name, f.name);
  assert.equal(it.damage, f.damage);
});

test('BUG-087·089·064·088 수치', () => {
  assert.equal(ENEMIES.gwimyeon.phase2.strength, 5);
  assert.equal(ENEMIES.twinBlade.pattern.find((a) => a.name === '살기 개방').strength, 2);
  assert.equal(ENEMIES.fallenMonk.maxHp, 48);
  assert.equal(CARDS.dWitherCut.damage, 4);
  assert.equal(CARDS.dWitherCut.upgrade.damage, 6);
  assert.deepEqual(TREASURES.violetQi.fx, { startStatus: { strength: 2 } });
  assert.deepEqual(TREASURES.fireCarp.fx, { maxHp: 12, winHeal: 3 });
  // 자하신공: 전투 시작에 기세 2, 다음 턴에 더 오르지 않음
  const s = createBattle({ enemyId: 'dummy', seed: 1, luck: false, treasures: ['violetQi'] });
  startPlayerTurn(s);
  assert.equal(s.player.status.strength, 2);
  s.hand = [];
  endPlayerTurn(s);
  runEnemyTurn(s);
  assert.equal(s.player.status.strength, 2);
});
