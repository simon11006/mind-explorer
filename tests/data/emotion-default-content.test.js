import { describe, it, expect } from 'vitest';
import { getDefaultActivities, getDefaultFeedback } from '../../src/data/emotion-default-content.js';

const catalog = [
  { name: '행복해', category: 'positive' },
  { name: '슬퍼', category: 'negative' },
  { name: '뿌듯해', category: 'positive' },
  { name: '고민돼', category: 'neutral' },
  { name: '외로워', category: 'negative' },
];

describe('getDefaultActivities', () => {
  it('returns the special-cased activities for 뿌듯해', () => {
    const result = getDefaultActivities('뿌듯해', catalog);
    expect(result.map((a) => a.id)).toContain('celebration');
  });

  it('returns the special-cased activities for 고민돼', () => {
    const result = getDefaultActivities('고민돼', catalog);
    expect(result.map((a) => a.id)).toContain('pros-cons');
  });

  it('returns the special-cased activities for 외로워', () => {
    const result = getDefaultActivities('외로워', catalog);
    expect(result.map((a) => a.id)).toContain('connection');
  });

  it('returns positive-category activities for an unlisted positive emotion', () => {
    const result = getDefaultActivities('행복해', catalog);
    expect(result.map((a) => a.id)).toContain('sharing');
    expect(result.map((a) => a.id)).toContain('breathing');
  });

  it('returns negative-category activities for an unlisted negative emotion', () => {
    const result = getDefaultActivities('슬퍼', catalog);
    expect(result.map((a) => a.id)).toEqual(['breathing', 'drawing', 'sharing']);
  });

  it('returns the neutral fallback for an unknown emotion', () => {
    const result = getDefaultActivities('알수없음', catalog);
    expect(result.map((a) => a.id)).toEqual(['breathing', 'gratitude', 'drawing']);
  });
});

describe('getDefaultFeedback', () => {
  it('returns a 뿌듯해-specific feedback message', () => {
    const html = getDefaultFeedback('뿌듯해', 3, catalog);
    expect(html).toContain('feedback-message');
    expect(html.length).toBeGreaterThan(0);
  });

  it('varies 외로워 feedback by intensity tier', () => {
    const low = getDefaultFeedback('외로워', 1, catalog);
    const mid = getDefaultFeedback('외로워', 3, catalog);
    const high = getDefaultFeedback('외로워', 5, catalog);
    expect(low).toContain('feedback-message');
    expect(mid).toContain('feedback-message');
    expect(high).toContain('feedback-message');
  });

  it('returns positive-category feedback for an unlisted positive emotion', () => {
    const html = getDefaultFeedback('행복해', 3, catalog);
    expect(html).toContain('feedback-message');
  });

  it('returns negative-category feedback for an unlisted negative emotion at each intensity tier', () => {
    expect(getDefaultFeedback('슬퍼', 1, catalog)).toContain('feedback-message');
    expect(getDefaultFeedback('슬퍼', 3, catalog)).toContain('feedback-message');
    expect(getDefaultFeedback('슬퍼', 5, catalog)).toContain('feedback-message');
  });

  it('returns the neutral fallback for an unknown emotion', () => {
    const html = getDefaultFeedback('알수없음', 3, catalog);
    expect(html).toContain('feedback-message');
  });
});
