// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { BadgesCollection } from '../../src/ui/badges-collection/BadgesCollection.jsx';

afterEach(cleanup);

const EARNED_BADGES = [
  { type: 'emotion_start', icon: '🌱', name: '첫 감정 기록', description: '처음 감정을 기록했어요', earnedText: '2026-06-01 획득', isToday: false },
  { type: 'streak_7', icon: '🔥', name: '7일 연속', description: '7일 연속으로 기록했어요', earnedText: '2026-06-07 획득', isToday: true },
];
const NOT_EARNED_BADGES = [
  { type: 'streak_30', icon: '⭐', name: '30일 연속', description: '30일 연속 기록', hint: '23일 더 기록하면 획득!' },
];

describe('BadgesCollection (RTL)', () => {
  it('renders loading text when loading=true', () => {
    const { container } = render(<BadgesCollection loading />);
    expect(container.textContent).toContain('불러오는 중');
  });

  it('renders error state with message and retry button', () => {
    const onRetry = vi.fn();
    const { container } = render(
      <BadgesCollection error errorMessage="오류가 발생했습니다." onRetry={onRetry} />
    );
    expect(container.textContent).toContain('오류가 발생했습니다.');
    const retryBtn = container.querySelector('button');
    expect(retryBtn).toBeTruthy();
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders badge progress header in ready state', () => {
    const { container } = render(
      <BadgesCollection
        badgeTitle="🏅 나의 배지 컬렉션"
        progressText="2 / 3 배지 획득"
        progressPercent={66}
        earnedCount={2}
        totalCount={3}
        earnedBadges={EARNED_BADGES}
        notEarnedBadges={NOT_EARNED_BADGES}
      />
    );
    expect(container.textContent).toContain('나의 배지 컬렉션');
    expect(container.textContent).toContain('2 / 3 배지 획득');
  });

  it('renders two tab buttons for earned and not-earned', () => {
    const { container } = render(
      <BadgesCollection earnedCount={2} totalCount={3} earnedBadges={EARNED_BADGES} notEarnedBadges={NOT_EARNED_BADGES} />
    );
    const tabs = container.querySelectorAll('.badge-tab');
    expect(tabs.length).toBe(2);
    expect(tabs[0].textContent).toContain('획득한 배지');
    expect(tabs[1].textContent).toContain('다음 목표');
  });

  it('earned tab is active by default', () => {
    const { container } = render(
      <BadgesCollection earnedCount={2} totalCount={3} earnedBadges={EARNED_BADGES} notEarnedBadges={NOT_EARNED_BADGES} />
    );
    const earnedTab = container.querySelector('.badge-tab.active');
    expect(earnedTab).toBeTruthy();
    expect(earnedTab.dataset.tab).toBe('earned');
  });

  it('switches to not-earned tab when clicked', () => {
    const { container } = render(
      <BadgesCollection earnedCount={2} totalCount={3} earnedBadges={EARNED_BADGES} notEarnedBadges={NOT_EARNED_BADGES} />
    );
    const notEarnedTab = container.querySelector('[data-tab="not-earned"]');
    fireEvent.click(notEarnedTab);
    expect(notEarnedTab.classList.contains('active')).toBe(true);
    const notEarnedContent = container.querySelector('#not-earned-badges');
    expect(notEarnedContent.classList.contains('active')).toBe(true);
  });

  it('renders earned badge names', () => {
    const { container } = render(
      <BadgesCollection earnedCount={2} totalCount={3} earnedBadges={EARNED_BADGES} notEarnedBadges={NOT_EARNED_BADGES} />
    );
    expect(container.textContent).toContain('첫 감정 기록');
    expect(container.textContent).toContain('7일 연속');
  });

  it('renders NEW! label on badge earned today', () => {
    const { container } = render(
      <BadgesCollection earnedCount={2} totalCount={3} earnedBadges={EARNED_BADGES} notEarnedBadges={NOT_EARNED_BADGES} newBadgeLabel="NEW!" />
    );
    expect(container.querySelector('.new-badge-floating')).toBeTruthy();
    expect(container.querySelector('.new-badge-floating').textContent).toBe('NEW!');
  });

  it('renders not-earned badge hint text in not-earned tab', () => {
    const { container } = render(
      <BadgesCollection earnedCount={2} totalCount={3} earnedBadges={EARNED_BADGES} notEarnedBadges={NOT_EARNED_BADGES} />
    );
    const notEarnedTab = container.querySelector('[data-tab="not-earned"]');
    fireEvent.click(notEarnedTab);
    expect(container.textContent).toContain('23일 더 기록하면 획득!');
  });

  it('shows empty badges message when earnedCount=0', () => {
    const { container } = render(
      <BadgesCollection earnedCount={0} totalCount={1} earnedBadges={[]} notEarnedBadges={NOT_EARNED_BADGES} noBadgesTitle="아직 획득한 배지가 없어요!" />
    );
    expect(container.textContent).toContain('아직 획득한 배지가 없어요!');
  });

  it('calls onOpenEmotionModule when empty state button clicked', () => {
    const onOpenEmotionModule = vi.fn();
    const { container } = render(
      <BadgesCollection
        earnedCount={0}
        totalCount={1}
        earnedBadges={[]}
        notEarnedBadges={[]}
        onOpenEmotionModule={onOpenEmotionModule}
        noBadgesButton="감정 기록하기"
      />
    );
    const btn = Array.from(container.querySelectorAll('button')).find(b => b.textContent.includes('감정 기록하기'));
    fireEvent.click(btn);
    expect(onOpenEmotionModule).toHaveBeenCalledTimes(1);
  });
});
