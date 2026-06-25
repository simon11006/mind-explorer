import { describe, it, expect } from 'vitest';
import { getEmotionTagById, formatDateFriendly } from '../../src/data/worry-helpers.js';

const TAGS = [
  { id: 'worried', name: '걱정', icon: '😰', color: '#708090' },
  { id: 'angry', name: '화남', icon: '😠', color: '#FF6347' },
];

describe('getEmotionTagById', () => {
  it('finds a tag in the given tags list', () => {
    expect(getEmotionTagById('angry', TAGS)).toBe(TAGS[1]);
  });

  it('falls back to a legacy tag definition when not found in the list', () => {
    expect(getEmotionTagById('happy', TAGS)).toEqual({ id: 'happy', name: '기쁨', icon: '😊', color: '#FFD700' });
  });

  it('falls back to the first tag when not found anywhere', () => {
    expect(getEmotionTagById('totally-unknown', TAGS)).toBe(TAGS[0]);
  });
});

describe('formatDateFriendly', () => {
  it('returns an empty string for falsy input', () => {
    expect(formatDateFriendly('')).toBe('');
    expect(formatDateFriendly(null)).toBe('');
  });

  it('returns "오늘" when the date matches midnight of the reference day', () => {
    const now = new Date('2026-06-25T15:00:00');
    expect(formatDateFriendly('2026-06-25T00:00:00', now)).toBe('오늘');
  });

  it('returns "어제" when the date matches midnight of the day before the reference day', () => {
    const now = new Date('2026-06-25T15:00:00');
    expect(formatDateFriendly('2026-06-24T00:00:00', now)).toBe('어제');
  });

  it('formats as YYYY-MM-DD when the date does not exactly match midnight today/yesterday', () => {
    const now = new Date('2026-06-25T15:00:00');
    expect(formatDateFriendly('2026-06-25T15:00:00', now)).toBe('2026-06-25');
    expect(formatDateFriendly('2026-06-20T00:00:00', now)).toBe('2026-06-20');
  });
});
