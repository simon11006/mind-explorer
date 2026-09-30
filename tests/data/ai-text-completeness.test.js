import { describe, it, expect } from 'vitest';
import { trimToLastCompleteSentence, repairPersonalityAiResults } from '../../src/data/ai-text-completeness.js';

/*
 * 성격돋보기 결과지 AI 글이 토큰 한도에 걸려 문장 중간에서 끊긴 채 저장됐다
 * (2026-07~09 49건, 그 전에도 긴 글의 끝이 잘린 경우 다수). 학생 화면에서 다듬는 규칙.
 */
const LONG = '하진이는 친구들과 함께 놀 때 에너지가 넘쳐요. 새로운 친구에게도 먼저 다가가요!';

describe('trimToLastCompleteSentence', () => {
  it('완결된 글은 그대로 둔다', () => {
    expect(trimToLastCompleteSentence(LONG)).toBe(LONG);
    expect(trimToLastCompleteSentence(`${LONG} 🎉`)).toBe(`${LONG} 🎉`);
  });

  it('끝만 잘린 긴 글은 마지막 완결 문장까지만 남긴다', () => {
    expect(trimToLastCompleteSentence(`${LONG} 그리고 중요한 일을 놓치지`)).toBe(LONG);
  });

  it('거의 다 잘렸거나 머리말만 남은 글은 쓸 수 없다(null)', () => {
    expect(trimToLastCompleteSentence('권하진 학생은 아주 활')).toBeNull();
    expect(trimToLastCompleteSentence('권하진 학생의 성격 분석입니다.')).toBeNull();
    expect(trimToLastCompleteSentence('   ')).toBeNull();
  });
});

describe('repairPersonalityAiResults', () => {
  it('실제로 잘려 저장된 결과: 못 쓰는 필드는 지워 기본 문구가 나오게 한다', () => {
    const stored = {
      comprehensiveAnalysis: '안녕하세요, 권하진 학생! 성격 검사 결과',
      recommendations: "권하진에게 추천합니다.\n\n[제목1] 입체 동화책 만들기\n\n[설명1] 이 활동을 추천하는 이유는 '새로운 것을 좋아하는 성",
      traitDescriptions: { extraversion: '권하진 학생은 아주 활발한 성', openness: LONG },
      friendAdvice: `${LONG} 💬 친구와 대화`,
    };
    const repaired = repairPersonalityAiResults(stored);
    expect(repaired.comprehensiveAnalysis).toBeUndefined();
    expect(repaired.recommendations).toBeUndefined(); // 반쪽 카드 대신 기본 문구
    expect(repaired.traitDescriptions).toEqual({ openness: LONG });
    expect(repaired.friendAdvice).toBe(LONG);
    expect(stored.traitDescriptions.extraversion).toBe('권하진 학생은 아주 활발한 성'); // 원본은 건드리지 않는다
  });

  it('점수로 만든 설명이 주어지면 못 쓰는 필드를 그것으로 채운다', () => {
    const repaired = repairPersonalityAiResults(
      { comprehensiveAnalysis: '안녕하세요, 권하진 학생! 성격 검사 결과', traitDescriptions: { extraversion: '권하진 학생은 아주 활' } },
      { comprehensiveAnalysis: '점수 기반 종합', traitDescriptions: { extraversion: '점수 기반 외향성' } },
    );
    expect(repaired.comprehensiveAnalysis).toBe('점수 기반 종합');
    expect(repaired.traitDescriptions).toEqual({ extraversion: '점수 기반 외향성' });
  });

  it('없거나 이상한 값은 그대로 돌려준다', () => {
    expect(repairPersonalityAiResults(undefined)).toBeUndefined();
    expect(repairPersonalityAiResults(null)).toBeNull();
  });
});
