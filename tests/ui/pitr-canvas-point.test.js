import { describe, it, expect } from 'vitest';
import { canvasPointFromClient, canvasBitmapSize } from '../../src/ui/pitr-module/canvas-point.js';

/*
 * 비 내리는 날 그림검사: 펜을 댄 곳과 다른 곳에 선이 그어지던 문제.
 * 캔버스 비트맵 크기와 화면에 보이는 크기가 다를 때 좌표를 비율로 환산해야 한다.
 */
describe('캔버스 좌표 환산', () => {
  it('비트맵과 화면 크기가 같으면 화면 위치 그대로다', () => {
    const p = canvasPointFromClient({ width: 800, height: 400 }, { left: 100, top: 50, width: 800, height: 400 }, 300, 150);
    expect(p).toEqual({ x: 200, y: 100 });
  });

  it('실제 증상(비트맵 높이 320, 보이는 높이 276): 맨 아래를 누르면 비트맵의 맨 아래가 찍힌다', () => {
    const canvas = { width: 819, height: 320 };
    const rect = { left: 0, top: 200, width: 819, height: 276 };
    const p = canvasPointFromClient(canvas, rect, 400, 200 + 276);
    expect(p.x).toBeCloseTo(400);
    expect(p.y).toBeCloseTo(320); // 환산하지 않으면 276 — 44px 위에 그어졌다
  });

  it('가로가 줄어든 화면에서도 비율대로 맞춘다', () => {
    const p = canvasPointFromClient({ width: 800, height: 400 }, { left: 0, top: 0, width: 400, height: 200 }, 100, 100);
    expect(p).toEqual({ x: 200, y: 200 });
  });

  it('숨겨진 캔버스(크기 0)에서도 NaN이 나오지 않는다', () => {
    const p = canvasPointFromClient({ width: 300, height: 150 }, { left: 0, top: 0, width: 0, height: 0 }, 10, 10);
    expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
  });

  it('비트맵은 보이는 크기와 똑같이 잡는다(최소값으로 부풀리지 않는다)', () => {
    expect(canvasBitmapSize({ width: 819.4, height: 276.2 })).toEqual({ width: 819, height: 276 });
  });
});
