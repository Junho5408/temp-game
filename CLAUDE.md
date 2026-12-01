# 프로젝트: temp-game (임시 이름)

## 개요
- 웹 게임 (HTML/JS), 모바일 터치 지원 예정
- 상세 기획: docs/SPEC.md / 스토리: docs/STORY.md / 계획: docs/PLAN.md / 일지: docs/PROGRESS.md

## 현재 상태
- 진행 중: **대개편** (docs/DESIGN-14.md 정본) — 15~18단계 개발 완료(중원 지도·관문·맹세·장소 20곳·회귀 다듬기·두목 규칙·밸런스·연출), 최종 QA(qa-20261201-0041)와 그 티켓 처리까지 끝남. 판은 중원 지도 판 하나(run.mode 'world', 저장 v2, 옛 v1 저장은 알림 뒤 지움). 계열 3(검객·권사·살수) × 편 3(맹세) = 9개 길, 길마다 기본 + 류파 3개
- 류파: src/core/schools.js (SCHOOLS[세력-계열]), 카드 데이터 src/core/rework-<세력>[-<계열>].js (cards.js 의 REWORK_LIST 순서로 적용, REWORKS[세력].decks/basic → routes.js classes). 판은 run.cls, 보상은 cardPool(세력·계열) + pickFromPool(류파 쏠림 SCHOOL_WEIGHT 3)
- 새 규칙: 반격 riposte · 호신 guard (적 차례 동안, 내 턴 시작에 0, 다 막은 타는 안 맞은 것) · 발도 opener (턴 첫 초식)
- 주인공 그림: heroArt(세력, 계열) + HERO_READY (src/ui/characters.js), 적 전용 예전 그림은 foe-<세력>-<계열>. 선택 화면 초상은 tools/art/hero_portrait.py. 주인공 9칸 모두 같은 얼굴, 공격 자세 그림(<키>-attack.webp, SPRITES[키].attack) 주인공 9장 + 두목·고수 19명 모두 (Canva 생성: docs/art/prompts-*-attack.md, 흰 배경은 tools/art/white_to_green.py)
- QA 티켓: BUG-001~108 모두 처리 (최종 QA qa-20261201-0041 → BUG-090~108) — docs/qa/tickets/INDEX.md. 밸런스 조정 모음 src/core/balance-8e.js (맨 끝이 최종 QA 처리분)
- 중원 지도 판(15단계): src/core/stats.js(능력치·경지·수련 오름 trainGain·statBonusFx → createBattle bonusFx) · world.js(PLACES·ROADS·placeOpen·actOf) · travel.js(travel·길 위 사건·scaleForDay·train/trainMany·rest·openShop), run.js createRun({mode:'world'})·toMap(→ place/nightfall)·parseWorldRun, 화면 src/ui/world.js renderWorld, 대사 script.js worldStartLines·worldNightfallLines(run)·villageLines·ACT_LINES(그믐)·RAIN_LINES·PLACE_LINES·GATE_LINES(start/known/done)·LIFE_TITLES·endingScene (main.js arrivalLines: 그믐→비→장소)
- 넓히기(17단계): 장소 20곳(world.js PLACES·ROADS·PLACE_RULES), 관문·시험 gates.js(TEACH 27류파, placeTestDone 희귀), 이야기 배치 src/core/world-events.js(WORLD_EVENTS·bondLifeCap) → run.js toMap·worldStoryAt, 옛 map.js 없음
- 다듬기(18단계): 회귀 src/core/regress.js(수련 요령 knack·숨은 스승 MASTERS 넷·하오문 소문·첫 생 추천 일정) + travel.js approach(돌아간다·그대로·매복을 노린다), 두목 규칙 src/core/boss-rules.js(관문 두목 여덟 — enemies.js 끝에서 applyBossRules), 경지 돌파 연출 stats.js realmsCrossed·REALM_PERKS → main.js realmFlash, 길 떠나는 점 ui/world.js animateTravel, 소리 sfx('realm'·'step')
- 관문·맹세(16단계): src/core/gates.js (GATES 비무대회·녹림 토벌/가입·마교 서열전·전선 셋, gateOpen·startGate·advanceGate·expelFromGate, TEACH·startLearn·chooseLearn), world.js PLACE_RULES(적대·61일 전선), run.faction 은 맹세할 때 정해짐(그 전 null), 회귀 지식 meta.gates·roads·places → createRun knownGates·knownRoads, 봇 tools/qa/world-bot.mjs (전투 판단 공용 bot-battle.mjs), smoke F17
- 전투 깊이(13단계): battle.js 응수 react·끊기 foil·고유 게이지 rule(enemies.js RULES)·철포삼 꺼짐 ironOff·포박 bind, 화면 rulePreview·reactLines, 상태 응수(체력·마기·호신)는 턴 끝 판정, 응수 위력 상한 REACT_CAP 6, 스모크·테스트는 muteEnemyRules
- 인연: src/core/bonds.js (meta.bonds, BOND_THRESHOLD, FINALE_EFFECT, finaleAllies) ← events.js api.addBond → run.pendingBonds. 그날 밤 run.allies, 대사 script.js finaleLines·withFragments·ENDING_TITLES, 기록 meta.endings. 다른 길 인물 장면 bokiRoad·rivalGate·rivalHall·soohaHall·rivalRiver·soohaCaptive
- 다음 할 일: 최종 QA(qa-20261201-0041) 티켓 BUG-090~108 모두 처리. 남은 경계: 마교 권사 기본 58~61·정파 권사/검객 몰아서 57~59 (능력치가 정함 — 사람 플레이로 확인), 혈독 입맞춤 인과, 흑도 맹주(gangLordD) 봇 경로, BUG-064 다른 카드. 밸런스 기준(BUG-093·098): **고친 중원 봇**(npm run qa:balance) 기본 그날 밤 승 35~55% · smart 80% 이하 · 몰아서/고르게 차 15%p 이하, 사파 살수만 기본 20% 이상 + smart 40~60%. GitHub Pages 는 이미 켜져 있음(https://junho5408.github.io/temp-game/)
- 백 일 달력: src/core/calendar.js (DAY_LIMIT 100 → run.phase 'nightfall' → beginNight → startNight, 그날 밤 적 체력·기세 run.js NIGHT_SCALE), 막 1~41·42~71·72~100(world.js actOf, 길 위 적 travel.js eraOf·scaleForDay), 날짜 사건 events.js dated:[시작,끝] + world-events.js 장소, 회귀 지식 meta.foes·meta.dated → createRun knownFoes·nemesis·knownDated → battle foresight(foresightPreview, 나를 죽인 적 허초 무효는 고수·두목만)
- 회귀: 백일취(STORY.md 회귀의 비밀). 回 선택지 = events 의 needClue (run.knownClues), 회귀 직후 대사 wakeLines(n, meta) 는 meta.lastDeath·lastEnd·clues 로 갈림
- 진엔딩: routes.js TRUE_CLUES(세 길 핵심 단서, 전선에서 한 생에 하나) → startNight(run, meta) 가 run.trueEnding → 귀면 뒤 백리현(enemies.js TRUE_BOSS) → script.js TRUE_BRIDGE/TRUE_ENDING, 기록 clears.trueEnd
- 세력 루트: src/core/routes.js (ROUTES[세력].pools/finalBoss/unlock/passive/deck/basic/ready), 대사 script.js ROUTE_TEXT
- 무공은 세력·계열마다 따로 (공용 0장, cards.js faction·cls + 확장 cards-*.js + 류파 재편 rework-*.js). 기믹: 사파 암기(thrown)·독 터뜨리기(burst)·은자(goldCost/bribe)·함정(trap)·훔치기(steal), 마교 마기(magi/magiSpend, 6마다 초식 +1 최대 +3)·혈투(desperate)·입마(curse → qiDeviation)·혈계(bloodPact)·입마 연료(consumeCurse), 정파 검기(swordQi)·심법 유지(power)
- 보물 효과는 items.js 의 fx (battle.js tfx/applyTreasureFx, run.js 획득·승리·휴식·상점 쪽)
- 전투 연출: src/ui/scene.js (clock·hitstop·punch·finisher, 계열별 attackPose, 연타 attack({hold})/strike/release), main.js playEvents 의 swing/impact
- 소리: src/ui/audio.js (Web Audio 합성, sfx(이름) / playMusic(분위기))

## 작업 규칙
- 각 단계 시작 전 계획을 먼저 보여주고 승인받기
- 한 번에 한 단계씩 진행 (MVP → 핵심 재미 → 화면 흐름 → 꾸미기 → 다듬기)
- 단계가 끝나면: PLAN.md 체크 → PROGRESS.md 기록 → 이 파일의 "현재 상태" 갱신 → 커밋 & 푸시
- QA(/qa)는 단계마다 돌리지 않고, 개발을 끝낸 뒤 한 번에 돌린다 (2026-11-30 사용자 결정). 단계 중에는 npm test·smoke 만
- 중요한 결정은 PROGRESS.md에 이유와 함께 기록
- 기존 게임을 그대로 베끼지 않고 오리지널로 만들기

## 개발 메모
- 실행: `npm start` 후 http://localhost:8000 (빌드 없음, 정적 파일)
- 캐릭터 도감: http://localhost:8000/characters.html (데이터 src/ui/characters.js, 그림 assets/portraits/)
- 그림은 사용자가 이미지 생성 도구로 만들어 제공, 원본은 docs/reference/
- 테스트: `npm test` (src/core 규칙 테스트, Node 기본 테스트 러너)
- 장소: src/core/world.js (길 위 적은 travel.js ERA_FOES 시기별), 막 이름 script.js worldZoneName, 판 저장 localStorage temp-game.run.v1 (안의 v 는 2)
- 대사·단서 정의는 src/story/script.js (이야기 기연은 events.js 의 story/npc, 적 단서는 enemies.js 의 clue), 회귀 기록은 src/core/meta.js (localStorage 키 temp-game.meta.v1)
- 게임 규칙은 src/core 에만 두고 화면 코드(src/ui, src/main.js)와 섞지 않기
- 규칙 파일: battle.js(전투) run.js(한 판) world.js(장소·길) travel.js(하루의 일) gates.js(관문·배우기) stats.js(능력치) events.js(기연) cards.js enemies.js(적·특성 TRAITS) items.js(행낭 물품·보물)
- 용어: 카드 = 무공, 일시적 아이템 = 행낭 물품, 영구 아이템 = 보물(영약·비급·보구)
- 테스트에서 확률을 끄려면 createBattle({ luck: false }), 규칙 확인용 적은 dummy / dummyMulti
- QA: `/qa` (QA Manager) → 에이전트 .claude/agents/qa-*.md → 보고서 docs/qa/reports, 티켓 docs/qa/tickets → `/fix-bugs` 로 수정. 형식은 docs/qa/README.md, 도구 tools/qa/ (npm run qa:smoke / qa:monkey / qa:balance), 원자료 qa-output/(git 제외)
- 스토리: `/story` (Story Director) 점검 · `/story write <요청>` 작성 · `/story fix` 수정 → 에이전트 .claude/agents/story-*.md (lore 설정 감수, reader 대사 감수, writer 작가, editor 보고) → 보고서 docs/story/reports, 티켓 docs/story/tickets/STORY-###, 초안 docs/story/drafts. 형식 docs/story/README.md, 대본 추출·기계 검사 `npm run story:dump -- --run=이름`
- 그림: `/art 프롬프트 <인물>` → 사용자가 Gemini 웹에서 그려 올림 → `/art 넣기 <인물>` (반자동, 기본). API 결제가 있으면 `/art <인물>` 자동 생성(tools/art/gemini.mjs, 키는 환경 네트워크 비밀 generativelanguage.googleapis.com · x-goog-api-key, 무료 요금제는 이미지 한도 0). 에이전트 .claude/agents/art-maker.md → 사용자 승인 → 등록. 그림 규칙 docs/art/STYLE.md, 후보는 qa-output/<run>/art/
- 새 그림 처리: `python3 tools/prepare_sprite.py <원본> <세력-계열 또는 npc-이름> [--despill all]` 후 src/ui/characters.js 의 SPRITES 에 footX 등록
