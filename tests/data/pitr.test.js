import { describe, it, expect } from 'vitest';
import { buildPitrPayload, PITR_QUESTIONS } from '../../src/tests/pitr.js';

describe('PITR_QUESTIONS — 표준 질문 4개(고정)', () => {
  it('4문항, 각 id/text 보유', () => {
    expect(PITR_QUESTIONS.length).toBe(4);
    expect(PITR_QUESTIONS.map(q => q.id)).toEqual(['q1', 'q2', 'q3', 'q4']);
    for (const q of PITR_QUESTIONS) expect(typeof q.text).toBe('string');
  });
});

describe('buildPitrPayload — 저장 페이로드(htp_tests 골격, asked = 표준 + AI추가)', () => {
  const student = { school: 'S초', grade: 3, class: 1, number: 7, name: '김하나' };
  const now = new Date(2026, 2, 5, 10, 30); // 2026-03-05 local
  // 실제로 학생에게 보인 질문 = 표준 4개 + AI 추가 2개
  const asked = [
    ...PITR_QUESTIONS,
    { id: 'ai1', text: '우산은 무슨 색인가요?', source: 'ai' },
    { id: 'ai2', text: '비구름은 어디에 있나요?', source: 'ai' },
  ];
  const answers = { q1: '엄청 세게', q2: '조금 무서워', q3: '우산이 있어요', q4: '친구랑 놀고 싶어요', ai1: '노란색', ai2: '위쪽' };
  const p = buildPitrPayload(student, 'data:image/png;base64,AAAA', asked, answers, now);

  it('testType=pitr, student 보존, 공유 플래그', () => {
    expect(p.testType).toBe('pitr');
    expect(p.student).toEqual(student);
    expect(p.shared).toBe(true);
  });
  it('drawings.pitr에 dataURL', () => {
    expect(p.drawings.pitr).toBe('data:image/png;base64,AAAA');
  });
  it('responses는 질문문+답변+출처(standard/ai) 쌍', () => {
    expect(p.responses.q1).toEqual({ question: PITR_QUESTIONS[0].text, answer: '엄청 세게', source: 'standard' });
    expect(p.responses.ai1).toEqual({ question: '우산은 무슨 색인가요?', answer: '노란색', source: 'ai' });
  });
  it('AI 추가 질문도 저장된다(질문문이 문서에 보존됨 → 교사뷰가 그대로 표시)', () => {
    expect(Object.keys(p.responses)).toEqual(['q1', 'q2', 'q3', 'q4', 'ai1', 'ai2']);
    expect(p.responses.ai2.question).toBe('비구름은 어디에 있나요?');
  });
  it('미답변 문항은 빈 문자열', () => {
    const p2 = buildPitrPayload(student, 'x', PITR_QUESTIONS, { q1: '응' }, now);
    expect(p2.responses.q2.answer).toBe('');
  });
  it('date는 로컬 YYYY-MM-DD', () => {
    expect(p.date).toBe('2026-03-05');
  });
  it('createdAt/completedAt은 ISO 문자열, analysis는 null(사후 분석 별도)', () => {
    expect(typeof p.createdAt).toBe('string');
    expect(p.createdAt).toContain('T');
    expect(p.analysis).toBeNull();
  });
});
