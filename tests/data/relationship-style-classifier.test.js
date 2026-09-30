import { describe, it, expect } from 'vitest';
import {
  classifyRelationshipStyle, summarizeChoices, extractBig5Scores,
  buildDecidedStylePromptSuffix, reconcileWithDecidedStyle,
} from '../../src/data/relationship-style-classifier.js';

/*
 * 교우관계 스타일 판정 규칙. 2026-09-30 이전 규칙은 지금 문항과 맞지 않아 운영 데이터
 * 443건이 사실상 두 유형(따뜻한친구형 152건, 최근엔 균형잡힌조화자형)으로만 나왔다.
 * 여기서는 '스타일 이름이 말하는 모습'과 판정이 맞는지를 대표 사례로 고정한다.
 */

// 5개 긍정 문항에서 11명을 고르되 서로 다른 친구 수만 바꾼 선택지
function choicesWithDistinct(distinct) {
  const ids = Array.from({ length: 11 }, (_, i) => `f${i % distinct}`);
  return {
    study: ids.slice(0, 2), play: ids.slice(2, 5), support: ids.slice(5, 7),
    leader: ids.slice(7, 9), trust: ids.slice(9, 11), avoid: ['none'],
  };
}
const AVERAGE = { extraversion: 3.5, agreeableness: 3.7, conscientiousness: 3.75, neuroticism: 3.0, openness: 3.8 };
const typical = choicesWithDistinct(5);

describe('선택 요약', () => {
  it("'none'과 빈 값은 선택으로 세지 않고, 싫은 친구(avoid) 문항은 빼고 센다", () => {
    expect(summarizeChoices({ study: ['none'], play: ['a', 'a'], avoid: ['b', 'c'] })).toEqual({ picks: 2, distinct: 1 });
    expect(summarizeChoices({ study: [{ id: 'x' }, { name: '철수' }] })).toEqual({ picks: 2, distinct: 2 });
    expect(summarizeChoices(null)).toEqual({ picks: 0, distinct: 0 });
  });
});

describe('성격돋보기 결과가 있을 때', () => {
  const cases = [
    ['active_explorer', { extraversion: 4.8, openness: 4.9 }],
    ['cheerful_companion', { extraversion: 4.9, conscientiousness: 3.0, openness: 3.8 }],
    ['creative_leader', { openness: 4.9, conscientiousness: 4.8, extraversion: 3.8 }],
    ['reliable_supporter', { conscientiousness: 4.9, agreeableness: 4.2, neuroticism: 2.2, openness: 3.6 }],
    ['caring_angel', { agreeableness: 4.9, extraversion: 3.1 }],
    ['quiet_sage', { extraversion: 2.2, openness: 4.4, conscientiousness: 4.2 }],
    ['growing_sprout', { extraversion: 2.3, neuroticism: 4.2 }],
    ['balanced_harmonizer', {}],
  ];
  it.each(cases)('%s 대표 사례', (expected, over) => {
    expect(classifyRelationshipStyle({ choices: typical, personalityScores: { ...AVERAGE, ...over } }).style).toBe(expected);
  });

  it('다정하고 친구를 두루 사귀면 다리건설자형, 다정하되 같은 친구만 고르면 따뜻한친구형', () => {
    const friendly = { ...AVERAGE, extraversion: 4.2, agreeableness: 4.4 };
    expect(classifyRelationshipStyle({ choices: choicesWithDistinct(8), personalityScores: friendly }).style).toBe('bridge_builder');
    const gentle = { ...AVERAGE, agreeableness: 4.3, extraversion: 3.2 };
    expect(classifyRelationshipStyle({ choices: choicesWithDistinct(2), personalityScores: gentle }).style).toBe('warm_friend');
  });
});

describe('성격돋보기 결과가 없을 때(친구 선택만)', () => {
  it('두루 고르면 다리건설자형, 같은 친구만 거듭 고르면 따뜻한친구형, 거의 안 고르면 성장하는새싹형', () => {
    expect(classifyRelationshipStyle({ choices: choicesWithDistinct(8) }).style).toBe('bridge_builder');
    expect(classifyRelationshipStyle({ choices: choicesWithDistinct(2) }).style).toBe('warm_friend');
    expect(classifyRelationshipStyle({ choices: { play: ['a'] } }).style).toBe('growing_sprout');
    expect(classifyRelationshipStyle({ choices: typical }).style).toBe('balanced_harmonizer');
  });

  it('판정 근거를 사람이 읽을 수 있는 문장으로 남긴다', () => {
    const { reasons } = classifyRelationshipStyle({ choices: choicesWithDistinct(8) });
    expect(reasons).toContain('성격돋보기 결과가 없어 친구 선택만으로 판정');
    expect(reasons).toContain('여러 문항에서 서로 다른 친구 8명을 두루 고름');
  });
});

describe('AI와 함께 쓰기', () => {
  it('성격 점수를 저장 위치와 상관없이 찾는다', () => {
    expect(extractBig5Scores({ scores: AVERAGE })).toBe(AVERAGE);
    expect(extractBig5Scores({ aiResults: { big5Scores: AVERAGE } })).toBe(AVERAGE);
    expect(extractBig5Scores({ scores: {} })).toBeNull();
    expect(extractBig5Scores(null)).toBeNull();
  });

  it('프롬프트에 판정된 스타일과 근거를 못박는다', () => {
    const suffix = buildDecidedStylePromptSuffix({ style: 'quiet_sage', reasons: ['근거1'] }, '조용한현자형');
    expect(suffix).toContain('"quiet_sage"');
    expect(suffix).toContain('근거1');
  });

  it('AI가 판정과 다른 스타일로 썼으면 판정된 스타일의 기본 결과로 바꾼다', () => {
    const decided = { style: 'quiet_sage', reasons: ['r'] };
    const buildDefault = (key) => ({ relationshipStyle: key, character: 'default' });
    expect(reconcileWithDecidedStyle({ relationshipStyle: 'quiet_sage', character: 'AI' }, decided, buildDefault))
      .toEqual({ relationshipStyle: 'quiet_sage', character: 'AI', styleBasis: ['r'] });
    expect(reconcileWithDecidedStyle({ relationshipStyle: 'balanced_harmonizer', character: 'AI' }, decided, buildDefault))
      .toEqual({ relationshipStyle: 'quiet_sage', character: 'default', styleBasis: ['r'] });
  });
});
