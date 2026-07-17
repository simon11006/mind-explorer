// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, cleanup, act } from '@testing-library/react';
import { TodayFamilyEmotionChart } from '../../src/ui/teacher-today/TodayFamilyEmotionChart.jsx';

let capturedConfig = null;

beforeEach(() => {
  capturedConfig = null;
  window.Chart = class {
    constructor(_ctx, config) { capturedConfig = config; }
    destroy() {}
  };
});

afterEach(() => {
  delete window.Chart;
  cleanup();
});

const EMOTION_GROUPS = {
  '슬퍼': [{ id: '1', studentNumber: 3, studentName: '김철수', emotion: '슬퍼', intensity: 4, reason: '친구랑 다퉜어요' }],
};

describe('TodayFamilyEmotionChart', () => {
  it('ChartCanvas에 가족 단위 doughnut config를 넘긴다', () => {
    render(<TodayFamilyEmotionChart emotionGroups={EMOTION_GROUPS} />);
    expect(capturedConfig).toBeTruthy();
    expect(capturedConfig.type).toBe('doughnut');
    expect(capturedConfig.data.labels[0]).toContain('슬프고 외로운 마음');
  });

  it('클릭 전에는 모달이 없다', () => {
    const { container } = render(<TodayFamilyEmotionChart emotionGroups={EMOTION_GROUPS} />);
    expect(container.querySelector('.family-emotion-modal-backdrop')).toBeNull();
  });

  it('조각을 클릭하면 그 가족의 학생 모달이 열린다', () => {
    const { container } = render(<TodayFamilyEmotionChart emotionGroups={EMOTION_GROUPS} />);
    act(() => { capturedConfig.options.onClick({}, [{ index: 0 }]); });
    expect(container.querySelector('.family-emotion-modal-backdrop')).toBeTruthy();
    expect(container.textContent).toContain('김철수');
    expect(container.textContent).toContain('친구랑 다퉜어요');
  });

  it('모달 닫기 버튼을 누르면 모달이 사라진다', () => {
    const { container } = render(<TodayFamilyEmotionChart emotionGroups={EMOTION_GROUPS} />);
    act(() => { capturedConfig.options.onClick({}, [{ index: 0 }]); });
    act(() => { container.querySelector('.modal-close-btn').click(); });
    expect(container.querySelector('.family-emotion-modal-backdrop')).toBeNull();
  });
});
