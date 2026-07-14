# 학급 검사 현황 테이블 — 위험도 열 통합(위험도 칩) 설계

날짜: 2026-07-14
대상 화면: 교사 대시보드 > 검사 결과 탭 > "학급 검사 현황 (AI 분석 기반)" 테이블
대상 파일: `src/ui/teacher-tests/TeacherTestsView.jsx` (이미 React로 이전 완료 — 클래식 래칫 무관)

## 1. 배경 / 문제

검사 1종이 테이블에서 2열(결과보기 + 위험도)을 차지한다. 검사 6종(SCT, HTP, PITR, 종합,
성격, 교우, KFD) 기준 총 15열이라 화면이 가로로 빽빽하고, 검사가 하나 추가될 때마다
2열씩 늘어난다. 사용자(교사)는 "첨부파일처럼 보인다"고 표현할 정도로 답답함을 느낀다.

## 2. 목표

- 검사 1종 = 1열로 통합해 15열 → 10열로 줄인다.
- 위험도 정보는 잃지 않는다: 보고서가 생성된 검사는 **위험도 색이 입혀진 칩 버튼**으로
  표시하고, 칩의 텍스트가 위험도 등급명이다.
- **완료된 검사의 칩(버튼)을 누르면 해당 결과보고서가 열린다** (사용자 확정 요구사항).
- 동작(콜백·데이터 흐름)은 그대로: 기존 `window.*` 핸들러와 mount 옵션 콜백을 전부
  재사용한다. 표시 방식만 바꾼다.

## 3. 비목표 (이번에 안 함)

- 검사 카테고리 탭(B안) — 검사가 8종 이상으로 늘어나면 그때 얹는다.
- 학생 요약 + 상세 펼침(C안).
- overview-classic.js 수정 (축소 전용 파일 — 콜백 목록은 이미 충분).
- 요약 카드/위험 감지 알림 영역 변경.

## 4. 열 구성 (변경 전 → 후)

| 변경 전 (15열) | 변경 후 (10열) |
|---|---|
| 체크박스, 번호, 이름 | 동일 (3열) |
| SCT 결과 + SCT 위험도 | SCT (1열) |
| HTP 결과 + HTP 위험도 | HTP (1열) |
| PITR 결과 + PITR 위험도 | PITR (1열) |
| 종합 결과 + 종합 위험도 | 종합 (1열) |
| 성격돋보기 | 동일 (1열, 위험도 개념 없음) |
| 교우관계 | 동일 (1열, 위험도 개념 없음) |
| KFD 결과 + KFD 위험도 | KFD (1열) |

헤더 텍스트는 기존 이중 표기(예: `생각탐험수첩<br/>(SCT 검사)`)를 유지한다.
로딩 행의 `colSpan={15}`는 `colSpan={10}`으로 수정한다.

## 5. 셀 상태 규칙 (검사별 단일 셀)

위험도가 있는 검사(SCT, HTP, PITR, 종합, KFD)의 셀은 3가지 상태를 가진다:

1. **미완료** — 학생이 검사를 안 함 → 회색 텍스트 `미완료` (기존 `.incomplete-status` 재사용).
2. **완료 + 보고서 미생성** — 중립 스타일의 `생성` 버튼 (뇌 아이콘 유지).
   클릭 시 기존 생성 콜백 호출 (동작 불변).
3. **완료 + 보고서 생성됨** — **위험도 칩 버튼**:
   - 배경색 = `RISK_LEVEL_COLOR[level]`, 텍스트 = `RISK_LEVEL_TEXT[level]` (예: "건강함", "관심 필요").
   - 클릭 시 기존 결과보기 콜백 호출 → **결과보고서가 열린다**.
   - `title` 속성으로 "결과보고서 보기"를 안내한다.

위험도가 없는 검사:

- **성격돋보기**: 미완료 → `미완료` / 완료+미생성 → `생성` 버튼(기존 `onGeneratePersonalityReport`) /
  생성됨 → 고정 색(파랑 계열) `결과보기` 칩 → `onViewPersonalityReport`.
- **교우관계**: 기존과 동일하게 항상 `보고서` 버튼 1개 (`onOpenRelationshipReport`) — 변경 없음.

종합분석 셀의 특수 상태는 유지한다:

- SCT·HTP 중 하나라도 미완료 → `-`
- 둘 다 완료했지만 개별 보고서 미생성 → `개별분석 대기중`
- 개별 보고서 완료 + 종합 미생성 → `생성` 버튼
- 종합 생성됨 → 위험도 칩 (클릭 시 `onShowProfessionalReport`)

KFD 셀은 `useKfdStatuses` 훅 로딩 상태(`상태 확인 중`)를 기존대로 유지하되 단일 셀로 합친다.
초기 status 미로딩 행(`상태 확인 중` 행)도 열 수만 10열에 맞춘다.

## 6. 위험도 범례

위험도 열이 사라지므로 칩 색의 의미를 알려주는 **범례 한 줄**을 테이블 상단
(섹션 제목 아래)에 추가한다: 5개 등급(매우 건강함/건강함/성장중/관심 필요/집중 지원)을
`RISK_LEVEL_TEXT`/`RISK_LEVEL_COLOR` 단일 소스에서 렌더링한다. 하드코딩 금지.

## 7. 코드 구조

- `RiskBadge`를 확장하지 않고, 클릭 가능한 **`RiskChipButton`** 컴포넌트를 신설한다
  (`RISK_LEVEL_TEXT`/`RISK_LEVEL_COLOR` 재사용). `RiskBadge`는 KFD 상세 리포트
  (`src/ui/teacher-kfd/KfdDetailReport.jsx`)가 계속 쓰므로 export를 유지하고 건드리지 않는다.
- 검사 하나의 셀 로직이 5곳에서 반복되므로 **`TestStatusCell`** 공통 컴포넌트로 통합한다:
  props = `{ completed, reportGenerated, riskLevel, onView, onGenerate, generateTitle, loadingText }`.
  검사별 차이(콜백·타이틀)는 호출부에서 주입한다. → 새 검사 추가 시 셀 1개만 추가하면 됨.
- 스타일은 `src/ui/teacher-tests/teacher-tests.css`에 추가한다. `!important` 사용 금지
  (이 파일은 이미 `!important` 0건 — 새로 추가하지 않는 것이 규칙).

## 8. 데이터 흐름 (불변)

- classic(`overview-classic.js`)의 `buildTestsOverviewMountOptions()`가 내려주는
  stats/콜백 구조는 그대로 사용한다. classic 파일은 수정하지 않는다.
- PITR/KFD 상태 훅(`usePitrStatuses`, `useKfdStatuses`) 로직 불변.
- `tableRowsHtml` fallback prop(레거시 문자열 렌더 경로)은 유지한다.

## 9. 테스트

- `tests/ui/teacher-tests-view.rtl.test.jsx`, `tests/ui/teacher-tests-view.test.jsx` 갱신:
  - 헤더에 "위험도" 열이 없음을 확인.
  - 보고서 생성된 학생: 위험도 텍스트("건강함" 등)를 가진 칩 버튼이 렌더되고,
    클릭 시 해당 결과보기 콜백이 올바른 인자로 호출됨을 확인 (SCT·종합 최소 2종).
  - 완료+미생성 학생: `생성` 버튼 클릭 시 생성 콜백 호출 확인.
  - 미완료 학생: `미완료` 표시 확인.
  - 범례 5개 등급 렌더 확인.
- 검증 순서: `npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx tests/ui/teacher-tests-view.test.jsx`
  → `node tools/check-syntax.mjs` → `npx.cmd vitest run` → `npm.cmd run build`
  → 로컬 dev 서버에서 teacher401/1234 로그인 후 검사 결과 탭 눈 확인.

## 10a. 추가 범위 (2026-07-14 확장) — 통계 카드 리디자인 + AI 위험 감지 확장

사용자가 구현 착수 직전 추가 요청: (1) 요약 카드(summary-card) 시각 정리, (2) "AI 통합 위험
감지"가 SCT+HTP 종합분석만 보고 PITR·KFD는 반영하지 않는 문제 확인 후 확장 결정.

### 10a-1. 통계 카드 리디자인

- 현재 `.summary-card`(테두리 1px + 좌측 4px 컬러 바 + 그림자 + 호버 애니메이션 + 원형 아이콘)를
  제거하고, `dataviz` 스킬의 메트릭 카드 패턴(테두리 없음, `background: var(--surface-1)`,
  `border-radius`, 위에 13px 회색 라벨, 아래 24px/500 숫자)으로 교체한다.
- 아이콘은 제거한다(정보 밀도만 늘리고 위험도 판별에 기여 안 함 — 라벨 텍스트로 충분).
- "AI 위험도 분석" 카드만 위험 학생이 1명 이상일 때 은은한 위험 배경(`--bg-danger`/`--text-danger`)으로
  강조한다. 0명일 때는 다른 카드와 동일한 중립 스타일.
- 클래스명은 유지(`summary-card`, `card-content` 등 구조는 최소 변경) — 다른 화면과 클래스를
  공유하지 않는지는 이미 CSS 상단 주석에서 확인됨(`.mte-teacher-tests` 스코프 내부만 영향).

### 10a-2. AI 통합 위험 감지 확장 (SCT+HTP → +PITR +KFD)

현재 `overview-classic.js`(축소 전용, 코드 추가 금지)의 `priorityStudents`는 종합분석
(SCT+HTP) 위험도가 `attention`/`danger`인 학생만 담는다. PITR·KFD는 별도 훅
(`usePitrStatuses`, `useKfdStatuses`)에서 학생별 위험도를 갖고 있지만 위험 감지 알림에
반영되지 않는다.

**결정: classic 파일은 건드리지 않고, 이미 React가 소유한 `TeacherTestsView.jsx` 안에서
세 출처(종합/PITR/KFD)를 병합하는 새 순수 함수를 만든다.** classic-ratchet을 지키면서
확장하는 유일한 경로.

- 신설 파일 `src/ui/teacher-tests/riskAlerts.js`: 부수효과 없는 순수 함수
  `computeCombinedRiskAlerts({ classicPriorityStudents, sortedStudents, pitrStatuses, kfdStatuses })`.
  - `classicPriorityStudents`(= `stats.priorityStudents`, 기존 comprehensive 위험 목록)를
    그대로 베이스로 사용 — 각 항목은 `{ number, name, comprehensiveRisk: { level, score } }` 형태(기존과 동일)에
    `reasons: [{ source: 'comprehensive', level, score }]` 필드를 추가해 감싼다.
  - `pitrStatuses`를 순회해 `pitrReportGenerated && ['attention','danger'].includes(pitrRiskLevel)`인
    학생 번호를 찾고, 해당 학생이 이미 목록에 있으면 `reasons`에 `{ source: 'pitr', level }`을
    추가, 없으면 `sortedStudents`에서 이름을 찾아 새 항목을 만든다.
  - `kfdStatuses`도 동일 패턴(`kfdReportGenerated && ['attention','danger'].includes(kfdRiskLevel)`).
  - 반환 배열은 `level === 'danger'`인 이유가 하나라도 있는 학생을 먼저, 그다음 `attention`만
    있는 학생, 그 안에서 번호 오름차순으로 정렬한다.
  - 위험도 등급 판정은 항상 `attention`/`danger`만 "위험"으로 취급한다(기존 comprehensive
    로직과 동일한 임계값 — 새 기준을 만들지 않는다).
- `TeacherTestsView.jsx`에서 `priorityStudents`(classic이 항상 배열로 내려주는 종합 위험
  목록 — `buildTestsOverviewMountOptions`의 `priorityStudents: stats.priorityStudents || []`
  참고, 절대 `null`이 아님)를 `computeCombinedRiskAlerts`의 `classicPriorityStudents` 입력으로
  그대로 넘겨 PITR/KFD를 병합한 결과를 렌더에 쓴다. `priorityStudents === null`(구조화된
  데이터가 아예 없는 진짜 레거시 `riskListHtml` 문자열 폴백 경로)일 때만 병합을 건너뛰고
  기존 `dangerouslySetInnerHTML` 경로를 그대로 쓴다. 훅 디스패처 없이 컴포넌트 함수를 직접
  호출하는 기존 테스트(`teacher-tests-view.test.jsx`)와의 호환을 위해 `useMemo`는 쓰지 않고
  매 렌더마다 직접 계산한다(학급당 학생 수가 적어 성능 문제 없음).
- `RiskList` 컴포넌트를 확장해 학생 하나에 여러 `reasons`가 있으면 전부 나열한다:
  - `comprehensive` 이유 → 기존 문구 "AI 종합 위험도: {등급} ({점수}점)" 유지.
  - `pitr` 이유 → "빗속의 나(PITR) 위험도: {등급}".
  - `kfd` 이유 → "가족그림탐험(KFD) 위험도: {등급}".
- 섹션 제목의 위험 학생 수 배지(`risk-count`)는 `stats.priorityStudents?.length` 대신 실제
  렌더되는 병합 목록의 길이를 쓰도록 고친다(기존에도 이미 있던 잠재적 불일치 — 이번에 같이 바로잡음).

### 10a-3. 비목표 (확장 범위에서도 제외)

- 성격검사는 위험도 필드 자체가 없음(grep 확인) — 위험 감지에 포함하지 않는다.
- 위험도 판정 임계값/등급 체계 변경 없음. 소스만 늘어난다.
- classic 파일(`overview-classic.js`) 수정 없음.

## 10. 리스크와 대응

- **칩 색만으로 위험도 구분이 어려울 수 있음** → 칩 안에 등급 텍스트를 항상 표기하므로
  색맹 사용자도 판별 가능. 범례로 보강.
- **classic이 문자열 행(tableRowsHtml)을 내려주는 옛 경로와 열 수 불일치** → 현재 운영
  경로는 항상 `sortedStudents`(React 행)를 내려주므로 실사용 영향 없음. fallback은
  헤더와 안 맞아도 기존과 동일한 수준의 레거시 호환으로 남긴다.
- **버튼 크기 축소로 터치 오조작** → 칩 최소 높이/패딩을 기존 `btn-xs`와 동일하게 유지.
