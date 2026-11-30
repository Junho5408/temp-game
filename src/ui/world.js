// 15-D 중원 지도 화면: 왼쪽은 지도(장소·길), 오른쪽은 지금 있는 곳의 할 일과 능력치
// 규칙은 src/core/world.js·travel.js·stats.js 에 있고, 여기서는 그리기와 클릭만 담당.
import { PLACES, ROADS, placeOpen } from '../core/world.js';
import {
  travelOptions, trainPreview, canDo, restCost, REST_FATIGUE, ROUGH_FATIGUE,
} from '../core/travel.js';
import { STAT_KEYS, STAT_INFO, realmOf, GRADE_NAME, statPerks } from '../core/stats.js';
import { restHealAmount } from '../core/run.js';
import { daysLeft } from '../core/calendar.js';
import { canUpgrade, CARDS } from '../core/cards.js';
import {
  gatesAt, teachableSchools, entryFee, learnDays, FACTION_NAMES, nextGateStep,
} from '../core/gates.js';
import { schoolName } from '../core/schools.js';
import { WORLD_EVENTS } from '../core/world-events.js';
import { EVENTS } from '../core/events.js';

// 회귀 지식 (17-B 달력): 지난 생에 본 날짜 사건은 그 장소에 금색 緣과 날짜로 — 아직 창이 지나지 않은 것만
function knownDatedAt(run, placeId) {
  return Object.entries(WORLD_EVENTS).filter(([id, w]) => {
    const ev = EVENTS[id];
    return ev?.dated && w.place[0] === placeId && (run.knownDated ?? []).includes(id)
      && !run.seenEvents.includes(id) && run.day <= ev.dated[1] && (!w.side || w.side.includes(run.faction ?? null));
  }).map(([id]) => EVENTS[id]);
}

const $ = (id) => document.getElementById(id);
const RISK = { low: '낮음', mid: '보통', high: '높음' };
// 지도 영역 (960×540 무대 안)
const MAP = { x: 30, y: 54, w: 560, h: 466 };
const pos = (p) => ({ x: MAP.x + (p.x / 100) * MAP.w, y: MAP.y + (p.y / 100) * MAP.h });

// handlers: { onTravel(to), onTrain(id, times), onRest({ rough, upgrade }), onShop(), onTalk() }
export function renderWorld(run, handlers) {
  const el = $('map-screen');
  el.hidden = false;
  el.classList.add('world');
  // 연타·두 번 탭으로 날을 두 번 쓰지 않게: 그린 직후 잠깐 입력을 막음 (리뷰 15)
  el.classList.add('wait');
  clearTimeout(renderWorld.timer);
  renderWorld.timer = setTimeout(() => el.classList.remove('wait'), 380);
  const here = run.place;
  const opts = Object.fromEntries(travelOptions(run).map((o) => [o.to, o]));

  let lines = '';
  for (const [a, b, days] of ROADS) {
    const A = pos(PLACES[a]);
    const B = pos(PLACES[b]);
    const near = a === here || b === here;
    const other = a === here ? b : a;
    const open = near && opts[other]?.open;
    lines += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" class="${open ? 'open' : near ? 'near' : ''}"/>`;
    if (near) lines += `<text x="${(A.x + B.x) / 2}" y="${(A.y + B.y) / 2 - 4}" class="road-days">${days}일</text>`;
  }

  const p = PLACES[here];
  el.innerHTML = `
    <div class="map-title"><h2>중원</h2><p>이웃한 곳을 눌러 길을 떠난다 · 길 위에서는 무슨 일이든 생긴다</p></div>
    <svg class="map-lines" viewBox="0 0 960 540" width="960" height="540">${lines}</svg>
    <div class="map-nodes"></div>
    <aside class="place-side">
      <h3>${p.name} <small class="oath">${run.faction ? `${FACTION_NAMES[run.faction]} 편` : '무소속'}</small></h3>
      <p class="place-desc">${p.desc ?? ''}</p>
      <div class="place-day">第 ${run.day} 日 <small>그날 밤까지 ${daysLeft(run)}일</small></div>
      <div class="stat-list">${statRows(run)}</div>
      <div class="fatigue" title="피로: 수련하면 쌓이고 쉬면 풀린다. 50 이상이면 수련 효율 ×0.7">
        <span>疲 피로</span><i><b style="width:${run.fatigue}%" class="${run.fatigue >= 50 ? 'high' : ''}"></b></i><em>${run.fatigue}</em>
      </div>
      <div class="place-actions"></div>
    </aside>`;

  // 장소 단추
  const wrap = el.querySelector('.map-nodes');
  for (const [id, pl] of Object.entries(PLACES)) {
    const at = pos(pl);
    const o = opts[id];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `place-node${id === here ? ' current' : ''}${o?.open ? ' available' : ''}${!placeOpen(run, id).ok ? ' locked' : ''}`;
    b.style.left = `${at.x}px`;
    b.style.top = `${at.y}px`;
    const dated = knownDatedAt(run, id);
    if (dated.length) b.classList.add('dated');
    b.innerHTML = `<span>${dated.length ? '緣 ' : ''}${pl.short ?? pl.name}</span>${o?.open ? `<small>${o.days}일 · 위험 ${RISK[o.risk]}</small>` : dated.length ? `<small>${dated.map((e) => `${e.dated[0]}~${e.dated[1]}일`).join(' · ')}</small>` : ''}`;
    b.title = id === here ? `${pl.name} (지금 있는 곳)`
      : o ? (o.open ? `${pl.name}로 · ${o.days}일 · 길 위험 ${RISK[o.risk]}` : `${pl.name} · ${o.why}`)
        : `${pl.name}${placeOpen(run, id).ok ? '' : ` · ${placeOpen(run, id).why}`}`;
    if (dated.length) b.title += ` · 지난 생에 본 일: ${dated.map((e) => `${e.title}(${e.dated[0]}~${e.dated[1]}일)`).join(', ')}`;
    b.disabled = !o?.open;
    b.addEventListener('click', () => handlers.onTravel(id));
    wrap.appendChild(b);
  }

  // 할 일
  const acts = el.querySelector('.place-actions');
  let row = null;
  const newRow = () => { row = document.createElement('div'); row.className = 'act-row'; acts.appendChild(row); };
  const add = (html, fn, { disabled = false, title = '', cls = '' } = {}) => {
    if (!cls.includes('mini')) newRow();
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn place-act ${cls}`;
    b.innerHTML = html;
    b.disabled = disabled;
    if (title) b.title = title;
    b.addEventListener('click', fn);
    row.appendChild(b);
  };
  if (canDo(run, 'train')) {
    for (const t of p.train ?? []) {
      const pv = trainPreview(run, t.id);
      const gain = `${STAT_INFO[t.main].name} +${pv.main}${t.sub ? ` · ${STAT_INFO[t.sub].name} +${pv.sub}` : ''}`;
      const tip = `${GRADE_NAME[t.grade]}급 수련 · 2일 · ${pv.capped ? '이곳에서는 더 배울 것이 없다' : gain}${pv.streak >= 3 ? ' (같은 수련을 이어 해서 효율이 떨어졌다)' : ''}`;
      add(`<b>修</b> ${t.name} <small>${pv.capped ? '더 배울 것이 없다' : `${gain} · 2일`}</small>`, () => handlers.onTrain(t.id, 1), { disabled: pv.capped, title: tip });
      if (!pv.capped) add('<small>×3</small>', () => handlers.onTrain(t.id, 3), { title: `${t.name}을 세 번 이어서 (사건이 끼면 멈춤)`, cls: 'mini' });
    }
  }
  if (canDo(run, 'rest')) {
    const perks = statPerks(run.stats);
    const heal = Math.min(run.maxHp - run.hp, Math.ceil(restHealAmount(run) * perks.restHealMul));
    const cost = restCost(run);
    add(`<b>息</b> 쉬기 <small>1일 · 은자 ${cost} · 피로 −${REST_FATIGUE + perks.restFatigueBonus} · 체력 +${heal}</small>`, () => handlers.onRest({ rough: false, upgrade: false }), { disabled: run.gold < cost, title: '1일 쉬며 기혈을 고른다' });
    const canReview = run.deck.some(canUpgrade);
    add('<small>+복습</small>', () => handlers.onRest({ rough: false, upgrade: true }), { disabled: run.gold < cost || !canReview, cls: 'mini', title: canReview ? '쉬면서 무공 하나를 복습(연마)' : '복습할 무공이 없다 (모두 연마됨)' });
    add('<small>노숙</small>', () => handlers.onRest({ rough: true, upgrade: false }), { cls: 'mini', title: `무료 · 피로 −${ROUGH_FATIGUE + perks.restFatigueBonus}` });
  }
  // 관문 (16단계): 넘은 칸 / 다음 상대, 막혔으면 까닭
  for (const g of gatesAt(run)) {
    if (g.done) continue;
    const n = g.gate.steps.length;
    const at = nextGateStep(run, g.id);
    const shortcut = at > g.step ? ' · 지름길(지난 생)' : '';
    const next = g.gate.stepNames?.[at] ?? `${at + 1}번째`;
    add(`<b>${g.gate.front ? '戰' : '關'}</b> ${g.gate.name} <small>${g.open ? `${g.step}/${n} · 다음: ${next}${shortcut} · 1일${g.gate.expel ? ' · 지면 쫓겨남' : ' · 지면 죽음'}` : g.why}</small>`,
      () => handlers.onGate(g.id), { disabled: !g.open, title: g.gate.desc, cls: g.gate.front ? 'front' : 'gate' });
  }
  // 배우기 (16단계): 이곳 류파 중 내 계열
  for (const sch of teachableSchools(run)) {
    const fee = entryFee(run, sch);
    const name = schoolName(Object.values(CARDS).find((c) => c.school === sch).faction, run.cls, sch) ?? sch;
    add(`<b>學</b> ${name} 배우기 <small>${learnDays(run)}일${fee ? ` · 입문 사례 ${fee}냥` : ''} · 무공 하나를 골라 익힘</small>`,
      () => handlers.onLearn(sch), { disabled: run.gold < fee, title: run.gold < fee ? `입문 사례 ${fee}냥이 모자라다` : `${name}의 무공을 배운다` });
  }
  if (canDo(run, 'shop')) add('<b>店</b> 객잔·시전 <small>날이 가지 않음</small>', () => handlers.onShop());
  if (canDo(run, 'talk')) add('<b>話</b> 둘러본다', () => handlers.onTalk());
}

function statRows(run) {
  return STAT_KEYS.map((k) => {
    const v = run.stats[k];
    const info = STAT_INFO[k];
    const realm = realmOf(v);
    return `<div class="stat-row" title="${info.name}: ${info.desc}"><span>${info.glyph} ${info.name}</span><i><b style="width:${Math.min(100, (v / 70) * 100)}%"></b></i><em>${v}${realm ? ` <sup>${'★'.repeat(realm)}</sup>` : ''}</em></div>`;
  }).join('');
}

export function hideWorld() {
  const el = $('map-screen');
  el.classList.remove('world');
  el.hidden = true; // 17-D: 옛 hideMap 이 하던 일 (전투·기연 화면을 가리지 않게)
}

// 배우기: 후보 무공 중 하나 (건너뛰어도 날·사례는 이미 씀)
export function renderLearn(run, onChoose, cardFace) {
  const panel = $('panel');
  panel.hidden = false;
  const fac = Object.values(CARDS).find((c) => c.school === run.learn.school)?.faction;
  const name = schoolName(fac, run.cls, run.learn.school) ?? run.learn.school;
  panel.innerHTML = `
    <div class="panel-box">
      <h2>${name}</h2>
      <p class="panel-sub">무공 하나를 골라 익히시오${run.learn.fee ? ` · 입문 사례 ${run.learn.fee}냥을 냈다` : ''}</p>
      <div class="panel-body card-row"></div>
      <div class="panel-actions"></div>
    </div>`;
  const body = panel.querySelector('.panel-body');
  run.learn.cards.forEach((id, i) => {
    const el = cardFace({ id }, { tag: 'button' });
    el.addEventListener('click', () => onChoose(i));
    body.appendChild(el);
  });
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'btn ghost';
  skip.textContent = '익히지 않는다';
  skip.addEventListener('click', () => onChoose(null));
  panel.querySelector('.panel-actions').appendChild(skip);
}
