// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { EMOTION_CATALOG } from '../../src/data/emotion-catalog.js';
import { TeacherAnalysisView } from '../../src/ui/teacher-analysis/TeacherAnalysisView.jsx';

// 아래 기록은 2026년 6~7월 날짜로 고정돼 있고, 화면은 '최근 N주'를 오늘 기준으로 잡는다.
// 오늘 날짜를 그대로 쓰면 시간이 지나 기록이 기간 밖으로 밀려나 테스트가 깨진다(2026-09-30에
// 실제로 깨짐). 날짜만 기록 직후로 고정한다 — 타이머는 그대로라 waitFor 등에 영향이 없다.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-07-20T12:00:00+09:00'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const emotions = {
  comfortableHigh: EMOTION_CATALOG.find((emotion) => emotion.valence > 0 && emotion.energy > 0),
  comfortableLow: EMOTION_CATALOG.find((emotion) => emotion.valence > 0 && emotion.energy <= 0),
  uncomfortableHigh: EMOTION_CATALOG.find((emotion) => emotion.valence <= 0 && emotion.energy > 0),
  uncomfortableLow: EMOTION_CATALOG.find((emotion) => emotion.valence <= 0 && emotion.energy <= 0),
};
const source = {
  students: [{ id: 's1', number: 1, name: '권하진' }],
  records: [
    { emotion: emotions.comfortableHigh.name, date: '2026-06-15', studentNumber: 1, intensity: 3 },
    { emotion: emotions.comfortableLow.name, date: '2026-06-22', studentNumber: 1, intensity: 2 },
    { emotion: emotions.uncomfortableHigh.name, date: '2026-07-15', studentNumber: 1, intensity: 4 },
    { emotion: emotions.uncomfortableLow.name, date: '2026-07-17', studentNumber: 1, intensity: 3 },
  ],
};
const scope = { school: '학교', grade: 4, class: 1, needsFilter: false };

describe('TeacherAnalysisView', () => {
  it('shows a filter prompt for an admin without a complete class filter', () => {
    render(<TeacherAnalysisView needsFilter />);
    expect(screen.getByText('학교, 학년, 반을 선택하면 학급의 감정 변화가 표시됩니다.')).toBeTruthy();
  });

  it('switches between the four-quadrant trend and the combined comparison in one panel', async () => {
    render(<TeacherAnalysisView scope={scope} source={source} />);
    await waitFor(() => expect(screen.getByText('주별 정서 영역 변화')).toBeTruthy());
    expect(screen.getByLabelText('네 가지 정서 영역 변화 그래프')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '편안·불편 통합' }));
    expect(screen.getByLabelText('편안 영역과 불편 영역 변화 그래프')).toBeTruthy();
    expect(screen.getAllByText('점에 마우스를 올리거나 클릭하면 해당 주의 값이 표시됩니다.')).toHaveLength(1);
  });

  it('emphasizes a graph series when its legend is selected', async () => {
    render(<TeacherAnalysisView scope={scope} source={source} />);
    const legend = await screen.findByRole('button', { name: '편안&에너지↑ 선 강조' });
    fireEvent.click(legend);
    expect(legend.getAttribute('aria-pressed')).toBe('true');
  });

  it('renders the personal previous-four-weeks and recent-two-weeks comparison', async () => {
    const { container } = render(<TeacherAnalysisView scope={scope} source={source} />);
    await waitFor(() => expect(screen.getByText('권하진')).toBeTruthy());
    expect(screen.getByText('기준 기간 (4주)')).toBeTruthy();
    expect(screen.getByText('최근 기간 (2주)')).toBeTruthy();
    expect(container.textContent).toContain('평소 경향');
    expect(container.textContent).toContain('강도 4~5의 불편 정서가 2회 이상');
    expect(container.textContent).toContain('위험 분류가 아니며 전입, 결석, 미참여 여부를 먼저 확인');
  });

  it('shows the percentage and count when a personal bar segment is selected', async () => {
    const { container } = render(<TeacherAnalysisView scope={scope} source={source} />);
    await waitFor(() => expect(screen.getByText('권하진')).toBeTruthy());
    const segment = container.querySelector('.tea-person-bar-segment');
    expect(segment).toBeTruthy();
    fireEvent.click(segment);
    expect(container.querySelector('.tea-person-bar-tooltip')).toBeTruthy();
    expect(container.querySelector('.tea-person-bar-tooltip').textContent).toContain('%');
    expect(container.querySelector('.tea-person-bar-readout.is-visible')).toBeTruthy();
    expect(container.querySelector('.tea-person-bar-readout.is-visible').textContent).toContain('%');
    expect(container.querySelector('.tea-person-bar-readout.is-visible').textContent).toContain('건');
    fireEvent.mouseLeave(segment);
    expect(container.querySelector('.tea-person-bar-tooltip')).toBeNull();
    expect(container.querySelector('.tea-person-bar-readout.is-visible')).toBeNull();
  });

  it('changes the analysis period from the header control', async () => {
    render(<TeacherAnalysisView scope={scope} source={source} />);
    const select = await screen.findByLabelText('분석 기간');
    expect(screen.queryByRole('option', { name: '이번 학기' })).toBeNull();
    expect(screen.getByRole('option', { name: '최근 3개월' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '최근 6개월' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '전체' })).toBeTruthy();
    fireEvent.change(select, { target: { value: '4' } });
    expect(select.value).toBe('4');
    fireEvent.change(select, { target: { value: 'all' } });
    expect(select.value).toBe('all');
  });
});
