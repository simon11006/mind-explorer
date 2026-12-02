// 관리자에 등록된 실제 API로 가상 자료만 분석한다. 키는 메모리에서만 사용하고 출력·저장하지 않는다.
// node tools/generate-demo-ai-reports.mjs [학생번호 ...] (생략하면 전원)
import { readFile, writeFile } from 'node:fs/promises';
import { buildDemoDataset } from '../src/app/demo/demo-seed.js';
import { createAiFetch, detectAiProvider } from '../src/services/ai-gateway.js';
import { loadDemoAiSettings } from '../server/demo-ai-handler.js';
import { getRiskLevelFromScore } from '../src/lib/risk-level.js';
import { calculateComprehensiveScoreFromDomains } from '../src/data/comprehensive-score.js';
import { createDemoReportSchema, validateDemoReportShape } from './demo-report-schema.mjs';

const outputUrl = new URL('../src/app/demo/demo-ai-reports.json', import.meta.url);
const output = JSON.parse(await readFile(outputUrl, 'utf8'));
const dataset = buildDemoDataset({ now: Date.parse('2026-12-02T00:00:00Z'), useAiReports: false });
const settings = await loadDemoAiSettings();
if (settings.status !== 'ready') throw new Error('관리자 API 키 또는 AI 동의를 확인해 주세요.');
const provider = detectAiProvider(settings.apiKey);
const model = settings.models[provider];
const aiFetch = createAiFetch({ fetchImpl: globalThis.fetch, getModels: async () => settings.models, getAccess: async () => ({ status: 'ready', apiKey: settings.apiKey }) });
const numbers = process.argv.slice(2).map(Number);
const students = Object.values(dataset.students).filter((s) => !numbers.length || numbers.includes(s.number));

// 예시 해석을 AI에 주지 않고 응답 모양만 알려 준다. 점수와 사실은 입력에서 직접 판단한다.
function shape(value, path = '') {
  if (Array.isArray(value)) return value.map((v, i) => shape(v, `${path}[${i}]`));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v, `${path}.${k}`)]));
  if (typeof value === 'number') return path.endsWith('score') || path.endsWith('Score') ? '1~10 사이 숫자' : value;
  if (typeof value === 'string') {
    if (/riskLevel|overallRiskLevel/.test(path)) return 'excellent|good|normal|attention|danger 중 하나';
    if (/categoryStatus/.test(path)) return 'excellent|good|needs_attention|needs_support 중 하나';
    return `${path}: 가상 학생의 실제 입력을 인용한 한국어 해석. 분석·종합은 3~5문장, 지도 제안은 구체적으로 작성`;
  }
  return value;
}
function omit(object, keys) { return Object.fromEntries(Object.entries(object).filter(([k]) => !keys.includes(k))); }

for (const student of students) {
  const n = student.number;
  const key = String(n).padStart(2, '0');
  const sct = dataset.sct_tests[`demo-sct-${key}`];
  const htp = dataset.htp_tests[`demo-htp-${key}`];
  const kfd = dataset.kfd_tests[`demo-kfd-${key}`];
  const pitr = dataset.pitr_tests[`demo-pitr-${key}`];
  const personality = Object.values(dataset.personalityResults).find((x) => x.studentNumber === n);
  const sctTeacher = Object.values(dataset.ai_analysis_results).find((x) => x.testType === 'sct' && x.studentInfo.number === n)?.analysisResult;
  const htpTeacher = Object.values(dataset.ai_analysis_results).find((x) => x.testType === 'htp' && x.studentInfo.number === n)?.analysisResult;
  const comprehensive = Object.values(dataset.comprehensive_reports).find((x) => x.studentNumber === n)?.report;
  const ptr = Object.values(dataset.personalityTeacherReports).find((x) => x.studentInfo.number === n);
  const rtr = Object.values(dataset.relationshipTeacherReports).find((x) => x.studentNumber === n);
  const relationship = Object.values(dataset.relationshipResults).filter((x) => x.studentNumber === n).sort((a, b) => b.month.localeCompare(a.month))[0];
  const templates = {
    ...(sct ? { sctStudent: sct.analysis, sctTeacher: omit(sctTeacher, ['analysisDate', 'studentInfo', 'observationPoints']) } : {}),
    ...(htp ? { htpStudent: htp.analysis.comprehensive, htpTeacher: omit(htpTeacher, ['analysisDate', 'studentInfo', 'drawings', 'responses']) } : {}),
    ...(kfd ? { kfdStudent: kfd.analysis, kfdTeacher: kfd.teacherAnalysis } : {}),
    ...(pitr ? { pitrStudent: pitr.analysis.studentReport, pitrTeacher: pitr.teacherAnalysis } : {}),
    ...(personality ? { personalityStudent: personality.aiResults, personalityTeacher: ptr.aiAnalysis } : {}),
    ...(comprehensive ? { comprehensive: omit(comprehensive, ['reportDate', 'sctAnalysis', 'htpAnalysis', 'scoreExplanation', 'scoreBreakdown', 'testsIncluded', 'fullReport']) } : {}),
    ...(rtr ? { relationshipTeacher: rtr.report } : {}),
    ...(relationship ? { relationshipStudent: omit(relationship.analysis, ['relationshipStyle', 'character']) } : {}),
    ...(relationship?.friendRecommendations ? { friendRecommendations: relationship.friendRecommendations } : {}),
  };
  const input = {
    student: omit(student, ['password', 'createdAt']),
    emotions: Object.values(dataset.emotions).filter((x) => x.studentNumber === n).slice(-30),
    sctResponses: sct?.responses, htpAnswers: htp?.answers, kfdAnswers: kfd?.answers, pitrResponses: pitr?.responses,
    personality: personality ? { answers: personality.answers, scores: personality.scores } : null,
    relationshipFacts: rtr?.facts,
    relationshipStyle: relationship?.relationshipStyle,
    friends: Object.values(dataset.students).map((s) => ({ number: s.number, name: s.name, scores: Object.values(dataset.personalityResults).find((p) => p.studentNumber === s.number)?.scores })),
  };
  const prompt = `마음탐험대의 가상 학급 보고서를 작성하세요. 학교명은 처인초등학교이며 인물·답변·그림은 모두 창작된 가상 자료입니다. 이 요청은 실제 AI 분석 보고서를 체험에 제공하기 위한 것입니다. 아래 입력과 첨부 그림을 직접 읽고 해석하세요. 입력에 없는 사건을 지어내지 마세요. 그림만으로 진단하거나 발달 수준을 확정하지 마세요. 학생용은 따뜻한 초등학생 눈높이, 교사용은 근거와 확인할 가설·관찰 지표·구체적 지도 방안으로 씁니다. 관계 사실의 받은 선택 수와 선택받지 못한 여부를 정확히 반영하세요. 성격 점수는 1~5 평균이며 백분위나 진단 점수가 아닙니다.\n\n입력:\n${JSON.stringify(input)}\n\n다음 JSON 모양의 모든 필드를 채워 JSON만 출력하세요. 숫자 필드는 문자열 대신 숫자로, riskLevel은 지정한 값 중 하나로 쓰세요. 검사별 일치 여부를 확인하고 영역 점수와 총점은 일관되게 작성하세요. 종합보고서 domainScores의 content는 3~4문장, classroomStrategy는 4개로 씁니다. personalityTeacher의 overallPersonality는 '핵심 조합:'과 '종합 해석:', classroomBehavior는 '학습 참여:', '또래 관계:', '교사와의 상호작용:', '정서 조절:', growthPotential은 '강점:', '부담이 커지는 조건:', '지도 전략:', '관찰 지표:' 레이블을 포함하세요. familySupport는 이유와 실행방법을 담아 최대 3개로 씁니다. 학생 htpStudent.encouragementLetter는 HTML p 태그의 4문단, personalityStudent.recommendations는 [제목1]/[설명1]부터 [제목3]/[설명3]까지 활동 방법과 기대 효과를 포함하세요. 학생에게 가상 자료라는 문구를 매 문장 반복하지 마세요.\n${JSON.stringify(shape(templates))}`;
  const parts = [{ text: prompt }];
  const drawings = { ...(htp?.drawings || {}), ...(kfd ? { kfd: kfd.drawing } : {}), ...(pitr ? { pitr: pitr.drawing.pitr } : {}) };
  for (const [type, path] of Object.entries(drawings)) {
    const bytes = await readFile(new URL(`../public${path}`, import.meta.url));
    parts.push({ text: `${type} 그림` }, { inlineData: { mimeType: 'image/png', data: bytes.toString('base64') } });
  }
  console.log(`${n}번 ${student.name}: ${model} 실제 분석 요청`);
  const response = await aiFetch('https://generativelanguage.googleapis.com/v1beta/models/demo:generateContent', {
    method: 'POST', body: JSON.stringify({ contents: [{ parts }], generationConfig: { maxOutputTokens: 16000, responseMimeType: 'application/json', responseJsonSchema: createDemoReportSchema(templates), thinkingConfig: { thinkingBudget: 0 } } }),
    signal: AbortSignal.timeout(180000),
  });
  if (!response.ok) throw new Error(`AI 응답 실패 (${response.status})`);
  const result = await response.json();
  const candidate = result.candidates?.[0];
  if (candidate?.finishReason !== 'STOP') throw new Error(`AI 보고서 미완료: ${candidate?.finishReason}`);
  const text = candidate.content.parts.map((p) => p.text || '').join('').replace(/^```json\s*|\s*```$/g, '');
  const reports = JSON.parse(text);
  validateDemoReportShape(templates, reports);
  for (const field of Object.keys(templates)) if (!reports[field] || typeof reports[field] !== 'object') throw new Error(`보고서 누락: ${field}`);
  for (const field of ['sctTeacher', 'htpTeacher']) {
    if (!reports[field]) continue;
    const scores = Object.values(reports[field]).filter((v) => v && typeof v === 'object' && typeof v.score === 'number').map((v) => v.score);
    if (scores.length !== 4 || scores.some((x) => x < 1 || x > 10)) throw new Error(`영역 점수 오류: ${field}`);
    reports[field].totalScore = Math.round(scores.reduce((a, b) => a + b, 0) / 4);
    reports[field].riskLevel = getRiskLevelFromScore(reports[field].totalScore);
  }
  if (reports.comprehensive) {
    const calculated = calculateComprehensiveScoreFromDomains(reports.comprehensive.domainScores, student.grade);
    reports.comprehensive.overallScore = calculated.score;
    reports.comprehensive.overallRiskLevel = getRiskLevelFromScore(calculated.score);
    reports.comprehensive.scoreExplanation = calculated.explanation;
    reports.comprehensive.scoreBreakdown = calculated.breakdown;
  }
  output.students[String(n)] = { provider, model, generatedAt: new Date().toISOString(), reports };
  await writeFile(outputUrl, JSON.stringify(output, null, 2) + '\n');
  console.log(`${n}번: 실제 분석 보고서 저장 완료`);
}
