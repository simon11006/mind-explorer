import generated from './demo-ai-reports.json' with { type: 'json' };

// 실제 관리자 API가 가상 입력·그림을 분석한 결과. 날짜와 학생 연결 키는 현재 시드 것을 유지한다.
export function applyRealDemoReports(dataset) {
  for (const [number, entry] of Object.entries(generated.students)) {
    const reports = entry.reports;
    const provenance = { source: 'real-ai', provider: entry.provider, model: entry.model, generatedAt: entry.generatedAt };
    const n = Number(number);
    const sct = dataset.sct_tests[`demo-sct-${number.padStart(2, '0')}`];
    const htp = dataset.htp_tests[`demo-htp-${number.padStart(2, '0')}`];
    const kfd = dataset.kfd_tests[`demo-kfd-${number.padStart(2, '0')}`];
    const pitr = dataset.pitr_tests[`demo-pitr-${number.padStart(2, '0')}`];
    const personality = Object.values(dataset.personalityResults).find((x) => x.studentNumber === n);
    if (sct && reports.sctStudent) { sct.analysis = reports.sctStudent; sct.aiProvenance = provenance; }
    if (htp && reports.htpStudent) { htp.analysis.comprehensive = reports.htpStudent; htp.aiProvenance = provenance; }
    if (kfd && reports.kfdStudent) { kfd.analysis = reports.kfdStudent; kfd.teacherAnalysis = reports.kfdTeacher; kfd.aiProvenance = provenance; }
    if (pitr && reports.pitrStudent) {
      pitr.analysis.studentReport = reports.pitrStudent;
      pitr.teacherAnalysis = reports.pitrTeacher;
      pitr.analysis.teacherReport = { summary: reports.pitrTeacher.summary, conversationStarters: reports.pitrTeacher.conversationStarters, supportPlan: reports.pitrTeacher.supportPlan };
      pitr.analysis.riskSignals = { level: reports.pitrTeacher.riskLevel, reasons: reports.pitrTeacher.attentionPoints };
      pitr.analysis.model = entry.model;
      pitr.aiProvenance = provenance;
    }
    if (personality && reports.personalityStudent) { personality.aiResults = reports.personalityStudent; personality.analysis = reports.personalityStudent.comprehensiveAnalysis; personality.aiProvenance = provenance; }
    for (const doc of Object.values(dataset.ai_analysis_results)) {
      if (Number(doc.studentInfo.number) !== n) continue;
      const analysis = doc.testType === 'sct' ? reports.sctTeacher : reports.htpTeacher;
      if (analysis) {
        const previous = doc.analysisResult;
        doc.analysisResult = { ...previous, ...analysis, aiProvenance: provenance };
        for (const field of ['formalAnalysis', 'contentAnalysis']) {
          if (previous[field]) doc.analysisResult[field] = { ...previous[field], ...analysis[field] };
        }
      }
    }
    const comprehensive = Object.values(dataset.comprehensive_reports).find((x) => x.studentNumber === n);
    if (comprehensive && reports.comprehensive) {
      comprehensive.report = { ...comprehensive.report, ...reports.comprehensive, aiProvenance: provenance };
      comprehensive.report.sctAnalysis = Object.values(dataset.ai_analysis_results).find((x) => x.testType === 'sct' && Number(x.studentInfo.number) === n)?.analysisResult;
      comprehensive.report.htpAnalysis = Object.values(dataset.ai_analysis_results).find((x) => x.testType === 'htp' && Number(x.studentInfo.number) === n)?.analysisResult;
      comprehensive.comprehensiveData = comprehensive.report;
    }
    const ptr = Object.values(dataset.personalityTeacherReports).find((x) => Number(x.studentInfo.number) === n);
    if (ptr && reports.personalityTeacher) { ptr.aiAnalysis = reports.personalityTeacher; ptr.aiProvenance = provenance; }
    const rtr = Object.values(dataset.relationshipTeacherReports).find((x) => x.studentNumber === n);
    if (rtr && reports.relationshipTeacher) { rtr.report = reports.relationshipTeacher; rtr.aiProvenance = provenance; }
    const relationship = Object.values(dataset.relationshipResults).filter((x) => x.studentNumber === n).sort((a, b) => b.month.localeCompare(a.month))[0];
    if (relationship && reports.relationshipStudent) {
      relationship.analysis = { ...relationship.analysis, ...reports.relationshipStudent };
      relationship.friendRecommendations = reports.friendRecommendations;
      relationship.aiProvenance = provenance;
    }
  }
  return dataset;
}
