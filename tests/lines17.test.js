// 17-C 중원 지도 판 대사 (docs/story/drafts/draft-world-lines.md 7번 테스트 (a)~(g)) + 판 저장·관문 done 표시
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SPEAKERS, GATE_LINES, PLACE_LINES, ACT_LINES, RAIN_LINES, LIFE_TITLES, ALONE_LINE,
  gateLines, placeLines, actLines, worldNightfallLines, worldStartLines, villageLines,
  lifeTitle, endingFragments, endingLines, endingScene, battleIntro, ENDING_TITLES,
} from '../src/story/script.js';
import { GATE_IDS, advanceGate, GATES } from '../src/core/gates.js';
import { PLACE_IDS } from '../src/core/world.js';
import { createRun, serializeRun, parseRun } from '../src/core/run.js';
import { createMeta } from '../src/core/meta.js';

const FACTIONS = [null, 'orthodox', 'unorthodox', 'demonic'];
const FRONTS = ['frontNorth', 'frontAlliance', 'frontCamp'];
const metaNone = () => createMeta();
const metaAll = () => ({ ...createMeta(), clues: ['note', 'mask', 'sender', 'tryst', 'advance', 'leak', 'innkeeper', 'wine'] });
const pick = (x) => (typeof x === 'function' ? x(metaNone(), null) : x);

// 모든 대사 줄이 바른 모양이고 화자가 SPEAKERS 에 있음
function checkLines(where, lines) {
  assert.ok(Array.isArray(lines) && lines.length > 0, `${where}: 비었음`);
  for (const l of lines) {
    assert.ok(l && typeof l.text === 'string' && l.text.trim(), `${where}: 빈 줄`);
    assert.ok(Object.hasOwn(SPEAKERS, l.who), `${where}: 화자 ${l.who} 가 SPEAKERS 에 없음`);
    for (const part of l.text.split('\n')) assert.ok(part.length <= 90, `${where}: ${part.length}자 — ${part}`);
  }
}

test('(a) 모든 관문에 start·done 대사가 있음', () => {
  for (const id of GATE_IDS) {
    assert.ok(GATE_LINES[id], `${id} 대사 없음`);
    assert.ok(pick(GATE_LINES[id].start)?.length, `${id} start`);
    assert.ok(pick(GATE_LINES[id].done)?.length, `${id} done`);
    checkLines(`${id} start`, gateLines(id, metaNone(), createRun({ seed: 1 })));
    checkLines(`${id} done`, gateLines(id, metaAll(), createRun({ seed: 1 }), 'done'));
  }
  // 지난 생에 넘어 본 관문은 start 뒤에 지름길 한 줄
  const run = createRun({ seed: 1, knownGates: ['tourney'] });
  assert.equal(gateLines('tourney', metaNone(), run).length, pick(GATE_LINES.tourney.start).length + 1);
  assert.deepEqual(gateLines('nope'), []);
});

test('(b) 모든 장소에 first·known 대사가 있음, 지난 생에 와 봤으면 known', () => {
  for (const id of PLACE_IDS) {
    assert.ok(PLACE_LINES[id]?.first?.length && PLACE_LINES[id]?.known?.length, `${id}`);
    checkLines(`${id} first`, PLACE_LINES[id].first);
    checkLines(`${id} known`, PLACE_LINES[id].known);
  }
  assert.equal(placeLines('city', createRun({ seed: 1 })), PLACE_LINES.city.first);
  assert.equal(placeLines('city', createRun({ seed: 1, knownPlaces: ['city'] })), PLACE_LINES.city.known);
});

test('(c) 그믐(12·41·71 × 편 넷 × 전선 넘음·안 넘음)·100일·비 대사가 비지 않음', () => {
  for (const day of [12, 41, 71]) {
    for (const f of FACTIONS) {
      for (const meta of [metaNone(), metaAll()]) {
        for (const front of [false, true]) {
          const run = createRun({ seed: 1, faction: f });
          if (front) run.gatesDone.push(...FRONTS);
          checkLines(`${day} ${f} ${front}`, actLines(day, f, meta, run));
        }
      }
    }
  }
  assert.deepEqual(actLines(13, null), []);
  // 12일엔 맹세할 수 없으므로 none 만 — 다른 편이 와도 none 으로
  assert.deepEqual(actLines(12, 'orthodox', metaNone()), ACT_LINES[12].none(metaNone()));
  // 71일: 그 편의 전선을 넘었으면 다른 갈래
  const r = createRun({ seed: 1, faction: 'unorthodox' });
  const before = actLines(71, 'unorthodox', metaNone(), r);
  r.gatesDone.push('frontAlliance');
  assert.notDeepEqual(actLines(71, 'unorthodox', metaNone(), r), before);
  for (const f of FACTIONS) {
    const lines = worldNightfallLines(createRun({ seed: 1, faction: f }));
    checkLines(`100일 ${f}`, lines);
    assert.ok(lines.some((l) => l.text.includes('사흘째')), '100일 밤은 비 사흘째');
  }
  checkLines('비 시작', RAIN_LINES.start);
  checkLines('비 늦게', RAIN_LINES.late);
  checkLines('첫날', worldStartLines({ worldRuns: 1 }));
  checkLines('첫날 다시', worldStartLines({ worldRuns: 3 }));
  const v = createRun({ seed: 1 });
  v.day = 15;
  checkLines('마을', villageLines(v));
});

test('(d) 새 대사의 화자가 모두 SPEAKERS 에 있음 (관문 문지기 11명 포함)', () => {
  for (const id of ['fallenMonk', 'snakeWoman', 'hwasanElder', 'ironInstructor', 'wudangElder', 'namgungHeir', 'beggarElder', 'haomunBoss', 'tangHeir', 'diancangSword', 'ronin']) {
    assert.ok(SPEAKERS[id]?.name && SPEAKERS[id]?.glyph, id);
  }
  for (const id of GATE_IDS) {
    for (const meta of [metaNone(), metaAll()]) {
      const run = createRun({ seed: 1, knownGates: GATE_IDS });
      for (const l of [...gateLines(id, meta, run), ...gateLines(id, meta, run, 'done')]) assert.ok(SPEAKERS[l.who], `${id} ${l.who}`);
    }
  }
  assert.ok(SPEAKERS[ALONE_LINE.who]);
});

test('(e) 이번 생의 이름: 가장 높은 능력치 × 편, 같으면 근골이 먼저', () => {
  assert.equal(lifeTitle({ body: 10, qi: 10, power: 10, agility: 10, insight: 10 }, null), LIFE_TITLES.body.none);
  assert.equal(lifeTitle({ body: 20, qi: 20, power: 20, agility: 25, insight: 25 }, 'demonic'), LIFE_TITLES.agility.demonic);
  assert.equal(lifeTitle({ body: 30, qi: 30 }, 'orthodox'), LIFE_TITLES.body.orthodox);
  assert.equal(lifeTitle({ insight: 40 }, 'unorthodox'), LIFE_TITLES.insight.unorthodox);
  for (const k of Object.keys(LIFE_TITLES)) for (const f of ['none', 'orthodox', 'unorthodox', 'demonic']) assert.ok(LIFE_TITLES[k][f], `${k} ${f}`);
});

test('(f) 편 없는 생: 인연 조각이 없을 때만 「깃발 없는 새벽」, 주노 줄은 바꿔 끼움', () => {
  assert.deepEqual(endingFragments('normal', {}, { mode: 'world', faction: null, allies: [] }).map((f) => f.id), ['aloneDawn']);
  assert.ok(!endingFragments('normal', {}, { mode: 'world', faction: null, allies: ['boki'] }).some((f) => f.id === 'aloneDawn'));
  assert.deepEqual(endingFragments('normal', {}, { mode: 'world', faction: 'orthodox', allies: [] }), []);
  assert.deepEqual(endingFragments('true', {}, { mode: 'world', faction: null, allies: [] }), []);
  assert.deepEqual(endingFragments('normal', {}, { allies: [] }), []);
  assert.equal(ENDING_TITLES.aloneDawn, '깃발 없는 새벽');
  // 주노 줄: 바꿔 끼움 (딸꾹 한 번)
  const run = createRun({ seed: 1 });
  const lines = endingLines(run);
  assert.ok(lines.includes(ALONE_LINE));
  assert.equal(lines.filter((l) => l.who === 'juno' && l.text.includes('딸꾹')).length, 1);
  assert.ok(!endingLines(createRun({ seed: 1, faction: 'orthodox' })).includes(ALONE_LINE));
  // 엔딩 한 벌: 조각은 눈꺼풀 뒤, 이번 생의 이름은 제목 줄 바로 앞
  const scene = endingScene('normal', metaNone(), { ...run, allies: [] });
  const eyes = scene.findIndex((l) => l.text.includes('눈꺼풀'));
  assert.ok(scene[eyes + 1].text.includes('칼날만 보였다'));
  assert.equal(scene.at(-2).text, `― 이번 생의 이름 · ${LIFE_TITLES.body.none} ―`);
  assert.ok(scene.at(-1).text.includes('일반 엔딩'));
  const trueScene = endingScene('true', metaAll(), createRun({ seed: 1, faction: 'demonic' }));
  assert.ok(trueScene.at(-2).text.startsWith('― 이번 생의 이름'));
  assert.ok(trueScene.at(-1).text.includes('진엔딩'));
  // 다시 보기(모드 없음)는 이번 생의 이름 없이
  assert.ok(!endingScene('normal', metaNone(), { allies: [] }).some((l) => l.text.includes('이번 생의 이름')));
});

test('(g) 단서 없는 회귀자에게 battleIntro 가 앞일을 말하지 않음', () => {
  const none = metaNone();
  const text = (id, meta, run = null) => battleIntro(id, false, meta, run).map((l) => l.text).join('\n');
  assert.ok(!text('gangLord', none).includes('주인장'));
  assert.ok(!text('rivalProdigy', none).includes('혈영대'));
  assert.ok(text('gangLord', metaAll()).includes('주인장'));
  assert.ok(text('rivalProdigy', metaAll()).includes('혈영대'));
  // 관문 갈래: 녹림 가입 서열전
  const run = createRun({ seed: 1 });
  run.encounter = { enemyId: 'twinBlade', gate: 'banditJoin' };
  assert.ok(text('twinBlade', none, run).includes('식구'));
  assert.ok(text('nokrimRival', none, run).includes('술 한 사발'));
  // 비영각 시험(무소속·정 편)에선 순찰대장의 「사파 잡배」 줄 없음
  assert.deepEqual(battleIntro('patrolCaptain', false, none, run), []);
  assert.ok(text('patrolCaptain', none, createRun({ seed: 1, faction: 'unorthodox' })).includes('사파 잡배'));
});

test('판 저장: 장소·그믐·비·관문 done 표시가 남고, 망가진 값은 바로잡힘', () => {
  const run = createRun({ seed: 3, knownPlaces: ['city', 'nowhere'] });
  assert.deepEqual(run.placesSeen, ['inn']);
  assert.deepEqual(run.moons, []);
  assert.equal(run.rainSeen, false);
  run.placesSeen.push('city');
  run.moons.push(12);
  run.rainSeen = true;
  run.gateJustDone = 'tourney';
  const back = parseRun(serializeRun(run));
  assert.deepEqual(back.knownPlaces, ['city']);
  assert.deepEqual(back.placesSeen, ['inn', 'city']);
  assert.deepEqual(back.moons, [12]);
  assert.equal(back.rainSeen, true);
  assert.equal(back.gateJustDone, 'tourney');
  const bad = JSON.parse(serializeRun(run));
  Object.assign(bad, { knownPlaces: 'x', placesSeen: [1, 'mars'], moons: [12, 12, 13, '41'], rainSeen: 'yes', gateJustDone: 'nope' });
  const fixed = parseRun(JSON.stringify(bad));
  assert.deepEqual(fixed.knownPlaces, []);
  assert.deepEqual(fixed.placesSeen, ['inn']);
  assert.deepEqual(fixed.moons, [12]);
  assert.equal(fixed.rainSeen, false);
  assert.equal(fixed.gateJustDone, null);
  // 옛 저장(필드 없음)도 읽힘
  const old = JSON.parse(serializeRun(createRun({ seed: 4 })));
  for (const k of ['knownPlaces', 'placesSeen', 'moons', 'rainSeen', 'gateJustDone']) delete old[k];
  const o = parseRun(JSON.stringify(old));
  assert.deepEqual(o.placesSeen, ['inn']);
  assert.deepEqual(o.moons, []);
});

test('advanceGate: 관문을 다 넘으면 gateJustDone', () => {
  const run = createRun({ seed: 5 });
  const id = 'hwasanTest';
  assert.equal(GATES[id].steps.length, 1);
  advanceGate(run, id, 0);
  assert.equal(run.gateJustDone, id);
  const r2 = createRun({ seed: 5 });
  advanceGate(r2, 'wudangTest', 0); // 두 칸 가운데 첫 칸
  assert.equal(r2.gateJustDone, null);
  advanceGate(r2, 'wudangTest', 1);
  assert.equal(r2.gateJustDone, 'wudangTest');
});
