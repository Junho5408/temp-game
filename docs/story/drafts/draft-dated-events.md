# 초안: 11단계 날짜 사건 8개 (dated events)

## 개요
- **무엇을 쓰나**: 정해진 날짜에, 정해진 구역에 있을 때만 열리는 이야기 기연 8개다. 지도에는 금색 緣 칸으로 뜬다. 목적은 "백 일"이 실제로 흐르는 시간처럼 느껴지게 하는 것이다. 그날 밤을 향해 움직이는 사람들(흰 학, 진소하, 혈영대, 객잔)을 그 날짜에 직접 보게 된다.
- **일정표** (창은 모두 9일: `dated[1] - dated[0] = 8`. 구역 첫 나흘과 마지막 나흘은 피했다. 세력·구역마다 하나씩)

| 날짜 | 세력 · 구역 | id | 제목 | 누구 | 回 열쇠 | 주는 곁 단서 |
|---|---|---|---|---|---|---|
| 12~20 | 정파 1 비무대회 | datedCraneGuest | 귀빈석의 흰 학 | 흰 학의 귀빈 | payer | crane |
| 41~49 | 정파 2 녹림 토벌 | datedSoohaOrder | 밤에 온 전령 | 진소하 | request | tryst |
| 70~78 | 정파 3 관문 | datedScoutMap | 남쪽 산길의 척후 | 혈영대 척후 | drill | — |
| 10~18 | 사파 1 흑도 | datedBokiErrand | 쇠빗장 심부름 | 복이 | note | — |
| 43~51 | 사파 2 녹림 통합 | datedAdvanceCart | 선금 수레 | 전장 수레 | innkeeper | advance |
| 72~80 | 사파 3 지부 습격 | datedCraneLeaves | 먼저 떠나는 가마 | 흰 학의 귀빈 | traitor | craneLeft |
| 42~50 | 마교 2 중원 진출 | datedBloodDrill | 혈영대의 연습판 | 귀면 | sender | drill |
| 72~80 | 마교 3 정마 결전 | datedSoohaFront | 전선을 넘는 흰 옷 | 진소하 | request | tryst |

  - 마교 1구역에는 넣지 않았다. 혈공 장로 기연과 서열전만으로도 꽉 차 있다. 나중에 더 넣을 자리로 남긴다.
  - 같은 구역의 기존 이야기 기연(soohaCamp row2, soohaAmbush row3, junoInn row3, bloodCamp·junoGate row3)과 날짜 사건이 같은 판에 함께 나와도 서로 어긋나지 않게 썼다. 어느 쪽을 먼저 보든 읽힌다.
- **진상의 겹과의 연결**
  - 1~2겹(혈영대·밀사·밀서): 연습판(drill), 척후, 전선에서 진소하를 쫓는 장면. "흰 옷에 검, 얼굴은 볼 것 없다"는 명령이 왜 내가 대신 죽었는지를 직접 보여 준다.
  - 3겹 둘레(배신자): 흰 학의 귀빈, 학 인장이 찍힌 밀명(tryst), 선금 수레(advance), 먼저 떠난 가마(craneLeft). 진상을 알고 다시 보면 수상한 복선들이다. 이름 '백리현'과 직함 '부맹주'는 진엔딩 전 대사 어디에도 나오지 않는다.
  - 새 단서 5개는 모두 **곁 단서**다. TRUE_CLUES(traitor·payer·request)와 진엔딩 조건은 바꾸지 않는다.
- **回 선택지**: 모두 `needClue` 방식이라 지난 생에 알아낸 것이 있어야 보인다. 열쇠 두 개는 다른 날짜 사건에서 얻는 곁 단서다(정파 3 척후 ← 마교 2 연습판의 `drill`). 그래서 11-C의 "지난 생 달력"과 잘 맞물린다.
- **날짜 감각**: 장면 앞 대사에는 창에 맞춘 어림수를 쓴다("여든 날 남짓", "쉰 날 남짓", "한 달이 안 남았다", "스무 날 남짓"). 결과 문장 둘에는 `daysLeft(run)`으로 실제 남은 날을 넣었다("손꼽아 보니 53일 뒤, 그날 밤이다").

## 정본 변경 제안 (docs/STORY.md) — 본문은 이 제안을 따른다
1. **그날 밤은 그믐이다.** 진소하가 그 객잔에 간 까닭은 흰 학 인장이 찍힌 밀명 때문이다. 밀명 내용은 "그믐 밤 청운객잔에서 맹주의 사람에게 맡은 것(밀서)을 넘길 것"이다.
   - 3겹 "배신자가 경로를 흘렸다"에 한 겹을 보탠다. 배신자는 경로를 흘리기만 한 게 아니라 밀사를 그 자리로 불러들였다.
   - "맹주의 사람"은 핑계다. 진엔딩에서 회수한다(아래 선택 사항).
2. **혈영대의 준비**
   - 2구역 무렵, 버려진 역참에 가짜 객잔을 지어 그날 밤을 연습한다.
   - 귀면의 명령은 "흰 옷에 검. 그것만 보고 벤다. 얼굴은 볼 것 없다"이다. 오인이 일어난 까닭을 정본으로 굳힌다.
   - 3구역 무렵, 혈영대는 흰 옷의 밀사를 **베지 말고 쫓으라** 한다. 정해진 밤, 정해진 곳에서 밀서를 회수하려는 것이다.
3. **객잔 주인 매수의 흐름**
   - 석 달 전쯤(10~18일): 주인이 쇠빗장을 새로 산다("큰 손님 받을 날").
   - 쉰 날쯤 전: 전장 수레가 선금을 실어 온다. 나머지는 "문을 잠근 뒤"에 준다. 장부의 은자 오백 냥(`payer`)과 이어진다.
4. **흰 학의 귀빈 = 백리현, 진엔딩 전에는 이름과 직함 없이 나온다.**
   - 정파 1구역에서는 비무대회 상을 내리고, 사파 3구역에서는 습격 중에 지부를 먼저 빠져나가며 우문 장로를 버린다.
   - 흰 학은 "맹의 어른들이 두루 쓰는 문양"이라는 말로 돌린다. 기존 `payer`·soohaAmbush의 "맹 수뇌부의 문양"과 같은 뜻이다.
5. STORY.md에 "날짜 사건 (11단계)" 절을 새로 만들고, 위 일정표를 그대로 옮긴다.

## 새 화자
- `crane` **흰 학의 귀빈**: 흰 학을 수놓은 도포를 입은 맹의 귀빈이다(정체는 백리현, 진엔딩 전까지 비밀).
  - SPEAKERS: `{ name: '흰 학의 귀빈', glyph: '鶴' }`. 그림은 쓰지 않는다. boss-baekri 그림을 쓰면 얼굴로 정체가 드러난다. 글자 鶴은 baekri와 같아서 알고 보면 보이는 복선이 된다.
  - **말투**: 하게체("~하게", "~네", "~지"), 점잖고 느긋하다.
  - 날씨와 비 이야기로 돌려 말하고, "석 달", "스무 날"처럼 날을 센다.
  - 화를 내지 않는다. 목소리가 흐트러지지 않는다.
  - 객잔 주인이 말한 "말씨가 점잖았소", TRUE_BRIDGE의 "수고했네", "재미있는 떠돌이로군"과 같은 결이다.
- 나머지는 기존 화자를 다시 쓴다: 복이 `boki`, 진소하 `sooha`/`soohaNamed`, 귀면 `gwimyeon`, 혈영대원 `assassin`, 흑도 졸개 `gangBro`, 맹 서기 `clerk`.

## 곁 단서 (CLUES 추가)와 얻기 전·후

| id | 얻는 곳 | 얻기 전 | 얻은 뒤 달라지는 대사 |
|---|---|---|---|
| crane | 정파 1 귀빈석 回 (needClue payer) | 귀빈은 "점잖은 말씨인데 옷과 검을 먼저 보는 사내"일 뿐이다 | 사파 3 craneHall: "(이 목소리… 비무대회에서 상을 내리던 흰 학의 귀빈이다.)" / 진엔딩 다리(선택): 흰 학 회수 |
| tryst | 정파 2 전령(귀퉁이 줍기, 또는 回 request), 마교 3 전선 回 (request) | 서찰을 태우는 것만 본다 | 정파 2 soohaOrder: "그믐 밤 접선 명령이다" / 마교 3 soohaFront: "위에서 부른 길을 걷는다" / 사파 3 craneHall: "스무 날 뒤면 그믐… 저자가 그걸 왜 세고 있지?" / 진엔딩 다리(선택) |
| drill | 마교 2 연습판(연습에 끼기, 또는 回 sender) | 허수아비 자리 = "내가 국수 먹던 자리 바로 옆" | 마교 2 다시 볼 때: "또 이 연습판이다" / 정파 3 척후: 回 "혈영대 수신호로 속인다"가 열림 + 생각 한 줄 |
| advance | 사파 2 선금 수레(뒤를 밟기) | 수레에 "무슨 큰돈이 가지?" | 사파 2 다시 볼 때: "이번 생에도 이날, 이 길로" / 사파 1 복이: "서른 날쯤 뒤면 그 수레가 온다" |
| craneLeft | 사파 3 가마 回 (needClue traitor) | 가마 속 목소리만 듣는다 | 정파 1 craneArena: "(이 목소리… 장로를 버리고 먼저 빠져나간 가마 속 목소리다.)" / 진엔딩 다리(선택) |

- 어느 곁 단서도 "배신자 = 백리현"이나 "부맹주"를 말하지 않는다. 모두 모아도 "흰 학을 단 맹의 큰 어른이 그날 밤을 세고 있다"까지다.

## 장면 대본

### 1. 정파 1구역 · 12~20일 · 귀빈석의 흰 학 (datedCraneGuest, 앞 대사 craneArena)
- 지문: 예선 셋째 날. 귀빈석에서 내려온 사내가 승자들의 어깨를 하나하나 두드린다.
- 맹 서기 (처음 만날 때만): (소곤) 맹에서 오신 큰 어른이오. 고개 숙이시오, 무명씨.
- 흰 학의 귀빈: 이름 없는 참가자라… 좋네. 이름은 이기면서 생기는 법이지.
- 나(속): 아는 단서에 따라 한 줄 (먼저 맞는 것)
  - craneLeft: (이 목소리… 사파의 길에서, 장로를 버리고 지부를 먼저 빠져나간 가마 속 목소리다.)
  - payer: (흰 학. 객잔 주인의 장부가 든 전낭에도 이 문양이 있었다.)
  - request: (흰 학. 혈영대를 부른 서찰의 인장도 이 문양이었다.)
  - 두 번째 이상 만남: (이 사내. 어느 생이었더라, 흰 학 소매를 본 적이 있다.)
  - 그 밖: (점잖은 말씨다. 그런데 눈은 내 얼굴보다 옷과 검을 먼저 본다.)
- 나(속): (그날 밤까지 여든 날 남짓. 맹의 큰 어른이 예선까지 챙기는군.)

**기연 창**: 예선을 마친 비무대 아래, 맹에서 온 귀빈이 승자들에게 상을 내린다. / 흰 도포 소매에 학 한 마리가 수놓여 있다.
- **포권하고 상을 받는다** (은자 +35)
  - 귀빈이 은자 주머니를 건넸다. 주머니에도 흰 학이 수놓여 있었다.
  - "석 달이면 사람이 바뀌네. 그때 다시 보세." ← 복선: 석 달 뒤 그 객잔에서 다시 만난다
- **상 대신 한 수 청한다** (체력 -6 · 무작위 1장 연마)
  - 귀빈이 손가락 두 개로 내 검등을 눌렀다. 검이 꼼짝도 하지 않았다.
  - "정면만 보는 검이군. 칼이 늘 앞에서 오는 건 아닐세." ← 복선: 등 뒤의 칼, 안에서 오는 배신
- **回 소매의 흰 학 문양을 묻는다** (needClue payer · 은자 +20 · 연마 1 · 곁 단서 crane)
  - "그 학 문양, 맹에서 흔히 쓰는 것입니까?" 귀빈의 손이 아주 잠깐 멈췄다.
  - "맹의 어른들이 두루 쓰는 문양이지. 눈썰미가 좋군."
  - "비 오는 철엔 몸조심하게. 흰 옷은 눈에 띄니." 그 노인과 같은 말인데, 등이 서늘했다.

### 2. 정파 2구역 · 41~49일 · 밤에 온 전령 (datedSoohaOrder, 앞 대사 soohaOrder)
- 지문: 토벌대가 산채 셋을 치고 쉬는 밤. 젖은 장작 연기 사이로 말발굽 소리가 났다.
- 나(속): (진소하에게 온 전령이다. 그날 밤까지 쉰 날 남짓… 무슨 명일까.)
  - 이름을 모를 때: (그 흰 옷의 사내에게 온 전령이다. …그날 밤까지 쉰 날 남짓.)
- [tryst를 알 때] 나(속): (저 서찰. 그믐 밤 청운객잔의 접선 명령이다. 이번 생에도 이 밤에 왔다.)
- [진소하를 4번 이상 만났을 때] 진소하: …거기 누구요. 아, 당신이었소. 이상하게 놀랍지가 않군.

**기연 창**: 토벌대 야영지에 말 한 필이 들이닥친다. 전령은 봉한 서찰을 흰 옷의 순찰사에게만 건넨다. / 순찰사는 촛불 아래 서찰을 읽고, 그 자리에서 태운다.
- **모른 척 불을 쬔다** (체력 +10): 순찰사는 재를 발로 비벼 끄고 막사로 들어갔다.
- **타다 남은 귀퉁이를 줍는다** (체력 -5 · 곁 단서 tryst)
  - 『…그믐 밤 청운객잔… 맹주의 사람에게 맡은 것을…』 끝에 학 한 마리 인장이 반쯤.
  - (그믐 밤. 손꼽아 보니 N일 뒤, 그날 밤이다. 그는 위에서 불려 가는 거다.)
- **回 태운 서찰의 인장을 짚어 말한다** (needClue request · 은자 +30 · 연마 1 · tryst)
  - "같은 인장이 찍힌 서찰을 혈영대 막사에서 본 적이 있소."
  - 진소하: "…그믐 밤 청운객잔에서, 맹주의 사람에게 맡은 것을 넘기라는 명이오. 수뇌부 몇 분만 아는 길이오."
  - "증좌 없이 명을 어길 순 없소. 다만 그 말은 새겨 두리다."

### 3. 정파 3구역 · 70~78일 · 남쪽 산길의 척후 (datedScoutMap, 앞 대사 scoutMap)
- 지문: 관문의 함성이 멀다. 남쪽 산길로, 전장을 등진 발자국이 이어진다.
- 나(속): (마교 척후가 왜 전장 반대쪽으로…? 이 길 끝엔 그 객잔밖에 없다.)
- 혈영대원: 한 달이 안 남았다. 대주께선 길을 한 치도 틀리지 말라 하셨다.
- [drill을 알 때] 나(속): (마교의 길에서 본 그 연습판. 놈들은 그날 밤의 길까지 미리 걸어 보고 있다.)

**기연 창**: 관문 남쪽 산길, 검은 옷 둘이 바위 뒤에서 지도를 그리고 있다. / 전장과는 반대쪽, 청운객잔으로 가는 길이다.
- **덮쳐서 지도를 빼앗는다** (체력 -8 · 은자 +20 · 물품 1): 지도엔 객잔 자리에 붉은 동그라미, 옆에 『해시』. (payer 장부의 "해시"와 맞춘 것)
- **숨어서 길만 외워 둔다** (체력 +12): (남쪽 고개, 개울, 대숲. 그리고 그 객잔.)
- **回 혈영대 수신호로 척후를 속인다** (needClue drill · 은자 +30 · 벽력탄)
  - 손가락 셋을 접어 보였다. 지난 생, 연습판에서 본 "대주의 명"이다.
  - 척후들이 즉시 무릎을 꿇었다. "명을 받듭니다!" …엉터리 명인데.

### 4. 사파 1구역 · 10~18일 · 쇠빗장 심부름 (datedBokiErrand, 앞 대사 bokiErrand)
- 지문: 흑도 골목 끝 대장간. 망치 소리 사이로 귀에 익은 수다가 들린다.
- 복이: 아저씨, 좀 깎아 주세요! 저 청운객잔 점소이예요. 산길 끝 그 객잔요! 국수 맛있는 데!
- 나(속): (복이다. 그날 밤 내게 국수를 권하던. …지금은 나를 모른다.)
  - 두 번째 이상: (복이. 이번 생에도 이맘때 빗장을 사러 왔군.)
- 복이: 어, 손님도 흰 옷이네요? 흑도 골목에서 흰 옷은 엄청 눈에 띄어요. 아, 칭찬이에요!
- [innkeeper] 나(속): (쇠빗장. 그날 밤 객잔 문은 이걸로 잠긴다.)
- [advance] 나(속): (주인은 벌써 선금을 기다리고 있겠지. 서른 날쯤 뒤면 그 수레가 온다.)

**기연 창**: 대장간 앞에서 낯익은 점소이가 쇠빗장을 끌어안고 쩔쩔맨다. / "이, 이게 왜 이렇게 비싸요? 주인 어른이 꼭 쇠로 된 걸 사 오랬는데…"
- **빗장 값을 보태 준다** (은자 -15 · 체력 +12)
  - 복이가 식은 주먹밥을 준다. 국수 육수로 지은 밥이란다.
  - (…그날 밤 저 빗장이 잠긴다. 내 돈으로.)
- **대장장이를 노려봐 값을 깎아 준다** (사파식 · 비도)
  - 복이: "주인 어른이 요즘 이상해요. 큰 손님 받을 날이 있다고 빗장부터 바꾸래요."
  - (큰 손님. …그날 밤 객잔에 온 손님은 귀면 가면뿐이었다.)
- **回 "석 달 뒤, 비가 사흘째 오는 밤"을 조심하라 이른다** (needClue note · 체력 +10 · 금창약)
  - 복이: "에이, 그런 날 쉬면 국수는 누가 말아요." → "…손님, 그런 무서운 얼굴 하지 마세요. 그날은 부엌에만 꼭 붙어 있을게요."
  - "이건 비밀이에요!" (주인 몰래 챙긴 금창약)

### 5. 사파 2구역 · 43~51일 · 선금 수레 (datedAdvanceCart, 앞 대사 advanceCart)
- 지문: 녹림 깃발을 꽂은 산채 망루. 졸개가 침을 뱉으며 아래 길을 가리켰다.
- 흑도 졸개: 저 수레 말입죠. 전장 거라 손대면 뒤탈 난다고, 산채마다 그냥 보낸답니다.
- 나(속): advance를 알 때 (그 선금 수레다. 이번 생에도 이날, 이 길로 지난다.)
  - innkeeper만 알 때: (청운객잔 주인 앞… 그날 밤까지 쉰 날 남짓. 문 잠그는 값이 벌써 길 위에 있다.)
  - 그 밖: (청운객잔 주인 앞이라. 산길 끝 작은 객잔에 무슨 큰돈이 가지?)

**기연 창**: 녹림 산길로 전장(錢莊)의 수레가 지난다. 호위는 넷, 짐은 작은 궤짝 하나. / 궤짝에 붙은 꼬리표: 『청운객잔 주인 앞. 선금.』
- **수레를 턴다** (사파식 · 은자 +50 · 체력 -10): (…이걸 턴다고 그 문이 안 잠길까. 돈은 또 올 것이다.)
- **뒤를 밟아 어디로 가는지 본다** (체력 -4 · 곁 단서 advance)
  - 이틀을 밟았다. 수레는 청운객잔 뒷문 앞에 섰다.
  - 주인: "나머지는 그날 밤 문을 잠근 뒤에, 맞지요?"
  - 전표엔 보낸 이 이름이 먹으로 지워져 있었다. (그날 밤까지 N일.)
- **回 호위에게 "문 잠그는 값"이냐고 떠본다** (needClue innkeeper · 은자 +35 · 물품 1)
  - 호위: "…산적 놈이 그걸 어찌 아나." 입막음 값을 던지고 간다.
  - (입을 돈으로 막는 자들이다. 이 돈줄 끝에 그날 밤이 있다.)

### 6. 사파 3구역 · 72~80일 · 먼저 떠나는 가마 (datedCraneLeaves, 앞 대사 craneHall)
- 지문: 지부 외곽에 불길이 오른다. 연합 졸개들이 앞문에 몰린 사이, 뒷길은 이상할 만큼 조용하다.
- 지문: 흰 가마 한 채가 숲길로 접어든다. 휘장 너머에서 점잖은 목소리가 흘러나왔다.
- 흰 학의 귀빈: 비가 오려나. …아니, 아직이지. 스무 날은 더 남았어.
- 나(속): crane을 알 때 (이 목소리… 비무대회에서 상을 내리던 흰 학의 귀빈이다.)
  - tryst를 알 때: (스무 날 뒤면 그믐. 그날 밤이다. …저자가 그걸 왜 세고 있지?)
  - 그 밖: (…무엇이 스무 날 남았다는 거지. 그날 밤까지가 꼭 그만큼인데.)

**기연 창**: 연합이 지부 외곽을 치는 사이, 뒷문으로 흰 가마 한 채가 조용히 빠져나간다. / 휘장에 흰 학 한 마리가 수놓여 있다.
- **가마를 막아선다** (체력 -10 · 은자 +40): 가마꾼이 아니라 고수들이었다. 휘장 너머 목소리는 끝내 한 번도 흐트러지지 않았다.
- **보내 주고 지부로 향한다** (체력 +12): 그가 빠져나간 뒷문은 활짝 열려 있었다.
- **回 장로만 두고 먼저 가는 까닭을 묻는다** (needClue traitor · 은자 +30 · 연마 1 · 곁 단서 craneLeft)
  - 귀빈: "큰비가 오기 전엔 몸을 사리는 법이네. 뒷일은 우문 장로가 잘 치를 걸세."
  - (…버린다는 말을 저리 점잖게.) "입 다물라는 분부요."
  - 우문혁이 흰 학 전낭을 지닌 버려진 패였다는 복선이다. `payer`의 흐름은 그대로 둔다.

### 7. 마교 2구역 · 42~50일 · 혈영대의 연습판 (datedBloodDrill, 앞 대사 bloodDrill)
- 지문: 중원 길목의 폐역참. 밤마다 판자 부수는 소리가 난다는 소문을 따라왔다.
- 지문: 가짜 객잔 구석 탁자에, 흰 옷을 입히고 목검을 채운 허수아비가 앉아 있다.
- 나(속): (…저 자리. 그날 밤 내가 국수를 먹던 자리 바로 옆이다.)
  - drill을 알 때: (또 이 연습판이다. 허수아비는 이번에도 흰 옷이군.)
- 귀면: 흰 옷에 검. 그것만 보고 벤다. 얼굴은 볼 것 없다.
- 나(속): (…그래서 나였군. 그날 밤까지 쉰 날 남짓. 놈들은 벌써 나를 몇 번이나 베고 있다.)

**기연 창**: 버려진 역참 마당에 판자로 지은 가짜 객잔이 서 있다. / 귀면 가면들이 문을 부수고 들어가기를 몇 번이고 되풀이한다.
- **가면을 빌려 쓰고 연습에 낀다** (체력 -8 · 고급 무공 1장(세력·계열 풀) · drill)
  - 문을 부수고, 구석으로 달리고, 흰 옷을 벤다.
  - 손가락 셋을 접으면 "대주의 명".
- **허수아비에 먹물을 끼얹고 빠진다** (체력 +8): "누가 표적을 검게 칠했어!" (…쓸데없는 짓이다. 그래도 속은 좀 풀렸다.)
- **回 "누가 당신들을 보내는지 아느냐"고 되묻는다** (needClue sender · 최대 체력 +4 · 은자 +25 · drill)
  - 귀면: "…아는 것과 입에 올리는 것은 다르다. 대주한테 그걸 묻는 놈은 처음이군."
  - 귀면: "다음엔 흰 옷 벗고 와라. 헷갈리니까."
  - 일반 엔딩에서 귀면이 남기는 "누가 우리를 보냈는지 아느냐"를 거꾸로 돌려준 대사다.

### 8. 마교 3구역 · 72~80일 · 전선을 넘는 흰 옷 (datedSoohaFront, 앞 대사 soohaFront)
- 지문: 결전 사흘째. 혈영대 전령이 진영마다 같은 말을 외치고 다닌다.
- 혈영대원: 흰 옷에 검을 찬 자를 보면 알려라! 베지는 말고, 어디로 가는지만!
- 혈영대원: …너도 흰 옷이군. 어디 소속이냐.
- 나: …서열전 출신이다.
- 나(속): (베지 말라고? …저 흰 옷은 진소하다. 놈들은 그를 그날 밤 객잔까지 몰고 갈 셈이다.)
  - 이름을 모를 때: "저 흰 옷을"
- 나(속): (그날 밤까지 스무 날 남짓.)
- [tryst] 나(속): (그믐 밤의 접선. 저 사내는 위에서 부른 길을 그대로 걷고 있다.)
- [진소하 4번 이상] 지문: 전선 너머, 흰 옷의 사내가 걸음을 멈추고 이쪽을 오래 바라본다.

**기연 창**: 정마 결전의 전선 틈으로, 흰 옷에 검을 찬 사내가 남쪽으로 빠져나간다. / 혈영대 전령이 그 뒤를 밟으라 외친다.
- **혈영대보다 먼저 가서 길을 일러 준다** (체력 +6 · 연막탄): "…마교가 나를 왜 돕소?"
- **전령에게 엉뚱한 방향을 알린다** (은자 +35): (어차피 저 사내는 그날 밤 객잔에 닿는다. 놈들도 그걸 안다. …그럼 이 돈은 공짜다.)
- **回 "청운객잔에서 기다리는 건 혈영대"라고 귀띔한다** (needClue request · 체력 +12 · 은자 +20 · 금창약 · tryst)
  - 진소하: "…그 접선을 어찌 아시오." "그믐 밤 맡은 것을 넘기는 일은 수뇌부 몇 분만 아오."
  - 나: "그들을 부른 서찰엔 흰 학 인장이 있었소."
  - 진소하: "흰 학은 맹 어른들의 문양이오. …증좌 없이 명은 못 어기오. 다만 그 밤엔 뒷문 가까이 앉으리다." ← 프롤로그에서 그가 뒷문으로 빠져나간 것과 이어진다

## 데이터 초안

### A. src/core/events.js
맨 위 import에 추가한다.
```js
import { daysLeft } from './calendar.js';
```
`damage()` 아래에 도우미 둘을 추가한다.
```js
// 날짜 사건에서 주는 무공: 반드시 이번 판의 세력·계열 풀에서 (없으면 그 풀의 일반)
function classCard(run, rng, rarity = 'uncommon') {
  const mine = (x) => CARDS[x].faction === run.faction && CARDS[x].cls === (run.cls ?? 'sword');
  const pool = cardsByRarity(rarity).filter(mine);
  const list = pool.length ? pool : cardsByRarity('common').filter(mine);
  return list.length ? list[Math.floor(rng() * list.length)] : null;
}
// 행낭이 가득 찼을 때 꼬리말
function bagFull(kept, name) {
  return kept ? '' : ` (행낭이 가득 차 ${josa(name, '은/는')} 두고 왔다.)`;
}
```
EVENTS 안에 넣는다(bloodCamp 뒤, herbSeller 앞).
```js
  // ══ 11단계 날짜 사건: dated 창에 그 구역에 있을 때만 금색 緣 칸 (run.js datedEventsOpen) ══
  // ── 정파 1구역 · 12~20일: 비무대회 귀빈석의 흰 학 (정체는 진엔딩 전까지 비밀) ──
  datedCraneGuest: {
    story: true,
    npc: 'crane',
    intro: 'craneArena',
    route: 'orthodox',
    zone: 0,
    dated: [12, 20],
    title: '귀빈석의 흰 학',
    text: '예선을 마친 비무대 아래, 맹에서 온 귀빈이 승자들에게 상을 내린다.\n흰 도포 소매에 학 한 마리가 수놓여 있다.',
    options: [
      {
        label: '포권하고 상을 받는다',
        hint: '은자 +35',
        effect(run) {
          run.gold += 35;
          return '귀빈이 은자 주머니를 건넸다. 주머니에도 흰 학이 수놓여 있었다.\n'
            + '"석 달이면 사람이 바뀌네. 그때 다시 보세." 은자 35냥을 얻었다.';
        },
      },
      {
        label: '상 대신 한 수 청한다',
        hint: '체력 -6 · 무작위 카드 1장 연마',
        effect(run, rng) {
          damage(run, 6);
          const name = upgradeOne(run, rng);
          return '귀빈이 손가락 두 개로 내 검등을 눌렀다. 검이 꼼짝도 하지 않았다. 손목이 저릿했다.\n'
            + `"정면만 보는 검이군. 칼이 늘 앞에서 오는 건 아닐세."${name ? ` 『${name}』 연마.` : ''}`;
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
            + '"비 오는 철엔 몸조심하게. 흰 옷은 눈에 띄니." 그 노인과 같은 말인데, 등이 서늘했다.\n'
            + `은자 20냥을 얻었다.${name ? ` 『${name}』 연마.` : ''}`;
        },
      },
    ],
  },
  // ── 정파 2구역 · 41~49일: 진소하에게 온 밀명 (그믐 밤 청운객잔 접선) ──
  datedSoohaOrder: {
    story: true,
    npc: 'sooha',
    intro: 'soohaOrder',
    route: 'orthodox',
    zone: 1,
    dated: [41, 49],
    title: '밤에 온 전령',
    text: '토벌대 야영지에 말 한 필이 들이닥친다. 전령은 봉한 서찰을 흰 옷의 순찰사에게만 건넨다.\n순찰사는 촛불 아래 서찰을 읽고, 그 자리에서 태운다.',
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
            + '『…그믐 밤 청운객잔… 맹주의 사람에게 맡은 것을…』 끝에 학 한 마리 인장이 반쯤.\n'
            + `(그믐 밤. 손꼽아 보니 ${daysLeft(run)}일 뒤, 그날 밤이다. 그는 위에서 불려 가는 거다.)`;
        },
      },
      {
        label: '태운 서찰의 인장을 짚어 말한다',
        hint: '은자 +30 · 무작위 카드 1장 연마 · 곁 단서',
        needClue: 'request',
        effect(run, rng, api) {
          api.addClue('tryst');
          run.gold += 30;
          const name = upgradeOne(run, rng);
          return '"방금 태운 서찰, 학 한 마리 인장이었소?" 순찰사가 칼자루에 손을 얹었다. "…어찌 아시오."\n'
            + '"같은 인장이 찍힌 서찰을 혈영대 막사에서 본 적이 있소." 긴 침묵 끝에 그가 손을 내렸다.\n'
            + '"…그믐 밤 청운객잔에서, 맹주의 사람에게 맡은 것을 넘기라는 명이오. 수뇌부 몇 분만 아는 길이오."\n'
            + '"증좌 없이 명을 어길 순 없소. 다만 그 말은 새겨 두리다." 정찰 몫으로 은자 30냥을 내밀었다.'
            + `${name ? `\n『${name}』 연마.` : ''}`;
        },
      },
    ],
  },
  // ── 정파 3구역 · 70~78일: 전장 반대쪽, 객잔 길을 그리는 혈영대 척후 ──
  datedScoutMap: {
    story: true,
    npc: 'scout',
    intro: 'scoutMap',
    route: 'orthodox',
    zone: 2,
    dated: [70, 78],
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
            + '척후들이 즉시 무릎을 꿇었다. "명을 받듭니다!" …엉터리 명인데.\n'
            + '"길이 바뀌었다. 짐은 두고 북쪽으로." 그들은 지도와 짐을 두고 사라졌다.\n'
            + `은자 30냥과 벽력탄을 챙겼다.${bagFull(kept, '벽력탄')}`;
        },
      },
    ],
  },
  // ── 사파 1구역 · 10~18일: 쇠빗장을 사러 온 복이 ──
  datedBokiErrand: {
    story: true,
    npc: 'boki',
    intro: 'bokiErrand',
    route: 'unorthodox',
    zone: 0,
    dated: [10, 18],
    title: '쇠빗장 심부름',
    text: '대장간 앞에서 낯익은 점소이가 쇠빗장을 끌어안고 쩔쩔맨다.\n"이, 이게 왜 이렇게 비싸요? 주인 어른이 꼭 쇠로 된 걸 사 오랬는데…"',
    options: [
      {
        label: '빗장 값을 보태 준다',
        hint: '은자 -15 · 체력 +12',
        disabled: (run) => run.gold < 15,
        effect(run) {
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
          return '흑도 칼잡이의 눈빛에 대장장이가 값을 절반으로 내렸다. 덤으로 비도 한 자루까지 쥐여 줬다.\n'
            + '복이가 신이 나서 떠들었다. "주인 어른이 요즘 이상해요. 큰 손님 받을 날이 있다고 빗장부터 바꾸래요."\n'
            + `(큰 손님. …그날 밤 객잔에 온 손님은 귀면 가면뿐이었다.)${bagFull(kept, '비도')}`;
        },
      },
      {
        label: '"석 달 뒤, 비가 사흘째 오는 밤"을 조심하라 이른다',
        hint: '체력 +10 · 행낭에 금창약',
        needClue: 'note',
        effect(run, rng, api) {
          const healed = heal(run, 10);
          const kept = api.addItem('geumchang');
          return '"네? 비 오는 밤요? 에이, 그런 날 쉬면 국수는 누가 말아요." 복이가 웃다가 내 얼굴을 보고 멈췄다.\n'
            + '"…손님, 그런 무서운 얼굴 하지 마세요. 알았어요. 그날은 부엌에만 꼭 붙어 있을게요."\n'
            + '복이가 주인 몰래 챙겨 온 금창약을 내 손에 쥐여 주었다. "이건 비밀이에요!"\n'
            + `체력을 ${healed} 회복했다.${bagFull(kept, '금창약')}`;
        },
      },
    ],
  },
  // ── 사파 2구역 · 43~51일: 객잔 주인에게 가는 선금 수레 ──
  datedAdvanceCart: {
    story: true,
    npc: 'advanceCart',
    intro: 'advanceCart',
    route: 'unorthodox',
    zone: 1,
    dated: [43, 51],
    title: '선금 수레',
    text: '녹림 산길로 전장(錢莊)의 수레가 지난다. 호위는 넷, 짐은 작은 궤짝 하나.\n궤짝에 붙은 꼬리표: 『청운객잔 주인 앞. 선금.』',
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
            + `호위가 내민 전표엔 보낸 이 이름이 먹으로 지워져 있었다. (그날 밤까지 ${daysLeft(run)}일.)`;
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
          return '"문 잠그는 값 치고는 궤짝이 작군." 호위의 얼굴이 굳었다. "…산적 놈이 그걸 어찌 아나."\n'
            + '"입막음 값은 따로 받아야겠다." 호위가 이를 갈며 은자 35냥과 짐 하나를 던지고 수레를 몰았다.\n'
            + `(입을 돈으로 막는 자들이다. 이 돈줄 끝에 그날 밤이 있다.) ${josa(CONSUMABLES[id].name, '을/를')} 얻었다.`
            + bagFull(kept, CONSUMABLES[id].name);
        },
      },
    ],
  },
  // ── 사파 3구역 · 72~80일: 습격 중 지부를 먼저 빠져나가는 흰 학 가마 ──
  datedCraneLeaves: {
    story: true,
    npc: 'crane',
    intro: 'craneHall',
    route: 'unorthodox',
    zone: 2,
    dated: [72, 80],
    title: '먼저 떠나는 가마',
    text: '연합이 지부 외곽을 치는 사이, 뒷문으로 흰 가마 한 채가 조용히 빠져나간다.\n휘장에 흰 학 한 마리가 수놓여 있다.',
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
          return '"싸움터에 장로 하나만 두고 먼저 가십니까." 가마가 멈췄다. 휘장 너머에서 낮은 웃음이 났다.\n'
            + '"큰비가 오기 전엔 몸을 사리는 법이네. 뒷일은 우문 장로가 잘 치를 걸세."\n'
            + '(…버린다는 말을 저리 점잖게.) 가마꾼 하나가 발치에 은자 주머니를 던졌다. "입 다물라는 분부요."\n'
            + `은자 30냥을 얻었다.${name ? ` 『${name}』 연마.` : ''}`;
        },
      },
    ],
  },
  // ── 마교 2구역 · 42~50일: 폐역참의 가짜 객잔, 혈영대가 그날 밤을 연습한다 ──
  datedBloodDrill: {
    story: true,
    npc: 'bloodDrill',
    intro: 'bloodDrill',
    route: 'demonic',
    zone: 1,
    dated: [42, 50],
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
        label: '"누가 당신들을 보내는지 아느냐"고 되묻는다',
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
            + '"다음엔 흰 옷 벗고 와라. 헷갈리니까." 귀면이 연습판 상금 주머니를 던지고 돌아섰다.\n'
            + '최대 체력 +4, 은자 25냥을 얻었다.';
        },
      },
    ],
  },
  // ── 마교 3구역 · 72~80일: 혈영대가 베지 말고 쫓으라는 흰 옷 — 진소하 ──
  datedSoohaFront: {
    story: true,
    npc: 'sooha',
    intro: 'soohaFront',
    route: 'demonic',
    zone: 2,
    dated: [72, 80],
    title: '전선을 넘는 흰 옷',
    text: '정마 결전의 전선 틈으로, 흰 옷에 검을 찬 사내가 남쪽으로 빠져나간다.\n혈영대 전령이 그 뒤를 밟으라 외친다.',
    options: [
      {
        label: '혈영대보다 먼저 가서 길을 일러 준다',
        hint: '체력 +6 · 행낭에 연막탄',
        effect(run, rng, api) {
          const healed = heal(run, 6);
          const kept = api.addItem('smoke');
          return '사내 앞을 가로막았다. 그가 검을 반쯤 뽑다 멈췄다. "…마교가 나를 왜 돕소?"\n'
            + '"남쪽 고개는 혈영대가 본다. 동쪽 물길로 가시오." 그가 연막탄 하나를 던져 주고 사라졌다.\n'
            + `체력을 ${healed} 회복했다.${bagFull(kept, '연막탄')}`;
        },
      },
      {
        label: '전령에게 엉뚱한 방향을 알린다',
        hint: '은자 +35',
        effect(run) {
          run.gold += 35;
          return '"북쪽 계곡으로 갔소." 전령이 공을 치하하며 은자 35냥을 내밀었다.\n'
            + '(어차피 저 사내는 그날 밤 객잔에 닿는다. 놈들도 그걸 안다. …그럼 이 돈은 공짜다.)';
        },
      },
      {
        label: '"청운객잔에서 기다리는 건 혈영대"라고 귀띔한다',
        hint: '체력 +12 · 은자 +20 · 행낭에 금창약 · 곁 단서',
        needClue: 'request',
        effect(run, rng, api) {
          api.addClue('tryst');
          const healed = heal(run, 12);
          run.gold += 20;
          const kept = api.addItem('geumchang');
          return '"청운객잔에서 당신을 기다리는 건 혈영대요." 사내가 우뚝 섰다. "…그 접선을 어찌 아시오."\n'
            + '"그믐 밤 맡은 것을 넘기는 일은 수뇌부 몇 분만 아오." "그들을 부른 서찰엔 흰 학 인장이 있었소."\n'
            + '사내의 얼굴이 굳었다. "흰 학은 맹 어른들의 문양이오. …증좌 없이 명은 못 어기오."\n'
            + '"다만 그 밤엔 뒷문 가까이 앉으리다." 그가 금창약과 은자 20냥을 두고 사라졌다.\n'
            + `체력을 ${healed} 회복했다.${bagFull(kept, '금창약')}`;
        },
      },
    ],
  },
```

### B. src/story/script.js
SPEAKERS에 추가한다.
```js
  crane: { glyph: '鶴', name: '흰 학의 귀빈' }, // 11단계 날짜 사건. 정체(백리현)는 진엔딩 전까지 숨김 — 그림 없음
```
CLUES에 추가한다(곁 단서, TRUE_CLUES 밖).
```js
  // ── 곁 단서 (11단계 날짜 사건): 진엔딩 조건에 들지 않음 ──
  crane: { title: '흰 학의 귀빈', text: '비무대회 귀빈은 흰 학을 수놓은 도포를 입었다. 학 문양을 묻자 손이 잠깐 멈췄다. "맹의 어른들이 두루 쓰는 문양"이라 했다.' },
  tryst: { title: '그믐 밤의 접선', text: '흰 옷의 밀사는 밀명을 받았다. "그믐 밤 청운객잔에서 맹주의 사람에게 맡은 것을 넘길 것." 학 인장이 찍혀 있었다. 그날 밤 그는 위에서 부른 길을 갔다.' },
  drill: { title: '흰 옷만 보고 벤다', text: '혈영대는 버려진 역참에 가짜 객잔을 짓고 그날 밤을 연습했다. 귀면의 명은 하나, "흰 옷에 검. 얼굴은 볼 것 없다." 손가락 셋을 접으면 대주의 명이다.' },
  advance: { title: '문 잠그는 값의 선금', text: '그날 밤 쉰 날쯤 전, 전장 수레가 청운객잔 주인에게 선금을 실어 왔다. 나머지는 "문을 잠근 뒤". 전표의 보낸 이 이름은 먹으로 지워져 있었다.' },
  craneLeft: { title: '먼저 떠난 흰 학', text: '사파 연합이 무림맹 지부를 치던 날, 흰 학 휘장의 가마가 뒷문으로 먼저 빠져나갔다. 가마 속 목소리는 "뒷일은 우문 장로가 치를 것"이라 했다.' },
```
npcIntro 바로 위에 넣고, npcIntro 첫 줄에 `if (DATED_INTRO[npc]) return DATED_INTRO[npc](n, meta);`를 추가한다.
```js
// ── 날짜 사건 앞 대사 (11단계). n = 이번 포함 그 npc 를 만난 횟수, meta.clues 로 갈림 ──
const knows = (meta, id) => (meta.clues ?? []).includes(id);
const soohaWho = (meta) => ((meta.met?.soohaNamed ?? 0) > 0 ? 'soohaNamed' : 'sooha');
const think = (text) => ({ who: 'me', text, thought: true });

const DATED_INTRO = {
  // 정파 1구역 · 귀빈석의 흰 학
  craneArena: (n, meta) => [
    { who: 'narr', text: '예선 셋째 날. 귀빈석에서 내려온 사내가 승자들의 어깨를 하나하나 두드린다.' },
    ...(n <= 1 ? [{ who: 'clerk', text: '(소곤) 맹에서 오신 큰 어른이오. 고개 숙이시오, 무명씨.' }] : []),
    { who: 'crane', text: '이름 없는 참가자라… 좋네. 이름은 이기면서 생기는 법이지.' },
    knows(meta, 'craneLeft') ? think('(이 목소리… 사파의 길에서, 장로를 버리고 지부를 먼저 빠져나간 가마 속 목소리다.)')
      : knows(meta, 'payer') ? think('(흰 학. 객잔 주인의 장부가 든 전낭에도 이 문양이 있었다.)')
        : knows(meta, 'request') ? think('(흰 학. 혈영대를 부른 서찰의 인장도 이 문양이었다.)')
          : n >= 2 ? think('(이 사내. 어느 생이었더라, 흰 학 소매를 본 적이 있다.)')
            : think('(점잖은 말씨다. 그런데 눈은 내 얼굴보다 옷과 검을 먼저 본다.)'),
    think('(그날 밤까지 여든 날 남짓. 맹의 큰 어른이 예선까지 챙기는군.)'),
  ],
  // 정파 2구역 · 밤에 온 전령
  soohaOrder: (n, meta) => {
    const who = soohaWho(meta);
    return [
      { who: 'narr', text: '토벌대가 산채 셋을 치고 쉬는 밤. 젖은 장작 연기 사이로 말발굽 소리가 났다.' },
      who === 'soohaNamed'
        ? think('(진소하에게 온 전령이다. 그날 밤까지 쉰 날 남짓… 무슨 명일까.)')
        : think('(그 흰 옷의 사내에게 온 전령이다. …그날 밤까지 쉰 날 남짓.)'),
      ...(knows(meta, 'tryst') ? [think('(저 서찰. 그믐 밤 청운객잔의 접선 명령이다. 이번 생에도 이 밤에 왔다.)')] : []),
      ...(n >= 4 ? [{ who, text: '…거기 누구요. 아, 당신이었소. 이상하게 놀랍지가 않군.' }] : []),
    ];
  },
  // 정파 3구역 · 남쪽 산길의 척후
  scoutMap: (n, meta) => [
    { who: 'narr', text: '관문의 함성이 멀다. 남쪽 산길로, 전장을 등진 발자국이 이어진다.' },
    think('(마교 척후가 왜 전장 반대쪽으로…? 이 길 끝엔 그 객잔밖에 없다.)'),
    { who: 'assassin', text: '한 달이 안 남았다. 대주께선 길을 한 치도 틀리지 말라 하셨다.' },
    ...(knows(meta, 'drill') ? [think('(마교의 길에서 본 그 연습판. 놈들은 그날 밤의 길까지 미리 걸어 보고 있다.)')] : []),
  ],
  // 사파 1구역 · 쇠빗장 심부름
  bokiErrand: (n, meta) => [
    { who: 'narr', text: '흑도 골목 끝 대장간. 망치 소리 사이로 귀에 익은 수다가 들린다.' },
    { who: 'boki', text: '아저씨, 좀 깎아 주세요! 저 청운객잔 점소이예요. 산길 끝 그 객잔요! 국수 맛있는 데!' },
    n <= 1
      ? think('(복이다. 그날 밤 내게 국수를 권하던. …지금은 나를 모른다.)')
      : think('(복이. 이번 생에도 이맘때 빗장을 사러 왔군.)'),
    { who: 'boki', text: '어, 손님도 흰 옷이네요? 흑도 골목에서 흰 옷은 엄청 눈에 띄어요. 아, 칭찬이에요!' },
    ...(knows(meta, 'innkeeper') ? [think('(쇠빗장. 그날 밤 객잔 문은 이걸로 잠긴다.)')] : []),
    ...(knows(meta, 'advance') ? [think('(주인은 벌써 선금을 기다리고 있겠지. 서른 날쯤 뒤면 그 수레가 온다.)')] : []),
  ],
  // 사파 2구역 · 선금 수레
  advanceCart: (n, meta) => [
    { who: 'narr', text: '녹림 깃발을 꽂은 산채 망루. 졸개가 침을 뱉으며 아래 길을 가리켰다.' },
    { who: 'gangBro', text: '저 수레 말입죠. 전장 거라 손대면 뒤탈 난다고, 산채마다 그냥 보낸답니다.' },
    knows(meta, 'advance') ? think('(그 선금 수레다. 이번 생에도 이날, 이 길로 지난다.)')
      : knows(meta, 'innkeeper') ? think('(청운객잔 주인 앞… 그날 밤까지 쉰 날 남짓. 문 잠그는 값이 벌써 길 위에 있다.)')
        : think('(청운객잔 주인 앞이라. 산길 끝 작은 객잔에 무슨 큰돈이 가지?)'),
  ],
  // 사파 3구역 · 먼저 떠나는 가마
  craneHall: (n, meta) => [
    { who: 'narr', text: '지부 외곽에 불길이 오른다. 연합 졸개들이 앞문에 몰린 사이, 뒷길은 이상할 만큼 조용하다.' },
    { who: 'narr', text: '흰 가마 한 채가 숲길로 접어든다. 휘장 너머에서 점잖은 목소리가 흘러나왔다.' },
    { who: 'crane', text: '비가 오려나. …아니, 아직이지. 스무 날은 더 남았어.' },
    knows(meta, 'crane') ? think('(이 목소리… 비무대회에서 상을 내리던 흰 학의 귀빈이다.)')
      : knows(meta, 'tryst') ? think('(스무 날 뒤면 그믐. 그날 밤이다. …저자가 그걸 왜 세고 있지?)')
        : think('(…무엇이 스무 날 남았다는 거지. 그날 밤까지가 꼭 그만큼인데.)'),
  ],
  // 마교 2구역 · 혈영대의 연습판
  bloodDrill: (n, meta) => [
    { who: 'narr', text: '중원 길목의 폐역참. 밤마다 판자 부수는 소리가 난다는 소문을 따라왔다.' },
    { who: 'narr', text: '가짜 객잔 구석 탁자에, 흰 옷을 입히고 목검을 채운 허수아비가 앉아 있다.' },
    knows(meta, 'drill')
      ? think('(또 이 연습판이다. 허수아비는 이번에도 흰 옷이군.)')
      : think('(…저 자리. 그날 밤 내가 국수를 먹던 자리 바로 옆이다.)'),
    { who: 'gwimyeon', text: '흰 옷에 검. 그것만 보고 벤다. 얼굴은 볼 것 없다.' },
    think('(…그래서 나였군. 그날 밤까지 쉰 날 남짓. 놈들은 벌써 나를 몇 번이나 베고 있다.)'),
  ],
  // 마교 3구역 · 전선을 넘는 흰 옷
  soohaFront: (n, meta) => {
    const who = soohaWho(meta);
    return [
      { who: 'narr', text: '결전 사흘째. 혈영대 전령이 진영마다 같은 말을 외치고 다닌다.' },
      { who: 'assassin', text: '흰 옷에 검을 찬 자를 보면 알려라! 베지는 말고, 어디로 가는지만!' },
      { who: 'assassin', text: '…너도 흰 옷이군. 어디 소속이냐.' },
      { who: 'me', text: '…서열전 출신이다.' },
      who === 'soohaNamed'
        ? think('(베지 말라고? …저 흰 옷은 진소하다. 놈들은 그를 그날 밤 객잔까지 몰고 갈 셈이다.)')
        : think('(베지 말라고? 놈들은 저 흰 옷을 그날 밤 객잔까지 몰고 갈 셈이다.)'),
      think('(그날 밤까지 스무 날 남짓.)'),
      ...(knows(meta, 'tryst') ? [think('(그믐 밤의 접선. 저 사내는 위에서 부른 길을 그대로 걷고 있다.)')] : []),
      ...(n >= 4 ? [{ who: 'narr', text: '전선 너머, 흰 옷의 사내가 걸음을 멈추고 이쪽을 오래 바라본다.' }] : []),
    ];
  },
};
```

**선택 1. 진엔딩 다리에서 흰 학 회수.** 날짜 사건에서 본 것이 있을 때만 몇 줄이 붙는다. TRUE_BRIDGE 자체는 그대로 둔다.
```js
// 진엔딩 다리: 날짜 사건에서 흰 학·밀명을 봤으면 몇 줄 더 (진소하 "부맹주님…?" 다음)
export function trueBridgeLines(clues = []) {
  const lines = [...TRUE_BRIDGE];
  const at = lines.findIndex((l) => l.who === 'soohaNamed') + 1;
  const extra = [];
  if (clues.includes('crane') && clues.includes('craneLeft')) {
    extra.push(think('(비무대회 귀빈석의 흰 학, 지부를 먼저 빠져나간 가마 속 목소리. …백 일 내내 거기 있었다.)'));
  } else if (clues.includes('crane')) {
    extra.push(think('(흰 학의 귀빈. 비무대회에서 상을 내리던 그 손이다.)'));
  } else if (clues.includes('craneLeft')) {
    extra.push(think('(이 목소리. 장로를 버리고 먼저 떠난 가마 속 그 목소리다.)'));
  }
  if (clues.includes('tryst')) {
    extra.push({ who: 'soohaNamed', text: '…그믐 밤 이 객잔으로 나를 부른 학 인장의 밀명. 그것도 부맹주님이었소?' });
    extra.push({ who: 'baekri', text: '맹주님 이름은 쓰기가 편하지. 다들 의심 없이 오거든.' });
  }
  lines.splice(at, 0, ...extra);
  return lines;
}
```
- `think`는 DATED_INTRO 위에 정의한 도우미다. trueBridgeLines를 그보다 아래에 두거나, 도우미를 파일 위쪽으로 올린다.
- main.js 342~349줄의 `TRUE_BRIDGE`를 `const bridge = trueBridgeLines(meta.clues);`로 바꿔 쓴다. 문간에 들어서는 지문의 위치는 그대로다.

**선택 2. 곁 단서는 진상 조각으로 세지 않기.** 지금 wakeResolve는 wine을 뺀 단서가 3개 이상이면 "조각이 맞물린다"를 띄운다. 곁 단서가 들어가면 이 대사가 일찍 뜬다.
```js
export const SIDE_CLUES = ['crane', 'tryst', 'drill', 'advance', 'craneLeft'];
// wakeResolve 안:
if (clues.filter((id) => id !== 'wine' && !SIDE_CLUES.includes(id)).length >= 3) {
```

### C. src/main.js (화면 코드, 이야기 기연 그림 고르기 444~450줄)
```js
const npcArt = {
  cultElder: 'foe-demonic-fist', bloodCamp: null,
  crane: null, scout: 'foe-demonic-assassin', advanceCart: 'npc-gangbro', bloodDrill: 'boss-gwimyeon',
}[ev.npc] ?? `npc-${ev.npc}`;
```
- `boki`는 npc-boki, `sooha`는 npc-sooha로 지금 규칙대로 잡힌다.

## 필요한 그림
- **없다.** 모두 기존 그림을 다시 쓴다: npc-boki, npc-sooha, npc-clerk(대사만), npc-gangbro, foe-demonic-assassin, boss-gwimyeon.
- 흰 학의 귀빈은 일부러 그림 없이 글자 鶴만 쓴다. boss-baekri를 쓰면 진엔딩 전에 얼굴로 정체가 드러난다.

## 넣는 곳
| 파일 | 위치 / 키 | 내용 |
|---|---|---|
| src/core/events.js | import `daysLeft`(calendar.js), 도우미 `classCard`·`bagFull`, EVENTS에 `datedCraneGuest` `datedSoohaOrder` `datedScoutMap` `datedBokiErrand` `datedAdvanceCart` `datedCraneLeaves` `datedBloodDrill` `datedSoohaFront` | 위 A |
| src/story/script.js | SPEAKERS `crane` / CLUES `crane` `tryst` `drill` `advance` `craneLeft` / `DATED_INTRO`, npcIntro 첫 줄 위임 / (선택) `trueBridgeLines`, `SIDE_CLUES` | 위 B |
| src/main.js | 이야기 기연 npcArt 표, (선택) TRUE_BRIDGE → trueBridgeLines(meta.clues) | 위 C |
| src/core/meta.js | 고칠 것 없음. `meta.met`에 crane·boki·scout·advanceCart·bloodDrill이 새로 쌓인다. sooha는 기존 키를 같이 쓴다(기시감이 조금 빨라짐) | — |
| docs/STORY.md | "날짜 사건 (11단계)" 절 + 정본 변경 제안 1~4 | — |

- **주노는 일부러 뺐다.** `meta.met.juno`가 주노의 고백 순서(1 의심, 2 술 냄새, 3 이상 고백)를 정하는데, 날짜 사건으로 만남이 늘면 그 순서가 당겨진다. "주노의 행방"은 npc 없이(앞 대사 없음) 흔적만 보는 사건으로 나중에 따로 쓰는 게 안전하다.

### 테스트 (새 파일 tests/dated-events.test.js)
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS } from '../src/core/events.js';
import { createRun, chooseEventOption } from '../src/core/run.js';
import { CARDS } from '../src/core/cards.js';
import { TRUE_CLUES } from '../src/core/routes.js';
import { CLUES, npcIntro } from '../src/story/script.js';

const DATED = Object.entries(EVENTS).filter(([, e]) => e.dated);
const ZONE_DAYS = [[1, 31], [32, 61], [62, 92]];

test('날짜 사건 8개: 창 9일, 구역 첫·끝 나흘은 피함, 세력·구역마다 하나', () => {
  assert.equal(DATED.length, 8);
  const seen = new Set();
  for (const [id, e] of DATED) {
    const [a, b] = e.dated;
    const [s, t] = ZONE_DAYS[e.zone];
    assert.ok(e.story && e.route && e.intro, id);
    assert.ok(b - a >= 7 && b - a <= 9, id);
    assert.ok(a >= s + 4 && b <= t - 4, id);
    const key = `${e.route}-${e.zone}`;
    assert.ok(!seen.has(key), key);
    seen.add(key);
  }
});

test('날짜 사건: 모든 선택지가 문장을 돌려주고, 무공은 이번 판 세력·계열, 단서는 곁 단서', () => {
  for (const [id, e] of DATED) for (const cls of ['sword', 'fist', 'assassin']) {
    e.options.forEach((o, i) => {
      const run = createRun({ seed: 9, faction: e.route, cls, knownClues: o.needClue ? [o.needClue] : [] });
      run.gold = 100;
      run.phase = 'event';
      run.event = { id, result: null };
      const before = run.deck.length;
      assert.equal(typeof chooseEventOption(run, i), 'string', `${id}#${i}`);
      for (const c of run.deck.slice(before)) assert.ok(CARDS[c.id].faction === e.route && CARDS[c.id].cls === cls, `${id} ${c.id}`);
      for (const c of run.cluesFound) {
        assert.ok(CLUES[c], c);
        assert.ok(!Object.values(TRUE_CLUES).includes(c), `${c} 는 곁 단서여야 함`);
      }
    });
  }
});

test('날짜 사건 앞 대사: 만남 횟수·단서와 상관없이 비지 않고, 한 줄 90자 이하', () => {
  const all = ['crane', 'craneLeft', 'tryst', 'drill', 'advance', 'payer', 'request', 'innkeeper'];
  for (const [, e] of DATED) for (let n = 1; n <= 6; n++) for (const clues of [[], all]) {
    const lines = npcIntro(e.intro, n, { clues, met: { soohaNamed: n > 3 ? 1 : 0 } });
    assert.ok(lines.length > 0, e.intro);
    for (const l of lines) for (const s of l.text.split('\n')) assert.ok([...s].length <= 90, s);
  }
});
```
- 기존 tests/regress.test.js의 "needClue는 모두 실제 단서" 검사는 CLUES를 추가하면 그대로 통과한다(drill 포함).
- dump.mjs의 addClue 검사도 새 CLUES로 통과한다.
- 선택 1을 넣으면 trueending.test.js에 하나를 더한다: `trueBridgeLines([])`가 TRUE_BRIDGE와 같고, tryst가 있으면 baekri 줄이 하나 늘어나는지 본다.

## 스스로 점검
- **정본과 모순 없음**
  - 혈영대·밀사·밀서·흰 옷 오인(2겹)과 배신자(3겹)의 틀을 그대로 따른다.
  - 객잔 주인: "석 달쯤 뒤 비 오는 밤"(innkeeperDebt) → 쇠빗장(10~18일) → 선금(43~51일) → 장부의 오백 냥·해시(payer, 3구역)로 시간 순서가 맞는다.
  - 혈영대: 교주가 아닌 손(cultElder) → 연습(42~50일) → 베지 말고 쫓기(72~80일) → 서찰(request)로 이어진다.
  - 흰 학 = 맹 수뇌부의 문양이라는 기존 설정을 "맹의 어른들이 두루 쓰는 문양"으로 받았다.
  - 우문 장로가 흰 학 전낭을 지닌 것(payer)과도 맞다. 버려진 패로 읽힌다.
  - 그날 밤의 비(사흘째)는 3구역이 끝날 때 시작된다. 72~80일 사건은 "비가 오려나… 아직이지"로 맞췄다.
- **진엔딩 조건과 기존 단서 흐름은 바꾸지 않는다.** 새 단서 5개는 모두 TRUE_CLUES 밖이다. 기존 이야기 기연과 적 단서는 건드리지 않는다.
- **단서를 얻기 전에 진상을 말하지 않는다**
  - '백리현'·'부맹주'는 진엔딩 전 새 대사에 한 번도 나오지 않는다(선택 1의 진엔딩 다리에만 나온다).
  - 回 선택지에서 내가 말하는 내용은 모두 그 열쇠 단서 안의 지식이다.
    - 정파 2 回: request의 "흰 학 인장"
    - 마교 3 回: request + 진소하가 직접 털어놓는 말
    - 사파 3 回: traitor의 "높은 자리"
- **말투**
  - 주인공: 말수 적고 속마음은 괄호로 투덜댄다("내 돈으로", "엉터리 명인데", "이 돈은 공짜다").
  - 복이: "손님", 수다, 겁. 진소하: 하오체, 단정함("~소", "~리다"). 귀면: 짧고 차갑다.
  - 흰 학: 하게체, 점잖고, 날을 센다.
  - 주노는 쓰지 않았다(만남 횟수 문제, 위 참고).
- **한 줄 90자 이하**: 이벤트 text, 모든 결과 문장(세 계열 모두 실행), 앞 대사(만남 1~6 × 단서 조합)를 스크래치에서 기계로 검사했다. 넘는 줄 0개.
- **효과 형식**: `effect(run, rng, api)`, heal/damage/upgradeOne, api.addCard/addItem/addClue/randomItem. 무공은 `classCard`로 run.faction·run.cls 풀에서만 준다. 엔진의 chooseEventOption으로 8개 × 선택지 × 세 계열을 돌려 확인했다.
- **확인하지 못한 것**: 실제 판에서 각 창이 열리는 비율(구역을 지나는 날짜는 판마다 다르다)은 재 보지 못했다. markDated가 내보내지지 않아서다. 넣은 뒤 `/qa`로 날짜 사건 등장률을 한 번 재 보기를 권한다(목표: 그 구역에 들어간 판의 70% 이상).
