import React from 'react';

const counselingTopics = [
  ['감정문제', 'emotion.counseling.topics.감정문제', '감정 문제'],
  ['친구관계', 'emotion.counseling.topics.친구관계', '친구 관계'],
  ['학업어려움', 'emotion.counseling.topics.학업어려움', '학업 어려움'],
  ['가족문제', 'emotion.counseling.topics.가족문제', '가족 문제'],
  ['진로상담', 'emotion.counseling.topics.진로상담', '진로 상담'],
  ['기타', 'emotion.counseling.topics.기타', '기타'],
];

export function CounselingOptionsScreen() {
  return (
    <div id="counseling-options" className="module-content hidden">
      <h2 data-i18n="emotion.counseling.title">어떤 도움이 필요하신가요?</h2>
      <div className="counseling-buttons">
        <button id="teacher-counseling" className="btn counseling-btn" type="button">
          <i className="bx bxs-user" />
          <span data-i18n="emotion.counseling.teacher">담임선생님과 상담</span>
        </button>
        <button id="ai-counseling" className="btn counseling-btn" type="button">
          <i className="bx bx-bot" />
          <span data-i18n="emotion.counseling.aiCounselor">AI 마음동송이와 대화하기</span>
        </button>
        <button id="goto-board" className="btn counseling-btn" type="button">
          <i className="bx bxs-message-dots" />
          <span data-i18n="emotion.counseling.worryBoard">고민 망원경에 글쓰기</span>
        </button>
        <button id="check-meal" className="btn counseling-btn" type="button">
          <i className="bx bx-restaurant" />
          <span>오늘 급식 확인하기</span>
        </button>
      </div>

      <div id="counseling-topics" className="counseling-topics hidden">
        <h3 data-i18n="emotion.counseling.selectTopic">상담 주제를 선택해주세요</h3>
        <div className="topic-grid">
          {counselingTopics.map(([topic, i18nKey, label]) => (
            <button className="topic-btn" data-topic={topic} data-i18n={i18nKey} key={topic} type="button">
              {label}
            </button>
          ))}
        </div>
        <button id="submit-counseling" className="btn" data-i18n="emotion.counseling.submit" type="button">상담 요청하기</button>
      </div>
    </div>
  );
}
