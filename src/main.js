// 화면 연결: 타이틀 → (프롤로그) → 회귀 → 세력 선택 → 한 판(run) → 죽음/돌파 → 회귀 ...
// 규칙은 src/core 에만 있고, 여기서는 상태를 그리고 입력을 전달함.
import {
  createBattle, startPlayerTurn, playCard, canPlay, endPlayerTurn, runEnemyTurn, takeEvents, intentPreview,
  playerHitChance, playerEvasion, comboActive, useItem, cardPreviewDamage, cardHits, counterDamage, MAGI_MAX,
  foresightPreview, rulePreview, cardCost,
} from './core/battle.js';
import { BAG_SIZE, CONSUMABLES, TREASURES, TREASURE_KIND } from './core/items.js';
import { cardStats, CARDS } from './core/cards.js';
import {
  createMeta, parseMeta, metaReadable, serializeMeta, finishPrologue, startNewRun, recordRunEnd, clearPendingEnding,
  memoryCandidates, validateLoadout, addClue, setPendingMemory, resolvePendingMemory, learnAll, addBonds,
} from './core/meta.js';
import { ENEMIES, TRAITS, RULES as ENEMY_RULES } from './core/enemies.js';
import { EVENTS } from './core/events.js';
import {
  createRun, startEncounter, finishBattle, chooseReward, chooseTreasure, swapRewardItem,
  buyCard, removeCard, leaveShop, chooseEventOption, leaveEvent, serializeRun, parseRun, meetEventNpc, beginNight, foeKey, startPlaceStory,
} from './core/run.js';
import { DAY_LIMIT, daysLeft } from './core/calendar.js';
import {
  PROLOGUE_INTRO, PROLOGUE_AFTER_THUG, PROLOGUE_DEATH, TUTORIAL_1_HINTS, TUTORIAL_2_HINTS,
  wakeLines, deathLines, CLUES, battleIntro, battleOutro, npcIntro,
  trueBridgeLines, SPEAKERS, endingFragments, finaleLines, endingScene,
  worldStartLines, worldNightfallLines, villageLines, worldZoneName, NIGHT_ZONE_NAME, gateLines,
  actLines, ACT_LATE_LIMIT, RAIN_DAY, RAIN_LINES, placeLines, masterLines, MASTER_DECLINE,
} from './story/script.js';
import {
  MASTERS, MASTER_DAYS, MASTER_GAIN, MASTER_FATIGUE, trainWithMaster, declineMaster, buyRumor, firstLifeGoals, FIRST_LIFE_RUNS,
} from './core/regress.js';
import { PLACES } from './core/world.js';
import { WORLD_EVENTS } from './core/world-events.js';
import {
  travel, travelOptions, trainMany, rest, openShop, APPROACHES, DETOUR_DAYS, HUNT_STRENGTH, HUNT_GOLD_MUL,
} from './core/travel.js';
import { STAT_INFO, realmsCrossed } from './core/stats.js';
import {
  renderWorld, hideWorld, animateTravel, renderLearn, renderChoicePanel,
} from './ui/world.js';
import { startGate, startLearn, chooseLearn, GATES } from './core/gates.js';
import { canUpgrade } from './core/cards.js';
import { playDialogue } from './ui/dialogue.js';
import {
  renderTitle, renderRecord, renderSelect, renderMemoryPick, playRegression, hideFlow,
} from './ui/flow.js';
import { createScene, CHEST, FEET, HEAD_Y } from './ui/scene.js';
import { sfx, playMusic, getVolume, setVolume } from './ui/audio.js';
import { DESIGNS, heroArt } from './ui/characters.js';
import { CLASS_NAMES } from './core/schools.js';
import { installTouchTips } from './ui/touch.js';
import { ROUTES } from './core/routes.js';
import { josa } from './core/josa.js';
import {
  cardFace, renderReward, renderTreasure, renderShop, renderEvent, renderEnd,
  openDeck, closePanel, fitCardText, pickCard } from './ui/screens.js';

let PLAYER_ART = 'orthodox-sword'; // 판의 세력·계열에 맞춘 주인공 그림 (8단계, heroArt)
const SAVE_KEY = 'temp-game.meta.v1';
const RUN_KEY = 'temp-game.run.v1'; // 판 중간 저장
const STATUS_INFO = {
  strength: { glyph: '勢', name: '기세', tip: '공격 피해 +' },
  vulnerable: { glyph: '傷', name: '내상', tip: '받는 피해 1.5배, 남은 턴 ' },
  weak: { glyph: '亂', name: '기혈 흐트러짐', tip: '주는 피해 0.75배, 남은 턴 ' },
  poison: { glyph: '毒', name: '중독', tip: '차례 시작에 이만큼 피해 (1씩 줄어듦): ' },
  evasion: { glyph: '輕', name: '경공', tip: '적의 다음 차례 동안 회피율 +10%씩: ' },
  insight: { glyph: '見', name: '간파', tip: '다음 초식이 반드시 명중하고 치명 · 남은 횟수 ' },
  counter: { glyph: '反', name: '반격 자세', tip: '초식으로 공격하면 카드마다 되받는 피해 ' },
  stun: { glyph: '定', name: '굳음', tip: '다음 차례에 움직이지 못함' },
  riposte: { glyph: '反', name: '반격', tip: '적이 한 타 칠 때마다 되받아침 (피하면 2배): ' },
  guard: { glyph: '護', name: '호신', tip: '이번 적 차례에 받는 피해를 막음, 남은 양 ' },
  bind: { glyph: '縛', name: '포박', tip: '다음 내 턴 내공이 줄어듦: -' },
};

const $ = (id) => document.getElementById(id);
const stage = $('stage');

let scene = null;
let meta = createMeta();
let run = null;
let battle = null;
let busy = false;
let worldBusy = false; // BUG-090: 지도·장소 메뉴의 일 하나가 끝날 때까지 (길 떠나는 연출 포함) 다른 입력은 무시 — 키보드도
let enemyActing = false; // 적이 움직이는 동안 예고 말풍선 숨김
let battleCtx = null; // { resolve, interrupt, hints, hintStep }

// ── 저장 ─────────────────────────
let metaBroken = false; // BUG-108: 읽지 못한 회귀 기록 (원본은 .bak 에 남김)
function loadMeta() {
  try {
    const text = window.localStorage.getItem(SAVE_KEY);
    if (text && !metaReadable(text)) {
      metaBroken = true; // 백업이 실패해도 알림은 (리뷰)
      try {
        window.localStorage.setItem(`${SAVE_KEY}.bak`, text);
      } catch {
        // 저장 공간이 모자라면 백업은 못 남김
      }
    }
    meta = text ? parseMeta(text) : createMeta();
  } catch {
    meta = createMeta();
  }
}

function saveMeta() {
  try {
    window.localStorage.setItem(SAVE_KEY, serializeMeta(meta));
  } catch {
    // 저장이 막힌 환경(사생활 보호 모드 등)에서는 이번 접속 동안만 유지
  }
}

// 판 중간 저장: 전투 밖 화면에 들어설 때마다 (전투 중 새로고침하면 그 전투를 처음부터)
function saveRun() {
  if (!run || run.phase === 'victory' || run.phase === 'defeat') return;
  try {
    window.localStorage.setItem(RUN_KEY, serializeRun(run));
  } catch {
    // 저장이 막힌 환경
  }
}

function loadRun() {
  try {
    const text = window.localStorage.getItem(RUN_KEY);
    if (!text) return null;
    const run = parseRun(text);
    if (!run && JSON.parse(text)?.v === 1) {
      // 옛 3구역 지도 판의 저장 (17-D 에서 지운 방식): 이어갈 수 없음을 한 번 알리고 지움
      window.localStorage.removeItem(RUN_KEY);
      setTimeout(() => showBanner('옛 지도 판의 저장은 이어갈 수 없다 — 회귀 기록은 그대로 남았다', '#f2c14e', 3200), 400);
    }
    return run;
  } catch {
    return null;
  }
}

function clearRun() {
  try {
    window.localStorage.removeItem(RUN_KEY);
  } catch {
    // 무시
  }
}

// ── 화면 크기 맞추기 ─────────────────────────
function fit() {
  const s = Math.min(window.innerWidth / 960, window.innerHeight / 540);
  stage.style.setProperty('--scale', s.toFixed(4));
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 150));
fit();
installTouchTips();

function setZone(text) {
  document.querySelector('#topbar .zone').textContent = text;
}

function setScreen(name) {
  stage.dataset.screen = name;
  // BUG-090 (리뷰): 지도 위에 패널·대사가 떠 있는 동안 뒤의 지도는 키보드로도 못 건드림
  if (name !== 'map') $('map-screen').inert = true;
  if (name !== 'battle') $('turn-label').textContent = '';
}

// ── 타이틀 ─────────────────────────
async function replayEnding() {
  const pe = meta.pendingEnding;
  setZone(NIGHT_ZONE_NAME); // BUG-103: run 없이 돌아도 옛 구역 이름이 남지 않게
  scene.setBackground('inn');
  setScreen('story');
  // 엔딩 다시 보기: 그 판에 함께한 이들 (12단계), 편·능력치 (17-C 편 없는 생·이번 생의 이름)
  const r = { allies: pe.allies ?? [], mode: pe.mode ?? undefined, faction: pe.faction ?? null, stats: pe.stats ?? undefined };
  await playDialogue(endingScene(pe.kind, meta, r));
  setScreen('panel');
  renderEnd({
    phase: 'victory', trueWin: pe.kind === 'true', floor: pe.floor, day: pe.day, battlesWon: pe.battlesWon, deck: { length: pe.deck }, gold: pe.gold,
  }, showTitle, { regress: pe.kind !== 'true' && !!meta.pendingMemory });
  clearPendingEnding(meta);
  saveMeta();
}

function showTitle() {
  run = null;
  battle = null;
  playMusic(meta.prologueDone ? 'title' : 'inn');
  closePanel();
  hideWorld();
  hint(null);
  renderRunInfo();
  scene.clearEnemy();
  scene.reset();
  scene.setBackground(meta.prologueDone ? 'arena' : 'inn');
  setScreen('title');
  if (meta.pendingEnding) {
    // 엔딩 대사 중에 나갔던 경우: 엔딩을 다시 보여 줌 (BUG-030). 일반 엔딩이면 그 뒤 기억 고르기로
    replayEnding();
    return;
  }
  if (meta.pendingMemory) {
    // 쓰러진 뒤·일반 엔딩 뒤 기억을 고르기 전에 나갔던 경우
    pickMemoryAndRegress();
    return;
  }
  const saved = meta.prologueDone ? loadRun() : null;
  renderTitle(meta, {
    saved: saved ? {
      zone: `${ROUTES[saved.faction]?.name ?? '무소속'} · ${saved.zone >= 3 ? '청운객잔 · 그날 밤' : `${PLACES[saved.place]?.name ?? ''} · 第 ${Math.min(saved.day, DAY_LIMIT)} 日`}`,
      hp: saved.hp, maxHp: saved.maxHp,
    } : null,
    onContinue: () => {
      hideFlow();
      run = saved;
      show();
    },
    onStart: () => {
      hideFlow();
      if (saved) {
        // 이어하지 않고 새로 시작하면 그 생은 포기한 것으로 (쓰러짐으로 기록, 기억은 없음)
        saved.phase = 'defeat';
        recordRunEnd(meta, saved, { abandoned: true });
        saveMeta();
        clearRun();
      }
      if (meta.prologueDone) beginLife();
      else playPrologue();
    },
    onRecord: () => renderRecord(meta, showTitle),
    onReset: () => {
      meta = createMeta();
      saveMeta();
      clearRun();
      showTitle();
    },
  });
}

// ── 프롤로그 (1회차, 튜토리얼 겸) ─────────────────────────
async function playPrologue() {
  playMusic('inn');
  setZone('청운객잔 · 그날 밤');
  scene.setBackground('inn');
  scene.clearEnemy();
  scene.reset();
  setScreen('story');
  await scene.setEnemy(ENEMIES.drunkThug.art);
  await playDialogue(PROLOGUE_INTRO);

  // 튜토리얼 전투 1: 술 취한 주먹패
  const first = createBattle({ enemyId: 'drunkThug', seed: 11 });
  await runBattle(first, { title: '술 취한 흑도 주먹패 왕삼', hints: TUTORIAL_1_HINTS });
  hint(null);
  setScreen('story');
  // 문이 부서지는 순간부터 자객이 등장
  const burst = PROLOGUE_AFTER_THUG.findIndex((l) => l.text.startsWith('쾅'));
  await playDialogue(PROLOGUE_AFTER_THUG.slice(0, burst));
  await scene.setEnemy('foe-demonic-assassin');
  scene.reset();
  scene.shake(8);
  sfx('door');
  playMusic('boss');
  await playDialogue(PROLOGUE_AFTER_THUG.slice(burst));

  // 튜토리얼 전투 2: 혈영대원 — 이겨도 지는 싸움 (3턴이 지나거나 크게 몰아붙이면 끊김)
  const second = createBattle({ enemyId: 'bloodShadow', seed: 12, playerHp: Math.max(first.player.hp, 40) });
  await runBattle(second, {
    title: '귀면 가면의 자객',
    hints: TUTORIAL_2_HINTS,
    interrupt: (b) => b.turn >= 4 || b.enemy.hp <= b.enemy.maxHp * 0.35,
  });
  hint(null);
  setScreen('story');
  scene.die('player');
  await playDialogue(PROLOGUE_DEATH);

  finishPrologue(meta);
  saveMeta();
  sfx('regress');
  await playRegression();
  beginLife();
}

// ── 한 생의 시작: 회귀 → 세력 선택 → 지도 ─────────────────────────
async function beginLife() {
  setZone('백 일 전');
  playMusic('title');
  // 회차는 세력을 골라 판을 실제로 시작할 때 올림 (선택 화면에서 새로고침해도 늘지 않게) — BUG-003
  battle = null;
  scene.setBackground('arena');
  scene.clearEnemy();
  scene.reset();
  setScreen('story');
  await playDialogue(wakeLines(meta.runs + 1, meta));
  setScreen('title');
  // 15단계: 새 생은 중원 지도 판 — 계열만 고름 (세력은 관문에서 맹세할 때)
  renderSelect(meta, (artKey, memories) => {
    if (!validateLoadout(meta, memories, 1)) return;
    hideFlow();
    startNewRun(meta, { world: true });
    saveMeta();
    run = createRun({
      seed: (Math.random() * 2 ** 31) | 0, extraCards: memories, cls: artKey.split('-')[1], knownClues: meta.clues,
      // 회귀 지식 (11-C): 싸워 본 적·나를 죽인 적·본 적 있는 날짜 사건
      knownFoes: meta.foes, nemesis: foeKey(ENEMIES[meta.lastDeath]), knownDated: meta.dated,
      knownGates: meta.gates, knownRoads: meta.roads, // 16단계 회귀 지식: 넘어 본 관문·걸어 본 길
      knownPlaces: meta.places, // 17-C: 지난 생에 와 본 곳 (장소 첫 대사 first/known — 도착하면 meta.places 가 바뀌므로 스냅숏)
      // 18-A: 해 본 수련(요령)·습격당한 길(매복 선택)·만난 숨은 스승(찾아가기)
      knownTrains: meta.trains, knownAmbush: meta.ambushRoads, knownMasters: meta.masters,
    });
    applyZoneLook();
    startZone();
  }, { world: true });
}

// 구역에 맞는 이름과 배경
function applyZoneLook() {
  const hero = heroArt(run.faction ?? 'orthodox', run.cls ?? 'sword'); // 맹세 전에는 정파 그림 (DESIGN-14)
  if (hero !== PLAYER_ART) {
    PLAYER_ART = hero;
    SPEAKERS.me.art = hero;
    scene.setPlayer(hero);
  }
  // 중원 지도 판: 이름·배경은 지금 있는 곳 (길 위 습격은 숲길)
  const place = PLACES[run.place];
  const night = run.zone >= 3;
  setZone(night ? NIGHT_ZONE_NAME : worldZoneName(place.name, run.day));
  const bg = night ? 'inn' : run.encounter?.road ? 'forest' : place.bg ?? 'arena';
  scene.setBackground(bg);
  playMusic(night ? 'boss' : bg);
}

async function startZone() {
  renderRunInfo();
  setScreen('story');
  await playDialogue(worldStartLines(meta));
  show();
}

// 이번 판에서 알아낸 단서를 회귀 기록에 옮기고 바로 저장 (죽어도 남음)
// 새 단서를 회귀 기록에 저장. banner 가 false 면 알림은 돌려주기만 함 (연출 중 저장 — BUG-068)
function collectClues({ banner = true } = {}) {
  if (!run) return [];
  const found = run.cluesFound.filter((id) => addClue(meta, id));
  if (found.length) saveMeta();
  if (banner) showClueBanners(found);
  return found;
}

function showClueBanners(ids) {
  for (const id of ids) if (Object.hasOwn(CLUES, id)) showBanner(`단서 · ${CLUES[id].title}`, '#9cc4ff', 2200);
}

// ── 한 판 흐름 ─────────────────────────
// 안전망: 판 진행 중 예상치 못한 오류가 나면 (손상된 저장 등) 이 생을 끝내고 타이틀로 — BUG-004
async function show() {
  try {
    await showStep();
  } catch (err) {
    console.error('판 진행 오류', err);
    clearRun();
    run = null;
    battle = null;
    hideFlow();
    showTitle();
    showBanner('저장이 손상되어 이번 생을 이어갈 수 없다', '#ff9a9a', 2600);
  }
}

// 18-A 회귀 지식: 해 본 수련 종목·습격당한 길·만난 스승을 회귀 기록에 (죽어도 남게 바로)
function learnRegress() {
  const a = learnAll(meta, 'trains', Object.keys(run.trainCount ?? {}));
  const b = learnAll(meta, 'ambushRoads', run.ambushRoads);
  const c = learnAll(meta, 'masters', run.mastersMet);
  if (a || b || c) saveMeta();
}

// 18-A 숨은 스승의 특별 수련 (받은 제안이든 찾아감이든)
// 18-D 경지 돌파: 수련으로 능력치가 20·35·50 을 넘으면 징 소리·금빛 번쩍임·얻은 것 (넘었으면 true)
function realmFlash(before) {
  const got = realmsCrossed(before, run.stats);
  if (!got.length) return false;
  sfx('realm');
  stage.classList.remove('realm-flash');
  void stage.offsetWidth;
  stage.classList.add('realm-flash');
  showBanner(`境 ${got.map((g) => `${STAT_INFO[g.key].name} ${g.realm} 경지 — ${g.perk}`).join(' · ')}`, '#ffe08a', 2600);
  return true;
}

// BUG-090: 장소 메뉴 일은 하나씩 — 처리 중(연출·대사 포함)에 온 입력은 버림
async function withWorldLock(fn) {
  if (worldBusy) return;
  worldBusy = true;
  try {
    await fn();
  } finally {
    worldBusy = false;
  }
}

// BUG-106: 경지 배너가 떴는데 곧 대사·사건으로 넘어가면 배너를 먼저 보여 줌
const REALM_HOLD_MS = 1300;
// (리뷰: 장소로 돌아와도 그믐·비 대사가 바로 나올 수 있어 늘 기다림 — 그동안 입력은 worldBusy 로 막힘)
function realmHold(flashed) {
  if (!flashed) return Promise.resolve();
  return new Promise((r) => setTimeout(r, REALM_HOLD_MS));
}

// 길이 열려 있으면 (go 가 travel 로 넘기기 전에 연출할지)
function canTravelTo(to) {
  return !!travelOptions(run).find((o) => o.to === to && o.open);
}

async function doMaster(id) {
  const before = { ...run.stats };
  const r = trainWithMaster(run, id);
  learnRegress();
  if (!r) {
    run.masterOffer = null; // BUG-107: 장소·기간이 안 맞는 제안이면 같은 패널이 되풀이되지 않게
    saveRun();
    show();
    return;
  }
  saveRun();
  setScreen('story');
  await playDialogue(masterLines(id, 'done'));
  const flashed = realmFlash(before);
  if (!flashed) {
    sfx('buff');
    showBanner(`師 ${Object.entries(r.gains).map(([k, n]) => `${STAT_INFO[k].name} +${n}`).join(' · ')} · ${r.days}일`, '#9cc4ff', 1800);
  }
  await realmHold(flashed);
  show();
}

async function showStep() {
  closeFloating();
  collectClues();
  learnRegress();
  saveRun();
  applyZoneLook();
  renderRunInfo();
  closePanel();
  if (run.phase !== 'place') hideWorld();
  if (run.phase !== 'battle') scene.clearEnemy();
  switch (run.phase) {
    case 'place': {
      // 17-C: 관문을 다 넘은 대사(done) → 그믐 → 비 → 장소 첫 대사. 본 것은 대사 전에 run 에 적고 저장 (새로고침해도 한 번)
      const lines = [];
      if (run.gateJustDone) {
        lines.push(...gateLines(run.gateJustDone, meta, run, 'done'));
        run.gateJustDone = null;
      }
      lines.push(...arrivalLines());
      if (lines.length) {
        saveRun();
        setScreen('story');
        await playDialogue(lines);
      }
      if (run.masterOffer) {
        // 18-A 처음 생: 우연히 만난 숨은 스승의 제안 (새로고침해도 다시 물음)
        const id = run.masterOffer;
        const m = MASTERS[id];
        setScreen('story');
        await playDialogue(masterLines(id, 'meet'));
        setScreen('panel');
        renderChoicePanel({
          title: `${m.name}의 제안`,
          sub: '사흘 동안 특별 수련을 받겠는가',
          options: [
            { html: `받는다 <small>${MASTER_DAYS}일 · ${m.stats.map((k) => `${STAT_INFO[k].name} +${MASTER_GAIN}`).join(' · ')} · 피로 +${MASTER_FATIGUE}</small>` },
            { html: '사양한다 <small>날이 가지 않음 · 이 무렵 이곳에 있다는 것은 기억에 남는다</small>' },
          ],
          onPick: async (i) => {
            if (i === 0) {
              await doMaster(id);
              return;
            }
            declineMaster(run);
            learnRegress();
            saveRun();
            setScreen('story');
            await playDialogue(MASTER_DECLINE);
            show();
          },
        });
        break;
      }
      setScreen('map');
      renderWorld(run, worldHandlers(), { goals: (meta.worldRuns ?? 0) <= FIRST_LIFE_RUNS ? firstLifeGoals(run) : [] });
      if (run.gateNotes?.length) {
        // 관문 소식 (입상·맹세·쫓겨남) — 한 번 보여 주고 비움
        const notes = run.gateNotes;
        run.gateNotes = [];
        saveRun();
        notes.forEach((t, i) => setTimeout(() => showBanner(t, '#f2c14e', 2000), i * 1400));
        if (learnAll(meta, 'gates', run.gatesDone)) saveMeta(); // 넘어 본 관문 (회귀 지식: 지름길)
      }
      if (learnAll(meta, 'places', [run.place])) saveMeta(); // 가 본 곳 (회귀 지식)
      // 관문을 막 넘은 대사 뒤에 그곳 이야기가 있으면 이어서 (리뷰 17: 이야기가 맹세 장면보다 먼저 나오던 것)
      if (startPlaceStory(run)) show();
      break;
    }
    case 'learn':
      setScreen('panel');
      renderLearn(run, (i) => { chooseLearn(run, i); show(); }, cardFace);
      break;
    case 'battle': {
      if (run.encounter.bridge) {
        // 진엔딩: 귀면이 쓰러진 자리에 백리현이 걸어 들어옴 (새로고침해도 다시 — BUG-030)
        setScreen('story');
        const bridge = trueBridgeLines(meta.clues); // 날짜 사건에서 본 흰 학·밀명이 있으면 몇 줄 더 (11-B)
        const enter = bridge.findIndex((l) => l.who === 'narr');
        await playDialogue(bridge.slice(0, enter + 1));
        await scene.setEnemy(ENEMIES.baekri.art);
        scene.reset();
        sfx('door');
        renderRunInfo(); // 숨을 고른 뒤의 체력 (BUG-031)
        showBanner('숨을 고른다 · 체력 회복', '#9fe0a0', 1300);
        await playDialogue(bridge.slice(enter + 1));
        delete run.encounter.bridge;
        saveRun();
      }
      const enemyId = run.encounter.enemyId;
      const clue = ENEMIES[enemyId].clue;
      const known = !!clue && meta.clues.includes(clue);
      const b = startEncounter(run);
      // 그날 밤 귀면 앞: 인연이 함께하는 조각 (12단계 finaleLines)
      const intro = enemyId === 'gwimyeon' && run.encounter.final
        ? finaleLines(meta, { allies: run.allies ?? [], giftKept: run.bokiGift === undefined ? true : run.bokiGift })
        : battleIntro(enemyId, known, meta, run);
      if (enemyId === 'gwimyeon' && (run.allies ?? []).includes('sooha') && !meta.met?.soohaNamed) {
        // 그날 밤 함께 싸우며 이름을 밝혔음 (12단계)
        meta.met.soohaNamed = 1;
        saveMeta();
      }
      if (intro?.length) {
        // "쾅―" 으로 시작하는 줄이 있으면 그 순간 적이 들이닥침
        const burst = intro.findIndex((l) => l.text.startsWith('쾅'));
        scene.clearEnemy();
        scene.reset();
        setScreen('story');
        if (burst > 0) {
          await playDialogue(intro.slice(0, burst));
          await scene.setEnemy(b.enemy.art);
          scene.reset();
          scene.shake(8);
          sfx('door');
          await playDialogue(intro.slice(burst));
        } else {
          await scene.setEnemy(b.enemy.art);
          scene.reset();
          await playDialogue(intro);
        }
      }
      const tierLabel = { elite: '고수 · ', boss: '두목 · ' }[b.enemy.tier] ?? '';
      // 승패를 확정·저장 — 규칙상 승패가 정해진 순간(연출 전)에 한 번 (BUG-001·068: 대사·연출 중 새로고침해도 다시 싸우지 않게)
      let committed = false;
      let newClues = [];
      const commit = () => {
        if (committed) return;
        committed = true;
        // 연출이 끝날 때까지 위쪽 체력·은자·행낭은 전투 화면 값으로 (finishBattle 이 run 을 먼저 바꾸므로 — BUG-067·068)
        if (battleCtx) battleCtx.shown = { gold: Math.max(0, run.gold + (b.goldGained ?? 0)) };
        finishBattle(run, b);
        newClues = collectClues({ banner: false });
        if (learnAll(meta, 'gates', run.gatesDone)) saveMeta(); // 넘은 관문 (그날 밤 직전에 넘어도 남게 — 리뷰 16)
        if (learnAll(meta, 'foes', run.knownFoes)) saveMeta(); // 싸워 본 고수·두목 (11-C)
        if (run.phase === 'defeat') {
          // 쓰러짐: 기억 후보까지 바로 기록 (새로고침하면 기억 고르기로 — BUG-002)
          clearRun();
          recordRunEnd(meta, run);
          setPendingMemory(meta, memoryCandidates(run));
          saveMeta();
          run.deathRecorded = true;
          return;
        }
        saveRun();
        if (run.phase === 'victory') {
          // 최종 결전 승리: 엔딩 대사 전에 기록 (엔딩 중 새로고침해도 다시 싸우지 않게)
          clearRun();
          recordRunEnd(meta, run);
          learnAll(meta, 'endings', endingIds(run)); // 모은 결말 (12단계)
          // 일반 엔딩도 다시 백 일 전으로 — 이번 생의 무공 하나를 기억 (진엔딩은 회귀가 끝나므로 없음)
          if (!run.trueWin) setPendingMemory(meta, memoryCandidates(run));
          saveMeta();
          run.recorded = true;
        }
      };
      const result = await runBattle(b, { title: `${tierLabel}${b.enemy.title} ${b.enemy.name}`, boss: b.enemy.tier === 'boss', commit });
      commit();
      battle = null;
      showClueBanners(newClues); // 연출이 끝난 뒤 알림
      // 진엔딩 판: 귀면이 쓰러지면 일반 엔딩 대신 백리현 등장 장면 (다음 전투 시작에서 — encounter.bridge)
      const outro = result !== 'won' ? null
        : enemyId === 'gwimyeon' && run.trueEnding ? null
          : enemyId === 'baekri' ? endingScene('true', meta, run) // 결말 조각 (12단계)·이번 생의 이름 (17-C)
            : enemyId === 'gwimyeon' ? endingScene('normal', meta, run) // 편 없는 생 변주 (17-C)
              : battleOutro(enemyId, known);
      if (outro) {
        setScreen('story');
        await playDialogue(outro);
      }
      show();
      break;
    }
    case 'treasure':
      setScreen('panel');
      renderTreasure(run, (i) => { chooseTreasure(run, i); show(); });
      break;
    case 'reward':
      setScreen('panel');
      renderReward(run, (i) => { chooseReward(run, i); show(); }, (bagIndex) => { swapRewardItem(run, bagIndex); show(); });
      break;
    case 'shop':
      setScreen('panel');
      renderShop(run, {
        onBuy: (i) => { buyCard(run, i); show(); },
        onRemove: (uid) => { removeCard(run, uid); show(); },
        onLeave: () => { leaveShop(run); show(); },
      });
      break;
    case 'event': {
      const ev = EVENTS[run.event.id];
      if (Object.hasOwn(WORLD_EVENTS, run.event.id) && !run.event.result) {
        // 장소 이야기 앞에 아직 못 본 그믐·비·장소 첫 대사 (리뷰 17: 습격·수련 뒤 바로 이야기로 가면 빠지던 것)
        applyZoneLook();
        const lines = arrivalLines();
        if (lines.length) {
          saveRun();
          setScreen('story');
          await playDialogue(lines);
        }
      }
      if (ev.dated && learnAll(meta, 'dated', [run.event.id])) saveMeta(); // 본 날짜 사건은 다음 생 달력에 (11-C)
      if (run.pendingBonds?.length) {
        // 인연 (12단계): 기록에 먼저 옮기고 판에서 비움 (새로고침해도 두 번 세지 않게)
        addBonds(meta, run.pendingBonds);
        run.pendingBonds = [];
        saveMeta();
        saveRun();
      }
      if (ev.npc && !run.event.introDone) {
        // 만남을 판·기록에 함께 저장한 뒤 대사 (새로고침해도 한 번만 셈) — BUG-005
        const n = meetEventNpc(run, meta);
        saveMeta();
        saveRun();
        // 그림 없는 인물은 null (?? 로 넘기면 없는 그림 이름이 되어 멈춤 — 혈영대 막사도 같은 문제였음)
        const ART_OF = {
          cultElder: 'foe-demonic-fist', bloodCamp: null, rival: 'boss-rival',
          crane: null, scout: 'foe-demonic-assassin', advanceCart: 'npc-gangbro', bloodDrill: 'boss-gwimyeon', // 11단계 날짜 사건 (흰 학은 그림 없이)
        };
        const npcArt = Object.hasOwn(ART_OF, ev.npc) ? ART_OF[ev.npc] : `npc-${ev.npc}`;
        if (npcArt) await scene.setEnemy(npcArt);
        else scene.clearEnemy();
        scene.reset();
        setScreen('story');
        await playDialogue(npcIntro(ev.intro ?? ev.npc, n, meta, run));
        scene.clearEnemy();
      }
      setScreen('panel');
      renderEvent(run, {
        onChoose: (i) => { chooseEventOption(run, i); show(); },
        onLeave: () => { leaveEvent(run); show(); },
      });
      break;
    }
    case 'defeat':
      await onDeath();
      break;
    case 'nightfall':
      // 100일: 남은 칸을 건너뛰고 이 구역 두목 → 이기면 그날 밤 (11단계, BUG-082). 중원 지도 판은 곧장 청운객잔
      setScreen('story');
      await playDialogue(worldNightfallLines(run));
      beginNight(run, meta);
      applyZoneLook();
      saveRun();
      show();
      break;
    case 'victory':
      if (!run.recorded) {
        clearRun();
        recordRunEnd(meta, run);
        if (!run.trueWin) setPendingMemory(meta, memoryCandidates(run));
        saveMeta();
      }
      setScreen('panel');
      renderEnd(run, showTitle, { regress: !run.trueWin && !!meta.pendingMemory });
      clearPendingEnding(meta); // 결과 화면까지 봤음 (BUG-030)
      saveMeta();
      break;
    default:
      break;
  }
}

// ── 17-C: 장소에 닿을 때 대사 — 그믐 → 비 → 장소 첫 대사 ─────────────────────────
// 본 것은 run 에 바로 적음 (부르는 쪽이 대사 전에 saveRun)
const MOON_DAYS = [12, 41, 71];
function arrivalLines() {
  const lines = [];
  run.moons ??= [];
  // 그믐: 아직 안 본 것 가운데 오늘까지 온 가장 늦은 하나만. 너무 늦게 닿았으면 건너뜀. 나머지는 본 것으로
  const due = MOON_DAYS.filter((d) => d <= run.day && !run.moons.includes(d));
  if (due.length) {
    const d = Math.max(...due);
    if (run.day - d <= ACT_LATE_LIMIT) lines.push(...actLines(d, run.faction, meta, run));
    run.moons.push(...due);
  }
  // 비: 98일 시작, 99일에 처음 보면 「어제부터」. 100일은 nightfall 이 맡음
  if (!run.rainSeen && (run.day === RAIN_DAY || run.day === RAIN_DAY + 1)) {
    lines.push(...(run.day === RAIN_DAY ? RAIN_LINES.start : RAIN_LINES.late));
    run.rainSeen = true;
  }
  // 장소: 이번 생 처음이면 (지난 생에 와 봤으면 known)
  run.placesSeen ??= [];
  if (!run.placesSeen.includes(run.place)) {
    lines.push(...placeLines(run.place, run));
    run.placesSeen.push(run.place);
  }
  return lines;
}

// ── 15단계 중원 지도 판: 장소에서 하는 일 ─────────────────────────
// 길을 떠남 (approach: 18-A 「여기서 당했다」 길에서 고른 것 — 다른 길은 normal)
// '…으로/로' (ㄹ 받침은 '로')
function toward(name) {
  const code = String(name).charCodeAt(name.length - 1) - 0xac00;
  const b = code >= 0 && code <= 11171 ? code % 28 : 0;
  return `${name}${b && b !== 8 ? '으로' : '로'}`;
}

async function go(to, approach) {
  if (canTravelTo(to)) {
    sfx('step');
    await animateTravel(run.place, to);
  }
  const r = travel(run, to, { approach });
  if (!r) {
    show();
    return;
  }
  if (learnAll(meta, 'roads', run.roadsWalked)) saveMeta(); // 걸어 본 길 (다음 생에 위험 한 단계 아래)
  if (r.kind === 'ambush') showBanner(r.approach === 'hunt' ? `매복을 노렸다! · 기세 +${HUNT_STRENGTH} · ${r.days}일` : `길 위 습격! · ${r.days}일`, '#ff9a7a', 1400);
  else if (r.kind === 'event') showBanner(`길 위에서 · ${r.days}일`, '#f2c14e', 1200);
  else if (r.kind === 'arrive' || r.kind === 'story') showBanner(`${PLACES[to].name} · ${r.days}일${r.approach === 'detour' ? ' · 돌아서 왔다' : ''}`, '#f4ead8', 1100);
  if (r.kind === 'story') {
    // 닿자마자 이야기가 일어나도 그 앞에 그믐·비·장소 대사 (17-C) — 배경·이름은 닿은 곳으로 먼저 (리뷰 17)
    applyZoneLook();
    renderRunInfo();
    const lines = arrivalLines();
    if (lines.length) {
      saveRun();
      setScreen('story');
      await playDialogue(lines);
    }
  }
  show();
}

// BUG-090: 모든 장소 메뉴 일은 withWorldLock 으로 감쌈
function worldHandlers() {
  return Object.fromEntries(Object.entries(worldHandlersRaw()).map(([k, fn]) => [k, (...a) => withWorldLock(() => fn(...a))]));
}

function worldHandlersRaw() {
  return {
    onTravel: async (to) => {
      const opt = travelOptions(run).find((o) => o.to === to);
      if (opt?.open && opt.ambushKnown) {
        // 18-A 「여기서 당했다」: 지난 생에 습격당한 길 — 셋 중 고름
        setScreen('panel');
        renderChoicePanel({
          title: '여기서 당했다',
          sub: `지난 생에 ${PLACES[run.place].name}에서 ${toward(PLACES[to].name)} 가는 길에서 습격을 당했다.`,
          options: [
            { html: `돌아간다 <small>${opt.days + DETOUR_DAYS}일 · 이번 길에는 습격도 기연도 없다</small>` },
            { html: `그대로 간다 <small>${opt.days}일 · 위험 그대로</small>` },
            { html: `매복을 노린다 <small>${opt.days}일 · 반드시 싸움 · 첫 턴 기세 +${HUNT_STRENGTH} · 은자 ×${HUNT_GOLD_MUL}</small>` },
          ],
          onPick: (i) => withWorldLock(() => go(to, APPROACHES[i])),
          onCancel: () => show(),
        });
        return;
      }
      await go(to, 'normal');
    },
    onTrain: async (id, times) => {
      const before = { ...run.stats };
      const r = trainMany(run, id, times);
      if (!r) return;
      const t = r.train;
      const flashed = realmFlash(before);
      await realmHold(flashed);
      if (!flashed) {
        sfx('buff');
        showBanner(`修 ${STAT_INFO[t.main].name} +${r.main}${t.sub ? ` · ${STAT_INFO[t.sub].name} +${r.sub}` : ''} · ${r.sessions * 2}일${r.knack ? ' · 요령' : ''}${r.interrupted ? ' — 수련 중에 무슨 일이' : ''}`, '#f2c14e', 1700);
      }
      show();
    },
    onMaster: async (id) => {
      // 18-A 지난 생에 만난 스승을 찾아감 (확정)
      setScreen('story');
      await playDialogue(masterLines(id, 'visit'));
      await doMaster(id);
    },
    onRumor: () => {
      const r = buyRumor(run);
      if (!r) return;
      if (learnAll(meta, 'dated', [r.id])) saveMeta(); // 다음 생 달력에도
      sfx('buff');
      showBanner(`소문: ${r.from}~${r.to}일, ${r.place}에서 ${r.title}`, '#f2c14e', 2600);
      show();
    },
    onRest: ({ rough, upgrade }) => {
      const done = (uid) => {
        const r = rest(run, { rough, upgradeUid: uid });
        if (r?.ambush) showBanner('노숙하던 밤, 습격이다!', '#ff9a7a', 1400);
        else if (r) {
          sfx('heal');
          showBanner(`息 체력 +${r.healed} · 피로 −${r.fatigue}${r.upgraded ? ` · 『${CARDS[r.upgraded].name}』 복습` : ''}`, '#9fe0a0', 1500);
        }
        show();
      };
      const cards = run.deck.filter(canUpgrade);
      if (upgrade && cards.length) {
        setScreen('panel');
        pickCard(run, '복습할 무공을 고르시오', cards, { preview: true }, done, () => show());
      } else done(null);
    },
    onShop: () => {
      if (openShop(run)) show();
    },
    onGate: async (id) => {
      const first = !run.gateProgress?.[id];
      if (first) {
        setScreen('story');
        await playDialogue(gateLines(id, meta, run));
      }
      if (startGate(run, id)) show();
      else show();
    },
    onLearn: (sch) => {
      if (startLearn(run, sch)) show();
    },
    onTalk: async () => {
      setScreen('story');
      await playDialogue(villageLines(run));
      show();
    },
  };
}

async function onDeath() {
  // 고를 기억 후보까지 먼저 저장 (죽음 대사 중 새로고침해도 다시 고르게) — BUG-002
  // 전투에서 쓰러졌으면 승패가 정해진 순간 이미 기록함 (BUG-068)
  if (!run.deathRecorded) {
    clearRun();
    recordRunEnd(meta, run);
    setPendingMemory(meta, memoryCandidates(run));
    saveMeta();
  }
  setScreen('story');
  await playDialogue(deathLines(run.lastEnemyName ?? '적'));
  run = null;
  await pickMemoryAndRegress();
}

// 기억할 무공 고르기 → 회귀 → 새 생
async function pickMemoryAndRegress() {
  $('flash').className = '';
  setScreen('title');
  await new Promise((resolve) => {
    renderMemoryPick(meta.pendingMemory ?? [], meta, (id) => {
      resolvePendingMemory(meta, id);
      saveMeta();
      resolve();
    });
  });
  hideFlow();
  renderRunInfo();
  sfx('regress');
  await playRegression();
  beginLife();
}

function renderRunInfo() {
  const info = document.querySelector('.run-info');
  info.hidden = !run;
  $('treasures').hidden = !run;
  if (!run) return;
  $('treasures').innerHTML = run.treasures.map((id) => {
    const t = TREASURES[id];
    return `<span class="tr-chip ${t.kind}" title="${t.name} (${TREASURE_KIND[t.kind]}·영구): ${t.desc}">${t.glyph}</span>`;
  }).join('');
  const shown = battle ? battleCtx?.shown : null; // 승패가 정해진 뒤 연출 중
  const fighting = !!battle && (run.phase === 'battle' || !!shown);
  const bag = fighting ? battle.bag : run.bag;
  $('bag-top').innerHTML = `囊 ${bag.length}/${BAG_SIZE}`;
  $('bag-top').title = bag.length
    ? `행낭: ${bag.map((id) => `${CONSUMABLES[id].name}(${CONSUMABLES[id].desc})`).join(', ')}`
    : '행낭이 비었다 (전투 중에 한 번 쓰는 물품)';
  const hp = fighting ? view?.php ?? battle.player.hp : run.hp;
  $('run-hp').textContent = `❤ ${hp}/${run.maxHp}`;
  const gold = shown ? shown.gold : fighting ? Math.max(0, run.gold + battle.goldGained) : run.gold;
  $('run-gold').textContent = `銀 ${gold}`;
  // 백 일 달력 (11단계): 남은 열흘부터 붉게
  const day = Math.min(run.day ?? 1, DAY_LIMIT);
  $('run-day').textContent = run.zone >= 3 ? '第 百 日 · 밤' : `第 ${day} 日`;
  $('run-day').title = run.zone >= 3 ? '그날 밤' : `백 일 달력: 그날 밤까지 ${daysLeft(run)}일 (100일이 되면 어디에 있든 청운객잔으로)`;
  $('run-day').classList.toggle('late', run.zone < 3 && daysLeft(run) <= 10);
  $('deck-button').textContent = `덱 ${run.deck.length}`;
}

$('deck-button').addEventListener('click', () => run && openDeck(run));

// 버튼·칸을 누를 때 작은 소리 (카드는 따로)
document.addEventListener('click', (e) => {
  if (e.target.closest('.btn, .map-node, .choice, .option, .item-face, .sg-cell, #deck-button, .bag-slot')) sfx('click');
});

// 소리 설정 (위쪽 막대의 音 버튼)
$('sound-button').addEventListener('click', () => {
  const panel = $('sound-panel');
  panel.hidden = !panel.hidden;
  if (!panel.hidden) {
    panel.querySelector('[data-kind="music"]').value = Math.round(getVolume('music') * 100);
    panel.querySelector('[data-kind="sfx"]').value = Math.round(getVolume('sfx') * 100);
  }
});
document.querySelectorAll('#sound-panel input[type="range"]').forEach((input) => {
  input.addEventListener('input', () => {
    setVolume(input.dataset.kind, Number(input.value) / 100);
    if (input.dataset.kind === 'sfx') sfx('click');
  });
});

// ── 전투 ─────────────────────────
// 전투 하나를 진행하고, 끝나면(승리·패배·연출로 중단) 결과를 돌려줌
async function runBattle(b, { title, hints = null, interrupt = null, boss = false, commit = null }) {
  busy = true;
  battle = b;
  if (run) run.lastEnemyName = b.enemy.name;
  if (b.enemy.tier === 'elite' || b.enemy.tier === 'boss') playMusic('boss');
  await fadeOut();
  $('flash').className = '';
  await scene.setEnemy(b.enemy.art);
  scene.reset();
  setScreen('battle');
  $('hand').replaceChildren();
  startPlayerTurn(b);
  // 첫 턴의 보물 발동은 이름표 뒤에 보여 줌 (나머지 첫 턴 이벤트는 생략) — BUG-011
  const opening = takeEvents(b).filter((e) => e.type === 'treasure' || (e.type === 'status' && e.target === 'player'));
  busy = false;
  const done = new Promise((resolve) => {
    battleCtx = { resolve, interrupt, hints, hintStep: 0, commit };
  });
  render();
  fadeIn();
  if (b.enemy.tier === 'elite' || b.enemy.tier === 'boss') {
    nameCard(b.enemy.tier === 'boss' ? '두목' : '고수', b.enemy.name, b.enemy.title);
    sfx('gong');
  } else {
    showBanner(title, boss ? '#ff8a7a' : '#f2c14e', 1400);
  }
  if (hints) hint(hints.start);
  if (opening.length) {
    busy = true;
    wait(900).then(async () => {
      await playEvents(opening);
      busy = false;
      if (battle === b && b.phase === 'player') render();
    });
  }
  return done;
}

function endBattle(result) {
  const ctx = battleCtx;
  if (!ctx) return;
  battleCtx = null;
  closeFloating(); // 연출 중에 연 덱 창이 대사·다음 화면까지 따라가지 않게 — BUG-020
  busy = true;
  ctx.resolve(result);
}

function checkInterrupt() {
  if (battleCtx?.interrupt && battle && battle.phase === 'player' && battleCtx.interrupt(battle)) {
    endBattle('interrupted');
  }
}

function render() {
  if (!battle) return;
  renderStatus();
  renderControls();
}

// 연출 중 화면 값: 재생 중인 이벤트가 일어난 순간의 체력·턴 (규칙은 이미 끝까지 계산돼 있음 — BUG-067)
let view = null;
const shownHp = (who) => (view ? (who === 'enemy' ? view.ehp : view.php) : battle[who].hp);

function renderStatus() {
  const s = battle;
  $('turn-label').textContent = `제 ${view?.turn ?? s.turn} 턴`;
  renderUnit($('player-info'), '나', run ? `${ROUTES[run.faction]?.name ?? (run.mode === 'world' ? '무소속' : '정파')} ${CLASS_NAMES[run.cls] ?? '검객'}` : '떠돌이 무인', s.player, 'player', view?.php);
  renderUnit($('enemy-info'), s.enemy.name, s.enemy.title, s.enemy, 'enemy', view?.ehp);
  renderIntent();
  renderRunInfo();
}

function renderControls() {
  const s = battle;
  $('energy-value').textContent = `${s.player.energy}/${s.player.maxEnergy}`;
  $('energy').classList.toggle('empty', s.player.energy === 0);
  $('draw-count').textContent = `뽑을 패 ${s.drawPile.length}`;
  $('discard-count').textContent = `버린 패 ${s.discard.length}`;
  $('end-turn').disabled = busy || s.phase !== 'player';
  renderBag();
  renderHand();
}

// 머리 위: 이름 / 소속 / 체력 / 상태 효과 (방어 수치는 없음)
function renderUnit(el, name, title, u, who, hpShown = u.hp) {
  if (!el.firstChild) {
    el.innerHTML = `
      <div class="name"></div><div class="title"></div>
      <div class="hpbar"><div class="fill"></div><div class="text"></div></div>
      <div class="statuses"></div>`;
  }
  el.style.left = `${FEET[who].x}px`;
  el.style.top = `${HEAD_Y[who] - 56}px`;
  el.querySelector('.name').textContent = name;
  el.querySelector('.title').textContent = title;
  el.querySelector('.fill').style.width = `${(hpShown / u.maxHp) * 100}%`;
  el.querySelector('.hpbar .text').textContent = `${hpShown} / ${u.maxHp}`;
  const st = el.querySelector('.statuses');
  const chips = Object.entries(u.status)
    .filter(([k, v]) => (v > 0 || (k === 'strength' && v < 0)) && STATUS_INFO[k])
    .map(([k, v]) => {
      const label = k === 'evasion' ? `${playerEvasion(battle)}%` : k === 'stun' || k === 'insight' ? '' : v;
      const tipValue = k === 'stun' ? '' : k === 'counter' && who === 'enemy' ? counterDamage(battle) : v;
      if (k === 'strength' && v < 0) return `<span class="st strength neg" title="${STATUS_INFO[k].name}: 기세를 빼앗겨 공격 피해 ${v}">${STATUS_INFO[k].glyph}<b>${v}</b></span>`;
      return `<span class="st ${k}" title="${STATUS_INFO[k].name}: ${STATUS_INFO[k].tip}${tipValue}">${STATUS_INFO[k].glyph}<b>${label}</b></span>`;
    });
  if (who === 'player') {
    if (battle.traps?.length) chips.push(`<span class="st trap" title="깔아 둔 함정: 적이 공격하는 순간 발동 (${battle.traps.map((t) => CARDS[t.card].name).join(', ')})">陷<b>${battle.traps.length}</b></span>`);
    if (battle.powers?.length) chips.push(`<span class="st power" title="심법 유지: 매 턴 시작에 발동 (${battle.powers.map((t) => CARDS[t.card].name).join(', ')})">心<b>${battle.powers.length}</b></span>`);
    el.querySelector('.magi')?.remove();
    if (battle.faction === 'demonic' || battle.magiOnHit || u.magi > 0) {
      el.insertAdjacentHTML('beforeend', `<div class="magi" title="마기(魔氣): 체력을 대가로 쓰거나 맞으면 쌓인다. 마기 6마다 초식 피해 +1 (최대 +3), 마기를 쓰는 무공은 한꺼번에 피해로 바꾼다 (최대 ${MAGI_MAX})"><span>魔</span><i><b style="width:${(u.magi / MAGI_MAX) * 100}%"></b></i><em>${u.magi}</em></div>`);
    }
  }
  if (who === 'enemy') {
    // 점혈 게이지와 타고난 특성
    if (u.status.point > 0) chips.push(`<span class="st point" title="점혈: ${u.pointMax} 이 되면 한 차례 굳음">穴<b>${u.status.point}/${u.pointMax}</b></span>`);
    // 13단계 고유 게이지·철포삼 꺼짐
    const rp = rulePreview(battle);
    if (rp.rule && !rp.rule.display) chips.push(`<span class="st rule${rp.rule.done ? ' done' : ''}" title="${rp.rule.name}: ${rp.rule.desc}">${rp.rule.glyph}<b>${rp.rule.done ? '完' : `${rp.rule.v}/${rp.rule.max}`}</b></span>`);
    if (rp.rule?.display) {
      // 18-B 두목 규칙: 게이지 대신 지금 값 (덫·강기·혈지·외운 초식)
      const val = { snare: rp.snares, aegis: rp.aegis, bloodAltar: rp.bloodMark, readWrist: rp.readCard ? CARDS[rp.readCard]?.name : '—' }[rp.rule.id];
      chips.push(`<span class="st rule" title="${rp.rule.name}: ${rp.rule.desc}">${rp.rule.glyph}<b>${val ?? 0}</b></span>`);
    }
    if (rp.ironOff > 0 && u.traits.includes('ironBody')) chips.push(`<span class="st rule" title="철포삼이 꺼졌다: 첫 일격도 제 피해 (남은 차례 ${rp.ironOff})">鐵<b>✕</b></span>`);
    const traits = [];
    if (u.evasion > 0) traits.push(`<span class="trait" title="경신술: 회피율 ${u.evasion}%">迅 ${u.evasion}%</span>`);
    for (const t of u.traits) traits.push(`<span class="trait" title="${TRAITS[t].name}: ${TRAITS[t].desc}">${TRAITS[t].glyph} ${TRAITS[t].name}</span>`);
    el.querySelector('.traits')?.remove();
    if (traits.length) el.insertAdjacentHTML('beforeend', `<div class="traits">${traits.join('')}</div>`);
  }
  st.innerHTML = chips.join('');
}

function renderIntent() {
  const el = $('intent');
  const s = battle;
  if (enemyActing || s.phase === 'won' || s.phase === 'lost') {
    el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
  const it = intentPreview(s);
  el.classList.toggle('charge', !!it.charge);
  el.classList.toggle('stunned', !!it.stunned);
  if (it.stunned) {
    el.innerHTML = '<span class="label">혈도가 막혔다</span><span class="buf">定 이번 차례는 움직이지 못함</span>';
    return;
  }
  if (it.hidden) {
    el.innerHTML = '<span class="label">허초 · 수를 숨겼다</span><span class="atk">? ? ?</span>';
    return;
  }
  if (it.foiled) {
    el.innerHTML = `<span class="label">${it.name}</span><span class="react on">斷 무산됨 · 이번 차례는 헛수</span>${foresightLine()}`;
    return;
  }
  const parts = [];
  if (it.damage) parts.push(`<span class="atk">⚔ ${it.damage}${it.hits > 1 ? ` × ${it.hits}` : ''}</span><span class="acc">명중 ${it.hitChance}%</span>`);
  if (it.strength) parts.push(`<span class="buf">勢 +${it.strength}</span>`);
  if (it.counter) parts.push(`<span class="buf">反 반격 ${it.counter}${it.counterOnce ? ' · 첫 초식만' : ''}</span>`);
  if (it.bind) parts.push(`<span class="deb">縛 내공 -${it.bind}</span>`);
  if (it.backlashDamage) parts.push(`<span class="react on">毒 역류 · 회복 대신 피해 ${it.backlashDamage}, 굳음</span>`);
  if (it.selfAfter) parts.push('<span class="react seek">뒤에 무방비</span>');
  if (it.heal) parts.push(`<span class="buf">회복 ${it.heal}</span>`);
  if (it.vulnerable) parts.push(`<span class="deb">傷 ${it.vulnerable}</span>`);
  if (it.weak) parts.push(`<span class="deb">亂 ${it.weak}</span>`);
  if (it.poison) parts.push(`<span class="deb">毒 ${it.poison}</span>`);
  const label = it.charge ? `필살 · ${it.name}` : it.reacted ? `應 응수 · ${it.name}` : `다음 초식 · ${it.name}`;
  const brk = it.charge
    ? `<span class="break">파기 ${Math.min(it.breakProgress, it.breakAt)} / ${it.breakAt}</span>` : reactLines();
  el.innerHTML = `<span class="label">${label}</span>${parts.join(' &nbsp;')}${brk}${foresightLine()}`;
  el.title = it.charge ? `필살기: 이번 내 차례에 피해를 ${it.breakAt} 이상 주면 끊고(파기) 굳힐 수 있다`
    : it.counter ? `반격 자세: 다음 내 차례에 초식을 쓰면 카드마다 ${it.counter} 피해를 되받는다`
      : '적이 다음 차례에 할 행동 (명중률은 내 경공에 따라 내려감)';
}

// 이번 판이 본 결말과 결말 조각 (12단계)
function endingIds(r) {
  return [r.trueWin ? 'true' : 'normal', ...endingFragments(r.trueWin ? 'true' : 'normal', meta, r).map((f) => f.id)];
}

// 13단계: 응수(조건을 채우면 의도가 바뀜)·끊기(채우면 무산) 한 줄씩 — 필살 턴에는 파기 줄만
function reactLines() {
  const rp = rulePreview(battle);
  const out = [];
  if (rp.foil?.live) {
    const unit = rp.foil.by === 'dmg' ? '피해' : '타';
    out.push(`<span class="react seek" title="이번 내 차례에 ${rp.foil.need}${unit} 이상이면 이 수가 무산된다">斷 ${rp.foil.label ?? `${rp.foil.need}${unit} → 무산`} ${Math.min(rp.foil.now, rp.foil.need)}/${rp.foil.need}</span>`);
  }
  if (!rp.reacted) {
    for (const r of rp.react.filter((x) => x.live)) {
      const prog = r.key === 'hpPctLt' ? `체력 ${r.now}%` : `${Math.min(r.now, r.need)}/${r.need}`;
      const when = r.atEnd ? '턴이 끝날 때 조건이 맞으면' : '조건을 채우는 순간';
      out.push(`<span class="react ${r.hint}${r.met ? ' on' : ''}" title="${when} 지금 의도가 ${r.to}(으)로 바뀐다 (한 턴에 한 번)">應 ${r.label} · ${prog}${r.atEnd ? ' (턴 끝)' : ''}</span>`);
    }
  }
  return out.join('');
}

// 회귀 지식 (11-C): 지난 생에 싸워 본 적은 그다음 수까지
function foresightLine() {
  const f = foresightPreview(battle);
  if (!f) return '';
  if (f.unknown) return '<span class="fore">回 그다음 · 수가 일정하지 않다</span>';
  const bits = [];
  if (f.damage) bits.push(`⚔ ${f.damage}${f.hits > 1 ? ` × ${f.hits}` : ''}`);
  if (f.strength) bits.push(`勢 +${f.strength}`);
  if (f.counter) bits.push(`反 ${f.counter}`);
  if (f.heal) bits.push(`회복 ${f.heal}`);
  return `<span class="fore" title="지난 생에 겪어 본 수 (회귀 지식) · 지금대로면${f.maybe ? ' · 2단계·응수로 바뀔 수 있다' : ''}">回 그다음 · ${f.charge ? '필살 ' : ''}${f.name}${bits.length ? ` ${bits.join(' ')}` : ''}${f.maybe ? ' ?' : ''}</span>`;
}

// 행낭: 전투 중 한 번 쓰는 물품 (내공 안 씀)
function renderBag() {
  const el = $('bag');
  const s = battle;
  el.replaceChildren();
  for (let i = 0; i < BAG_SIZE; i++) {
    const id = s.bag[i];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `bag-slot${id ? '' : ' empty'}`;
    if (id) {
      const it = CONSUMABLES[id];
      b.innerHTML = `<span>${it.glyph}</span><small>${it.name}</small>`;
      b.title = `${it.name}: ${it.desc} (눌러서 사용)`;
      b.disabled = busy || s.phase !== 'player';
      b.addEventListener('click', () => onItem(i));
    } else {
      b.disabled = true;
    }
    el.appendChild(b);
  }
}

async function onItem(index) {
  if (busy || !battle || battle.phase !== 'player') return;
  if (!useItem(battle, index)) return;
  busy = true;
  renderControls();
  await playEvents(takeEvents(battle));
  if (!battleCtx) return;
  busy = false;
  if (battle.phase === 'player') render();
  checkInterrupt();
}

function renderHand() {
  const handEl = $('hand');
  const s = battle;
  const existing = new Map([...handEl.children].map((el) => [Number(el.dataset.uid), el]));
  const keep = new Set(s.hand.map((c) => c.uid));

  for (const [uid, el] of existing) if (!keep.has(uid)) el.remove();

  s.hand.forEach((card, i) => {
    let el = existing.get(card.uid);
    if (!el) {
      el = cardFace(card, { tag: 'button', showKey: true });
      el.dataset.uid = card.uid;
      el.dataset.cardId = card.id;
      el.style.animationDelay = `${i * 50}ms`;
      el.addEventListener('click', () => onCard(card.uid, el));
    }
    handEl.appendChild(el); // 순서 유지
    el.querySelector('.key').textContent = i < 9 ? i + 1 : '';
    const stats = cardStats(card);
    const hitEl = el.querySelector('.hit');
    if (stats.damage) {
      // 실제로 들어갈 한 타 피해 (기세·내상·흐트러짐·연계·보물 반영)
      const dmg = cardPreviewDamage(s, stats);
      const hits = cardHits(s, stats);
      const descEl = el.querySelector('.desc');
      const first = hits > 1 ? `피해 ${dmg} × ${hits}` : `피해 ${dmg}`;
      const rest = stats.desc.split('\n').slice(1).join('\n');
      descEl.innerHTML = `<span><b class="dmg-now${dmg > stats.damage ? ' up' : dmg < stats.damage ? ' down' : ''}">${first}</b>${rest ? `\n${rest}` : ''}</span>`;
      const ch = playerHitChance(s, stats);
      hitEl.textContent = `명중 ${ch}%`;
      hitEl.classList.toggle('low', ch < 70);
      hitEl.classList.toggle('sure', ch >= 100);
    }
    if (stats.burst) {
      let dmg = s.enemy.status.poison * stats.burst;
      if (s.enemy.status.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
      // 첫 줄("중독 × n 피해")을 지금 들어갈 피해로 바꿈 (BUG-027)
      const rest = stats.desc.split('\n').slice(1).join('\n');
      el.querySelector('.desc').innerHTML = `<span><b class="dmg-now${dmg > 0 ? ' up' : ' down'}">피해 ${dmg} (중독×${stats.burst})</b>${rest ? `\n${rest}` : ''}</span>`;
      hitEl.textContent = '필중';
      hitEl.classList.add('sure');
    }
    fitCardText(el);
    el.classList.toggle('combo-on', comboActive(s) && !!(stats.combo || stats.comboHits || stats.perAttack));
    const playable = !busy && canPlay(s, card.uid);
    el.classList.toggle('disabled', !playable);
    el.setAttribute('aria-disabled', String(!playable));
  });
  handEl.classList.toggle('crowded', s.hand.length > 6);
}

// ── 튜토리얼 도움말 ─────────────────────────
function hint(text) {
  const el = $('hint');
  el.hidden = !text;
  el.textContent = text ?? '';
}

function advanceHint(trigger) {
  const h = battleCtx?.hints;
  if (!h) return;
  if (trigger === 'play' && battleCtx.hintStep === 0 && h.afterPlay) {
    battleCtx.hintStep = 1;
    hint(h.afterPlay);
  } else if (trigger === 'noEnergy' && battleCtx.hintStep <= 1 && h.noEnergy) {
    battleCtx.hintStep = 2;
    hint(h.noEnergy);
  } else if (trigger === 'turn' && battle.turn >= 3) {
    hint(null);
  }
}

// ── 입력 ─────────────────────────
async function onCard(uid, el) {
  if (busy || !battle || battle.phase !== 'player') return;
  if (!playCard(battle, uid)) {
    el.classList.remove('denied');
    void el.offsetWidth;
    el.classList.add('denied');
    const card = battle.hand.find((c) => c.uid === uid);
    if (card && cardCost(battle, cardStats(card)) > battle.player.energy) showBanner('내공이 부족하다', '#ff9a9a', 700);
    return;
  }
  busy = true;
  sfx('card');
  flyCard(el, cardStats({ id: el.dataset.cardId ?? 'strike' }).type);
  renderControls(); // 카드는 바로 손에서 빠지고, 체력은 맞는 순간에 줄어듦
  await playEvents(takeEvents(battle));
  if (!battleCtx) return;
  busy = false;
  advanceHint('play');
  if (battle.player.energy === 0) advanceHint('noEnergy');
  if (battle.phase === 'player') render();
  checkInterrupt();
}

async function onEndTurn() {
  if (busy || !battle || !endPlayerTurn(battle)) return;
  busy = true;
  const handEvents = takeEvents(battle); // 던져진 암기, 입마의 대가
  if (handEvents.length) {
    renderControls();
    await playEvents(handEvents);
    if (!battleCtx) return;
  }
  enemyActing = true;
  render();
  await wait(350);
  runEnemyTurn(battle);
  await playEvents(takeEvents(battle));
  enemyActing = false;
  if (!battleCtx) return;
  busy = false;
  render();
  advanceHint('turn');
  checkInterrupt();
}

$('end-turn').addEventListener('click', onEndTurn);

// 떠 있는 작은 창 (덱 보기·음량). 새 창을 만들면 여기에 추가 — BUG-020·021
const FLOATING = ['deck-modal', 'sound-panel'];

function closeFloating() {
  for (const id of FLOATING) $(id).hidden = true;
}

// 창·대사가 떠 있으면 전투 키 입력을 막음 (Esc 는 떠 있는 창 닫기) — BUG-006·021
function inputBlocked() {
  return FLOATING.some((id) => !$(id).hidden) || !$('dialogue').hidden || !$('panel').hidden || !$('flow').hidden;
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && FLOATING.some((id) => !$(id).hidden)) {
    closeFloating();
    return;
  }
  if (inputBlocked()) return;
  if (!battle || stage.dataset.screen !== 'battle') return;
  if (e.key >= '1' && e.key <= '9') {
    const card = battle.hand[Number(e.key) - 1];
    if (card) onCard(card.uid, $('hand').querySelector(`[data-uid="${card.uid}"]`));
  } else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
    e.preventDefault();
    onEndTurn();
  }
});

// ── 연출 ─────────────────────────
const STATUS_POPUP = {
  cleanse: '해독',
  strength: '기세', vulnerable: '내상', weak: '흐트러짐', poison: '중독', evasion: '경공', insight: '간파', counter: '반격 자세', point: '점혈', riposte: '반격', guard: '호신', bind: '포박',
};

// 연타 중인 쪽 (상대 앞에 머물러 있음) — 연타가 끝나면 돌아옴
let engaged = null;
function releaseHold() {
  if (engaged) scene.release(engaged);
  engaged = null;
}
// 연타의 다음 타인지 (같은 쪽이 이어 치는 중)
function isFollowUp(ev, from) {
  return (ev.of ?? 1) > 1 && ev.hit > 0 && engaged === from;
}
// 휘두르기: 첫 타는 계열 동작 전체, 연타 다음 타는 머문 채 짧게
async function swing(ev, from) {
  if (isFollowUp(ev, from)) {
    swingSound(from, ev.item);
    await wait(scene.strike(from));
    return;
  }
  releaseHold();
  swingSound(from, ev.item);
  const multi = (ev.of ?? 1) > 1;
  await wait(scene.attack(from, { hold: multi }));
  if (multi) engaged = from;
}
function endOfSwing(ev, from, target) {
  if (engaged === from && ((ev.hit ?? 0) >= (ev.of ?? 1) - 1 || battle[target].hp <= 0)) releaseHold();
}
// 맞는 순간: 피해만큼 화면을 잠깐 멈추고(히트스톱) 카메라를 당김
async function impact(target, amount, crit) {
  const stop = crit ? 120 : Math.min(95, 35 + amount * 2.5);
  scene.hitstop(stop);
  scene.punch(target, crit ? 1.6 : Math.min(1.2, 0.3 + amount / 14));
  await wait(stop);
}

// 컷신: 캔버스 연출 + 그 위 화면 요소(배너·정보창·손패)를 잠깐 가림 (BUG-069)
let cutinTimer = 0;
function cutin(who, name) {
  const ms = scene.cutin(who, name);
  const stage = $('stage');
  stage.classList.add('cutin');
  clearTimeout(cutinTimer);
  cutinTimer = setTimeout(() => stage.classList.remove('cutin'), ms);
  return ms;
}

async function playEvents(events) {
  // 승패가 정해졌으면 연출 전에 먼저 저장 (BUG-068)
  if (battle && (battle.phase === 'won' || battle.phase === 'lost')) battleCtx?.commit?.();
  try {
    await playEventList(events);
  } finally {
    view = null;
  }
}

async function playEventList(events) {
  for (const ev of events) {
    if (ev.at) view = ev.at;
    if (engaged && !((ev.type === 'damage' || ev.type === 'miss') && (ev.of ?? 1) > 1 && ev.hit > 0)) releaseHold();
    switch (ev.type) {
      case 'play': {
        // 큰 초식(내공 2 이상·희귀): 필살 연출 — 화면이 어두워지고 이름이 크게
        const c = cardStats({ id: ev.card });
        if (ev.attack && (c.cost >= 2 || c.rarity === 'rare')) {
          // 컷신: 큰 그림이 띠 안으로 들어오고 기술 이름 (10단계)
          sfx('gong');
          await wait(cutin('player', c.name) - 120);
        }
        break;
      }
      case 'enemyAct':
        if (ev.foiled) {
          sfx('stun');
          showBanner(`${josa(ev.name, '이/가')} 무산되었다`, '#9cd7ff', 1100);
          await wait(600);
          break;
        }
        if (ev.charge) {
          sfx('gong');
          await wait(cutin('enemy', ev.name) - 120);
          break;
        }
        showBanner(ev.name, ev.stunned ? '#9cd7ff' : '#ffb0a0', ev.stunned ? 1100 : 800);
        if (ev.stunned) await wait(700);
        break;
      case 'damage': {
        if (ev.thrown || ev.riposte) {
          // 암기·함정·반격: 공격 동작 없이 바로 꽂힘
          sfx(ev.riposte ? 'hit' : 'stab');
          scene.hit('enemy', ev.amount);
          popup('enemy', `${ev.riposte ? '反' : ev.trap ? '陷' : '暗'} -${ev.amount}`, 'thrown');
          renderStatus();
          if (shownHp('enemy') <= 0) scene.die('enemy');
          await wait(380);
          break;
        }
        if (ev.blood) {
          // 혈공: 체력을 대가로 냄 (입마의 대가도)
          sfx('poison');
          scene.buff('player');
          popup('player', ev.curse ? `魘 입마 -${ev.amount}` : `血 -${ev.amount}`, 'blood');
          renderStatus();
          await wait(280);
          break;
        }
        if (ev.poison) {
          // 중독: 공격 동작 없이 독 피해
          scene.hit(ev.target, 2);
          sfx('poison');
          if (ev.burst) {
            scene.shake(7);
            flash('crit');
          }
          popup(ev.target, ev.burst ? `毒爆 -${ev.amount}` : `毒 -${ev.amount}`, 'poison');
          renderStatus();
          if (shownHp(ev.target) <= 0) scene.die(ev.target);
          await wait(450);
          break;
        }
        // 공격 동작(계열마다 다름) → 닿는 순간 히트스톱·카메라·피 (연타는 상대 앞에 머물러 이어 침)
        const from = ev.target === 'player' ? 'enemy' : 'player';
        if (ev.counter) popup(from, '반격!', 'st-counter', -60);
        await swing(ev, from);
        if (ev.amount > 0) {
          sfx(ev.crit ? 'crit' : 'hit');
          scene.hit(ev.target, ev.crit ? ev.amount + 6 : ev.amount, { crit: ev.crit });
          if (ev.crit) {
            popup(ev.target, `치명! -${ev.amount}`, 'crit');
            scene.shake(9);
            flash('crit');
          } else {
            popup(ev.target, `-${ev.amount}`, 'dmg');
          }
          if (ev.guarded) popup(ev.target, '鐵 철포삼', 'guard', -70);
          await impact(ev.target, ev.amount, ev.crit);
        }
        renderStatus();
        if (shownHp(ev.target) <= 0) scene.die(ev.target);
        const more = (ev.of ?? 1) > 1 && ev.hit < ev.of - 1 && shownHp(ev.target) > 0;
        endOfSwing(ev, from, ev.target);
        await wait(more ? 90 : 300);
        break;
      }
      case 'miss': {
        const from = ev.target === 'player' ? 'enemy' : 'player';
        await swing(ev, from);
        sfx('miss');
        scene.dodge(ev.target);
        popup(ev.target, ev.target === 'player' ? '회피!' : '빗나감', 'miss');
        const more = (ev.of ?? 1) > 1 && ev.hit < ev.of - 1;
        endOfSwing(ev, from, ev.target);
        await wait(more ? 120 : 360);
        break;
      }
      case 'item': {
        const it = CONSUMABLES[ev.id];
        sfx('item');
        showBanner(`${it.name} · ${it.desc}`, '#e8dcc0', 1000);
        await wait(250);
        break;
      }
      case 'treasure':
        popup('player', TREASURES[ev.id].name, 'treasure', -90);
        await wait(150);
        break;
      case 'guard':
        sfx('stun');
        popup('player', `護 ${ev.amount} 막음`, 'treasure');
        renderStatus();
        await wait(200);
        break;
      case 'shield':
        swingSound('enemy');
        await wait(scene.attack('enemy'));
        sfx('stun');
        popup('player', '衣 천잠보의 — 막았다!', 'treasure');
        await wait(350);
        break;
      case 'gold':
        sfx('coin');
        popup('player', ev.amount < 0 ? `銀 ${ev.amount}` : `銀 +${ev.amount}`, 'treasure', -70);
        renderRunInfo();
        await wait(200);
        break;
      case 'powerSet':
        sfx('buff');
        scene.buff('player');
        popup('player', `心 ${CARDS[ev.card].name} · 유지`, 'magi', -80);
        await wait(250);
        break;
      case 'power':
        popup('player', `心 ${CARDS[ev.card].name}`, 'thrown-name', -95);
        await wait(120);
        break;
      case 'trapSet':
        sfx('item');
        popup('player', `陷 ${CARDS[ev.card].name} 설치`, 'thrown-name', -80);
        renderStatus();
        await wait(200);
        break;
      case 'trap':
        sfx('stab');
        scene.shake(5);
        showBanner(`함정 발동! ${CARDS[ev.card].name}`, '#e8c27a', 900);
        await wait(300);
        break;
      case 'thrown':
        popup('player', `暗器 · ${CARDS[ev.card].name}`, 'thrown-name', -80);
        await wait(140);
        break;
      case 'magi':
        if (ev.amount > 0) scene.buff('player');
        popup('player', ev.amount > 0 ? `魔 +${ev.amount}` : `魔 ${ev.amount}`, 'magi', -60);
        renderStatus();
        await wait(150);
        break;
      case 'curse':
        sfx('debuff');
        flash('phase');
        showBanner(`입마(入魔)! 마기가 역류한다 — 입마 ${ev.amount}장이 덱에 섞였다`, '#c86aff', 1300);
        renderControls();
        await wait(450);
        break;
      case 'purge':
        sfx('heal');
        popup('player', `입마 ${ev.amount}장 흡수`, 'magi', -90);
        renderControls();
        await wait(250);
        break;
      case 'heal':
        sfx('heal');
        popup(ev.target, `+${ev.amount}`, 'heal', -40);
        renderStatus();
        await wait(250);
        break;
      case 'break':
        sfx('gong');
        scene.shake(10);
        showBanner(`파기(破氣)! ${josa(ev.name, '이/가')} 끊겼다`, '#9cd7ff', 1300);
        renderStatus();
        await wait(500);
        break;
      case 'stun':
        sfx('stun');
        scene.shake(6);
        showBanner(ev.reason === 'bribe' ? '매수! 은자를 받고 이번 차례는 손을 놓는다' : ev.reason === 'rule' ? (ev.next ? '빈틈! 다음 차례에 몸이 굳는다' : '빈틈! 이번 차례는 움직이지 못한다') : ev.next ? '점혈! 혈도가 막혔다 · 다음 차례에 굳는다' : '점혈! 혈도가 막혀 몸이 굳었다', '#9cd7ff', 1300);
        renderStatus();
        await wait(500);
        break;
      case 'react':
        sfx('debuff');
        scene.buff('enemy');
        showBanner(`應! ${ev.text ?? `${ev.from} 대신 ${ev.to}`}`, '#ffb070', 1300);
        renderStatus();
        await wait(450);
        break;
      case 'foil':
        sfx('gong');
        scene.shake(7);
        showBanner(ev.text ?? `斷! ${josa(ev.name, '이/가')} 끊겼다 — 이번 차례는 헛수`, '#9cd7ff', 1300);
        renderStatus();
        await wait(450);
        break;
      case 'rule': {
        const R = ENEMY_RULES[ev.id];
        popup('enemy', `${R.glyph} ${ev.v}/${ev.max}`, 'st-rule', -70);
        if (ev.full) {
          sfx('gong');
          flash('phase');
          scene.shake(9);
          showBanner(`${R.name}! ${R.fullText ?? ''}`, '#ffd27a', 1800);
          await wait(800);
        } else {
          sfx('point');
          await wait(160);
        }
        renderStatus();
        break;
      }
      case 'ruleFx':
        sfx('stun');
        if (ev.text) showBanner(ev.text, '#ffd27a', 1200);
        renderStatus();
        await wait(350);
        break;
      case 'trait':
        sfx('buff');
        scene.buff('enemy');
        showBanner(`${TRAITS[ev.trait].name}! ${TRAITS[ev.trait].desc}`, '#ff8a7a', 1300);
        await wait(400);
        break;
      case 'phase':
        sfx('gong');
        flash('phase');
        scene.buff('enemy');
        scene.shake(9);
        showBanner(ev.text, '#ff8a7a', 2200);
        renderStatus();
        await wait(1100);
        break;
      case 'status':
        sfx({ strength: 'buff', evasion: 'buff', insight: 'buff', point: 'point', poison: 'poison', cleanse: 'heal', counter: 'debuff' }[ev.kind] ?? 'debuff');
        if (ev.kind === 'strength' && ev.amount > 0) scene.buff(ev.target);
        // 훔치기처럼 줄어드는 값은 부호 그대로 (BUG-040)
        popup(ev.target, `${STATUS_POPUP[ev.kind]} ${['strength', 'evasion', 'point'].includes(ev.kind) && ev.amount > 0 ? '+' : ''}${['insight', 'cleanse'].includes(ev.kind) ? '' : ev.amount}`, `st-${ev.kind}`, -50);
        renderStatus();
        await wait(180);
        break;
      case 'turnStart':
        sfx('turn');
        enemyActing = false;
        render();
        await wait(200);
        showBanner(`제 ${ev.turn} 턴 · 나의 차례`, '#f4ead8', 900);
        break;
      case 'won':
      case 'lost':
        sfx(ev.type === 'won' ? 'victory' : 'defeat');
        renderStatus();
        if (ev.type === 'won') bigWord('勝', '#f2c14e');
        else flash('lost');
        releaseHold();
        await wait(900);
        endBattle(ev.type);
        return;
      default:
        break;
    }
  }
  releaseHold();
}

function swingSound(from, item = false) {
  if (item) {
    sfx('stab');
    return;
  }
  const art = from === 'player' ? PLAYER_ART : battle?.enemy.art;
  const cls = DESIGNS[art]?.cls ?? 'sword';
  sfx({ sword: 'slash', fist: 'impact', assassin: 'stab' }[cls] ?? 'slash');
}

function popup(target, text, cls, offsetY = 0) {
  const el = document.createElement('div');
  el.className = `popup ${cls}`;
  el.textContent = text;
  const jitter = Math.round((Math.random() - 0.5) * 30);
  el.style.left = `${CHEST[target].x + jitter}px`;
  el.style.top = `${CHEST[target].y - 30 + offsetY}px`;
  $('popups').appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function showBanner(text, color = '#f4ead8', duration = 1000) {
  const el = $('banner');
  el.textContent = text;
  el.style.color = color;
  el.style.animationDuration = `${duration}ms`;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

// ── 연출 도우미 ─────────────────────────
// 카드가 손에서 적(초식) 또는 위(심법)로 날아감
function flyCard(el, type) {
  if (!el) return;
  const stageRect = stage.getBoundingClientRect();
  const scale = stageRect.width / 960;
  const r = el.getBoundingClientRect();
  const ghost = el.cloneNode(true);
  ghost.classList.add('flying');
  ghost.classList.remove('disabled', 'combo-on');
  ghost.style.left = `${(r.left - stageRect.left) / scale}px`;
  ghost.style.top = `${(r.top - stageRect.top) / scale}px`;
  const target = type === 'attack' ? CHEST.enemy : { x: CHEST.player.x, y: CHEST.player.y - 60 };
  ghost.style.setProperty('--dx', `${target.x - (r.left - stageRect.left) / scale - 53}px`);
  ghost.style.setProperty('--dy', `${target.y - (r.top - stageRect.top) / scale - 72}px`);
  $('popups').appendChild(ghost);
  setTimeout(() => ghost.remove(), 420);
}

// 화면 전체 번쩍임: crit(흰빛) / phase(붉은빛) / lost(어두운 붉은빛)
function flash(kind) {
  const el = $('flash');
  el.className = '';
  void el.offsetWidth;
  el.className = `on ${kind}`;
}

// 고수·두목 등장 이름표
function nameCard(rank, name, title) {
  const el = $('namecard');
  el.innerHTML = `<small>${rank}</small><b>${name}</b><span>${title}</span>`;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

// 큰 한 글자 (승리)
function bigWord(text, color) {
  const el = $('bigword');
  el.textContent = text;
  el.style.color = color;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

// 전투로 들어갈 때 잠깐 어두워졌다가 밝아짐
function fadeOut() {
  $('fade').classList.add('on');
  return wait(220);
}

function fadeIn() {
  $('fade').classList.remove('on');
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── 시작 ─────────────────────────
function frame(now) {
  scene.draw(now, battle);
  requestAnimationFrame(frame);
}

// 자동 테스트용 (브라우저 콘솔에서 상태 확인)
window.__game = {
  get meta() { return meta; },
  get run() { return run; },
  get battle() { return battle; },
  render: () => render(), // QA·데모용: 손패를 바꾼 뒤 다시 그림
  show: () => show(), // QA용: 판 상태를 바꾼 뒤 그 단계 화면을 다시 (17-D smoke)
};

(async () => {
  loadMeta();
  scene = await createScene($('scene'), { player: PLAYER_ART });
  requestAnimationFrame(frame);
  showTitle();
  if (metaBroken) setTimeout(() => showBanner('회귀 기록을 읽을 수 없어 새로 시작한다 — 원본은 따로 남겨 두었다', '#ff9a9a', 3600), 400);
})();
