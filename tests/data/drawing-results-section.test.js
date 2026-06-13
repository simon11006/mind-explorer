import { describe, it, expect } from 'vitest';
import { renderPitrResultsSection } from '../../src/tests/pitr.js';
import { renderKfdResultsSection } from '../../src/tests/kfd.js';

describe('renderResultsSection — 교사용 검사 기록 섹션(여러 문서, 최신순)', () => {
  const mk = (date, ans) => ({ drawings: { pitr: 'x', kfd: 'x' }, date, responses: { q1: { answer: ans } } });

  it('빈 목록 → "기록이 없습니다" + 총 0개', () => {
    const html = renderPitrResultsSection([]);
    expect(html).toContain('총 0개');
    expect(html).toContain('기록이 없습니다');
  });

  it('여러 문서를 최신순으로 렌더, 개수 표시', () => {
    const html = renderPitrResultsSection([mk('2026-03-01', '옛날'), mk('2026-12-01', '최근')]);
    expect(html).toContain('총 2개');
    // 최신(2026-12-01)이 먼저 와야 한다
    expect(html.indexOf('최근')).toBeLessThan(html.indexOf('옛날'));
  });

  it('KFD 섹션은 KFD 제목/이모지를 쓴다', () => {
    const html = renderKfdResultsSection([mk('2026-05-01', '가족')]);
    expect(html).toContain('우리 가족');
    expect(html).toContain('총 1개');
  });

  it('인자 없음/비배열도 안전', () => {
    expect(() => renderPitrResultsSection()).not.toThrow();
    expect(renderPitrResultsSection()).toContain('총 0개');
  });
});
