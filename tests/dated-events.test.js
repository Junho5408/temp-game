import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS } from '../src/core/events.js';
import { createRun, chooseEventOption } from '../src/core/run.js';
import { CARDS } from '../src/core/cards.js';
import { TRUE_CLUES } from '../src/core/routes.js';
import { CLUES, SIDE_CLUES, npcIntro, wakeLines } from '../src/story/script.js';

const DATED = Object.entries(EVENTS).filter(([, e]) => e.dated);
const ZONE_DAYS = [[1, 31], [32, 61], [62, 92]];

test('날짜 사건 8개: 창 9일, 구역 첫·끝 나흘은 피함, 세력·구역마다 하나', () => {
  assert.equal(DATED.length, 8);
  const seen = new Set();
  for (const [id, e] of DATED) {
    const [a, b] = e.dated;
    const [s, t] = ZONE_DAYS[e.zone];
    assert.ok(e.story && e.route && e.intro, id);
    assert.ok(b - a >= 7 && b - a <= 9, id);
    assert.ok(a >= s + 4 && b <= t - 4, id);
    const key = `${e.route}-${e.zone}`;
    assert.ok(!seen.has(key), key);
    seen.add(key);
  }
});

test('날짜 사건: 모든 선택지가 문장을 돌려주고, 무공은 이번 판 세력·계열, 단서는 곁 단서', () => {
  for (const [id, e] of DATED) for (const cls of ['sword', 'fist', 'assassin']) {
    e.options.forEach((o, i) => {
      const run = createRun({ seed: 9, faction: e.route, cls, knownClues: o.needClue ? [o.needClue] : [] });
      run.gold = 100;
      run.day = e.dated[0];
      run.phase = 'event';
      run.event = { id, result: null };
      const before = run.deck.length;
      const text = chooseEventOption(run, i);
      assert.equal(typeof text, 'string', `${id}#${i}`);
      for (const s of text.split('\n')) assert.ok([...s].length <= 90, s);
      for (const c of run.deck.slice(before)) assert.ok(CARDS[c.id].faction === e.route && CARDS[c.id].cls === cls, `${id} ${c.id}`);
      for (const c of run.cluesFound) {
        assert.ok(CLUES[c] && SIDE_CLUES.includes(c), c);
        assert.ok(!Object.values(TRUE_CLUES).includes(c), `${c} 는 곁 단서여야 함`);
      }
    });
  }
});

test('날짜 사건 앞 대사: 만남 횟수·단서와 상관없이 비지 않고, 한 줄 90자 이하, 정체 안 드러냄', () => {
  const all = ['crane', 'craneLeft', 'tryst', 'drill', 'advance', 'payer', 'request', 'innkeeper'];
  for (const [, e] of DATED) for (let n = 1; n <= 6; n++) for (const clues of [[], all]) {
    const lines = npcIntro(e.intro, n, { clues, met: { soohaNamed: n > 3 ? 1 : 0 } });
    assert.ok(lines.length > 0, e.intro);
    for (const l of lines) {
      assert.ok(!/백리현|부맹주/.test(l.text), l.text);
      for (const s of l.text.split('\n')) assert.ok([...s].length <= 90, s);
    }
  }
});

test('곁 단서만으로는 "조각이 맞물린다"가 뜨지 않음', () => {
  const lines = wakeLines(3, { clues: ['tryst', 'drill', 'advance'] });
  assert.ok(!lines.some((l) => l.text.includes('맞물린다')));
});

test('진엔딩 다리: 곁 단서가 없으면 TRUE_BRIDGE 그대로, tryst 면 백리현 줄이 늘고 문간 지문 위치는 같음', async () => {
  const { TRUE_BRIDGE, trueBridgeLines } = await import('../src/story/script.js');
  assert.deepEqual(trueBridgeLines([]), TRUE_BRIDGE);
  const t = trueBridgeLines(['tryst']);
  assert.equal(t.filter((l) => l.who === 'baekri').length, TRUE_BRIDGE.filter((l) => l.who === 'baekri').length + 1);
  assert.equal(t.findIndex((l) => l.who === 'narr'), TRUE_BRIDGE.findIndex((l) => l.who === 'narr'));
});
