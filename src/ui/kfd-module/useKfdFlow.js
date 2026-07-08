import { useState } from 'react';

// KFD는 HTP와 달리 클래식 브릿지가 필요 없는 완전 신규 코드라, 화면 전환뿐 아니라
// 그림/질문/답변/분석 결과까지 전부 React 자체 상태로 소유한다(HTP는 htp-module-classic.js가
// 소유하던 상태를 브릿지했지만, KFD는 처음부터 React가 유일한 소유자).
export function useKfdFlow() {
  const [screen, setScreen] = useState('intro'); // 'intro' | 'drawing' | 'questions' | 'complete' | 'result'
  const [drawing, setDrawing] = useState(null); // KfdCanvas가 전달하는 그레이스케일 dataURL
  const [questions, setQuestions] = useState([]); // [{id, text}] — 고정 4 + AI 2
  const [answers, setAnswers] = useState({}); // {questionId: string}
  const [analysis, setAnalysis] = useState(null); // 정규화된 학생용 분석 결과 또는 DEFAULT_STUDENT_ANALYSIS

  return {
    screen, setScreen,
    drawing, setDrawing,
    questions, setQuestions,
    answers, setAnswers,
    analysis, setAnalysis,
  };
}
