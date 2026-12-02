import { describe, it, expect } from 'vitest';
import { buildDemoDataset } from '../../src/app/demo/demo-seed.js';

/*
 * 체험 교사 화면의 '검사 결과' 탭은 보고서가 있으면 위험도 칩/보기, 없으면 '생성'을 띄운다.
 * 체험에는 AI가 없어 생성하면 틀만 채운 글이 나오므로, 완료된 검사마다 보고서를 미리 만들어
 * 둔다. 각 화면이 보고서를 찾는 열쇠(문서 ID, 연결 ID)와 글의 품질을 여기서 고정한다.
 */
// 보고서 원형의 연결 키와 창작 시나리오를 검증한다. 실제 AI 출력은 별도 회귀 테스트를 쓴다.
const db = buildDemoDataset({ now: Date.parse('2026-09-30T03:00:00Z'), useAiReports: false });
const allText = JSON.stringify({
  a: db.ai_analysis_results, c: db.comprehensive_reports, p: db.personalityTeacherReports,
  r: db.relationshipTeacherReports, k: Object.values(db.kfd_tests).map((t) => t.teacherAnalysis),
});

describe('체험 교사용 보고서', () => {
  it('SCT·HTP 검사마다 앱이 찾는 문서 ID로 분석 결과가 있다', () => {
    Object.entries(db.sct_tests).forEach(([id, t]) => {
      const doc = db.ai_analysis_results[`처인초등학교_4_2_${t.student.number}_${id}_sct`];
      expect(doc?.analysisResult?.familyRelations?.analysis).toBeTruthy();
    });
    Object.entries(db.htp_tests).forEach(([id, t]) => {
      const doc = db.ai_analysis_results[`처인초등학교_4_2_${t.studentInfo.number}_${id}_htp`];
      expect(doc?.analysisResult?.houseInterpretation).toBeTruthy();
    });
  });

  it('SCT와 HTP를 모두 한 학생은 종합 보고서가 있다(두 저장 키 모두)', () => {
    const htpNumbers = Object.values(db.htp_tests).map((t) => t.studentInfo.number);
    const sctNumbers = new Set(Object.values(db.sct_tests).map((t) => t.student.number));
    htpNumbers.filter((n) => sctNumbers.has(n)).forEach((n) => {
      const doc = db.comprehensive_reports[`comprehensive_처인초등학교_4_2_${n}`];
      expect(doc.report.overallScore).toBeGreaterThan(0);
      expect(doc.comprehensiveData).toBe(doc.report);
    });
  });

  it('성격·교우관계 보고서는 그 학생의 검사 문서와 연결된다', () => {
    const personalityIds = new Set(Object.keys(db.personalityResults));
    Object.values(db.personalityTeacherReports).forEach((r) => expect(personalityIds.has(r.personalityResultId)).toBe(true));
    expect(Object.keys(db.personalityTeacherReports)).toHaveLength(personalityIds.size);

    const latestMonth = Object.values(db.relationshipResults).map((r) => r.month).sort().pop();
    const latestIds = Object.entries(db.relationshipResults).filter(([, r]) => r.month === latestMonth).map(([id]) => id);
    expect(Object.values(db.relationshipTeacherReports).map((r) => r.relationshipResultId).sort()).toEqual(latestIds.sort());
  });

  it('가족 그림검사에는 교사용 분석이 붙어 있다', () => {
    Object.values(db.kfd_tests).forEach((t) => {
      expect(t.teacherAnalysis.summary).toBeTruthy();
      expect(Object.keys(t.teacherAnalysis.areas)).toEqual(['actions', 'styles', 'symbols', 'dynamics', 'figures']);
    });
  });

  it('틀만 채운 문구나 기계적인 조사 표기가 없다', () => {
    expect(allText).not.toContain('(예시)');
    expect(allText).not.toContain('분석하고 있습니다');
    expect(allText).not.toMatch(/\(를\)|\(가\)|\(은\)|\(이\)/);
  });

  it('이야기가 있는 학생은 보고서도 그 이야기와 맞는다', () => {
    const eunwooSct = Object.values(db.ai_analysis_results).find((d) => d.testType === 'sct' && d.analysisResult.studentInfo.number === 9);
    expect(eunwooSct.analysisResult.riskLevel).toBe('attention');
    expect(db.comprehensive_reports['comprehensive_처인초등학교_4_2_9'].report.overallRiskLevel).toBe('attention');
    const eunwooRel = Object.values(db.relationshipTeacherReports).find((r) => r.studentNumber === 9);
    expect(eunwooRel.facts.incoming).toHaveLength(0); // 누구에게도 선택받지 못한 학생
    expect(eunwooRel.report.headline).toContain('선택받지 못했습니다');
  });
});
