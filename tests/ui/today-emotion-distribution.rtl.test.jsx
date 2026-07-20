// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EMOTION_CATALOG } from '../../src/data/emotion-catalog.js';
import { TodayEmotionDistribution } from '../../src/ui/teacher-today/TodayEmotionDistribution.jsx';

afterEach(() => {
  delete window.Chart;
  cleanup();
});

function emotionFor(valence, energy) {
  return EMOTION_CATALOG.find((emotion) => Math.sign(emotion.valence) === valence && Math.sign(emotion.energy) === energy);
}

describe('TodayEmotionDistribution', () => {
  it('keeps the family doughnut as the default view and switches to four quadrants', () => {
    window.Chart = class { constructor() {} destroy() {} };
    const emotions = [
      emotionFor(1, 1), emotionFor(1, -1), emotionFor(-1, 1), emotionFor(-1, -1),
    ];
    const records = emotions.map((emotion, index) => ({
      emotion: emotion.name,
      studentNumber: index + 1,
    }));
    const emotionGroups = Object.fromEntries(records.map((record) => [record.emotion, [record]]));

    const { container } = render(
      <TodayEmotionDistribution emotionGroups={emotionGroups} records={records} participatedStudents={4} />,
    );

    expect(container.querySelector('.chart-canvas-wrapper canvas')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: '4영역' }));
    expect(screen.getByLabelText('오늘의 감정 4영역 분포')).toBeTruthy();
    expect(screen.getByText('편안&에너지↑')).toBeTruthy();
    expect(screen.getByText('불편&에너지↓')).toBeTruthy();
    expect(screen.getAllByText('25.0%')).toHaveLength(4);
  });
});
