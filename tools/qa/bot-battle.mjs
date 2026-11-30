// 밸런스 봇의 전투 판단 (world-bot.mjs) — "단순한 초보": 점수 높은 카드부터, 위급하면 행낭 물품
// smart: 반격 자세·피해야 할 응수를 읽음 (13단계)
import {
  startPlayerTurn, playCard, endPlayerTurn, runEnemyTurn, intentPreview, useItem, cardPreviewDamage, cardHits, rulePreview,
} from '../../src/core/battle.js';
import { cardStats, CARDS } from '../../src/core/cards.js';
import { CONSUMABLES } from '../../src/core/items.js';

export function score(card, attacking, b) {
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

// 13단계 smart 봇: 화면에 보이는 응수 줄(rulePreview)만 읽고 판단 — 피해야 할 응수를 이 카드가 채우면 건너뜀
export function smartSkip(b, c) {
  const cs = cardStats(c);
  const attack = !!(cs.damage || cs.burst);
  const lethal = attack && cardPreviewDamage(b, cs) * cardHits(b, cs) >= b.enemy.hp;
  if (lethal) return false;
  if (attack && b.enemy.status.counter > 0 && cs.type === 'attack') return true;
  const rp = rulePreview(b);
  // 18-B 두목 규칙: 연화가 외운 초식은 다시 쓰지 않음, 덫이 깔렸으면 심법·물품부터
  if (rp.readCard && rp.readCard === c.id && attack) return true;
  if (rp.snares > 0 && attack && b.hand.some((x) => x.uid !== c.uid && !cardStats(x).damage && !cardStats(x).burst && !CARDS[x.id].unplayable && cardStats(x).cost <= b.player.energy)) return true;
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

export function autoBattle(b, { smart = false, onItem = null } = {}) {
  startPlayerTurn(b);
  let guard = 0;
  while (b.phase === 'player' && guard++ < 200) {
    // 위급하면 행낭 물품 (회복·해독 먼저), 아니면 공격 물품은 아낌없이
    for (let i = b.bag.length - 1; i >= 0; i--) {
      const it = CONSUMABLES[b.bag[i]];
      const low = b.player.hp < b.player.maxHp * 0.4;
      if ((it.heal && low) || (it.cleanse && b.player.status.poison >= 4) || (!it.heal && !it.cleanse && low)) {
        onItem?.(b.bag[i]);
        useItem(b, i);
      }
    }
    const attacking = intentPreview(b).damage > 0;
    let played = true;
    while (played && b.phase === 'player') {
      played = false;
      for (const c of [...b.hand].sort((x, y) => score(y, attacking, b) - score(x, attacking, b))) {
        if (smart && smartSkip(b, c)) continue;
        if (playCard(b, c.uid)) { played = true; break; }
      }
    }
    if (b.phase !== 'player') break;
    endPlayerTurn(b);
    runEnemyTurn(b);
  }
}

