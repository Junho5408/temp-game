// qa-20261201-0041 (최종 QA) 고친 것
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, chooseEventOption } from '../src/core/run.js';
import { EVENTS } from '../src/core/events.js';
import { BAG_SIZE } from '../src/core/items.js';

const FULL_NOTE = /가득|두고|꽉/;

// 같은 시드로 빈 행낭 / 가득 찬 행낭 — 빈 쪽에서 물품을 받았다면 가득 찬 쪽 결과 글에 안내가 있어야 함
test('BUG-102: 행낭 물품을 주는 기연 선택지는 행낭이 가득하면 「두고 왔다」 안내', () => {
  const missing = [];
  let checked = 0;
  for (const [id, ev] of Object.entries(EVENTS)) {
    (ev.options ?? []).forEach((opt, i) => {
      const play = (bag) => {
        const run = createRun({ seed: 7, faction: 'unorthodox' });
        run.gold = 500;
        run.bag = bag();
        run.phase = 'event';
        run.event = { id, result: null };
        if (opt.disabled?.(run)) return null; // 고를 수 없는 선택지
        try {
          chooseEventOption(run, i);
        } catch {
          return null;
        }
        return run;
      };
      const empty = play(() => []);
      const full = play(() => Array(BAG_SIZE).fill('ginseng'));
      if (!empty || !full) return;
      if (empty.bag.length === 0) return;
      checked++;
      const text = String(full.event?.result?.text ?? full.event?.result ?? '');
      if (!FULL_NOTE.test(text)) missing.push(`${id}#${i}`);
    });
  }
  assert.ok(checked > 5, `확인한 선택지 ${checked}`);
  assert.deepEqual(missing, []);
});

test('BUG-104: 엔딩 기록에 지낸 날, 옛 기록(날 없음)은 100일로', async () => {
  const { createMeta, recordRunEnd, parseMeta, serializeMeta } = await import('../src/core/meta.js');
  const meta = createMeta();
  const run = createRun({ seed: 3 });
  run.day = 100;
  run.phase = 'victory';
  recordRunEnd(meta, run);
  assert.equal(meta.pendingEnding.day, 100);
  const raw = JSON.parse(serializeMeta(meta));
  delete raw.pendingEnding.day;
  assert.equal(parseMeta(JSON.stringify(raw)).pendingEnding.day, 100);
});

test('BUG-107: 판 저장 검증 — 소수 은자, 100일 전 해 지기·그날 밤 구역, 장소·기간이 안 맞는 스승 제안', async () => {
  const { serializeRun, parseRun } = await import('../src/core/run.js');
  const load = (patch) => {
    const run = createRun({ seed: 11 });
    return parseRun(JSON.stringify({ ...JSON.parse(serializeRun(run)), ...patch }));
  };
  assert.equal(load({ gold: 12.75 }).gold, 12);
  const nf = load({ phase: 'nightfall', day: 10 });
  assert.equal(nf.phase, 'place');
  assert.equal(nf.zone, 0);
  assert.equal(load({ zone: 3, day: 99 }).zone, 2);
  assert.equal(load({ zone: 1, day: 5 }).zone, 0);
  assert.equal(load({ place: 'inn', day: 25, masterOffer: 'hyegwang' }).masterOffer, null);
  assert.equal(load({ place: 'wineshop', day: 98, masterOffer: 'hyegwang' }).masterOffer, null);
  assert.equal(load({ place: 'wineshop', day: 25, masterOffer: 'hyegwang' }).masterOffer, 'hyegwang');
});

test('BUG-108: 깨진 회귀 기록은 읽을 수 없다고 판정', async () => {
  const { metaReadable, createMeta, serializeMeta } = await import('../src/core/meta.js');
  assert.equal(metaReadable(serializeMeta(createMeta())), true);
  for (const t of ['{{{', '[]', 'null', '{"version":99}', '']) assert.equal(metaReadable(t), false, t);
});

test('BUG-094: 관문에서 쫓겨나면 최대 체력의 35%', async () => {
  const { expelFromGate } = await import('../src/core/gates.js');
  const run = createRun({ seed: 5 });
  run.maxHp = 100;
  run.hp = 0;
  run.place = 'bandit';
  run.phase = 'battle';
  run.encounter = { gate: 'banditJoin' };
  run.seenEvents = Object.keys(EVENTS); // 뒤이은 이야기 없이
  expelFromGate(run);
  assert.equal(run.hp, 35);
  assert.equal(run.fatigue, 100);
});

test('BUG-095·097: 흑호권 조정·함정 피해 +2 값', async () => {
  const { CARDS } = await import('../src/core/cards.js');
  assert.equal(CARDS.uAlleyBoss.power.riposte, 1);
  assert.equal(CARDS.uAlleyBoss.upgrade.power.riposte, 2);
  assert.equal(CARDS.uStreetKing.power.riposte, 1);
  // 흑호권은 재측정 뒤 류파 전체 피해 -1 까지 (BUG-059 되돌림)
  assert.deepEqual([CARDS.uTigerDance.damage, CARDS.uTigerDance.upgrade.damage], [2, 3]);
  assert.deepEqual([CARDS.uTigerLeap.damage, CARDS.uTigerLeap.upgrade.damage], [1, 2]);
  assert.equal(CARDS.uFlurry.dirtyBonus, 1);
  assert.deepEqual([CARDS.uTripWire.trap.damage, CARDS.uTripWire.upgrade.trap.damage], [7, 9]);
  assert.deepEqual([CARDS.uSnareNet.trap.damage, CARDS.uSnareNet.upgrade.trap.damage], [3, 5]);
});

test('BUG-096: 녹림 총채주 가입 쪽 체력 = 토벌 쪽', async () => {
  const { ENEMIES } = await import('../src/core/enemies.js');
  assert.equal(ENEMIES.nokrimRival.maxHp, ENEMIES.nokrimKing.maxHp);
});

test('BUG-101: 인연 그날 밤 효과 — 진소하 ×0.88, 복이 금창약 둘', async () => {
  const { FINALE_EFFECT } = await import('../src/core/bonds.js');
  assert.equal(FINALE_EFFECT.sooha.bossHp, 0.88);
  assert.equal(FINALE_EFFECT.boki.items?.length ?? (FINALE_EFFECT.boki.item ? 1 : 0), 2);
});

test('리뷰: 복이 금창약이 하나만 들어가면 bokiGift 1, 대사도 하나', async () => {
  const { createMeta } = await import('../src/core/meta.js');
  const { beginNight } = await import('../src/core/run.js');
  const { BOND_THRESHOLD } = await import('../src/core/bonds.js');
  const { finaleLines } = await import('../src/story/script.js');
  const meta = createMeta();
  meta.bonds = { sooha: 0, yeonhwa: 0, boki: BOND_THRESHOLD.boki };
  const run = createRun({ seed: 2 });
  run.day = 100;
  run.phase = 'nightfall';
  run.bag = ['ginseng', 'ginseng'];
  beginNight(run, meta);
  assert.equal(run.bokiGift, 1);
  assert.equal(run.bag.filter((x) => x === 'geumchang').length, 1);
  const line = (n) => finaleLines(meta, { allies: ['boki'], giftKept: n }).find((l) => l.who === 'boki' && l.text.includes('금창약'))?.text;
  assert.match(line(1), /하나밖에/);
  assert.match(line(2), /두 개/);
  assert.match(line(true), /두 개/);
  assert.match(line(0), /꽉 찼/);
});
