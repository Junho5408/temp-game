// 8-E 밸런스 (QA qa-20261127-1430 · BUG-056~062, 사용자 승인 "추천 방안으로")
// 류파 재편 뒤 같은 계열 안 류파 격차를 줄이는 수치 조정. cards.js 가 류파 재편 다음에 한 번 적용.
// 규칙: 류파 카드 전체에 같은 폭으로 (연마 값도 같이) — QA 실험(qa-output/.../exp/mods.mjs)과 같은 식
export function applyBalance8E(CARDS) {
  const school = (s, f) => {
    for (const c of Object.values(CARDS)) {
      if (c.school !== s || c.retired) continue;
      f(c, false);
      if (c.upgrade) f(c.upgrade, true);
    }
  };
  const set = (id, patch, up) => {
    Object.assign(CARDS[id], patch);
    if (up) CARDS[id].upgrade = { ...CARDS[id].upgrade, ...up };
  };

  // BUG-056 마교: 독혈 흡혈 0.5→0.4·0.75→0.6, 혈영대·혈수 체력 대가 -2(최소 1), 혈수 혈계 +1
  school('dokhyeol', (c) => {
    if (c.lifesteal === 0.5) c.lifesteal = 0.4;
    if (c.lifesteal === 0.75) c.lifesteal = 0.6;
  });
  school('hyeolyeong', (c, up) => { if (!up && c.hpCost) c.hpCost = Math.max(1, c.hpCost - 2); });
  school('hyeolsu', (c, up) => {
    if (!up && c.hpCost) c.hpCost = Math.max(1, c.hpCost - 2);
    if (c.bloodPact) c.bloodPact += 1;
  });

  // BUG-058 사파 검객: 흑도 약화 보너스 +2·피해 +1, 낭인 피해 +3·발도 +2
  school('heukdo', (c) => {
    if (c.dirtyBonus) c.dirtyBonus += 2;
    if (c.damage) c.damage += 1;
  });
  school('nangin', (c) => {
    if (c.damage) c.damage += 3;
    if (c.opener) c.opener += 2;
  });

  // BUG-059 사파 권사: 전장권 은자 대가↓·수입↑, 흑호권 피해 +1·약화 보너스 +1
  set('uCoinFist', { goldCost: 3 });
  set('purseThrow', { goldCost: 7 });
  set('uHireAssassin', { goldCost: 10 });
  set('uGoldRain', { goldCost: 22 });
  set('uHiredThug', { goldCost: 5 });
  set('uShakedown', { gold: 6 }, { gold: 9 });
  set('uPurseGuard', { gold: 6 }, { gold: 9 });
  school('heukho', (c) => {
    if (c.damage) c.damage += 1;
    if (c.dirtyBonus) c.dirtyBonus += 1;
  });

  // BUG-060 정파 검객: 남궁 검기 +1, 무당 공격 예고 시 +2·반격 +1
  school('namgung', (c) => { if (c.swordQi) c.swordQi += 1; });
  school('mudang', (c) => {
    if (c.bonusIfAttacking) c.bonusIfAttacking += 2;
    if (c.riposte) c.riposte += 1;
  });

  // BUG-061 사파 살수: 독문 터뜨리기 +1
  school('dokmun', (c) => { if (c.burst) c.burst += 1; });

  // BUG-062 반격만 있는 일반·고급 무공: 반격 +2 (골목대장 유지 +1)
  set('uCatchPunch', { riposte: 7 }, { riposte: 9 });
  set('uDirtyCounter', { riposte: 6 }, { riposte: 8 });
  set('dRecoilFist', { riposte: 5 }, { riposte: 6 });
  set('dMagiRecoil', { riposte: 6 }, { riposte: 8 });
  set('uAlleyBoss', { power: { riposte: 3 } }, { power: { riposte: 4 } });
  // BUG-064 (qa-20261130-1400 재측정): 고혈참 혼자 시작 덱 넣기 1구역 +24.9%p — 피해 5→4, 연마 7→6 (천독흡혈 수준)
  set('dWitherCut', { damage: 4 }, { damage: 6 });

  // QA qa-20261201-0041 (최종 QA, 사용자 "추천대로 진행해줘")
  // BUG-095 사파 권사 흑호권 과보정(BUG-059·062): 지속 반격과 희귀 연타를 QA 실험(exp-heukho3)값으로 — 골목대장 반격 3→1(연마 4→2), 뒷골목 왕 반격 2→1, 흑호난무 5→3(6→4), 맹호출림 4→2(5→3)
  set('uAlleyBoss', { power: { riposte: 1 } }, { power: { riposte: 2 } });
  set('uStreetKing', { power: { ...CARDS.uStreetKing.power, riposte: 1 } });
  set('uTigerDance', { damage: 3 }, { damage: 4 });
  set('uTigerLeap', { damage: 2 }, { damage: 3 });
  // BUG-097 사파 살수 함정: 덫 피해 +2 (연마도 +2). 피해가 없던 그물 치기는 QA 실험(exp-trap)대로 3 (연마 5)
  school('hamjeong', (c) => {
    if (!c.trap) return;
    c.trap = { ...c.trap, damage: (c.trap.damage ?? 1) + 2 };
  });
  CARDS.uSnareNet.upgrade.trap.damage = 5;
  // 고친 봇 재측정 (qa-20261201-0041 후속): 위 네 장만으로는 사파 권사 기본 73~77·smart 77~87 — BUG-059 의 흑호권 피해 +1·약화 보너스 +1 을 되돌림 (실험 E2: 기본 43/54·smart 60/70)
  school('heukho', (c) => {
    if (c.dirtyBonus) c.dirtyBonus = Math.max(0, c.dirtyBonus - 1);
    if (c.damage) c.damage = Math.max(1, c.damage - 1);
  });
  // BUG-100 사파 검객 몰아서 27.5 (기준 35 아래): 녹림·낭인 피해 +1 (실험 S4: 기본 36/44·smart 62.5/63)
  for (const sc of ['nokrim', 'nangin']) school(sc, (c) => { if (c.damage) c.damage += 1; });
  // 고친 봇에서 정파 검객 63/62 (기준 55 위): 옛 지도 판 2구역 때문에 올렸던 BUG-060(남궁 검기 +1·무당 공격 예고 +2·반격 +1)을 되돌리고 화산 피해 -1 (실험 O4: 기본 57.5/50.5·smart 69/63.5)
  school('namgung', (c) => { if (c.swordQi) c.swordQi = Math.max(1, c.swordQi - 1); });
  school('mudang', (c) => {
    if (c.bonusIfAttacking) c.bonusIfAttacking -= 2;
    if (c.riposte) c.riposte -= 1;
  });
  school('hwasan', (c) => { if (c.damage) c.damage = Math.max(1, c.damage - 1); });
}

// QA qa-20261130-0100 · BUG-075·076 (사용자 승인 "추천안대로")
// 귀면·백리현의 위험이 "반격 자세" 하나에 몰려 있어서, 의도를 읽으면 너무 쉽고 안 읽으면 너무 어려웠음.
// 반격 벌점은 줄이고(10→6) 반격과 상관없는 압박(체력·2단계 피해)을 늘림. enemies.js 가 마지막에 한 번 적용.
export function applyEnemyBalance9(ENEMIES) {
  const counter = (def, n) => {
    for (const act of [...def.pattern, ...(def.phase2?.pattern ?? [])]) if (act.counter) act.counter = n;
  };
  const g = ENEMIES.gwimyeon;
  counter(g, 6);
  g.maxHp = 270; // 235 → 270
  const p2 = Object.fromEntries(g.phase2.pattern.map((a) => [a.name, a]));
  p2['혈영난무'].damage = 6; // 5×5 → 6×5
  p2['귀면멸살'].damage = 46; // 40 → 46
  p2['혈인'].damage = 17; // 14 → 17
  counter(ENEMIES.baekri, 6); // BUG-075: 진엔딩 연전의 백리현도 반격 6
  // QA qa-20261130-1400 (사용자 "추천안대로")
  g.phase2.strength = 5; // BUG-087: 3 → 5 (최종 난이도를 실제로 정하는 건 2단계 연타 × 기세 — 귀면멸살 피해는 봇이 끊어서 효과 없었음)
  ENEMIES.twinBlade.pattern.find((a) => a.name === '살기 개방').strength = 2; // BUG-089: 3 → 2 (사망률 35 경계)
  ENEMIES.fallenMonk.maxHp = 48; // BUG-089: 54 → 48 (마교 2구역 일반 적 사망률 15 경계)
}
