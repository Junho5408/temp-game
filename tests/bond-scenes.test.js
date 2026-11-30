// 12단계 인연 장면·그날 밤·결말 조각
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS } from '../src/core/events.js';
import { createRun, chooseEventOption } from '../src/core/run.js';
import { CARDS } from '../src/core/cards.js';
import {
  npcIntro, finaleLines, FINAL_INTRO, endingFragments, ENDING_TITLES, withFragments, ENDING, TRUE_ENDING, SPEAKERS,
} from '../src/story/script.js';

const NEW = ['bokiRoad', 'rivalGate', 'rivalHall', 'soohaHall', 'rivalRiver', 'soohaCaptive'];

test('새 인연 장면 6개: 모든 선택지가 문장을 돌려주고, 무공은 그 판 세력·계열, 단서는 주지 않음, 90자 이하', () => {
  for (const id of NEW) {
    const ev = EVENTS[id];
    assert.ok(ev.story && ev.intro && ['rival', 'sooha', 'boki'].includes(ev.npc), id);
    for (const cls of ['sword', 'fist', 'assassin']) {
      ev.options.forEach((o, i) => {
        const run = createRun({ seed: 9, faction: ev.route, cls, knownClues: o.needClue ? [o.needClue] : [] });
        run.gold = 100;
        run.day = 40;
        run.phase = 'event';
        run.event = { id, result: null };
        const before = run.deck.length;
        const text = chooseEventOption(run, i);
        assert.equal(typeof text, 'string', `${id}#${i}`);
        for (const line of text.split('\n')) assert.ok([...line].length <= 90, line);
        assert.ok(!/그녀|백리현|부맹주/.test(text), text);
        for (const c of run.deck.slice(before)) assert.ok(CARDS[c.id].faction === ev.route && CARDS[c.id].cls === cls, `${id} ${c.id}`);
        assert.deepEqual(run.cluesFound, [], `${id}#${i} 단서 없음`);
      });
    }
    for (const o of ev.options) assert.ok(!String(o.hint).includes('인연'));
  }
});

test('앞 대사: 화자는 모두 있는 인물, 비지 않고 90자 이하 (연화를 모르면 붉은 끈의 여인)', () => {
  for (const id of NEW) {
    for (let n = 1; n <= 6; n++) {
      for (const meta of [{ clues: [], met: {}, foes: [] }, { clues: ['innkeeper', 'request', 'payer', 'tryst', 'sender', 'note'], met: { soohaNamed: 1 }, foes: ['boss-rival'] }]) {
        const lines = npcIntro(EVENTS[id].intro, n, meta, null);
        assert.ok(lines.length > 0, id);
        for (const l of lines) {
          assert.ok(Object.hasOwn(SPEAKERS, l.who), `${id} ${l.who}`);
          for (const s of l.text.split('\n')) assert.ok([...s].length <= 90, s);
        }
      }
    }
  }
  const first = npcIntro('rivalGate', 1, { clues: [], met: {}, foes: [] }, null);
  assert.ok(first.some((l) => l.who === 'redCord'));
});

test('같은 판에서 포로 우리를 봤으면 전선의 진소하가 알아봄', () => {
  const run = createRun({ seed: 3, faction: 'demonic' });
  run.seenEvents.push('soohaCaptive');
  run.phase = 'event';
  run.event = { id: 'datedSoohaFront', result: null };
  assert.ok(chooseEventOption(run, 0).includes('포로 우리'));
  const plain = createRun({ seed: 3, faction: 'demonic' });
  plain.phase = 'event';
  plain.event = { id: 'datedSoohaFront', result: null };
  assert.ok(!chooseEventOption(plain, 0).includes('포로 우리'));
  assert.ok(npcIntro('soohaFront', 1, { clues: [], met: {} }, run).some((l) => l.text.includes('포로 우리')));
});

test('그날 밤: 인연이 없으면 그대로, 있으면 조각이 붙음', () => {
  assert.deepEqual(finaleLines({ bonds: {} }, { allies: [] }), FINAL_INTRO);
  const all = finaleLines({ met: {} }, { allies: ['sooha', 'yeonhwa', 'boki'] });
  assert.ok(all.length > FINAL_INTRO.length + 5);
  assert.equal(all.at(-1).text, FINAL_INTRO.at(-1).text);
  const full = finaleLines({ met: {} }, { allies: ['boki'], giftKept: false });
  assert.notDeepEqual(full, finaleLines({ met: {} }, { allies: ['boki'], giftKept: true }));
});

test('결말 조각: 함께한 이들만, id 는 모두 제목이 있고 일반·진엔딩이 겹치지 않음, 엔딩 제목 줄은 맨 끝', () => {
  assert.deepEqual(endingFragments('normal', {}, { allies: [] }), []);
  const allies = { allies: ['sooha', 'yeonhwa', 'boki'] };
  const n = endingFragments('normal', {}, allies);
  const t = endingFragments('true', {}, allies);
  assert.equal(n.length, 3);
  assert.equal(t.length, 3);
  for (const f of [...n, ...t]) assert.ok(Object.hasOwn(ENDING_TITLES, f.id));
  assert.equal(new Set([...n, ...t].map((f) => f.id)).size, 6);
  for (const [base, kind] of [[ENDING, 'normal'], [TRUE_ENDING, 'true']]) {
    const lines = withFragments(base, kind, {}, allies);
    assert.equal(lines.at(-1).text, base.at(-1).text);
    assert.ok(lines.length > base.length);
    assert.equal(withFragments(base, kind, {}, { allies: [] }), base);
  }
  // 일반 엔딩: 마지막 다짐 줄들은 조각 뒤
  const ln = withFragments(ENDING, 'normal', {}, allies);
  const lastFrag = Math.max(...n.flatMap((f) => f.lines).map((l) => ln.lastIndexOf(l)));
  assert.ok(ln.findIndex((l) => l.text === '…아직, 끝나지 않았다.') > lastFrag);
});
