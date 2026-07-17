// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { buildPersonalityInsightHTML } from '../../src/ui/personality-result/insight-html.js';

describe('buildPersonalityInsightHTML (교사 보고서용 정적 렌더)', () => {
  it('60문항 답안이면 하위요인 + 신뢰도 패널 HTML을 반환한다', () => {
    const html = buildPersonalityInsightHTML(Array(60).fill(4));
    expect(html).toContain('personality-insight-panel');
    expect(html).toContain('pi-facet-domain');
    expect(html).toContain('pi-reliability');
  });

  it('44문항(레거시) 답안이면 신뢰도 카드만 반환한다', () => {
    const html = buildPersonalityInsightHTML(Array.from({ length: 44 }, (_, i) => (i % 3) + 2));
    expect(html).toContain('pi-reliability');
    expect(html).not.toContain('pi-facet-domain');
  });

  it('답안이 배열이 아니거나 비어 있으면 빈 문자열을 반환한다', () => {
    expect(buildPersonalityInsightHTML({})).toBe('');
    expect(buildPersonalityInsightHTML(null)).toBe('');
    expect(buildPersonalityInsightHTML([])).toBe('');
  });
});
