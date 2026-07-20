import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KFD_PEN_COLOR, toGrayscaleDataUrl } from './kfd-image.js';

const ERASER_COLOR = '#ffffff';

/**
 * 가족동적화(KFD) 흑백 전용 그리기 캔버스.
 * 색상 선택 UI 없음 — 펜은 항상 KFD_PEN_COLOR(검정) 고정, 지우개는 흰색.
 * 업로드된 이미지는 항상 그레이스케일로 정규화한 뒤에만 부모로 전달한다.
 */
export function KfdCanvas({ onImageReady, onDashboard }) {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef({ x: 0, y: 0 });
  const fileInputRef = useRef(null);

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
    ctxRef.current = ctx;
  }, []);

  useEffect(() => {
    initCanvas();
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
    if (!canvas || !ctxRef.current) return;
    drawingRef.current = true;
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

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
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
            ✏️ 펜
          </button>
          <button
            type="button"
            className={`tool-btn kfd-tool-btn${tool === 'eraser' ? ' active' : ''}`}
            onClick={() => setTool('eraser')}
            title="지우개"
          >
            🧹 지우개
          </button>
          <button type="button" className="tool-btn kfd-tool-btn" onClick={handleClear} title="전체 지우기">
            🗑️ 전체 지우기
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
        <button
          type="button"
          className="btn"
          onClick={handleSubmit}
          disabled={mode === 'upload' && !uploadedPreview}
        >
          ✅ 제출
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
