import { useCallback, useEffect, useState } from 'react';
import { sctQuestions } from '../../data/sct-questions-bank.js';
import { selectSctQuestions } from '../../data/sct-analysis-helpers.js';

const t = (key, fallback) => (typeof window.t === 'function' ? window.t(key) : fallback);

function getCurrentGrade() {
  try {
    const saved = JSON.parse(localStorage.getItem('currentUser') || 'null');
    return (saved && saved.grade) || '3';
  } catch (_) {
    return '3';
  }
}

function getTranslatedQuestions() {
  return typeof window.getSCTQuestions === 'function' ? window.getSCTQuestions() : sctQuestions;
}

// 현재 언어에 맞는 문항 텍스트 (showQuestion()의 번역 조회 로직과 동일).
function translateQuestionText(question) {
  if (!question) return '';
  const currentLang = window.I18n ? window.I18n.currentLanguage : 'ko';
  const translated = typeof window.getSCTQuestions === 'function' ? window.getSCTQuestions(currentLang) : null;
  if (translated) {
    const found = translated.find((q) => q.id === question.id);
    if (found) return found.text;
  }
  return question.text;
}

// sct-module.js의 intro/question/complete 화면 상태 + 네비게이션을 소유하는 훅.
// 결과 분석/저장/AI분석/성찰일기/교사뷰는 여전히 sct-module.js(classic)가 소유하며,
// window.SCTState를 그대로 미러링해서 그 아래 로직은 손대지 않고 그대로 재사용한다.
export function useSctFlow() {
  const [screen, setScreen] = useState('intro');
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [starting, setStarting] = useState(false);

  const mirrorToSctState = useCallback((patch) => {
    if (window.SCTState) Object.assign(window.SCTState, patch);
  }, []);

  const reset = useCallback(() => {
    setScreen('intro');
    setCurrentIndex(0);
    setAnswers({});
    setSelectedQuestions([]);
    setStarting(false);
    mirrorToSctState({
      currentQuestionIndex: 0,
      answers: {},
      alreadySaved: false,
      savedTestId: null,
    });
  }, [mirrorToSctState]);

  // 클래식 initSctView()가 예전 resetSct()+showSctScreen('sct-intro') 대신 호출하는 브릿지.
  // 결과 화면(#sct-result)의 가시성은 여전히 showSctScreen이 직접 DOM으로 관리하므로 여기서
  // 건드리지 않는다 — 이 훅은 오직 intro/question/complete 세 화면만 소유한다.
  useEffect(() => {
    window.resetSctFlow = reset;
    window.sctFlowGoToQuestion = (index) => {
      setScreen('question');
      setCurrentIndex(Math.max(0, index));
    };
    return () => {
      delete window.resetSctFlow;
      delete window.sctFlowGoToQuestion;
    };
  }, [reset]);

  const start = useCallback(() => {
    if (starting) return;
    setStarting(true);
    const grade = getCurrentGrade();
    const translated = getTranslatedQuestions();
    const questions = selectSctQuestions(grade, translated);
    setSelectedQuestions(questions);
    setAnswers({});
    setCurrentIndex(0);
    setScreen('question');
    mirrorToSctState({
      selectedQuestions: questions,
      answers: {},
      currentQuestionIndex: 0,
    });
    setStarting(false);
  }, [starting, mirrorToSctState]);

  const setAnswer = useCallback((questionId, value) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: value };
      mirrorToSctState({ answers: next });
      return next;
    });
  }, [mirrorToSctState]);

  const goToIndex = useCallback((index) => {
    setCurrentIndex(index);
    mirrorToSctState({ currentQuestionIndex: index });
  }, [mirrorToSctState]);

  const prev = useCallback(() => {
    if (currentIndex > 0) goToIndex(currentIndex - 1);
  }, [currentIndex, goToIndex]);

  const next = useCallback(() => {
    const question = selectedQuestions[currentIndex];
    const answer = (answers[question?.id] || '').trim();
    if (!answer) {
      const alertFn = typeof window.showAlert === 'function' ? window.showAlert : window.alert;
      alertFn(t('sct.alerts.enterAnswer', '답을 입력해주세요.'));
      return;
    }
    if (currentIndex === selectedQuestions.length - 1) {
      setScreen('complete');
      return;
    }
    goToIndex(currentIndex + 1);
  }, [currentIndex, selectedQuestions, answers, goToIndex]);

  const backToDashboard = useCallback(() => {
    if (typeof window.handleSctDuringTest === 'function') {
      window.handleSctDuringTest();
    }
  }, []);

  const showResults = useCallback(() => {
    if (typeof window.showSctResults === 'function') {
      window.showSctResults();
    }
  }, []);

  const question = selectedQuestions[currentIndex] || null;
  const totalQuestions = selectedQuestions.length;
  const progress = totalQuestions > 0 ? Math.round(((currentIndex + 1) / totalQuestions) * 100) : 0;
  const isLastQuestion = totalQuestions > 0 && currentIndex === totalQuestions - 1;

  return {
    screen,
    question,
    questionText: translateQuestionText(question),
    currentIndex,
    totalQuestions,
    progress,
    isLastQuestion,
    answer: question ? (answers[question.id] || '') : '',
    starting,
    start,
    setAnswer,
    prev,
    next,
    backToDashboard,
    showResults,
  };
}
