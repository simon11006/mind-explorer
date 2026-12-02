import { describe, it, expect } from 'vitest';
import generated from '../../src/app/demo/demo-ai-reports.json';
import { buildDemoDataset } from '../../src/app/demo/demo-seed.js';
import { validateDemoReportShape } from '../../tools/demo-report-schema.mjs';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { refreshDemoSchool } from '../../src/app/demo/demo-dataset-upgrade.js';

const now = Date.parse('2026-12-02T00:00:00Z');
const base = buildDemoDataset({ now, useAiReports: false });
const actual = buildDemoDataset({ now });
const entries = (collection) => Object.values(actual[collection]);

describe('가상 입력을 실제 AI로 분석한 초기 보고서', () => {
  it('가상 학생 20명 모두 실제 모델과 생성 시각이 기록되어 있다', () => {
    expect(Object.keys(generated.students)).toHaveLength(20);
    for (const entry of Object.values(generated.students)) {
      expect(['gemini', 'openai']).toContain(entry.provider);
      expect(entry.model).toBeTruthy();
      expect(Number.isNaN(Date.parse(entry.generatedAt))).toBe(false);
    }
  });

  it('실제 보고서 파서·뷰가 요구하는 필드 타입과 영역 구조를 모두 지킨다', () => {
    for (const [id, test] of Object.entries(base.sct_tests)) {
      expect(() => validateDemoReportShape(test.analysis, actual.sct_tests[id].analysis, id)).not.toThrow();
    }
    for (const [id, test] of Object.entries(base.htp_tests)) {
      expect(() => validateDemoReportShape(test.analysis.comprehensive, actual.htp_tests[id].analysis.comprehensive, id)).not.toThrow();
    }
    for (const collection of ['kfd_tests', 'pitr_tests']) {
      for (const [id, test] of Object.entries(base[collection])) {
        expect(() => validateDemoReportShape(test.teacherAnalysis, actual[collection][id].teacherAnalysis, id)).not.toThrow();
        const template = collection === 'kfd_tests' ? test.analysis : test.analysis.studentReport;
        const value = collection === 'kfd_tests' ? actual[collection][id].analysis : actual[collection][id].analysis.studentReport;
        expect(() => validateDemoReportShape(template, value, id)).not.toThrow();
      }
    }
    for (const collection of ['personalityResults', 'personalityTeacherReports', 'relationshipTeacherReports']) {
      const field = collection === 'personalityResults' ? 'aiResults' : collection === 'personalityTeacherReports' ? 'aiAnalysis' : 'report';
      for (const [id, test] of Object.entries(base[collection])) {
        expect(() => validateDemoReportShape(test[field], actual[collection][id][field], id)).not.toThrow();
      }
    }
  });

  it('완료된 검사와 교사용 보고서가 모두 실제 AI 출처를 갖고 종합 보고서가 같은 분석을 참조한다', () => {
    for (const collection of ['sct_tests', 'htp_tests', 'pitr_tests', 'kfd_tests', 'personalityResults']) {
      expect(entries(collection).every((x) => x.aiProvenance?.source === 'real-ai')).toBe(true);
    }
    expect(entries('ai_analysis_results').every((x) => x.analysisResult.aiProvenance?.source === 'real-ai')).toBe(true);
    for (const report of entries('comprehensive_reports')) {
      expect(report.report.aiProvenance.source).toBe('real-ai');
      expect(report.report.sctAnalysis.aiProvenance.source).toBe('real-ai');
      expect(report.report.htpAnalysis.aiProvenance.source).toBe('real-ai');
      expect(report.report.overallScore).toBeGreaterThanOrEqual(1);
      expect(report.report.overallScore).toBeLessThanOrEqual(10);
    }
    expect(JSON.stringify(generated)).not.toMatch(/AIza|sk-proj-|체험 모드 예시 결과|\(예시\)/);
  });

  it('기존 체험의 학교·복합 키만 바꾸고 직접 쓴 글과 기록을 보존한다', () => {
    const fs = createFakeFirestore();
    fs.seed({ students: { mine: { school: '체험초', name: '가상학생', reason: '체험초에서 적었던 내 문장' } }, emotions: { mine: { studentId: '체험초_4_2_2', reason: '내 기록' } }, comprehensive_reports: { comprehensive_체험초_4_2_2: { report: '내가 만든 보고서' } } });
    const items = new Map([['currentUser', JSON.stringify({ school: '체험초', id: 'demo-s02' })]]);
    const storage = { length: items.size, key: (i) => [...items.keys()][i], getItem: (key) => items.get(key), setItem: (key, value) => items.set(key, value) };
    expect(refreshDemoSchool(fs, storage)).toBe(true);
    const data = JSON.parse(fs.serialize());
    expect(data.students.mine).toMatchObject({ school: '처인초등학교', reason: '체험초에서 적었던 내 문장' });
    expect(data.emotions.mine).toMatchObject({ studentId: '처인초등학교_4_2_2', reason: '내 기록' });
    expect(data.comprehensive_reports.comprehensive_처인초등학교_4_2_2.report).toBe('내가 만든 보고서');
    expect(JSON.parse(items.get('currentUser')).school).toBe('처인초등학교');
    expect(refreshDemoSchool(fs, storage)).toBe(false);
  });

  it.each(['2026-12-01T00:10:00+09:00', '2027-03-01T00:00:00+09:00'])('분기 경계 %s에도 성격검사와 보고서가 조회 기간에 들어간다', (when) => {
    const ds = buildDemoDataset({ now: Date.parse(when) });
    expect(Object.values(ds.personalityResults).every((x) => x.timestamp.slice(0, 10) === new Date(when).toISOString().slice(0, 10))).toBe(true);
  });
});
