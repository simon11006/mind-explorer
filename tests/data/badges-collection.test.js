import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BadgesCollection } from '../../src/ui/badges-collection/BadgesCollection.jsx';

describe('BadgesCollection', () => {
  it('renders a loading state', () => {
    const html = renderToStaticMarkup(React.createElement(BadgesCollection, { loading: true }));
    expect(html).toContain('loading-text');
  });

  it('renders an error state with retry button', () => {
    const html = renderToStaticMarkup(React.createElement(BadgesCollection, {
      error: true,
      errorMessage: '문제가 발생했습니다.',
      retryButtonLabel: '다시 시도',
    }));
    expect(html).toContain('문제가 발생했습니다.');
    expect(html).toContain('다시 시도');
  });

  it('renders empty-state CTA when no badges earned', () => {
    const html = renderToStaticMarkup(React.createElement(BadgesCollection, {
      earnedCount: 0,
      totalCount: 25,
      notEarnedBadges: [{ type: 'first-step', icon: '🔥', name: '첫 걸음 배지', description: '첫 감정 기록 완료!', hint: '감정을 한 번 기록하면 획득!' }],
    }));
    expect(html).toContain('empty-badges');
    expect(html).toContain('id="earned-badges"');
    expect(html).toContain('id="not-earned-badges"');
  });

  it('renders earned badge cards with NEW marker for today badges', () => {
    const html = renderToStaticMarkup(React.createElement(BadgesCollection, {
      earnedCount: 1,
      totalCount: 25,
      earnedBadges: [{ type: 'first-step', icon: '🔥', name: '첫 걸음 배지', description: '첫 감정 기록 완료!', earnedText: '획득: 오늘', isToday: true }],
      newBadgeLabel: 'NEW!',
    }));
    expect(html).toContain('badge-card earned');
    expect(html).toContain('new-badge-floating');
    expect(html).toContain('NEW!');
  });

  it('does not show NEW marker for past badges', () => {
    const html = renderToStaticMarkup(React.createElement(BadgesCollection, {
      earnedCount: 1,
      totalCount: 25,
      earnedBadges: [{ type: 'first-step', icon: '🔥', name: '첫 걸음 배지', description: '첫 감정 기록 완료!', earnedText: '획득: 3일 전', isToday: false }],
    }));
    expect(html).not.toContain('new-badge-floating');
  });
});
