# 빗속의 사람 검사(PITR/DAPR) 기능 구현 계획

- 작성일: 2026-07-08
- 목표: 기존 마음탐험대 웹앱에 `빗속의 사람 검사(Person in the Rain, PITR/DAPR)`를 새 그림 검사로 추가하고, 학생용 결과 보고서와 교사용 보고서를 각각 대상에 맞게 제공한다.
- 전제: PITR은 진단 도구가 아니라 초등학생의 스트레스 지각, 대처 자원, 정서 상태를 이해하기 위한 상담 보조 도구로 프레이밍한다.
- 참고: 기존 설계 초안 `docs/superpowers/specs/2026-06-13-pitr-test-design.md`가 있으며, 이 문서는 사용자가 제공한 이론 배경과 현재 앱 구조를 반영한 실행 계획이다.

---

## 1. 현재 앱 구조에서의 배치 판단

### 학생 화면

현재 학생 대시보드는 `src/data/collections.js`의 검사 레지스트리를 기반으로 `src/ui/module-cards.js`가 모듈 카드를 자동 생성한다. 따라서 PITR은 별도 하드코딩 카드보다 레지스트리에 새 항목을 추가하는 방식이 가장 자연스럽다.

권장 노출:

- 학생 대시보드 모듈 카드: `빗속의 나` 또는 `빗속의 사람 그림`
- 카드 아이콘: `☔` 또는 `🌧️`
- 카드 설명: `비 오는 장면 속 사람을 그리며 내 마음의 힘을 살펴봐요`
- 카드 순서: HTP 바로 뒤가 적합하다. 둘 다 그림 검사이고, HTP보다 단일 과제라 학생이 흐름을 이해하기 쉽다.

학생 프로필의 검사 기록은 현재 SCT, HTP, 성격돋보기, 교우관계지도 중심으로 고정되어 있다. PITR 완료 후 학생이 자신의 결과를 다시 볼 수 있어야 하므로 `검사 기록` 탭에도 PITR 섹션을 추가한다.

### 교사 화면

교사용 `검사 결과` 화면(`src/ui/teacher-tests/TeacherTestsView.jsx`)은 아직 SCT, HTP, 성격검사, 교우관계 중심의 고정 테이블이다. PITR은 레지스트리 추가만으로 교사용 보고서 위치가 생기지 않으므로 별도 통합이 필요하다.

권장 노출:

- 검사 결과 요약 카드: `PITR 완료`
- 학급 검사 현황 테이블: `빗속의 사람(PITR)` 열 추가
- 학생 상세 화면: 검사 기록/최근 검사 영역에 PITR 날짜와 결과보기 버튼 추가
- 보고서 화면: 교사용 전문 보고서는 HTP 교사용 보고서와 같은 “그림 + 답변 + 해석 + 지도 제안” 구조를 따르되, PITR의 스트레스/대처 자원 관점에 맞춘다.

### 기존 기능과의 관계

- HTP 코드는 하드코딩과 전역 상태 결합이 강하므로 직접 재사용하지 않는다.
- 흐름과 저장 패턴은 HTP를 참고하되, 새 React 컴포넌트와 `src/data/` 리포지토리 중심으로 격리 구현한다.
- 새 검사 추가 원칙은 레지스트리 기반 확장(`src/data/collections.js`)을 따른다.

---

## 2. 학생용 검사 흐름

### 화면 단계

1. 인트로
   - 검사 목적을 학생 눈높이로 안내한다.
   - “잘 그리는 검사”가 아니라 “마음 이야기를 그림으로 표현하는 시간”임을 강조한다.
   - 진단/점수화 느낌을 줄이고 편안한 탐험 톤을 유지한다.

2. 그리기
   - 지시문:
     - `지금 비가 내리고 있습니다. 빗속에 있는 사람을 그려주세요. 사람은 만화나 막대 인간이 아닌, 몸이 있는 사람으로 그려주세요.`
   - 도구:
     - 펜, 지우개, 전체 지우기, 되돌리기, 굵기 조절
     - 가능하면 HTP처럼 업로드 옵션도 제공하되, 1차 구현은 직접 그리기 중심으로 간소화 가능
   - 캔버스:
     - A4 비율에 가까운 흰 캔버스
     - 모바일에서도 손가락 입력 가능

3. 사후 질문(PDI)
   - 그림 제출 후 고정 질문을 표시한다.
   - 학생의 설명이 해석에서 가장 중요한 보정 자료이므로 답변을 필수로 저장한다.

4. 분석 및 저장
   - `pitr_tests` 컬렉션에 그림, 답변, 분석 결과, 학생 정보, 날짜를 저장한다.
   - API 키가 없거나 AI 분석 실패 시에도 그림과 답변은 저장하고 기본 결과 보고서를 제공한다.

5. 학생용 결과 보고서
   - 학생에게는 “너의 마음이 이런 모습일 수 있어” 수준의 부드러운 언어로 제공한다.
   - 위험도, 병리, 진단 표현은 사용하지 않는다.

### 고정 PDI 질문안

| id | 질문 | 반영 관점 |
|---|---|---|
| q1 | 그림 속 사람은 누구인가요? 나와 비슷한 점이 있나요? | 인물과 자아상 연결 |
| q2 | 비는 얼마나 세게 내리고 있나요? | 지각된 스트레스 강도 |
| q3 | 그림 속 사람은 지금 어떤 기분인가요? | 정서 상태 |
| q4 | 비를 막아주는 것이 있나요? 있다면 무엇인가요? | 직접/간접 보호물, 대처 자원 |
| q5 | 이 사람에게 지금 가장 필요한 것은 무엇인가요? | 지원 욕구 |
| q6 | 비가 그친 뒤에는 무엇을 하고 싶나요? | 회복 기대, 미래 조망 |

AI 추가 질문은 1차 구현에서는 선택 사항으로 둔다. 초등학생 검사에서는 질문이 길어지면 피로도가 커지므로, 우선 고정 PDI 품질을 안정화한 뒤 추가하는 것이 좋다.

---

## 3. 보고서 설계

### 학생용 보고서

목표: 학생이 자신의 감정과 대처 자원을 부드럽게 이해하도록 돕는다.

구성:

1. 오늘의 그림 요약
   - 비, 사람, 보호물, 표정 등 관찰 가능한 요소를 쉬운 말로 요약한다.

2. 지금 마음의 날씨
   - 스트레스라는 표현보다 `마음에 비가 오는 순간`, `조금 힘이 드는 일`처럼 학생 친화적 언어 사용.
   - 상/중/하 등급을 직접 드러내기보다 `잔잔한 비`, `조금 굵은 비`, `세찬 비` 같은 은유적 단계로 표현.

3. 나를 지켜주는 힘
   - 우산, 비옷, 건물, 친구, 생각, 기다림 등 직접/간접 대처 자원을 긍정적으로 설명.
   - 보호물이 없더라도 “도움이 필요할 때 말해도 괜찮다”는 메시지로 연결.

4. 나에게 해주고 싶은 말
   - 학생을 격려하는 짧은 편지 형식.

5. 다음에 해볼 작은 행동
   - 교실/가정에서 할 수 있는 1~3개의 구체적 행동.
   - 예: 믿을 수 있는 어른에게 말하기, 잠깐 쉬기, 기분을 그림/글로 적기.

주의:

- `불안`, `위축`, `회피`, `스트레스 누적` 같은 해석 용어는 학생용 보고서에서 직접적으로 쓰지 않는다.
- “너는 ~한 아이야”가 아니라 “그림에서는 ~처럼 보일 수 있어”로 표현한다.

### 교사용 보고서

목표: 담임교사와 상담 담당자가 학생을 이해하고 대화할 수 있는 관찰 자료를 제공한다.

구성:

1. 기본 정보
   - 학생, 학년/반/번호, 검사일, 검사명, 실시 방식

2. 그림 및 PDI 답변
   - 학생 그림 원본 표시
   - PDI 질문/답변 전체 표시
   - 여러 해석보다 학생 자신의 설명을 우선 참고하도록 안내

3. PITR 관찰 요약
   - 비: 양, 굵기, 방향, 인물과의 접촉
   - 보호물: 우산, 우비, 장화, 나무, 처마, 건물 등 유무와 적절성
   - 인물 표현: 크기, 위치, 표정, 얼굴 노출, 전신 여부, 선의 질
   - 부가 스트레스 표현: 구름, 번개, 웅덩이, 바람 등

4. 정성 해석
   - 스트레스 지각
   - 대처 자원과 활용
   - 정서 표현과 자기상
   - 회복 기대와 지원 욕구

5. 상담/지도 제안
   - 대화 시작 질문
   - 교실 관찰 포인트
   - 즉시 지원이 필요한 신호
   - 가정/상담 연계 제안

6. 해석 유의사항
   - PITR은 표준화 수준이 제한적인 투사적 검사다.
   - 그림 단독으로 진단하지 않는다.
   - 아동의 발달 수준, 문화적 맥락, PDI 답변, 평소 관찰을 함께 본다.
   - 번개나 강한 비가 반드시 부정 의미는 아니며 학생의 설명을 우선한다.

### 교사용 정량 지표의 사용 범위

Lack의 PITR 척도 구조는 보고서 내부 분석 프레임으로 참고하되, 초등학생 웹앱에서는 정량 점수를 전면에 내세우지 않는다.

권장:

- 내부적으로 `stressIndicators`, `resourceIndicators`, `copingBalance` 같은 구조화 필드를 저장한다.
- 교사용 보고서에는 점수보다 `관찰됨 / 일부 관찰됨 / 두드러짐` 수준으로 표시한다.
- `대처능력지수 = 자원 총점 - 스트레스 총점`은 1차 구현에서 사용자에게 직접 표시하지 않는다.

---

## 4. 데이터 모델

Firestore 컬렉션: `pitr_tests`

```js
{
  testType: 'pitr',
  student: {
    school,
    grade,
    class,
    number,
    name
  },
  drawing: {
    pitr: 'data:image/png;base64,...',
    canvasMeta: {
      width,
      height,
      aspectRatio
    }
  },
  responses: {
    q1: { question, answer },
    q2: { question, answer }
  },
  analysis: {
    studentReport,
    teacherReport,
    observations,
    riskSignals,
    generatedAt,
    model
  },
  date: 'YYYY-MM-DD',
  createdAt,
  completedAt,
  shared: true
}
```

분석 구조 권장:

```js
{
  studentReport: {
    title,
    weatherSummary,
    strengths,
    encouragement,
    nextSteps
  },
  teacherReport: {
    summary,
    stressObservation,
    resourceObservation,
    selfImageObservation,
    pdiReflection,
    conversationStarters,
    supportPlan,
    cautions
  },
  observations: {
    rain: { amount, direction, contactWithPerson },
    protection: { direct, indirect, adequacy },
    person: { size, placement, face, expression, fullBody, strokeQuality },
    additionalStressors: { clouds, lightning, puddles, wind }
  },
  riskSignals: {
    level: 'low' | 'medium' | 'attention',
    reasons: []
  }
}
```

---

## 5. 구현 작업 목록

### Phase 1: 기초 등록과 화면 뼈대

- `src/data/collections.js`
  - `pitr` 항목 추가
  - HTP 뒤에 배치
  - 컬렉션은 `pitr_tests`, 학교 필드는 `student.school`, 날짜는 `date || createdAt`

- `index.html`
  - `<div id="pitr-module" class="module-screen hidden" data-react-owned="pitr-module"></div>` 추가

- `src/data/index.js`
  - PITR 모듈 셸 mount 등록

- `src/ui/pitr-module/`
  - `PitrModuleShell.jsx`
  - `mount.js`
  - `pitr-module.css`

- `app.js`
  - `openModule('pitr')` 분기 추가
  - 단, 가능하면 새 모듈 로직은 `src/ui/pitr-module`에서 관리하고 `window.initPitrView` 의존을 최소화한다.

- `lang/translations.js`
  - `modules.pitr.*`
  - `pitr.intro.*`, `pitr.drawing.*`, `pitr.questions.*`, `pitr.result.*`

### Phase 2: 캔버스와 검사 진행

- `src/ui/drawing-canvas/` 또는 `src/ui/pitr-module/PitrCanvas.jsx`
  - 포인터 이벤트 기반 그리기
  - undo/clear/eraser/brush size
  - PNG dataURL export

- PITR 상태 관리
  - intro → drawing → questions → saving → result
  - 중간 이탈 시 확인 또는 대시보드 복귀
  - 빈 그림 저장 방지
  - 질문 미응답 방지

### Phase 3: 저장/조회 리포지토리

- `src/data/pitr-repository.js`
  - `savePitrTest`
  - `fetchPitrTest`
  - `queryPitrTestsByStudent`
  - `queryPitrTestsByClass`

- `src/data/test-results-repository.js`
  - `pitr` 타입 매핑 추가

- `src/data/student-records.js`
  - 학생 기록 요약 대상에 PITR 추가

- `src/data/student-records-repository.js`
  - 학생별 PITR 검사 기록 조회 추가

### Phase 4: AI 분석과 fallback

- `src/data/pitr-analysis.js`
  - PDI 답변과 그림 관찰을 기반으로 기본 fallback 보고서 생성
  - AI 실패 시에도 학생용/교사용 보고서가 생성되도록 한다.

- Gemini 프롬프트
  - 학생용과 교사용 출력 필드를 분리
  - 진단 금지, 단정 금지, 초등학생 발달 수준 고려, PDI 우선 반영을 시스템 지침에 명시
  - JSON 파싱 실패 시 fallback 사용

### Phase 5: 학생용 결과 보고서

- `src/ui/pitr-result/PitrResultView.jsx`
  - 학생 친화적 결과 화면
  - 그림 미리보기
  - 마음의 날씨 요약
  - 나를 지켜주는 힘
  - 격려 문장
  - 작은 실천 제안

- `student-dashboard.js`
  - `viewTestResult('pitr')` 또는 해당 분기 추가
  - 프로필 검사 기록 탭에서 PITR 결과보기 연결

- `src/ui/student-profile/StudentProfileShell.jsx`
  - 검사 기록 영역에 PITR 섹션 추가
  - 활동 통계에 PITR 카운트 추가 여부 결정

### Phase 6: 교사용 보고서

- `src/ui/teacher-pitr-report/PitrTeacherReportView.jsx`
  - 인쇄 가능한 보고서 레이아웃
  - HTP 교사용 보고서의 시각적 톤과 맞추되 PITR 전용 섹션 구성

- `teacher/t-students-detail.js`
  - 학생 상세 검사 기록에 PITR 결과보기 추가
  - `fetchTestResult('pitr')` 경로 연결

- `src/ui/teacher-tests/TeacherTestsView.jsx`
  - 요약 카드 `PITR 완료` 추가
  - 학급 검사 현황 테이블에 PITR 열 추가
  - 결과보기/생성 버튼 연결

- 교사용 보고서 생성 함수
  - `generatePitrTeacherReport(testId)`
  - `viewPitrTeacherReport(testId)`
  - `printPitrTeacherReport()`

### Phase 7: 성장/관리/정리 통합

- `teacher/t-growth-trend.js`
  - 레지스트리 기반 조회가 부족하면 PITR fetcher 추가

- `teacher/t-teacher-management.js`
  - 이미 `pitr_tests` 삭제/집계 후보가 일부 반영되어 있으므로 실제 저장 스키마와 맞는지 확인

- 학생 삭제/학급 삭제
  - `pitr_tests`가 학생 삭제 시 함께 정리되는지 확인

---

## 6. 화면/디자인 방향

### 학생 PITR 모듈

- HTP와 같은 “그림 검사” 계열임을 유지하되, 비/우산/회복의 테마를 사용한다.
- 첫 화면은 과도한 설명 카드보다 곧바로 시작 가능한 검사 화면 중심으로 구성한다.
- 주요 문구는 짧게:
  - `비 오는 장면 속 사람을 그려볼까요?`
  - `그림 실력은 중요하지 않아요. 떠오르는 장면을 편하게 표현해요.`

### 학생 결과

- 비주얼 톤:
  - 차분한 하늘색/청록색 + 따뜻한 노란 포인트
  - 어둡고 우울한 비 이미지는 피한다.
- 결과 표현:
  - `마음의 날씨`
  - `나를 지켜주는 것`
  - `도움을 청해도 괜찮은 순간`

### 교사용 보고서

- HTP 보고서처럼 인쇄 가능한 구조를 유지한다.
- 상단에 해석 유의사항을 명확히 둔다.
- 그림 원본과 답변은 교사가 가장 먼저 확인할 수 있게 배치한다.
- AI 해석은 관찰 근거와 지도 제안을 분리한다.

---

## 7. 테스트 계획

### 단위 테스트

- `tests/data/collections.test.js` 또는 기존 레지스트리 테스트
  - `pitr` 레지스트리 항목 확인
  - 학생 카드 생성 확인

- `tests/data/pitr-analysis.test.js`
  - fallback 학생 보고서 생성
  - fallback 교사용 보고서 생성
  - 진단적 표현 미포함 확인

- `tests/data/test-results-repository.test.js`
  - `pitr` fetch/delete/query 매핑 확인

### UI 테스트

- `tests/ui/pitr-module.rtl.test.jsx`
  - intro → drawing → questions 흐름
  - 빈 그림 제출 방지
  - 필수 질문 미응답 방지

- `tests/ui/pitr-result.rtl.test.jsx`
  - 학생 보고서 주요 섹션 렌더

- `tests/ui/teacher-pitr-report.rtl.test.jsx`
  - 교사용 보고서 주요 섹션 렌더
  - PDI 답변 표시

- `tests/ui/teacher-tests-view.rtl.test.jsx`
  - PITR 완료/미완료 상태 표시

### 수동 스모크

1. 학생 로그인
2. 대시보드에서 PITR 카드 확인
3. 그림 작성
4. PDI 답변 입력
5. 결과 보고서 확인
6. 프로필 검사 기록에서 다시 열기
7. 교사 로그인
8. 검사 결과 화면에서 PITR 완료 상태 확인
9. 학생 상세에서 PITR 교사용 보고서 확인
10. 인쇄 버튼 동작 확인

검증 명령:

```bash
node tools/check-syntax.mjs
npx vitest run
npm run build
```

---

## 8. 리스크와 결정 사항

### 리스크

- HTP 코드를 직접 복사하면 전역 상태와 DOM id 충돌 위험이 크다.
- 학생 프로필 검사 기록은 현재 고정 섹션 구조라 PITR 추가 시 레이아웃 조정이 필요하다.
- 교사용 검사 현황 테이블은 열이 이미 많아 PITR 열 추가 시 가로 폭 문제가 생길 수 있다.
- AI가 그림을 과도하게 단정 해석할 수 있으므로 프롬프트와 fallback 문구에서 안전장치가 필요하다.

### 결정 필요

1. 학생 카드 이름
   - 권장: `빗속의 나`
   - 대안: `빗속의 사람`, `비 오는 날 그림`

2. 학생용 보고서에서 스트레스 단계를 표시할지
   - 권장: 직접 점수/등급 대신 `마음의 날씨` 은유 사용

3. AI 추가 질문을 1차에 포함할지
   - 권장: 1차는 고정 PDI 6문항만 구현, AI 추가 질문은 후속

4. 교사용 검사 현황 테이블 배치
   - 권장: HTP 옆에 PITR 열을 추가하되, 테이블이 지나치게 넓어지면 “그림검사” 묶음 탭 또는 상세 버튼 구조로 전환

---

## 9. 1차 구현 완료 기준

- 학생 대시보드에 PITR 카드가 표시된다.
- 학생이 PITR 검사를 완료하고 `pitr_tests`에 저장할 수 있다.
- 학생용 결과 보고서가 검사 직후와 검사 기록에서 모두 열린다.
- 교사가 PITR 완료 여부를 확인할 수 있다.
- 교사가 학생별 PITR 교사용 보고서를 볼 수 있다.
- 보고서는 진단이 아닌 관찰/대화/지원 제안 중심으로 작성된다.
- AI 분석 실패 시에도 fallback 보고서가 제공된다.
- `check-syntax`, `vitest`, `build`가 통과한다.
