import React, { useEffect, useRef, useState } from 'react';
import { AppState } from '../../app/app-classic.js';
import { db, collection, addDoc, doc, updateDoc } from '../../app/firebase.js';
import { PITR_FIXED_QUESTIONS, buildPitrFallbackAnalysis, buildPitrAnswerList } from '../../data/pitr-analysis.js';
import { buildPitrPayload, savePitrTest } from '../../data/pitr-repository.js';
import { updateTestResult } from '../../data/test-results-repository.js';
import { runPitrStudentAnalysis, generatePitrAiQuestions, callPitrGemini } from './pitr-flow-logic.js';
import { canvasPointFromClient, canvasBitmapSize } from './canvas-point.js';
import { returnToTeacherStudentDetail } from '../teacher-student-tests/return-to-detail.js';
import './pitr-module.css';

const fsDeps = { db, collection, addDoc };
const updateFsDeps = { db, doc, updateDoc };

function todayIso() {
  return new Date().toISOString();
}

function getStudent() {
  const user = AppState.currentUser || {};
  return {
    school: user.school || '',
    grade: user.grade || '',
    class: user.class || '',
    number: user.number || user.studentNumber || '',
    name: user.name || '학생',
  };
}

function hideAllScreensExceptPitr() {
  document.querySelectorAll('.screen, .module-screen').forEach((screen) => {
    screen.classList.add('hidden');
    screen.style.display = 'none';
  });
  const moduleScreen = document.getElementById('pitr-module');
  if (moduleScreen) {
    moduleScreen.classList.remove('hidden');
    moduleScreen.style.display = 'block';
  }
}

function goBackToDashboard() {
  if (typeof window.showScreen === 'function') {
    window.showScreen('student-dashboard');
  }
}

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

function PitrCanvas({ onDirtyChange, canvasRef }) {
  const drawing = useRef(false);
  const strokes = useRef([]);
  const currentStroke = useRef(null);
  const backgroundImage = useRef(null);
  const fileInputRef = useRef(null);
  const [brushSize, setBrushSize] = useState(3);
  const [mode, setMode] = useState('pen');
  const [inputMode, setInputMode] = useState('draw'); // 'draw' | 'upload'
  const [dragOver, setDragOver] = useState(false);
  const [hasImage, setHasImage] = useState(false);

  const drawStroke = (ctx, stroke) => {
    if (!stroke?.points?.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = stroke.size;
    ctx.strokeStyle = stroke.mode === 'eraser' ? '#ffffff' : '#222222';
    ctx.beginPath();
    stroke.points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.stroke();
    ctx.restore();
  };

  const drawBackgroundImage = (ctx, canvas, image) => {
    const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    const x = (canvas.width - width) / 2;
    const y = (canvas.height - height) / 2;
    ctx.drawImage(image, x, y, width, height);
  };

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGridGuide(ctx, canvas.width, canvas.height);
    if (backgroundImage.current) drawBackgroundImage(ctx, canvas, backgroundImage.current);
    strokes.current.forEach((stroke) => drawStroke(ctx, stroke));
  };

  const hasDrawnRef = useRef(false);
  const syncSizeRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 100) return; // 숨겨진 상태(0) 또는 너무 좁으면 건너뜀
      if (hasDrawnRef.current) return; // 그림 시작 후에는 크기 유지
      const size = canvasBitmapSize(rect);
      if (canvas.width === size.width && canvas.height === size.height) return;
      const previous = [...strokes.current];
      canvas.width = size.width;
      canvas.height = size.height;
      strokes.current = previous;
      redraw();
    };
    syncSizeRef.current = resize;
    resize();
    window.addEventListener('resize', resize);
    // KFD와 동일한 패턴: 부모가 display:none→block으로 전환될 때 캔버스를 재초기화한다
    // (intro 화면에서 마운트 시 getBoundingClientRect가 0을 반환하므로 최솟값이 적용되고,
    // 그 채로 그리기 화면으로 전환돼도 window.resize는 발생하지 않아 세로 해상도가 유지된다).
    const parent = canvas.parentElement;
    let observer;
    if (parent && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(resize);
      observer.observe(parent);
    }
    return () => {
      window.removeEventListener('resize', resize);
      observer?.disconnect();
    };
  }, []);

  const loadImageFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        backgroundImage.current = image;
        strokes.current = [];
        setHasImage(true);
        redraw();
        onDirtyChange?.(true);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (event) => {
    loadImageFile(event.target.files && event.target.files[0]);
    event.target.value = '';
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    loadImageFile(event.dataTransfer.files && event.dataTransfer.files[0]);
  };

  const pointFromEvent = (event) => {
    const canvas = canvasRef.current;
    return canvasPointFromClient(canvas, canvas.getBoundingClientRect(), event.clientX, event.clientY);
  };

  const handlePointerDown = (event) => {
    event.preventDefault();
    canvasRef.current.setPointerCapture?.(event.pointerId);
    // 첫 획 직전에 한 번 더 크기를 맞춘다 — ResizeObserver가 아직 돌지 않았으면(화면 전환 직후)
    // 비트맵이 초기값(300×150)인 채로 그리게 되어 선이 흐릿하게 늘어난다.
    if (!hasDrawnRef.current) syncSizeRef.current?.();
    hasDrawnRef.current = true;
    drawing.current = true;
    currentStroke.current = {
      mode,
      size: mode === 'eraser' ? brushSize * 4 : brushSize,
      points: [pointFromEvent(event)],
    };
  };

  const handlePointerMove = (event) => {
    if (!drawing.current || !currentStroke.current) return;
    event.preventDefault();
    currentStroke.current.points.push(pointFromEvent(event));
    redraw();
    const ctx = canvasRef.current.getContext('2d');
    drawStroke(ctx, currentStroke.current);
  };

  const handlePointerUp = (event) => {
    if (!drawing.current || !currentStroke.current) return;
    event.preventDefault();
    drawing.current = false;
    strokes.current.push(currentStroke.current);
    currentStroke.current = null;
    onDirtyChange?.(strokes.current.length > 0);
    redraw();
  };

  const clear = () => {
    strokes.current = [];
    backgroundImage.current = null;
    setHasImage(false);
    onDirtyChange?.(false);
    redraw();
  };

  const undo = () => {
    strokes.current.pop();
    onDirtyChange?.(strokes.current.length > 0 || hasImage);
    redraw();
  };

  return (
    <div className="pitr-canvas-wrap">
      <div className="drawing-options" aria-label="입력 방식 선택">
        <button type="button" className={`option-btn${inputMode === 'draw' ? ' active' : ''}`} onClick={() => setInputMode('draw')}>
          🎨 직접 그리기
        </button>
        <button type="button" className={`option-btn${inputMode === 'upload' ? ' active' : ''}`} onClick={() => setInputMode('upload')}>
          📤 그림 업로드
        </button>
      </div>

      {inputMode === 'draw' && (
        <div className="pitr-tools" aria-label="그리기 도구">
          <button type="button" className={mode === 'pen' ? 'active' : ''} onClick={() => setMode('pen')} title="펜">
            <i className="bx bxs-pencil" />
          </button>
          <button type="button" className={mode === 'eraser' ? 'active' : ''} onClick={() => setMode('eraser')} title="지우개">
            <i className="bx bxs-eraser" />
          </button>
          <button type="button" onClick={undo} title="되돌리기">
            <i className="bx bx-undo" />
          </button>
          <button type="button" onClick={clear} title="전체 지우기">
            <i className="bx bxs-trash" />
          </button>
          <label className="pitr-size">
            <span>굵기</span>
            <input type="range" min="1" max="10" value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))} />
            <strong>{brushSize}</strong>
          </label>
        </div>
      )}

      {inputMode === 'upload' && (
        <div className="upload-container">
          <div
            className={`drop-zone${dragOver ? ' dragover' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <p>🖼️ 그림 사진을 선택하거나 이곳에 끌어다 놓아주세요.</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              id="pitr-file-upload"
            />
            <button type="button" className="btn" onClick={() => fileInputRef.current && fileInputRef.current.click()}>
              📁 파일 선택
            </button>
            {hasImage && (
              <button type="button" className="btn btn-secondary" onClick={clear}>
                다시 업로드하기
              </button>
            )}
          </div>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="pitr-canvas"
        aria-label="빗속의 사람 그림 캔버스"
        onPointerDown={inputMode === 'draw' ? handlePointerDown : undefined}
        onPointerMove={inputMode === 'draw' ? handlePointerMove : undefined}
        onPointerUp={inputMode === 'draw' ? handlePointerUp : undefined}
        onPointerCancel={inputMode === 'draw' ? handlePointerUp : undefined}
      />
    </div>
  );
}

function ResultReport({ test, onConfirm, onRetake, fromHistory = false, teacherView = false }) {
  const analysis = test?.analysis || {};
  const student = test?.student || getStudent();
  const studentReport = analysis.studentReport || {};
  const teacherReport = analysis.teacherReport || {};
  const qa = Array.isArray(test?.responses) ? test.responses : Object.values(test?.responses || {});
  // 검사 기록에서 다시 볼 때는 예전에 쓴 소감을 그대로 보여 준다(예전엔 빈칸이라 다시 써야 했다).
  const savedReflection = String(test?.studentReflection || '');
  const [reflection, setReflection] = useState(savedReflection);
  const [reflectionError, setReflectionError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = async () => {
    if (teacherView || (fromHistory && reflection.trim() === savedReflection.trim())) {
      onConfirm();
      return;
    }
    if (reflection.trim().length < 5) {
      setReflectionError('소감을 5자 이상 적어주세요.');
      return;
    }
    setReflectionError('');
    setConfirming(true);
    try {
      if (test?.id) {
        await updateTestResult('pitr', test.id, { studentReflection: reflection.trim() }, updateFsDeps);
      }
    } catch (err) {
      console.error('PITR 소감 저장 오류:', err);
    } finally {
      setConfirming(false);
      onConfirm();
    }
  };

  return (
    <div id="pitr-result" className="pitr-result">
      <div className="pitr-result-header">
        <span className="pitr-result-icon">☔</span>
        <div>
          <p className="pitr-result-eyebrow">비 내리는 날 내 마음 탐험 · 결과지</p>
          <h2>{student.name ? `${student.name}의 마음 날씨 보고서` : '나의 마음 날씨 보고서'}</h2>
          <p className="pitr-result-meta">{student.grade}학년 {student.class}반 {student.number}번 {student.name} · 📅 {test?.date || ''}</p>
        </div>
      </div>

      {test?.drawing?.pitr && (
        <div className="pitr-drawing-preview">
          <h3 className="pitr-drawing-title">비 오는 날 내가 그린 그림</h3>
          <img src={test.drawing.pitr} alt="학생이 그린 빗속의 사람 그림" />
        </div>
      )}

      <section className="pitr-report-section">
        <h3>마음의 날씨</h3>
        <p>{studentReport.weatherSummary}</p>
      </section>
      <section className="pitr-report-section">
        <h3>나를 지켜주는 힘</h3>
        <p>{studentReport.strengths}</p>
      </section>
      <section className="pitr-report-section">
        <h3>나에게 해주고 싶은 말</h3>
        <p>{studentReport.encouragement}</p>
      </section>
      <section className="pitr-report-section">
        <h3>다음에 해볼 작은 행동</h3>
        <ul>
          {(studentReport.nextSteps || []).map((step) => <li key={step}>{step}</li>)}
        </ul>
      </section>

      <details className="pitr-pdi">
        <summary>내가 답한 이야기</summary>
        {qa.map((item) => (
          <div className="pitr-pdi-row" key={item.id}>
            <strong>{item.question}</strong>
            <p>{item.answer || '응답 없음'}</p>
          </div>
        ))}
      </details>

      <section className="pitr-reflection-section">
        <h3>📝 나의 소감</h3>
        <p className="pitr-reflection-subtitle">
          {teacherView ? '학생이 결과를 보고 적은 소감입니다.' : '결과를 보고 느낀 점이나 새롭게 알게 된 점을 자유롭게 적어주세요.'}
        </p>
        <textarea
          className="pitr-reflection-textarea"
          rows={4}
          readOnly={teacherView}
          value={teacherView && !reflection ? '(아직 소감을 적지 않았어요)' : reflection}
          onChange={(event) => setReflection(event.target.value)}
          placeholder="예: 내가 우산이 필요하다고 답한 게 신기했어요. 힘들 때 도움을 요청해도 괜찮다는 걸 알게 됐어요."
        />
        {reflectionError && <p className="pitr-error">{reflectionError}</p>}
      </section>

      <div className="pitr-actions">
        {fromHistory ? null : (
          <button type="button" className="btn btn-secondary" onClick={onRetake}>🔄 다시 검사하기</button>
        )}
        <button type="button" className="btn" onClick={handleConfirm} disabled={confirming}>
          {confirming ? '저장 중...' : teacherView ? '교사 대시보드로 돌아가기' : fromHistory ? '검사 기록으로 돌아가기' : '확인'}
        </button>
      </div>
    </div>
  );
}

// 교사가 보던 학생 상세의 개별검사기록 탭으로 돌아간다(학생 목록이 아니라 바로 전 화면).
function goBackToTeacherStudents() {
  returnToTeacherStudentDetail();
}

// 검사 기록 탭으로 돌아간다(다른 검사 결과지의 '돌아가기'와 같은 동작).
function goBackToRecords() {
  const go = window.navigateToScreen || window.showScreen;
  go?.('student-profile');
  setTimeout(() => {
    document.querySelector("#student-profile .tab-btn[data-tab='test-history']")?.click();
  }, 100);
}

export function PitrModuleShell() {
  const [step, setStep] = useState('intro');
  const [isDirty, setDirty] = useState(false);
  const [drawing, setDrawing] = useState('');
  const [questionPhase, setQuestionPhase] = useState('fixed'); // 'fixed' | 'ai'
  const [aiQuestions, setAiQuestions] = useState([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [currentTest, setCurrentTest] = useState(null);
  const [fromHistory, setFromHistory] = useState(false);
  const [teacherView, setTeacherView] = useState(false);
  const canvasRef = useRef(null);

  const allQuestions = [...PITR_FIXED_QUESTIONS, ...aiQuestions];

  const reset = () => {
    setStep('intro');
    setDirty(false);
    setDrawing('');
    setQuestionPhase('fixed');
    setAiQuestions([]);
    setQuestionsLoading(false);
    setAnswers({});
    setSaving(false);
    setError('');
    setCurrentTest(null);
    setFromHistory(false);
    setTeacherView(false);
  };

  useEffect(() => {
    window.initPitrView = () => {
      hideAllScreensExceptPitr();
      reset();
    };
    window.showPitrResult = (testData, options = {}) => {
      hideAllScreensExceptPitr();
      setCurrentTest(testData);
      setFromHistory(true);
      setTeacherView(!!options.teacherView);
      setStep('result');
    };
    return () => {
      if (window.initPitrView) delete window.initPitrView;
      if (window.showPitrResult) delete window.showPitrResult;
    };
  }, []);

  const handleAnswer = (id, value) => {
    setAnswers((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  const submitDrawing = () => {
    if (!isDirty) {
      setError('그림을 먼저 그려주세요.');
      return;
    }
    setError('');
    const canvas = canvasRef.current;
    if (canvas) setDrawing(canvas.toDataURL('image/png'));
    setStep('questions');
  };

  // 기본 3문항을 모두 답해야만 다음으로 넘어갈 수 있다 — 넘어가는 순간 그림 + 이 답변을
  // 함께 본 AI가 맞춤 문항 5개를 만든다(생성 전에는 기본 문항조차 채우지 않은 채 다음으로
  // 못 가게 막아, 학생이 성의 없이 건너뛰는 것을 방지한다).
  const submitFixedAnswers = async () => {
    const missing = PITR_FIXED_QUESTIONS.find((item) => !String(answers[item.id] || '').trim());
    if (missing) {
      setError('모든 질문에 답하면 다음으로 넘어갈 수 있어요.');
      return;
    }
    setError('');
    setQuestionsLoading(true);
    const fixedQa = buildPitrAnswerList(PITR_FIXED_QUESTIONS, answers);
    const qs = await generatePitrAiQuestions(drawing, fixedQa, callPitrGemini);
    setAiQuestions(qs);
    setQuestionsLoading(false);
    setQuestionPhase('ai');
  };

  const submitTest = async () => {
    const missingAi = aiQuestions.find((item) => !String(answers[item.id] || '').trim());
    if (missingAi) {
      setError('모든 질문에 답하면 결과를 볼 수 있어요.');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) {
      setError('그림을 저장할 수 없습니다. 다시 시도해주세요.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const student = getStudent();
      const qa = buildPitrAnswerList(allQuestions, answers);
      const drawingDataUrl = canvas.toDataURL('image/png');
      const fallbackAnalysis = buildPitrFallbackAnalysis({
        qa,
        studentName: student.name || '학생',
        generatedAt: todayIso(),
      });
      const aiStudentReport = await runPitrStudentAnalysis({ drawing: drawingDataUrl, qa });
      const analysis = aiStudentReport
        ? {
            ...fallbackAnalysis,
            studentReport: aiStudentReport,
            model: 'gemini-2.5-flash+fallback-teacher-v1',
          }
        : fallbackAnalysis;
      const payload = buildPitrPayload({
        student,
        drawingDataUrl,
        responses: qa,
        analysis,
        now: new Date(),
      });
      const docRef = await savePitrTest(payload, fsDeps);
      const saved = { id: docRef?.id, ...payload };
      AppState.currentTestId = docRef?.id || null;
      setCurrentTest(saved);
      setStep('result');
    } catch (err) {
      console.error('PITR 저장 오류:', err);
      setError('검사 결과를 저장하는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setSaving(false);
    }
  };

  if (step === 'result') {
    // key: 다른 회차 결과를 이어서 열 때 소감 입력칸이 이전 회차 값으로 남지 않게 한다.
    return (
      <ResultReport
        key={currentTest?.id || 'new'}
        test={currentTest}
        fromHistory={fromHistory}
        teacherView={teacherView}
        onConfirm={() => {
          if (teacherView) goBackToTeacherStudents();
          else if (fromHistory) goBackToRecords();
          else goBackToDashboard();
          reset();
        }}
        onRetake={reset}
      />
    );
  }

  const cls = (name) => `module-content${step === name ? '' : ' hidden'}`;

  return (
    <>
      <div id="pitr-intro" className={cls('intro')}>
        <div className="character-circle">
          <span>☔</span>
        </div>
        <h2>비 내리는 날 내 마음 탐험</h2>
        <p>비 오는 장면 속 사람을 그리며, 힘든 순간에 나를 지켜주는 마음의 힘을 살펴봐요.</p>
        <p>그림 실력은 중요하지 않아요. 떠오르는 장면을 편하게 표현하면 됩니다.</p>
        <div className="pitr-actions">
          <button type="button" className="btn" onClick={() => setStep('drawing')}>탐험 시작하기</button>
          <button type="button" className="btn btn-secondary" onClick={goBackToDashboard}>대시보드로 돌아가기</button>
        </div>
      </div>

      <div id="pitr-drawing" className={cls('drawing')}>
        <h2>☔ 비 내리는 날 내 마음 탐험</h2>
        <div className="pitr-instruction-text">
          <p>
            여러분, 지금 밖에 비가 내린다고 상상해 보세요. 그 빗속에 어떤 사람이 서 있어요.
            그 사람의 얼굴, 몸, 팔, 다리가 다 보이게 멋진 모습으로 그려볼까요?
            막대기나 선으로만 된 사람(졸라맨) 말고, 옷도 입고 있는 진짜 사람의 모습으로요!
            그 사람이 무엇을 하고 있는지, 어떤 상황인지 자유롭게 그려보세요.
            정답은 없으니까 여러분이 생각나는 대로 마음껏 그리면 돼요!
          </p>
        </div>
        <PitrCanvas canvasRef={canvasRef} onDirtyChange={setDirty} />
        {error && <p className="pitr-error">{error}</p>}
        <div className="pitr-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setStep('intro')}>이전으로</button>
          <button type="button" className="btn" onClick={submitDrawing}>그림 완료</button>
          <button type="button" className="btn btn-secondary" onClick={goBackToDashboard}>대시보드로 돌아가기</button>
        </div>
      </div>

      <div id="pitr-questions" className={cls('questions')}>
        <h2>💬 그림 속 이야기를 들려주세요</h2>
        {drawing && (
          <div className="drawing-preview-explorer">
            <h4>📋 내가 그린 그림</h4>
            <div className="preview-frame">
              <img src={drawing} alt="내가 그린 그림" className="preview-image-explorer" />
            </div>
          </div>
        )}

        {questionPhase === 'fixed' && (
          <>
            <p className="pitr-question-phase-hint">먼저 기본 질문 5개에 답해주세요. 답을 다 쓰면 그림을 보고 만든 추가 질문이 나와요.</p>
            <div className="pitr-questions">
              {PITR_FIXED_QUESTIONS.map((item, index) => (
                <label className="pitr-question" key={item.id}>
                  <span className="pitr-question-number">Q{index + 1}</span>
                  <span className="pitr-question-body">
                    <span className="pitr-question-text">{item.text}</span>
                    <textarea value={answers[item.id] || ''} onChange={(event) => handleAnswer(item.id, event.target.value)} rows={3} />
                  </span>
                </label>
              ))}
            </div>
            {error && <p className="pitr-error">{error}</p>}
            <div className="pitr-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setStep('drawing')} disabled={questionsLoading}>이전으로</button>
              <button type="button" className="btn" onClick={submitFixedAnswers} disabled={questionsLoading}>
                {questionsLoading ? '질문을 만드는 중...' : '다음'}
              </button>
            </div>
          </>
        )}

        {questionPhase === 'ai' && (
          <>
            <p className="pitr-question-phase-hint">그림과 답변을 보고 만든 추가 질문이에요. 모두 답하면 결과를 볼 수 있어요.</p>
            <div className="pitr-questions">
              {aiQuestions.map((item, index) => (
                <label className="pitr-question" key={item.id}>
                  <span className="pitr-question-number">Q{PITR_FIXED_QUESTIONS.length + index + 1}</span>
                  <span className="pitr-question-body">
                    <span className="pitr-question-text">{item.text}</span>
                    <textarea value={answers[item.id] || ''} onChange={(event) => handleAnswer(item.id, event.target.value)} rows={3} />
                  </span>
                </label>
              ))}
            </div>
            {error && <p className="pitr-error">{error}</p>}
            <div className="pitr-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setQuestionPhase('fixed')} disabled={saving}>이전으로</button>
              <button type="button" className="btn" onClick={submitTest} disabled={saving}>{saving ? '저장 중...' : '결과 보기'}</button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
