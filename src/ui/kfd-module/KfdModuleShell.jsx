import React, { useEffect, useState } from 'react';
import { useKfdFlow } from './useKfdFlow.js';
import { KfdCanvas } from './KfdCanvas.jsx';
import { KFD_FIXED_QUESTIONS } from '../../data/kfd-prompts.js';
import { generateKfdAiQuestions, buildAnswerList, runKfdAnalysis, callKfdGemini, DEFAULT_STUDENT_ANALYSIS } from './kfd-flow-logic.js';
import { KfdResultView } from '../kfd-result/KfdResultView.jsx';
import { saveKfdTest } from '../../data/kfd-repository.js';
import { updateTestResult } from '../../data/test-results-repository.js';
import { AppState } from '../../app/app-classic.js';
import { db, doc, updateDoc } from '../../app/firebase.js';
import { openStudentModule } from '../student-home/open-module.js';
import { returnToTeacherStudentDetail } from '../teacher-student-tests/return-to-detail.js';

const updateFsDeps = { db, doc, updateDoc };

/*
 * KFD(가족동적화)는 신규 검사라 클래식 브릿지가 없다 — HTP와 달리 이 컴포넌트가
 * 5화면(intro/drawing/questions/complete/result) 전환뿐 아니라 그림/질문/답변/분석
 * 상태까지 전부 소유한다(useKfdFlow.js).
 *
 * #kfd-result는 KfdResultView가 채운다. 결과 화면 진입 시 Firestore 저장(saveKfdTest)도
 * 함께 시도하지만, 저장 실패가 결과 화면 표시를 막지 않는다 — HTP와 동일한 우선순위
 * (아이 경험 > 저장, htp-module-classic.js saveHtpResult 실패 처리와 같은 원칙).
 */
export function KfdModuleShell() {
  const {
    screen, setScreen,
    drawing, setDrawing,
    questionPhase, setQuestionPhase,
    aiQuestions, setAiQuestions,
    answers, setAnswers,
    analysis, setAnalysis,
  } = useKfdFlow();

  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [resultLoading, setResultLoading] = useState(false);
  const [questionError, setQuestionError] = useState('');
  const [savedTestId, setSavedTestId] = useState(null);
  const [reflection, setReflection] = useState('');
  const [reflectionError, setReflectionError] = useState('');
  const [confirming, setConfirming] = useState(false);
  // 검사 기록에서 '결과 보기'로 들어온 지난 검사(없으면 방금 끝낸 검사를 보는 중).
  const [viewTest, setViewTest] = useState(null);
  // 교사가 학생 상세(개별검사기록)에서 연 경우: 소감은 읽기 전용, 돌아갈 곳은 교사 대시보드.
  const [teacherView, setTeacherView] = useState(false);

  const allQuestions = [...KFD_FIXED_QUESTIONS, ...aiQuestions];

  const cls = (name) => `module-content${screen === name ? '' : ' hidden'}`;

  const goDashboard = () => window.showScreen?.('student-dashboard');

  // 검사 기록 탭으로 돌아간다(다른 검사 결과지의 '돌아가기'와 같은 동작).
  const goRecords = () => {
    const go = window.navigateToScreen || window.showScreen;
    go?.('student-profile');
    setTimeout(() => {
      document.querySelector("#student-profile .tab-btn[data-tab='test-history']")?.click();
    }, 100);
  };

  // 검사 기록의 '결과 보기' → 다른 검사처럼 전체 화면 결과지로 연다(PITR의 showPitrResult와 같은 규약).
  useEffect(() => {
    window.showKfdResult = (test, options = {}) => {
      if (!test) return;
      openStudentModule('kfd');
      setTeacherView(!!options.teacherView);
      setViewTest(test);
      setDrawing(test.drawing || null);
      setAnalysis(test.analysis || DEFAULT_STUDENT_ANALYSIS);
      setSavedTestId(test.id || null);
      setReflection(test.studentReflection || '');
      setReflectionError('');
      setScreen('result');
    };
    return () => { delete window.showKfdResult; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDrawingReady = (dataUrl) => {
    setDrawing(dataUrl);
    setScreen('questions');
  };

  const handleAnswerChange = (id, value) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  // 기본 3문항을 모두 답해야만 다음으로 넘어갈 수 있다 — 넘어가는 순간 그림 + 이 답변을
  // 함께 본 AI가 맞춤 문항 5개를 만든다.
  const submitFixedAnswers = async () => {
    const missing = KFD_FIXED_QUESTIONS.find((item) => !String(answers[item.id] || '').trim());
    if (missing) {
      setQuestionError('모든 질문에 답하면 다음으로 넘어갈 수 있어요.');
      return;
    }
    setQuestionError('');
    setQuestionsLoading(true);
    const fixedQa = buildAnswerList(KFD_FIXED_QUESTIONS, answers);
    const qs = await generateKfdAiQuestions(drawing, fixedQa, callKfdGemini);
    setAiQuestions(qs);
    setQuestionsLoading(false);
    setQuestionPhase('ai');
  };

  const handleSubmitAnswers = () => {
    const missing = aiQuestions.find((item) => !String(answers[item.id] || '').trim());
    if (missing) {
      setQuestionError('모든 질문에 답하면 다음으로 넘어갈 수 있어요.');
      return;
    }
    setQuestionError('');
    setScreen('complete');
  };

  const handleShowResult = async () => {
    setResultLoading(true);
    const qa = buildAnswerList(allQuestions, answers);
    const result = await runKfdAnalysis({ drawing, qa }, callKfdGemini);
    const finalAnalysis = result || DEFAULT_STUDENT_ANALYSIS;
    setAnalysis(finalAnalysis);

    const user = AppState?.currentUser;
    if (user) {
      try {
        const id = await saveKfdTest(
          { user, drawing, answers: qa, analysis: finalAnalysis },
          {
            db: window.db,
            collection: window.collection,
            addDoc: window.addDoc,
          }
        );
        setSavedTestId(id || null);
      } catch (err) {
        // 저장 실패해도 결과 화면은 보여준다(HTP와 동일한 우선순위: 아이 경험 > 저장).
        console.error('KFD 검사 결과 저장 실패:', err);
        alert('결과 저장 중 오류가 발생했습니다.');
      }
    } else {
      console.error('사용자 정보가 없습니다.');
    }

    setResultLoading(false);
    setScreen('result');
  };

  const handleReset = () => {
    setScreen('intro');
    setDrawing(null);
    setQuestionPhase('fixed');
    setAiQuestions([]);
    setAnswers({});
    setAnalysis(null);
    setQuestionsLoading(false);
    setQuestionError('');
    setSavedTestId(null);
    setReflection('');
    setReflectionError('');
    setConfirming(false);
    setViewTest(null);
    setTeacherView(false);
  };

  // 교사가 보던 학생 상세의 개별검사기록 탭으로 돌아간다(학생 목록이 아니라 바로 전 화면).
  const goTeacherStudents = () => returnToTeacherStudentDetail();

  const handleConfirm = async () => {
    if (teacherView) {
      goTeacherStudents();
      handleReset();
      return;
    }
    // 지난 검사를 다시 보는 중이고 소감을 고치지 않았다면 그대로 돌아간다.
    if (viewTest && reflection.trim() === String(viewTest.studentReflection || '').trim()) {
      goRecords();
      handleReset();
      return;
    }
    if (reflection.trim().length < 5) {
      setReflectionError('소감을 5자 이상 적어주세요.');
      return;
    }
    setReflectionError('');
    setConfirming(true);
    try {
      if (savedTestId) {
        await updateTestResult('kfd', savedTestId, { studentReflection: reflection.trim() }, updateFsDeps);
      }
    } catch (err) {
      console.error('KFD 소감 저장 오류:', err);
    } finally {
      setConfirming(false);
      if (viewTest) goRecords(); else goDashboard();
      // 다음에 검사를 열면 결과 화면이 아니라 처음(안내)부터 시작하게 한다.
      handleReset();
    }
  };

  return (
    <>
      {/* KFD 안내 화면 */}
      <div id="kfd-intro" className={cls('intro')}>
        <div className="character-circle bounce">
          <span>🏠</span>
        </div>
        <h2>🏠 우리 가족 그림탐험</h2>
        <div className="kfd-intro-message">
          <p>
            함께 사는 가족(나도 꼭 포함!)이 무언가를 하고 있는 모습을 그려보자.
            그림 실력은 전혀 중요하지 않아!
          </p>
          <p>연필로 그리듯 검정 펜으로만 그려요.</p>
        </div>
        <div className="kfd-intro-actions">
          <button
            id="start-kfd"
            className="btn"
            type="button"
            onClick={() => setScreen('drawing')}
          >
            🚀 탐험 시작하기!
          </button>
          <button className="btn btn-secondary" type="button" onClick={goDashboard}>
            대시보드로 돌아가기
          </button>
        </div>
      </div>

      {/* KFD 그림 그리기 화면 */}
      <div id="kfd-drawing" className={cls('drawing')}>
        <h2>🏠 우리 가족 그림탐험</h2>
        <div className="kfd-intro-message">
          <p>
            여러분, 우리 가족을 생각해 볼까요? 나를 포함해서 우리 가족 모두가 함께 무언가를 하고 있는
            모습을 그려볼 거예요. 막대기나 선으로만 된 사람(졸라맨) 말고, 옷도 입고 있는 진짜 사람의
            모습으로 그려주세요. 가족이 지금 무엇을 하고 있는지, 어떤 순간인지 자유롭게 그려보세요.
            정답은 없으니까 여러분이 생각나는 대로 마음껏 그리면 돼요!
          </p>
        </div>
        <KfdCanvas
          onImageReady={handleDrawingReady}
          onPrevious={() => setScreen('intro')}
          onDashboard={goDashboard}
        />
      </div>

      {/* KFD 질문 화면 */}
      <div id="kfd-questions" className={cls('questions')}>
        <h2>💬 그림 이야기를 들려줘</h2>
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
            <p className="kfd-question-phase-hint">먼저 기본 질문 5개에 답해줘. 답을 다 쓰면 그림을 보고 만든 추가 질문이 나와.</p>
            <div className="kfd-question-list">
              {KFD_FIXED_QUESTIONS.map((q, index) => (
                <div className="kfd-question-item" key={q.id}>
                  <span className="kfd-question-number">Q{index + 1}</span>
                  <div className="kfd-question-body">
                    <label htmlFor={`kfd-answer-${q.id}`}>{q.text}</label>
                    <textarea
                      id={`kfd-answer-${q.id}`}
                      value={answers[q.id] || ''}
                      onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
            {questionError && <p className="kfd-error">{questionError}</p>}
            <div className="question-submit-area">
              <div className="step-navigation-buttons" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <button className="btn" type="button" disabled={questionsLoading} onClick={submitFixedAnswers}>
                  {questionsLoading ? '질문을 만드는 중...' : '다음'}
                </button>
                <button
                  className="btn btn-secondary"
                  type="button"
                  style={{ marginLeft: 'auto' }}
                  onClick={goDashboard}
                  disabled={questionsLoading}
                >
                  대시보드로 돌아가기
                </button>
              </div>
            </div>
          </>
        )}

        {questionPhase === 'ai' && (
          <>
            <p className="kfd-question-phase-hint">그림과 답변을 보고 만든 추가 질문이야. 모두 답하면 다음으로 넘어갈 수 있어.</p>
            <div className="kfd-question-list">
              {aiQuestions.map((q, index) => (
                <div className="kfd-question-item" key={q.id}>
                  <span className="kfd-question-number">Q{KFD_FIXED_QUESTIONS.length + index + 1}</span>
                  <div className="kfd-question-body">
                    <label htmlFor={`kfd-answer-${q.id}`}>{q.text}</label>
                    <textarea
                      id={`kfd-answer-${q.id}`}
                      value={answers[q.id] || ''}
                      onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
            {questionError && <p className="kfd-error">{questionError}</p>}
            <div className="question-submit-area">
              <div className="step-navigation-buttons" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <button
                  id="submit-kfd-answers"
                  className="btn"
                  type="button"
                  onClick={handleSubmitAnswers}
                >
                  🚀 답변 완료!
                </button>
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => setQuestionPhase('fixed')}
                >
                  이전으로
                </button>
                <button
                  id="kfd-questions-back-btn"
                  className="btn btn-secondary"
                  type="button"
                  style={{ marginLeft: 'auto' }}
                  onClick={goDashboard}
                >
                  대시보드로 돌아가기
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* KFD 완료 화면 */}
      <div id="kfd-complete" className={cls('complete')}>
        <div className="character-circle bounce">
          <span>🎉</span>
        </div>
        <h2>가족 그림탐험을 완료했어요!</h2>
        {resultLoading ? (
          <p className="kfd-loading-text">🎨 AI가 가족 그림을 읽고 있어요...</p>
        ) : (
          <button
            id="show-kfd-result"
            className="btn"
            type="button"
            onClick={handleShowResult}
          >
            결과 보기
          </button>
        )}
        <div className="drawing-submit-area">
          <button
            id="kfd-complete-back-btn"
            className="btn btn-secondary"
            type="button"
            onClick={goDashboard}
          >
            대시보드로 돌아가기
          </button>
        </div>
      </div>

      {/* KFD 결과 화면 */}
      <div id="kfd-result" className={cls('result')}>
        {analysis && (
          <>
            <KfdResultView
              analysis={analysis}
              drawing={drawing}
              studentName={(teacherView ? viewTest?.studentInfo?.name : AppState?.currentUser?.name) || ''}
              date={viewTest ? String(viewTest.date || '').replace(/-/g, '.') : new Date().toLocaleDateString('ko-KR')}
            />
            <section className="kfd-reflection-section">
              <h3>📝 나의 소감</h3>
              <p className="kfd-reflection-subtitle">
                {teacherView ? '학생이 결과를 보고 적은 소감입니다.' : '결과를 보고 느낀 점이나 새롭게 알게 된 점을 자유롭게 적어주세요.'}
              </p>
              <textarea
                className="kfd-reflection-textarea"
                rows={4}
                readOnly={teacherView}
                value={teacherView && !reflection ? '(아직 소감을 적지 않았어요)' : reflection}
                onChange={(event) => setReflection(event.target.value)}
                placeholder="예: 우리 가족이 함께 밥 먹는 모습을 그려서 마음이 따뜻해졌어요."
              />
              {reflectionError && <p className="kfd-error">{reflectionError}</p>}
            </section>
            <div className="kfd-result-actions">
              {viewTest ? null : (
                <button type="button" className="btn btn-secondary" onClick={handleReset}>🔄 다시 검사하기</button>
              )}
              <button type="button" className="btn" onClick={handleConfirm} disabled={confirming}>
                {confirming ? '저장 중...' : teacherView ? '교사 대시보드로 돌아가기' : viewTest ? '검사 기록으로 돌아가기' : '확인'}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default KfdModuleShell;
