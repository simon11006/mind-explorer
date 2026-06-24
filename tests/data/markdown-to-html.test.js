import { describe, it, expect } from 'vitest';
import { processMarkdownToHtml } from '../../src/data/markdown-to-html.js';

describe('processMarkdownToHtml', () => {
  it('returns falsy input unchanged', () => {
    expect(processMarkdownToHtml('')).toBe('');
    expect(processMarkdownToHtml(null)).toBe(null);
    expect(processMarkdownToHtml(undefined)).toBe(undefined);
  });

  it('converts **bold** to <strong>', () => {
    expect(processMarkdownToHtml('이건 **중요**해요')).toBe('이건 <strong>중요</strong>해요');
  });

  it('converts remaining single *italic* to <em> after bold is consumed', () => {
    expect(processMarkdownToHtml('이건 *기울임*이에요')).toBe('이건 <em>기울임</em>이에요');
  });

  it('bolds a known Korean keyword phrase even without markdown', () => {
    expect(processMarkdownToHtml('재미있는 발견: 오늘은 신났어요'))
      .toBe('<strong>재미있는 발견:</strong> 오늘은 신났어요');
  });

  it('bolds a known English keyword phrase', () => {
    expect(processMarkdownToHtml('Key Patterns: stays positive'))
      .toBe('<strong>Key Patterns:</strong> stays positive');
  });

  it('does not double-wrap a keyword phrase that is already bolded via markdown', () => {
    const input = '**재미있는 발견:** 오늘은 신났어요';
    const result = processMarkdownToHtml(input);
    expect(result).not.toContain('<strong><strong>');
    expect(result).toBe('<strong>재미있는 발견:</strong> 오늘은 신났어요');
  });

  it('bolds numbered list headers (e.g. "1. Title")', () => {
    expect(processMarkdownToHtml('1. 첫번째 제목')).toBe('1. <strong>첫번째 제목</strong>');
  });

  it('bolds a generic colon-terminated header line', () => {
    expect(processMarkdownToHtml('나의 의견:')).toBe('<strong>나의 의견:</strong>');
  });

  it('does not re-wrap a colon-terminated line that already ends in </strong>', () => {
    const input = '<strong>나의 의견:</strong>';
    expect(processMarkdownToHtml(input)).toBe(input);
  });

  it('handles multi-line text, applying header rules per line', () => {
    const input = '감정 분석 결과:\n오늘은 즐거운 하루였어요.';
    const result = processMarkdownToHtml(input);
    expect(result).toContain('<strong>감정 분석 결과:</strong>');
    expect(result).toContain('오늘은 즐거운 하루였어요.');
  });
});
