// 밸런스 시뮬레이션 (Balance QA 용): 규칙 코드(src/core)로 봇이 한 판을 끝까지 여러 번 진행
// 실행: node tools/qa/balance.mjs [--n=400] [--run=이름]
// 결과: qa-output/<run>/balance/result.json (+ 콘솔 요약)
// 봇은 "단순한 초보" 기준: 점수 높은 카드부터 쓰고, 행낭 물품은 위급할 때만, 파기·반격 회피는 고려 안 함
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createRun, availableNodes, enterNode, startEncounter, finishBattle, chooseReward, chooseTreasure,
  restHeal, restUpgrade, leaveRest, buyCard, canBuy, leaveShop, chooseEventOption, leaveEvent, advanceZone, beginNight,
} from '../../src/core/run.js';
import {
  startPlayerTurn, playCard, endPlayerTurn, runEnemyTurn, intentPreview, useItem, cardPreviewDamage, cardHits, rulePreview,
} from '../../src/core/battle.js';
import { cardStats, CARDS } from '../../src/core/cards.js';
import { createStats, statMaxHp } from '../../src/core/stats.js';
import { ENEMIES } from '../../src/core/enemies.js';
import { EVENTS } from '../../src/core/events.js';
import { CONSUMABLES, TREASURES } from '../../src/core/items.js';
import { TRUE_CLUES, ROUTES } from '../../src/core/routes.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (name, def) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? a.split('=')[1] : def;
};
const N = Number(arg('n', 400));
const FACTION = arg('faction', 'orthodox'); // 세력 루트 (routes.js)
const CLS = arg('cls', 'sword'); // 계열 (8-A)
const TRUE_RUN = arg('true', '0') === '1'; // 1 이면 진엔딩 판 (세 길의 단서를 다 모은 회귀 — 귀면 뒤 백리현)
const SMART = arg('smart', '0') === '1'; // 1 이면 반격 자세에 초식을 넣지 않음 (끝낼 수 있을 때만) — 사람에 가까운 판단 비교용
// 15-A: 능력치를 고정해서 돌림 (예: --stats=body:30,power:25) — 능력치 → 승률 곡선 측정용
const STATS = Object.fromEntries((arg('stats', '') || '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split(':'); return [k, Number(v)]; }));
const RUN = arg('run', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19));
const OUT = path.join(ROOT, 'qa-output', RUN, 'balance');
fs.mkdirSync(OUT, { recursive: true });

// 덱에 넣을 무공 고르기용 대략적인 값어치 (전투 상황 없이)
function staticValue(c) {
  const dmg = (c.damage ?? 0) * ((c.hits ?? 1) + (c.comboHits ? 0.5 : 0)) + (c.combo ?? 0) * 0.6 + (c.perAttack ?? 0) * 1.2
    + (c.swordQi ?? 0) * 2 + (c.bonusIfAttacking ?? 0) * 0.5 + (c.desperate ?? 0) * 0.4 + (c.bloodPact ?? 0) * 2 + (c.consumeCurse ?? 0) * 0.4
    + (c.magiSpend ?? 0) * 3 + (c.thrown ?? 0) * 0.7 + (c.burst ?? 0) * 3;
  const util = (c.draw ?? 0) * 3 + (c.energy ?? 0) * 5 + (c.strength ?? 0) * 5 + (c.evasion ?? 0) * 1.5 + (c.weak ?? 0) * 2.5
    + (c.vulnerable ?? 0) * 3 + (c.poison ?? 0) * 1.5 + (c.point ?? 0) * 0.6 + (c.insight ?? 0) * 5 + (c.magi ?? 0) * 1.2
    + (c.power ? Object.values(c.power).reduce((x, y) => x + y, 0) * 12 : 0) + (c.trap ? (c.trap.damage ?? 0) + (c.trap.poison ?? 0) * 1.5 + (c.trap.weak ?? 0) * 3 + (c.trap.vulnerable ?? 0) * 3 : 0)
    + (c.steal ?? 0) * 4 + (c.gold ?? 0) * 0.2 + (c.lifesteal ? (c.damage ?? 0) * c.lifesteal : 0)
    + (c.riposte ?? 0) * 1.6 + (c.guard ?? 0) * 0.7;
  const cost = (c.hpCost ?? 0) * 0.7 + (c.curse ?? 0) * 4 + (c.goldCost ?? 0) * 0.15;
  return (dmg + util - cost) / Math.max(0.7, c.cost);
}

function score(card, attacking, b) {
  const c = cardStats(card);
  const dmg = c.damage ? cardPreviewDamage(b, c) : 0;
  const magi = b.player.magi ?? 0;
  const curses = b.hand.filter((x) => CARDS[x.id].unplayable).length;
  const knives = b.hand.filter((x) => x.uid !== card.uid && CARDS[x.id].thrown).length;
  const v = dmg * cardHits(b, c)
    + (c.burst ? b.enemy.status.poison * c.burst : 0) + (c.bribe ? (attacking ? 16 : 4) : 0)
    + (c.magi ?? 0) * 1.5 + (c.purge ? curses * 5 : 0) + (c.magiDouble ? magi * 2 : 0)
    + (c.poisonKeep ? 10 : 0) + (c.bloodSea ? 6 : 0) + (c.redraw ? 2 + knives * 4 : 0) + (c.throwAll ? knives * 5 : 0)
    - (c.curse ?? 0) * 4 - (c.goldCost ?? 0) * 0.2
    + (c.power ? Object.values(c.power).reduce((x, y) => x + y, 0) * 5 * Math.max(1, 6 - b.turn) : 0)
    + (c.trap ? ((c.trap.damage ?? 0) + (c.trap.poison ?? 0) * 1.5 + (c.trap.weak ?? 0) * 3) * (attacking ? 1 : 0.4) : 0)
    + (c.steal ? Math.min(c.steal, Math.max(0, b.enemy.status.strength)) * 6 + c.steal : 0)
    // 검기 마무리는 다른 카드를 다 쓴 뒤에 (사람처럼) — 내공이 남고 다른 카드가 있으면 미룸
    - (c.swordQi && b.hand.some((x) => x.uid !== card.uid && !CARDS[x.id].swordQi && !CARDS[x.id].unplayable && cardStats(x).cost <= b.player.energy - c.cost) ? 30 : 0) + (c.strength ?? 0) * 6 + (c.draw ?? 0) * 3 + (c.energy ?? 0) * 8
    + (c.weak ?? 0) * (attacking ? 4 : 1.5) + (c.vulnerable ?? 0) * 3
    + (c.evasion ?? 0) * (attacking ? 3 : 0.5) + (c.point ?? 0) * 0.7 + (c.insight ?? 0) * 6
    + (c.poison ?? 0) * 1.5 + (c.gold ?? 0) * 0.3
    - (c.hpCost ?? 0) * 0.8 + (c.lifesteal ? dmg * c.lifesteal : 0)
    + (attacking ? (c.riposte ?? 0) * (b.enemy.intent.hits ?? 1) * 1.3 + Math.min(c.guard ?? 0, (b.enemy.intent.damage ?? 0) * (b.enemy.intent.hits ?? 1)) : 0);
  return v / Math.max(1, c.cost);
}

const stats = {
  enemies: {}, // id → { fights, hpLost, deaths, turns }
  cards: {}, // id → { picked, inWinningDeck, inDeck }
  treasures: {}, // id → { runs, cleared }
  items: {}, // id → used
  zoneEnter: [0, 0, 0, 0],
  zoneHold: { cards: {}, treasures: {} }, // BUG-077: 구역에 들어갈 때 가진 것 → 그 구역 돌파 (생존 편향 줄이기)
  zoneBattles: [[], [], [], []], // BUG-077: 돌파한 구역의 전투 수
  dayAtClear: [[], [], []], // 11단계: 구역을 끝낸 날
  dated: {}, // 11-B 날짜 사건: id → { offered: 그 구역에 들어간 판, seen: 본 판 }
  nightfall: 0, // 100일이 되어 남은 칸을 건너뛰고 그날 밤으로 간 판
  zoneClear: [0, 0, 0, 0],
  earlyDeaths: 0,
  battles: 0,
};
const bump = (obj, key, field, n = 1) => {
  obj[key] ??= {};
  obj[key][field] = (obj[key][field] ?? 0) + n;
};

// 13단계 smart 봇: 화면에 보이는 응수 줄(rulePreview)만 읽고 판단 — 피해야 할 응수를 이 카드가 채우면 건너뜀
function smartSkip(b, c) {
  const cs = cardStats(c);
  const attack = !!(cs.damage || cs.burst);
  const lethal = attack && cardPreviewDamage(b, cs) * cardHits(b, cs) >= b.enemy.hp;
  if (lethal) return false;
  if (attack && b.enemy.status.counter > 0 && cs.type === 'attack') return true;
  const rp = rulePreview(b);
  if (rp.reacted) return false;
  for (const r of rp.react) {
    if (!r.live || r.met || r.hint !== 'avoid') continue;
    if (r.key === 'attacks' && attack && r.now + 1 >= r.need) return true;
    if (r.key === 'hits' && attack && r.now + cardHits(b, cs) >= r.need) return true;
    if (r.key === 'skills' && !attack && r.now + 1 >= r.need) return true;
    if (r.key === 'intoCounter' && attack && b.enemy.status.counter > 0) return true;
    if (r.key === 'guardGte' && cs.guard && b.player.status.guard + cs.guard >= r.need) return true;
    if (r.key === 'magiGte' && cs.magi && (b.player.magi ?? 0) + cs.magi >= r.need) return true;
  }
  return false;
}

function autoBattle(b) {
  startPlayerTurn(b);
  let guard = 0;
  while (b.phase === 'player' && guard++ < 200) {
    // 위급하면 행낭 물품 (회복·해독 먼저), 아니면 공격 물품은 아낌없이
    for (let i = b.bag.length - 1; i >= 0; i--) {
      const it = CONSUMABLES[b.bag[i]];
      const low = b.player.hp < b.player.maxHp * 0.4;
      if ((it.heal && low) || (it.cleanse && b.player.status.poison >= 4) || (!it.heal && !it.cleanse && low)) {
        bump(stats.items, b.bag[i], 'used');
        useItem(b, i);
      }
    }
    const attacking = intentPreview(b).damage > 0;
    let played = true;
    while (played && b.phase === 'player') {
      played = false;
      for (const c of [...b.hand].sort((x, y) => score(y, attacking, b) - score(x, attacking, b))) {
        if (SMART && smartSkip(b, c)) continue;
        if (playCard(b, c.uid)) { played = true; break; }
      }
    }
    if (b.phase !== 'player') break;
    endPlayerTurn(b);
    runEnemyTurn(b);
  }
}

for (let seed = 1; seed <= N; seed++) {
  const run = createRun({ seed, faction: FACTION, cls: CLS });
  if (Object.keys(STATS).length) {
    run.stats = createStats(STATS);
    run.maxHp += statMaxHp(run.stats);
    run.hp = run.maxHp;
  }
  const picked = [];
  let steps = 0;
  stats.zoneEnter[0]++;
  const held = []; // 구역마다 들어갈 때 가진 무공·보물
  const snap = () => { held[run.zone] = { cards: new Set(run.deck.map((c) => c.id)), treasures: new Set(run.treasures) }; };
  const zb = [0, 0, 0, 0];
  snap();
  while (!['victory', 'defeat'].includes(run.phase) && steps++ < 400) {
    if (run.phase === 'nightfall') {
      stats.nightfall++;
      beginNight(run, TRUE_RUN ? { clues: Object.values(TRUE_CLUES) } : null);
      stats.zoneEnter[3]++;
      continue;
    }
    if (run.phase === 'zoneClear') {
      stats.zoneClear[run.zone]++;
      stats.dayAtClear[run.zone].push(run.day);
      advanceZone(run, TRUE_RUN ? { clues: Object.values(TRUE_CLUES) } : null);
      stats.zoneEnter[run.zone]++;
      snap();
      continue;
    }
    if (run.phase === 'map') {
      const o = availableNodes(run);
      const pref = run.hp < run.maxHp * 0.45 ? ['rest', 'shop', 'event', 'battle', 'elite', 'boss'] : ['battle', 'event', 'elite', 'shop', 'rest', 'boss'];
      o.sort((a, b) => pref.indexOf(a.type) - pref.indexOf(b.type));
      enterNode(run, o[0].id);
    } else if (run.phase === 'battle') {
      const id = run.encounter.enemyId;
      const before = run.hp;
      const b = startEncounter(run);
      autoBattle(b);
      finishBattle(run, b);
      stats.battles++;
      zb[run.zone] = (zb[run.zone] ?? 0) + 1;
      bump(stats.enemies, id, 'fights');
      bump(stats.enemies, id, 'hpLost', before - run.hp);
      bump(stats.enemies, id, 'hpIn', before);
      // 받은 피해 합 (흡혈·회복을 빼지 않은 값 — 약한 적 경고용, BUG-077)
      bump(stats.enemies, id, 'dmgTaken', (b.events ?? []).reduce((a, ev) => a + (ev.type === 'damage' && ev.target === 'player' && !ev.blood ? ev.amount : 0), 0));
      bump(stats.enemies, id, 'turns', b.turn);
      // 13단계: 응수가 걸린 수·끊은 수·게이지를 채운 판
      for (const ev of b.events ?? []) {
        if (ev.type === 'react') bump(stats.enemies, id, 'reactFired');
        if (ev.type === 'foil') bump(stats.enemies, id, 'foilDone');
        if (ev.type === 'rule' && ev.full) bump(stats.enemies, id, 'ruleDone');
      }
      if (run.phase === 'defeat') bump(stats.enemies, id, 'deaths');
      if (run.phase === 'victory') stats.zoneClear[3]++;
    } else if (run.phase === 'treasure') {
      chooseTreasure(run, 0);
    } else if (run.phase === 'reward') {
      // 보상: 가장 값어치 있어 보이는 무공 (사람은 고름 — 예전 봇은 늘 첫 장)
      const vals = run.reward.cards.map((cid) => staticValue(cardStats({ id: cid })));
      const best = vals.indexOf(Math.max(...vals));
      const id = run.reward.cards[best];
      picked.push(id);
      chooseReward(run, best);
    } else if (run.phase === 'rest') {
      const up = run.deck.find((c) => !c.upgraded);
      if (run.hp < run.maxHp && (run.hp < run.maxHp * 0.75 || !up)) restHeal(run);
      else if (up) restUpgrade(run, up.uid);
      else leaveRest(run);
    } else if (run.phase === 'shop') {
      const i = run.shop.items.findIndex((_, k) => canBuy(run, k));
      if (i >= 0) buyCard(run, i);
      leaveShop(run);
    } else if (run.phase === 'event') {
      const ev = EVENTS[run.event.id];
      chooseEventOption(run, ev.options.findIndex((o) => !o.disabled?.(run)));
      leaveEvent(run);
    }
  }
  for (const [eid, ev] of Object.entries(EVENTS)) {
    if (!ev.dated || (ev.route ?? 'orthodox') !== FACTION) continue;
    const reached = (ev.zone ?? 0) < run.zone || ((ev.zone ?? 0) === run.zone && run.day >= ev.dated[1]) || run.seenEvents.includes(eid);
    if (!reached) continue;
    bump(stats.dated, eid, 'offered');
    if (run.seenEvents.includes(eid)) bump(stats.dated, eid, 'seen');
  }
  if (run.phase === 'defeat' && run.zone === 0 && Number(run.position?.split('-')[0] ?? 0) <= 2) stats.earlyDeaths++;
  const won = run.zonesCleared >= 1; // 카드·보물 평가는 "1구역 돌파" 기준
  for (const id of new Set(run.deck.map((c) => c.id))) {
    bump(stats.cards, id, 'inDeck');
    if (won) bump(stats.cards, id, 'inClearDeck');
  }
  for (const id of picked) bump(stats.cards, id, 'picked');
  held.forEach((h, z) => {
    if (!h) return;
    const cleared = z === 3 ? run.phase === 'victory' : run.zonesCleared > z;
    if (cleared) stats.zoneBattles[z].push(zb[z]);
    if (z === 0) return; // 1구역은 거의 시작 덱이라 뺌
    for (const [kind, set] of [['cards', h.cards], ['treasures', h.treasures]]) {
      for (const id of set) {
        bump(stats.zoneHold[kind], id, `e${z}`);
        if (cleared) bump(stats.zoneHold[kind], id, `c${z}`);
      }
    }
    bump(stats.zoneHold, '_all', `e${z}`);
    if (cleared) bump(stats.zoneHold, '_all', `c${z}`);
  });
  for (const id of run.treasures) {
    bump(stats.treasures, id, 'runs');
    if (run.zonesCleared >= 2) bump(stats.treasures, id, 'clearedZone2');
  }
}

// ── 요약 · 이상 신호 ─────────────────────────
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const zones = [0, 1, 2, 3].map((z) => ({
  zone: z === 3 ? '최종 결전' : `${z + 1}구역`, entered: stats.zoneEnter[z], cleared: stats.zoneClear[z], rate: pct(stats.zoneClear[z], stats.zoneEnter[z]),
}));
const enemies = Object.entries(stats.enemies).map(([id, e]) => ({
  id, name: ENEMIES[id].name, tier: ENEMIES[id].tier, fights: e.fights, avgHpLost: Math.round((e.hpLost / e.fights) * 10) / 10,
  deathRate: pct(e.deaths ?? 0, e.fights), avgTurns: Math.round((e.turns / e.fights) * 10) / 10, avgHpIn: Math.round(((e.hpIn ?? 0) / e.fights) * 10) / 10,
  avgDmgTaken: Math.round(((e.dmgTaken ?? 0) / e.fights) * 10) / 10,
  reactPerFight: Math.round(((e.reactFired ?? 0) / e.fights) * 100) / 100, foilPerFight: Math.round(((e.foilDone ?? 0) / e.fights) * 100) / 100, ruleDoneRate: pct(e.ruleDone ?? 0, e.fights),
})).sort((a, b) => b.deathRate - a.deathRate);
const baseClear = pct(stats.zoneClear[0], N);
const cards = Object.entries(stats.cards).filter(([id]) => CARDS[id].rarity !== 'starter').map(([id, c]) => ({
  id, name: CARDS[id].name, rarity: CARDS[id].rarity, inDeck: c.inDeck ?? 0, clearRateWith: pct(c.inClearDeck ?? 0, c.inDeck ?? 0),
})).sort((a, b) => b.clearRateWith - a.clearRateWith);
const treasures = Object.entries(stats.treasures).map(([id, t]) => ({
  id, name: TREASURES[id].name, runs: t.runs, zone2ClearRate: pct(t.clearedZone2 ?? 0, t.runs),
})).sort((a, b) => b.zone2ClearRate - a.zone2ClearRate);

// 2구역 이후: 그 구역에 들어갈 때 가졌던 판의 돌파율 vs 안 가졌던 판 (얻은 뒤의 효과 — BUG-077)
const allZ = stats.zoneHold._all ?? {};
// 구역마다 "가진 판 vs 안 가진 판" 돌파율 차이를, 가진 판 수로 가중 평균 (구역 난이도 차이가 섞이지 않게)
const lift = (h) => {
  let held = 0, without = 0, inC = 0, d = 0, outRateSum = 0;
  for (const z of [1, 2, 3]) {
    const e = h[`e${z}`] ?? 0;
    const c = h[`c${z}`] ?? 0;
    const oe = (allZ[`e${z}`] ?? 0) - e;
    const oc = (allZ[`c${z}`] ?? 0) - c;
    if (!e) continue;
    held += e; inC += c; without += oe;
    const ro = oe ? oc / oe : c / e;
    outRateSum += ro * e;
    d += (c / e - ro) * e;
  }
  const r = (x) => Math.round(x * 1000) / 10;
  return { held, without, rateWith: held ? r(inC / held) : 0, rateWithout: held ? r(outRateSum / held) : 0, lift: held ? r(d / held) : 0 };
};
const cardLift = Object.entries(stats.zoneHold.cards).filter(([id]) => CARDS[id].rarity !== 'starter')
  .map(([id, h]) => ({ id, name: CARDS[id].name, rarity: CARDS[id].rarity, ...lift(h) })).sort((a, b) => b.lift - a.lift);
const treasureLift = Object.entries(stats.zoneHold.treasures)
  .map(([id, h]) => ({ id, name: TREASURES[id].name, ...lift(h) })).sort((a, b) => b.lift - a.lift);
const avg = (a) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10 : 0);
const daysAtClear = stats.dayAtClear.map((a, z) => ({ zone: `${z + 1}구역`, avgDay: avg(a), maxDay: a.length ? Math.max(...a) : 0 }));
const battlesPerZone = stats.zoneBattles.slice(0, 3).map((a, z) => ({ zone: `${z + 1}구역`, clearedRuns: a.length, avgBattles: avg(a) }));
// 쉬운 상대(구역 초반 easy 목록)는 약한 게 정상이라 "너무 약함" 경고에서 뺌 (BUG-077)
const EASY = new Set((ROUTES[FACTION]?.pools ?? []).flatMap((p) => p.easy ?? []));

const flags = [];
if (baseClear < 12 || baseClear > 60) flags.push(`1구역 돌파율 ${baseClear}% (기준 12~60%)`);
if (stats.earlyDeaths > N * 0.05) flags.push(`3층 이하 사망 ${stats.earlyDeaths}판 (기준 ${N * 0.05} 이하)`);
for (const z of zones.slice(1)) if (z.entered >= 20 && (z.rate < 20 || z.rate > 80)) flags.push(`${z.zone} 돌파율 ${z.rate}% (들어간 판 기준, 기준 20~80%)`);
for (const e of enemies) {
  if (e.tier === 'normal' && e.fights >= 30 && e.deathRate > 15) flags.push(`일반 적 ${e.name}(${e.id}) 사망률 ${e.deathRate}% — 너무 셈`);
  if (e.tier === 'normal' && !EASY.has(e.id) && e.fights >= 30 && e.avgDmgTaken < 3) flags.push(`일반 적 ${e.name}(${e.id}) 평균 주는 피해 ${e.avgDmgTaken} — 너무 약함`);
  if (e.tier === 'elite' && e.fights >= 30 && e.deathRate > 35) flags.push(`고수 ${e.name}(${e.id}) 사망률 ${e.deathRate}% — 너무 셈`);
}
for (const c of cardLift) if (c.held >= 40 && c.without >= 40 && c.lift > 15) flags.push(`무공 ${c.name}(${c.id}) 가지고 들어간 구역 돌파율 ${c.rateWith}% (없을 때 ${c.rateWithout}%) — 너무 강할 수 있음`);
for (const t of treasureLift) if (t.held >= 40 && t.without >= 40 && t.lift > 15) flags.push(`보물 ${t.name}(${t.id}) 가지고 들어간 구역 돌파율 ${t.rateWith}% (없을 때 ${t.rateWithout}%) — 너무 강할 수 있음`);

const result = {
  n: N, bot: '단순 봇 (점수순 카드 사용, 위급 시 물품)', zones, earlyDeaths: stats.earlyDeaths, avgBattles: Math.round((stats.battles / N) * 10) / 10,
  battlesPerZone, daysAtClear, nightfall: stats.nightfall,
  dated: Object.fromEntries(Object.entries(stats.dated).map(([id, d]) => [id, { ...d, rate: pct(d.seen ?? 0, d.offered) }])), enemies, cards, treasures, cardLift, treasureLift, items: stats.items, flags,
};
fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(result, null, 2));

console.log(`봇 ${N}판 · ${FACTION}-${CLS}${TRUE_RUN ? ' · 진엔딩 판' : ''}`);
for (const z of zones) console.log(`  ${z.zone}: 들어간 ${z.entered} → 돌파 ${z.cleared} (${z.rate}%)`);
console.log(`  3층 이하 사망 ${stats.earlyDeaths}판, 판당 전투 ${result.avgBattles}회, 돌파한 구역의 전투 ${battlesPerZone.map((b) => `${b.zone} ${b.avgBattles}`).join(' · ')}`);
console.log(`  끝낸 날 ${daysAtClear.map((d) => `${d.zone} ${d.avgDay}일(최대 ${d.maxDay})`).join(' · ')}, 100일에 끌려간 판 ${stats.nightfall}`);
if (Object.keys(stats.dated).length) console.log(`  날짜 사건 본 비율: ${Object.entries(stats.dated).map(([id, d]) => `${EVENTS[id].title} ${pct(d.seen ?? 0, d.offered)}%`).join(' · ')}`);
console.log('사망률 높은 적:', enemies.slice(0, 6).map((e) => `${e.name} ${e.deathRate}%`).join(', '));
console.log(flags.length ? `이상 신호 ${flags.length}건:\n  - ${flags.join('\n  - ')}` : '이상 신호 없음');
console.log(`결과: ${path.relative(process.cwd(), OUT)}/result.json`);
