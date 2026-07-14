# 검사결과 화면 전면 재설계 + 종합분석 4종 검사 확장 설계

날짜: 2026-07-14
선행 문서: `docs/superpowers/specs/2026-07-14-test-status-risk-chip-design.md`(위험도 칩 통합,
이미 구현·배포됨). 이 문서는 그 이후 사용자가 요청한 **전면 재설계**를 다룬다.

이 작업은 성격이 다른 두 하위 프로젝트로 나눈다(각각 독립적으로 구현·배포 가능):

- **Part 1 — 시각 재설계**: `TeacherTestsView.jsx` + `teacher-tests.css`만 수정. 저위험.
- **Part 2 — 종합분석 4종 검사 확장**: AI 생성 로직을 클래식 파일에서 꺼내 React로 재작성.
  실제 운영 중인 AI 호출·Firestore 저장 로직을 건드리므로 고위험 — Part 1과 별도 계획서로
  분리해 신중하게 검증한다.

---

## Part 1 — 시각 재설계

### 배경

위험도 칩 통합(선행 작업) 이후에도 화면은 여전히 옛 클래식 CSS(`css/06-dashboards-t-advanced.css`)와
새 React 스타일이 섞여 있었다:
- `.personality-separator`(3px 초록 왼쪽 테두리 + 그라데이션)가 의미 없는 세로줄로 보임
- 교우관계 "🤝 보고서" 버튼과 "생성" 버튼이 옛 전역 `.btn.btn-xs.btn-success/warning` 클래스를
  그대로 써서, 새로 만든 위험도 칩(pill)과 다른 버튼 언어가 한 표에 공존
- 칼럼 순서가 검사 추가 시간 순서를 그대로 따라서 논리적 그룹핑이 없음(KFD가 맨 끝)
- 통계 카드가 전부 동일한 무채색 평면이라 위계가 없고, KFD 완료 카드가 아예 빠져 있음

### 목표 (사용자 확정 요구사항)

1. **테두리가 도드라지지 않는 디자인.** 선을 긋는 대신 배경 대비로만 구획한다.
2. **통계 카드는 전부 같은 무게감으로 눈에 들어와야 한다.** 카테고리별 옅은 색 배경으로 통일하고,
   **모든 검사(SCT/HTP/PITR/KFD/성격)의 완료 카드를 빠짐없이 보여준다** — 지금 빠진 KFD 카드 추가.
3. **옛 클래식 CSS를 이 화면에서 완전히 제거**하고 새로 짠다(재사용 아님).
4. **모든 액션(위험도 칩/생성/보기)을 하나의 pill 버튼 언어로 통일.**
5. **칼럼을 의미 단위로 재배치**: 개별 검사(SCT·HTP·PITR·KFD) → 종합분석 → 추가 평가(성격·교우관계).

### 승인된 시각 방향 (mockup 확인 완료)

- **표**: 테두리 없음. 대신 **행마다 교대 배경(zebra striping)** + 모서리를 살짝 둥글게 해
  행 그룹을 구분. 헤더에 "개별 검사 / 종합 / 추가 검사" 상위 그룹 라벨을 얹어 성격·교우관계가
  왜 분리돼 있는지 텍스트로 설명(옛 초록 줄 대체).
- **칼럼 순서**: 체크박스, 번호, 이름, SCT, HTP, PITR, KFD, 종합분석, 성격돋보기, 교우관계.
  (KFD가 종합분석 앞으로 이동 — 개별 검사 4종을 한데 묶는다.)
- **버튼 통일**: 위험도 칩(색 pill, 텍스트=등급명), 생성 칩(중립 회색 pill, 텍스트="생성"),
  보기 칩(액센트색 pill, 텍스트="보기") — 3종 모두 `border-radius` 완전 원형, 테두리 없음,
  배경색만으로 상태 구분.
- **통계 카드**: 카드마다 옅은 카테고리 색 배경(테두리 없음). 새 색 토큰을 만들지 않고
  `src/design/tokens.css`에 이미 있는 시맨틱 색만 `color-mix()`로 옅게 써서 구성한다:
  전체 학생 = 무채색(`--mte-bg-surface-muted`), SCT·HTP·PITR·KFD(개별 검사 4종, Part 1에서
  같은 그룹으로 묶임) = `--mte-color-brand-400`(청록) 10% 톤, 성격검사 = `--mte-color-info`(파랑)
  10% 톤, AI 위험도 = `--mte-color-danger`(빨강) 10% 톤(위험 학생 있을 때만, 기존 `has-risk`
  조건 유지). 카드 순서: 전체 학생 → SCT → HTP → PITR → KFD → 성격검사 → AI 위험도.

### 컴포넌트 변경

- `TestStatusCell`(기존 재사용) — 클래스명을 `risk-chip`(위험도) 유지, 새로 `generate-chip`
  클래스를 추가해 "생성" 버튼도 pill로 통일(현재 `btn btn-xs btn-warning`을 대체).
- `view-chip`(기존, 성격돋보기 결과보기) 클래스를 **교우관계 "보고서" 버튼에도 재사용**하도록
  변경(`btn btn-xs btn-success` 대신 `view-chip`).
- `SummaryCard`에 `type="kfd"` 카드 추가. `value`는 `Object.keys(kfdStatuses || {}).length`
  (이미 컴포넌트가 갖고 있는 `kfdStatuses`를 그대로 사용, 새 데이터 조회 불필요).
- 헤더를 `<thead>` 안 `<tr>` 2개로 구성: 1행은 그룹 라벨(체크박스/번호/이름은 `rowSpan={2}`로
  2행 전체를 차지, "개별 검사"는 `colSpan={4}`로 SCT·HTP·PITR·KFD를 묶고, "종합"은
  `colSpan={1}`, "추가 검사"는 `colSpan={2}`로 성격·교우관계를 묶음), 2행은 개별 칼럼명
  (SCT/HTP/PITR/KFD/종합분석/성격돋보기/교우관계 7개 `<th>`, 체크박스·번호·이름은 1행에서
  이미 rowSpan 처리했으므로 2행엔 없음).
- `.personality-separator` 사용을 컴포넌트에서 완전히 제거(클래스 자체를 안 씀).
  `css/06-dashboards-t-advanced.css`의 해당 규칙은 **클래식 CSS 파일이라 삭제 대상이 아니면
  그대로 두되, React 쪽에서 그 클래스명을 더 이상 참조하지 않으므로 자동으로 적용되지 않는다**
  (해당 CSS 파일이 이 화면 전용이 아니라 다른 곳도 참조할 가능성이 있어 삭제는 별도 grep 확인
  후 판단 — 구현 단계에서 `personality-separator` 사용처가 이 화면뿐인지 확인하고, 다른 곳에서도
  안 쓰면 죽은 CSS로 규칙에 따라 grep 증거와 함께 제거한다).

### CSS 설계

- `teacher-tests.css`에 새 카테고리 배경 변수 사용(기존 `--mte-color-*` 토큰 재사용, 새 토큰
  발명 안 함 — 값이 없는 색은 `color-mix(in srgb, var(--mte-color-X) NN%, var(--mte-bg-surface))`
  패턴으로 옅게 만든다, `teacher-tests.css`가 이미 이 패턴을 씀).
- zebra striping: `tbody tr:nth-child(even)` 규칙으로 배경만 미세하게(`var(--mte-bg-surface-muted)`)
  변경, 테두리 없음.
- 그룹 헤더 행: `border` 대신 `padding`/`font-size` 차이로만 상위 그룹을 표현.

### 테스트 갱신 범위

- 헤더 열 개수(그룹 라벨 행 추가로 `thead tr`이 2개가 됨 — 기존 "10개 th" 검증은 칼럼명 행
  기준으로 유지, 그룹 라벨 행은 별도 검증 추가).
- KFD 요약 카드 렌더 테스트 추가.
- 교우관계 버튼 클래스가 `view-chip`으로 바뀐 것에 대한 기존 테스트(`btn-success` 클래스
  검증하는 곳이 있는지 확인 후 갱신).

---

## Part 2 — 종합분석 4종 검사 확장

### 배경

"종합분석" 열은 지금 SCT+HTP 두 검사만 종합하는 기능이다. 실제 생성 로직은
`src/ui/teacher-overview/overview-classic.js:1232`의 `generateComprehensiveReport(student,
sctAnalysis, htpAnalysis)`가 프롬프트를 만들어 `callGeminiAPI`를 호출하는 방식이며, 이 함수가
같은 파일 안에서 15곳 넘게(일괄생성, 개별생성, 인쇄용, 재분석 버튼 등) 호출된다.

**classic-ratchet 문제**: `overview-classic.js`는 "-classic ESM 파일"이라 새 로직 추가가
금지된다. 하지만 점수 계산(`calculateComprehensiveScore`, `src/data/comprehensive-score.js`)과
AI 호출(`callGeminiAPI`, `src/app/legacy-globals.js`)은 이미 일반 ESM 파일에 있어 자유롭게 확장
가능하다 — **프롬프트 작성 + 결과 파싱 로직 하나만** 클래식 파일 안에 갇혀 있다.

### 목표

1. 종합분석이 SCT+HTP뿐 아니라 **PITR·KFD 결과도 있으면 반영**하도록 확장.
2. 새 로직은 전부 React/ESM 신규 모듈에 작성하고, `overview-classic.js`의
   `generateComprehensiveReport` 함수 본문은 그 모듈을 호출하는 얇은 래퍼로 축소한다
   (규칙상 허용되는 "React 이전 후 축소" 패턴 — 함수 이름과 시그니처를 유지해 15곳의
   호출부를 건드리지 않는다).
3. 기존에 이미 생성된 2종 종합분석 보고서는 **강제로 재생성하지 않는다**. 교사가 기존
   "재분석" 버튼을 눌러야 4종 버전으로 갱신된다.

### 발동 조건 (결정됨)

- **SCT+HTP는 기존처럼 필수 기준으로 유지.** 없으면 종합분석 자체가 여전히 불가능
  (`generateComprehensiveReportIfReady`의 SCT/HTP 필수 체크는 그대로 둔다).
- PITR·KFD는 **있으면 보강, 없으면 생략** — 4개 다 있어야만 생성되게 하면 검사 완료율이
  낮은 반에서 기능이 사실상 죽는다.

### 데이터 흐름

1. 새 모듈에 `loadComprehensiveInputs(studentInfo, { pitrStatuses, kfdStatuses })` 함수를 만들어
   PITR/KFD 최신 테스트의 `teacherAnalysis`(이미 존재 — `pitr-teacher-analysis.js`/
   `kfd-teacher-analysis.js`가 생성해 각 테스트 문서에 저장해둔 것)를 조회해 반환한다.
   `generateComprehensiveReportIfReady`(`report-manager-classic.js:461`, 이미 SCT+HTP 로드
   로직 보유)는 기존 SCT+HTP 로드 코드는 그대로 두고, 그 아래에 이 새 함수를 **호출하는 한
   줄만 추가**한다(-classic.js 파일에 허용되는 최소 변경 — 로직 자체는 새 모듈에 있고
   classic 쪽은 호출만 함).
2. 새 모듈 `src/domain/comprehensive-report.js`(가칭)에 다음을 새로 작성:
   - `buildComprehensivePrompt({ student, sct, htp, pitr, kfd })` — 있는 검사만 프롬프트에
     동적으로 포함(섹션을 하드코딩하지 않고 배열로 구성). SCT/HTP는 기존처럼 1-10점 수치를
     쓰고, PITR/KFD는 수치 점수가 없으므로 `summary`/`riskLevel`/`attentionPoints` 텍스트를
     그대로 인용하는 방식으로 프롬프트에 포함(기존 프롬프트 구조·질문 3섹션은 유지, 입력
     검사 목록만 가변).
   - `generateComprehensiveReportV2({ student, sct, htp, pitr, kfd })` — `callGeminiAPI` 호출,
     결과 파싱은 기존 `extractSectionImproved`/`extractDomainScores` 재사용(이미 순수 함수라
     이전 가능한지 구현 단계에서 확인, 클래식 파일에 있으면 같이 옮긴다).
   - 반환 객체에 `testsIncluded: string[]`(예: `['sct','htp','pitr']`) 필드 추가 — Firestore에
     저장되는 `comprehensiveData`에 그대로 포함되어, 나중에 "이 보고서가 몇 종 검사를
     반영했는지" 구분 가능하게 한다(기존 2종 보고서는 이 필드가 없으므로 자동으로 구분됨,
     별도 마이그레이션 불필요).
3. `calculateComprehensiveScore`(`src/data/comprehensive-score.js`)를 확장한 새 함수
   `calculateComprehensiveScoreV2(student, { sct, htp, pitr, kfd })`를 추가(기존 함수는 건드리지
   않음 — 기존 테스트·기존 호출부 안전). 점수 산식: SCT/HTP 가중 평균(기존 로직 그대로)을
   베이스로 하되, PITR·KFD의 `riskLevel`이 `attention`/`danger`면 기존과 동일한 "상한 캡"
   방식(예: KFD가 danger면 최종 점수를 3점 이하로 캡)을 추가 적용 — 새 점수 체계를 발명하지
   않고 기존 "위험 신호 있으면 점수 상한" 패턴을 그대로 확장.
4. `overview-classic.js:1232`의 `generateComprehensiveReport` 함수 본문을 삭제하고
   `generateComprehensiveReportV2` 호출 1줄로 교체(시그니처는 `(student, sctAnalysis,
   htpAnalysis, pitrAnalysis, kfdAnalysis)`로 확장하되 뒤 2개는 optional — 기존 15개 호출부는
   인자 2개만 넘기므로 그대로 동작, PITR/KFD를 반영하고 싶은 신규 호출부(`generateComprehensiveReportIfReady`)만 추가 인자를 넘기도록 수정).

### Firestore 스키마 변경

`comprehensive_reports` 컬렉션의 `comprehensiveData`에 optional 필드 추가:
`pitrAnalysis`, `kfdAnalysis`, `testsIncluded`. 기존 문서와 하위 호환(없으면 undefined,
UI에서 옵셔널 체이닝으로 처리). 마이그레이션 스크립트 없음.

### 리스크 및 완화

- **AI 비용/시간 증가**: PITR·KFD 텍스트가 프롬프트에 추가되면 토큰 수가 늘어난다 — 기존
  `callGeminiAPI(prompt, 6000)`의 6000자 출력 제한은 유지, 입력 프롬프트 길이만 늘어나므로
  비용 영향은 제한적.
- **15개 호출부 회귀 위험**: 함수 시그니처를 하위 호환(추가 인자는 optional)으로 설계해
  기존 호출부는 코드 변경 없이 그대로 동작 — 이 부분을 구현 후 반드시 회귀 테스트로 확인.
- **실 운영 데이터 영향**: Firestore 쓰기 스키마가 optional 필드 추가뿐이라 기존 읽기 경로에
  영향 없음. 다만 실제 AI 생성 흐름이라 배포 전 라이브 종단간 테스트(교사 계정으로 실제
  종합분석 생성 1회) 필수.

### 테스트 범위

- `buildComprehensivePrompt`/`calculateComprehensiveScoreV2` 단위 테스트(신규 함수, 순수 함수라
  테스트 용이) — SCT+HTP만 있는 경우, +PITR, +KFD, +둘 다 있는 경우 4가지 케이스.
- `generateComprehensiveReportV2`는 `callGeminiAPI`를 모킹해 프롬프트에 PITR/KFD 텍스트가
  포함되는지, 없을 때는 안 포함되는지 검증.
- 라이브 검증(dev 서버, teacher401/1234): 실제 학생 하나로 종합분석 "생성" 버튼 클릭 →
  AI 응답 도착 → Firestore `comprehensive_reports`에 `testsIncluded` 필드 포함 저장 확인.
