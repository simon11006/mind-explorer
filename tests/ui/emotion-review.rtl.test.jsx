// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';

import { EmotionReview } from '../../src/ui/emotion-review/EmotionReview.jsx';
import { EMOTION_CATALOG } from '../../src/data/emotion-catalog.js';

afterEach(cleanup);

const btn = (container, label) =>
  [...container.querySelectorAll('button')].find((b) => b.textContent.includes(label));

function renderReview(props = {}) {
  return render(
    <EmotionReview
      emotions={EMOTION_CATALOG}
      studentKey="A초_5_2_7"
      todayYmd="2026-08-26"
      {...props}
    />,
  );
}

describe('EmotionReview 감정 복습하기', () => {
  it('오늘의 10개 중 첫 장을 보여준다', () => {
    const { container } = renderReview();
    expect(container.textContent).toContain('감정 복습하기');
    expect(container.textContent).toContain('감정 10개를 한 장씩');
    expect(container.querySelector('.erv-progress small').textContent).toBe('1 / 10');
    expect(container.querySelectorAll('.erv-card')).toHaveLength(1);
  });

  it('다음을 누르면 다른 감정으로 넘어가고 이전으로 돌아온다', () => {
    const { container } = renderReview();
    const first = container.querySelector('.erv-card-name').textContent;
    expect(btn(container, '이전').disabled).toBe(true);

    fireEvent.click(btn(container, '다음'));
    expect(container.querySelector('.erv-progress small').textContent).toBe('2 / 10');
    expect(container.querySelector('.erv-card-name').textContent).not.toBe(first);

    fireEvent.click(btn(container, '이전'));
    expect(container.querySelector('.erv-card-name').textContent).toBe(first);
  });

  it('마지막 장에서 복습을 마치면 완료 화면을 보여준다', () => {
    const { container } = renderReview();
    for (let i = 0; i < 9; i += 1) fireEvent.click(btn(container, '다음'));
    expect(container.querySelector('.erv-progress small').textContent).toBe('10 / 10');

    fireEvent.click(btn(container, '복습 마치기'));
    expect(container.textContent).toContain('오늘의 복습 끝');
    expect(container.textContent).toContain('내일 들어오면 또 다른 감정 10개');
  });

  it('완료 화면에서 감정 나침반으로 갈 수 있다', () => {
    const onOpenCompass = vi.fn();
    const { container } = renderReview({ onOpenCompass });
    for (let i = 0; i < 9; i += 1) fireEvent.click(btn(container, '다음'));
    fireEvent.click(btn(container, '복습 마치기'));
    fireEvent.click(btn(container, '오늘 기분 기록하러 가기'));
    expect(onOpenCompass).toHaveBeenCalled();
  });

  it('같은 날 다시 열면 같은 순서, 날짜가 바뀌면 다른 감정으로 시작한다', () => {
    const today = renderReview();
    const todayFirst = today.container.querySelector('.erv-card-name').textContent;
    cleanup();

    const sameDay = renderReview();
    expect(sameDay.container.querySelector('.erv-card-name').textContent).toBe(todayFirst);
    cleanup();

    const tomorrow = renderReview({ todayYmd: '2026-08-27' });
    expect(tomorrow.container.querySelector('.erv-card-name').textContent).not.toBe(todayFirst);
  });

  it('배운 감정이 없으면 학습을 먼저 하라고 안내한다', () => {
    const { container } = renderReview({ emotions: [] });
    expect(container.textContent).toContain('아직 복습할 감정이 없어요');
    expect(container.querySelector('.erv-card')).toBeNull();
  });

  it('배운 감정이 10개보다 적으면 있는 만큼만 복습한다', () => {
    const { container } = renderReview({ emotions: EMOTION_CATALOG.slice(0, 3) });
    expect(container.querySelector('.erv-progress small').textContent).toBe('1 / 3');
  });

  it('돌아가기를 주면 헤더에 표시한다', () => {
    const onBack = vi.fn();
    const { container } = renderReview({ onBack });
    fireEvent.click(btn(container, '돌아가기'));
    expect(onBack).toHaveBeenCalled();
  });
});
