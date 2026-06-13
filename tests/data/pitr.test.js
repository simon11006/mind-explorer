import { describe, it, expect } from 'vitest';
import { buildPitrPayload, PITR_QUESTIONS } from '../../src/tests/pitr.js';

describe('PITR_QUESTIONS — 보조 질문(spec §3)', () => {
  it('4문항, 각 id/text 보유', () => {
    expect(PITR_QUESTIONS.length).toBe(4);
    expect(PITR_QUESTIONS.map(q => q.id)).toEqual(['q1', 'q2', 'q3', 'q4']);
    for (const q of PITR_QUESTIONS) expect(typeof q.text).toBe('string');
  });
});

describe('buildPitrPayload — 저장 페이로드(spec §4, htp_tests 골격)', () => {
  const student = { school: 'S초', grade: 3, class: 1, number: 7, name: '김하나' };
  const now = new Date(2026, 2, 5, 10, 30); // 2026-03-05 local
  const answers = { q1: '엄청 세게', q2: '조금 무서워', q3: '우산이 있어요', q4: '친구랑 놀고 싶어요' };
  const p = buildPitrPayload(student, 'data:image/png;base64,AAAA', answers, now);

  it('testType=pitr, student 보존, 공유 플래그', () => {
    expect(p.testType).toBe('pitr');
    expect(p.student).toEqual(student);
    expect(p.shared).toBe(true);
  });
  it('drawings.pitr에 dataURL', () => {
    expect(p.drawings.pitr).toBe('data:image/png;base64,AAAA');
  });
  it('responses는 질문문+답변 쌍 (어댑터/교사뷰가 읽는 형태)', () => {
    expect(p.responses.q1).toEqual({ question: PITR_QUESTIONS[0].text, answer: '엄청 세게' });
    expect(p.responses.q4.answer).toBe('친구랑 놀고 싶어요');
  });
  it('미답변 문항은 빈 문자열', () => {
    const p2 = buildPitrPayload(student, 'x', { q1: '응' }, now);
    expect(p2.responses.q2.answer).toBe('');
  });
  it('date는 로컬 YYYY-MM-DD (어댑터 getYMD가 읽는 필드)', () => {
    expect(p.date).toBe('2026-03-05');
  });
  it('createdAt/completedAt은 ISO 문자열, analysis는 1차 null', () => {
    expect(typeof p.createdAt).toBe('string');
    expect(p.createdAt).toContain('T');
    expect(p.analysis).toBeNull();
  });
});
