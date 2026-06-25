import { describe, it, expect } from 'vitest';
import {
  getDomainInfo, getLevelText, get7LevelCategoryForReport, get7LevelDetailedInfo,
} from '../../src/data/personality-domain-info.js';

describe('getDomainInfo', () => {
  it('returns name/icon for each known Big 5 domain', () => {
    expect(getDomainInfo('extraversion')).toEqual({ name: '외향성', icon: '👥' });
    expect(getDomainInfo('agreeableness')).toEqual({ name: '친화성', icon: '🤝' });
    expect(getDomainInfo('conscientiousness')).toEqual({ name: '성실성', icon: '📋' });
    expect(getDomainInfo('neuroticism')).toEqual({ name: '정서안정성', icon: '😌' });
    expect(getDomainInfo('openness')).toEqual({ name: '개방성', icon: '🎨' });
  });

  it('falls back to a generic placeholder for an unknown domain', () => {
    expect(getDomainInfo('unknown')).toEqual({ name: '기타', icon: '❓' });
  });
});

describe('getLevelText', () => {
  it('returns Korean defaults for each level when no t function is given', () => {
    expect(getLevelText('very_high')).toBe('매우 높음');
    expect(getLevelText('high')).toBe('높음');
    expect(getLevelText('somewhat_high')).toBe('다소 높음');
    expect(getLevelText('average')).toBe('보통');
    expect(getLevelText('somewhat_low')).toBe('다소 낮음');
    expect(getLevelText('low')).toBe('낮음');
    expect(getLevelText('very_low')).toBe('매우 낮음');
  });

  it('falls back to "보통" for an unknown level with no t function', () => {
    expect(getLevelText('nonsense')).toBe('보통');
  });

  it('routes through the injected t function when provided', () => {
    const t = (key) => `T:${key}`;
    expect(getLevelText('high', t)).toBe('T:personality.levels.high');
  });

  it('falls back to the t-translated average when t returns falsy for the level key', () => {
    const t = (key) => (key === 'personality.levels.average' ? '보통(번역)' : null);
    expect(getLevelText('high', t)).toBe('보통(번역)');
  });
});

describe('get7LevelCategoryForReport', () => {
  it('maps scores to the correct 7-level band', () => {
    expect(get7LevelCategoryForReport(95)).toBe('very_high');
    expect(get7LevelCategoryForReport(90)).toBe('very_high');
    expect(get7LevelCategoryForReport(80)).toBe('high');
    expect(get7LevelCategoryForReport(75)).toBe('high');
    expect(get7LevelCategoryForReport(65)).toBe('somewhat_high');
    expect(get7LevelCategoryForReport(60)).toBe('somewhat_high');
    expect(get7LevelCategoryForReport(50)).toBe('average');
    expect(get7LevelCategoryForReport(40)).toBe('average');
    expect(get7LevelCategoryForReport(30)).toBe('somewhat_low');
    expect(get7LevelCategoryForReport(25)).toBe('somewhat_low');
    expect(get7LevelCategoryForReport(15)).toBe('low');
    expect(get7LevelCategoryForReport(10)).toBe('low');
    expect(get7LevelCategoryForReport(5)).toBe('very_low');
    expect(get7LevelCategoryForReport(0)).toBe('very_low');
  });
});

describe('get7LevelDetailedInfo', () => {
  it('returns levelText/description/characteristics for every domain x level combination', () => {
    const domains = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];
    const levels = ['very_high', 'high', 'somewhat_high', 'average', 'somewhat_low', 'low', 'very_low'];
    for (const domain of domains) {
      for (const level of levels) {
        const info = get7LevelDetailedInfo(domain, level, 50);
        expect(typeof info.levelText).toBe('string');
        expect(info.description.length).toBeGreaterThan(0);
        expect(Array.isArray(info.characteristics)).toBe(true);
        expect(info.characteristics.length).toBe(5);
      }
    }
  });

  it('falls back to the extraversion data set for an unknown domain', () => {
    const info = get7LevelDetailedInfo('unknown-domain', 'high', 80);
    const extraversionInfo = get7LevelDetailedInfo('extraversion', 'high', 80);
    expect(info.description).toBe(extraversionInfo.description);
    expect(info.characteristics).toEqual(extraversionInfo.characteristics);
  });

  it('falls back to placeholder description/characteristics for an unknown level', () => {
    const info = get7LevelDetailedInfo('extraversion', 'unknown-level', 50);
    expect(info.description).toBe('분석 중입니다.');
    expect(info.characteristics).toEqual(['분석 중', '준비 중', '로딩 중']);
  });

  it('routes levelText through the injected t function', () => {
    const t = (key) => `T:${key}`;
    const info = get7LevelDetailedInfo('openness', 'low', 15, t);
    expect(info.levelText).toBe('T:personality.levels.low');
  });
});
