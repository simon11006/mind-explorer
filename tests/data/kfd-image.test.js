// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { toGrayPixel, KFD_PEN_COLOR } from '../../src/ui/kfd-module/kfd-image.js';

describe('kfd-image', () => {
  it('펜 색은 검정으로 고정되어 있다', () => {
    expect(KFD_PEN_COLOR).toBe('#000000');
  });
  it('컬러 픽셀을 luminance 그레이로 변환한다', () => {
    // ITU-R BT.601: 0.299R + 0.587G + 0.114B
    expect(toGrayPixel(255, 0, 0)).toBe(76);
    expect(toGrayPixel(0, 255, 0)).toBe(150);
    expect(toGrayPixel(255, 255, 255)).toBe(255);
  });
});
