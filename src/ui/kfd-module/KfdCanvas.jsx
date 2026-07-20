import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KFD_PEN_COLOR, toGrayscaleDataUrl } from './kfd-image.js';

const ERASER_COLOR = '#ffffff';

// HTP 캔버스의 모눈종이 안내선(htp-module-classic.js drawGridGuide)과 동일한 값 —
// 세 검사의 그리기 캔버스가 같은 느낌을 주도록 그대로 옮김.
function drawGridGuide(ctx, width, height) {
  ctx.save();
  ctx.strokeStyle = '#f0f0f0';
  ctx.lineWidth = 0.5;
  for (let x = 0; x <= width; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 가족동적화(KFD) 흑백 전용 그리기 캔버스.
 * 색상 선택 UI 없음 — 펜은 항상 KFD_PEN_COLOR(검정) 고정, 지우개는 흰색.
 * 업로드된 이미지는 항상 그레이스케일로 정규화한 뒤에만 부모로 전달한다.
 */
export function KfdCanvas({ onImageReady, onPrevious, onDashboard }) {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef({ x: 0, y: 0 });
  const fileInputRef = useRef(null);
  const hasDrawnRef = useRef(false);
  const historyRef = useRef([]);

  const [mode, setMode] = useState('draw'); // 'draw' | 'upload'
  const [tool, setTool] = useState('pen'); // 'pen' | 'eraser'
  const [brushSize, setBrushSize] = useState(2);
  const [uploadedPreview, setUploadedPreview] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parentWidth = canvas.parentElement ? canvas.parentElement.clientWidth : 600;
    const width = Math.min(Math.max(parentWidth - 20, 200), 800);
    const height = Math.min(width * 0.7, 400);
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGridGuide(ctx, canvas.width, canvas.height);
    ctxRef.current = ctx;
  }, []);

  useEffect(() => {
    initCanvas();
    // KFD의 모든 화면(intro/drawing/questions...)은 마운트 시점에 전부 DOM에 존재하고
    // CSS(.hidden)로만 감춰진다 — 학생은 항상 intro를 먼저 보므로, 이 컴포넌트가 마운트될 때
    // 부모(.drawing-container)는 아직 display:none이라 clientWidth가 0이고, initCanvas가
    // width를 최소값(200)으로 고정해버린다. 이후 drawing 화면으로 전환돼 실제 폭(700px대)이
    // 생겨도 캔버스 비트맵은 200px로 남아 CSS로만 늘어나 흐릿하게 보인다.
    // ResizeObserver로 부모가 실제 크기를 갖게 되는 순간을 잡아 한 번 더 초기화한다.
    // 이미 그림을 그리기 시작한 뒤에는(hasDrawnRef) 다시 초기화하지 않아 그림이 지워지지 않는다.
    const parent = canvasRef.current?.parentElement;
    if (!parent || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      if (hasDrawnRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas || !canvas.parentElement) return;
      if (canvas.parentElement.clientWidth < 100) return;
      initCanvas();
    });
    observer.observe(parent);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getPoint = (canvas, clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const beginStroke = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;
    // 되돌리기는 별도 stroke 기록 없이, 획을 시작하기 직전 캔버스 상태를 통째로 저장해뒀다가
    // 그대로 복원하는 방식(픽셀 캔버스라 벡터 되돌리기는 불가) — PITR의 undo와 다른 구현이지만
    // 사용자 입장에서는 "마지막 획 취소"로 동일하게 동작한다.
    historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (historyRef.current.length > 20) historyRef.current.shift();
    drawingRef.current = true;
    hasDrawnRef.current = true;
    lastPointRef.current = getPoint(canvas, clientX, clientY);
  };

  const continueStroke = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!drawingRef.current || !canvas || !ctx) return;
    const point = getPoint(canvas, clientX, clientY);

    if (tool === 'eraser') {
      const eraserSize = brushSize * 5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(point.x, point.y, eraserSize, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = ERASER_COLOR;
      ctx.fillRect(point.x - eraserSize, point.y - eraserSize, eraserSize * 2, eraserSize * 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(point.x, point.y);
      ctx.strokeStyle = KFD_PEN_COLOR;
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    lastPointRef.current = point;
  };

  const endStroke = () => {
    drawingRef.current = false;
  };

  const handleMouseDown = (e) => {
    e.preventDefault();
    beginStroke(e.clientX, e.clientY);
  };
  const handleMouseMove = (e) => {
    e.preventDefault();
    continueStroke(e.clientX, e.clientY);
  };
  const handleMouseUp = () => endStroke();
  const handleMouseLeave = () => endStroke();

  const handleTouchStart = (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    if (!touch) return;
    beginStroke(touch.clientX, touch.clientY);
  };
  const handleTouchMove = (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    if (!touch) return;
    continueStroke(touch.clientX, touch.clientY);
  };
  const handleTouchEnd = () => endStroke();

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;
    const previous = historyRef.current.pop();
    if (!previous) return;
    ctx.putImageData(previous, 0, 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;
    historyRef.current = [];
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGridGuide(ctx, canvas.width, canvas.height);
  };

  const processFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const grayscaleDataUrl = toGrayscaleDataUrl(image);
        setUploadedPreview(grayscaleDataUrl);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    processFile(e.target.files && e.target.files[0]);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    processFile(e.dataTransfer.files && e.dataTransfer.files[0]);
  };

  const handleSubmit = () => {
    if (!onImageReady) return;
    if (mode === 'upload') {
      if (uploadedPreview) onImageReady(uploadedPreview);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    onImageReady(canvas.toDataURL('image/png'));
  };

  return (
    <div className="kfd-canvas-wrap">
      <div className="drawing-options">
        <button
          type="button"
          className={`option-btn${mode === 'draw' ? ' active' : ''}`}
          onClick={() => setMode('draw')}
        >
          🎨 직접 그리기
        </button>
        <button
          type="button"
          className={`option-btn${mode === 'upload' ? ' active' : ''}`}
          onClick={() => setMode('upload')}
        >
          📤 그림 업로드
        </button>
      </div>

      <div className="drawing-container" style={{ display: mode === 'draw' ? undefined : 'none' }}>
        <div className="drawing-tools kfd-drawing-tools" aria-label="가족 그림 그리기 도구">
          <button
            type="button"
            className={`tool-btn kfd-tool-btn${tool === 'pen' ? ' active' : ''}`}
            onClick={() => setTool('pen')}
            title="펜(검정)"
          >
            <i className="bx bxs-pencil" />
          </button>
          <button
            type="button"
            className={`tool-btn kfd-tool-btn${tool === 'eraser' ? ' active' : ''}`}
            onClick={() => setTool('eraser')}
            title="지우개"
          >
            <i className="bx bxs-eraser" />
          </button>
          <button type="button" className="tool-btn kfd-tool-btn" onClick={handleUndo} title="되돌리기">
            <i className="bx bx-undo" />
          </button>
          <button type="button" className="tool-btn kfd-tool-btn" onClick={handleClear} title="전체 지우기">
            <i className="bx bxs-trash" />
          </button>
          <div className="size-control kfd-size-control">
            <label htmlFor="kfd-brush-size">굵기:</label>
            <input
              type="range"
              id="kfd-brush-size"
              min="1"
              max="10"
              value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value, 10) || 2)}
            />
            <span>{brushSize}</span>
          </div>
        </div>
        <canvas
          ref={canvasRef}
          className="drawing-canvas kfd-drawing-canvas"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        />
      </div>

      <div className="upload-container" style={{ display: mode === 'upload' ? undefined : 'none' }}>
        <div
          className={`drop-zone${dragOver ? ' dragover' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <p>🖼️ 그림 사진을 선택하거나 이곳에 끌어다 놓으면 자동으로 흑백으로 바뀌어요.</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            id="kfd-file-upload"
          />
          <button
            type="button"
            className="btn"
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
          >
            📁 파일 선택
          </button>
          {uploadedPreview && (
            <img
              src={uploadedPreview}
              alt="흑백으로 변환된 업로드 그림 미리보기"
              className="kfd-upload-preview"
            />
          )}
        </div>
      </div>

      <div className="drawing-submit-area kfd-drawing-actions">
        {onPrevious && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onPrevious}
          >
            이전으로
          </button>
        )}
        <button
          type="button"
          className="btn"
          onClick={handleSubmit}
          disabled={mode === 'upload' && !uploadedPreview}
        >
          그림 완료
        </button>
        {onDashboard && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onDashboard}
          >
            대시보드로 돌아가기
          </button>
        )}
      </div>
    </div>
  );
}

export default KfdCanvas;
