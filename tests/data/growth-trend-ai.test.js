// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { buildSchoolStatsText, buildSchoolSummaryPrompt, buildGradeStatsText, buildGradeSummaryPrompt } from '../../src/data/growth-trend-ai.js';
import { formatMonth } from '../../src/data/growth-trend-stats.js';

function getMonthFromDate(dateStr) {
  return String(dateStr).slice(0, 7);
}
function classifyEmotion(emotion) {
  return emotion === '행복해' ? 'positive' : 'negative';
}

describe('buildSchoolStatsText', () => {
  it('includes student/emotion counts and per-month positive rates', () => {
    const text = buildSchoolStatsText({
      studentData: [{}, {}],
      emotionData: [{ date: '2026-03-01', emotion: '행복해' }],
      worryData: [],
      sctTests: [],
      htpTests: [],
      relationshipData: [],
      months: ['2026-03'],
      formatMonth,
      getMonthFromDate,
      classifyEmotion,
    });
    expect(text).toContain('전체 학생 수: 2명');
    expect(text).toContain('100%');
  });
});

describe('buildSchoolSummaryPrompt', () => {
  it('embeds the school name and period into the prompt', () => {
    const prompt = buildSchoolSummaryPrompt({
      selectedSchool: '한국초', startMonth: '2026-03', endMonth: '2026-07', formatMonth, statsText: '통계',
    });
    expect(prompt).toContain('한국초');
    expect(prompt).toContain('통계');
  });
});

describe('buildGradeStatsText / buildGradeSummaryPrompt', () => {
  it('scopes stats text to the given grade', () => {
    const text = buildGradeStatsText({
      grade: 4,
      studentData: [{ grade: '4' }, { grade: '5' }],
      gradeEmotions: [],
      months: [],
      formatMonth,
      getMonthFromDate,
      classifyEmotion,
    });
    expect(text).toContain('4학년 분석 데이터');
    expect(text).toContain('학생 수: 1명');
  });

  it('builds a grade-specific summary prompt', () => {
    const prompt = buildGradeSummaryPrompt({ grade: 4, startMonth: '2026-03', endMonth: '2026-07', formatMonth, statsText: '통계' });
    expect(prompt).toContain('4학년');
  });
});
