# 감정 학습하기 — 확인 퀴즈 + 학습 완료 기록 설계

작성일: 2026-06-16
상태: 초안(검토 대기)
관련: 단계 A "감정 학습 기능 마무리"의 선택 항목(범위 brainstorm 확정).
선행: [감정 어휘 학습 설계](2026-06-15-emotion-vocabulary-learning-design.md), [다음 단계 로드맵](2026-06-16-next-stages-roadmap.md)

## 1. 배경 / 목표

- 현재 "감정 학습하기"(React island, `src/ui/emotion-learning/`)는 다음 단계 감정 카드를
  **보여주기만** 한다. 완료 표시도, 확인 활동도 없다.
- 목표(brainstorm 확정 = "C: 둘 다"):
  1. **학생 경험** — 카드를 본 뒤 가벼운 확인 퀴즈로 끝맺고, 통과하면 축하/완료 표시.
  2. **교사 현황 파악** — 어느 학생이 이번 단계 학습을 마쳤는지 교사가 확인(운영 Firebase 기록).
- 부수 목표: 리액트 island를 한 단계 더 키우는 점진 도입 사례.

## 2. 절대 제약 (ROADMAP 준수)

- 기존 동작 불변. 감정 카탈로그(이름·`category`·`coreOf`)·`classSettings`·기존 검사 컬렉션은 건드리지 않는다.
- 운영 중 + 같은 Firebase. 새 쓰기는 **새 컬렉션**으로 격리하고, 되돌릴 수 있게 작게 커밋.
- 학생 식별·문서 id 정규화·Firestore 접근은 **기존 패턴 재사용**(`class-emotion-level.js` 클래식 래퍼 +
  `src/data` 순수 로직, `currentUser.number`/`school`/`grade`/`class`/`name`).

## 3. 학생 흐름 (React island 확장 — `EmotionLearning.jsx`)

세 단계 뷰를 island 내부 상태로 전환한다(라우팅·외부 의존 없음):

1. **둘러보기(browse)** — 지금의 카드 그리드. 하단에 **「퀴즈 풀기」** 버튼 추가.
2. **퀴즈(quiz)** — 5문항 고정, 한 문항씩. 상황 문장을 보여주고 "이럴 때 드는 마음은?" →
   보기 4개 중 1개 선택 → 다음. 진행 표시(예: 3/5).
3. **결과(result)**
   - **정답률 80% 이상(5문항 기준 4/5)** → 🎉 "이번 단계 감정을 다 배웠어요!" + 완료 기록 저장.
   - **미달** → "조금 더 살펴보고 다시 풀어볼까요?" + 「다시 풀기」/「카드 다시 보기」. **저장 안 함.**

- 이미 이번 단계를 통과한 학생이 다시 들어오면 browse 화면 상단에 "이 단계를 다 배웠어요 ✓" 배지 +
  「다시 풀기」. (통과 여부는 마운트 시 `opts.completedLevel`로 전달 — §5 참조.)
- 최고 단계(복습 모드)도 동일하게 퀴즈 가능(출제 풀만 다름, §4).

## 4. 퀴즈 생성 규칙 (순수 함수, TDD 대상)

- **출제 대상 풀(askable emotions)**
  - 학습 모드: `nextLevelEmotions(level)`(새 감정 2~3개) **+ 각 감정의 `coreOf` 핵심 감정**.
    (이미 아는 앵커를 함께 출제해 연결을 강화하고 5문항 분량을 확보.)
  - 복습 모드(level = MAX_LEVEL, 새 감정 0개): `emotionsForLevel(MAX_LEVEL)` 전체.
- **문항 구성(5문항 고정)**
  - 각 문항: 대상 감정 1개를 골라 그 감정의 `EMOTION_CONTENT.examples` 중 한 상황을 **문제**로,
    정답 = 그 감정. 같은 감정이 여러 번 정답이 될 수 있으나 가능하면 대상 풀을 고르게 순회.
  - **보기 4개** = 정답 1 + 오답 3. 오답은 `emotionsForLevel(level)`(= 학생이 이미 배운 감정)에서
    정답을 제외하고 추출(친숙한 이름으로 변별). 보기가 4개에 못 미치면 있는 만큼.
  - `examples`가 없는 감정은 출제 대상에서 제외(폴백).
- **분량 부족 시**: 사용 가능한 (감정×상황) 조합이 5개 미만이면 있는 만큼만 출제(상황 중복 허용 안 함).
  통과 기준은 항상 **정답률 80% 이상**(`correct / total >= 0.8`).
- **셔플**: 문항 순서·보기 순서는 매 시도 랜덤. 테스트는 시드(또는 주입 가능한 셔플 함수)로 결정화.

## 5. 데이터 모델

### 5.1 새 컬렉션 `emotionLearningProgress`
- 검사 컬렉션 계열·`classSettings`와 **분리**(목적·접근 패턴이 다름).
- **문서 id**: `${school}_${grade}_${class}_${number}_L{level}` — `classSettingsDocId`와 동일한
  정규화(`[^a-zA-Z0-9가-힣]` 제거)를 거친 학생키 + `_L` + 단계. 같은 단계 재통과 시 **덮어쓰기(merge)**.
- **필드**:
  ```
  {
    school, grade, class,        // 학급 식별(교사 조회 키)
    studentNumber,               // currentUser.number
    studentName,                 // currentUser.name
    level,                       // 통과한 단계(1~8)
    quizTotal, quizCorrect,      // 이번(최근) 통과 시 점수
    passed: true,                // 통과한 것만 저장하므로 항상 true
    completedAt, updatedAt       // ISO 문자열
  }
  ```
- **쓰기 정책**: **정답률 80% 이상으로 통과했을 때만** 1건 기록. 미달 시도는 클라이언트에서 재시도만
  유도(쓰기 없음) → 운영 Firebase 부담·문서 수·복잡도 최소. (틀린 시도 분석은 §7 범위 밖.)

### 5.2 접근 계층 (기존 패턴 재사용)
- **순수 로직** → `src/data/`(예: `emotion-learning-progress.js`):
  - `progressDocId(school, grade, cls, number, level)`
  - `buildProgressPayload({...})`
  - `summarizeClassProgress(docs, level)` → `{ completed: N, names: [...] }`
  - `bestCompletedLevel(studentDocs)` → `{ level, quizCorrect, quizTotal } | null`
- **Firestore 래퍼(클래식 `<script>`)** → 루트 `emotion-learning-progress.js`, `window.*` 노출:
  - `window.saveEmotionLearningProgress(payload)` — `setDoc(merge)`.
  - `window.getStudentEmotionLearningProgress(school, grade, cls, number)` — 학생 본인 전 단계 조회.
  - `window.getClassEmotionLearningProgress(school, grade, cls)` — 학급 전체(교사용) 조회.
  - 실패 시 graceful(콘솔 경고 + 빈 결과/무저장). `window.doc/getDoc/getDocs/setDoc/query/where` 사용.
- React island은 `window.save…`만 호출(Firestore 직접 접근 안 함). 클래식↔ESM 경계는 기존 island과 동일.

## 6. 교사 화면

### 6.1 설정 "감정 단계 관리" (학급 요약)
- 현재 학급 단계 L 표시 옆/아래에 **"이번 단계 학습 완료: N / 전체"**.
  - N = `emotionLearningProgress`에서 (해당 학급, level == L) 문서 수.
  - 전체 = 해당 학급 학생 수(교사 화면이 이미 보유한 학급 명단 재사용; 없으면 N만 표시).
  - 펼치기 시 완료 학생 **이름 목록**(brainstorm 확인됨).
- 진급(▲) 판단에 직접 도움. 화면 1곳(`teacher/t-main.js`의 단계 관리 렌더)만 보강.

### 6.2 학생 상세 (개별)
- "감정 학습: 최고 완료 **X단계** (최근 퀴즈 **4/5**)" 한 줄.
  - 그 학생의 `emotionLearningProgress` 문서들 중 passed 최고 level(`bestCompletedLevel`).
  - 기록 없으면 "아직 학습 기록 없음".

## 7. 범위 밖 (YAGNI)

- 틀린 시도 기록·오답 분석·문항별 통계.
- 문항 난이도 조절, 학습 시간 측정.
- 배지/포인트/랭킹 등 게이미피케이션.
- 교사가 퀴즈 문항/통과 기준을 편집하는 UI.

## 8. 검증 / 리스크

- **순수 함수 TDD**: 퀴즈 빌더(분량·보기 구성·폴백)·채점/통과 판정(80%)·문서 id/payload·교사 집계.
- `node tools/check-syntax.mjs`(클래식 래퍼) + `npx vitest run` + 프리뷰에서 학생 흐름·교사 화면 렌더 확인.
- 🔴 **게이트(사용자 몫, 단계 진행 전 필수)**:
  - `emotionLearningProgress` **Firestore 보안 규칙 추가** — 학생=자기 학급 문서 쓰기, 교사=자기 학급 읽기.
  - **더미 학급으로 쓰기/조회 실증** 후 `dist/` 배포.
  - 보안 규칙 없이는 저장이 실패하므로, 저장 실패 시 학생 화면은 graceful(축하는 표시하되 경고 로그).
