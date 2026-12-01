// 18-A 회귀 다듬기: 수련 요령 · 「여기서 당했다」 매복 선택 · 하오문 소문 · 숨은 스승 · 첫 생 추천 일정 · 저장
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun, serializeRun, parseRun, encounterFx, startEncounter, finishBattle,
} from '../src/core/run.js';
import {
  travel, travelOptions, train, trainPreview, trainMany, rest, roadKey, HUNT_STRENGTH,
} from '../src/core/travel.js';
import {
  MASTERS, MASTER_IDS, MASTER_GAIN, MASTER_DAYS, MASTER_FATIGUE, rollMaster, masterVisits, trainWithMaster, declineMaster,
  rumorCandidates, rumorState, buyRumor, RUMOR_COST, RUMOR_LIMIT, firstLifeGoals, hasKnack, KNACK_SESSIONS,
} from '../src/core/regress.js';
import { createMeta, parseMeta, serializeMeta, learnAll, META_VERSION } from '../src/core/meta.js';
import { trainGain } from '../src/core/stats.js';
import { EVENTS } from '../src/core/events.js';
import { MASTER_LINES, SPEAKERS } from '../src/story/script.js';

const world = (o = {}) => createRun({ seed: 3, cls: 'sword', ...o });
const reload = (run) => parseRun(serializeRun(run));

// ── 수련 요령 ─────────────────────────
test('수련 요령: 지난 생에 해 본 종목은 이번 생 첫 3회만 ×1.5, 모르는 종목은 그대로', () => {
  const plain = world();
  const knack = world({ knownTrains: ['woodman'] });
  const base = trainGain(plain.stats, { grade: 'low', main: 'body', sub: 'power' });
  const boosted = trainGain(plain.stats, { grade: 'low', main: 'body', sub: 'power', knack: true });
  assert.equal(trainPreview(plain, 'woodman').main, base.main);
  assert.equal(trainPreview(knack, 'woodman').main, boosted.main);
  assert.ok(boosted.main > base.main);
  assert.equal(trainPreview(knack, 'woodman').knack, true);
  assert.equal(trainPreview(knack, 'zazen').knack, false);
  for (let i = 0; i < KNACK_SESSIONS; i++) {
    knack.place = 'inn';
    knack.fatigue = 0;
    knack.lastTrain = null;
    assert.ok(hasKnack(knack, 'woodman'), `${i}번째`);
    assert.ok(train(knack, 'woodman'));
    if (knack.phase !== 'place') knack.phase = 'place';
  }
  assert.equal(knack.trainCount.woodman, KNACK_SESSIONS);
  assert.equal(hasKnack(knack, 'woodman'), false);
  assert.equal(trainPreview(knack, 'woodman').knack, false);
});

test('수련 요령: 해 본 종목은 trainCount 에 남고 learnAll 로 meta.trains 에', () => {
  const run = world();
  trainMany(run, 'zazen', 2);
  assert.ok(run.trainCount.zazen >= 1);
  const meta = createMeta();
  assert.ok(learnAll(meta, 'trains', Object.keys(run.trainCount)));
  assert.deepEqual(meta.trains, ['zazen']);
  const next = world({ knownTrains: meta.trains });
  assert.ok(trainPreview(next, 'zazen').knack);
});

// ── 「여기서 당했다」 ─────────────────────────
function ambushOnce(seedStart = 1) {
  for (let seed = seedStart; seed < 400; seed++) {
    const run = createRun({ seed, cls: 'sword' });
    const r = travel(run, 'wineshop');
    if (r.kind === 'ambush') return run;
  }
  throw new Error('습격이 안 남');
}

test('길 위 습격을 당한 길은 run.ambushRoads 에 남고, 다음 생 travelOptions 에 ambushKnown', () => {
  const run = ambushOnce();
  const key = roadKey('inn', 'wineshop');
  assert.deepEqual(run.ambushRoads, [key]);
  const next = world({ knownAmbush: run.ambushRoads });
  const opt = travelOptions(next).find((o) => o.to === 'wineshop');
  assert.equal(opt.ambushKnown, true);
  assert.equal(travelOptions(next).find((o) => o.to !== 'wineshop')?.ambushKnown ?? false, false);
  assert.equal(travelOptions(world()).find((o) => o.to === 'wineshop').ambushKnown, false);
});

test('돌아간다: +1일, 습격·기연 없이 닿음 (난수를 굴리지 않음)', () => {
  for (let seed = 1; seed < 40; seed++) {
    const run = createRun({ seed, cls: 'sword', knownAmbush: [roadKey('inn', 'wineshop')] });
    const days = travelOptions(run).find((o) => o.to === 'wineshop').days;
    const r = travel(run, 'wineshop', { approach: 'detour' });
    assert.ok(['arrive', 'story'].includes(r.kind), r.kind);
    assert.equal(r.days, days + 1);
    assert.equal(run.day, 1 + days + 1);
    assert.equal(run.place, 'wineshop');
    assert.notEqual(run.phase, 'battle');
  }
});

test('매복을 노린다: 습격 확정, 첫 턴 기세 +2, 은자 ×1.5', () => {
  const key = roadKey('inn', 'wineshop');
  const run = createRun({ seed: 5, cls: 'sword', knownAmbush: [key] });
  const r = travel(run, 'wineshop', { approach: 'hunt' });
  assert.equal(r.kind, 'ambush');
  assert.equal(run.phase, 'battle');
  assert.equal(run.encounter.hunt, true);
  assert.equal(encounterFx(run).startStatus.strength, HUNT_STRENGTH);
  // 은자: 같은 난수 흐름에서 hunt 를 지운 판과 견줌
  const twin = reload(run);
  delete twin.encounter.hunt;
  const g0 = run.gold;
  const b1 = startEncounter(run);
  b1.phase = 'won';
  finishBattle(run, b1);
  const b2 = startEncounter(twin);
  b2.phase = 'won';
  finishBattle(twin, b2);
  assert.equal(run.reward.gold, Math.round(twin.reward.gold * 1.5));
  assert.ok(run.gold - g0 >= run.reward.gold);
});

test('approach 는 당했던 길에서만: 모르는 길에 hunt 를 줘도 보통', () => {
  for (let seed = 1; seed < 30; seed++) {
    const run = createRun({ seed, cls: 'sword' });
    const r = travel(run, 'wineshop', { approach: 'hunt' });
    assert.equal(r.approach, 'normal');
    if (r.kind === 'ambush') assert.ok(!run.encounter.hunt);
  }
  const bad = createRun({ seed: 2, cls: 'sword', knownAmbush: [roadKey('inn', 'wineshop')] });
  assert.equal(travel(bad, 'wineshop', { approach: 'zzz' }).approach, 'normal');
});

// ── 하오문 소문 ─────────────────────────
const atHaomun = (o = {}) => {
  const run = world(o);
  run.place = 'haomunInn';
  run.gold = 100;
  return run;
};

test('하오문 소문: 은자 20, 날이 가지 않음, 아직 모르는 날짜 사건(가장 이른 창)을 알게 됨, 생마다 두 번', () => {
  const run = atHaomun();
  const day = run.day;
  const cands = rumorCandidates(run);
  assert.ok(cands.length >= 2);
  assert.ok(cands.every((id) => EVENTS[id].dated));
  const r = buyRumor(run);
  assert.equal(r.id, cands[0]);
  assert.equal(run.gold, 100 - RUMOR_COST);
  assert.equal(run.day, day);
  assert.ok(run.knownDated.includes(r.id));
  assert.deepEqual([r.from, r.to], EVENTS[r.id].dated);
  assert.ok(r.place && r.title);
  const r2 = buyRumor(run);
  assert.ok(r2 && r2.id !== r.id);
  assert.equal(run.rumorsBought, RUMOR_LIMIT);
  assert.equal(buyRumor(run), null);
  assert.equal(rumorState(run).ok, false);
});

test('하오문 소문: 이미 아는 것·창이 지난 것·다른 편 것은 빼고, 은자가 모자라거나 다른 곳이면 못 삼', () => {
  const run = atHaomun();
  const all = rumorCandidates(run);
  run.knownDated = [all[0]];
  assert.ok(!rumorCandidates(run).includes(all[0]));
  run.day = 60;
  assert.ok(rumorCandidates(run).every((id) => EVENTS[id].dated[1] >= 60));
  run.faction = 'orthodox';
  assert.ok(!rumorCandidates(run).includes('datedBloodDrill'));
  run.gold = 5;
  assert.equal(buyRumor(run), null);
  const away = world();
  away.gold = 100;
  assert.equal(buyRumor(away), null);
});

// ── 숨은 스승 ─────────────────────────
test('숨은 스승 넷: 장소·창·능력치 둘, 대사와 화자가 있음', () => {
  assert.deepEqual([...MASTER_IDS].sort(), ['beggar', 'hyegwang', 'ronin', 'tangChul']);
  assert.deepEqual(MASTERS.hyegwang, { name: '혜광', place: 'wineshop', window: [20, 40], stats: ['body', 'qi'] });
  for (const id of MASTER_IDS) {
    for (const kind of ['meet', 'visit', 'done']) {
      assert.ok(MASTER_LINES[id][kind].length, `${id} ${kind}`);
      for (const l of MASTER_LINES[id][kind]) {
        assert.ok(SPEAKERS[l.who], l.who);
        assert.ok(!['fallenMonk', 'ronin', 'juno'].includes(l.who));
        assert.ok(l.text.length <= 90, l.text);
      }
    }
  }
});

function atMaster(id, o = {}) {
  const run = world(o);
  run.place = MASTERS[id].place;
  run.day = MASTERS[id].window[0];
  return run;
}

test('처음 생: 창 안에서 일을 마치면 25% 로 우연히 만남, 창 밖·다른 곳에선 없음', () => {
  let met = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const run = atMaster('beggar', { seed });
    if (rollMaster(run)) met += 1;
  }
  assert.ok(met > 60 && met < 140, `${met}/400`);
  const out = atMaster('beggar');
  out.day = 51;
  for (let i = 0; i < 30; i++) assert.equal(rollMaster(out), null);
  const elsewhere = world();
  elsewhere.day = 30;
  for (let i = 0; i < 30; i++) assert.equal(rollMaster(elsewhere), null);
});

test('쉬기·수련을 마치면 스승을 만날 수 있음 (수련 묶음은 만나면 멈춤)', () => {
  let found = null;
  for (let seed = 1; seed < 200 && !found; seed++) {
    const run = atMaster('beggar', { seed });
    run.gold = 50;
    const r = rest(run);
    if (r?.master) found = run;
  }
  assert.ok(found, '쉬기 뒤 만남');
  assert.equal(found.masterOffer, 'beggar');
  let stopped = null;
  for (let seed = 1; seed < 200 && !stopped; seed++) {
    const run = atMaster('beggar', { seed });
    const r = trainMany(run, 'beggarStaff', 3);
    if (r?.master) stopped = r;
  }
  assert.ok(stopped && stopped.sessions <= 3);
});

test('특별 수련: 3일, 두 능력치 +6 (상한 70), 피로 +20, 한 생에 한 번', () => {
  const run = atMaster('hyegwang');
  run.masterOffer = 'hyegwang';
  run.stats.qi = 67;
  const day = run.day;
  const r = trainWithMaster(run, 'hyegwang');
  assert.deepEqual(r.gains, { body: MASTER_GAIN, qi: 3 });
  assert.equal(run.stats.body, 10 + MASTER_GAIN);
  assert.equal(run.stats.qi, 70);
  assert.equal(run.maxHp, createRun().maxHp + 2 * MASTER_GAIN);
  assert.equal(run.day, day + MASTER_DAYS);
  assert.equal(run.fatigue, MASTER_FATIGUE);
  assert.deepEqual(run.mastersMet, ['hyegwang']);
  assert.equal(run.masterOffer, null);
  run.day = day;
  assert.equal(trainWithMaster(run, 'hyegwang'), null);
  assert.equal(rollMaster(run), null);
});

test('사양해도 만난 것으로 침 / 모르는 스승은 제안 없이 수련 못 함', () => {
  const run = atMaster('ronin');
  assert.equal(trainWithMaster(run, 'ronin'), null);
  run.masterOffer = 'ronin';
  assert.ok(declineMaster(run));
  assert.deepEqual(run.mastersMet, ['ronin']);
  assert.equal(run.masterOffer, null);
  assert.equal(trainWithMaster(run, 'ronin'), null);
});

test('다음 생: 만나 본 스승은 장소·창 안에서 「스승을 찾아간다」로 확정, 우연한 굴림은 없음', () => {
  const meta = createMeta();
  learnAll(meta, 'masters', ['tangChul']);
  const run = atMaster('tangChul', { knownMasters: meta.masters });
  assert.deepEqual(masterVisits(run), ['tangChul']);
  for (let i = 0; i < 20; i++) assert.equal(rollMaster(run), null);
  const r = trainWithMaster(run, 'tangChul');
  assert.deepEqual(r.gains, { agility: MASTER_GAIN, body: MASTER_GAIN });
  assert.deepEqual(masterVisits(run), []);
  const early = atMaster('tangChul', { knownMasters: ['tangChul'] });
  early.day = 39;
  assert.deepEqual(masterVisits(early), []);
});

// ── 첫 생 추천 일정 ─────────────────────────
test('첫 생 추천 일정: 목표 넷과 달성·놓침', () => {
  const run = world();
  let g = firstLifeGoals(run);
  assert.equal(g.length, 4);
  assert.ok(g.every((x) => !x.done && !x.missed && x.text));
  run.stats.body = 20;
  run.faction = 'orthodox';
  run.gateProgress = { tourney: 1 };
  run.day = 95;
  g = Object.fromEntries(firstLifeGoals(run).map((x) => [x.id, x]));
  assert.ok(g.body20.done && g.tourney.done && g.oath.done);
  assert.ok(g.front.missed && !g.front.done);
  run.gatesDone = ['frontNorth'];
  assert.ok(firstLifeGoals(run).find((x) => x.id === 'front').done);
});

// ── 저장 ─────────────────────────
test('저장 왕복: 18-A 새 필드가 그대로', () => {
  const run = atMaster('beggar', { knownTrains: ['woodman'], knownAmbush: ['inn|wineshop'], knownMasters: ['ronin'] });
  run.trainCount = { woodman: 2 };
  run.ambushRoads = ['city|inn'];
  run.rumorsBought = 1;
  run.mastersMet = ['hyegwang'];
  run.masterOffer = 'beggar';
  const back = reload(run);
  for (const k of ['knownTrains', 'knownAmbush', 'knownMasters', 'trainCount', 'ambushRoads', 'rumorsBought', 'mastersMet', 'masterOffer']) {
    assert.deepEqual(back[k], run[k], k);
  }
});

test('저장 망가진 값: 바로잡음', () => {
  const run = world();
  const data = JSON.parse(serializeRun(run));
  Object.assign(data, {
    knownTrains: 'x', knownAmbush: [1, 'a|b', 'a|b'], ambushRoads: null, knownMasters: ['nobody', 'beggar'],
    mastersMet: ['ronin', 3], trainCount: { woodman: -1, zazen: 2, bad: 'x' }, rumorsBought: 9, masterOffer: 'nobody',
  });
  const back = parseRun(JSON.stringify(data));
  assert.deepEqual(back.knownTrains, []);
  assert.deepEqual(back.knownAmbush, ['a|b']);
  assert.deepEqual(back.ambushRoads, []);
  assert.deepEqual(back.knownMasters, ['beggar']);
  assert.deepEqual(back.mastersMet, ['ronin']);
  assert.deepEqual(back.trainCount, { zazen: 2 });
  assert.equal(back.rumorsBought, 2);
  assert.equal(back.masterOffer, null);
  // 옛 저장 (필드가 아예 없음)
  for (const k of ['knownTrains', 'trainCount', 'knownAmbush', 'ambushRoads', 'rumorsBought', 'knownMasters', 'mastersMet', 'masterOffer']) delete data[k];
  const old = parseRun(JSON.stringify(data));
  assert.deepEqual(old.trainCount, {});
  assert.equal(old.rumorsBought, 0);
  assert.equal(old.masterOffer, null);
  assert.deepEqual(old.mastersMet, []);
  // 이미 만난 스승의 제안은 지움
  const met = JSON.parse(serializeRun(run));
  Object.assign(met, { mastersMet: ['beggar'], masterOffer: 'beggar' });
  assert.equal(parseRun(JSON.stringify(met)).masterOffer, null);
});

test('meta: 새 항목은 기본 빈 목록, META_VERSION 그대로, 망가진 값은 버림', () => {
  assert.equal(META_VERSION, 1);
  const m = createMeta();
  assert.deepEqual([m.trains, m.ambushRoads, m.masters], [[], [], []]);
  m.trains = ['woodman'];
  m.ambushRoads = ['inn|wineshop'];
  m.masters = ['beggar'];
  const back = parseMeta(serializeMeta(m));
  assert.deepEqual([back.trains, back.ambushRoads, back.masters], [['woodman'], ['inn|wineshop'], ['beggar']]);
  const raw = JSON.parse(serializeMeta(createMeta()));
  delete raw.trains;
  raw.ambushRoads = 'x';
  raw.masters = [1, 'ronin', 'ronin'];
  const fixed = parseMeta(JSON.stringify(raw));
  assert.deepEqual([fixed.trains, fixed.ambushRoads, fixed.masters], [[], [], ['ronin']]);
});
