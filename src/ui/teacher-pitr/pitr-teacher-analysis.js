import { buildPitrTeacherAnalysisPrompt } from '../../data/pitr-prompts.js';
import { parsePitrJson, normalizePitrTeacherAnalysis } from '../../data/pitr-result-helpers.js';
import { updateTestResult } from '../../data/test-results-repository.js';

export async function generatePitrTeacherAnalysis(test, callGemini, deps = {}) {
  if (test?.teacherAnalysis) {
    return test.teacherAnalysis;
  }

  try {
    const qa = Array.isArray(test?.responses) ? test.responses : Object.values(test?.responses || {});
    const grade = test?.student?.grade;
    const drawing = test?.drawing?.pitr || test?.drawings?.pitr;
    const prompt = buildPitrTeacherAnalysisPrompt({ grade, qa });
    const raw = await callGemini(prompt, drawing);
    const normalized = raw ? normalizePitrTeacherAnalysis(parsePitrJson(raw)) : null;

    const fallback = normalized || normalizePitrTeacherAnalysis({
      summary: test?.analysis?.teacherReport?.summary || '기본 분석 결과를 바탕으로 교사용 보고서를 구성했습니다. 본 결과는 진단이 아니라 상담 대화를 돕는 참고 자료입니다.',
      areas: {
        stress: { observed: test?.analysis?.teacherReport?.stressObservation || '', interpretation: '학생 답변과 그림을 함께 확인하며 스트레스 지각을 추가로 탐색할 수 있습니다.', note: 'PDI 답변을 우선 참고하세요.' },
        resources: { observed: test?.analysis?.teacherReport?.resourceObservation || '', interpretation: '보호물 언급은 학생이 인식하는 대처 자원의 단서일 수 있습니다.', note: '자원 활용 가능성을 대화로 확인합니다.' },
        selfImage: { observed: test?.analysis?.teacherReport?.selfImageObservation || '', interpretation: '그림 속 인물 설명은 현재 자기상과 정서 상태의 단서일 수 있습니다.', note: '표정·위치·크기는 단독 해석하지 않습니다.' },
        additionalStressors: { observed: '구름, 번개, 웅덩이 등 부가 요소는 저장된 그림 원본에서 직접 확인이 필요합니다.', interpretation: '부가 요소는 스트레스 표현일 수도 있으나 아동의 놀이적 표현일 수 있습니다.', note: '학생에게 의미를 직접 물어보세요.' },
        pdi: { observed: test?.analysis?.teacherReport?.pdiReflection || '', interpretation: '학생의 말은 그림 해석을 보정하는 핵심 자료입니다.', note: '답변과 그림이 다를 때는 단정보다 추가 질문을 사용합니다.' },
      },
      strengths: ['그림과 답변으로 자신의 경험을 표현했습니다.'],
      attentionPoints: test?.analysis?.riskSignals?.level === 'attention' ? test.analysis.riskSignals.reasons || [] : [],
      conversationStarters: test?.analysis?.teacherReport?.conversationStarters || [],
      supportPlan: test?.analysis?.teacherReport?.supportPlan || [],
      riskLevel: test?.analysis?.riskSignals?.level === 'attention' ? 'attention' : 'normal',
      safetyNote: '',
    });

    const updateFn = deps.updateTestResultFn || updateTestResult;
    await updateFn('pitr', test.id, {
      teacherAnalysis: fallback,
      teacherReportGeneratedAt: new Date().toISOString(),
    }, deps);
    return fallback;
  } catch (error) {
    console.error('PITR 교사용 분석 생성 오류:', error);
    return null;
  }
}
