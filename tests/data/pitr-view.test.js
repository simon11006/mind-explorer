import { describe, it, expect } from 'vitest';
import { renderPitrResultHTML } from '../../src/tests/pitr.js';
import { PITR_QUESTIONS } from '../../src/tests/pitr.js';

describe('renderPitrResultHTML — 교사 열람용 PITR 결과 렌더(순수, doc→HTML)', () => {
  const doc = {
    student: { name: '김하나', grade: 3, class: 1, number: 7 },
    drawings: { pitr: 'data:image/png;base64,AAA' },
    responses: {
      q1: { question: PITR_QUESTIONS[0].text, answer: '엄청 세게' },
      q2: { question: PITR_QUESTIONS[1].text, answer: '' },
      q3: { question: PITR_QUESTIONS[2].text, answer: '우산이 있어요' },
      q4: { question: PITR_QUESTIONS[3].text, answer: '놀고 싶어요' },
    },
    date: '2026-03-05',
  };

  it('그림 이미지(dataURL)를 포함한다', () => {
    const html = renderPitrResultHTML(doc);
    expect(html).toContain('data:image/png;base64,AAA');
    expect(html).toContain('<img');
  });

  it('4개 질문과 답변을 모두 표시한다', () => {
    const html = renderPitrResultHTML(doc);
    for (const q of PITR_QUESTIONS) expect(html).toContain(q.text);
    expect(html).toContain('엄청 세게');
    expect(html).toContain('우산이 있어요');
  });

  it('빈 답변은 "(응답 없음)"으로 표시', () => {
    const html = renderPitrResultHTML(doc);
    expect(html).toContain('(응답 없음)');
  });

  it('HTML 특수문자는 이스케이프된다(XSS 방지)', () => {
    const evil = { ...doc, responses: { q1: { question: 'q', answer: '<script>alert(1)</script>' } } };
    const html = renderPitrResultHTML(evil);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('drawings/responses가 없어도 깨지지 않는다', () => {
    expect(() => renderPitrResultHTML({})).not.toThrow();
    expect(renderPitrResultHTML({})).toContain('그림 없음');
  });

  it('날짜를 표시한다', () => {
    expect(renderPitrResultHTML(doc)).toContain('2026-03-05');
  });
});
