import { describe, it, expect } from 'vitest';
import { buildKfdPayload, renderKfdResultHTML, KFD_QUESTIONS } from '../../src/tests/kfd.js';

describe('KFD — 가족 동적화 (그림검사 팩토리 설정)', () => {
  const student = { school: 'S초', grade: 4, class: 2, number: 3, name: '이가족' };
  const now = new Date(2026, 5, 13, 9, 0); // 2026-06-13

  it('질문 4개, id q1~q4', () => {
    expect(KFD_QUESTIONS.map(q => q.id)).toEqual(['q1', 'q2', 'q3', 'q4']);
  });

  it('payload: testType=kfd, drawings.kfd, date, analysis null, source', () => {
    const p = buildKfdPayload(student, 'data:image/png;base64,BBB', KFD_QUESTIONS, { q1: '엄마 아빠 나' }, now);
    expect(p.testType).toBe('kfd');
    expect(p.drawings.kfd).toBe('data:image/png;base64,BBB');
    expect(p.responses.q1).toEqual({ question: KFD_QUESTIONS[0].text, answer: '엄마 아빠 나', source: 'standard' });
    expect(p.responses.q2.answer).toBe('');
    expect(p.date).toBe('2026-06-13');
    expect(p.analysis).toBeNull();
    expect(p.student).toEqual(student);
  });

  it('결과 렌더: 제목/그림/문답/이스케이프 — 저장된 응답만 순회', () => {
    const html = renderKfdResultHTML({
      drawings: { kfd: 'data:image/png;base64,BBB' },
      date: '2026-06-13',
      responses: {
        q1: { question: KFD_QUESTIONS[0].text, answer: '<b>가족</b>', source: 'standard' },
        q2: { question: KFD_QUESTIONS[1].text, answer: '', source: 'standard' },
      },
    });
    expect(html).toContain('우리 가족');
    expect(html).toContain('data:image/png;base64,BBB');
    expect(html).toContain('&lt;b&gt;가족&lt;/b&gt;'); // 답변 이스케이프
    expect(html).toContain(KFD_QUESTIONS[1].text);     // 질문문은 저장된 것 사용
    expect(html).toContain('(응답 없음)');              // q2 빈 답변
  });
});
