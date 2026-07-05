import { useEffect, useState } from 'react';

// HTP는 캔버스 드로잉/파일업로드/AI 즉석 질문생성/3단계(집·나무·사람) 교차 뒤로가기까지
// 얽혀있어 SCT/성격돋보기/교우관계지도와 달리 "고정 상태를 React가 소유"하는 패턴이 맞지
// 않는다. 대신 이 훅은 5개 화면(intro/drawing/questions/complete/result) 중 어느 것이
// 보이는지 "화면 전환" 책임만 React로 가져온다 — 그 외 모든 동작(캔버스, 파일업로드, AI
// 질문 생성/표시, 답변 제출, 단계 간 뒤로가기, 결과 분석)은 htp-module.js(classic)가 그대로
// 소유하며, showHtpStep()이 유일한 진입점이므로 그 함수 하나만 이 훅에 연결하면 된다.
export function useHtpFlow() {
  const [screen, setScreen] = useState('intro');

  useEffect(() => {
    window.htpFlowSetScreen = setScreen;
    return () => { delete window.htpFlowSetScreen; };
  }, []);

  return { screen };
}
