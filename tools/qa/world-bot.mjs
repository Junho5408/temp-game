// 중원 지도 판 봇 (16-D): 백 일을 정책대로 보내고 그날 밤까지 — 정책 비교·밸런스 측정용
// 실행: node tools/qa/world-bot.mjs [--n=200] [--cls=sword] [--oath=orthodox|unorthodox|demonic|none] [--style=focus|even|early] [--smart=1] [--true=1] [--run=이름]
// (npm run qa:balance 도 이것 — 17-D 에서 옛 3구역 지도 봇을 지움)
// 결과: qa-output/<run>/world-bot/result.json + 콘솔 요약
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createRun, startEncounter, finishBattle, chooseReward, chooseTreasure, chooseEventOption, leaveEvent, leaveShop, beginNight,
} from '../../src/core/run.js';
import {
  travel, travelOptions, trainMany, rest, canDo, trainPreview,
} from '../../src/core/travel.js';
import {
  GATES, gateOpen, startGate, teachableSchools, startLearn, chooseLearn, entryFee,
} from '../../src/core/gates.js';
import { PLACES, neighbors, placeOpen } from '../../src/core/world.js';
import { EVENTS } from '../../src/core/events.js';
import { CARDS } from '../../src/core/cards.js';
import { STAT_KEYS } from '../../src/core/stats.js';
import { TRUE_CLUES } from '../../src/core/routes.js';
import { autoBattle } from './bot-battle.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (name, def) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? a.split('=')[1] : def;
};
const N = Number(arg('n', 200));
const CLS = arg('cls', 'sword');
const OATH = arg('oath', arg('faction', 'orthodox')); // --faction 은 옛 balance.mjs 이름 그대로
const STYLE = arg('style', 'focus'); // focus: 한 능력치 몰빵 / even: 고르게 / early: 관문 일찍
const SMART = arg('smart', '0') === '1';
const TRUE_RUN = arg('true', '0') === '1'; // 1 이면 세 편의 핵심 단서를 다 아는 회귀 — 그날 밤 귀면 뒤 백리현
const RUN = arg('run', `wb-${CLS}-${OATH}-${STYLE}`);
const OUT = path.join(ROOT, 'qa-output', RUN, 'world-bot');
fs.mkdirSync(OUT, { recursive: true });

const GATE_OF = { orthodox: 'banditRaid', unorthodox: 'banditJoin', demonic: 'cultTrial' };
const FRONT_OF = { orthodox: 'frontNorth', unorthodox: 'frontAlliance', demonic: 'frontCamp' };
// 편마다 배우러 가는 곳 (TEACH 에서 그 편 류파를 가르치는 곳 — 계열에 맞는 류파가 없으면 teachableSchools 가 걸러 냄)
const LEARN_AT = {
  orthodox: ['huashan', 'wudang', 'alliance', 'shaolin', 'beggars', 'tang', 'namgungHouse'],
  unorthodox: ['heukdo', 'bandit', 'haomunInn', 'valley', 'wineshop'],
  demonic: ['cult'],
};
const FOCUS = { sword: 'agility', fist: 'power', assassin: 'agility' };
const GATE_DAY = { focus: { orthodox: 30, unorthodox: 30, demonic: 36 }, even: { orthodox: 34, unorthodox: 34, demonic: 38 }, early: { orthodox: 15, unorthodox: 15, demonic: 30 } };

const stats = {
  runs: 0, nightWins: 0, nightReached: 0, deaths: 0, deathDays: [], oath: 0, oathDays: [], front: 0, expels: 0, learned: 0,
  statSum: [], tourney: 0, battles: 0, trueClue: 0,
};

// 길 찾기: 지금 열린 곳만 지나 목적지까지 첫걸음
function nextStep(run, goal) {
  if (run.place === goal) return null;
  const prev = { [run.place]: null };
  const q = [run.place];
  while (q.length) {
    const cur = q.shift();
    for (const n of neighbors(cur)) {
      if (n in prev || !placeOpen(run, n, run.day + 3).ok) continue;
      prev[n] = cur;
      if (n === goal) {
        let x = n;
        while (prev[x] !== run.place) x = prev[x];
        return x;
      }
      q.push(n);
    }
  }
  return null;
}

// 전투·보상·기연·객잔을 끝까지 넘김 (장소·그날 밤 대기·패배로 돌아올 때까지)
function settle(run) {
  for (let k = 0; k < 40; k++) {
    if (run.phase === 'battle') {
      const b = startEncounter(run);
      autoBattle(b, { smart: SMART });
      if (b.phase !== 'won' && b.phase !== 'lost') b.phase = 'lost';
      const wasGate = !!run.encounter?.gate;
      const notes = run.gateNotes?.length ?? 0;
      finishBattle(run, b);
      stats.battles += 1;
      // 쫓겨남: 관문에서 진 뒤 쫓겨남 소식이 붙음 (BUG-094 뒤로 체력은 1 이 아님)
      if (wasGate && b.phase === 'lost' && run.phase !== 'defeat' && (run.gateNotes?.length ?? 0) > notes) stats.expels += 1;
    } else if (run.phase === 'treasure') chooseTreasure(run, run.treasureChoice.length ? 0 : null);
    else if (run.phase === 'reward') {
      const cards = run.reward.cards;
      const order = { rare: 3, uncommon: 2, common: 1 };
      let best = null;
      cards.forEach((id, i) => { if (best === null || (order[CARDS[id].rarity] ?? 0) > (order[CARDS[cards[best]].rarity] ?? 0)) best = i; });
      chooseReward(run, run.deck.length < 22 ? best : null);
    } else if (run.phase === 'event') {
      const opts = EVENTS[run.event.id].options;
      const i = opts.findIndex((o) => !o.disabled?.(run) && !o.needClue);
      chooseEventOption(run, Math.max(0, i));
      leaveEvent(run);
    } else if (run.phase === 'shop') leaveShop(run);
    else if (run.phase === 'learn') chooseLearn(run, 0);
    else return;
  }
}

function pickTrain(run) {
  const list = PLACES[run.place].train ?? [];
  let best = null;
  let bestV = -1;
  for (const t of list) {
    const pv = trainPreview(run, t.id);
    if (!pv || pv.capped || pv.main === 0) continue;
    const want = STYLE === 'even' ? 100 - run.stats[t.main] : (t.main === FOCUS[CLS] ? 3 : t.main === 'body' ? 2 : 1);
    const v = pv.main * want + pv.sub;
    if (v > bestV) { bestV = v; best = t; }
  }
  return best;
}

// BUG-092: 여기서 쉴 수 없으면(맹세 전 산채·총단) 쉴 수 있는 곳으로 걸어가 쉼 — 오가기만 하며 백 일을 버리지 않게
const REST_AT = ['city', 'inn', 'heukdo', 'huashan', 'alliance', 'wineshop'];
const weak = (run) => run.hp < run.maxHp * 0.6;
function toRest(run) {
  for (const p of REST_AT) {
    const st = nextStep(run, p);
    if (st) return st;
  }
  return null;
}

function rested(run) {
  if (!canDo(run, 'rest')) return false;
  if (run.fatigue >= 50 || run.hp < run.maxHp * 0.55) {
    rest(run, { rough: run.gold < 30 });
    return true;
  }
  return false;
}

function oneDay(run) {
  const goalGate = OATH !== 'none' ? GATE_OF[OATH] : null;
  // 맹세한 뒤 전선
  if (run.faction && run.day >= 61) {
    const fr = FRONT_OF[run.faction];
    if (!run.gatesDone.includes(fr)) {
      const g = GATES[fr];
      if (weak(run) && !canDo(run, 'rest')) {
        const st = toRest(run);
        if (st) return travel(run, st);
      }
      if (weak(run) && (rested(run) || rest(run, { rough: run.gold < 30 }))) return true; // 리뷰: 55~60% 에서 쉬지 않고 오가던 것
      if (run.place !== g.place) {
        const step = nextStep(run, g.place);
        if (step) return travel(run, step);
      } else if (gateOpen(run, fr).open) {
        if (run.hp < run.maxHp * 0.6 && rested(run)) return true;
        return startGate(run, fr);
      }
    }
  }
  // 비무대회 (성도 14~22일)
  if (run.day >= 13 && run.day <= 21 && !run.gatesDone.includes('tourney') && (run.gateProgress.tourney ?? 0) === 0) {
    if (run.place !== 'city') {
      const step = nextStep(run, 'city');
      if (step) return travel(run, step);
    } else if (gateOpen(run, 'tourney').open) return startGate(run, 'tourney');
  }
  if (run.place === 'city' && gateOpen(run, 'tourney').open && (run.gateProgress.tourney ?? 0) > 0 && run.hp > run.maxHp * 0.5) return startGate(run, 'tourney');
  // 맹세 관문
  if (goalGate && !run.faction && run.day >= GATE_DAY[STYLE][OATH] && weak(run)) {
    if (!canDo(run, 'rest')) {
      const st = toRest(run);
      if (st) return travel(run, st);
    } else if (rested(run) || rest(run, { rough: run.gold < 30 })) return true;
  }
  if (goalGate && !run.faction && run.day >= GATE_DAY[STYLE][OATH]) {
    const g = GATES[goalGate];
    if (gateOpen(run, goalGate).open || run.place !== g.place) {
      if (run.place !== g.place) {
        const step = nextStep(run, g.place);
        if (step) return travel(run, step);
      } else {
        if (run.hp < run.maxHp * 0.6 && rested(run)) return true;
        if (run.hp < run.maxHp * 0.6) return rest(run, { rough: true });
        return startGate(run, goalGate);
      }
    }
  }
  // 배우기 (편의 장소, 류파마다 두세 번)
  const learnPlaces = run.faction ? LEARN_AT[run.faction] : OATH === 'unorthodox' ? ['heukdo'] : [];
  for (const lp of learnPlaces) {
    const sch = teachableSchools({ ...run, place: lp }, lp)[0];
    if (!sch) continue;
    const times = run.deck.filter((c) => CARDS[c.id].school === sch).length;
    if (times >= 3 || run.gold < entryFee(run, sch)) continue;
    if (run.place !== lp) {
      const step = nextStep(run, lp);
      if (step) return travel(run, step);
      continue;
    }
    if (startLearn(run, sch)) { stats.learned += 1; return true; }
  }
  // 수련: 지금 곳이 좋으면 여기서, 아니면 등급 높은 곳으로
  if (rested(run)) return true;
  const t = canDo(run, 'train') ? pickTrain(run) : null;
  if (t) return trainMany(run, t.id, 1);
  const home = run.faction === 'orthodox' && placeOpen(run, 'huashan').ok ? 'huashan' : run.faction === 'demonic' ? 'cult' : run.faction === 'unorthodox' ? 'bandit' : 'city';
  const step = nextStep(run, home) ?? nextStep(run, 'inn');
  if (step) return travel(run, step);
  return rest(run, { rough: true });
}

for (let seed = 1; seed <= N; seed++) {
  const run = createRun({ mode: 'world', seed, cls: CLS });
  stats.runs += 1;
  let oathDay = null;
  // BUG-092 경고 지표: 맹세 전에 10일 넘게 같은 두 장소만 네 번 넘게 오가며 능력치 합이 그대로인 판 (맹세 뒤 능력치가 다 찬 판은 셈하지 않음)
  const trail = [];
  let pingPong = false;
  for (let i = 0; i < 400 && run.phase !== 'defeat' && run.phase !== 'victory'; i++) {
    if (run.phase === 'place') {
      trail.push({ day: run.day, place: run.place, sum: STAT_KEYS.reduce((a, k) => a + run.stats[k], 0) });
      const back = trail.filter((t) => t.day >= run.day - 13); // 날이 1·2·3일씩 가므로 넉넉히 잡고 10일 넘게 걸쳤는지 봄
      const hops = back.filter((t, k) => k && t.place !== back[k - 1].place).length; // 오간 횟수 (비무대회·관문 연전은 한곳이라 제외)
      if (!pingPong && !run.faction && hops >= 4 && run.day - back[0].day >= 10 && new Set(back.map((t) => t.place)).size === 2 && back[0].sum === back.at(-1).sum) pingPong = true;
    }
    if (run.phase === 'nightfall') {
      stats.nightReached += 1;
      stats.statSum.push(STAT_KEYS.reduce((a, k) => a + run.stats[k], 0));
      beginNight(run, { clues: TRUE_RUN ? Object.values(TRUE_CLUES) : [] });
      settle(run);
      break;
    }
    if (run.phase !== 'place') { settle(run); continue; }
    const day = run.day;
    const before = run.phase;
    const acted = oneDay(run);
    settle(run);
    if (run.faction && oathDay === null) oathDay = run.day; // 맹세한 날 (리뷰 16: 다음 행동 뒤에 재면 늦게 잼)
    if (!acted || (run.day === day && run.phase === before)) {
      // 할 일이 없으면(쉴 곳 없음·막힌 곳) 쉬거나 이웃으로
      if (!rest(run, { rough: true })) {
        const o = travelOptions(run).find((x) => x.open);
        if (o) travel(run, o.to);
        else { stats.stuck = (stats.stuck ?? 0) + 1; break; }
      }
    }
    if (run.faction && oathDay === null) oathDay = run.day;
    settle(run);
  }
  if (pingPong) stats.pingPong = (stats.pingPong ?? 0) + 1;
  if (run.phase === 'victory') stats.nightWins += 1;
  if (run.phase === 'defeat') {
    stats.deaths += 1;
    stats.deathDays.push(run.day);
    const by = `${run.encounter?.enemyId ?? '?'}${run.encounter?.gate ? `@${run.encounter.gate}` : run.encounter?.road ? '@길' : run.encounter?.final ? '@밤' : ''}`;
    (stats.killers ??= {})[by] = (stats.killers[by] ?? 0) + 1;
  }
  if (run.faction) { stats.oath += 1; stats.oathDays.push(oathDay); }
  if (run.gatesDone.includes('tourney')) stats.tourney += 1;
  if (run.cluesFound.some((c) => Object.values(TRUE_CLUES).includes(c))) stats.trueClue += 1;
}

const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const avg = (xs) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0);
const result = {
  n: N, cls: CLS, oathFaction: OATH, style: STYLE, smart: SMART, trueRun: TRUE_RUN,
  nightReached: pct(stats.nightReached, N), nightWin: pct(stats.nightWins, N), nightWinOfReached: pct(stats.nightWins, stats.nightReached),
  deathBeforeNight: pct(stats.deaths - (stats.nightReached - stats.nightWins), N), avgDeathDay: avg(stats.deathDays),
  oathRate: pct(stats.oath, N), avgOathDay: avg(stats.oathDays), tourneyWin: pct(stats.tourney, N), frontClue: pct(stats.trueClue, N),
  expelsPerRun: Math.round((stats.expels / N) * 100) / 100, learnedPerRun: Math.round((stats.learned / N) * 100) / 100,
  stuck: stats.stuck ?? 0, pingPongRuns: pct(stats.pingPong ?? 0, N), killers: Object.fromEntries(Object.entries(stats.killers ?? {}).sort((x, y) => y[1] - x[1])), avgStatSumAtNight: avg(stats.statSum), battlesPerRun: Math.round((stats.battles / N) * 10) / 10,
};
fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(result, null, 2));
console.log(`중원 봇 ${N}판 · ${CLS} · 맹세 ${OATH} · ${STYLE}${SMART ? ' · smart' : ''}`);
console.log(`  그날 밤 도달 ${result.nightReached}% · 밤 승리 ${result.nightWin}% (도달한 판 중 ${result.nightWinOfReached}%) · 밤 전 죽음 ${result.deathBeforeNight}% (평균 ${result.avgDeathDay}일)`);
console.log(`  맹세 ${result.oathRate}% (평균 ${result.avgOathDay}일) · 비무대회 우승 ${result.tourneyWin}% · 핵심 단서 ${result.frontClue}% · 쫓겨남 ${result.expelsPerRun}/판 · 배우기 ${result.learnedPerRun}/판`);
console.log(`  죽인 적: ${Object.entries(result.killers).slice(0, 6).map(([k, v]) => `${k} ${v}`).join(', ')}`);
console.log(`  밤의 능력치 합 ${result.avgStatSumAtNight} (시작 50) · 판당 전투 ${result.battlesPerRun}`);
if (result.pingPongRuns > 25) console.log(`  ⚠ 맹세 전 같은 두 곳을 10일 넘게 오가며 능력치가 그대로인 판 ${result.pingPongRuns}% — 봇이 막혔을 수 있음 (BUG-092)`);
