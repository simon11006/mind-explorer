import { useEffect, useRef } from 'react';
import { renderSemesterCompare } from '../semester-compare.js';

// src/ui/semester-compare.js는 자체 innerHTML 렌더러(월 선택 UI를 스스로 다시 그림)라
// 그대로 컨테이너에 위임한다 — 이 화면의 이전 범위 밖(별도 기존 모듈).
export function SemesterCompareTab({ startMonth, endMonth, emotionData, sctTests, htpTests, personalityTests }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    renderSemesterCompare(ref.current, {
      startMonth,
      endMonth,
      emotions: emotionData || [],
      tests: { sct: sctTests || [], htp: htpTests || [], personality: personalityTests || [] },
    });
  }, [startMonth, endMonth, emotionData, sctTests, htpTests, personalityTests]);

  return <div ref={ref} />;
}
