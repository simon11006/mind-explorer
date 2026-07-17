import { describe, it, expect } from 'vitest';
import { parseAIAnalysis } from '../../src/data/personality-teacher-report-parser.js';

describe('parseAIAnalysis', () => {
  it('extracts all 4 sections from markdown-bolded headers', () => {
    const text = `
**1. 전체적인 성격특성**
밝고 활발한 성격입니다.
**2. 교실에서 예상되는 모습**
적극적으로 발표합니다.
**3. 성장가능성과 지원방향**
리더십을 키워주세요.
**4. 가정연계 지원방안**
1. **규칙적인 생활** - 이유: 안정감을 줍니다 - 실행방법: 매일 같은 시간에 자고 일어나기
`;
    const result = parseAIAnalysis(text);
    expect(result.overallPersonality).toContain('밝고 활발한 성격');
    expect(result.classroomBehavior).toContain('적극적으로 발표');
    expect(result.growthPotential).toContain('리더십을 키워주세요');
    expect(result.familySupport[0]).toContain('규칙적인 생활');
    expect(result.familySupport[0]).toContain('이유: 안정감을 줍니다');
    expect(result.familySupport[0]).toContain('실행방법: 매일 같은 시간에 자고 일어나기');
  });

  it('falls back to plain-text headers (no markdown bold) when ** markers are absent', () => {
    const text = `
전체적인 성격특성: 조용하고 신중한 성격입니다.
교실에서 예상되는 모습: 차분하게 경청합니다.
성장가능성과 지원방향: 발표 기회를 늘려주세요.
가정연계 지원방안:
1. 대화 시간 늘리기
2. 작은 성취 인정해주기
`;
    const result = parseAIAnalysis(text);
    expect(result.overallPersonality).toContain('조용하고 신중한 성격');
    expect(result.classroomBehavior).toContain('차분하게 경청');
    expect(result.growthPotential).toContain('발표 기회를 늘려주세요');
    expect(result.familySupport.length).toBeGreaterThan(0);
  });

  it('separates hash-style markdown headings without leaking the next heading into a section', () => {
    const text = `
### 1. 전체적인 성격특성
핵심 조합을 설명합니다.
### 2. 교실에서 예상되는 모습
학습 참여를 설명합니다.
### 3. 성장가능성과 지원방향
지도 전략을 설명합니다.
### 4. 가정연계 지원방안
1. **준비 시간 주기**
   - 이유: 새로운 상황을 살펴볼 시간이 필요합니다.
   - 실행방법: 전날 일정을 함께 확인합니다.
`;
    const result = parseAIAnalysis(text);
    expect(result.overallPersonality).toBe('핵심 조합을 설명합니다.');
    expect(result.classroomBehavior).toBe('학습 참여를 설명합니다.');
    expect(result.growthPotential).toBe('지도 전략을 설명합니다.');
    expect(result.overallPersonality).not.toContain('### 2.');
    expect(result.familySupport[0]).toContain('이유: 새로운 상황');
  });

  it('falls back to the line-based parser when numbered family-support items have no title match', () => {
    const text = `
**4. 가정연계 지원방안**
- 충분한 대화 나누기
- 칭찬을 자주 해주기
`;
    const result = parseAIAnalysis(text);
    expect(result.familySupport.length).toBeGreaterThan(0);
  });

  it('fills every section with the default placeholder when nothing matches', () => {
    const result = parseAIAnalysis('관련 없는 임의의 텍스트입니다.');
    expect(result.overallPersonality).toBe('AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.');
    expect(result.classroomBehavior).toBe('AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.');
    expect(result.growthPotential).toBe('AI 분석을 생성 중입니다. 잠시 후 다시 확인해주세요.');
    expect(result.familySupport).toEqual([
      '가정에서도 학교와 일관된 접근 방식을 유지해주세요.',
      '학생의 성격 특성을 이해하고 강점을 격려해주세요.',
      '규칙적인 생활 습관과 충분한 휴식 시간을 제공해주세요.',
      '학생과의 충분한 대화 시간을 갖고 감정을 공유해주세요.',
    ]);
  });

  it('caps family support items at 5', () => {
    const items = Array.from({ length: 8 }, (_, i) => `${i + 1}. **항목${i + 1}** - 이유: 설명 - 실행방법: 방법`).join('\n');
    const text = `**4. 가정연계 지원방안**\n${items}`;
    const result = parseAIAnalysis(text);
    expect(result.familySupport.length).toBe(5);
  });

  it('does not throw on non-string input (catches the error, returns the empty-init shape)', () => {
    // analysisText.match() throws on null before the default-fill step runs, so the catch
    // block leaves the result at its empty initial shape -- matches the pre-extraction behavior.
    const result = parseAIAnalysis(null);
    expect(result).toEqual({ overallPersonality: '', classroomBehavior: '', growthPotential: '', familySupport: [] });
  });
});
