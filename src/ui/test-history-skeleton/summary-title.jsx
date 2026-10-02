import React from 'react';

/*
 * 검사 기록 맨 위 '통계 칸'의 제목. 칸이 좁아 긴 이름이 아무 데서나 줄바꿈되어
 * ("생각 탐험수 / 첩", "우리 가족 그 / 림탐험") 칸마다 모양이 달랐다. 뜻이 끊기지 않는
 * 자리에서 두 줄로 나눠 여섯 칸의 높이와 정렬을 맞춘다.
 * '성격돋보기'처럼 짧은 이름과 번역된 제목(영어·태국어 등)은 받은 그대로 한 줄로 둔다.
 */
const TWO_LINE_TITLES = {
  '생각 탐험수첩': ['생각 탐험', '수첩'],
  '마음 그림여행': ['마음 그림', '여행'],
  '비 내리는 날 내 마음 탐험': ['비 내리는 날', '내 마음 탐험'],
  '우리 가족 그림탐험': ['우리 가족', '그림 탐험'],
  교우관계지도: ['교우관계', '지도'],
};

export function splitSummaryTitle(title) {
  const key = String(title || '').trim();
  return TWO_LINE_TITLES[key] || [key];
}

export function SummaryTitle({ icon, title }) {
  const [first, second] = splitSummaryTitle(title);
  return (
    <div className="test-type-summary-title">
      <span className="test-type-summary-line">{icon} {first}</span>
      {second ? <span className="test-type-summary-line">{second}</span> : null}
    </div>
  );
}
