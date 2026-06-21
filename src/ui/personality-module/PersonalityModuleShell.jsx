import React from 'react';

/*
 * index.html의 정적 #personality-module 마크업을 그대로 옮긴 셸.
 * personality-module.js는 이 안의 id/class를 getElementById/querySelector로 그대로 찾아
 * 쓰므로(setupPersonalityEventListeners 등), 동작은 전혀 바꾸지 않고 구조만 React가 그린다.
 * #personality-result는 기존처럼 비워두고 동적 렌더(displayPersonalityResult 등)가 채운다.
 */

const RESPONSE_OPTIONS = [
  { value: 1, key: 'personality.responseOptions.1', text: '전혀 그렇지 않다', introEmoji: '😞', questionEmoji: '😟' },
  { value: 2, key: 'personality.responseOptions.2', text: '그렇지 않다', introEmoji: '🙁', questionEmoji: '🙁' },
  { value: 3, key: 'personality.responseOptions.3', text: '보통이다', introEmoji: '😐', questionEmoji: '😐' },
  { value: 4, key: 'personality.responseOptions.4', text: '그렇다', introEmoji: '🙂', questionEmoji: '🙂' },
  { value: 5, key: 'personality.responseOptions.5', text: '매우 그렇다', introEmoji: '😄', questionEmoji: '😊' },
];

export function PersonalityModuleShell() {
  return (
    <>
      {/* 성격돋보기 안내 화면 */}
      <div id="personality-intro" className="module-content">
        <div className="character-circle bounce">
          <span>🔍</span>
        </div>
        <h2 data-i18n="personality.intro.title">성격돋보기에 오신 것을 환영합니다!</h2>
        <p data-i18n="personality.intro.description1">이 검사는 당신의 성격 특성을 알아보는 특별한 시간이에요.</p>
        <p data-i18n="personality.intro.description2">44개의 문항에 솔직하게 답해주세요. 정답은 없어요!</p>

        <div className="example-box">
          <h3 data-i18n="personality.intro.exampleTitle">검사 방법</h3>
          <p data-i18n="personality.intro.example1">각 문항을 읽고 자신과 얼마나 비슷한지 선택해주세요.</p>
          <p data-i18n="personality.intro.example2">아래 5가지 중에서 골라요.</p>
          <div
            className="likert-guide"
            style={{ display: 'flex', gap: 12, flexWrap: 'nowrap', justifyContent: 'space-between', alignItems: 'stretch' }}
          >
            {RESPONSE_OPTIONS.map((option) => (
              <div key={option.value} className="personality-option-btn" style={{ pointerEvents: 'none', flex: 1, minWidth: 0 }}>
                <span className="option-text" data-i18n={option.key}>{option.text}</span>
                <span className="option-emoji">{option.introEmoji}</span>
              </div>
            ))}
          </div>
        </div>

        <button id="start-personality-test" className="btn" data-i18n="personality.intro.startButton">검사
          시작하기</button>
      </div>

      {/* 성격돋보기 문항 화면 */}
      <div id="personality-question" className="module-content hidden">
        <div className="sct-progress-container">
          <div className="sct-progress-track">
            <div id="personality-progress-bar" className="sct-progress-fill" data-progress="low" />
          </div>
          <div className="sct-progress-text">
            <span className="sct-progress-label" data-i18n="personality.question.progressLabel">진행률: </span>
            <span id="personality-progress-percent">0%</span>
          </div>
        </div>
        <div className="question-count">
          <span id="current-personality-question">1</span>/<span id="total-personality-questions">44</span>
        </div>
        <h2 id="personality-question-text">나는 새로운 사람들과 쉽게 친해진다.</h2>

        <div className="personality-options">
          {RESPONSE_OPTIONS.map((option) => (
            <button key={option.value} className="personality-option-btn" data-value={option.value} type="button">
              <span className="option-text" data-i18n={option.key}>{option.text}</span>
              <span className="option-emoji">{option.questionEmoji}</span>
            </button>
          ))}
        </div>

        <div className="question-nav" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button id="prev-personality-question" className="btn btn-secondary" disabled type="button" data-i18n="personality.question.previous">이전</button>
          <button id="next-personality-question" className="btn" type="button" data-i18n="personality.question.next">다음</button>
          <button
            id="personality-question-back-btn"
            className="btn btn-secondary"
            type="button"
            style={{ marginLeft: 'auto', backgroundColor: '#6c757d', color: 'white', fontSize: '0.9rem' }}
            data-i18n="personality.question.backToDashboard"
          >
            대시보드로 돌아가기
          </button>
        </div>
      </div>

      {/* 성격돋보기 완료 화면 */}
      <div id="personality-complete" className="module-content hidden">
        <div className="character-circle">
          <span>✅</span>
        </div>
        <h2 data-i18n="personality.complete.title">성격돋보기 검사를 완료했어요!</h2>
        <p data-i18n="personality.complete.description1">정말 잘했어요! 솔직하게 답해줘서 고마워요.</p>
        <p data-i18n="personality.complete.description2">결과를 확인하려면 결과 분석 버튼을 눌러주세요!</p>

        <button id="show-personality-result" className="btn" type="button" data-i18n="personality.complete.analyzeButton">결과
          분석</button>
      </div>

      {/* 성격돋보기 결과 화면 — 내용은 동적으로 로드됨(기존과 동일하게 빈 채로 둠) */}
      <div id="personality-result" className="module-content hidden" />

      {/* 성격돋보기 모듈 공통 하단 - 버튼 제거됨 */}
      <div className="module-footer" style={{ display: 'none' }} />
    </>
  );
}
