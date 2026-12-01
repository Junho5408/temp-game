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
