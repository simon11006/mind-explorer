import { useCallback, useEffect, useState } from 'react';
import { getPersonalityQuestions } from '../../data/personality-questions-bank.js';

const t = (key, fallback) => (typeof window !== 'undefined' && typeof window.t === 'function' ? window.t(key) : fallback);

// personality-module.js의 intro/question/complete 화면 상태 + 네비게이션을 소유하는 훅.
// 결과 화면/AI분석/성찰일지/교사뷰는 여전히 personality-module.js(classic)가 소유하며,
// window.PersonalityModule을 그대로 미러링해서 그 아래 로직(calculateBig5Scores 등)은
// 손대지 않고 그대로 재사용한다.
export function usePersonalityFlow() {
  const [screen, setScreen] = useState('intro');
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selectedValue, setSelectedValue] = useState(null);

  const mirror = useCallback((patch) => {
    if (window.PersonalityModule) Object.assign(window.PersonalityModule, patch);
  }, []);

  // 클래식 initPersonalityModule()이 화면 재진입 시 호출하는 브릿지. 답변은 지우지 않는다
  // (원본도 재진입만으로는 answers를 지우지 않고, "검사 시작하기" 클릭 시에만 초기화했다).
  //
  // #personality-result를 직접 강제로 숨긴다(React state와 무관하게 매번 실행) — 결과 화면은
  // classic showPersonalityResult()가 React 렌더 밖에서 classList를 직접 조작하는 노드라,
  // screen이 이미 'intro'인 상태에서 setScreen('intro')를 다시 호출하면(같은 값) React가
  // 리렌더를 건너뛰어(bail-out) JSX가 내는 "hidden" 클래스가 실제 DOM에 재적용되지 않는다.
  // 검사 결과를 본 뒤 재입장하면 결과 화면이 계속 보이는 버그를 라이브 테스트로 발견.
  const resetToIntro = useCallback(() => {
    setScreen('intro');
    setSelectedValue(null);
    const resultEl = document.getElementById('personality-result');
    if (resultEl) resultEl.classList.add('hidden');
  }, []);

  useEffect(() => {
    window.resetPersonalityFlow = resetToIntro;
    return () => { delete window.resetPersonalityFlow; };
  }, [resetToIntro]);

  const start = useCallback(() => {
    const qs = getPersonalityQuestions();
    setQuestions(qs);
    setAnswers([]);
    setCurrentIndex(0);
    setSelectedValue(null);
    setScreen('question');
    mirror({ questions: qs, answers: [], currentQuestionIndex: 0, isCompleted: false });
  }, [mirror]);

  const goToIndex = useCallback((index, restoredValue) => {
    setCurrentIndex(index);
    setSelectedValue(restoredValue ?? null);
    mirror({ currentQuestionIndex: index });
  }, [mirror]);

  // 원본 nextPersonalityQuestion()과 동일하게, 앞으로 이동할 때는 이전 답변을 복원하지 않는다
  // (복원은 이전(prev) 방향으로 돌아갈 때만 일어난다 — restorePreviousAnswer는 원본에서도
  // previousPersonalityQuestion()에서만 호출됨).
  const advance = useCallback((fromIndex) => {
    if (fromIndex < questions.length - 1) {
      goToIndex(fromIndex + 1, null);
    } else {
      setScreen('complete');
      mirror({ isCompleted: true });
    }
  }, [goToIndex, mirror, questions.length]);

  // 옵션 선택: 즉시 선택 상태 반영 + 원본과 동일하게 500ms 후 자동으로 다음 문항 진행.
  const selectOption = useCallback((value) => {
    setSelectedValue(value);
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = value;
      mirror({ answers: next });
      setTimeout(() => advance(currentIndex), 500);
      return next;
    });
  }, [currentIndex, mirror, advance]);

  const prev = useCallback(() => {
    if (currentIndex > 0) {
      const targetIndex = currentIndex - 1;
      goToIndex(targetIndex, answers[targetIndex] ?? null);
    }
  }, [currentIndex, answers, goToIndex]);

  const next = useCallback(() => {
    if (answers[currentIndex] === undefined || answers[currentIndex] === null) {
      const alertFn = typeof window.showAlert === 'function' ? window.showAlert : window.alert;
      alertFn(t('personality.question.pleaseSelectAnswer', '답변을 선택해주세요.'));
      return;
    }
    advance(currentIndex);
  }, [currentIndex, answers, advance]);

  // 검사 중 대시보드로 돌아가기: 원본 personality-question-back-btn 인라인 핸들러와 동일한
  // confirm-then-reset-then-navigate 동작(classic 함수는 이미 window에 있으므로 그대로 호출).
  const backToDashboard = useCallback(() => {
    if (currentIndex > 0 && screen === 'question') {
      const confirmed = window.confirm(t(
        'personality.confirmExit',
        '성격돋보기 검사를 중단하고 대시보드로 돌아가시겠어요?\n\n⚠️ 주의: 지금까지 진행한 검사 기록이 모두 삭제됩니다.\n\n계속 진행하시겠어요?'
      ));
      if (!confirmed) return;
      setAnswers([]);
      setCurrentIndex(0);
      mirror({ currentQuestionIndex: 0, answers: [], isCompleted: false });
    }
    if (typeof window.immediateReturnToDashboardFromPersonality === 'function') {
      window.immediateReturnToDashboardFromPersonality();
    }
  }, [currentIndex, screen, mirror]);

  const showResults = useCallback(() => {
    if (typeof window.showPersonalityResult === 'function') {
      window.showPersonalityResult();
    }
  }, []);

  const question = questions[currentIndex] || null;
  const totalQuestions = questions.length;
  const progress = totalQuestions > 0 ? Math.round(((currentIndex + 1) / totalQuestions) * 100) : 0;
  const isLastQuestion = totalQuestions > 0 && currentIndex === totalQuestions - 1;

  return {
    screen,
    question,
    currentIndex,
    totalQuestions,
    progress,
    isLastQuestion,
    selectedValue,
    hasAnswer: selectedValue !== null,
    start,
    selectOption,
    prev,
    next,
    backToDashboard,
    showResults,
  };
}
