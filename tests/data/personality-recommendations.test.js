import { describe, it, expect } from 'vitest';
import {
  getFallbackRecommendations, parsePersonalityRecommendation, formatActivityContent,
  formatRecommendationCards,
} from '../../src/data/personality-recommendations.js';

describe('getFallbackRecommendations', () => {
  it('returns Korean by default', () => {
    expect(getFallbackRecommendations('ko')).toContain('만들기와 그리기');
  });

  it('returns English for "en"', () => {
    expect(getFallbackRecommendations('en')).toContain('Arts and Crafts');
  });

  it('returns Thai for "th"', () => {
    expect(getFallbackRecommendations('th')).toContain('งานศิลปะและงานฝีมือ');
  });

  it('falls back to Korean for an unrecognized language', () => {
    expect(getFallbackRecommendations('fr')).toContain('만들기와 그리기');
  });
});

describe('parsePersonalityRecommendation', () => {
  it('extracts title/description pairs from [제목N]/[설명N] markers', () => {
    const text = '[제목1] 그림 그리기\n[설명1] 색칠하기를 해보세요\n[제목2] 운동하기\n[설명2] 친구와 놀아요';
    const result = parsePersonalityRecommendation(text);
    expect(result).toEqual([
      { title: '그림 그리기', description: '색칠하기를 해보세요' },
      { title: '운동하기', description: '친구와 놀아요' },
    ]);
  });

  it('returns an empty array when no markers are present', () => {
    expect(parsePersonalityRecommendation('아무 형식 없는 텍스트')).toEqual([]);
  });

  it('only parses up to 3 activities', () => {
    const text = '[제목1] A [설명1] a [제목2] B [설명2] b [제목3] C [설명3] c [제목4] D [설명4] d';
    expect(parsePersonalityRecommendation(text)).toHaveLength(3);
  });
});

describe('formatActivityContent', () => {
  it('returns the default placeholder for empty input', () => {
    expect(formatActivityContent('')).toContain('재미있는 활동을 통해 성장해보세요');
  });

  it('wraps a single short sentence as-is', () => {
    expect(formatActivityContent('짧은 설명')).toBe('<p class="activity-summary">짧은 설명</p>');
  });

  it('splits multi-sentence text into a summary plus point list', () => {
    const description = '이것은 첫 문장입니다. 이것은 두번째 포인트입니다. 이것은 세번째 포인트입니다.';
    const html = formatActivityContent(description);
    expect(html).toContain('activity-summary');
    expect(html).toContain('activity-points');
    expect(html).toContain('✨');
  });
});

describe('formatRecommendationCards', () => {
  it('returns an empty string for falsy input', () => {
    expect(formatRecommendationCards('', null)).toBe('');
  });

  it('renders 3 cards, filling missing ones with Korean defaults when t is not provided', () => {
    const text = '[제목1] 그림 그리기\n[설명1] 색칠하기를 해보세요';
    const html = formatRecommendationCards(text, null);
    expect(html).toContain('그림 그리기');
    expect(html).toContain('재미있는 몸놀이'); // 2번째 카드 기본값(첫 슬롯이 파싱 결과로 채워졌으므로)
    expect(html).toContain('맞춤형 학습법'); // 3번째 카드 기본값
    expect((html.match(/personality-activity-card/g) || []).length).toBe(3);
  });

  it('routes category/default labels through the injected t function when provided', () => {
    const t = (key) => `T:${key}`;
    const html = formatRecommendationCards('아무 형식 없는 텍스트', t);
    expect(html).toContain('T:personality.recommendations.categories.creative');
    expect(html).toContain('T:personality.recommendations.defaultTitles.creative');
  });
});
