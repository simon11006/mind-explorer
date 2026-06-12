/*
 * 경량 그리기 캔버스 위젯 (PITR/KFD용, spec: specs/2026-06-13-pitr-test-design.md §2)
 *
 * - createDrawingState(): DOM 없는 순수 상태 코어(스트로크 기록/undo/clear) — 단위 테스트 대상.
 * - attachDrawingCanvas(canvas, state, opts): pointer 이벤트 연결 + 렌더링 + toDataURL.
 * - HTP 모듈과 무관한 독립 구현(HtpState 결합 없음). KFD도 그대로 재사용 예정.
 */

export function createDrawingState() {
  const state = {
    strokes: [],
    _current: null,

    beginStroke(x, y, { color = '#000000', width = 3, erase = false } = {}) {
      this._current = { color, width, erase, points: [{ x, y }] };
      this.strokes.push(this._current); // begin 시점에 push → 실시간 렌더 가능
    },

    addPoint(x, y) {
      if (this._current) this._current.points.push({ x, y });
    },

    endStroke() {
      this._current = null;
    },

    undo() {
      this.endStroke();
      this.strokes.pop();
    },

    clear() {
      this.endStroke();
      this.strokes.length = 0;
    },

    isEmpty() {
      return this.strokes.length === 0;
    },
  };
  return state;
}

export function renderStrokes(ctx, canvas, strokes, background = '#ffffff') {
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of strokes) {
    ctx.strokeStyle = s.erase ? background : s.color;
    ctx.lineWidth = s.width;
    ctx.beginPath();
    const pts = s.points;
    if (pts.length === 1) {
      // 점 하나(클릭)도 점으로 보이게
      ctx.arc(pts[0].x, pts[0].y, s.width / 2, 0, Math.PI * 2);
      ctx.fillStyle = s.erase ? background : s.color;
      ctx.fill();
      continue;
    }
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
  }
}

/**
 * 캔버스에 그리기 동작을 연결한다.
 * @returns {{ state, undo, clear, toDataURL, setTool, destroy }}
 */
export function attachDrawingCanvas(canvas, state = createDrawingState(), opts = {}) {
  const ctx = canvas.getContext('2d');
  const background = opts.background || '#ffffff';
  let tool = { color: '#000000', width: 3, erase: false };
  let drawing = false;

  const redraw = () => renderStrokes(ctx, canvas, state.strokes, background);

  // 캔버스 좌표 변환 (CSS 크기 ≠ 픽셀 크기 대응)
  const toCanvasXY = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  };

  const onDown = (e) => {
    e.preventDefault();
    drawing = true;
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    const { x, y } = toCanvasXY(e);
    state.beginStroke(x, y, tool);
    redraw();
  };
  const onMove = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const { x, y } = toCanvasXY(e);
    state.addPoint(x, y);
    redraw();
  };
  const onUp = () => {
    drawing = false;
    state.endStroke();
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', onUp);
  canvas.style.touchAction = 'none'; // 태블릿 스크롤 방지

  redraw(); // 초기 배경

  return {
    state,
    undo() { state.undo(); redraw(); },
    clear() { state.clear(); redraw(); },
    toDataURL() { return canvas.toDataURL('image/png'); },
    setTool(t) { tool = { ...tool, ...t }; },
    destroy() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointerleave', onUp);
    },
  };
}
