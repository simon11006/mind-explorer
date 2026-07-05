import { describe, it, expect } from 'vitest';
import { checkSessionEmergency, checkAISeverityLevel, getEmergencyAnalysis } from '../../src/data/ai-chat-safety.js';

function session(messages) {
  return { messages };
}

describe('checkSessionEmergency', () => {
  it('returns false for a session with no messages', () => {
    expect(checkSessionEmergency(session([]))).toBe(false);
    expect(checkSessionEmergency({})).toBe(false);
  });

  it('detects an emergency keyword in any message', () => {
    expect(checkSessionEmergency(session([{ sender: 'user', content: '자해하고 싶어' }]))).toBe(true);
  });

  it('returns false for ordinary conversation', () => {
    expect(checkSessionEmergency(session([
      { sender: 'user', content: '오늘 학교에서 재밌었어요' },
      { sender: 'ai', content: '그랬군요! 무슨 일이 있었나요?' },
    ]))).toBe(false);
  });
});

describe('checkAISeverityLevel', () => {
  it('returns false when fewer than 4 messages', () => {
    expect(checkAISeverityLevel(session([{ sender: 'user', content: '힘들어' }]))).toBe(false);
  });

  it('returns true when AI response contains a severity indicator', () => {
    expect(checkAISeverityLevel(session([
      { sender: 'user', content: 'a' }, { sender: 'ai', content: 'b' },
      { sender: 'user', content: 'c' },
      { sender: 'ai', content: '전문가의 도움을 받아보는 건 어때요?' },
    ]))).toBe(true);
  });

  it('returns true when student negative-expression ratio is high', () => {
    const negs = ['힘들어', '괴로워', '아파', '슬퍼', '화나'];
    const messages = negs.flatMap((c) => [{ sender: 'user', content: c }, { sender: 'ai', content: '그렇군요' }]);
    expect(checkAISeverityLevel(session(messages))).toBe(true);
  });

  it('does not throw and returns false on malformed session', () => {
    expect(checkAISeverityLevel(session([
      { sender: 'user' }, { sender: 'ai' }, { sender: 'user' }, { sender: 'ai' },
    ]))).toBe(false);
  });
});

describe('getEmergencyAnalysis', () => {
  it('returns the no-signal shape for an empty session', () => {
    expect(getEmergencyAnalysis(session([]))).toEqual({ hasKeywords: false, foundKeywords: [], aiSeverity: false });
  });

  it('lists every matched keyword and flags hasKeywords', () => {
    const result = getEmergencyAnalysis(session([{ sender: 'user', content: '왕따 때문에 너무 무서워' }]));
    expect(result.hasKeywords).toBe(true);
    expect(result.foundKeywords).toEqual(expect.arrayContaining(['왕따', '무서워']));
  });
});
