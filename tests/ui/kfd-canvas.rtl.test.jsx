// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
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

  it('펜/지우개/전체지우기/굵기 슬라이더 컨트롤이 존재한다', () => {
    const { getByText, container } = render(<KfdCanvas onImageReady={() => {}} />);
    expect(getByText('✏️ 펜')).toBeTruthy();
    expect(getByText('🧹 지우개')).toBeTruthy();
    expect(getByText('🗑️ 전체 지우기')).toBeTruthy();
    expect(container.querySelector('input[type="range"]')).toBeTruthy();
  });
});
