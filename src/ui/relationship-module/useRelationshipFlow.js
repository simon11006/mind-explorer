import { useCallback, useEffect, useState } from 'react';
import { RELATIONSHIP_QUESTIONS } from '../../data/relationship-questions-bank.js';

// relationship-module.js 곳곳에 반복되던 getTranslation 헬퍼와 동일한 폴백 체인
// (window.t → window.I18n.translations 수동 탐색 → fallback). {param} 치환 지원.
export function t(key, fallback, params) {
  let result = fallback;
  try {
    if (typeof window !== 'undefined' && typeof window.t === 'function') {
      const translated = window.t(key);
      if (translated && translated !== key && typeof translated === 'string') result = translated;
    } else if (typeof window !== 'undefined' && window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
      const langData = window.I18n.translations[window.I18n.currentLanguage];
      if (langData) {
        let value = langData;
        for (const k of key.split('.')) {
          value = value && typeof value === 'object' && k in value ? value[k] : null;
          if (value === null) break;
        }
        if (typeof value === 'string') result = value;
      }
    }
  } catch (_) { /* keep fallback */ }
  if (params) {
    Object.entries(params).forEach(([k, v]) => { result = result.replace(`{${k}}`, v); });
  }
  return result;
}

function mirror(patch) {
  if (window.RelationshipModule) Object.assign(window.RelationshipModule, patch);
}

// relationship-module.js의 intro/question/complete 화면 상태 + 네비게이션을 소유하는 훅.
// 결과 화면/AI분석/참여현황조회/Firestore저장은 여전히 relationship-module.js(classic)가
// 소유하며, window.RelationshipModule을 그대로 미러링해서 그 아래 로직은 손대지 않고 그대로
// 재사용한다.
export function useRelationshipFlow() {
  const [screen, setScreen] = useState('intro');
  const [starting, setStarting] = useState(false);
  // 마지막 문항의 [다음]은 곧 제출이다. 제출은 AI 분석까지 기다리므로 수 초가 걸리는데,
  // 그동안 버튼이 그대로 눌리면 completeRelationshipTest()가 그 횟수만큼 실행되어
  // 같은 답이 여러 번 저장된다(2026-09-03 한 학급에서 학생당 최대 21건까지 중복 저장됨).
  // 클래식의 showNextButtonSpinner()가 #next-relationship-question(-inline)을 disabled로
  // 바꿔 이를 막고 있었으나, 문항 화면이 React로 넘어오면서 그 id가 사라져 무력해졌다.
  // 이제 버튼을 소유한 React가 직접 막는다.
  const [submitting, setSubmitting] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [avoidReasons, setAvoidReasons] = useState({});
  const [classmates, setClassmates] = useState([]);
  const [completionStatus, setCompletionStatus] = useState(null);
  const [completionLoading, setCompletionLoading] = useState(true);

  // 클래식 initRelationshipModule()이 화면 재진입 시 호출하는 브릿지.
  const resetToIntro = useCallback(() => {
    setScreen('intro');
    setStarting(false);
    setQuestionIndex(0);
    setAnswers({});
    setAvoidReasons({});
  }, []);

  useEffect(() => {
    window.resetRelationshipFlow = resetToIntro;
    // 클래식 startRelationshipTest()가 (완료 여부/성격돋보기 상태 확인까지 마친 뒤) 호출하는
    // 브릿지 — 검사 시작 준비가 끝났음을 React에 알린다.
    window.relationshipFlowStart = (fetchedClassmates) => {
      setClassmates(fetchedClassmates || []);
      setQuestionIndex(0);
      setAnswers({ avoidReasons: {} });
      setAvoidReasons({});
      setScreen('question');
      mirror({ currentStep: 'questions', questionIndex: 0, answers: { avoidReasons: {} } });
    };
    // completeRelationshipTest()의 최종 유효성 검사(미완료 필수 문항 발견 시)가 특정 문항으로
    // 되돌아가기 위해 호출하는 브릿지.
    window.relationshipFlowGoToQuestion = (index) => {
      setScreen('question');
      setQuestionIndex(index);
      mirror({ questionIndex: index });
    };
    return () => {
      delete window.resetRelationshipFlow;
      delete window.relationshipFlowStart;
      delete window.relationshipFlowGoToQuestion;
    };
  }, [resetToIntro]);

  const start = useCallback(async () => {
    if (starting) return;
    setStarting(true);
    try {
      if (typeof window.startRelationshipTest === 'function') {
        await window.startRelationshipTest();
      }
    } finally {
      setStarting(false);
    }
  }, [starting]);

  const question = RELATIONSHIP_QUESTIONS[questionIndex] || null;

  const selectFriend = useCallback((friendId) => {
    if (!question) return;
    setAnswers((prev) => {
      const selected = prev[question.id] || [];
      const isSelected = selected.includes(friendId);
      let next;

      if (friendId === 'none') {
        next = isSelected ? selected.filter((id) => id !== 'none') : ['none'];
      } else if (isSelected) {
        next = selected.filter((id) => id !== friendId);
        if (question.id === 'avoid') {
          setAvoidReasons((reasons) => {
            const { [friendId]: _removed, ...rest } = reasons;
            return rest;
          });
        }
      } else {
        const withoutNone = selected.filter((id) => id !== 'none');
        if (withoutNone.length >= question.maxSelections) {
          const alertFn = typeof window.showAlert === 'function' ? window.showAlert : window.alert;
          alertFn(`최대 ${question.maxSelections}명까지만 선택할 수 있습니다.`);
          return prev;
        }
        next = [...withoutNone, friendId];
        if (question.id === 'avoid') {
          setAvoidReasons((reasons) => ({ ...reasons, [friendId]: reasons[friendId] || '' }));
        }
      }

      const updated = { ...prev, [question.id]: next };
      mirror({ answers: updated });
      return updated;
    });
  }, [question]);

  const setAvoidReason = useCallback((friendId, text) => {
    setAvoidReasons((prev) => {
      const next = { ...prev, [friendId]: text };
      mirror({ answers: { ...answers, avoidReasons: next } });
      return next;
    });
  }, [answers]);

  const goToIndex = useCallback((index) => {
    setQuestionIndex(index);
    mirror({ questionIndex: index });
  }, []);

  const prev = useCallback(() => {
    if (questionIndex > 0) goToIndex(questionIndex - 1);
  }, [questionIndex, goToIndex]);

  const next = useCallback(() => {
    if (!question) return;
    const selectedAnswers = answers[question.id] || [];

    if (!question.optional && selectedAnswers.length === 0) {
      const alertFn = typeof window.showAlert === 'function' ? window.showAlert : window.alert;
      alertFn('선택지를 하나 이상 선택해주세요.');
      return;
    }

    if (question.id === 'avoid') {
      const hasNoneSelected = selectedAnswers.includes('none');
      const selectedFriendIds = selectedAnswers.filter((id) => id !== 'none');

      if (!hasNoneSelected && selectedFriendIds.length === 0) {
        window.alert('친구를 선택하거나 "없음"을 선택해주세요.');
        return;
      }

      if (selectedFriendIds.length > 0) {
        const missingReasonFriend = selectedFriendIds.find((id) => !avoidReasons[id] || avoidReasons[id].trim().length === 0);
        if (missingReasonFriend) {
          const classmate = classmates.find((c) => c.id === missingReasonFriend);
          window.alert(`${classmate ? classmate.name : '선택한'} 친구에 대한 이유를 입력해주세요.`);
          return;
        }
      }
    }

    if (questionIndex < RELATIONSHIP_QUESTIONS.length - 1) {
      goToIndex(questionIndex + 1);
      return;
    }
    if (typeof window.completeRelationshipTest !== 'function') return;
    if (submitting) return; // 이미 제출 중 — 두 번째 클릭부터는 무시한다.
    setSubmitting(true);
    Promise.resolve(window.completeRelationshipTest())
      .catch((error) => console.error('교우관계 검사 제출 실패:', error))
      // 성공하면 완료 화면으로 넘어가 버튼 자체가 사라지고, 유효성 실패/오류면 다시 누를 수 있어야 한다.
      .finally(() => setSubmitting(false));
  }, [question, questionIndex, answers, avoidReasons, classmates, goToIndex, submitting]);

  const backToDashboard = useCallback(() => {
    if (typeof window.goBackToDashboard === 'function') {
      window.goBackToDashboard();
    }
  }, []);

  // 완료 화면 진입 시 학급 참여 현황 조회(클래식, 무변경) — showRelationshipComplete()와 동일.
  useEffect(() => {
    if (screen !== 'complete') return;
    let cancelled = false;
    setCompletionLoading(true);
    (async () => {
      try {
        const status = typeof window.checkClassParticipationStatus === 'function'
          ? await window.checkClassParticipationStatus()
          : { totalStudents: 1, completedCount: 1, percentage: 100, allCompleted: true };
        if (!cancelled) setCompletionStatus(status);
      } catch (_) {
        if (!cancelled) setCompletionStatus({ totalStudents: 1, completedCount: 1, percentage: 100, allCompleted: true });
      } finally {
        if (!cancelled) setCompletionLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [screen]);

  // 클래식 completeRelationshipTest()가 Firestore 저장까지 마친 뒤 호출하는 브릿지.
  useEffect(() => {
    window.relationshipFlowShowComplete = () => setScreen('complete');
    return () => { delete window.relationshipFlowShowComplete; };
  }, []);

  const showResults = useCallback(() => {
    if (typeof window.showRelationshipResult === 'function') {
      window.showRelationshipResult();
    }
  }, []);

  return {
    screen,
    starting,
    submitting,
    question,
    questionIndex,
    totalQuestions: RELATIONSHIP_QUESTIONS.length,
    progress: Math.round(((questionIndex + 1) / RELATIONSHIP_QUESTIONS.length) * 100),
    classmates,
    selectedFriends: question ? (answers[question.id] || []) : [],
    avoidReasons,
    completionStatus,
    completionLoading,
    start,
    selectFriend,
    setAvoidReason,
    prev,
    next,
    backToDashboard,
    showResults,
  };
}
