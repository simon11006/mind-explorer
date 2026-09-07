# 교우관계 "AI 모둠 구성 추천" — 수동 배치 + 모둠별 인원 지정

## 배경

교사대시보드 교우관계 탭의 "AI 모둠 구성 추천"은 교사가 모둠 인원(3~6명 균등)과
성별/학습수준 균형 체크만 고른 뒤 "생성"을 누르면, Gemini AI가 교우관계·성격 데이터를
바탕으로 모둠 전체를 직접 구성한다(실패 시 로컬 알고리즘 `createOptimalGroups`로 폴백).

교사 요청 2가지:
1. 특정 학생을 특정 모둠에 수동으로 지정하고, 나머지 자리는 AI가 채우게 하고 싶다.
2. 모둠 수와 모둠별 인원(예: 1모둠 3명, 2모둠 5명)을 직접 지정하고 싶다.
3. 두 기능은 동시에 사용 가능해야 한다(수동 배치가 모둠별 인원 지정과 함께 동작).

이미 생성된 결과를 나중에 드래그로 재배치하는 기능은 이번 범위에 포함하지 않는다 —
지금 결과 화면은 AI가 만든 HTML 문자열을 그대로 캐시/저장하는 구조라, 그걸 사후
편집 가능한 구조로 바꾸는 건 훨씬 큰 작업이다. 대신 "생성 전에 조건을 더 구체적으로
지정" 하는 방식으로 두 요청 모두 만족시킨다 — 지금의 "옵션 선택 → 생성" 흐름 그대로.

## 아키텍처 개요

```
TeacherRelationshipsView.jsx
  └─ GroupFormationControls.jsx (신규)      ← 모둠 수/인원, 수동 배치 UI + 로컬 검증
        onGenerate(manualConfig) 호출
              │
              ▼
window.generateGroupsWithAI(forceRefresh, manualConfig)   [relationship-classic.js, 기존]
              │
              ▼
callGeminiForGroupFormation(manualConfig)                 [relationship-classic.js, 기존 확장]
  ├─ buildManualPlacementInstructions(...)  [relationship-group-strategy.js, 신규] → 프롬프트에 삽입
  ├─ (AI 응답 검증 루프에 추가) findGroupSizeViolations / findPinViolations
  │     위반 시: 재시도 → 그래도 실패 시 generateAIFallbackGroups(manualConfig)
  └─ 성공 시 반환
              │
              ▼
generateAIFallbackGroups(manualConfig) / generateGroups(manualConfig)  [기존 함수 확장]
  └─ createOptimalGroups(students, { ...options, groupSizes, pins })   [group-formation.js, 기존 확장]
```

`manualConfig` 모양(항상 이 모양으로 전달, 값이 없으면 `null`/`[]`):
```js
{
  groupSizes: number[] | null,   // 예: [3,5,4,4] — null이면 기존처럼 groupSize select 사용
  pins: { studentId: number, groupNumber: number }[],  // groupNumber는 1-based, "1모둠"과 동일
}
```

## 1. UI — `GroupFormationControls.jsx` (신규 컴포넌트)

`src/ui/teacher-relationships/`에 새 파일로 만든다(기존 `TeacherRelationshipsView.jsx`가
계속 커지는 걸 막고, 이 컨트롤 로직을 독립적으로 테스트하기 위함).

**학생 목록 소스**: 이 파일 상단의 `getTeacherClassInfo()`와 같은 패턴으로
`window.TeacherRelationship?.sociogramData?.nodes || []`를 직접 읽는 `getRosterStudents()`
헬퍼를 둔다(테스트 환경 부작용을 피하려 app-classic을 import하지 않는 기존 관례를 따름).

**상태(컴포넌트 로컬)**:
- `manualSizeMode` (boolean, 기본 false) — "모둠별 인원 직접 지정" 토글
- `groupSize` (number, 기본 4) — 균등 모드일 때 쓰는 기존 select 값
- `groupCount` (number) — 수동 모드일 때 모둠 수
- `perGroupSizes` (number[]) — 수동 모드일 때 모둠별 인원(길이 = groupCount)
- `pins` ({studentId, groupNumber}[])
- `pinStudentDraft`, `pinGroupDraft` — 추가 폼의 임시 선택값
- `error` (string | null) — 검증 실패 메시지(생성 막힘)

**렌더링**:
- 기존 "모둠 인원: N명" select는 `manualSizeMode`가 false일 때만 보인다.
- "모둠별 인원 직접 지정" 체크박스 옆에 켜지면: "모둠 수" number input + 그 수만큼
  렌더되는 모둠별 인원 number input들 + "배정 합계: X명 / 전체 Y명" 표시(안 맞으면
  빨간 글씨).
- 기존 "남녀 비율 고려" / "학습 수준 고려" 체크박스는 그대로 유지(변경 없음).
- "학생 수동 배치" 섹션: 학생 select(전체 학생, "번호 이름" 표시) + 모둠 번호
  select(1..현재 유효 모둠 수) + "추가" 버튼. 추가하면 아래 목록에 칩으로 표시:
  `3번 김유정 → 2모둠 [삭제]`. 같은 학생을 다시 추가하면 이전 핀을 대체한다(에러
  아님 — 마지막 지정이 이긴다).
- 모둠 수가 줄어드는 방향으로 바뀌면(수동 모드 끄기, 모둠 수 줄이기 등) 더 이상
  유효하지 않은 모둠 번호를 가리키는 핀은 조용히 제거한다(목록에서도 사라짐) —
  존재하지 않는 모둠을 가리키는 핀이 남지 않게 한다.
- "생성" 버튼: 클릭 시 로컬 검증(아래) 통과하면 `onGenerate(manualConfig)` 호출, 실패하면
  `error`를 세팅하고 호출하지 않는다.

**로컬 검증(생성 막는 조건)**:
- 수동 모드일 때 `perGroupSizes`의 합이 전체 학생 수와 다르면 → "배정 합계가 전체
  학생 수(N명)와 다릅니다" 표시.
- 각 핀의 `groupNumber`가 1..현재 모둠 수 범위를 벗어나면 → 추가 시점에 차단(그런
  모둠 번호는애초에 select에 없으므로 사실상 발생 안 함).
- 한 모둠에 핀 인원이 그 모둠의 설정된 크기(수동 모드면 perGroupSizes[i], 균등
  모드면 groupSize)를 넘으면 → 그 모둕 번호로의 추가를 차단하고 안내.

## 2. 프롬프트 — `relationship-group-strategy.js` 확장

**`buildManualPlacementInstructions({ groupSizes, pins, students })`** (신규 export):
- `groupSizes`가 있으면 "## 모둠 인원 지정 (필수)" 섹션에 모둠별 정확한 인원수 표를
  만든다("1모둠: 3명" 등).
- `pins`가 있으면 "## 수동 배치 (필수)" 섹션에 "OOO번 이름 → N모둠" 목록을 만든다.
- 결과 문자열은 `callGeminiForGroupFormation`의 프롬프트에서 **"🚨 필수 조건" 섹션
  바로 뒤**에 삽입한다 — 지난번 성별 균형이 "교육적 원칙"(권장 수준) 목록에만 있어서
  AI가 무시했던 사례가 있었으므로, 이번엔 처음부터 "반드시 지켜야 함" 등급에 둔다.
- 둘 다 없으면 빈 문자열(기존 프롬프트 그대로).

**`buildGroupFormationOutputContract`**: `groupSizes` 선택 인자를 추가. 있으면
"각 모둠은 가능한 한 N명 ± 1명" 문구 대신 "위 '모둠 인원 지정'에 명시된 인원수를
정확히 지키세요"로 바꾸고, `expectedGroupCount`도 `groupSizes.length`를 쓴다.

## 3. AI 응답 검증 — `group-formation.js` 확장

기존 `findGenderQuotaViolations`/`findLearningLevelQuotaViolations`와 같은 자리에
같은 패턴으로 추가:

- **`findGroupSizeViolations(groups, expectedGroupSizes)`**: `groupSizes`가 지정된
  경우에만 호출. `groups[i].members.length !== expectedGroupSizes[i]`인 모둠을
  `{ groupIndex, actual, expected }`로 보고.
- **`findPinViolations(groups, pins, idOf)`**: 각 핀에 대해 그 학생이 실제로 어느
  모둠에 배정됐는지 전체 groups를 훑어 찾고, `pin.groupNumber - 1`과 다르면(또는
  아예 못 찾으면) `{ studentId, expectedGroupNumber, actualGroupNumber }`로 보고.

`callGeminiForGroupFormation`의 기존 검증 루프(학생 누락 → 중복 → 성별/학습수준 →
**[신규] 모둠 인원/수동 배치**)에 같은 재시도-후-폴백 패턴으로 끼워 넣는다. 재시도
2회를 다 써도 위반이 남으면 `generateAIFallbackGroups(manualConfig)`로 전환한다
(핀·모둠 인원은 로컬 알고리즘에서 100% 보장되므로 이게 최종 안전망).

## 4. 로컬 알고리즘 — `createOptimalGroups` 시그니처 변경

지금은 위치 인자 5개(`students, groupSize, considerGender, considerLearningLevel,
links`)인데, 옵션이 늘어나므로 옵션 객체로 바꾼다(호출부 3곳 + 테스트 전부 갱신):

```js
export function createOptimalGroups(students, {
  groupSize = 4,
  groupSizes = null,        // 지정 시 groupSize/모둠 수 자동계산을 대체
  considerGender = false,
  considerLearningLevel = false,
  links = [],
  pins = [],                 // [{ studentId, groupNumber }], groupNumber는 1-based
} = {}) { ... }
```

**동작**:
- `groupSizes`가 주어지면 그대로 각 모둠의 `targetSize`로 쓰고 `numGroups =
  groupSizes.length`(기존의 "마지막 모둠만 나머지"라는 자동 계산을 건너뜀).
- 각 모둠 배열을 만들 때, 그 모둠 번호로 핀된 학생을 **먼저** 채워 넣고
  `remainingStudents`에서 제거한다(성별/학습수준 목표 인원 계산은 핀된 학생도 포함한
  전체 `students`로 그대로 계산 — 핀도 통계에 반영되어야 목표가 정확함).
- 기존 자리 채우기 루프는 그대로 재사용된다: `group.length === 0`일 때만 리더십 기준
  선택을 하므로, 핀으로 이미 1명 이상 채워진 모둠은 자동으로 "나머지는 점수 기반
  선택"으로 넘어간다 — 이게 바로 "나머지 자리는 AI(local 알고리즘)가 채운다"의
  로컬 구현이다. 별도 분기 없이 기존 구조를 그대로 재사용.
- 안전장치: 한 모둠에 대한 핀이 그 모둠의 `targetSize`를 넘으면(설정 오류 등)
  넘치는 핀은 무시하고 콘솔 경고만 남긴다(크래시 방지 — 정상 흐름에선 UI가 이미
  막으므로 발생하지 않아야 함).

`generateAIFallbackGroups()`와 `generateGroups()` 두 폴백 함수 모두 `manualConfig`를
받아 `createOptimalGroups`에 전달하도록 확장한다. 겸사겸사 `generateAIFallbackGroups()`와
`generateGroups()`가 학습수준 체크박스를 `consider-learning-level`(다른 섹션의 체크박스
ID, 오타로 추정)로 잘못 읽던 기존 버그를 `consider-group-learning-level`로 고친다
(이 함수를 손대는 김에 수정 — 별도 스코프 아님).

## 5. 테스트 계획

- `tests/ui/group-formation.test.js`: 기존 13개 테스트를 옵션 객체 시그니처로 갱신.
  신규: 핀이 강한 관계 점수를 이겨서라도 지정된 모둠에 배치되는지, `groupSizes` 배열이
  정확히 지켜지는지, 핀+성별 목표가 함께 있을 때 핀된 학생이 그 모둠의 성별 카운트에
  잡혀 나머지 자리 배분에 반영되는지, `findGroupSizeViolations`/`findPinViolations` 각각
  위반/통과 케이스.
- `tests/data/relationship-group-strategy.test.js`(있으면 확장, 없으면 신규):
  `buildManualPlacementInstructions`가 groupSizes/pins 유무별로 옳은 섹션을 만드는지,
  `buildGroupFormationOutputContract`의 groupSizes 분기.
- `tests/ui/teacher-relationships-view.test.jsx` 또는 신규
  `tests/ui/group-formation-controls.rtl.test.jsx`: 토글 시 select↔커스텀 입력 전환,
  합계 불일치 시 생성 차단, 핀 추가/삭제, 같은 학생 재지정 시 대체, onGenerate에 정확한
  `manualConfig` 전달.
- 검증 순서: `node tools/check-syntax.mjs` → `npx vitest run` (관련 파일 우선, 이후 전체)
  → `npm run build`. 실제 Gemini 호출 라이브 검증은 하지 않는다(이전과 동일한 이유 —
  운영 API 비용·기존 저장 결과 덮어씀).

## 범위 제외

- 이미 생성된 결과를 드래그 앤 드롭으로 재배치하는 기능.
- 수동 설정(핀/커스텀 인원)을 새로고침 후에도 기억하는 것 — 매번 다시 지정한다(생성
  *결과*는 지금처럼 Firestore에 저장·캐시된다. 설정 자체만 비영속).
- "역할 분담 가이드"/"관계 개선 방안" 패널은 변경하지 않는다.
