// 기능 점검 (Functional QA 용): 정해진 길을 따라가며 핵심 기능이 동작하는지 확인
// 실행: node tools/qa/smoke.cjs [--run=이름]
// 결과: qa-output/<run>/smoke/result.json + 실패한 점검의 스크린샷
const path = require('path');
const fs = require('fs');
const {
  startServer, outDir, openGame, setSave, skipDialogue, META_AFTER_PROLOGUE,
} = require('./lib.cjs');

const results = [];

async function check(id, title, page, errors, dir, fn) {
  const before = errors.length;
  const started = Date.now();
  try {
    const note = await fn();
    const newErrors = errors.slice(before);
    results.push({ id, title, ok: newErrors.length === 0, note: note ?? '', errors: newErrors, ms: Date.now() - started });
  } catch (e) {
    const shot = path.join(dir, `${id}.png`);
    await page.screenshot({ path: shot }).catch(() => {});
    results.push({ id, title, ok: false, note: String(e.message).split('\n')[0], errors: errors.slice(before), screenshot: shot, ms: Date.now() - started });
  }
  const r = results.at(-1);
  console.log(`${r.ok ? 'PASS' : 'FAIL'} ${id} ${title}${r.ok ? '' : ` — ${r.note} ${r.errors.join(' | ')}`}`);
}

const state = (page) => page.evaluate(() => {
  const g = window.__game;
  return {
    screen: document.getElementById('stage').dataset.screen,
    phase: g.run?.phase ?? null,
    zone: g.run?.zone ?? null,
    hp: g.run?.hp ?? null,
    battle: g.battle ? { php: g.battle.player.hp, ehp: g.battle.enemy.hp, phase: g.battle.phase } : null,
  };
});

function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

// 중원 지도 판(17-D): 그 일을 바로 시작 — 전투(길 위 습격)·쉬기(여인숙)·객잔(성도)·기연
async function enterForced(page, type) {
  await page.evaluate(async (t) => {
    const r = window.__game.run;
    if (t === 'battle') {
      const { startAmbush } = await import('./src/core/travel.js');
      startAmbush(r, 'low');
    } else if (t === 'rest') {
      r.place = 'inn';
      r.phase = 'place';
    } else if (t === 'shop') {
      r.place = 'city';
      r.phase = 'place';
    } else if (t === 'event') {
      const { pickEvent } = await import('./src/core/run.js');
      const id = pickEvent(r);
      r.seenEvents.push(id);
      r.event = { id, result: null };
      r.phase = 'event';
    }
    window.__game.show();
  }, type);
  await page.waitForTimeout(800);
  await skipDialogue(page); // 장소에 처음 닿는 대사·그믐 (17-C)
  if (type === 'shop') {
    await page.click('.place-act:has-text("객잔")', { timeout: 4000 });
    await page.waitForTimeout(500);
  }
}

// 지금 전투를 바로 이기기 (적 체력 1 + 반드시 명중)
async function winBattle(page) {
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const b = window.__game.battle;
    b.enemy.hp = 1; b.enemy.evasion = 0; b.player.missStreak = 9; b.enemy.traits = []; b.enemy.status.counter = 0; b.enemy.phase2Done = true;
    // 13단계 적 규칙도 끔 (battle.js muteEnemyRules 와 같음)
    b.enemy.react = null; b.enemy.foil = null; b.enemy.crack = null; b.enemy.pending = null; if (b.enemy.rule) b.enemy.rule.done = true;
  });
  const card = await page.$('#hand .card.attack:not(.disabled)');
  expect(card, '쓸 수 있는 초식 카드가 없음');
  await card.click();
  for (let i = 0; i < 30 && !(await page.isVisible('#dialogue')) && !(await page.isVisible('#panel')); i++) await page.waitForTimeout(250);
  await skipDialogue(page);
}

// 장소로 돌아오며 끼어든 이야기 기연(17-B)은 첫 선택으로 넘김
async function skipStory(page) {
  for (let i = 0; i < 4; i++) {
    await skipDialogue(page);
    const ph = await page.evaluate(() => window.__game.run?.phase);
    if (ph !== 'event') return;
    const opt = await page.$('#panel .event-options .option:not([disabled])');
    if (opt) {
      await opt.click();
      await page.waitForTimeout(450);
    }
    const cont = await page.$('#panel .panel-actions .btn');
    if (cont) {
      await cont.click();
      await page.waitForTimeout(450);
    }
  }
}

async function startLife(page) {
  await page.click('#flow .title-actions .btn');
  await page.waitForTimeout(500);
  await skipDialogue(page);
  await page.waitForSelector('#flow .select-grid', { timeout: 8000 });
  await page.click('#flow .panel-actions .btn');
  await page.waitForTimeout(400);
  await skipDialogue(page);
}

(async () => {
  const dir = outDir('smoke');
  const { server, url } = await startServer();
  // 17-D: 옛 3구역 지도 판을 지움 — 모든 점검이 중원 지도 판
  const { browser, page, errors } = await openGame(url);

  await check('F01', '타이틀 화면이 뜨고 오류가 없음', page, errors, dir, async () => {
    await setSave(page, null);
    expect(await page.isVisible('#flow .title-actions .btn'), '시작 버튼 없음');
  });

  await check('F02', '프롤로그: 대사 → 튜토리얼 전투 2번 → 죽음 → 회귀 → 계열 선택', page, errors, dir, async () => {
    await page.click('#flow .title-actions .btn');
    let battles = 0;
    let lastEnemy = '';
    for (let step = 0; step < 500; step++) {
      if (await page.isVisible('#flow .select-grid')) break;
      if (await page.isVisible('#dialogue')) { await page.click('#dialogue .dlg-box').catch(() => {}); await page.waitForTimeout(60); continue; }
      const st = await state(page);
      if (st.screen === 'battle') {
        const name = await page.textContent('#enemy-info .name').catch(() => '');
        if (name !== lastEnemy) { battles++; lastEnemy = name; }
        const card = await page.$('#hand .card:not(.disabled)');
        // 상태를 읽은 뒤 대사가 끼어들 수 있으므로 클릭 실패는 다음 걸음에서 다시 판단
        if (card && !(await page.isDisabled('#end-turn'))) { await card.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(500); } else if (!(await page.isDisabled('#end-turn'))) { await page.click('#end-turn', { timeout: 2000 }).catch(() => {}); await page.waitForTimeout(1800); } else await page.waitForTimeout(300);
        continue;
      }
      await page.waitForTimeout(250);
    }
    expect(await page.isVisible('#flow .select-grid'), '세력 선택 화면에 도착하지 못함');
    expect(battles === 2, `튜토리얼 전투 수 ${battles} (기대 2)`);
    const meta = await page.evaluate(() => window.__game.meta);
    // 회차는 세력을 골라 출발할 때 오름 (BUG-003) → 선택 화면에서는 아직 0
    expect(meta.prologueDone && meta.runs === 0, `기록 이상: ${JSON.stringify(meta)}`);
  });

  await check('F03', '출발 → 첫날 대사 → 중원 지도 (여인숙)', page, errors, dir, async () => {
    await page.click('#flow .panel-actions .btn');
    await page.waitForTimeout(400);
    await skipDialogue(page);
    const st = await state(page);
    expect(st.screen === 'map' && st.phase === 'place', `지도가 아님: ${JSON.stringify(st)}`);
    expect((await page.$$('.place-node.available')).length > 0, '갈 수 있는 곳이 없음');
    const runs = await page.evaluate(() => window.__game.meta.runs);
    expect(runs === 1, `출발 뒤 회차 ${runs} (기대 1)`);
    // 장소 메뉴 제목 = 상단 이름의 장소 (BUG-028 을 중원 지도로)
    const [placeTitle, topZone] = await page.evaluate(() => [document.querySelector('.place-side h3')?.firstChild?.textContent?.trim(), document.querySelector('#topbar .zone')?.textContent]);
    expect(placeTitle && topZone.includes(placeTitle), `장소 "${placeTitle}" ≠ 상단 "${topZone}"`);
  });

  await check('F04', '일반 전투: 카드 사용 → 턴 종료 → 적 행동 → 다음 턴', page, errors, dir, async () => {
    await enterForced(page, 'battle');
    await skipDialogue(page);
    await page.waitForTimeout(1500);
    const s0 = await state(page);
    expect(s0.screen === 'battle', `전투 화면 아님: ${s0.screen}`);
    const card = await page.$('#hand .card:not(.disabled)');
    await card.click();
    await page.waitForTimeout(1200);
    await page.click('#end-turn');
    await page.waitForTimeout(3500);
    const turn = await page.evaluate(() => window.__game.battle?.turn);
    expect(turn >= 2 || (await state(page)).phase !== 'battle', `턴이 넘어가지 않음 (turn ${turn})`);
  });

  await check('F15', '모든 무공(연마 전후) 설명이 손패 카드 틀 안, 명중 표시 위에 들어감 (BUG-027)', page, errors, dir, async () => {
    const bad = await page.evaluate(async () => {
      const { CARDS } = await import('./src/core/cards.js');
      const { cardFace, fitCardText } = await import('./src/ui/screens.js');
      const hand = document.getElementById('hand');
      // 손패가 실제로 보일 때만 잴 수 있음 (BUG-039: 보상 창 뒤에서 재면 늘 통과했음)
      if (!hand.offsetParent || hand.getBoundingClientRect().height === 0) return ['손패가 보이지 않아 잴 수 없음'];
      const sample = hand.querySelector('.card');
      const out = [];
      for (const id of Object.keys(CARDS)) {
        for (const up of [false, true]) {
          if (up && !CARDS[id].upgrade) continue;
          const el = cardFace({ id, upgraded: up }, { tag: 'button', showKey: true });
          if (sample) el.style.cssText = sample.style.cssText;
          const hit = el.querySelector('.hit');
          if (hit) hit.textContent = CARDS[id].type === 'attack' ? '명중 90%' : '';
          hand.appendChild(el);
          fitCardText(el);
          const cr = el.getBoundingClientRect();
          const r = document.createRange();
          r.selectNodeContents(el.querySelector('.desc'));
          const rects = [...r.getClientRects()].filter((x) => x.height > 0);
          const desc = el.querySelector('.desc');
          if (!rects.length) { out.push(`${CARDS[id].name}${up ? '+' : ''}(글자 없음)`); el.remove(); continue; }
          if (desc.scrollHeight > desc.clientHeight + 4) { out.push(`${CARDS[id].name}${up ? '+' : ''}(넘침 ${desc.scrollHeight - desc.clientHeight}px)`); el.remove(); continue; }
          const bottom = rects.length ? Math.max(...rects.map((x) => x.bottom)) : 0;
          const top = rects.length ? Math.min(...rects.map((x) => x.top)) : 0;
          const d = el.querySelector('.desc').getBoundingClientRect();
          const h = hit?.textContent ? hit.getBoundingClientRect() : null;
          const lim = Math.min(cr.bottom, d.bottom + 0.5, h ? h.top : Infinity);
          if (bottom > lim + 0.5 || top < d.top - 0.5) out.push(`${CARDS[id].name}${up ? '+' : ''}(${Math.round(bottom - lim)}px)`);
          el.remove();
        }
      }
      return out;
    });
    expect(bad.length === 0, `넘친 카드 ${bad.length}: ${bad.join(', ')}`);
  });
  if ((await state(page)).phase === 'battle') await winBattle(page);

  await check('F05', '전투 승리 → 보상 화면 → 무공 고르기 → 지도', page, errors, dir, async () => {
    for (let i = 0; i < 10 && !(await page.isVisible('#panel')); i++) await page.waitForTimeout(300);
    if ((await state(page)).phase === 'treasure') {
      await page.click('#panel button.item-face');
      await page.waitForTimeout(400);
    }
    const st = await state(page);
    expect(st.phase === 'reward', `보상 단계 아님: ${st.phase}`);
    const deck = await page.evaluate(() => window.__game.run.deck.length);
    await page.click('#panel .card-row .card');
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => window.__game.run.deck.length);
    expect(after === deck + 1, `덱 수 ${deck} → ${after}`);
    expect(['place', 'event'].includes((await state(page)).phase), '지도로 돌아오지 않음');
    await skipStory(page);
  });

  await check('F06', '쉬기: 체력·피로 회복, 하루가 감', page, errors, dir, async () => {
    await page.evaluate(() => { window.__game.run.hp = 30; window.__game.run.fatigue = 50; window.__game.run.gold = Math.max(10, window.__game.run.gold); });
    await enterForced(page, 'rest');
    const day = await page.evaluate(() => window.__game.run.day);
    await page.click('.place-act:has-text("쉬기")');
    await page.waitForTimeout(500);
    const st = await page.evaluate(() => ({ hp: window.__game.run.hp, fatigue: window.__game.run.fatigue, day: window.__game.run.day, phase: window.__game.run.phase }));
    expect(st.hp > 30 && st.fatigue < 50 && st.day === day + 1, JSON.stringify(st));
    await skipStory(page);
  });

  await check('F07', '객잔: 무공·행낭 물품·보물 구매, 행낭이 가득 차면 물품 구매 불가', page, errors, dir, async () => {
    await page.evaluate(() => { const r = window.__game.run; r.gold = 999; r.bag = []; });
    await enterForced(page, 'shop');
    const kinds = await page.evaluate(() => window.__game.run.shop.items.map((i) => i.kind));
    expect(kinds.includes('card') && kinds.includes('item') && kinds.includes('treasure'), `진열 ${kinds}`);
    const before = await page.evaluate(() => ({ g: window.__game.run.gold, t: window.__game.run.treasures.length }));
    await page.click('.item-row.shop button.item-face.treasure:not(:disabled)');
    await page.waitForTimeout(300);
    const mid = await page.evaluate(() => ({ g: window.__game.run.gold, t: window.__game.run.treasures.length }));
    expect(mid.t === before.t + 1 && mid.g < before.g, `보물 구매 실패 ${JSON.stringify([before, mid])}`);
    await page.evaluate(() => { const r = window.__game.run; r.bag = ['geumchang', 'geumchang', 'geumchang']; });
    // 화면 갱신을 위해 무공 하나 구매
    await page.click('#panel .card-row.shop .card:not(:disabled)');
    await page.waitForTimeout(300);
    const gold = await page.evaluate(() => window.__game.run.gold);
    const disabled = await page.$$eval('.item-row.shop button.item-face.item', (els) => els.every((e) => e.disabled));
    expect(disabled, '행낭이 가득 찼는데 물품 버튼이 눌림');
    await page.click('.item-row.shop button.item-face.item', { force: true }).catch(() => {});
    expect((await page.evaluate(() => window.__game.run.gold)) === gold, '행낭이 가득 찼는데 은자가 빠짐');
    await page.click('#panel .panel-actions .btn.ghost');
    await page.waitForTimeout(300);
    await skipStory(page);
  });

  await check('F08', '기연: 선택 → 결과 → 계속 → 지도', page, errors, dir, async () => {
    await enterForced(page, 'event');
    await skipDialogue(page);
    await page.click('#panel .option:not([disabled])');
    await page.waitForTimeout(300);
    await page.click('#panel .panel-actions .btn');
    await page.waitForTimeout(300);
    expect(['place', 'event'].includes((await state(page)).phase), '지도로 돌아오지 않음');
    await skipStory(page);
  });

  await check('F09', '전투 중 행낭 물품 사용 (금창약 → 체력 회복, 칸 비움)', page, errors, dir, async () => {
    await page.evaluate(() => { const r = window.__game.run; r.bag = ['geumchang']; r.hp = 30; });
    await enterForced(page, 'battle');
    await skipDialogue(page);
    await page.waitForTimeout(1500);
    await page.click('#bag .bag-slot:not(.empty)');
    await page.waitForTimeout(800);
    const b = await page.evaluate(() => ({ hp: window.__game.battle.player.hp, bag: window.__game.battle.bag.length }));
    expect(b.hp === 45 && b.bag === 0, JSON.stringify(b));
    await winBattle(page);
    for (let i = 0; i < 10 && !(await page.isVisible('#panel')); i++) await page.waitForTimeout(300);
    if ((await state(page)).phase === 'treasure') {
      await page.click('#panel .panel-actions .btn.ghost');
      await page.waitForTimeout(300);
    }
    await page.click('#panel .panel-actions .btn.ghost');
    await page.waitForTimeout(300);
    await skipStory(page);
  });

  await check('F10', '관문 두목 → 보물 → 무공 → 맹세 (녹림 토벌, 지름길로 총채주)', page, errors, dir, async () => {
    await page.evaluate(() => { const r = window.__game.run; r.place = 'bandit'; r.day = 16; r.hp = r.maxHp; r.gateProgress = { banditRaid: 1 }; r.phase = 'place'; window.__game.show(); });
    await page.waitForTimeout(800);
    await skipDialogue(page); // 장소 첫 대사 (17-C)
    await skipStory(page); // 산채에 닿으면 그곳 이야기(토벌대 막사)가 먼저 (17-B)
    await page.click('.place-act.gate:has-text("녹림 토벌")');
    await page.waitForTimeout(800);
    await skipDialogue(page);
    await winBattle(page);
    expect((await state(page)).phase === 'treasure', `보물 단계 아님: ${(await state(page)).phase}`);
    await page.click('#panel button.item-face');
    await page.waitForTimeout(300);
    await page.click('#panel .card-row .card');
    await page.waitForTimeout(300);
    await skipDialogue(page);
    await skipStory(page);
    const st = await page.evaluate(() => ({ faction: window.__game.run.faction, phase: window.__game.run.phase }));
    expect(st.faction === 'orthodox' && st.phase === 'place', JSON.stringify(st));
  });

  await check('F11', '새로고침 → 이어하기 → 같은 판 그대로', page, errors, dir, async () => {
    const before = await page.evaluate(() => ({ g: window.__game.run.gold, d: window.__game.run.deck.length, z: window.__game.run.zone }));
    await page.reload();
    await page.waitForTimeout(1000);
    const label = await page.textContent('#flow .title-actions .btn');
    expect(label.includes('이어하기'), `첫 버튼: ${label}`);
    await page.click('#flow .title-actions .btn');
    await page.waitForTimeout(800);
    const after = await page.evaluate(() => ({ g: window.__game.run.gold, d: window.__game.run.deck.length, z: window.__game.run.zone }));
    expect(JSON.stringify(before) === JSON.stringify(after), `${JSON.stringify(before)} → ${JSON.stringify(after)}`);
  });

  await check('F12', '100일 → 그날 밤(청운객잔) → 엔딩 → 기록 저장, 판 저장 삭제', page, errors, dir, async () => {
    await page.evaluate(() => { const r = window.__game.run; r.day = 100; r.phase = 'nightfall'; window.__game.show(); });
    await page.waitForTimeout(800);
    await skipDialogue(page);
    await page.waitForTimeout(800);
    const st = await state(page);
    expect(st.zone === 3 && st.phase === 'battle', `최종 결전 아님: ${JSON.stringify(st)}`);
    await skipDialogue(page);
    await winBattle(page);
    await page.waitForTimeout(600);
    const end = await page.evaluate(() => ({
      phase: window.__game.run?.phase, clears: window.__game.meta.clears, clues: window.__game.meta.clues,
      save: localStorage.getItem('temp-game.run.v1'),
    }));
    expect(end.phase === 'victory', `승리 아님: ${end.phase}`);
    expect(end.clears.final === 1, `기록: ${JSON.stringify(end.clears)}`);
    expect(end.save === null, '엔딩 뒤에도 판 저장이 남음');
    // 일반 엔딩도 회귀 — 이번 생에 익힌 무공 하나를 기억 (덱에 새 무공이 있으면)
    const cand = await page.evaluate(() => {
      const r = window.__game.run;
      return { pending: window.__game.meta.pendingMemory, learned: r.deck.filter((c) => !['strike', 'defend'].includes(c.id)).length };
    });
    await skipDialogue(page);
    await page.waitForSelector('#panel .panel-actions .btn', { timeout: 8000 });
    if (cand.pending?.length) {
      const label = await page.textContent('#panel .panel-actions .btn');
      expect(label.includes('기억'), `결과 단추 ${label}`);
      await page.click('#panel .panel-actions .btn');
      await page.waitForSelector('#flow .panel-box.memory .card', { timeout: 8000 });
      const pick = await page.getAttribute('#flow .panel-box.memory .card', 'data-card').catch(() => null);
      await page.click('#flow .panel-box.memory .card');
      await page.waitForTimeout(3500);
      const m = await page.evaluate(() => ({ memories: window.__game.meta.memories, pending: window.__game.meta.pendingMemory }));
      expect(m.pending === null && m.memories.length >= 1, `기억 ${JSON.stringify(m)} ${pick}`);
      return `일반 엔딩 뒤 기억 ${m.memories.join(',')}`;
    }
    await page.click('#panel .panel-actions .btn');
    await page.waitForTimeout(500);
    return `덱에 새 무공 없음 (${JSON.stringify(cand)})`;
  });

  await check('F13', '죽음 → 무공 기억 → 회귀 → 선택 화면에 기억이 보임', page, errors, dir, async () => {
    await setSave(page, { ...META_AFTER_PROLOGUE, runs: 3 });
    await startLife(page);
    await enterForced(page, 'battle');
    await skipDialogue(page);
    await page.waitForTimeout(1500);
    await page.evaluate(() => { window.__game.run.deck.push({ uid: 999, id: 'flash', upgraded: false }); window.__game.battle.player.hp = 1; window.__game.battle.enemy.intent = { name: '일격', damage: 30, accuracy: 100 }; window.__game.battle.enemy.pending = null; window.__game.battle.enemy.react = null; });
    await page.click('#end-turn');
    for (let i = 0; i < 40 && !(await page.isVisible('#dialogue')); i++) await page.waitForTimeout(250);
    await skipDialogue(page);
    await page.waitForSelector('#flow .card-row .card', { timeout: 6000 });
    await page.click('#flow .card-row .card');
    await page.waitForTimeout(3000);
    await skipDialogue(page);
    await page.waitForSelector('#flow .select-grid', { timeout: 8000 });
    const meta = await page.evaluate(() => window.__game.meta);
    expect(meta.memories.includes('flash') && meta.deaths === 1, JSON.stringify(meta));
    expect((await page.$$('#flow .memory-row .card')).length === 1, '선택 화면에 기억한 무공이 안 보임');
  });

  await check('F14', '기록 화면과 처음부터(초기화)', page, errors, dir, async () => {
    await page.reload();
    await page.waitForTimeout(900);
    const buttons = await page.$$eval('#flow .title-actions .btn', (els) => els.map((e) => e.textContent));
    const recIdx = buttons.findIndex((t) => t.includes('기록'));
    expect(recIdx >= 0, `버튼: ${buttons}`);
    await (await page.$$('#flow .title-actions .btn'))[recIdx].click();
    await page.waitForTimeout(300);
    expect(await page.isVisible('#flow .record'), '기록 화면 안 뜸');
    await page.click('#flow .panel-actions .btn');
    await page.waitForTimeout(300);
    page.once('dialog', (d) => d.accept());
    const resetIdx = buttons.findIndex((t) => t.includes('처음부터'));
    await (await page.$$('#flow .title-actions .btn'))[resetIdx].click();
    await page.waitForTimeout(600);
    const meta = await page.evaluate(() => window.__game.meta);
    expect(!meta.prologueDone && meta.runs === 0, JSON.stringify(meta));
  });

  await check('F16', '중원 지도 판: 계열 3칸 → 여인숙 → 수련 → 이동 → (습격·기연) → 100일 그날 밤', page, errors, dir, async () => {
    await page.goto(url);
    await setSave(page, META_AFTER_PROLOGUE);
    await page.click('#flow .title-actions .btn');
    await page.waitForTimeout(500);
    await skipDialogue(page);
    await page.waitForSelector('#flow .select-grid', { timeout: 8000 });
    const cells = await page.$$('#flow .sg-cell');
    expect(cells.length === 3, `계열 칸 ${cells.length}`);
    await page.click('#flow .panel-actions .btn');
    await page.waitForTimeout(400);
    await skipDialogue(page);
    await page.waitForTimeout(500);
    const runState = () => page.evaluate(() => {
      const r = window.__game.run;
      return r ? { mode: r.mode, phase: r.phase, place: r.place, faction: r.faction, day: r.day, final: !!r.encounter?.final } : null;
    });
    let st = await runState();
    expect(st.mode === 'world' && st.phase === 'place' && st.place === 'inn' && st.faction === null, JSON.stringify(st));
    expect(await page.isVisible('.place-side'), '장소 메뉴 없음');
    await page.click('.place-act >> nth=0');
    await page.waitForTimeout(800);
    const body = await page.evaluate(() => window.__game.run.stats.body);
    expect(body > 10, `수련 뒤 근골 ${body}`);
    // 장소가 아닌 단계(습격·보상·기연·객잔)는 하나씩 넘김 — 없는 단추를 누르며 기다리지 않게 page.$ 로 확인
    const clickIf = async (sel) => {
      const el = await page.$(sel);
      if (!el) return false;
      await el.click();
      await page.waitForTimeout(450);
      return true;
    };
    const settle = async () => {
      for (let k = 0; k < 12; k++) {
        await skipDialogue(page);
        const cur = await runState();
        if (!cur || cur.phase === 'place' || cur.final) return cur;
        if (cur.phase === 'battle') await winBattle(page);
        else if (cur.phase === 'treasure' || cur.phase === 'reward') {
          if (!(await clickIf('#panel .card-row .card, #panel .choice-row .choice, #panel .card'))) await clickIf('#panel .panel-actions .btn');
        } else if (cur.phase === 'event') {
          if (!(await clickIf('#panel .event-options .option:not([disabled])'))) await clickIf('#panel .btn');
        } else if (cur.phase === 'shop') await clickIf('#panel .panel-actions .btn');
        else await page.waitForTimeout(400);
      }
      return runState();
    };
    for (let i = 0; i < 6; i++) {
      st = await settle();
      if (st.phase !== 'place') break;
      const node = await page.$('.place-node.available');
      if (!node) break;
      await node.click();
      await page.waitForTimeout(1300);
    }
    st = await settle();
    expect(st.phase === 'place', `장소로 돌아오지 않음 ${JSON.stringify(st)}`);
    // 새로고침해도 이어짐
    await page.reload();
    await page.waitForTimeout(900);
    await page.click('#flow .title-actions .btn');
    await page.waitForTimeout(900);
    st = await runState();
    expect(st && st.mode === 'world' && st.phase === 'place', `이어하기 ${JSON.stringify(st)}`);
    // 100일 → 그날 밤
    await page.evaluate(() => { window.__game.run.day = 99; });
    const node = await page.$('.place-node.available');
    expect(!!node, '갈 곳 없음');
    await node.click();
    await page.waitForTimeout(1500);
    await skipDialogue(page);
    await page.waitForTimeout(1500);
    st = await runState();
    expect(st.final && st.place === 'village', `그날 밤 ${JSON.stringify(st)}`);
    return '';
  });

  await check('F17', '관문·맹세·배우기: 흑도에서 배우기 → 녹림 산채 토벌(정파 맹세) → 화산이 열림', page, errors, dir, async () => {
    // 저장을 만져 산채 앞 15일로 (그 전 길은 F16 이 봄)
    const raw = await page.evaluate(() => localStorage.getItem('temp-game.run.v1'));
    expect(!!raw, '저장 없음');
    const base = JSON.parse(raw);
    // F16 이 그날 밤까지 갔으므로, 새 판을 만들어 씀
    await page.evaluate(() => localStorage.removeItem('temp-game.run.v1'));
    await setSave(page, META_AFTER_PROLOGUE);
    await page.click('#flow .title-actions .btn');
    await page.waitForTimeout(500);
    await skipDialogue(page);
    await page.waitForSelector('#flow .select-grid', { timeout: 8000 });
    await page.click('#flow .panel-actions .btn');
    await page.waitForTimeout(400);
    await skipDialogue(page);
    await page.waitForTimeout(500);
    const edit = async (patch) => {
      await page.evaluate((p) => localStorage.setItem('temp-game.run.v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('temp-game.run.v1')), ...p })), patch);
      await page.reload();
      await page.waitForTimeout(900);
      await page.click('#flow .title-actions .btn');
      await page.waitForTimeout(1200);
      await skipDialogue(page); // 장소 첫 대사·그믐 (17-C)
      await skipStory(page); // 그곳 이야기가 먼저 나올 수 있음 (17-B)
    };
    await edit({ place: 'heukdo', gold: 200, day: 12 });
    const learn = await page.$('.place-act:has-text("배우기")');
    expect(!!learn, '배우기 단추 없음');
    await learn.click();
    await page.waitForTimeout(700);
    expect(await page.isVisible('#panel .card'), '배울 무공 후보 없음');
    await page.click('#panel .card >> nth=0');
    await page.waitForTimeout(600);
    await skipStory(page); // 흑도에 머무는 동안 이야기 기연이 끼어들 수 있음 (17-B)
    let r = await page.evaluate(() => ({ learned: window.__game.run.learned, phase: window.__game.run.phase }));
    expect(r.learned.length === 1 && r.phase === 'place', JSON.stringify(r));
    await edit({ place: 'bandit', day: 16, hp: 70 });
    for (let i = 0; i < 12; i++) {
      r = await page.evaluate(() => ({ phase: window.__game.run.phase, faction: window.__game.run.faction }));
      if (r.faction) break;
      if (r.phase === 'place') {
        const g = await page.$('.place-act.gate:not([disabled])');
        expect(!!g, '관문 단추 없음');
        await g.click();
        await page.waitForTimeout(800);
        await skipDialogue(page);
        await page.waitForTimeout(600);
      } else if (r.phase === 'battle') await winBattle(page);
      else if (r.phase === 'treasure' || r.phase === 'reward') {
        const c = await page.$('#panel .card');
        if (c) await c.click();
        else await page.click('#panel .panel-actions .btn');
        await page.waitForTimeout(500);
      } else if (r.phase === 'event') await skipStory(page);
      else break;
      await skipDialogue(page);
    }
    r = await page.evaluate(() => ({ faction: window.__game.run.faction, gates: window.__game.run.gates }));
    expect(r.faction === 'orthodox' && r.gates.includes('huashan'), `맹세 ${JSON.stringify(r)}`);
    return `base day ${base.day}`;
  });

  // qa-20261201-0041: BUG-090 키보드로 두 번 떠나지 않음 · BUG-103 엔딩 다시 보기 이름표 · BUG-104 결과 화면에 층 없음
  await check('F18', '지도 키보드 연타(두 번 떠나지 않음) · 엔딩 다시 보기 이름표 · 결과 화면 지낸 날', page, errors, dir, async () => {
    await page.evaluate(() => localStorage.removeItem('temp-game.run.v1'));
    await setSave(page, META_AFTER_PROLOGUE);
    await page.click('#flow .title-actions .btn');
    await page.waitForTimeout(500);
    await skipDialogue(page);
    await page.waitForSelector('#flow .select-grid', { timeout: 8000 });
    await page.click('#flow .panel-actions .btn');
    await page.waitForTimeout(400);
    await skipDialogue(page);
    await page.waitForTimeout(500);
    // 성도 30일 (첫 도착이 조용한 시드 3 — QA 재현 s9). 성도 이야기는 먼저 보고(seenEvents) 같은 시드로 다시
    const toCity = async () => {
      await page.evaluate(() => {
        const r = JSON.parse(localStorage.getItem('temp-game.run.v1'));
        Object.assign(r, { phase: 'place', place: 'city', day: 30, event: null, encounter: null, masterOffer: null, seed: 3, rngCount: 0, knownAmbush: [], roadsWalked: [] });
        localStorage.setItem('temp-game.run.v1', JSON.stringify(r));
      });
      await page.reload();
      await page.waitForTimeout(900);
      await page.click('#flow .title-actions .btn');
      await page.waitForTimeout(700);
      for (let k = 0; k < 6 && (await page.evaluate(() => window.__game.run?.phase)) !== 'place'; k++) {
        await skipStory(page);
        await skipDialogue(page);
        await page.waitForTimeout(400);
      }
      await skipDialogue(page);
    };
    await toCity();
    await toCity();
    const before = await page.evaluate(() => ({ phase: window.__game.run?.phase, place: window.__game.run?.place, day: window.__game.run?.day }));
    expect(before.phase === 'place' && before.place === 'city', `성도가 아님 ${JSON.stringify(before)}`);
    await page.waitForSelector('#map-screen:not([inert]) .place-node.available', { timeout: 5000 });
    await page.focus('.place-node.available');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2000);
    const walked = await page.evaluate(() => window.__game.run?.roadsWalked ?? []);
    expect(walked.length === 1, `연출 중 키보드로 또 떠남 ${JSON.stringify(walked)}`);
    // 엔딩 대사 중에 나갔던 기록 → 다시 보기
    await page.evaluate(() => localStorage.removeItem('temp-game.run.v1'));
    await setSave(page, {
      ...META_AFTER_PROLOGUE,
      pendingEnding: { kind: 'normal', floor: 39, day: 100, battlesWon: 12, deck: 20, gold: 50, allies: [], mode: 'world', faction: 'orthodox', stats: null },
    });
    const zone = await page.textContent('#topbar .zone');
    expect(!zone.includes('구역'), `이름표 ${zone}`);
    await skipDialogue(page);
    await page.waitForSelector('#panel .end-stats', { timeout: 8000 });
    const stats = await page.textContent('#panel .end-stats');
    expect(!stats.includes('층'), `결과 화면 ${stats}`);
    return `${zone} · ${stats.replace(/\s+/g, ' ').trim()}`;
  });

  await browser.close();
  server.close();
  const summary = { total: results.length, passed: results.filter((r) => r.ok).length, results };
  fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify(summary, null, 2));
  console.log(`\n${summary.passed}/${summary.total} 통과 · 결과: ${path.relative(process.cwd(), dir)}/result.json`);
})();
