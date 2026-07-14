# 종합분석 4종 검사 확장 (Part 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** "종합분석" 보고서 생성 로직을 SCT+HTP 2종 고정에서 SCT+HTP(필수)+PITR+KFD(있으면 보강) 4종으로
확장하되, 프롬프트·AI 호출 로직을 클래식 파일(`overview-classic.js`)에서 꺼내 새 React/ESM 모듈로
옮기고, classic은 그 모듈을 호출하는 얇은 래퍼로만 남긴다.

**Architecture:** 새 파일 `src/ui/teacher-tests/comprehensiveReport.js`(프롬프트 생성·AI 호출·응답
파싱)와 `src/ui/teacher-tests/loadPitrKfdAnalyses.js`(학생 1명의 최신 PITR/KFD 교사 분석 조회)를
신설한다. `overview-classic.js`의 `generateComprehensiveReport(student, sctAnalysis, htpAnalysis)`
함수 **시그니처는 그대로 유지**하면서 내부 구현만 "PITR/KFD 조회 → 새 모듈 호출"로 교체한다 —
이 함수를 호출하는 기존 15곳(개별 생성·일괄 생성·인쇄·재분석 등)은 **전혀 수정하지 않아도** 자동으로
4종 검사 반영 혜택을 받는다. `extractSectionImproved`/`cleanCalculationContent`(classic 전용,
grep으로 0개 외부 참조 확인됨)는 새 모듈로 이전 후 classic에서 삭제한다.

**Tech Stack:** 순수 JS(ESM), Vitest(콜백 모킹으로 AI 호출·Firestore 격리), 기존
`src/data/comprehensive-score.js`/`src/app/legacy-globals.js`/`src/data/pitr-result-helpers.js`/
`src/data/kfd-result-helpers.js`/`src/data/test-results-repository.js` 재사용.

**설계 문서:** `docs/superpowers/specs/2026-07-14-test-results-full-redesign-design.md` Part 2

**⚠️ 실제 AI 호출·Firestore 쓰기 경고:** 이 기능의 라이브 검증(Task 6)은 실제 Gemini API를
호출하고 실제 학생 데이터에 종합분석 보고서를 저장한다(비용 발생, 되돌리기 어려움). Task 6은
사용자에게 실행 여부를 먼저 확인받은 뒤에만 진행한다.

**검증 명령 요약** (Windows: `npx.cmd`/`npm.cmd`):

```bash
npx.cmd vitest run tests/ui/comprehensive-report.test.js tests/ui/load-pitr-kfd-analyses.test.js
node tools/check-syntax.mjs
npx.cmd vitest run
npm.cmd run build
```

---

### Task 1: `comprehensiveReport.js` — 프롬프트 생성·섹션 파싱 (순수 함수)

**Files:**
- Create: `src/ui/teacher-tests/comprehensiveReport.js`
- Test: `tests/ui/comprehensive-report.test.js`

- [ ] **Step 1: 실패하는 테스트 작성**

`tests/ui/comprehensive-report.test.js` 신규 생성:

```js
import { describe, expect, it } from 'vitest';
import { buildComprehensivePrompt, extractSectionImproved, capScoreByRisk } from '../../src/ui/teacher-tests/comprehensiveReport.js';

const STUDENT = { name: '김온유', grade: 4, class: 1, number: 2 };
const SCT = { totalScore: 7, riskLevel: 'normal', overallAssessment: 'SCT 요약' };
const HTP = { totalScore: 6, riskLevel: 'normal', overallAssessment: 'HTP 요약' };

describe('buildComprehensivePrompt', () => {
  it('includes SCT/HTP scores and assessments when only SCT+HTP are given', () => {
    const prompt = buildComprehensivePrompt({ student: STUDENT, sct: SCT, htp: HTP });
    expect(prompt).toContain('SCT 점수: 7/10점');
    expect(prompt).toContain('HTP 점수: 6/10점');
    expect(prompt).toContain('SCT 요약');
    expect(prompt).toContain('HTP 요약');
    expect(prompt).not.toContain('빗속의 나(PITR) 추가 관찰');
    expect(prompt).not.toContain('가족그림탐험(KFD) 추가 관찰');
  });

  it('adds a PITR section only when pitr analysis is provided', () => {
    const pitr = { summary: 'PITR 요약', riskLevel: 'attention', attentionPoints: ['스트레스 상황에서 위축'] };
    const prompt = buildComprehensivePrompt({ student: STUDENT, sct: SCT, htp: HTP, pitr });
    expect(prompt).toContain('빗속의 나(PITR) 추가 관찰');
    expect(prompt).toContain('PITR 요약');
    expect(prompt).toContain('스트레스 상황에서 위축');
  });

  it('adds a KFD section only when kfd analysis is provided', () => {
    const kfd = { summary: 'KFD 요약', riskLevel: 'normal', attentionPoints: [] };
    const prompt = buildComprehensivePrompt({ student: STUDENT, sct: SCT, htp: HTP, kfd });
    expect(prompt).toContain('가족그림탐험(KFD) 추가 관찰');
    expect(prompt).toContain('KFD 요약');
  });

  it('includes both PITR and KFD sections when both are provided', () => {
    const pitr = { summary: 'PITR 요약', riskLevel: 'normal', attentionPoints: [] };
    const kfd = { summary: 'KFD 요약', riskLevel: 'normal', attentionPoints: [] };
    const prompt = buildComprehensivePrompt({ student: STUDENT, sct: SCT, htp: HTP, pitr, kfd });
    expect(prompt).toContain('빗속의 나(PITR) 추가 관찰');
    expect(prompt).toContain('가족그림탐험(KFD) 추가 관찰');
  });
});

describe('extractSectionImproved', () => {
  it('extracts content between === markers', () => {
    const text = '===핵심인사이트===\n내용입니다\n===학생프로필===\n다음 내용';
    expect(extractSectionImproved(text, '핵심인사이트')).toBe('내용입니다');
  });

  it('returns empty string when section is missing', () => {
    expect(extractSectionImproved('===다른섹션===\n내용', '핵심인사이트')).toBe('');
  });

  it('returns empty string for empty input', () => {
    expect(extractSectionImproved('', '핵심인사이트')).toBe('');
  });

  it('strips calculation-explanation noise from 학생프로필 section only', () => {
    const text = '===학생프로필===\n분석 내용 📊 **종합점수 계산 결과** 어쩌구\n===교실전략===\n다음';
    const result = extractSectionImproved(text, '학생프로필');
    expect(result).not.toContain('종합점수');
    expect(result).toContain('분석 내용');
  });
});

describe('capScoreByRisk', () => {
  it('caps score to at most 3 when riskLevel is danger', () => {
    expect(capScoreByRisk(8, 'danger')).toBe(3);
    expect(capScoreByRisk(2, 'danger')).toBe(2);
  });

  it('caps score to at most 5 when riskLevel is attention', () => {
    expect(capScoreByRisk(8, 'attention')).toBe(5);
    expect(capScoreByRisk(4, 'attention')).toBe(4);
  });

  it('leaves score unchanged for normal/good/excellent or missing riskLevel', () => {
    expect(capScoreByRisk(9, 'normal')).toBe(9);
    expect(capScoreByRisk(9, undefined)).toBe(9);
    expect(capScoreByRisk(9, null)).toBe(9);
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx.cmd vitest run tests/ui/comprehensive-report.test.js`
Expected: FAIL(`comprehensiveReport.js` 모듈 없음).

- [ ] **Step 3: 구현**

`src/ui/teacher-tests/comprehensiveReport.js` 신규 생성:

```js
// 종합분석("종합분석 (SCT, HTP)") 보고서를 실제로 만드는 프롬프트 생성 + AI 호출 + 응답 파싱 로직.
// 원래 src/ui/teacher-overview/overview-classic.js에 있던 generateComprehensiveReport 본문을
// 그대로 옮겨왔다(classic-ratchet: classic 파일엔 새 로직을 추가할 수 없어서, PITR/KFD 4종
// 확장을 위해 이 로직 자체를 React/ESM으로 이전). classic의 generateComprehensiveReport는
// 이제 이 모듈을 호출하는 얇은 래퍼로만 남는다.

// classic의 cleanCalculationContent와 100% 동일(문자열 정리 로직, 이전 그대로).
function cleanCalculationContent(text) {
  return text
    .replace(/📊\s*\*\*종합점수\s*계산\s*결과\*\*[\s\S]*?(?=\*\*|\n\n|$)/gi, '')
    .replace(/📊\s*\*\*종합점수\s*계산[\s\S]*?(?=\*\*|\n\n|$)/gi, '')
    .replace(/\([가-힣\w\s]*특성\s*\d+\s*[×*]\s*[\d.%]+\)\s*\+[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\(인지적\s*특성\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\(정서적\s*특성\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\(사회적\s*특성\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\(자아개념\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\([^)]*반올림[^)]*\)/gi, '')
    .replace(/반올림하여\s*\d+/gi, '')
    .replace(/[\d.]+\s*\+\s*[\d.]+\s*\+\s*[\d.]+\s*\+\s*[\d.]+\s*=\s*[\d.]+/gi, '')
    .replace(/\d+\s*\*\s*[\d.%]+\s*=\s*[\d.]+/gi, '')
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .replace(/[^\S\r\n]+/g, ' ')
    .trim();
}

// classic의 extractSectionImproved와 100% 동일(=== 구분자로 섹션 추출, 이전 그대로).
export function extractSectionImproved(text, sectionName) {
  if (!text) return '';
  const sections = text.split('===');
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i].trim();
    if (section.includes(sectionName)) {
      if (i + 1 < sections.length) {
        let content = sections[i + 1].trim();
        if (sectionName === '학생프로필') {
          content = cleanCalculationContent(content);
        }
        return content;
      }
    }
  }
  return '';
}

const RISK_LEVEL_TEXT_KO = {
  excellent: '매우 건강함', good: '건강함', normal: '성장중', attention: '관심 필요', danger: '집중 지원',
};

function riskText(level) {
  return RISK_LEVEL_TEXT_KO[level] || '성장중';
}

// PITR/KFD teacherAnalysis(정규화된 형태 — pitr-result-helpers.js/kfd-result-helpers.js 참고,
// { summary, riskLevel, attentionPoints[] } 공통 필드 보유)를 프롬프트용 텍스트 섹션으로 변환.
function formatSupplementarySection(label, analysis) {
  if (!analysis) return '';
  const points = (analysis.attentionPoints || []).slice(0, 3).map((p) => `- ${p}`).join('\n');
  return `\n\n**${label} 추가 관찰(위험도: ${riskText(analysis.riskLevel)}):**\n${analysis.summary || '요약 없음'}${points ? `\n${points}` : ''}`;
}

// 있는 검사만 반영하는 데이터 기반 프롬프트. SCT/HTP는 항상 필수(수치 점수 보유),
// PITR/KFD는 있을 때만 보강 섹션으로 덧붙는다(둘 다 없으면 원래 2종 프롬프트와 동일).
export function buildComprehensivePrompt({ student, sct, htp, pitr, kfd }) {
  const grade = parseInt(student.grade);
  const supplementary = `${formatSupplementarySection('빗속의 나(PITR)', pitr)}${formatSupplementarySection('가족그림탐험(KFD)', kfd)}`;

  return `
당신은 초등학교 전문 교육심리상담사입니다. ${grade}학년 ${student.class}반 ${student.number}번 ${student.name} 학생의 SCT(문장완성검사)와 HTP(그림검사) 결과를 종합분석해주세요.

**검사 결과:**
- SCT 점수: ${sct.totalScore}/10점 (${riskText(sct.riskLevel)})
- HTP 점수: ${htp.totalScore}/10점 (${riskText(htp.riskLevel)})

**SCT 분석결과:**
${sct.overallAssessment || 'SCT 분석 결과 없음'}

**HTP 분석결과:**
${htp.overallAssessment || 'HTP 분석 결과 없음'}${supplementary}

다음 3개 섹션으로 나누어 작성해주세요. 위에 추가 관찰(PITR/KFD)이 있다면 핵심인사이트와 교실전략에서도 함께 참고해주세요.

===핵심인사이트===
검사 결과를 종합했을 때 이 학생의 가장 중요한 특징 3가지를 구체적으로 설명해주세요.
===학생프로필===
이 학생의 심리적 특성을 다음 4개 영역으로 나누어 분석해주세요. 각 영역마다 **[영역명]** 구분자와 점수를 반드시 사용해주세요:
**[인지적특성]**
점수: [1-10점 숫자만]
검사 결과를 바탕으로 이 학생의 학습능력, 사고방식, 문제해결 접근법을 3-4문장으로 구체적으로 분석해주세요.
**[정서적특성]**
점수: [1-10점 숫자만]
검사 결과를 바탕으로 이 학생의 감정표현, 감정조절, 정서적 안정성을 3-4문장으로 구체적으로 분석해주세요.
**[사회적특성]**
점수: [1-10점 숫자만]
검사 결과를 바탕으로 이 학생의 또래관계, 소통방식, 집단 내 역할을 3-4문장으로 구체적으로 분석해주세요.
**[자아개념]**
점수: [1-10점 숫자만]
검사 결과를 바탕으로 이 학생의 자존감, 자기인식, 미래에 대한 태도를 3-4문장으로 구체적으로 분석해주세요.

각 영역마다 **[영역명]** 표시와 점수를 정확히 사용하고, 3-4문장으로 완전히 작성해주세요.

**중요: 점수 계산 과정이나 수식은 절대 포함하지 말고, 순수한 심리적 특성 분석만 작성해주세요.**

===교실전략===
담임교사가 수업시간과 일상에서 이 학생을 효과적으로 지도할 수 있는 구체적인 방법을 정확히 4가지만 제시해주세요.

각 섹션은 === 구분자로 명확히 나누어서 작성해주세요.
`;
}

// PITR/KFD 위험 신호가 있으면 점수를 안전 쪽으로만 깎는다(끌어올리지 않음) — 기존
// calculateComprehensiveScore의 "SCT/HTP danger→3점 캡, attention→5점 캡" 패턴을 그대로
// PITR/KFD에도 적용. 새 점수 체계를 발명하지 않고 기존 안전장치 패턴을 재사용.
export function capScoreByRisk(score, riskLevel) {
  if (riskLevel === 'danger') return Math.min(score, 3);
  if (riskLevel === 'attention') return Math.min(score, 5);
  return score;
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx.cmd vitest run tests/ui/comprehensive-report.test.js`
Expected: 전부 PASS.

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-tests/comprehensiveReport.js tests/ui/comprehensive-report.test.js
git commit -m "feat: add data-driven comprehensive report prompt builder"
```

---

### Task 2: `generateComprehensiveReportV2` — AI 호출 오케스트레이션

**Files:**
- Modify: `src/ui/teacher-tests/comprehensiveReport.js`
- Modify: `tests/ui/comprehensive-report.test.js`

- [ ] **Step 1: 실패하는 테스트 추가**

`tests/ui/comprehensive-report.test.js` 끝에 추가:

```js
import { generateComprehensiveReportV2 } from '../../src/ui/teacher-tests/comprehensiveReport.js';

describe('generateComprehensiveReportV2', () => {
  const AI_RESPONSE = `
===핵심인사이트===
핵심 인사이트 내용
===학생프로필===
**[인지적특성]**
점수: 7
인지 설명
**[정서적특성]**
점수: 6
정서 설명
**[사회적특성]**
점수: 8
사회 설명
**[자아개념]**
점수: 7
자아 설명
===교실전략===
전략 내용
`;

  it('calls the injected callGeminiApi with a prompt containing student name', async () => {
    const callGeminiApi = vi.fn().mockResolvedValue(AI_RESPONSE);
    await generateComprehensiveReportV2({ student: STUDENT, sct: SCT, htp: HTP, callGeminiApi });
    expect(callGeminiApi).toHaveBeenCalledTimes(1);
    expect(callGeminiApi.mock.calls[0][0]).toContain(STUDENT.name);
  });

  it('returns parsed sections, testsIncluded=[sct,htp] when no pitr/kfd given', async () => {
    const callGeminiApi = vi.fn().mockResolvedValue(AI_RESPONSE);
    const result = await generateComprehensiveReportV2({ student: STUDENT, sct: SCT, htp: HTP, callGeminiApi });
    expect(result.keyInsights).toContain('핵심 인사이트 내용');
    expect(result.classroomStrategy).toContain('전략 내용');
    expect(result.testsIncluded).toEqual(['sct', 'htp']);
    expect(result.pitrAnalysis).toBeNull();
    expect(result.kfdAnalysis).toBeNull();
    expect(typeof result.overallScore).toBe('number');
    expect(result.overallRiskLevel).toBeTruthy();
  });

  it('includes pitr/kfd in testsIncluded and caps score when pitr is danger', async () => {
    const callGeminiApi = vi.fn().mockResolvedValue(AI_RESPONSE);
    const pitr = { summary: 'PITR 요약', riskLevel: 'danger', attentionPoints: [] };
    const result = await generateComprehensiveReportV2({ student: STUDENT, sct: SCT, htp: HTP, pitr, callGeminiApi });
    expect(result.testsIncluded).toEqual(['sct', 'htp', 'pitr']);
    expect(result.pitrAnalysis).toEqual(pitr);
    expect(result.overallScore).toBeLessThanOrEqual(3);
    expect(result.overallRiskLevel).toBe('danger');
  });

  it('throws a Korean-friendly error when the AI response is empty', async () => {
    const callGeminiApi = vi.fn().mockResolvedValue('');
    await expect(generateComprehensiveReportV2({ student: STUDENT, sct: SCT, htp: HTP, callGeminiApi }))
      .rejects.toThrow('AI 응답이 비어있습니다');
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx.cmd vitest run tests/ui/comprehensive-report.test.js`
Expected: 새 테스트 4개 FAIL(`generateComprehensiveReportV2` export 없음).

- [ ] **Step 3: 구현**

`src/ui/teacher-tests/comprehensiveReport.js` 끝에 추가(파일 상단 import 라인도 추가):

```js
import {
  extractDomainScores, calculateComprehensiveScoreFromDomains, getRiskLevelFromScore,
} from '../../data/comprehensive-score.js';
```

파일 끝에 추가:

```js
// student/sct/htp는 필수, pitr/kfd는 있으면 프롬프트·testsIncluded·점수 캡에 반영된다(없으면
// 기존 2종 동작과 100% 동일). callGeminiApi는 실제로는 classic의 callGeminiAPI 래퍼를 주입받는다
// (테스트에서는 모킹) — 이 모듈 자체는 AI SDK나 Firestore를 직접 알지 못한다.
export async function generateComprehensiveReportV2({ student, sct, htp, pitr = null, kfd = null, callGeminiApi }) {
  const prompt = buildComprehensivePrompt({ student, sct, htp, pitr, kfd });
  const aiResponse = await callGeminiApi(prompt, 6000);

  if (!aiResponse || aiResponse.trim() === '') {
    throw new Error('AI 응답이 비어있습니다. 잠시 후 다시 시도해주세요.');
  }

  const keyInsights = extractSectionImproved(aiResponse, '핵심인사이트') || '이 학생의 검사 결과를 종합한 주요 특징을 분석하고 있습니다.';
  const studentProfile = extractSectionImproved(aiResponse, '학생프로필') || '학생의 인지적, 정서적, 사회적, 자아개념 측면을 종합적으로 분석하고 있습니다.';
  const classroomStrategy = extractSectionImproved(aiResponse, '교실전략') || '담임교사가 활용할 수 있는 구체적인 지도 전략을 준비하고 있습니다.';

  const domainScores = extractDomainScores(aiResponse);
  const recalculatedScore = calculateComprehensiveScoreFromDomains(domainScores, student.grade);

  let overallScore = recalculatedScore.score;
  overallScore = capScoreByRisk(overallScore, pitr?.riskLevel);
  overallScore = capScoreByRisk(overallScore, kfd?.riskLevel);
  const overallRiskLevel = getRiskLevelFromScore(overallScore);

  const testsIncluded = ['sct', 'htp'];
  if (pitr) testsIncluded.push('pitr');
  if (kfd) testsIncluded.push('kfd');

  return {
    keyInsights,
    studentProfile,
    classroomStrategy,
    overallRiskLevel,
    overallScore,
    fullReport: aiResponse,
    reportDate: new Date().toISOString(),
    sctAnalysis: sct || {},
    htpAnalysis: htp || {},
    pitrAnalysis: pitr || null,
    kfdAnalysis: kfd || null,
    testsIncluded,
    scoreExplanation: recalculatedScore.explanation,
    scoreBreakdown: recalculatedScore.breakdown,
    domainScores,
  };
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx.cmd vitest run tests/ui/comprehensive-report.test.js`
Expected: 전부 PASS(9개).

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-tests/comprehensiveReport.js tests/ui/comprehensive-report.test.js
git commit -m "feat: add generateComprehensiveReportV2 orchestrator with PITR/KFD score capping"
```

---

### Task 3: `loadPitrKfdAnalyses.js` — 학생 1명의 최신 PITR/KFD 교사 분석 조회

**Files:**
- Create: `src/ui/teacher-tests/loadPitrKfdAnalyses.js`
- Test: `tests/ui/load-pitr-kfd-analyses.test.js`

- [ ] **Step 1: 실패하는 테스트 작성**

`tests/ui/load-pitr-kfd-analyses.test.js` 신규 생성:

```js
import { describe, expect, it, vi } from 'vitest';
import { loadLatestPitrKfdAnalyses } from '../../src/ui/teacher-tests/loadPitrKfdAnalyses.js';

const STUDENT = { school: '한빛초', grade: 4, class: 1, number: 2 };

function makeDeps({ pitrDocs = [], kfdDocs = [] }) {
  return {
    db: {}, collection: vi.fn(), query: vi.fn(), where: vi.fn(),
    getDocs: vi.fn(async (q) => {
      const docs = q === 'pitr' ? pitrDocs : kfdDocs;
      return { docs: docs.map((d, i) => ({ id: `doc${i}`, data: () => d })) };
    }),
  };
}

// queryTestResults가 collection 이름으로 pitr_tests/kfd_tests를 구분하므로, 테스트에서는
// collection()이 호출된 인자를 보고 pitr/kfd 중 어느 쪽 조회인지 라우팅한다.
function makeRoutingDeps({ pitrDocs = [], kfdDocs = [] }) {
  let lastCollection = null;
  return {
    db: {},
    collection: vi.fn((_db, name) => { lastCollection = name; return name; }),
    query: vi.fn((ref, ...constraints) => ({ ref, constraints })),
    where: vi.fn((field, op, value) => [field, op, value]),
    getDocs: vi.fn(async (q) => {
      const docs = q.ref === 'pitr_tests' ? pitrDocs : kfdDocs;
      return { docs: docs.map((d, i) => ({ id: `doc${i}`, data: () => d })) };
    }),
  };
}

describe('loadLatestPitrKfdAnalyses', () => {
  it('returns null for both when no test documents exist', async () => {
    const deps = makeRoutingDeps({});
    const result = await loadLatestPitrKfdAnalyses(STUDENT, deps);
    expect(result).toEqual({ pitr: null, kfd: null });
  });

  it('returns the latest PITR teacherAnalysis for the matching student number', async () => {
    const deps = makeRoutingDeps({
      pitrDocs: [
        { student: { number: 2 }, testDate: '2026-01-01', drawing: { pitr: true }, teacherAnalysis: { summary: '오래된', riskLevel: 'normal' } },
        { student: { number: 2 }, testDate: '2026-06-01', drawing: { pitr: true }, teacherAnalysis: { summary: '최신', riskLevel: 'attention' } },
        { student: { number: 3 }, testDate: '2026-07-01', drawing: { pitr: true }, teacherAnalysis: { summary: '다른학생', riskLevel: 'danger' } },
      ],
    });
    const result = await loadLatestPitrKfdAnalyses(STUDENT, deps);
    expect(result.pitr.summary).toBe('최신');
    expect(result.pitr.riskLevel).toBe('attention');
  });

  it('returns null pitr when the latest doc has no teacherAnalysis yet', async () => {
    const deps = makeRoutingDeps({
      pitrDocs: [{ student: { number: 2 }, testDate: '2026-06-01', drawing: { pitr: true } }],
    });
    const result = await loadLatestPitrKfdAnalyses(STUDENT, deps);
    expect(result.pitr).toBeNull();
  });

  it('returns the latest KFD teacherAnalysis using studentInfo field prefix', async () => {
    const deps = makeRoutingDeps({
      kfdDocs: [
        { studentInfo: { number: 2 }, timestamp: '2026-06-01', drawing: true, teacherAnalysis: { summary: 'KFD 최신', riskLevel: 'normal' } },
      ],
    });
    const result = await loadLatestPitrKfdAnalyses(STUDENT, deps);
    expect(result.kfd.summary).toBe('KFD 최신');
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx.cmd vitest run tests/ui/load-pitr-kfd-analyses.test.js`
Expected: FAIL(모듈 없음).

- [ ] **Step 3: 구현**

`src/ui/teacher-tests/loadPitrKfdAnalyses.js` 신규 생성:

```js
import { queryTestResults } from '../../data/test-results-repository.js';
import { normalizePitrTeacherAnalysis } from '../../data/pitr-result-helpers.js';
import { normalizeTeacherAnalysis as normalizeKfdTeacherAnalysis } from '../../data/kfd-result-helpers.js';

/*
 * "종합분석" 보고서 생성 시 PITR/KFD가 있으면 반영하기 위해, 학생 1명의 최신 PITR/KFD 검사를
 * 조회한다. src/ui/teacher-tests/usePitrStatuses.js·useKfdStatuses.js(학급 전체 조회, React
 * 훅)와 같은 Firestore 조회 패턴을 학생 1명 조회로 축소한 버전 — 이 함수는 React 훅이 아니라
 * classic(overview-classic.js, generateComprehensiveReport 래퍼)에서도 직접 호출할 수 있는
 * 순수 async 함수다. PITR은 studentInfo.school/grade/class를 `student.` 필드로,
 * KFD는 `studentInfo.` 필드로 저장한다 — 두 컬렉션의 필드명이 실제로 다르다(각 훅 파일 참고).
 */
function toTime(value) {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

async function fetchLatestPitrAnalysis(studentInfo, deps) {
  const conditions = [
    ['student.school', '==', String(studentInfo.school)],
    ['student.grade', '==', String(studentInfo.grade)],
    ['student.class', '==', String(studentInfo.class)],
  ];
  let tests = await queryTestResults('pitr', conditions, deps);
  if (!tests.length) {
    tests = await queryTestResults('pitr', [
      ['student.school', '==', String(studentInfo.school)],
      ['student.grade', '==', parseInt(studentInfo.grade, 10)],
      ['student.class', '==', parseInt(studentInfo.class, 10)],
    ], deps);
  }
  const mine = tests.filter((t) => String(t.student?.number) === String(studentInfo.number) && (t.drawing?.pitr || t.drawings?.pitr));
  if (!mine.length) return null;
  mine.sort((a, b) => toTime(b.testDate || b.createdAt || b.date) - toTime(a.testDate || a.createdAt || a.date));
  return normalizePitrTeacherAnalysis(mine[0].teacherAnalysis);
}

async function fetchLatestKfdAnalysis(studentInfo, deps) {
  const conditions = [
    ['studentInfo.school', '==', String(studentInfo.school)],
    ['studentInfo.grade', '==', String(studentInfo.grade)],
    ['studentInfo.class', '==', String(studentInfo.class)],
  ];
  let tests = await queryTestResults('kfd', conditions, deps);
  if (!tests.length) {
    tests = await queryTestResults('kfd', [
      ['studentInfo.school', '==', String(studentInfo.school)],
      ['studentInfo.grade', '==', parseInt(studentInfo.grade, 10)],
      ['studentInfo.class', '==', parseInt(studentInfo.class, 10)],
    ], deps);
  }
  const mine = tests.filter((t) => String(t.studentInfo?.number) === String(studentInfo.number) && t.drawing);
  if (!mine.length) return null;
  mine.sort((a, b) => toTime(b.timestamp) - toTime(a.timestamp));
  return normalizeKfdTeacherAnalysis(mine[0].teacherAnalysis);
}

export async function loadLatestPitrKfdAnalyses(studentInfo, deps) {
  const [pitr, kfd] = await Promise.all([
    fetchLatestPitrAnalysis(studentInfo, deps).catch((err) => { console.error('PITR 분석 조회 오류(종합분석용):', err); return null; }),
    fetchLatestKfdAnalysis(studentInfo, deps).catch((err) => { console.error('KFD 분석 조회 오류(종합분석용):', err); return null; }),
  ]);
  return { pitr, kfd };
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx.cmd vitest run tests/ui/load-pitr-kfd-analyses.test.js`
Expected: 전부 PASS.

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-tests/loadPitrKfdAnalyses.js tests/ui/load-pitr-kfd-analyses.test.js
git commit -m "feat: load latest per-student PITR/KFD teacher analysis for comprehensive reports"
```

---

### Task 4: classic 배선 — `generateComprehensiveReport`을 얇은 래퍼로 축소

**Files:**
- Modify: `src/ui/teacher-overview/overview-classic.js`

- [ ] **Step 1: import 추가**

`overview-classic.js` 상단 import 블록(현재 13~27행)의 마지막 줄(`} from '../../data/comprehensive-score.js';`) 바로 뒤에 추가:

```js
import { generateComprehensiveReportV2 } from '../teacher-tests/comprehensiveReport.js';
import { loadLatestPitrKfdAnalyses } from '../teacher-tests/loadPitrKfdAnalyses.js';
```

- [ ] **Step 2: `generateComprehensiveReport` 본문을 래퍼로 교체**

`generateComprehensiveReport` 함수 전체(1232~1390행, `async function generateComprehensiveReport(student, sctAnalysis, htpAnalysis) { ... }` 전체 — 주석 `/** 🎯 종합 전문 보고서 생성 ... */`은 유지)를 다음으로 교체:

```js
async function generateComprehensiveReport(student, sctAnalysis, htpAnalysis) {
    console.log('종합분석 보고서 생성 시작: 학생 ' + student.name);
    try {
        const { pitr, kfd } = await loadLatestPitrKfdAnalyses(student, reportCacheDeps());
        console.log(`📎 종합분석 보강 검사: PITR=${!!pitr}, KFD=${!!kfd}`);
        const result = await generateComprehensiveReportV2({
            student, sct: sctAnalysis, htp: htpAnalysis, pitr, kfd, callGeminiApi: callGeminiAPI,
        });
        console.log('✅ 종합 보고서 생성 완료:', {
            studentName: student.name,
            overallScore: result.overallScore,
            overallRiskLevel: result.overallRiskLevel,
            testsIncluded: result.testsIncluded,
        });
        return result;
    } catch (error) {
        console.error('❌ 종합 보고서 생성 오류:', error);
        if (error.message.includes('API 키') || error.message.includes('인증')) {
            throw new Error(`AI 분석 중 인증 오류가 발생했습니다: ${error.message}`);
        } else if (error.message.includes('한도') || error.message.includes('429')) {
            throw new Error(`AI 분석 한도를 초과했습니다: ${error.message}`);
        } else if (error.message.includes('네트워크') || error.message.includes('fetch')) {
            throw new Error(`네트워크 연결 오류가 발생했습니다: ${error.message}`);
        } else {
            throw new Error(`AI 종합분석 중 오류가 발생했습니다: ${error.message}`);
        }
    }
}
```

- [ ] **Step 3: 이제 죽은 코드가 된 `extractSectionImproved`/`cleanCalculationContent` 삭제**

먼저 grep으로 이 두 함수가 정말 다른 곳에서 안 쓰이는지 재확인(이번 세션 조사에서 이미 0건
확인했지만, Step 2에서 파일이 바뀌었으니 한 번 더 확인):

```bash
grep -n "extractSectionImproved\|cleanCalculationContent" src/ui/teacher-overview/overview-classic.js
```

Expected: 정의부(현재 `cleanCalculationContent` 3492~3514행, `extractSectionImproved`
3516~3545행) 두 곳만 나와야 한다(호출부는 이제 없음 — Step 2에서 유일한 호출부를 지웠으므로).

두 함수 정의 전체(주석 `/** 🧹 계산 내용 제거 함수 */`, `/** 개선된 섹션 추출 함수 */`
포함, 3486~3545행 범위)를 삭제하고 그 자리에 다음 주석만 남긴다:

```js
// cleanCalculationContent/extractSectionImproved는 src/ui/teacher-tests/comprehensiveReport.js로
// 이전됨(2026-07-14, 종합분석 4종 검사 확장 Part 2) — classic 파일엔 새 로직 추가가 금지되어
// 있어 이 로직을 React/ESM으로 옮기면서 여기서는 삭제.
```

- [ ] **Step 4: 문법 검사**

Run: `node tools/check-syntax.mjs`
Expected: 에러 0건.

- [ ] **Step 5: 회귀 테스트 — 기존 15개 호출부가 여전히 2-인자 호출로 정상 동작하는지**

Run: `npx.cmd vitest run`
Expected: 전체 PASS(특히 `overview-classic.js`를 import하는 기존 테스트 파일들 — 있다면
`grep -rl "overview-classic" tests/`로 확인 후 그 파일들 포함해서 반드시 통과 확인).

- [ ] **Step 6: 커밋**

```bash
git add src/ui/teacher-overview/overview-classic.js
git commit -m "refactor: delegate comprehensive report generation to React module with PITR/KFD support"
```

---

### Task 5: 전체 검증

**Files:** 없음 (검증만)

- [ ] **Step 1: 전체 단위 테스트**

Run: `npx.cmd vitest run`
Expected: 전체 PASS.

- [ ] **Step 2: 빌드**

Run: `npm.cmd run build`
Expected: 에러 없음.

- [ ] **Step 3: PROGRESS.md 갱신 + 커밋**

`docs/superpowers/PROGRESS.md` 끝에 한 줄 요약 추가: 종합분석 생성 로직을
`overview-classic.js`에서 `src/ui/teacher-tests/comprehensiveReport.js`(+
`loadPitrKfdAnalyses.js`)로 이전, PITR·KFD 있으면 자동 반영(SCT+HTP는 필수 유지), 기존
15개 호출부는 시그니처 불변이라 무수정.

```bash
git add docs/superpowers/PROGRESS.md
git commit -m "docs: record comprehensive report 4-test expansion completion"
```

---

### Task 6: 라이브 검증 — ⚠️ 실제 AI 호출 + Firestore 쓰기 (사용자 확인 필수)

**Files:** 없음 (검증만)

- [ ] **Step 1: 진행 전 사용자에게 확인받기**

이 단계는 실제 Gemini API를 호출(비용 발생)하고 실제 학생 데이터에 종합분석 보고서를
Firestore에 저장한다(되돌리기 어려움 — 기존 보고서가 있으면 덮어씀). **사용자에게 "지금
실제로 한 명 대상으로 종합분석을 생성해도 될까요?"를 명시적으로 확인받은 뒤에만 진행한다.**
확인 없이 진행하지 않는다.

- [ ] **Step 2: (승인 시) dev 서버에서 확인**

teacher401/1234 로그인 → 검사 결과 탭 → SCT+HTP가 모두 완료(리스크 칩이 뜬 상태)이고
가능하면 PITR 또는 KFD도 완료된 학생 1명을 찾는다(없으면 SCT+HTP만 있는 학생으로 진행 —
2종 경로 회귀 확인용).

1. 종합분석 열의 "생성" 칩 클릭.
2. 콘솔에서 `📎 종합분석 보강 검사: PITR=.../KFD=...` 로그로 실제 몇 종이 반영됐는지 확인.
3. 생성 완료 후 결과보기 → 보고서 내용이 정상 표시되는지, PITR/KFD가 있었던 경우 그 내용이
   핵심인사이트·교실전략에 자연스럽게 녹아 있는지 확인.
4. Firestore `comprehensive_reports` 문서에 `comprehensiveData.testsIncluded`가 예상대로
   저장됐는지 확인(devtools 콘솔에서 `window.TeacherReportManager.loadComprehensiveReport(...)`
   등으로 조회하거나, Firebase 콘솔에서 직접 확인).
5. 콘솔 에러 0건 확인.

- [ ] **Step 3: 문제 없으면 완료 보고**

문제가 있으면 원인을 분석해 Task 1~4로 돌아가 수정 후 Task 5부터 재실행한다.
