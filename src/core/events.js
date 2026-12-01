// 기연 (지도의 ? 칸): 선택지가 있는 짧은 사건
// option.effect(run, rng) 는 run 상태를 바꾸고 결과 문장을 돌려줌
import { CARDS, canUpgrade, cardsByRarity } from './cards.js';
import { josa } from './josa.js';
import { routeOf, classOf } from './routes.js';
import { BAG_SIZE, CONSUMABLES, TREASURES } from './items.js';
import { daysLeft } from './calendar.js';

// 혈공 장로가 내리는 피의 무공: 계열마다 (BUG-050)
const BLOOD_GIFT = { sword: 'bloodOath', fist: 'dFinalFist', assassin: 'dVenomKiss' }; // 각 계열의 강한 피의 희귀 무공 (피의 맹세 세기에 맞춤)
function bloodGift(run) {
  return BLOOD_GIFT[run.cls] ?? BLOOD_GIFT.sword;
}

// 선택지 안내 문구 (판에 따라 달라지면 함수)
export function optionHint(run, opt) {
  return typeof opt.hint === 'function' ? opt.hint(run) : opt.hint;
}

// 관문의 주노가 가르쳐 주는 보물 (아직 없는 것부터)
const JUNO_TEACHES = ['taiji', 'farSight', 'silkArmor', 'drunkenFist', 'chainArt', 'mirror'];

function heal(run, n) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + n);
  return run.hp - before;
}

// 무작위 카드 1장 연마 (없으면 null) — 미래를 아는 자의 선택지에서 씀
function upgradeOne(run, rng) {
  const options = run.deck.filter(canUpgrade);
  if (options.length === 0) return null;
  const card = options[Math.floor(rng() * options.length)];
  card.upgraded = true;
  return CARDS[card.id].name;
}


function damage(run, n) {
  run.hp = Math.max(1, run.hp - n); // 기연으로는 죽지 않음
}

// 날짜 사건에서 주는 무공: 반드시 이번 판의 세력·계열 풀에서 (없으면 그 풀의 일반)
function classCard(run, rng, rarity = 'uncommon') {
  const mine = (x) => CARDS[x].faction === (run.faction ?? 'orthodox') && CARDS[x].cls === (run.cls ?? 'sword');
  const pool = cardsByRarity(rarity).filter(mine);
  const list = pool.length ? pool : cardsByRarity('common').filter(mine);
  return list.length ? list[Math.floor(rng() * list.length)] : null;
}
// 행낭이 가득 찼을 때 꼬리말
// 무작위 카드 n장 연마 (soohaCamp·cave 와 같은 방식)
function upgradeMany(run, rng, n) {
  const names = [];
  for (let i = 0; i < n; i++) {
    const name = upgradeOne(run, rng);
    if (!name) break;
    names.push(name);
  }
  return names;
}

function bagFull(kept, name) {
  return kept ? '' : ` (행낭이 가득 차 ${josa(name, '은/는')} 두고 왔다.)`;
}

export const EVENTS = {
  fallenManual: {
    title: '떨어진 무공서',
    text: '비무대 뒤편 수풀 속에 낡은 책 한 권이 떨어져 있다.\n누군가 일부러 숨겨 둔 것 같기도 하다.',
    options: [
      {
        label: '집어 든다',
        hint: '고급 무공 1장 얻음 · 체력 -6',
        effect(run, rng, api) {
          const pool = cardsByRarity('uncommon').filter((x) => CARDS[x].faction === (run.faction ?? 'orthodox') && CARDS[x].cls === (run.cls ?? 'sword'));
          const id = pool[Math.floor(rng() * pool.length)];
          api.addCard(id);
          damage(run, 6);
          return `숨어 있던 암기에 손을 베였지만, 『${CARDS[id].name}』 무공서를 손에 넣었다.`;
        },
      },
      {
        label: '모른 척 지나간다',
        hint: '아무 일도 없음',
        effect() {
          return '괜한 일에 휘말리지 않기로 했다.';
        },
      },
    ],
  },
  // ── 이야기 기연: 판마다 조건이 맞으면 먼저 나옴. 앞뒤 대사는 src/story/script.js ──
  juno: {
    story: true,
    npc: 'juno',
    title: '술독 옆의 노인',
    text: '노인이 호리병을 흔들며 실눈을 뜬다.\n"마침 술이 떨어져 가던 참인데 말이야…"',
    options: [
      {
        label: '술을 한 잔 따라 드린다',
        hint: '은자 -20 · 무작위 카드 1장 연마',
        disabled: (run) => run.gold < 20,
        effect(run, rng) {
          run.gold -= 20;
          const options = run.deck.filter(canUpgrade);
          if (options.length === 0) return '노인은 술만 마시고 코를 골았다.';
          const card = options[Math.floor(rng() * options.length)];
          card.upgraded = true;
          return `"검끝이 너무 정직해. 한 번 속이고 들어가게." 취중에 한 말이었지만, ${josa(`『${CARDS[card.id].name}』`, '이/가')} 연마되었다.`;
        },
      },
      {
        label: '그날 밤에 대해 묻는다',
        hint: '체력 +14',
        effect(run) {
          const healed = heal(run, 14);
          return `노인은 대답 대신 호리병을 내밀었다. "목부터 축이게. 얼굴이 송장 같구먼."\n이상하게 몸이 따뜻해졌다. 체력을 ${healed} 회복했다.`;
        },
      },
      {
        label: '내기 한 판 청한다',
        hint: '절반 확률로 은자 +60, 아니면 체력 -10',
        effect(run, rng) {
          if (rng() < 0.5) {
            run.gold += 60;
            return '노인의 허점을 찔렀다. "허허, 제법이군! 전에도 이렇게 졌던 것 같은데?" 은자 60냥을 얻었다.';
          }
          damage(run, 10);
          return '지팡이가 번개처럼 정강이를 때렸다. "아직 멀었네." 체력을 10 잃었다.';
        },
      },
      {
        label: '"백 일"이 무슨 뜻인지 따져 묻는다',
        hint: '체력 +10 · 무작위 카드 1장 연마 · 노인이 털어놓는다 (단서)',
        needClue: 'note',
        effect(run, rng, api) {
          const knew = (run.knownClues ?? []).includes('wine');
          api.addClue('wine');
          const healed = heal(run, 10);
          const name = upgradeOne(run, rng);
          const tail = `체력을 ${healed} 회복했다.${name ? ` 『${name}』 연마.` : ''}`;
          if (knew) {
            return `"(킁킁) …이미 아는 얼굴이구먼. 냄새가 지난 잔보다 짙어. 원한이 풀려야 깬다니까."\n노인은 투덜대면서도 잔을 채워 주었다. ${tail}`;
          }
          return '"습격 쪽지에도 백 일, 제가 눈을 뜨는 것도 백 일 전입니다." 노인이 웃음을 거두었다.\n'
            + '"…그날 밤 내가 따른 술은 백일취(百日醉)일세. 원한을 품고 죽은 자를 백 일 전 아침으로 돌려보내지."\n'
            + `"원한이 풀리면 깨네. 나도 오래전에 마셔 봐서 알아." 노인은 그 이상 말하지 않고 잔을 채웠다.\n${tail}`;
        },
      },
    ],
  },
  sooha: {
    story: true,
    npc: 'sooha',
    minRow: 5, // 대회 중반 이후
    title: '흰 옷의 사내',
    text: '사내는 인파 속으로 빠르게 멀어지고 있다.\n품속에 무언가를 소중히 감싸 쥔 채.',
    options: [
      {
        label: '뒤를 쫓는다',
        hint: '체력 -6 · 단서를 얻을지도',
        effect(run, rng, api) {
          damage(run, 6);
          api.addClue('envoy');
          return '골목 끝에서 사내가 돌아서며 검을 반쯤 뽑았다. 칼등에 손등을 맞았다.\n사내는 품에서 패 하나를 내보였다. 무림맹의 패였다.\n"맹의 일이오. 물러나시오." 그는 그대로 사라졌다.';
        },
      },
      {
        label: '내버려 둔다',
        hint: '체력 +6',
        effect(run) {
          heal(run, 6);
          return '지금 쫓아 봐야 얻을 것은 없다. 숨을 고르고 갈 길을 챙겼다.';
        },
      },
      {
        label: '맹의 사람임을 짚어 불러 세운다',
        hint: '체력 +10 · 행낭에 연막탄',
        needClue: 'envoy',
        effect(run, rng, api) {
          api.addBond('sooha', 1); // 12단계 인연
          const healed = heal(run, 10);
          const kept = api.addItem('smoke');
          return '"무림맹 사람이 뭘 그리 서두르나." 사내가 우뚝 멈췄다. "…내가 맹 사람인 걸 어찌 아시오?"\n'
            + '"흰 옷에 검. 눈에 띄거든." 사내는 잠시 나를 보다가 품에서 연막탄 하나를 꺼내 건넸다.\n'
            + `"…충고 고맙소. 당신도 흰 옷이구려." 체력을 ${healed} 회복했다.${kept ? '' : ' (행낭이 가득 차 돌려주었다.)'}`;
        },
      },
    ],
  },
  // 2구역: 토벌대 막사에서 흰 옷의 사내와 다시 만남 — 이름이 밝혀짐
  soohaCamp: {
    story: true,
    npc: 'sooha',
    intro: 'soohaCamp',
    zone: 1,
    minRow: 2,
    title: '토벌대 막사의 진소하',
    text: '"무림맹 순찰사 진소하요." 사내가 짧게 포권한다.\n백 일 뒤 그 객잔에서, 나 대신 살아 나갈 사내.',
    options: [
      {
        label: '그날 밤에 대해 경고한다',
        hint: '행낭에 연막탄 · 그는 믿을까?',
        effect(run, rng, api) {
          api.addBond('sooha', 1); // 12단계 인연
          const kept = api.addItem('smoke');
          return `"백 일 뒤 청운객잔에 가지 마시오." 진소하는 한참 나를 보더니 연막탄 하나를 건넸다.\n"이상한 사람이군. 쓸 일이 생기면 쓰시오."${kept ? '' : '\n(행낭이 가득 차서 돌려주었다.)'}`;
        },
      },
      {
        label: '검을 섞어 본다',
        hint: '체력 -8 · 무작위 카드 2장 연마',
        effect(run, rng) {
          damage(run, 8);
          const names = [];
          for (let i = 0; i < 2; i++) {
            const options = run.deck.filter(canUpgrade);
            if (options.length === 0) break;
            const card = options[Math.floor(rng() * options.length)];
            card.upgraded = true;
            names.push(CARDS[card.id].name);
          }
          return `정파의 정석 같은 검이었다. 몇 번 베였지만 배운 것이 있다.${names.length ? `\n『${names.join('』, 『')}』 연마.` : ''}`;
        },
      },
      {
        label: '토벌대 진로가 새고 있다고 귀띔한다',
        hint: '은자 +30 · 무작위 카드 1장 연마',
        needClue: 'leak',
        effect(run, rng, api) {
          api.addBond('sooha', 1); // 12단계 인연
          run.gold += 30;
          const name = upgradeOne(run, rng);
          return '"…맹 안에서 샌다고? 증좌 없이 할 말은 아니오." 진소하의 눈빛이 굳었다.\n'
            + '그는 지도를 접고, 아무에게도 말하지 않은 샛길 하나를 짚어 주었다. 정찰 몫으로 은자 30냥도.\n'
            + `"칼끝도 한번 봐 드리리다. 그 길로 가려면 살아 있어야 하니."${name ? `\n『${name}』 연마.` : ''}`;
        },
      },
    ],
  },
  // 3구역: 불타는 관문 뒤에서 주노와 다시 만남
  junoGate: {
    story: true,
    npc: 'juno',
    intro: 'junoGate',
    zone: 2,
    minRow: 3,
    title: '관문 뒤의 주노',
    text: '연기 속에서 노인이 호리병을 흔든다.\n"백 일이 거의 다 됐군. 술 익을 때가 됐어."',
    options: [
      {
        label: '약을 받는다',
        hint: '체력 +25',
        effect(run) {
          const healed = heal(run, 25);
          return `노인이 내민 호리병의 술은 쓰고, 뜨거웠다. 체력을 ${healed} 회복했다.`;
        },
      },
      {
        label: '한 수 배운다',
        hint: '은자 -30 · 보물 하나',
        disabled: (run) => run.gold < 30 || JUNO_TEACHES.every((t) => run.treasures.includes(t)),
        effect(run, rng, api) {
          run.gold -= 30;
          const id = JUNO_TEACHES.find((t) => !run.treasures.includes(t));
          if (!id) return '"자네한테 더 가르칠 게 없구먼." 노인은 술값만 받아 갔다.';
          api.addTreasure(id);
          return `"잘 봐 두게. 두 번은 안 보여 줘." — 보물 ${josa(`『${TREASURES[id].name}』`, '을/를')} 얻었다.`;
        },
      },
    ],
  },
  // 사파 1구역: 도박장에서 빚에 몰린 청운객잔 주인
  innkeeperDebt: {
    story: true,
    npc: 'innkeeper',
    intro: 'innkeeperDebt',
    route: 'unorthodox',
    zone: 0,
    minRow: 3,
    title: '도박장의 객잔 주인',
    text: '청운객잔 주인이 도박장 구석에서 빚쟁이들에게 둘러싸여 있다.\n"조, 조금만 기다려 주시오! 곧 큰돈이 들어올 데가 있소!"',
    options: [
      {
        label: '빚을 대신 갚아 준다',
        hint: '은자 -40 · 그가 털어놓는다 (단서)',
        disabled: (run) => run.gold < 40,
        effect(run, rng, api) {
          run.gold -= 40;
          api.addClue('innkeeper');
          return '주인은 연신 머리를 조아리다 목소리를 낮췄다.\n"…석 달쯤 뒤 그믐 밤에 객잔 문을 걸어 잠그기만 하면, 빚을 다 갚고도 남을 돈을 준다는 손님이 있었소. 얼굴은 못 봤지만… 말씨가 점잖았소."';
        },
      },
      {
        label: '멱살을 잡고 캐묻는다',
        hint: '사파식 · 은자 +15 · 단서',
        effect(run, rng, api) {
          run.gold += 15;
          api.addClue('innkeeper');
          return '주인은 품에 숨겨 둔 은자를 내놓으며 벌벌 떨었다.\n"무, 문만 잠그라 했소! 그날 밤 객잔 문을 잠그면 큰돈을 준다고! 누가 시켰는지는 정말 모르오!"';
        },
      },
      {
        label: '모른 척한다',
        hint: '아무 일도 없음',
        effect() {
          return '남의 빚까지 신경 쓸 여유는 없다.';
        },
      },
      {
        label: '그날 밤 문을 잠그면 당신도 죽는다고 못 박는다',
        hint: '은자 +30 · 행낭 물품 1개',
        needClue: 'innkeeper',
        effect(run, rng, api) {
          run.gold += 30;
          const id = api.randomItem();
          const kept = api.addItem(id);
          return '주인의 얼굴이 하얗게 질렸다. "다, 당신이 그걸 어떻게…!"\n'
            + '"문이 잠기면 자객은 안에 있는 자를 가리지 않는다. 당신도." 주인이 무릎을 꿇었다.\n'
            + `"모, 목숨만은…!" 비상금 30냥과 ${josa(CONSUMABLES[id].name, '을/를')} 떠안기고 그는 줄행랑쳤다.`
            + `${kept ? '' : ' (행낭이 가득 차 물품은 두고 왔다.)'}`;
        },
      },
    ],
  },
  // 사파 1구역: 도박장 뒷방의 술값 내기 — 주노 (만난 횟수는 정파와 함께 셈)
  junoDen: {
    story: true,
    npc: 'juno',
    intro: 'junoDen',
    route: 'unorthodox',
    zone: 0,
    minRow: 4,
    title: '도박장 뒷방의 노인',
    text: '술값 내기 판 한가운데, 노인이 빈 호리병을 흔든다.\n"한 판 하겠나? 지는 쪽이 오늘 밤 술을 사는 거야."',
    options: [
      {
        label: '주사위 판에 은자를 건다',
        hint: '은자 -20 · 절반 확률로 은자 +60',
        disabled: (run) => run.gold < 20,
        effect(run, rng) {
          run.gold -= 20;
          if (rng() < 0.5) {
            run.gold += 60;
            return '주사위 세 개가 모두 여섯. 노인이 호리병으로 이마를 쳤다. "허허, 술값 굳었군!"\n판돈을 쓸어 담았다. 은자 40냥을 벌었다.';
          }
          return '노인이 주사위 그릇을 열었다. 한 끗 차이. "아이고, 오늘 술은 자네가 사는 거야."\n은자 20냥을 잃었다.';
        },
      },
      {
        label: '노인의 밀린 술값을 대신 낸다',
        hint: '은자 -20 · 무작위 카드 1장 연마',
        disabled: (run) => run.gold < 20,
        effect(run, rng) {
          run.gold -= 20;
          const name = upgradeOne(run, rng);
          if (!name) return '노인은 술값이 치러지자마자 탁자에 엎어져 코를 골았다.';
          return '"칼은 등 뒤를 볼 줄 알아야 하네. 판에서도, 골목에서도."\n'
            + `노인이 젓가락으로 탁자를 두드리며 수를 짚어 주었다. ${josa(`『${name}』`, '이/가')} 연마되었다.`;
        },
      },
      {
        label: '판을 짠 타짜의 손목을 잡는다',
        hint: '체력 -6 · 은자 +15 · 행낭에 비도',
        effect(run, rng, api) {
          damage(run, 6);
          run.gold += 15;
          const kept = api.addItem('flyingDagger');
          return '소매에서 주사위가 굴러 나왔다. 타짜의 패거리가 덤볐고, 주먹 몇 대를 맞았다.\n'
            + '"허허, 눈이 밝구먼." 노인이 타짜의 품에서 은자 15냥과 비도 한 자루를 꺼내 던져 주었다.'
            + `${kept ? '' : ' (행낭이 가득 차 비도는 두고 왔다.)'}`;
        },
      },
      {
        label: '그날 밤 그 객잔에 왜 있었는지 묻는다',
        hint: '은자 +25 · 무작위 카드 1장 연마 · 노인이 털어놓는다 (단서)',
        needClue: 'innkeeper',
        effect(run, rng, api) {
          const knew = (run.knownClues ?? []).includes('wine');
          api.addClue('wine');
          run.gold += 25;
          const name = upgradeOne(run, rng);
          const tail = `은자 25냥을 얻었다.${name ? ` 『${name}』 연마.` : ''}`;
          if (knew) {
            return '"(킁킁) …술 이름까지 아는 얼굴이군. 냄새가 한참 짙어졌어. 판을 꽤 여러 번 엎었구먼."\n'
              + `"원한을 다 털어야 끝나는 판이라니까." 노인은 투덜대며 판돈을 밀어 주었다. ${tail}`;
          }
          return '"그날 밤 청운객잔 문은 잠겨 있었습니다. 주인이 돈을 받고 잠갔지요. 그 안에 노인장도 있었고."\n'
            + '노인이 주사위를 내려놓았다. "술꾼이 객잔에 있는 데 이유가 있나. 술이 있으니 있었지."\n'
            + '"…그런데 자넨 오지도 않은 밤을 겪은 얼굴이군. 그럼 내가 따른 잔도 기억하겠지."\n'
            + '"그 술은 백일취(百日醉)일세. 원한을 품고 죽은 자를 백 일 전 아침으로 돌려보내지."\n'
            + `"원한이 풀리면 깨네. 나도 오래전에 마셔 봐서 알아." 노인은 더 말하지 않고 판돈을 밀어 주었다.\n${tail}`;
        },
      },
    ],
  },
  // 사파 2구역: 녹림이 덮치려는 무림맹 행렬 속의 진소하
  soohaAmbush: {
    story: true,
    npc: 'sooha',
    intro: 'soohaAmbush',
    route: 'unorthodox',
    zone: 1,
    minRow: 3,
    title: '산길의 무림맹 행렬',
    text: '녹림 무리가 무림맹 행렬을 덮칠 채비를 하고 있다.\n행렬 맨 앞, 흰 옷에 검을 찬 사내가 보인다.',
    options: [
      {
        label: '몰래 길을 터 준다',
        hint: '체력 +10 · 진소하가 무언가를 건넨다',
        effect(run, rng, api) {
          api.addBond('sooha', 1); // 12단계 인연
          const healed = Math.min(run.maxHp - run.hp, 10);
          run.hp += healed;
          const kept = api.addItem('geumchang');
          return `산채 무리를 다른 길로 돌려보냈다. 진소하가 멀리서 고개를 숙이고, 길가에 금창약을 놓고 갔다.${kept ? '' : ' (행낭이 가득 차 두고 왔다.)'}\n"…사파에도 이런 자가 있었군."`;
        },
      },
      {
        label: '행렬의 짐을 턴다',
        hint: '사파식 · 은자 +45, 체력 -8',
        effect(run) {
          run.gold += 45;
          run.hp = Math.max(1, run.hp - 8);
          return '혼전 속에 짐수레를 털었다. 진소하의 검이 스쳐 팔이 베였다.\n그는 품속의 서찰만은 끝까지 놓지 않았다.';
        },
      },
      {
        label: '흰 학 문양을 조심하라고 전한다',
        hint: '체력 +12 · 은자 +20 · 진소하가 무언가를 건넨다',
        needClue: 'payer',
        effect(run, rng, api) {
          api.addBond('sooha', 1); // 12단계 인연
          const healed = heal(run, 12);
          run.gold += 20;
          const kept = api.addItem('geumchang');
          return '산채 무리를 돌려보내고, 행렬 끝에 쪽지 한 장을 떨어뜨렸다. 『흰 학을 조심하시오.』\n'
            + '쪽지를 펼친 흰 옷의 사내의 얼굴이 굳었다. 그가 숲 쪽을 향해 나직이 말했다.\n'
            + '"…흰 학은 맹 수뇌부의 문양이오. 누군지 모르나, 새겨 두리다."\n'
            + `행렬이 지나간 길가에 금창약과 은자 20냥이 놓여 있었다. 체력을 ${healed} 회복했다.`
            + `${kept ? '' : ' (행낭이 가득 차 금창약은 두고 왔다.)'}`;
        },
      },
    ],
  },
  // 마교 1구역: 혈공 비전을 내리는 장로
  cultElder: {
    story: true,
    npc: 'cultElder',
    intro: 'cultElder',
    route: 'demonic',
    zone: 0,
    minRow: 3,
    title: '혈공 장로의 시험',
    text: '늙은 장로가 핏빛 단지를 내민다.\n"혈공은 피를 내주고 힘을 얻는 법. 마실 테냐?"',
    options: [
      {
        label: '피의 단지를 마신다',
        hint: (run) => `최대 체력 -6 · 희귀 무공 『${CARDS[bloodGift(run)].name}』`,
        effect(run, rng, api) {
          run.maxHp -= 6;
          run.hp = Math.min(run.hp, run.maxHp);
          const id = bloodGift(run);
          api.addCard(id);
          return `쇳물 같은 것이 목을 타고 내려갔다. 몸 어딘가가 빠져나간 대신, 피가 끓는다.\n${josa(`『${CARDS[id].name}』`, '을/를')} 익혔다.`;
        },
      },
      {
        label: '장로에게 혈영대를 묻는다',
        hint: '체력 +10 · 소문을 듣는다',
        effect(run) {
          run.hp = Math.min(run.maxHp, run.hp + 10);
          return '장로는 단지를 거두며 혀를 찼다. "혈영대? 교주님은 요 몇 해 혈영대를 움직이신 적이 없다. 그런데 요즘 녀석들이 자꾸 밖으로 나간단 말이지…"\n장로가 내준 약차로 기운을 차렸다.';
        },
      },
      {
        label: '혈영대를 움직이는 다른 손을 묻는다',
        hint: '체력 +12 · 무작위 카드 1장 연마',
        needClue: 'sender',
        effect(run, rng) {
          const healed = heal(run, 12);
          const name = upgradeOne(run, rng);
          return '"교주님이 아닌 다른 손이라…" 장로가 단지를 젓던 손을 멈췄다. "떠돌이가 그걸 어찌 아느냐."\n'
            + '"좋다. 그 눈치 값으로 혈공 한 자락을 거저 보여 주마. 피는 다음에 받지."\n'
            + `장로의 약차로 체력을 ${healed} 회복했다.${name ? ` 『${name}』 연마.` : ''}`;
        },
      },
    ],
  },
  // 마교 2구역: 중원 진출 길목의 주막 — 주노 (만난 횟수는 정파와 함께 셈)
  junoInn: {
    story: true,
    npc: 'juno',
    intro: 'junoInn',
    route: 'demonic',
    zone: 1,
    minRow: 3,
    title: '길목 주막의 노인',
    text: '노인이 빈 사발을 내밀며 실눈을 뜬다.\n"마교 손님이라… 주막 인심은 술 한 사발부터지."',
    options: [
      {
        label: '노인이 끓인 해장국을 얻어먹는다',
        hint: '체력 +18',
        effect(run) {
          const healed = heal(run, 18);
          return `"피 냄새 나는 속엔 국물이 약이야." 맵고 뜨거운 국물이 뱃속을 데웠다.\n체력을 ${healed} 회복했다.`;
        },
      },
      {
        label: '날뛰는 마기를 다스리는 법을 묻는다',
        hint: '체력 -6 · 무작위 카드 1장 연마',
        effect(run, rng) {
          damage(run, 6);
          const name = upgradeOne(run, rng);
          if (!name) return '노인이 지팡이로 명치를 찔렀다. 숨이 턱 막혔을 뿐, 더 배울 것은 없었다.';
          return '노인이 지팡이로 명치를 찔렀다. 숨이 턱 막혔다. "기운은 막는 게 아니라 흘리는 거야."\n'
            + `막혔던 숨이 트이자 수가 한결 매끄러워졌다. 『${name}』 연마.`;
        },
      },
      {
        label: '화주 한 동이로 술 겨루기를 한다',
        hint: '최대 체력 +6 · 체력 -10',
        effect(run) {
          run.maxHp += 6;
          damage(run, 10);
          return '목구멍에 불이 붙었다. 세 사발째에 탁자가 둘로 보였다. "허허, 마교 놈치고 술이 약하구먼."\n'
            + '속은 뒤집혔지만 몸 안쪽이 단단해졌다. 최대 체력 +6, 체력 -10.';
        },
      },
      {
        label: '혈영대를 부른 서찰 이야기를 꺼낸다',
        hint: '최대 체력 +4 · 체력 +10 · 노인이 털어놓는다 (단서)',
        needClue: 'request',
        effect(run, rng, api) {
          const knew = (run.knownClues ?? []).includes('wine');
          api.addClue('wine');
          run.maxHp += 4;
          const healed = heal(run, 10);
          const tail = `최대 체력 +4, 체력을 ${healed} 회복했다.`;
          if (knew) {
            return '"(킁킁) 술 이름은 이미 아는 얼굴이군. 냄새가 꽤 짙어졌어. 원한이 아직 한참 남았다는 거야."\n'
              + `노인은 투덜대면서도 화주를 한 사발 따라 주었다. ${tail}`;
          }
          return '"백 일 뒤 청운객잔, 흰 옷의 밀사. 혈영대를 부른 서찰에 그렇게 적혀 있었습니다."\n'
            + '"그 밤 노인장도 거기 계셨지요." 노인이 사발을 내려놓았다. "칼 부르는 서찰은 술꾼 소관이 아니야."\n'
            + '"다만 자네 냄새는 알지. 그날 밤 내가 따른 술은 백일취(百日醉)일세."\n'
            + '"원한을 품고 죽은 자를 백 일 전 아침으로 돌려보내지. 원한이 풀리면 깨네."\n'
            + `"나도 오래전에 마셔 봐서 알아." 노인은 그 이상 말하지 않고 화주를 한 사발 따라 주었다.\n${tail}`;
        },
      },
    ],
  },
  // 마교 3구역: 혈영대 막사에서 찾은 서찰
  bloodCamp: {
    story: true,
    npc: 'bloodCamp',
    intro: 'bloodCamp',
    route: 'demonic',
    zone: 2,
    minRow: 3,
    title: '혈영대 막사',
    text: '전장 뒤편, 혈영대 막사가 비어 있다.\n대주의 탁자 위에 봉인된 서찰 뭉치가 놓여 있다.',
    options: [
      {
        label: '서찰을 몰래 읽는다',
        hint: '단서 · 체력 -6 (들킬 뻔함)',
        effect(run, rng, api) {
          run.hp = Math.max(1, run.hp - 6);
          api.addClue('request');
          return '『혈영대주께. 백 일 뒤 청운객잔, 흰 옷의 밀사. 밀서를 회수해 주면 약조한 대로 관문을 열겠소.』\n아래에 찍힌 인장은 마교의 것이 아니었다. 흰 학 — 무림맹의 인장이었다.\n막사를 빠져나오다 보초의 칼에 스쳤다.';
        },
      },
      {
        label: '서찰 뭉치를 통째로 챙긴다',
        hint: '단서 · 은자 +30 · 행낭 물품 1개',
        effect(run, rng, api) {
          run.gold += 30;
          api.addClue('request');
          const id = api.randomItem();
          const kept = api.addItem(id); // BUG-102: 행낭이 가득하면 안내
          return `서찰과 함께 탁자 위의 전낭과 ${josa(CONSUMABLES[id].name, '을/를')} 쓸어 담았다.${bagFull(kept, CONSUMABLES[id].name)}\n펼쳐 본 서찰에는 혈영대 출동을 청하는 글과 흰 학 인장. 혈영대를 부른 것은 교주가 아니라 무림맹이었다.`;
        },
      },
    ],
  },
  // ══ 11단계 날짜 사건: dated 창에 그 구역에 있을 때만 금색 緣 칸 (run.js datedEventsOpen) ══
  // ── 정파 1구역 · 14~22일: 비무대회 귀빈석의 흰 학 (정체는 진엔딩 전까지 비밀) ──
  datedCraneGuest: {
    story: true,
    npc: 'crane',
    intro: 'craneArena',
    route: 'orthodox',
    zone: 0,
    dated: [14, 22],
    title: '귀빈석의 흰 학',
    text: '예선을 마친 비무대 아래, 맹에서 온 귀빈이 승자들에게 상을 내린다.\n흰 도포 소매에 학이 수놓여 있다.',
    options: [
      {
        label: '포권하고 상을 받는다',
        hint: '은자 +35',
        effect(run) {
          run.gold += 35;
          return '귀빈이 은자 주머니를 건넸다. 주머니에도 흰 학이 수놓여 있었다.\n'
            + '"한 철이면 사람이 바뀌네. 다음 대회에서 보세." 은자 35냥을 얻었다.';
        },
      },
      {
        label: '상 대신 한 수 청한다',
        hint: '체력 -6 · 무작위 카드 1장 연마',
        effect(run, rng) {
          damage(run, 6);
          const name = upgradeOne(run, rng);
          return '귀빈이 손가락 두 개로 내 손목을 눌렀다. 팔이 꼼짝도 하지 않았다. 손목이 저릿했다.\n'
            + `"정면만 보는 무공이군. 칼이 늘 앞에서 오는 건 아닐세."${name ? ` 『${name}』 연마.` : ''}`;
        },
      },
      {
        label: '소매의 흰 학 문양을 묻는다',
        hint: '은자 +20 · 무작위 카드 1장 연마 · 곁 단서',
        needClue: 'payer',
        effect(run, rng, api) {
          api.addClue('crane');
          run.gold += 20;
          const name = upgradeOne(run, rng);
          return '"그 학 문양, 맹에서 흔히 쓰는 것입니까?" 귀빈의 손이 아주 잠깐 멈췄다.\n'
            + '"맹의 어른들이 두루 쓰는 문양이지. 눈썰미가 좋군." 그가 웃으며 주머니를 건넸다.\n'
            + '"흰 옷이 잘 어울리는군. 오래 입게." 웃는 얼굴인데, 등이 서늘했다.\n'
            + `은자 20냥을 얻었다.${name ? ` 『${name}』 연마.` : ''}`;
        },
      },
    ],
  },
  // ── 정파 2구역 · 44~52일: 진소하에게 온 밀명 (다음다음 그믐 = 그날 밤, 청운객잔 접선) ──
  datedSoohaOrder: {
    story: true,
    npc: 'sooha',
    intro: 'soohaOrder',
    route: 'orthodox',
    zone: 1,
    dated: [44, 52],
    title: '밤에 온 전령',
    text: '밤늦게 말 한 필이 들이닥친다. 전령은 봉한 서찰을 흰 옷의 순찰사에게만 건넨다.\n순찰사는 촛불 아래 서찰을 읽고, 그 자리에서 태운다.',
    options: [
      {
        label: '모른 척 불을 쬔다',
        hint: '체력 +10',
        effect(run) {
          const healed = heal(run, 10);
          return '장작만 뒤적였다. 서찰 타는 냄새가 젖은 연기에 섞였다.\n'
            + `순찰사는 재를 발로 비벼 끄고 막사로 들어갔다. 체력을 ${healed} 회복했다.`;
        },
      },
      {
        label: '타다 남은 귀퉁이를 줍는다',
        hint: '체력 -5 · 곁 단서',
        effect(run, rng, api) {
          damage(run, 5);
          api.addClue('tryst');
          return '불씨에 손끝을 데었다. 남은 귀퉁이에 몇 글자가 겨우 읽혔다.\n'
            + '『…다음다음 그믐 밤 청운객잔… 맹주의 사람에게 맡은 것을…』 끝에 학 인장이 반쯤 타다 남았다.\n'
            + `(다음다음 그믐. 손꼽아 보니 ${daysLeft(run)}일 뒤, 그날 밤이다. 그는 위에서 불려 가는 거다.)`;
        },
      },
      {
        label: '태운 서찰의 인장을 짚어 말한다',
        hint: '은자 +30 · 무작위 카드 1장 연마 · 곁 단서',
        needClue: 'request',
        effect(run, rng, api) {
          api.addBond('sooha', 1); // 12단계 인연
          api.addClue('tryst');
          run.gold += 30;
          const name = upgradeOne(run, rng);
          return '"방금 태운 서찰, 학 인장이었소?" 순찰사가 칼자루에 손을 얹었다. "…어찌 아시오."\n'
            + '"같은 인장이 찍힌 서찰을 혈영대 막사에서 본 적이 있소." 긴 침묵 끝에 그가 손을 내렸다.\n'
            + '"…말할 수 없소." 그러다 낮게 덧붙였다. "다음다음 그믐 밤, 청운객잔."\n'
            + '"맹주의 사람을 만나라는 것까지만 알아 두시오. 증좌 없이 명을 어길 순 없소."\n'
            + '"다만 그 말은 새겨 두리다." 그가 알려 준 값이라며 은자 30냥을 내밀었다.'
            + `${name ? `\n『${name}』 연마.` : ''}`;
        },
      },
    ],
  },
  // ── 정파 3구역 · 74~82일: 전장 반대쪽, 객잔 길을 그리는 혈영대 척후 ──
  datedScoutMap: {
    story: true,
    npc: 'scout',
    intro: 'scoutMap',
    route: 'orthodox',
    zone: 2,
    dated: [74, 82],
    title: '남쪽 산길의 척후',
    text: '관문 남쪽 산길, 검은 옷 둘이 바위 뒤에서 지도를 그리고 있다.\n전장과는 반대쪽, 청운객잔으로 가는 길이다.',
    options: [
      {
        label: '덮쳐서 지도를 빼앗는다',
        hint: '체력 -8 · 은자 +20 · 행낭 물품 1개',
        effect(run, rng, api) {
          damage(run, 8);
          run.gold += 20;
          const id = api.randomItem();
          const kept = api.addItem(id);
          return '척후 하나는 쓰러지고 하나는 달아났다. 팔에 칼자국이 남았다.\n'
            + '빼앗은 지도엔 청운객잔 자리에 붉은 동그라미, 그 옆에 『해시』 두 글자.\n'
            + `품에서 은자 20냥과 ${josa(CONSUMABLES[id].name, '이/가')} 나왔다.${bagFull(kept, CONSUMABLES[id].name)}`;
        },
      },
      {
        label: '숨어서 길만 외워 둔다',
        hint: '체력 +12',
        effect(run) {
          const healed = heal(run, 12);
          return '바위틈에 몸을 붙이고 숨을 죽였다. 척후들은 길을 세 번 되짚고서야 떠났다.\n'
            + `(남쪽 고개, 개울, 대숲. 그리고 그 객잔.) 숨어 있는 동안 체력을 ${healed} 회복했다.`;
        },
      },
      {
        label: '혈영대 수신호로 척후를 속인다',
        hint: '은자 +30 · 행낭에 벽력탄',
        needClue: 'drill',
        effect(run, rng, api) {
          run.gold += 30;
          const kept = api.addItem('thunderBomb');
          return '바위 위에서 손가락 셋을 접어 보였다. 지난 생, 혈영대 연습판에서 본 "대주의 명"이다.\n'
            + '척후들이 즉시 무릎을 꿇었다. 목소리를 깔았다. "길이 바뀌었다. 짐은 두고 북쪽으로."\n'
            + '"명을 받듭니다!" 그들은 지도와 짐을 두고 사라졌다. (…엉터리 명인데.)\n'
            + `은자 30냥과 벽력탄을 챙겼다.${bagFull(kept, '벽력탄')}`;
        },
      },
    ],
  },
  // ── 사파 1구역 · 14~22일: 쇠빗장을 사러 온 복이 ──
  datedBokiErrand: {
    story: true,
    npc: 'boki',
    intro: 'bokiErrand',
    route: 'unorthodox',
    zone: 0,
    dated: [14, 22],
    title: '쇠빗장 심부름',
    text: '대장간 앞에서 낯익은 점소이가 쇠빗장을 끌어안고 쩔쩔맨다.\n"이, 이게 왜 이렇게 비싸요? 주인 어른이 꼭 쇠로 된 걸 사 오랬는데…"',
    options: [
      {
        label: '빗장 값을 보태 준다',
        hint: '은자 -15 · 체력 +12',
        disabled: (run) => run.gold < 15,
        effect(run, rng, api) {
          api.addBond('boki', 1); // 12단계 인연
          run.gold -= 15;
          const healed = heal(run, 12);
          return '"손님, 복 받으실 거예요!" 복이가 품에서 식은 주먹밥을 꺼내 주었다. 국수 육수로 지은 밥이란다.\n'
            + `(…그날 밤 저 빗장이 잠긴다. 내 돈으로.) 체력을 ${healed} 회복했다.`;
        },
      },
      {
        label: '대장장이를 노려봐 값을 깎아 준다',
        hint: '사파식 · 행낭에 비도',
        effect(run, rng, api) {
          const kept = api.addItem('flyingDagger');
          return '험상궂게 한 번 노려보자 대장장이가 값을 절반으로 내렸다. 덤으로 비도 한 자루까지 쥐여 줬다.\n'
            + '복이가 신이 나서 떠들었다. "주인 어른이 요즘 이상해요. 큰 손님 받을 날이 있다고 빗장부터 바꾸래요."\n'
            + `(큰 손님. …그날 밤 그 큰 손님들은 문을 부수고 들어왔다.)${bagFull(kept, '비도')}`;
        },
      },
      {
        label: '"석 달 뒤, 비가 사흘째 오는 밤"을 조심하라 이른다',
        hint: '체력 +10 · 행낭에 금창약',
        needClue: 'note',
        effect(run, rng, api) {
          api.addBond('boki', 1); // 12단계 인연
          const healed = heal(run, 10);
          const kept = api.addItem('geumchang');
          return '"네? 비 오는 밤이요? 에이, 그런 날 쉬면 국수는 누가 말아요." 복이가 웃다가 내 얼굴을 보고 멈췄다.\n'
            + '"…손님, 그런 무서운 얼굴 하지 마세요. 알았어요. 그날은 부엌에만 꼭 붙어 있을게요."\n'
            + '복이가 주인 몰래 챙겨 온 금창약을 내 손에 쥐여 주었다. "이건 비밀이에요!"\n'
            + `체력을 ${healed} 회복했다.${bagFull(kept, '금창약')}`;
        },
      },
    ],
  },
  // ── 사파 2구역 · 44~52일: 객잔 주인에게 가는 선금 수레 ──
  datedAdvanceCart: {
    story: true,
    npc: 'advanceCart',
    intro: 'advanceCart',
    route: 'unorthodox',
    zone: 1,
    dated: [44, 52],
    title: '선금 수레',
    text: '산채로 이어지는 산길로 전장(錢莊)의 수레가 지난다. 호위는 넷, 짐은 작은 궤짝 하나.\n궤짝에 붙은 꼬리표: 『청운객잔 주인 앞. 선금.』',
    options: [
      {
        label: '수레를 턴다',
        hint: '사파식 · 은자 +50 · 체력 -10',
        effect(run) {
          damage(run, 10);
          run.gold += 50;
          return '호위 넷은 만만치 않았다. 옆구리를 베이고서야 궤짝을 열었다.\n'
            + '은자 50냥. 나머지는 호위가 품고 달아났다.\n'
            + '(…이걸 턴다고 그 문이 안 잠길까. 돈은 또 올 것이다.)';
        },
      },
      {
        label: '뒤를 밟아 어디로 가는지 본다',
        hint: '체력 -4 · 곁 단서',
        effect(run, rng, api) {
          damage(run, 4);
          api.addClue('advance');
          return '이틀을 밟았다. 수레는 산길 끝, 청운객잔 뒷문 앞에 섰다.\n'
            + '주인이 궤짝을 받으며 연신 허리를 굽혔다. "나머지는 그날 밤 문을 잠근 뒤에, 맞지요?"\n'
            + `호위가 내민 전표엔 보낸 이 이름이 먹으로 지워져 있었다. (문이 잠기는 밤까지 ${daysLeft(run)}일.)`;
        },
      },
      {
        label: '호위에게 "문 잠그는 값"이냐고 떠본다',
        hint: '은자 +35 · 행낭 물품 1개',
        needClue: 'innkeeper',
        effect(run, rng, api) {
          run.gold += 35;
          const id = api.randomItem();
          const kept = api.addItem(id);
          return '"문 잠그는 값치고는 궤짝이 작군." 호위의 얼굴이 굳었다. "…네놈이 그걸 어찌 아나."\n'
            + '"그럼 입막음 값은 따로 받아야겠군." 내 말에 호위가 이를 갈며 은자 35냥과 짐 하나를 던지고 수레를 몰았다.\n'
            + `(입을 돈으로 막는 자들이다. 이 돈줄 끝에 그날 밤이 있다.) ${josa(CONSUMABLES[id].name, '을/를')} 얻었다.`
            + bagFull(kept, CONSUMABLES[id].name);
        },
      },
    ],
  },
  // ── 사파 3구역 · 74~82일: 습격 중 지부를 먼저 빠져나가는 흰 학 가마 ──
  datedCraneLeaves: {
    story: true,
    npc: 'crane',
    intro: 'craneHall',
    route: 'unorthodox',
    zone: 2,
    dated: [74, 82],
    title: '먼저 떠나는 가마',
    text: '연합이 지부 외곽을 치는 사이, 뒷문으로 흰 가마 한 채가 조용히 빠져나간다.\n휘장에 흰 학이 날개를 펴고 있다.',
    options: [
      {
        label: '가마를 막아선다',
        hint: '체력 -10 · 은자 +40',
        effect(run) {
          damage(run, 10);
          run.gold += 40;
          return '가마꾼들이 메고 있던 장대가 그대로 창이 되었다. 가마꾼이 아니라 고수들이었다.\n'
            + '한바탕 뒤엉킨 끝에 가마는 빠져나갔다. 길바닥에 떨어진 은자 주머니 하나가 남았다.\n'
            + '휘장 너머 목소리는 끝내 한 번도 흐트러지지 않았다. 은자 40냥을 얻었다.';
        },
      },
      {
        label: '보내 주고 지부로 향한다',
        hint: '체력 +12',
        effect(run) {
          const healed = heal(run, 12);
          return '가마가 숲길로 사라졌다. 쫓아 봐야 얻을 것이 없다.\n'
            + `그가 빠져나간 뒷문은 활짝 열려 있었다. 숨을 고르고 안으로 들어섰다. 체력을 ${healed} 회복했다.`;
        },
      },
      {
        label: '장로만 두고 먼저 가는 까닭을 묻는다',
        hint: '은자 +30 · 무작위 카드 1장 연마 · 곁 단서',
        needClue: 'traitor',
        effect(run, rng, api) {
          api.addClue('craneLeft');
          run.gold += 30;
          const name = upgradeOne(run, rng);
          return '"싸움터에 장로 하나 버려두고 먼저 가는 거요?" 가마가 멈췄다. 휘장 너머에서 낮은 웃음이 났다.\n'
            + '"큰불이 번지기 전엔 몸을 사리는 법이네. 뒷일은 우문 장로가 잘 치를 걸세."\n'
            + '(…버린다는 말을 저리 점잖게.) 가마꾼 하나가 발치에 은자 주머니를 던졌다. "입 다물라는 분부요."\n'
            + `은자 30냥을 얻었다.${name ? ` 『${name}』 연마.` : ''}`;
        },
      },
    ],
  },
  // ── 마교 2구역 · 44~52일: 폐역참의 가짜 객잔, 혈영대가 그날 밤을 연습한다 ──
  datedBloodDrill: {
    story: true,
    npc: 'bloodDrill',
    intro: 'bloodDrill',
    route: 'demonic',
    zone: 1,
    dated: [44, 52],
    title: '혈영대의 연습판',
    text: '버려진 역참 마당에 판자로 지은 가짜 객잔이 서 있다.\n귀면 가면들이 문을 부수고 들어가기를 몇 번이고 되풀이한다.',
    options: [
      {
        label: '가면을 빌려 쓰고 연습에 낀다',
        hint: '체력 -8 · 고급 무공 1장 · 곁 단서',
        effect(run, rng, api) {
          damage(run, 8);
          api.addClue('drill');
          const id = classCard(run, rng);
          if (id) api.addCard(id);
          return '귀면 가면 하나를 빌려 쓰고 줄 끝에 섰다. 문을 부수고, 구석으로 달리고, 흰 옷을 벤다.\n'
            + '손가락 셋을 접으면 "대주의 명". 세 번째에 대원의 칼이 진짜로 어깨를 스쳤다.\n'
            + (id ? `대신 놈들의 몸놀림이 손에 남았다. ${josa(`『${CARDS[id].name}』`, '을/를')} 익혔다.` : '놈들의 몸놀림을 눈에 담았다.');
        },
      },
      {
        label: '허수아비에 먹물을 끼얹고 빠진다',
        hint: '체력 +8',
        effect(run) {
          const healed = heal(run, 8);
          return '먹물 한 동이를 허수아비에 끼얹고 담을 넘었다. 등 뒤에서 고함이 터졌다. "누가 표적을 검게 칠했어!"\n'
            + `(…쓸데없는 짓이다. 그래도 속은 좀 풀렸다.) 체력을 ${healed} 회복했다.`;
        },
      },
      {
        label: '"누가 당신들을 보내는지 아느냐"고 묻는다',
        hint: '최대 체력 +4 · 은자 +25 · 곁 단서',
        needClue: 'sender',
        effect(run, rng, api) {
          api.addClue('drill');
          run.maxHp += 4;
          run.hp += 4;
          run.gold += 25;
          return '담에서 내려서자 칼끝 열 개가 나를 향했다. 귀면이 손가락 셋을 접자 칼끝이 내려갔다.\n'
            + '"흰 옷 하나 베는 데 판이 크군. 누가 당신들을 보내는지는 아시오?"\n'
            + '가면 너머로 한참 숨소리만 들렸다. "…아는 것과 입에 올리는 것은 다르다. 대주한테 그걸 묻는 놈은 처음이군."\n'
            + '"다음엔 흰 옷 벗고 와라. 헷갈리니까." 귀면이 은자 주머니 하나를 던지고 돌아섰다.\n'
            + '최대 체력이 4 늘었다. 은자 25냥을 얻었다.';
        },
      },
    ],
  },
  // ── 마교 3구역 · 74~82일: 혈영대가 베지 말고 쫓으라는 흰 옷 — 진소하 ──
  // 12단계: 같은 판 2구역에서 soohaCaptive 를 봤으면 그가 주인공을 알아봄 (설정 감수 S-LR-01)
  datedSoohaFront: {
    story: true,
    npc: 'sooha',
    intro: 'soohaFront',
    route: 'demonic',
    zone: 2,
    dated: [74, 82],
    title: '전선을 넘는 흰 옷',
    text: '싸움터 틈으로, 흰 옷에 검을 찬 사내가 남쪽으로 빠져나간다.\n혈영대 전령이 그 뒤를 밟으라 외친다.',
    options: [
      {
        label: '혈영대보다 먼저 가서 길을 일러 준다',
        hint: '체력 +6 · 행낭에 연막탄',
        effect(run, rng, api) {
          api.addBond('sooha', 1);
          const healed = heal(run, 6);
          const kept = api.addItem('smoke');
          const seen = (run.seenEvents ?? []).includes('soohaCaptive');
          return (seen
            ? '사내 앞을 가로막았다. 그가 검을 반쯤 뽑다가 멈췄다. "…포로 우리 앞의 그 서열 1위로군."\n'
              + '"남쪽 고개는 혈영대가 보오. 동쪽 물길로 가시오." 그가 한참 나를 보았다. "…이유는 묻지 않겠소."\n'
              + '그가 연막탄 하나를 던져 주고 사라졌다.\n'
            : '사내 앞을 가로막았다. 그가 검을 반쯤 뽑았다. "남쪽 고개는 혈영대가 보오. 동쪽 물길로 가시오."\n'
              + '검이 멈췄다. "…마교가 나를 왜 돕소?" 그가 연막탄 하나를 던져 주고 사라졌다.\n')
            + `체력을 ${healed} 회복했다.${bagFull(kept, '연막탄')}`;
        },
      },
      {
        label: '전령에게 엉뚱한 방향을 알린다',
        hint: '은자 +35',
        effect(run) {
          run.gold += 35;
          return '"북쪽 계곡으로 갔소." 전령이 공을 치하하며 은자 35냥을 내밀었다.\n'
            + '(어차피 저 사내는 그 밤 객잔에 닿는다. 놈들도 그걸 안다. …그럼 이 돈은 공짜다.)';
        },
      },
      {
        label: '"청운객잔에서 기다리는 건 혈영대"라고 귀띔한다',
        hint: '체력 +12 · 은자 +20 · 행낭에 금창약 · 곁 단서',
        needClue: 'request',
        effect(run, rng, api) {
          api.addBond('sooha', 1);
          api.addClue('tryst');
          const healed = heal(run, 12);
          run.gold += 20;
          const kept = api.addItem('geumchang');
          const seen = (run.seenEvents ?? []).includes('soohaCaptive');
          return (seen
            ? '"청운객잔에서 당신을 기다리는 건 혈영대요." 사내가 우뚝 섰다.\n'
              + '"…포로 우리의 그 서열 1위로군. 그 접선은 어찌 아시오."\n'
            : '"청운객잔에서 당신을 기다리는 건 혈영대요." 사내가 우뚝 섰다. "…그 접선을 어찌 아시오."\n')
            + '그가 칼자루를 쥐었다. "그믐 밤의 일은 수뇌부 몇 분만 아오."\n'
            + '"혈영대를 부른 서찰에도 흰 학 인장이 있었소."\n'
            + '사내의 얼굴이 굳었다. "흰 학은 맹 어른들의 문양이오. …증좌 없이 명은 못 어기오."\n'
            + '"다만 그 밤엔 뒷문 가까이 앉으리다." 그가 금창약과 은자 20냥을 두고 사라졌다.\n'
            + `체력을 ${healed} 회복했다.${bagFull(kept, '금창약')}`;
        },
      },
    ],
  },
  // ══ 12단계 인연 장면 (비날짜 이야기 기연, 앞 대사 script.js BOND_INTRO) ══
  // ── 정파 2구역 · 녹림 토벌: 산길에서 산적에게 붙잡힌 복이 ──
  bokiRoad: {
    story: true,
    npc: 'boki',
    intro: 'bokiRoad',
    route: 'orthodox',
    zone: 1,
    minRow: 4, // soohaCamp(2) 다음
    title: '산길의 국수 지게',
    text: '길가에 국수 면을 실은 지게가 엎어져 있다.\n왈패 둘이 밀가루 포대 위에 올라앉아 점소이를 을러댄다.',
    options: [
      {
        label: '왈패를 쫓아내고 지게를 세워 준다',
        hint: '체력 -5 · 행낭에 해독산',
        effect(run, rng, api) {
          damage(run, 5);
          api.addBond('boki', 1);
          const kept = api.addItem('antidote');
          return '왈패 하나가 밀가루 포대를 휘둘렀다. 둘 다 하얗게 뒤집어쓰고서야 달아났다.\n'
            + '"손님 덕에 살았어요! 이거, 요즘 길에 독 쓰는 놈들이 많대서 챙겨 온 건데 드릴게요!"\n'
            + '"청운객잔 오시면 국수 공짜예요! 꼭이요!" (…그 국수, 한 번도 끝까지 못 먹었다.)'
            + bagFull(kept, '해독산');
        },
      },
      {
        label: '칼집째 들어 보이고 지나간다',
        hint: '아무 일도 없음',
        effect() {
          return '칼을 보자 왈패들이 지게를 버리고 달아났다.\n'
            + '점소이는 아무도 없는 골목에 대고 연신 절을 했다. "수호신님, 고맙습니다!" (…그런 건 아니다.)';
        },
      },
      {
        label: '"주인 어른이 요즘 이상하지 않으냐"고 묻는다',
        hint: '체력 +10 · 행낭에 금창약',
        needClue: 'innkeeper',
        effect(run, rng, api) {
          api.addBond('boki', 1);
          const healed = heal(run, 10);
          const kept = api.addItem('geumchang');
          return '왈패를 쫓고 지게를 세워 주며 물었다. 복이가 눈을 동그랗게 떴다. "어떻게 아셨어요?"\n'
            + '"손님도 없는데 빗장을 쇠로 바꾸고, 달력 맨 끝 그믐에만 동그라미를 세 겹 쳐 놨어요."\n'
            + '"…그날 밤엔 부엌에 붙어 있어라." "에이, 그날 오시면 곱빼기 해 드릴게요!"\n'
            + '(…곱빼기를 다 먹을 때까지 살아 있어야 할 텐데.) 복이가 주인 몰래 챙긴 금창약을 쥐여 주었다.\n'
            + `체력을 ${healed} 회복했다.${bagFull(kept, '금창약')}`;
        },
      },
    ],
  },
  // ── 정파 3구역 · 마교 침공 저지: 싸움에 끼지 않고 혈영대를 지켜보는 연화 ──
  rivalGate: {
    story: true,
    npc: 'rival',
    intro: 'rivalGate',
    route: 'orthodox',
    zone: 2,
    minRow: 5, // junoGate(3) 다음
    title: '벼랑 위의 붉은 끈',
    text: '벼랑 아래 관문에서 함성이 오른다. 여인은 그쪽을 보지 않는다.',
    options: [
      {
        label: '한 수 겨뤄 본다',
        hint: '체력 -8 · 고급 무공 1장',
        effect(run, rng, api) {
          damage(run, 8);
          const id = classCard(run, rng);
          if (id) api.addCard(id);
          return '곡도가 붉은 끈처럼 휘어 들어왔다. 세 합 만에 옆구리가 베였다.\n'
            + '"정파치고는 손속이 지저분하네. 칭찬이야. 연화야. 기억해 둬."\n'
            + (id ? `그 곡도의 길이 눈에 남았다. ${josa(`『${CARDS[id].name}』`, '을/를')} 익혔다.` : '그 곡도의 길을 눈에 담았다.');
        },
      },
      {
        label: '저 검은 옷들이 어디로 가는지 일러 준다',
        hint: '체력 +8 · 행낭 물품 1개',
        effect(run, rng, api) {
          api.addBond('yeonhwa', 1);
          const healed = heal(run, 8);
          const id = api.randomItem();
          const kept = api.addItem(id);
          return `"혈영대다. ${daysLeft(run)}일 뒤 밤, 저 산길 끝 객잔으로 간다." 여인이 곡도를 고쳐 쥐었다. "…그걸 어떻게 알아?"\n`
            + '"가 봤다." "흥. 거짓말 같은데, 거짓말하는 얼굴은 아니네."\n'
            + '"빚은 안 지고 살아. …연화. 다음에 보면 그렇게 불러."\n'
            + `여인이 ${josa(CONSUMABLES[id].name, '을/를')} 던지고 벼랑 아래로 사라졌다. 체력을 ${healed} 회복했다.`
            + bagFull(kept, CONSUMABLES[id].name);
        },
      },
      {
        label: '혈영대를 부른 서찰의 인장을 말해 준다',
        hint: '최대 체력 +4 · 은자 +25 · 행낭 물품 1개',
        needClue: 'request',
        effect(run, rng, api) {
          api.addBond('yeonhwa', 1);
          run.maxHp += 4;
          run.hp += 4;
          run.gold += 25;
          const id = api.randomItem();
          const kept = api.addItem(id);
          return '"저놈들을 부른 서찰엔 흰 학 인장이 찍혀 있었다. 교주 것이 아니다." 여인의 눈이 가늘어졌다.\n'
            + '"대주 탁자에 쌓이던 그 서찰… 바깥 손이었다고? 웃기지도 않네."\n'
            + '"좋아, 그 끝은 내가 직접 볼게. 난 연화. 다음엔 내가 먼저 아는 척해 줄게."\n'
            + `연화가 은자 25냥과 ${josa(CONSUMABLES[id].name, '을/를')} 던져 주었다. 최대 체력이 4 늘었다.`
            + bagFull(kept, CONSUMABLES[id].name);
        },
      },
    ],
  },
  // ── 사파 3구역 · 지부 습격: 지부로 가는 길의 분타, 서고를 뒤지는 연화 ──
  rivalHall: {
    story: true,
    npc: 'rival',
    intro: 'rivalHall',
    route: 'unorthodox',
    zone: 2,
    minRow: 2,
    title: '분타 서고의 붉은 끈',
    text: '불똥이 서가로 옮겨붙는다. 여인은 아랑곳없이 다음 서찰함에 손을 뻗는다.\n사파 연합 차림은 아니다.',
    options: [
      {
        label: '맹의 고수로 알고 덤빈다',
        hint: '체력 -8 · 고급 무공 1장',
        effect(run, rng, api) {
          damage(run, 8);
          const id = classCard(run, rng);
          if (id) api.addCard(id);
          return '다섯 합 만에 서가 하나가 통째로 무너졌다. 둘 다 재를 뒤집어썼다.\n'
            + '"맹 사람 아니거든? 사파 주제에 제법이네. 다음엔 불 없는 데서 붙자. 연화라고 하면 알 거야."\n'
            + (id ? `곡도에 베인 자리가 욱신거린다. 대신 ${josa(`『${CARDS[id].name}』`, '을/를')} 익혔다.` : '곡도에 베인 자리가 욱신거린다.');
        },
      },
      {
        label: '같이 서찰함을 뒤진다',
        hint: '은자 +25 · 무작위 카드 1장 연마',
        effect(run, rng, api) {
          api.addBond('yeonhwa', 1);
          run.gold += 25;
          const name = upgradeOne(run, rng);
          return '"뭘 찾지." "혈영대 대주한테 오는 서찰. 교 안에선 끝이 안 보여서, 밖에서 찾는 중이야."\n'
            + '둘이서 서찰함 스무 개를 뒤엎었다. 나온 건 은자 주머니 하나뿐이었다.\n'
            + '"…서찰 한 장 안 남겼네. 지독하게 깔끔한 놈이야."\n'
            + '"너, 손 빠르네. 연화야. 다음에도 같이 뒤지든가."\n'
            + `은자 25냥을 나눠 받았다.${name ? ` 『${name}』 연마.` : ''}`;
        },
      },
      {
        label: '흰 학 문양부터 찾아보라고 일러 준다',
        hint: '체력 +10 · 은자 +20 · 행낭 물품 1개',
        needClue: 'payer',
        effect(run, rng, api) {
          api.addBond('yeonhwa', 1);
          const healed = heal(run, 10);
          run.gold += 20;
          const id = api.randomItem();
          const kept = api.addItem(id);
          return '"서찰을 찾으려면 흰 학 문양부터 봐라." 여인이 손을 멈췄다. "흰 학? 맹 어른들이 두루 쓰는 문양이잖아."\n'
            + '"…알았어, 눈여겨볼게. 너 사파 맞아? 하는 말이 꼭 맹 사람 같아."\n'
            + '"이건 정보 값. 연화한테 빚진 놈은 없어."\n'
            + `은자 20냥과 ${josa(CONSUMABLES[id].name, '을/를')} 받았다. 체력을 ${healed} 회복했다.`
            + bagFull(kept, CONSUMABLES[id].name);
        },
      },
    ],
  },
  // ── 사파 3구역 · 지부 습격: 분타에서 다친 맹 사람들을 감싸는 진소하 ──
  soohaHall: {
    story: true,
    npc: 'sooha',
    intro: 'soohaHall',
    route: 'unorthodox',
    zone: 2,
    minRow: 6, // rivalHall(2) 다음
    title: '불길 속의 흰 옷',
    text: '불타는 분타 마당. 연합 졸개들이 흰 옷의 순찰사를 에워쌌다.\n그는 등 뒤의 다친 맹 사람들을 감싸고 물러서지 않는다.',
    options: [
      {
        label: '졸개들을 물리고 뒷길을 터 준다',
        hint: '체력 -6 · 행낭에 홍삼편',
        effect(run, rng, api) {
          damage(run, 6);
          api.addBond('sooha', 1);
          const kept = api.addItem('ginseng');
          return '"이 사람들은 내 몫이다. 물러가." 졸개 몇이 덤볐고, 주먹 몇 대를 맞고서야 길이 열렸다.\n'
            + '순찰사가 다친 이를 업으며 말했다. "사파에게 목숨을 빚지다니. …언젠가 갚으리다."\n'
            + `그가 품에서 홍삼편 하나를 꺼내 던졌다.${bagFull(kept, '홍삼편')}`;
        },
      },
      {
        label: '혼전에 끼어 분타 금고를 턴다',
        hint: '사파식 · 은자 +40 · 체력 -6',
        effect(run) {
          damage(run, 6);
          run.gold += 40;
          return '흰 옷과 졸개들이 뒤엉킨 사이 분타 금고를 털었다. 은자 40냥.\n'
            + '돌아보니 순찰사는 다친 이들을 업고 뒷문으로 빠진 뒤였다. 팔에 누구 것인지 모를 칼자국이 남았다.';
        },
      },
      {
        label: '"그믐 밤 접선엔 칼을 뽑아 두라"고 이른다',
        hint: '체력 +12 · 은자 +20 · 무작위 카드 1장 연마',
        needClue: 'tryst',
        effect(run, rng, api) {
          api.addBond('sooha', 1);
          const healed = heal(run, 12);
          run.gold += 20;
          const name = upgradeOne(run, rng);
          return '졸개들을 물리고 순찰사 곁을 스치며 낮게 말했다. "그믐 밤 청운객잔. 맹주의 사람은 오지 않소."\n'
            + '순찰사의 검 끝이 떨렸다. "…그 접선을 어찌 아시오." "칼은 뽑아 두고 앉으시오. 등은 비우지 말고."\n'
            + '"명은 명이오." 한참 뒤 그가 덧붙였다. "…다만 칼은 무릎 위에 두리다."\n'
            + `그가 남긴 은자 20냥을 챙겼다. 체력을 ${healed} 회복했다.${name ? ` 『${name}』 연마.` : ''}`;
        },
      },
    ],
  },
  // ── 마교 2구역 · 중원 진출: 서열을 잃고도 모닥불 곁에 따라붙은 연화 (1구역 두목전 뒤) ──
  rivalRiver: {
    story: true,
    npc: 'rival',
    intro: 'rivalRiver',
    route: 'demonic',
    zone: 1,
    minRow: 1, // junoInn(3)보다 먼저 — 서열전 직후
    title: '모닥불 곁의 붉은 끈',
    text: '연화가 곡도를 닦다 말고 턱짓으로 공터를 가리킨다. 한 판 더 하자는 뜻이다.',
    options: [
      {
        label: '대련 청을 받아 준다',
        hint: '체력 -8 · 무작위 카드 2장 연마',
        effect(run, rng, api) {
          damage(run, 8);
          api.addBond('yeonhwa', 1);
          const names = upgradeMany(run, rng, 2);
          return '"진 사람 청을 받아 주는 놈은 처음이네." 모닥불이 사그라들 때까지 합을 나눴다.\n'
            + '"…다음 서열전 땐 내가 이겨. 그때까지 죽지 마."'
            + (names.length ? `\n『${names.join('』, 『')}』 연마.` : '');
        },
      },
      {
        label: '"따라오지 마라" 하고 돌아선다',
        hint: '체력 +10',
        effect(run) {
          const healed = heal(run, 10);
          return '"명령하지 마. 서열은 졌어도 발은 내 거야." 연화는 그래도 모닥불 곁을 떠나지 않았다.\n'
            + `앞쪽 막사에서 한숨 푹 잤다. 체력을 ${healed} 회복했다.`;
        },
      },
      {
        label: '혈영대에 서찰을 보내는 손을 같이 쫓자고 한다',
        hint: '최대 체력 +4 · 은자 +20 · 행낭 물품 1개',
        needClue: 'sender',
        effect(run, rng, api) {
          api.addBond('yeonhwa', 1);
          run.maxHp += 4;
          run.hp += 4;
          run.gold += 20;
          const id = api.randomItem();
          const kept = api.addItem(id);
          return '"대주에게 서찰이 온다 했지. 교주 것도 아닌 서찰이. 그게 혈영대를 어디로 보내는지, 같이 보자."\n'
            + '곡도가 멈췄다. "…서열전에서 흘린 말을 여태 쥐고 있었어? 집요하네."\n'
            + '"좋아. 교 안쪽은 내가 볼게. 대신 뭐가 나오면 나한테 먼저 말해."\n'
            + `연화가 은자 20냥과 ${josa(CONSUMABLES[id].name, '을/를')} 던졌다. 최대 체력이 4 늘었다.`
            + bagFull(kept, CONSUMABLES[id].name);
        },
      },
    ],
  },
  // ── 마교 2구역 · 중원 진출: 포로로 잡힌 맹 순찰사 진소하 (같은 판 datedSoohaFront 가 알아봄) ──
  soohaCaptive: {
    story: true,
    npc: 'sooha',
    intro: 'soohaCaptive',
    route: 'demonic',
    zone: 1,
    minRow: 6, // junoInn(3) 다음
    title: '포로 우리의 흰 옷',
    text: '집사가 횃불을 들고 우리 앞을 지킨다. 묶인 사내는 고개를 숙인 채 눈만 들어 이쪽을 본다.',
    options: [
      {
        label: '서열 1위의 이름으로 데려간다',
        hint: '체력 +8 · 행낭에 연막탄',
        effect(run, rng, api) {
          api.addBond('sooha', 1);
          const healed = heal(run, 8);
          const kept = api.addItem('smoke');
          return '"이 포로는 내가 데려간다. 장로께는 내가 말한다." 집사가 입술을 깨물었다. "…서열 1위의 뜻이라면."\n'
            + '숲 그늘에서 밧줄을 끊어 주었다. "마교가 어째서 나를 놓아주는 거요." "언젠가 갚을 날이 올 거요."\n'
            + '사내는 한참 나를 보다가 소매에서 연막탄 하나를 꺼냈다. "…숨겨 둔 건 이것뿐이오."\n'
            + `체력을 ${healed} 회복했다.${bagFull(kept, '연막탄')}`;
        },
      },
      {
        label: '집사에게 맡겨 둔다',
        hint: '은자 +30',
        effect(run) {
          run.gold += 30;
          return '"서열 1위께서 잡으신 걸로 올리겠습니다." 집사가 공을 치하하며 은자 30냥을 내밀었다.\n'
            + '이튿날 아침, 우리는 비어 있었다. 밧줄은 이로 끊겨 있었다. (…질긴 사내다.)';
        },
      },
      {
        label: '"품에 없는 그것을 꼭 쥐고 가라"고 귀띔한다',
        hint: '체력 +12 · 은자 +20 · 행낭에 연막탄',
        needClue: 'note',
        effect(run, rng, api) {
          api.addBond('sooha', 1);
          const healed = heal(run, 12);
          run.gold += 20;
          const kept = api.addItem('smoke');
          return `집사를 물리고 낮게 말했다. "품에 없는 그것. ${daysLeft(run)}일 뒤 밤, 청운객잔까지 꼭 쥐고 가시오."\n`
            + '사내의 얼굴에서 핏기가 가셨다. "…당신, 그걸 어찌 아시오." "그걸 노리는 칼에 한 번 죽어 봤소."\n'
            + '"…?" (…말이 헛나갔다.) 밧줄을 끊어 주자, 그가 소매에 숨긴 연막탄을 내밀고 숲으로 사라졌다.\n'
            + '집사가 거둬 둔 그의 노잣돈은 내 몫이 되었다.\n'
            + `체력을 ${healed} 회복했다.${bagFull(kept, '연막탄')}`;
        },
      },
    ],
  },
  herbSeller: {
    title: '약초 파는 노파',
    text: '등이 굽은 노파가 바구니 가득 약을 팔고 있다.\n"상처엔 금창약, 몸을 보하는 덴 소환단이라오. 소환단은 한 번 먹으면 평생 가지."',
    options: [
      {
        label: '소환단을 산다',
        hint: '은자 -45 · 보물(영약) 소환단: 최대 체력 +10',
        disabled: (run) => run.gold < 45 || run.treasures.includes('soHwan'),
        effect(run, rng, api) {
          run.gold -= 45;
          api.addTreasure('soHwan');
          return '쌉쌀한 환약을 삼키자 단전이 뜨거워졌다. 최대 체력이 10 늘었다.';
        },
      },
      {
        label: '금창약을 산다',
        hint: '은자 -25 · 행낭에 금창약 2개 (자리만큼)',
        disabled: (run) => run.gold < 25 || run.bag.length >= BAG_SIZE,
        effect(run, rng, api) {
          run.gold -= 25;
          const got = [api.addItem('geumchang'), api.addItem('geumchang')].filter(Boolean).length;
          return got
            ? `금창약 ${got}개를 행낭에 넣었다.`
            : '값은 치렀는데 행낭이 가득 차서 넣을 데가 없다… 노파가 혀를 찼다.';
        },
      },
      {
        label: '거절한다',
        hint: '아무 일도 없음',
        effect() {
          return '"아쉽구려." 노파는 다음 손님을 찾아 떠났다.';
        },
      },
    ],
  },
  bundle: {
    title: '수상한 보따리',
    text: '비무대 아래 그늘에 주인 없는 보따리가 놓여 있다.\n누군가 급히 두고 간 것 같다.',
    options: [
      {
        label: '열어 본다',
        hint: '행낭 물품 2개 · 함정일 수도',
        effect(run, rng, api) {
          const names = [];
          for (let i = 0; i < 2; i++) {
            const id = api.randomItem();
            if (api.addItem(id)) names.push(CONSUMABLES[id].name);
          }
          let text = names.length ? `${josa(names.join(', '), '을/를')} 챙겼다.` : '쓸 만한 게 있었지만 행낭이 가득 찼다.';
          if (rng() < 0.35) {
            damage(run, 7);
            text = `매듭에 숨겨진 독침에 찔렸다! 체력 -7.\n그래도 ${text}`;
          }
          return text;
        },
      },
      {
        label: '손대지 않는다',
        hint: '아무 일도 없음',
        effect() {
          return '남의 물건에 손댈 이유는 없다.';
        },
      },
    ],
  },
  cave: {
    title: '수련동',
    text: '산비탈에 이끼 낀 동굴이 있다. 벽에 검흔이 가득하다.\n누군가 오래 수련한 자리다.',
    options: [
      {
        label: '명상한다',
        hint: '기본 무공 1장 제거 · 체력 +8',
        effect(run, rng, api) {
          // 덱의 기본 무공은 늘 무소속 기본(정파 계열 기본) — 맹세한 편의 기본이 아님 (17-D)
          const basic = classOf({ faction: 'orthodox', cls: run.cls }).basic;
          const removed = api.removeFirst(basic);
          heal(run, 8);
          return removed
            ? `잡념을 비웠다. 덱에서 ${CARDS[basic].name} 1장을 덜어 내고, 체력을 8 회복했다.`
            : '마음을 가다듬으니 체력이 8 회복되었다.';
        },
      },
      {
        label: '검흔을 따라 수련한다',
        hint: '체력 -8 · 무작위 카드 2장 연마',
        effect(run, rng) {
          damage(run, 8);
          const names = [];
          for (let i = 0; i < 2; i++) {
            const options = run.deck.filter(canUpgrade);
            if (options.length === 0) break;
            const card = options[Math.floor(rng() * options.length)];
            card.upgraded = true;
            names.push(CARDS[card.id].name);
          }
          return names.length
            ? `몸이 부서질 듯했지만 ${josa(`『${names.join('』, 『')}』`, '을/를')} 연마했다.`
            : '더 연마할 것이 없었다. 체력만 잃었다.';
        },
      },
      {
        label: '떠난다',
        hint: '아무 일도 없음',
        effect() {
          return '갈 길이 바쁘다.';
        },
      },
    ],
  },
};

export const EVENT_IDS = Object.keys(EVENTS);
