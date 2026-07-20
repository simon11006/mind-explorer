// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { KfdCanvas } from '../../src/ui/kfd-module/KfdCanvas.jsx';

afterEach(() => {
  cleanup();
});

describe('KfdCanvas', () => {
  it('크래시 없이 렌더된다', () => {
    expect(() => render(<KfdCanvas onImageReady={() => {}} />)).not.toThrow();
  });

  it('색상 선택 UI(input[type="color"])가 존재하지 않는다', () => {
    const { container } = render(<KfdCanvas onImageReady={() => {}} />);
    expect(container.querySelector('input[type="color"]')).toBeNull();
  });

  it('펜/지우개/되돌리기/전체지우기/굵기 슬라이더 컨트롤이 존재한다', () => {
    const { container } = render(<KfdCanvas onImageReady={() => {}} />);
    expect(container.querySelector('button[title="펜(검정)"]')).toBeTruthy();
    expect(container.querySelector('button[title="지우개"]')).toBeTruthy();
    expect(container.querySelector('button[title="되돌리기"]')).toBeTruthy();
    expect(container.querySelector('button[title="전체 지우기"]')).toBeTruthy();
    expect(container.querySelector('input[type="range"]')).toBeTruthy();
  });

  it('그리기↔업로드 모드 전환 시 캔버스 DOM 노드가 언마운트되지 않는다 (그림 보존)', () => {
    const { container, getByText } = render(<KfdCanvas onImageReady={() => {}} />);
    const canvasBefore = container.querySelector('canvas.kfd-drawing-canvas');
    expect(canvasBefore).toBeTruthy();

    fireEvent.click(getByText('📤 그림 업로드'));
    fireEvent.click(getByText('🎨 직접 그리기'));

    const canvasAfter = container.querySelector('canvas.kfd-drawing-canvas');
    expect(canvasAfter).toBeTruthy();
    expect(canvasAfter).toBe(canvasBefore);
  });

  it('provides previous, completion, and dashboard actions', () => {
    const onPrevious = vi.fn();
    const onDashboard = vi.fn();
    const { getByText } = render(
      <KfdCanvas onImageReady={() => {}} onPrevious={onPrevious} onDashboard={onDashboard} />
    );

    fireEvent.click(getByText('이전으로'));
    fireEvent.click(getByText('대시보드로 돌아가기'));

    expect(getByText('그림 완료')).toBeTruthy();
    expect(onPrevious).toHaveBeenCalledTimes(1);
    expect(onDashboard).toHaveBeenCalledTimes(1);
  });
});
