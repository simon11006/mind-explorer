# 빗속의 그림 검사(PITR) 추가 — 설계 명세

- **작성일:** 2026-06-13
- **목표:** 그림 기반 투사검사 "빗속의 나(Person In The Rain)"를 새 검사로 추가. 이후 가족동적화(KFD)는 본 설계의 복제-변형.
- **전략 결정:** HTP 모듈 **코드 재사용 아님**(house/tree/person이 7천여 줄에 하드코딩 — 파라미터화는 고위험).
  대신 **격리된 새 모듈**로 만들고, HTP의 *흐름과 저장 스키마 패턴*만 따른다(설계 §5 "신규 기능은 격리 모듈" 원칙).

---

## 1. 학생 흐름 (HTP 패턴 준용, 1그림이라 더 단순)

1. **인트로**: 안내("비가 내리는 그림을 그려주세요. 그림 속에 나도 함께 그려주세요") + 시작 버튼.
2. **그리기**: 캔버스 1장(HTP는 3장, PITR은 1장). 도구: 펜 굵기/색·지우개·전체 지우기·되돌리기.
3. **질문**: 그림 완성 후 보조 질문(아래 §3) 답변 입력.
4. **저장**: Firestore `pitr_tests` 컬렉션에 저장(스키마 §4) + (API 키 있으면) AI 분석.
5. **완료 화면** → 대시보드 복귀.

## 2. 캔버스 구현

자체 경량 캔버스 위젯 `src/ui/drawing-canvas.js` (ESM, ~200줄: pointer events, stroke 기록, undo, clear, `toDataURL('image/png')`).
HTP의 캔버스 코드는 HtpState에 강결합이라 가져오지 않는다. 이 위젯은 추후 KFD도 그대로 사용.

## 3. 질문 구성 (2026-06-13 확정: 표준 4 + AI 추가 3~5)

사용자 결정: **고정 표준 질문 4개 + 그림 제출 후 AI가 그림을 판독해 만든 추가 질문 3~5개**(서로 겹치지 않게).
구현: 표준 질문은 `pitr.js`/`kfd.js`의 `standardQuestions`, AI 추가는 `src/tests/ai-questions.js`
(Gemini 비전 → 표준 질문을 알려 겹침 회피 → JSON 배열). 키 없음/실패 시 표준 4개만 진행.

표준 4개(임상 표준 기반 초안 — ⚠️ 검토 권장):

| id | 질문 | 해석 관점 |
|---|---|---|
| q1 | 지금 비가 얼마나 세게 내리고 있나요? | 지각된 스트레스 강도 |
| q2 | 그림 속 나는 지금 어떤 기분인가요? | 정서 상태 |
| q3 | 비를 막아주는 것이 있나요? 있다면 무엇인가요? | 대처 자원(우산/우비/처마 등) |
| q4 | 비가 그친 뒤에 나는 무엇을 하고 싶나요? | 회복 기대/미래 조망 |

AI 추가 질문(ai1, ai2, …)은 그림마다 달라지며, 질문문이 문서 `responses`에 함께 저장돼 교사뷰가 그대로 표시.

## 4. 저장 스키마 (htp_tests와 동일 골격 → 기존 어댑터 패턴 그대로 적용 가능)

```js
{
  student: { school, grade, class, number, name },   // student.school — sct/htp와 동일 위치
  testType: 'pitr',
  drawings: { pitr: dataUrl },                        // PNG dataURL 1장
  responses: { q1: {question, answer}, ... },
  analysis: aiAnalysisResult | null,                  // AI 분석(키 없으면 null)
  date: 'YYYY-MM-DD', createdAt: ISO, completedAt: ISO, shared: true
}
```

## 5. AI 분석 프롬프트 골격 (⚠️ 사용자 검토 필요)

PITR 표준 해석 틀: **비=스트레스 자극, 인물=자기상, 보호물(우산·우비 등)=대처 자원, 인물 자세/표정=정서 상태,
비의 양·강도=지각된 스트레스 수준**. 초등학생 발달 수준 고려해 관대하게, 단정 대신 "가능성" 언어로.
출력: 요약 + 스트레스 수준(상/중/하) + 대처 자원 관찰 + 교사 지원 제안. (htp 분석과 같은 JSON 응답 방식,
`window.getActiveApiKey()` 재사용)

## 6. 통합 지점 (이미 코드로 확인됨)

| # | 지점 | 변경 |
|---|---|---|
| 1 | `src/data/collections.js` | 레지스트리 항목 1개: `{ id:'pitr', ui:{icon:'🌧️', i18nKey:'pitr', screenId:'pitr-module', title:'빗속의 나', description:'비 오는 날의 나를 그려봐요'}, collection:'pitr_tests', getSchool: student.school, getYMD: date||createdAt }` → **대시보드 카드 자동 생성** |
| 2 | `index.html` | `<div id="pitr-module" class="module-screen hidden">` 화면 골격(인트로/그리기/질문/완료) + `lang/translations.js`에 `modules.pitr.*` 키 |
| 3 | `pitr-module.js`(클래식) 또는 `src/tests/pitr.js`+브리지 | 모듈 본체. `window.initPitrView` 노출 |
| 4 | `app.js openModule` switch(2824) | `case 'pitr': window.initPitrView()` 추가 |
| 5 | `teacher/t-growth-trend.js` | `gtFetchersByTestId.pitr` + `gtStateKeyByTestId.pitr` + `gtFetchPitrTests`(HTP fetcher와 동일 패턴) |
| 6 | 교사 열람 | 1차: 학생상세에서 그림+답변+분석 표시(간단 뷰). t-htp 수준 재분석은 후속 |
| 7 | `tests/data/registry-ui.test.js` | 카드 6→7개 기대값 갱신(레지스트리-마크업 일관성 테스트가 강제함) |

## 7. 범위 밖 (이번 1차)

- KFD(가족동적화): PITR 완성 후 같은 틀로 복제-변형(캔버스·흐름 재사용, 질문/프롬프트만 교체).
- 학기 비교 탭 연동: pitr은 정성 검사 → 실시 건수만 자동 포함(레지스트리 순회 덕분).
- i18n 영어/태국어 번역: 한국어 먼저, 번역 키 구조만 갖춤.

## 8. 검증 계획

- 단위: 레지스트리/어댑터/카드 동등성 테스트 자동 확장. 캔버스 위젯은 stroke→dataURL 스모크.
- 수동: 학생으로 PITR 완주(그리기→질문→저장) → 교사 학생상세에서 확인 → Firestore `pitr_tests` 문서 확인.
- 게이트: `node tools/check-syntax.mjs` + `npx vitest run` + 프리뷰 콘솔 0.

## 9. 사용자 확인 필요 항목 (구현 전)

1. §3 보조 질문 4개 문안 — 학교 현장에 맞는지.
2. §5 AI 분석 출력 항목 — 보고서에 필요한 형태인지.
3. 카드 아이콘/이름: 🌧️ "빗속의 나" (대안: ☔ "비오는 날 그림").
