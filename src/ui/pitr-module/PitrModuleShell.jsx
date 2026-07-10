import React, { useEffect, useRef, useState } from 'react';
import { AppState } from '../../app/app-classic.js';
import { db, collection, addDoc } from '../../app/firebase.js';
import { PITR_QUESTIONS, buildPitrFallbackAnalysis, normalizePitrResponses } from '../../data/pitr-analysis.js';
import { buildPitrPayload, savePitrTest } from '../../data/pitr-repository.js';
import { runPitrStudentAnalysis } from './pitr-flow-logic.js';
import './pitr-module.css';

const fsDeps = { db, collection, addDoc };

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

function PitrCanvas({ onDirtyChange, canvasRef }) {
  const drawing = useRef(false);
  const strokes = useRef([]);
  const currentStroke = useRef(null);
  const [brushSize, setBrushSize] = useState(3);
  const [mode, setMode] = useState('pen');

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

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    strokes.current.forEach((stroke) => drawStroke(ctx, stroke));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const previous = [...strokes.current];
      canvas.width = Math.max(320, Math.round(rect.width));
      canvas.height = Math.max(420, Math.round(rect.height));
      strokes.current = previous;
      redraw();
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const pointFromEvent = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const handlePointerDown = (event) => {
    event.preventDefault();
    canvasRef.current.setPointerCapture?.(event.pointerId);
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
    onDirtyChange?.(false);
    redraw();
  };

  const undo = () => {
    strokes.current.pop();
    onDirtyChange?.(strokes.current.length > 0);
    redraw();
  };

  return (
    <div className="pitr-canvas-wrap">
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
      <canvas
        ref={canvasRef}
        className="pitr-canvas"
        aria-label="빗속의 사람 그림 캔버스"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
    </div>
  );
}

function ResultReport({ test, onBack }) {
  const analysis = test?.analysis || {};
  const student = test?.student || getStudent();
  const studentReport = analysis.studentReport || {};
  const teacherReport = analysis.teacherReport || {};
  const responses = normalizePitrResponses(test?.responses || {});

  return (
    <div id="pitr-result" className="pitr-result">
      <div className="pitr-result-header">
        <span className="pitr-result-icon">☔</span>
        <div>
          <p className="pitr-result-eyebrow">빗속의 나 · 결과지</p>
          <h2>{student.name ? `${student.name}의 마음 날씨 보고서` : '나의 마음 날씨 보고서'}</h2>
          <p className="pitr-result-meta">{student.grade}학년 {student.class}반 {student.number}번 {student.name} · 📅 {test?.date || ''}</p>
        </div>
      </div>

      {test?.drawing?.pitr && (
        <div className="pitr-drawing-preview">
          <h3 className="pitr-drawing-title">내가 그린 빗속의 나</h3>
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

      <details className="pitr-teacher-preview">
        <summary>교사용 보고서 요약</summary>
        <p>{teacherReport.summary}</p>
        <p>{teacherReport.stressObservation}</p>
        <p>{teacherReport.resourceObservation}</p>
      </details>

      <details className="pitr-pdi">
        <summary>내가 답한 이야기</summary>
        {Object.entries(responses).map(([id, item]) => (
          <div className="pitr-pdi-row" key={id}>
            <strong>{item.question}</strong>
            <p>{item.answer || '응답 없음'}</p>
          </div>
        ))}
      </details>

      <div className="pitr-actions">
        <button type="button" className="btn btn-secondary" onClick={onBack}>대시보드로 돌아가기</button>
      </div>
    </div>
  );
}

export function PitrModuleShell() {
  const [step, setStep] = useState('intro');
  const [isDirty, setDirty] = useState(false);
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [currentTest, setCurrentTest] = useState(null);
  const canvasRef = useRef(null);

  const reset = () => {
    setStep('intro');
    setDirty(false);
    setAnswers({});
    setSaving(false);
    setError('');
    setCurrentTest(null);
  };

  useEffect(() => {
    window.initPitrView = () => {
      hideAllScreensExceptPitr();
      reset();
    };
    window.showPitrResult = (testData) => {
      hideAllScreensExceptPitr();
      setCurrentTest(testData);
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
    setStep('questions');
  };

  const submitTest = async () => {
    const missing = PITR_QUESTIONS.find((item) => !String(answers[item.id] || '').trim());
    if (missing) {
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
      const responses = normalizePitrResponses(answers);
      const drawingDataUrl = canvas.toDataURL('image/png');
      const fallbackAnalysis = buildPitrFallbackAnalysis({
        responses,
        studentName: student.name || '학생',
        generatedAt: todayIso(),
      });
      const aiStudentReport = await runPitrStudentAnalysis({ drawing: drawingDataUrl, responses });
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
        responses,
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
    return <ResultReport test={currentTest} onBack={goBackToDashboard} />;
  }

  return (
    <div className="pitr-root">
      {step === 'intro' && (
        <section className="pitr-panel pitr-intro">
          <div className="pitr-mark">☔</div>
          <h2>빗속의 나</h2>
          <p>비 오는 장면 속 사람을 그리며, 힘든 순간에 나를 지켜주는 마음의 힘을 살펴봐요.</p>
          <p>그림 실력은 중요하지 않아요. 떠오르는 장면을 편하게 표현하면 됩니다.</p>
          <div className="pitr-intro-actions">
            <button type="button" className="btn" onClick={() => setStep('drawing')}>시작하기</button>
            <button type="button" className="btn btn-secondary" onClick={goBackToDashboard}>대시보드로 돌아가기</button>
          </div>
        </section>
      )}

      {step === 'drawing' && (
        <section className="pitr-panel">
          <div className="pitr-step-head">
            <span>1/2</span>
            <h2>빗속에 있는 사람을 그려주세요</h2>
            <p>사람은 만화나 막대 인간이 아닌, 몸이 있는 사람으로 그려주세요.</p>
          </div>
          <PitrCanvas canvasRef={canvasRef} onDirtyChange={setDirty} />
          {error && <p className="pitr-error">{error}</p>}
          <div className="pitr-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setStep('intro')}>이전으로</button>
            <button type="button" className="btn" onClick={submitDrawing}>그림 완료</button>
          </div>
        </section>
      )}

      {step === 'questions' && (
        <section className="pitr-panel">
          <div className="pitr-step-head">
            <span>2/2</span>
            <h2>그림 속 이야기를 들려주세요</h2>
            <p>정답은 없어요. 그림을 그리며 떠오른 생각을 편하게 적어주세요.</p>
          </div>
          <div className="pitr-questions">
            {PITR_QUESTIONS.map((item) => (
              <label className="pitr-question" key={item.id}>
                <span>{item.question}</span>
                <textarea value={answers[item.id] || ''} onChange={(event) => handleAnswer(item.id, event.target.value)} rows={3} />
              </label>
            ))}
          </div>
          {error && <p className="pitr-error">{error}</p>}
          <div className="pitr-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setStep('drawing')} disabled={saving}>이전으로</button>
            <button type="button" className="btn" onClick={submitTest} disabled={saving}>{saving ? '저장 중...' : '결과 보기'}</button>
          </div>
        </section>
      )}
    </div>
  );
}
