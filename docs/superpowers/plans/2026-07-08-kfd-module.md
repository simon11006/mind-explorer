# 가족동적화(KFD) 검사 모듈 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 학생이 "가족이 무언가를 하고 있는 모습"을 흑백으로 그리고, AI가 KFD 5영역 해석 프레임으로 분석해 학생용 따뜻한 피드백과 교사용 전문 리포트를 제공하는 새 검사 모듈을 추가한다.

**Architecture:** 기존 HTP(마음 그림여행) 검사의 UX 흐름(안내→그리기→질문→완료→결과)을 그대로 미러링하되, 코드는 전부 React/ESM 신규 파일로 작성한다(클래식 래칫 준수 — 클래식 파일에 코드 추가 절대 금지). 검사 레지스트리(`src/data/collections.js`)에 항목 1개를 추가하면 학생 대시보드 카드가 자동 생성되는 기존 설계를 활용한다. Firestore `kfd_tests` 컬렉션은 `htp_tests` 스키마를 준용한다.

**Tech Stack:** React 18(createRoot), Firestore(window.* 브릿지), Gemini 2.5 Flash(vision), Vitest, 기존 i18n(`lang/translations.js`).

---

## ⚠️ 절대 제약 (모든 Task에 적용)

1. **클래식 래칫**: `src/ui/*-classic/*`, `relationship-report.js` 등 클래식 파일에 코드 추가 금지. 신규 코드는 전부 `src/ui/kfd-*`, `src/data/kfd-*`에.
2. **흑백(무채색) 전제**: KFD 표준 실시법 자체가 연필(무채색) 검사다.
   - 캔버스: 펜 색상은 검정(`#000000`) 고정. 색상 선택 UI를 만들지 않는다.
   - 사진 업로드: 저장 전 캔버스에서 **그레이스케일로 변환**한 dataURL만 저장한다(색이 있는 사진이 들어와도 무채색으로 정규화).
   - AI 프롬프트: **색채 해석 금지**를 명시한다(아래 프롬프트 전문 참조).
3. **CSS**: 신규 `css/34-kfd-module.css`에 `!important` **0개**. 명시도는 `#kfd-module` ID 스코프로 해결.
4. **커밋 단위**: Task마다 1커밋(+ 문서 갱신 별도). 매 커밋 전 `node tools/check-syntax.mjs && npx.cmd vitest run` 통과 필수. Task 12에서 `npm.cmd run build` + 라이브 확인.
5. **운영 중 앱**: 기존 화면·기능의 동작을 절대 바꾸지 않는다. 기존 파일 수정은 "추가"만(열 추가, 레지스트리 항목 추가 등).

---

## 파일 구조

| 파일 | 책임 |
|------|------|
| Modify `src/data/collections.js` | 레지스트리에 kfd 항목 추가(카드 자동 생성) |
| Modify `src/data/test-results-repository.js` | `TEST_RESULT_COLLECTIONS`에 `kfd: 'kfd_tests'` 추가 |
| Modify `index.html` | ① `#kfd-module` module-screen div ② 정적 모듈 카드 ③ CSS link ④ mount 스크립트 |
| Create `src/data/kfd-prompts.js` | AI 프롬프트 빌더 3종(질문생성/학생분석/교사분석) — 순수함수 |
| Create `src/data/kfd-result-helpers.js` | AI JSON 응답 파싱·검증·폴백 |
| Create `src/data/kfd-repository.js` | kfd_tests 저장/조회 (test-results-repository 위임) |
| Create `src/ui/kfd-module/useKfdFlow.js` | 5화면 상태머신 훅 |
| Create `src/ui/kfd-module/KfdCanvas.jsx` | 흑백 전용 캔버스(펜/지우개/굵기) + 그레이스케일 업로드 |
| Create `src/ui/kfd-module/KfdModuleShell.jsx` | 5화면(intro/drawing/questions/complete/result) 컴포지션 |
| Create `src/ui/kfd-module/kfd-flow-logic.js` | 화면 전환·답변 수집·AI 호출 오케스트레이션(비 React 순수 로직, 테스트 대상) |
| Create `src/ui/kfd-module/mount.js` | createRoot 마운트(HTP mount.js 패턴 복사) |
| Create `src/ui/kfd-result/KfdResultView.jsx` | 학생용 결과 화면 |
| Create `src/ui/teacher-kfd/kfd-teacher-analysis.js` | 교사용 심층 분석 트리거·파싱 |
| Create `src/ui/teacher-kfd/KfdDetailReport.jsx` | 교사용 상세 리포트 모달 |
| Modify `src/ui/teacher-tests/TeacherTestsView.jsx` | KFD 열(검사 상태/리포트 버튼) 추가 |
| Create `css/34-kfd-module.css` | KFD 모듈 스타일(!important 0) |
| Modify `lang/translations.js` | `modules.kfd.*`, `kfd.*` 키 추가(ko/en) |
| Test `tests/data/kfd-prompts.test.js` 등 | 각 데이터 모듈 단위 테스트 |

---

## §A. AI 분석 설계 (핵심 — 프롬프트 전문)

### A-0. 공통 원칙

- **KFD 5영역 해석 프레임**(Burns & Kaufman, 1970)을 프롬프트에 내장한다:
  ① 인물상의 행위(각자 무엇을 하는가) ② 양식(구분선·포위·가장자리 등 심리적 거리)
  ③ 상징(그림 속 사물) ④ 역동성(그린 순서·크기·거리·생략) ⑤ 인물상의 특징(표정·신체부위 생략·지움).
- **투사검사 = 가설, 진단 아님**: 모든 해석은 "~일 수 있음", "~을 관찰해볼 수 있음" 수준. 단정("이 학생은 우울함") 절대 금지.
- **가족 형태 중립**: 지시문·질문·해석 모두 "함께 사는 가족" 기준. 한부모·조손·다문화 가정을 결핍으로 서술하는 표현 금지. 그림에 인물이 적다는 이유로 문제로 단정하지 않는다.
- **흑백 전제**: 색채 심리 해석 금지. 관찰 가능한 조형 요소는 선의 강약·음영·크기·위치·생략만.
- **위험 신호 처리**: 학대·방임 등이 의심되는 표현이 그림/답변에 있으면 학생용 결과에는 절대 노출하지 않고, 교사용 리포트의 `safetyNote` 필드에만 "전문기관(Wee센터·아동보호전문기관) 상담 연계를 권고합니다" 수준으로 기재. AI가 확정적 표현("학대 흔적")을 쓰지 않도록 프롬프트에 명시.

### A-1. 고정 사후질문(PDI) 4문항 — AI 아닌 상수

KFD 표준 절차의 사후질문을 아이 눈높이로 번안. `src/data/kfd-prompts.js`의 `KFD_FIXED_QUESTIONS`로 정의:

```js
export const KFD_FIXED_QUESTIONS = [
  { id: 'who-what', text: '그림 속 사람들은 각각 누구야? 그리고 지금 무엇을 하고 있어?' },        // ① 행위 + 인물 식별
  { id: 'first-drawn', text: '그림에서 제일 먼저 그린 사람은 누구야? 왜 그 사람을 먼저 그렸어?' }, // ④ 역동성(순서)
  { id: 'feelings', text: '그림 속 사람들은 지금 어떤 기분일 것 같아? 나는 어떤 기분이야?' },      // ⑤ 정서
  { id: 'omitted', text: '혹시 그리고 싶었는데 못 그리거나 빠뜨린 사람(또는 동물)이 있어?' },      // ④ 생략
];
```

### A-2. 그림 기반 맞춤 질문 생성 프롬프트 — `buildKfdQuestionPrompt()`

Gemini vision에 그림(그레이스케일 dataURL)을 주고 **추가 질문 2개**를 생성. HTP의 `generateGeminiQuestions()`와 동일한 호출 패턴(`AppState.apiKey`, gemini-2.5-flash, inline_data).

```
당신은 초등학생 대상 동적가족화(KFD) 검사를 돕는 따뜻한 상담 보조자입니다.
첨부된 그림은 초등학생이 "함께 사는 가족이 무언가를 하고 있는 모습"을 그린 흑백 그림입니다.

이 그림을 보고, 아이의 가족 인식을 더 잘 이해하기 위한 추가 질문을 정확히 2개 만들어 주세요.

[질문 작성 규칙]
1. 초등학생이 이해할 수 있는 짧고 친근한 반말 문장으로 쓰세요. (예: "~해?", "~야?")
2. 그림에 실제로 보이는 것(인물의 위치, 행동, 사물, 표정)에 근거한 구체적 질문만 만드세요.
3. 다음 KFD 해석 영역 중 그림에서 눈에 띄는 것을 우선 질문하세요:
   - 인물들 사이의 거리가 멀거나 선/사물로 나뉘어 있으면 → 그 배치에 대해
   - 특정 인물이 유난히 크거나 작으면 → 그 인물에 대해
   - 인물들이 함께 활동하는지 따로 활동하는지 → 그 활동에 대해
   - 눈에 띄는 사물(공, 탁자, TV 등)이 있으면 → 그 사물의 의미에 대해
4. 금지 사항:
   - 색에 대한 질문 금지 (흑백 그림임)
   - 가족 구성을 단정하는 질문 금지 (예: "아빠는 어디 있어?" 금지 — 그림에 없는 가족을 전제하지 말 것)
   - 아이가 불안·죄책감을 느낄 수 있는 질문 금지 (예: "왜 엄마랑 떨어져 있어?"처럼 추궁하는 톤 금지)
   - 그림 실력 평가 금지

[출력 형식 — JSON만, 다른 텍스트 없이]
{"questions": ["질문1", "질문2"]}
```

응답 파싱 실패/API 키 없음 시 **폴백 고정질문 2개**(색·가족형태 중립):
`'가족이랑 같이 하면 제일 즐거운 일은 뭐야?'`, `'그림 속 장면은 언제, 어디에서 일어나는 일이야?'`

### A-3. 학생용 분석 프롬프트 — `buildKfdStudentAnalysisPrompt(qa)`

입력: 그림(이미지) + 고정 4문항 + 맞춤 2문항의 질문·답변 쌍. 출력: **아이에게 보여줄 따뜻한 피드백**. 해석 프레임은 내부 참고용이고, 출력 언어는 완전히 아이 눈높이.

```
당신은 초등학생의 마음을 따뜻하게 읽어주는 마음탐험대의 AI 친구입니다.
첨부된 흑백 그림은 학생이 "함께 사는 가족이 무언가를 하고 있는 모습"을 그린 것이고,
아래는 그림에 대한 학생의 답변입니다.

[학생 답변]
{qa를 "Q: ...\nA: ..." 형식으로 나열}

내부적으로는 동적가족화(KFD)의 5개 관찰 영역(인물의 행위, 인물 간 배치와 거리,
그림 속 사물, 그린 순서와 크기, 표정과 생략)을 참고하되,
학생에게 보여줄 결과는 아래 규칙을 반드시 지키세요.

[결과 작성 규칙]
1. 반말로, 다정한 탐험대 친구의 말투로 쓰세요.
2. 절대 금지: 진단·평가 언어("불안해 보여", "문제가 있어" 등), 가족 형태에 대한 언급
   ("아빠가 없구나" 등), 색 이야기, 그림 실력 평가, 다른 가족과의 비교.
3. 반드시 포함: (a) 그림과 답변에서 발견한 우리 가족만의 좋은 점 2가지 이상
   (b) 학생 자신의 마음에 대한 따뜻한 공감 한 가지
   (c) 가족과 함께 해보면 좋을 재미있는 활동 제안 1가지 (부담 없는 것: 보드게임, 산책 등)
4. 학생의 답변 내용을 최소 2번 직접 인용하며 반영하세요 (예: "네가 ~라고 말해줬는데").
5. 걱정되는 내용이 있어도 학생용 결과에는 절대 쓰지 마세요. 항상 긍정적이고 안전한 내용만.

[출력 형식 — JSON만]
{
  "greeting": "1~2문장 환영 인사",
  "familyStrengths": ["좋은 점1", "좋은 점2"],
  "heartMessage": "학생 마음에 대한 공감 2~3문장",
  "familyActivity": "가족 활동 제안 1~2문장",
  "cheerMessage": "마무리 응원 1문장"
}
```

### A-4. 교사용 심층 분석 프롬프트 — `buildKfdTeacherAnalysisPrompt(test)` ★가장 중요

입력: 그림 + 전체 Q&A + 학생 기본정보(학년만 — 이름은 프롬프트에 넣지 않는다).
출력: 5영역 구조화 분석. HTP 교사분석(`performAdvancedHTPAnalysis`)과 같은 흐름으로 `src/ui/teacher-kfd/kfd-teacher-analysis.js`에서 호출.

```
당신은 아동 미술심리검사(동적가족화, KFD)에 정통한 학교상담 전문가입니다.
첨부된 흑백 그림은 초등학교 {grade}학년 학생이 "함께 사는 가족이 무언가를 하고 있는 모습"을
그린 동적가족화이며, 아래는 검사 후 질문(PDI)에 대한 학생의 답변입니다.

[학생 답변]
{qa 나열}

Burns & Kaufman(1970)의 KFD 해석 체계에 따라 아래 5개 영역을 분석하세요.

[분석 시 반드시 지킬 원칙]
1. 투사검사는 가설 생성 도구입니다. 모든 해석은 "~일 가능성", "~을 시사할 수 있음"으로
   표현하고, 확정 진단("우울증이 있음", "학대 피해")은 절대 쓰지 마세요.
2. 이 그림은 흑백입니다. 색채 해석은 하지 마세요. 관찰 가능한 조형 요소는
   선의 강약(필압 추정), 음영, 크기, 위치, 생략, 지운 흔적만입니다.
3. 가족 형태(한부모·조손 등)를 결핍이나 문제로 서술하지 마세요. 그림에 그려진
   가족 구성 자체를 판단하지 말고, 그려진 관계의 질에 집중하세요.
4. 각 영역에서 "관찰된 사실"과 "가능한 해석"을 명확히 분리하세요.
5. 학생 답변(PDI)과 그림이 일치하는지/불일치하는지를 근거로 활용하세요.

[5개 분석 영역]
① 인물상의 행위: 각 인물이 무엇을 하고 있는가? 가족이 함께 상호작용하는 활동인가,
   각자 분리된 활동인가? 학생 자신은 어떤 역할로 그려졌는가?
② 양식: 인물들 사이에 구분선·벽·사물 배치로 심리적 구획이 있는가?
   특정 인물이 포위(책상, TV 등으로 둘러싸임)되어 있는가? 인물들이 종이 가장자리에
   몰려 있는가? (각각 심리적 거리감·회피의 가설적 지표)
③ 상징: 그림 속 사물(공=경쟁/질투 가설, 전등·다리미=애정/온정 욕구 가설,
   TV·책상=상호작용 회피 가설 등)이 있다면 관찰하되, 상징 해석은 특히 신중하게
   "참고 가설" 수준으로만 서술.
④ 역동성: 그린 순서(첫 인물=심리적 중요도 가설), 인물 크기 차이, 인물 간 물리적 거리,
   생략된 가족(PDI 4번 답변과 대조), 학생 자신과 각 가족 사이의 거리.
⑤ 인물상의 특징: 표정(무표정/웃음/생략), 신체 부위 생략(손=관계 맺기, 발=안정감 가설),
   지운 흔적, 뒷모습 인물.

[출력 형식 — JSON만, 다른 텍스트 없이]
{
  "summary": "3~4문장 종합 요약 (관찰 중심, 가설 언어)",
  "areas": {
    "actions":    { "observed": "관찰된 사실", "interpretation": "가능한 해석(가설)", "note": "교사 참고사항" },
    "styles":     { "observed": "...", "interpretation": "...", "note": "..." },
    "symbols":    { "observed": "...", "interpretation": "...", "note": "..." },
    "dynamics":   { "observed": "...", "interpretation": "...", "note": "..." },
    "figures":    { "observed": "...", "interpretation": "...", "note": "..." }
  },
  "strengths": ["학생·가족 관계의 강점 2~4개"],
  "attentionPoints": ["교사가 관찰해볼 점 0~3개 (가설 언어, 없으면 빈 배열)"],
  "homeConnection": ["가정 연계 제안 1~2개 (학부모에게 전달 가능한 중립적 표현)"],
  "riskLevel": "excellent|good|normal|attention|danger 중 하나",
  "safetyNote": "학대·방임 등 위험 신호가 의심될 때만 '전문기관 상담 연계 권고' 문구. 없으면 빈 문자열"
}

riskLevel 판정 기준:
- excellent/good: 가족 상호작용이 긍정적으로 표현되고 답변도 안정적
- normal: 특이 소견 없음 또는 해석이 갈리는 가벼운 관찰점 1~2개
- attention: 반복적인 분리·생략·부정적 답변 등 관찰점이 여러 영역에서 일관되게 나타남
- danger: 안전 우려(safetyNote 기재 사유)가 있을 때만
```

### A-5. 교사 리포트 화면 구성 (KfdDetailReport.jsx)

기존 HTP 상세 리포트와 같은 모달 패턴. 섹션:
1. 학생 그림(흑백 원본) + 검사일 + Q&A 전문(접기/펼치기)
2. 종합 요약 + riskLevel 배지(기존 `RISK_LEVEL_TEXT/COLOR` 재사용)
3. 5영역 분석 표: 영역명 | 관찰된 사실 | 가능한 해석 | 교사 참고 — **"관찰"과 "해석" 열을 시각적으로 분리**하는 것이 이 리포트의 핵심
4. 강점 / 관찰 포인트 / 가정 연계 제안
5. `safetyNote`가 있으면 최상단에 눈에 띄는(그러나 진단 아님을 명시한) 안내 박스
6. 하단 고정 고지문: "본 결과는 투사적 그림검사에 기반한 참고자료로, 진단이 아닙니다. 우려되는 점이 있다면 전문상담(Wee클래스/Wee센터)과 연계하시기 바랍니다."

---

## §B. 데이터 스키마 — `kfd_tests` (htp_tests 준용)

```js
{
  studentId, // AppState.currentUser.id
  studentInfo: { school, grade, class, number, name },
  date: 'YYYY-MM-DD',
  timestamp: ISO, createdAt: ISO, completedAt: ISO,   // htp_tests와 동일한 3중 호환 필드
  drawing: '<grayscale dataURL>',                      // HTP는 drawings{house,tree,person} 3장, KFD는 1장
  answers: [ { id, question, answer } ],               // 고정4 + 맞춤2 = 6개
  questionsAndAnswers: answers,                        // HTP 호환 별칭
  analysis: { /* A-3 학생용 JSON */ },
  teacherAnalysis: { /* A-4 교사용 JSON — 교사 리포트 생성 시 updateTestResult로 추가 */ },
  teacherReportGeneratedAt: ISO | null
}
```

---

## Task 1: 레지스트리 + 컬렉션 등록

**Files:**
- Modify: `src/data/collections.js` (배열 마지막에 추가)
- Modify: `src/data/test-results-repository.js:1-7`
- Modify: `index.html` (모듈 카드 + module-screen div)
- Test: `tests/data/registry-ui.test.js` (기존 테스트가 index.html 일치를 강제 — 수정 없이 통과해야 함)

- [ ] **Step 1: collections.js에 kfd 항목 추가** — 배열 마지막(relationship 뒤)에:

```js
{
  id: 'kfd',
  ui: { icon: '👨‍👩‍👧‍👦', i18nKey: 'kfd', screenId: 'kfd-module', title: '우리 가족 그림탐험', description: '가족 그림으로 마음 나누기' },
  collection: 'kfd_tests',
  getSchool: (doc) => doc.studentInfo && doc.studentInfo.school,
  getYMD: (doc) => firestoreToYMD(doc.date || doc.createdAt),
  getYM: (doc) => firestoreToYM(doc.date || doc.createdAt),
},
```

- [ ] **Step 2: test-results-repository.js에 컬렉션 추가** — `TEST_RESULT_COLLECTIONS`에 `kfd: 'kfd_tests',` 한 줄.

- [ ] **Step 3: index.html에 정적 카드 + 화면 컨테이너 추가**
  - `.modules-grid` 안 마지막 카드 뒤에 (`renderModuleCardsHTML` 출력과 정확히 같은 구조여야 registry-ui.test.js 통과):

```html
<div class="module-card" data-module="kfd">
    <div class="module-icon">👨‍👩‍👧‍👦</div>
    <h2 data-i18n="modules.kfd.title">우리 가족 그림탐험</h2>
    <p data-i18n="modules.kfd.description">가족 그림으로 마음 나누기</p>
</div>
```

  - `#personality-module` div 다음 줄에:

```html
<div id="kfd-module" class="module-screen hidden" data-react-owned="kfd-module"></div>
```

- [ ] **Step 4: 검증** — `npx.cmd vitest run tests/data/registry-ui.test.js tests/data/module-cards.test.js` PASS 확인. 실패하면 카드 마크업 공백/순서를 registry 출력과 맞춘다.

- [ ] **Step 5: 커밋** — `git commit -m "feat(kfd): register KFD test in collections registry and index.html"`

---

## Task 2: AI 프롬프트 빌더 (`src/data/kfd-prompts.js`)

**Files:**
- Create: `src/data/kfd-prompts.js`
- Test: `tests/data/kfd-prompts.test.js`

- [ ] **Step 1: 실패하는 테스트 작성** — 핵심 검증: 고정질문 4개, 프롬프트에 금지·필수 문구 포함 여부(흑백/색채 금지/JSON 형식/가설 언어).

```js
import { describe, it, expect } from 'vitest';
import {
  KFD_FIXED_QUESTIONS, KFD_FALLBACK_AI_QUESTIONS,
  buildKfdQuestionPrompt, buildKfdStudentAnalysisPrompt, buildKfdTeacherAnalysisPrompt,
} from '../../src/data/kfd-prompts.js';

describe('kfd-prompts', () => {
  it('고정 PDI 질문은 4개이고 id가 유일하다', () => {
    expect(KFD_FIXED_QUESTIONS).toHaveLength(4);
    expect(new Set(KFD_FIXED_QUESTIONS.map(q => q.id)).size).toBe(4);
  });
  it('폴백 AI 질문은 2개다', () => {
    expect(KFD_FALLBACK_AI_QUESTIONS).toHaveLength(2);
  });
  it('질문 생성 프롬프트에 흑백·색 금지·JSON 규칙이 들어있다', () => {
    const p = buildKfdQuestionPrompt();
    expect(p).toContain('흑백');
    expect(p).toContain('색에 대한 질문 금지');
    expect(p).toContain('"questions"');
  });
  it('학생 분석 프롬프트에 Q&A가 삽입되고 진단 금지 규칙이 있다', () => {
    const qa = [{ question: '누구야?', answer: '엄마랑 나' }];
    const p = buildKfdStudentAnalysisPrompt(qa);
    expect(p).toContain('Q: 누구야?');
    expect(p).toContain('A: 엄마랑 나');
    expect(p).toContain('진단');
    expect(p).toContain('"familyStrengths"');
  });
  it('교사 분석 프롬프트에 5영역·가설 언어·riskLevel·safetyNote가 있다', () => {
    const p = buildKfdTeacherAnalysisPrompt({ grade: 4, qa: [{ question: 'q', answer: 'a' }] });
    expect(p).toContain('인물상의 행위');
    expect(p).toContain('색채 해석은 하지 마세요');
    expect(p).toContain('"riskLevel"');
    expect(p).toContain('"safetyNote"');
    expect(p).toContain('4학년');
  });
});
```

- [ ] **Step 2: 실행해 실패 확인** — `npx.cmd vitest run tests/data/kfd-prompts.test.js` → FAIL (module not found)

- [ ] **Step 3: 구현** — §A-1~A-4의 프롬프트 전문을 그대로 템플릿 리터럴 상수로 작성. 함수 시그니처:

```js
export const KFD_FIXED_QUESTIONS = [/* §A-1 그대로 */];
export const KFD_FALLBACK_AI_QUESTIONS = [
  '가족이랑 같이 하면 제일 즐거운 일은 뭐야?',
  '그림 속 장면은 언제, 어디에서 일어나는 일이야?',
];
const formatQa = (qa) => qa.map(({ question, answer }) => `Q: ${question}\nA: ${answer}`).join('\n');
export function buildKfdQuestionPrompt() { return `...§A-2 전문...`; }
export function buildKfdStudentAnalysisPrompt(qa) { return `...§A-3 전문(${formatQa(qa)} 삽입)...`; }
export function buildKfdTeacherAnalysisPrompt({ grade, qa }) { return `...§A-4 전문(${grade}학년, ${formatQa(qa)} 삽입)...`; }
```

- [ ] **Step 4: 테스트 PASS 확인 후 커밋** — `git commit -m "feat(kfd): add KFD AI prompt builders with 5-area interpretation framework"`

---

## Task 3: AI 응답 파서 (`src/data/kfd-result-helpers.js`)

**Files:**
- Create: `src/data/kfd-result-helpers.js`
- Test: `tests/data/kfd-result-helpers.test.js`

- [ ] **Step 1: 실패하는 테스트 작성**

```js
import { describe, it, expect } from 'vitest';
import {
  parseKfdJson, normalizeStudentAnalysis, normalizeTeacherAnalysis,
} from '../../src/data/kfd-result-helpers.js';

describe('kfd-result-helpers', () => {
  it('마크다운 펜스에 감싸인 JSON을 파싱한다', () => {
    expect(parseKfdJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseKfdJson('{"a":1}')).toEqual({ a: 1 });
    expect(parseKfdJson('앞말 {"a":1} 뒷말')).toEqual({ a: 1 });
    expect(parseKfdJson('not json')).toBeNull();
  });
  it('학생 분석 누락 필드를 안전한 기본값으로 채운다', () => {
    const r = normalizeStudentAnalysis({ greeting: '안녕' });
    expect(r.greeting).toBe('안녕');
    expect(Array.isArray(r.familyStrengths)).toBe(true);
    expect(typeof r.heartMessage).toBe('string');
    expect(typeof r.cheerMessage).toBe('string');
  });
  it('교사 분석의 riskLevel이 유효하지 않으면 normal로 강제한다', () => {
    const r = normalizeTeacherAnalysis({ riskLevel: '진단불가' });
    expect(r.riskLevel).toBe('normal');
    expect(r.areas.actions.observed).toBeTypeOf('string');
    expect(r.safetyNote).toBe('');
  });
  it('null 입력이면 null을 반환한다(호출측 폴백 유도)', () => {
    expect(normalizeStudentAnalysis(null)).toBeNull();
    expect(normalizeTeacherAnalysis(null)).toBeNull();
  });
});
```

- [ ] **Step 2: FAIL 확인 → 구현** — `parseKfdJson`은 HTP `parseJsonResponse`(htp-module-classic.js:4175)와 같은 전략: 펜스 제거 → JSON.parse 시도 → 첫 `{`~마지막 `}` 추출 재시도 → 실패 시 null. `normalize*`는 각 필드 타입 강제 + 기본값(빈 배열/빈 문자열), `riskLevel`은 `['excellent','good','normal','attention','danger']` 화이트리스트 밖이면 `'normal'`, `areas`는 5개 키(`actions/styles/symbols/dynamics/figures`) 각각 `{observed:'',interpretation:'',note:''}` 보장.

- [ ] **Step 3: PASS 확인 후 커밋** — `git commit -m "feat(kfd): add KFD AI response parser and normalizers"`

---

## Task 4: 저장소 (`src/data/kfd-repository.js`)

**Files:**
- Create: `src/data/kfd-repository.js`
- Test: `tests/data/kfd-repository.test.js`

- [ ] **Step 1: 실패하는 테스트 작성** — 가짜 deps로 페이로드 형태 검증:

```js
import { describe, it, expect, vi } from 'vitest';
import { buildKfdTestPayload, saveKfdTest, fetchLatestKfdTest } from '../../src/data/kfd-repository.js';

const user = { id: 'u1', school: '한국초', grade: 4, class: 1, number: 1, name: '권율' };

describe('kfd-repository', () => {
  it('페이로드가 htp_tests 호환 스키마를 갖는다', () => {
    const p = buildKfdTestPayload({ user, drawing: 'data:image/png;base64,x', answers: [{ id: 'q', question: 'q', answer: 'a' }], analysis: { greeting: 'hi' } });
    expect(p.studentInfo).toEqual({ school: '한국초', grade: 4, class: 1, number: 1, name: '권율' });
    expect(p.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(p.timestamp).toBe(p.createdAt);
    expect(p.drawing).toContain('data:image');
    expect(p.questionsAndAnswers).toBe(p.answers);
  });
  it('saveKfdTest는 kfd 타입으로 createTestResult를 호출한다', async () => {
    const addDoc = vi.fn().mockResolvedValue({ id: 'new1' });
    const deps = { db: {}, collection: vi.fn((db, name) => name), addDoc };
    const id = await saveKfdTest({ user, drawing: 'd', answers: [], analysis: null }, deps);
    expect(deps.collection).toHaveBeenCalledWith({}, 'kfd_tests');
    expect(id).toBe('new1');
  });
});
```

- [ ] **Step 2: FAIL 확인 → 구현** — `createTestResult('kfd', payload, deps)` / `queryTestResults('kfd', [studentInfo 4중 where], deps)` 위임(HTP `saveHtpResult`의 studentInfo where 4개 패턴 준용). `fetchLatestKfdTest`는 timestamp 내림차순 클라이언트 정렬 후 첫 건.

- [ ] **Step 3: PASS 확인 후 커밋** — `git commit -m "feat(kfd): add kfd_tests repository"`

---

## Task 5: 흑백 캔버스 + 그레이스케일 업로드 (`KfdCanvas.jsx` + `kfd-image.js`)

**Files:**
- Create: `src/ui/kfd-module/kfd-image.js` (순수 이미지 유틸 — 테스트 대상)
- Create: `src/ui/kfd-module/KfdCanvas.jsx`
- Test: `tests/data/kfd-image.test.js`

- [ ] **Step 1: 실패하는 테스트 작성** (jsdom 캔버스 한계 → 픽셀 변환 함수만 단위 테스트):

```js
// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { toGrayPixel, KFD_PEN_COLOR } from '../../src/ui/kfd-module/kfd-image.js';

describe('kfd-image', () => {
  it('펜 색은 검정으로 고정되어 있다', () => {
    expect(KFD_PEN_COLOR).toBe('#000000');
  });
  it('컬러 픽셀을 luminance 그레이로 변환한다', () => {
    // ITU-R BT.601: 0.299R + 0.587G + 0.114B
    expect(toGrayPixel(255, 0, 0)).toBe(76);
    expect(toGrayPixel(0, 255, 0)).toBe(150);
    expect(toGrayPixel(255, 255, 255)).toBe(255);
  });
});
```

- [ ] **Step 2: FAIL 확인 → kfd-image.js 구현**

```js
export const KFD_PEN_COLOR = '#000000';
export const toGrayPixel = (r, g, b) => Math.round(0.299 * r + 0.587 * g + 0.114 * b);

/** 업로드 이미지 → 흰 배경 + 그레이스케일 dataURL. KFD는 무채색 검사라 색을 정규화한다. */
export function toGrayscaleDataUrl(image, maxSize = 1024) {
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < data.data.length; i += 4) {
    const g = toGrayPixel(data.data[i], data.data[i + 1], data.data[i + 2]);
    data.data[i] = data.data[i + 1] = data.data[i + 2] = g;
  }
  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL('image/png');
}
```

- [ ] **Step 3: KfdCanvas.jsx 구현** — HTP 캔버스 로직(htp-module-classic.js `initCanvas/startDrawing/draw/handleTouchStart` 1242~1392행)을 React ref 기반으로 이식하되:
  - 도구는 **펜(검정 고정)/지우개/전체 지우기/굵기 슬라이더**만 — 색상 선택 UI 없음, `strokeStyle`은 항상 `KFD_PEN_COLOR`(지우개는 `#ffffff`)
  - 마우스+터치 이벤트 모두 지원(HTP와 동일), 배경 흰색으로 초기화
  - props: `{ onImageReady(dataUrl) }` — 제출 시 `canvas.toDataURL('image/png')` 전달
  - 업로드 모드: `<input type="file" accept="image/*">` → `Image` 로드 → `toGrayscaleDataUrl()` 결과만 상위로 전달(원본 컬러는 어디에도 저장하지 않음)

- [ ] **Step 4: PASS 확인 후 커밋** — `git commit -m "feat(kfd): add black-and-white drawing canvas with grayscale upload normalization"`

---

## Task 6: 흐름 로직 (`kfd-flow-logic.js`) — AI 호출 오케스트레이션

**Files:**
- Create: `src/ui/kfd-module/kfd-flow-logic.js`
- Test: `tests/data/kfd-flow-logic.test.js`

- [ ] **Step 1: 실패하는 테스트 작성**

```js
import { describe, it, expect, vi } from 'vitest';
import { generateKfdQuestions, buildAnswerList, runKfdAnalysis } from '../../src/ui/kfd-module/kfd-flow-logic.js';

describe('kfd-flow-logic', () => {
  it('AI 성공 시 고정4 + AI2 = 6문항을 반환한다', async () => {
    const callGemini = vi.fn().mockResolvedValue('{"questions":["질문A","질문B"]}');
    const qs = await generateKfdQuestions('data:image/png;base64,x', callGemini);
    expect(qs).toHaveLength(6);
    expect(qs[4].text).toBe('질문A');
    expect(qs[4].id).toBe('ai-1');
  });
  it('AI 실패/키 없음 시 폴백 질문으로 6문항을 채운다', async () => {
    const qs = await generateKfdQuestions('data:...', vi.fn().mockResolvedValue(null));
    expect(qs).toHaveLength(6);
  });
  it('buildAnswerList는 질문·답변을 짝지어 빈 답변을 거른다', () => {
    const out = buildAnswerList(
      [{ id: 'a', text: 'Qa' }, { id: 'b', text: 'Qb' }],
      { a: ' 답 ', b: '' }
    );
    expect(out).toEqual([{ id: 'a', question: 'Qa', answer: '답' }]);
  });
  it('runKfdAnalysis는 파싱 실패 시 null을 반환한다(호출측 기본 결과 사용)', async () => {
    const result = await runKfdAnalysis({ drawing: 'd', qa: [] }, vi.fn().mockResolvedValue('망가진 응답'));
    expect(result).toBeNull();
  });
});
```

- [ ] **Step 2: FAIL 확인 → 구현** — `callGemini(prompt, imageDataUrl)`를 의존성 주입으로 받아 순수 로직만 담당. 실제 Gemini 호출 함수 `callKfdGemini`는 같은 파일에 별도 export: HTP `generateGeminiQuestions`(1658행)와 동일하게 `AppState.apiKey` 확인 → `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=` fetch, `contents.parts = [{text: prompt}, {inline_data: {mime_type:'image/png', data: base64}}]`, 실패 시 null. **API 키 없으면 조용히 폴백**(HTP와 동일 UX — 검사는 계속 진행 가능).

- [ ] **Step 3: 분석 실패 시 기본 결과 상수** — `DEFAULT_STUDENT_ANALYSIS`(중립적·안전한 축하 메시지)도 이 파일에 정의(HTP `defaultAnalysis` 패턴). 가족 형태를 전제하는 문구 금지.

- [ ] **Step 4: PASS 확인 후 커밋** — `git commit -m "feat(kfd): add KFD flow orchestration logic with AI fallbacks"`

---

## Task 7: 모듈 셸 5화면 (`KfdModuleShell.jsx` + `useKfdFlow.js` + `mount.js` + CSS)

**Files:**
- Create: `src/ui/kfd-module/useKfdFlow.js`, `src/ui/kfd-module/KfdModuleShell.jsx`, `src/ui/kfd-module/mount.js`
- Create: `css/34-kfd-module.css`
- Modify: `index.html` (CSS link + module script)
- Modify: `src/app/main.js` (mount import — HTP mount와 같은 위치)
- Test: `tests/ui/kfd-module-shell.rtl.test.jsx`

- [ ] **Step 1: 실패하는 RTL 테스트 작성** — 기존 `tests/ui/htp-module-shell.rtl.test.jsx` 패턴 준용:

```jsx
// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { KfdModuleShell } from '../../src/ui/kfd-module/KfdModuleShell.jsx';

describe('KfdModuleShell', () => {
  it('intro 화면이 기본 표시되고 나머지는 hidden이다', () => {
    const { container } = render(<KfdModuleShell />);
    expect(container.querySelector('#kfd-intro').className).not.toContain('hidden');
    ['drawing', 'questions', 'complete', 'result'].forEach((s) => {
      expect(container.querySelector(`#kfd-${s}`).className).toContain('hidden');
    });
  });
  it('안내 문구가 포용적 표현("함께 사는 가족")을 쓴다', () => {
    render(<KfdModuleShell />);
    expect(screen.getByText(/함께 사는 가족/)).toBeTruthy();
  });
  it('색상 선택 UI가 존재하지 않는다', () => {
    const { container } = render(<KfdModuleShell />);
    expect(container.querySelector('input[type="color"]')).toBeNull();
  });
});
```

- [ ] **Step 2: FAIL 확인 → useKfdFlow.js 구현** — HTP `useHtpFlow.js`(18줄)와 달리 브릿지 없이 React 자체 상태로: `const [screen, setScreen] = useState('intro')` + 그림/질문/답변 상태. KFD는 신규 코드라 클래식 브릿지가 필요 없다.

- [ ] **Step 3: KfdModuleShell.jsx 구현** — 5화면 구성(HtpModuleShell.jsx 마크업 구조 준용, 클래스명은 기존 `module-content`/`btn` 재사용해 기존 CSS 혜택):
  - **intro**: 👨‍👩‍👧‍👦 캐릭터 + 제목 "우리 가족 그림탐험" + 안내: "**함께 사는 가족(나도 꼭 포함!)이 무언가를 하고 있는 모습**을 그려보자. 그림 실력은 전혀 중요하지 않아!" + 시작 버튼. **주의 문구**: "연필로 그리듯 검정 펜으로만 그려요."
  - **drawing**: `<KfdCanvas onImageReady={...}/>` + 그리기/업로드 토글 + 제출·대시보드 복귀 버튼
  - **questions**: 6문항 textarea 리스트(고정4 + AI2, `generateKfdQuestions` 결과) + 답변 상태 표시 + 제출
  - **complete**: 축하 메시지 + "결과 보기" 버튼(분석 시작)
  - **result**: `<KfdResultView/>` (Task 8)
  - 대시보드 복귀는 기존 전역 `window.showScreen?.('student-dashboard')` 호출(기존 함수 재사용, 로직 복제 금지)

- [ ] **Step 4: mount.js + index.html + main.js 연결** — `src/ui/htp-module/mount.js` 27줄을 그대로 복사해 이름만 변경. index.html `<head>`에 `<link rel="stylesheet" href="css/34-kfd-module.css">` 추가(**쿼리 파라미터 `?v=` 붙이지 않는다** — Vite immutable 캐시 함정 회피), module 스크립트 로드는 기존 htp-module mount가 로드되는 방식과 동일하게.

- [ ] **Step 5: css/34-kfd-module.css 작성** — `#kfd-module` ID 스코프로만 작성, `!important` 0개. 기존 `10-htp-module.css`의 `.htp-steps`/`.drawing-container` 스타일 중 필요한 것만 `#kfd-module` 스코프로 새로 정의(복사가 아니라 필요 최소만).

- [ ] **Step 6: 검증 후 커밋** — `npx.cmd vitest run` 전체 PASS + `node tools/check-syntax.mjs` OK → `git commit -m "feat(kfd): add KFD module shell with 5-screen flow"`

---

## Task 8: 학생 결과 화면 + 저장 연결 (`KfdResultView.jsx`)

**Files:**
- Create: `src/ui/kfd-result/KfdResultView.jsx`
- Modify: `src/ui/kfd-module/KfdModuleShell.jsx` (complete→result 전환 시 분석·저장 실행)
- Test: `tests/ui/kfd-result-view.rtl.test.jsx`

- [ ] **Step 1: 실패하는 테스트 작성**

```jsx
// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { KfdResultView } from '../../src/ui/kfd-result/KfdResultView.jsx';

const analysis = {
  greeting: '탐험 완료!', familyStrengths: ['서로 웃어요', '함께 놀아요'],
  heartMessage: '마음이 참 따뜻하구나', familyActivity: '보드게임 해보기', cheerMessage: '멋져!',
};

describe('KfdResultView', () => {
  it('분석 결과의 모든 섹션을 렌더링한다', () => {
    render(<KfdResultView analysis={analysis} drawing="data:image/png;base64,x" studentName="권율" />);
    expect(screen.getByText(/탐험 완료!/)).toBeTruthy();
    expect(screen.getByText(/서로 웃어요/)).toBeTruthy();
    expect(screen.getByText(/보드게임/)).toBeTruthy();
  });
  it('그림이 흑백 필터 없이 원본(이미 그레이스케일)으로 표시된다', () => {
    const { container } = render(<KfdResultView analysis={analysis} drawing="data:x" studentName="권율" />);
    expect(container.querySelector('img.kfd-result-drawing').getAttribute('src')).toBe('data:x');
  });
});
```

- [ ] **Step 2: FAIL 확인 → 구현** — 섹션: 인사 → 내 그림 → 우리 가족의 좋은 점(리스트) → 마음 메시지 → 가족 활동 제안 → 응원. 아이 눈높이 카드 UI(기존 `.test-card` 계열 클래스 재사용).

- [ ] **Step 3: Shell에 분석·저장 파이프라인 연결** — complete 화면 "결과 보기" 클릭 시:
  ① `showLoading('🎨 AI가 가족 그림을 읽고 있어요…')` (전역 재사용)
  ② `runKfdAnalysis()` → 실패 시 `DEFAULT_STUDENT_ANALYSIS`
  ③ `saveKfdTest()` (window.db/collection/addDoc deps 주입)
  ④ `hideLoading()` → result 화면 전환.
  저장 실패해도 결과 화면은 보여준다(HTP와 동일한 우선순위: 아이 경험 > 저장).

- [ ] **Step 4: PASS 확인 후 커밋** — `git commit -m "feat(kfd): add student result view and save pipeline"`

---

## Task 9: 학생 검사 이력 카드 (`test-history`)

**Files:**
- Modify: `src/ui/student-shell/StudentDashboardShell.jsx` 또는 해당 이력 렌더 위치(구현 시 `#htp-history` 렌더 경로를 grep으로 재확인: `grep -rn "htp-history" src/ --include="*.jsx" --include="*.js"`)
- Test: 기존 `tests/data/registry-ui.test.js` 및 관련 이력 테스트 PASS 유지

- [ ] **Step 1: 이력 섹션 렌더 경로 확인** — `TestHistorySectionView`가 `#sct-history/#htp-history/...`를 어떻게 수신하는지 읽고, KFD용 `#kfd-history` 섹션을 같은 패턴으로 추가. **주의**: 클래식 파일(`student-dashboard-classic.js`)이 소유한 부분이면 그 파일에 코드를 추가하지 말고, React 쪽(`TestHistorySectionView` 소비자)에서 kfd 섹션을 추가할 수 있는지 먼저 확인. 불가능하면 이 Task는 **보류하고 계획서에 사유 기록**(래칫 위반 금지가 우선).

- [ ] **Step 2: 카드 클릭 → 결과 보기** — `fetchLatestKfdTest()`로 문서 로드 → `KfdResultView`를 이력용 모달/화면으로 재사용.

- [ ] **Step 3: 검증 후 커밋** — `git commit -m "feat(kfd): add KFD section to student test history"`

---

## Task 10: 교사 검사결과 탭 통합

**Files:**
- Modify: `src/ui/teacher-tests/TeacherTestsView.jsx` (테이블 헤더 + `StudentStatusRow`에 KFD 2열: 검사상태/리포트)
- Modify: 상태 로더(구현 시 확인: `status` prop을 만드는 곳을 `grep -rn "sctReportGenerated" src/ | grep -v teacher-tests`로 추적 — 클래식 파일이면 **열 데이터는 React 쪽에서 kfd_tests를 직접 조회**하는 별도 훅 `useKfdStatuses(students)`로 우회, 클래식 수정 금지)
- Test: `tests/ui/kfd-teacher-column.rtl.test.jsx`

- [ ] **Step 1: 실패하는 테스트 작성** — `StudentStatusRow`에 kfd 상태가 있으면 "결과 보기" 버튼, 없으면 "-" 렌더 검증.

- [ ] **Step 2: FAIL 확인 → 구현** — 기존 htp 열 JSX(TeacherTestsView.jsx:76-82)와 같은 구조로 kfd 열 추가. `onShowKFDDetail` prop 추가.

- [ ] **Step 3: PASS 확인 후 커밋** — `git commit -m "feat(kfd): add KFD columns to teacher tests table"`

---

## Task 11: 교사 상세 리포트 (`KfdDetailReport.jsx` + `kfd-teacher-analysis.js`)

**Files:**
- Create: `src/ui/teacher-kfd/kfd-teacher-analysis.js`
- Create: `src/ui/teacher-kfd/KfdDetailReport.jsx`
- Test: `tests/data/kfd-teacher-analysis.test.js`, `tests/ui/kfd-detail-report.rtl.test.jsx`

- [ ] **Step 1: 실패하는 테스트 작성** — ① `generateKfdTeacherAnalysis(test, callGemini)`: 프롬프트에 grade·QA 포함, 응답 normalize, 실패 시 null. ② 리포트 컴포넌트: 5영역 표의 "관찰된 사실"/"가능한 해석" 열 분리 렌더, riskLevel 배지, `safetyNote` 있을 때만 안내 박스, **하단 고지문 상시 표시** 검증:

```jsx
it('진단 아님 고지문이 항상 표시된다', () => {
  render(<KfdDetailReport test={mockTest} analysis={mockAnalysis} onClose={() => {}} />);
  expect(screen.getByText(/진단이 아닙니다/)).toBeTruthy();
});
it('safetyNote가 빈 문자열이면 안전 안내 박스를 렌더하지 않는다', () => {
  const { container } = render(<KfdDetailReport test={mockTest} analysis={{ ...mockAnalysis, safetyNote: '' }} onClose={() => {}} />);
  expect(container.querySelector('.kfd-safety-note')).toBeNull();
});
```

- [ ] **Step 2: FAIL 확인 → kfd-teacher-analysis.js 구현** — `buildKfdTeacherAnalysisPrompt` + `callKfdGemini` + `normalizeTeacherAnalysis` 조합. 성공 시 `updateTestResult('kfd', id, { teacherAnalysis, teacherReportGeneratedAt })`로 문서에 캐시(재조회 시 재생성 방지 — HTP `triggerHTPAutoAnalysis` 패턴).

- [ ] **Step 3: KfdDetailReport.jsx 구현** — §A-5 구성 그대로. 모달은 기존 `.modal-backdrop`/`.modal-container` 클래스 재사용(07번 CSS의 중앙정렬 강제 레이어 혜택). riskLevel 배지는 TeacherTestsView의 `RISK_LEVEL_TEXT/COLOR`를 export해 재사용.

- [ ] **Step 4: PASS 확인 후 커밋** — `git commit -m "feat(kfd): add teacher KFD detail report with 5-area analysis"`

---

## Task 12: i18n + 최종 검증

**Files:**
- Modify: `lang/translations.js` — `modules.kfd.title/description`, `kfd.intro.*`, `kfd.drawing.*`, `kfd.questions.*`, `kfd.result.*` (ko/en 쌍). **주의: translations.js는 클래식 파일 여부 확인 후, 데이터(번역 키) 추가만 — 로직 추가 금지.** 기존 검사들의 키 추가와 같은 성격이므로 허용(래칫의 금지 대상은 "코드", 번역 데이터는 기존 패턴 유지).
- 전체 검증

- [ ] **Step 1: 번역 키 추가** — 기존 `modules.htp.*` 키 구조를 grep으로 확인 후 같은 위치에 kfd 키 추가.

- [ ] **Step 2: 전 게이트 실행**

```
node tools/check-syntax.mjs        # OK — 문법 정상
node tools/check-react-migration.mjs  # OK
npx.cmd vitest run                 # 전체 PASS (기존 3069+ 신규)
npm.cmd run build                  # 빌드 성공
```

- [ ] **Step 3: 라이브 스모크 (필수 — Vite 캐시 함정 주의)**
  - `npm run dev` → **캐시 우회**: `?v=` 정적 쿼리 CSS는 immutable 캐시라 `<link>` 교체 방식으로 강제 리로드(플랜 문서 `2026-07-03-major-overhaul-readiness-plan.md`의 캐싱 방법론 항목 참조)
  - 학생(권율/한국초/4-1-1/1234) 로그인 → 대시보드에 KFD 카드 표시 → 그리기(검정만 나오는지) → 사진 업로드(컬러 사진이 흑백으로 변환되는지) → 질문 6개 → 결과 화면 → Firestore `kfd_tests` 문서 확인
  - 교사(teacher/1006) 로그인 → 검사 결과 탭 KFD 열 → 상세 리포트 생성 → 5영역 표·고지문 확인
  - 1280px + 375px 두 뷰포트 스크린샷
  - **기존 화면 회귀 확인**: 학생 대시보드 카드 순서, HTP 검사 진입, 교사 검사결과 탭 기존 열

- [ ] **Step 4: 커밋 + 문서 갱신** — `git commit -m "feat(kfd): add i18n keys and complete KFD module"` + `docs/superpowers/PROGRESS.md`에 완료 기록.

---

## 자체 검토 노트

- **스펙 커버리지**: 흑백 강제(캔버스 검정 고정 + 업로드 그레이스케일 + 프롬프트 색채 금지) = Task 2/5/7 ✓. 분석 상세 설계 = §A 전문 ✓. 학생/교사 흐름 = Task 7-11 ✓. 레지스트리 설계 의도 활용 = Task 1 ✓.
- **클래식 래칫 리스크 지점 2곳**: Task 9(검사 이력)와 Task 10(교사 상태 로더)은 기존 소유자가 클래식 파일일 가능성이 있다. 두 Task 모두 "클래식 수정 금지 → React 쪽 우회 → 불가하면 보류+기록" 순서를 명시했다.
- **YAGNI 제외 항목**: 종합분석 보고서 연동, 성장추이 탭 KFD 반영, 다국어 en 외 언어, 색상 도구 — 전부 이번 범위 밖.
- **타입 일관성**: `answers` 배열 요소 `{id, question, answer}` — Task 4 페이로드, Task 6 `buildAnswerList`, Task 8 저장, §A 프롬프트 `formatQa` 모두 동일 형태 사용 확인.
