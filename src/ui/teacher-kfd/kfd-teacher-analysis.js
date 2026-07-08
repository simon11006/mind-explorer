// KFD(동적가족화) 교사용 심층 분석 트리거·캐싱 로직.
// HTP 교사 분석(teacher-htp/htp-classic.js의 triggerHTPAutoAnalysis/performAdvancedHTPAnalysis)과
// 같은 "기존 분석이 있으면 재조회만, 없으면 AI 호출 후 저장" 캐싱 흐름을 새 코드로 구현한다.
// classic 파일에서 코드를 복사하지 않는다 — 참고만.

import { buildKfdTeacherAnalysisPrompt } from '../../data/kfd-prompts.js';
import { parseKfdJson, normalizeTeacherAnalysis } from '../../data/kfd-result-helpers.js';
import { updateTestResult } from '../../data/test-results-repository.js';

/**
 * test = kfd_tests 문서 전체({ id, teacherAnalysis, answers|questionsAndAnswers, drawing, studentInfo.grade, ... })
 * callGemini(prompt, imageDataUrl) => Promise<string|null> — src/ui/kfd-module/kfd-flow-logic.js의 callKfdGemini와 동일 시그니처.
 * deps: Firestore 의존성(db/doc/updateDoc) 객체. 테스트에서는 deps.updateTestResultFn으로 저장 함수를 주입할 수 있다.
 *
 * 반환: 정규화된 teacherAnalysis 객체, 또는 실패 시 null(호출측이 에러 상태를 처리해야 함).
 * 캐시 히트(test.teacherAnalysis가 이미 있음) 시에는 AI를 절대 다시 호출하지 않는다.
 */
export async function generateKfdTeacherAnalysis(test, callGemini, deps = {}) {
  if (test?.teacherAnalysis) {
    return test.teacherAnalysis;
  }

  try {
    const qa = test?.answers || test?.questionsAndAnswers || [];
    const grade = test?.studentInfo?.grade;
    const prompt = buildKfdTeacherAnalysisPrompt({ grade, qa });

    const raw = await callGemini(prompt, test?.drawing);
    if (!raw) return null;

    const parsed = parseKfdJson(raw);
    const normalized = normalizeTeacherAnalysis(parsed);
    if (!normalized) return null;

    const updateFn = deps.updateTestResultFn || updateTestResult;
    await updateFn('kfd', test.id, {
      teacherAnalysis: normalized,
      teacherReportGeneratedAt: new Date().toISOString(),
    }, deps);

    return normalized;
  } catch {
    // AI 호출/파싱/저장 중 어떤 실패도 null로 수렴 — 호출측이 에러 상태를 표시해야 한다.
    return null;
  }
}
