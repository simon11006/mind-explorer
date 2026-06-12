import { describe, it, expect } from 'vitest';
import { createDrawingState } from '../../src/ui/drawing-canvas.js';

describe('createDrawingState — 그리기 상태 코어(순수, DOM 없음)', () => {
  it('스트로크 시작→이동→종료가 strokes에 기록된다', () => {
    const s = createDrawingState();
    s.beginStroke(10, 10, { color: '#000', width: 3, erase: false });
    s.addPoint(20, 20);
    s.endStroke();
    expect(s.strokes.length).toBe(1);
    expect(s.strokes[0].points).toEqual([{ x: 10, y: 10 }, { x: 20, y: 20 }]);
    expect(s.strokes[0].color).toBe('#000');
  });

  it('undo는 마지막 스트로크를 제거한다', () => {
    const s = createDrawingState();
    s.beginStroke(0, 0, { color: '#000', width: 3 }); s.endStroke();
    s.beginStroke(5, 5, { color: '#f00', width: 3 }); s.endStroke();
    s.undo();
    expect(s.strokes.length).toBe(1);
    expect(s.strokes[0].color).toBe('#000');
  });

  it('clear는 전부 비운다, isEmpty 판정', () => {
    const s = createDrawingState();
    expect(s.isEmpty()).toBe(true);
    s.beginStroke(0, 0, { color: '#000', width: 3 }); s.endStroke();
    expect(s.isEmpty()).toBe(false);
    s.clear();
    expect(s.isEmpty()).toBe(true);
    expect(s.strokes.length).toBe(0);
  });

  it('진행 중(endStroke 전) 스트로크도 strokes에 포함되어 그려진다', () => {
    const s = createDrawingState();
    s.beginStroke(1, 1, { color: '#000', width: 3 });
    s.addPoint(2, 2);
    expect(s.strokes.length).toBe(1); // begin 시점에 push (실시간 렌더용)
  });

  it('지우개 스트로크는 erase 플래그를 가진다', () => {
    const s = createDrawingState();
    s.beginStroke(0, 0, { color: '#000', width: 10, erase: true }); s.endStroke();
    expect(s.strokes[0].erase).toBe(true);
  });
});
