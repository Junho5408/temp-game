// 12-A 인연 엔진
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, chooseEventOption, serializeRun, parseRun, beginNight, startEncounter , NIGHT_SCALE } from '../src/core/run.js';
import { EVENTS, EVENT_IDS } from '../src/core/events.js';
import { createMeta, addBonds, parseMeta, serializeMeta } from '../src/core/meta.js';
import { finaleAllies, BOND_THRESHOLD, FINALE_EFFECT } from '../src/core/bonds.js';
import { createBattle, startPlayerTurn, playCard } from '../src/core/battle.js';
import { ENEMIES } from '../src/core/enemies.js';

test('api.addBond: 한 사건에서 같은 인물은 한 번, pendingBonds 로 회귀 기록에', () => {
  EVENTS.__b = { title: 't', text: '', options: [{ label: 'a', effect: (run, rng, api) => { api.addBond('sooha', 2); api.addBond('sooha'); api.addBond('boki'); api.addBond('nobody'); return 'ok'; } }] };
  EVENT_IDS.push('__b');
  try {
    const run = createRun({ seed: 1, faction: 'orthodox' }); // 정파 맹세: 진소하 한 생 상한 3
    run.phase = 'event';
    run.event = { id: '__b', result: null };
    chooseEventOption(run, 0);
    assert.deepEqual(run.pendingBonds, [{ id: 'sooha', n: 2 }, { id: 'boki', n: 1 }]);
    const meta = createMeta();
    assert.ok(addBonds(meta, run.pendingBonds));
    assert.deepEqual(meta.bonds, { sooha: 2, yeonhwa: 0, boki: 1 });
    const back = parseMeta(serializeMeta(meta));
    assert.deepEqual(back.bonds, meta.bonds);
    assert.deepEqual(parseRun(serializeRun(run)).pendingBonds, run.pendingBonds);
  } finally {
    delete EVENTS.__b;
    EVENT_IDS.splice(EVENT_IDS.indexOf('__b'), 1);
  }
});

test('그날 밤: 문턱을 넘은 인연만 효과 (진소하 귀면 체력 ×0.88, 복이 금창약 둘, 연화 2단계 기세 -2)', () => {
  const meta = createMeta();
  meta.bonds = { sooha: BOND_THRESHOLD.sooha, yeonhwa: BOND_THRESHOLD.yeonhwa, boki: BOND_THRESHOLD.boki - 1 };
  assert.deepEqual(finaleAllies(meta), ['sooha', 'yeonhwa']);
  const run = createRun({ seed: 2 });
  run.day = 100;
  run.phase = 'nightfall';
  assert.ok(beginNight(run, meta));
  assert.ok(run.encounter.final);
  assert.deepEqual(run.allies, ['sooha', 'yeonhwa']);
  assert.equal(run.encounter.scale.hp, NIGHT_SCALE.hp * FINALE_EFFECT.sooha.bossHp);
  assert.equal(run.encounter.p2Strength, -2);
  assert.ok(!run.bag.includes('geumchang'));
  const b = startEncounter(run);
  assert.equal(b.enemy.maxHp, Math.round(ENEMIES.gwimyeon.maxHp * NIGHT_SCALE.hp * FINALE_EFFECT.sooha.bossHp));
  // 2단계 기세: 5 - 2 = 3
  for (const [delta, want] of [[0, 5], [-2, 3]]) {
    const s = createBattle({ enemyId: 'gwimyeon', seed: 1, luck: false, phase2Strength: delta });
    startPlayerTurn(s);
    s.enemy.hp = Math.floor(s.enemy.maxHp * 0.5) + 1;
    const before = s.enemy.status.strength;
    s.hand = [{ uid: 900, id: 'strike', upgraded: false }];
    s.player.energy = 9;
    playCard(s, 900);
    assert.ok(s.enemy.phase2Done);
    assert.equal(s.enemy.status.strength - before, want);
  }
});

test('인연 없으면 그날 밤은 그대로', () => {
  const run = createRun({ seed: 3 });
  run.day = 100;
  run.phase = 'nightfall';
  assert.ok(beginNight(run, createMeta()));
  assert.deepEqual(run.allies, []);
  assert.equal(run.encounter.scale.hp, NIGHT_SCALE.hp);
});
