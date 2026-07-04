import React from 'react';
import { usePersonalityFlow } from './usePersonalityFlow.js';

/*
 * Phase P: personality-intro/personality-question/personality-complete 세 화면의 상태와
 * 이벤트를 이 컴포넌트가 직접 소유한다(usePersonalityFlow 훅). id/class는 css가 그대로
 * 적용되도록 기존 정적 마크업과 동일하게 유지한다.
 *
 * #personality-result는 여전히 비운 채로 둔다 — 결과 표시/AI분석/성찰일지/교사뷰는 지금도
 * personality-module.js(classic)+PersonalityResultView.jsx(dangerouslySetInnerHTML)가
 * 담당하며, 그 화면 전환은 hideAllPersonalityScreens()가 DOM class를 직접 토글해서
 * 처리한다(수정하지 않음). 이 컴포넌트는 그 전환 이후 별도 state 변경을 하지 않으므로
 * 리렌더로 그 상태를 덮어쓰지 않는다.
 */

const RESPONSE_OPTIONS = [
  { value: 1, key: 'personality.responseOptions.1', text: '전혀 그렇지 않다', introEmoji: '😞', questionEmoji: '😟' },
  { value: 2, key: 'personality.responseOptions.2', text: '그렇지 않다', introEmoji: '🙁', questionEmoji: '🙁' },
  { value: 3, key: 'personality.responseOptions.3', text: '보통이다', introEmoji: '😐', questionEmoji: '😐' },
  { value: 4, key: 'personality.responseOptions.4', text: '그렇다', introEmoji: '🙂', questionEmoji: '🙂' },
  { value: 5, key: 'personality.responseOptions.5', text: '매우 그렇다', introEmoji: '😄', questionEmoji: '😊' },
];

const t = (key, fallback) => (typeof window !== 'undefined' && typeof window.t === 'function' ? window.t(key) : fallback);

export function PersonalityModuleShell() {
  const flow = usePersonalityFlow();

  return (
    <>
      <div id="personality-intro" className={`module-content${flow.screen === 'intro' ? '' : ' hidden'}`}>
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

        <button id="start-personality-test" className="btn" data-i18n="personality.intro.startButton" onClick={flow.start}>검사
          시작하기</button>
      </div>

      <div id="personality-question" className={`module-content${flow.screen === 'question' ? '' : ' hidden'}`}>
        <div className="sct-progress-container">
          <div className="sct-progress-track">
            <div
              id="personality-progress-bar"
              className="sct-progress-fill"
              style={{ width: `${flow.progress}%` }}
              data-progress={flow.progress >= 100 ? 'complete' : flow.progress >= 70 ? 'high' : flow.progress >= 30 ? 'medium' : 'low'}
            />
          </div>
          <div className="sct-progress-text">
            <span className="sct-progress-label" data-i18n="personality.question.progressLabel">진행률: </span>
            <span id="personality-progress-percent">
              {t('personality.progress.label', 'Progress: ')}{flow.progress}% ({flow.currentIndex + 1}{t('personality.progress.questionUnit', '문항')}{t('personality.progress.of', '/')}{flow.totalQuestions}{t('personality.progress.questionUnit', '문항')})
            </span>
          </div>
        </div>
        <div className="question-count">
          <span id="current-personality-question">{flow.currentIndex + 1}</span>/<span id="total-personality-questions">{flow.totalQuestions}</span>
        </div>
        <h2 id="personality-question-text">{flow.question ? flow.question.text : ''}</h2>

        <div className="personality-options">
          {RESPONSE_OPTIONS.map((option) => (
            <button
              key={option.value}
              className={`personality-option-btn${flow.selectedValue === option.value ? ' selected' : ''}`}
              data-value={option.value}
              type="button"
              onClick={() => flow.selectOption(option.value)}
            >
              <span className="option-text" data-i18n={option.key}>{option.text}</span>
              <span className="option-emoji">{option.questionEmoji}</span>
            </button>
          ))}
        </div>

        <div className="question-nav" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            id="prev-personality-question"
            className="btn btn-secondary"
            disabled={flow.currentIndex === 0}
            type="button"
            data-i18n="personality.question.previous"
            onClick={flow.prev}
          >
            {t('personality.question.previous', '이전')}
          </button>
          <button
            id="next-personality-question"
            className="btn"
            type="button"
            disabled={!flow.hasAnswer}
            onClick={flow.next}
          >
            {flow.isLastQuestion ? t('personality.question.complete', '완료') : t('personality.question.next', '다음')}
          </button>
          <button
            id="personality-question-back-btn"
            className="btn btn-secondary"
            type="button"
            style={{ marginLeft: 'auto', backgroundColor: '#6c757d', color: 'white', fontSize: '0.9rem' }}
            data-i18n="personality.question.backToDashboard"
            onClick={flow.backToDashboard}
          >
            대시보드로 돌아가기
          </button>
        </div>
      </div>

      <div id="personality-complete" className={`module-content${flow.screen === 'complete' ? '' : ' hidden'}`}>
        <div className="character-circle">
          <span>✅</span>
        </div>
        <h2 data-i18n="personality.complete.title">성격돋보기 검사를 완료했어요!</h2>
        <p data-i18n="personality.complete.description1">정말 잘했어요! 솔직하게 답해줘서 고마워요.</p>
        <p data-i18n="personality.complete.description2">결과를 확인하려면 결과 분석 버튼을 눌러주세요!</p>

        <button id="show-personality-result" className="btn" type="button" data-i18n="personality.complete.analyzeButton" onClick={flow.showResults}>결과
          분석</button>
      </div>

      {/* 성격돋보기 결과 화면 — 내용은 여전히 classic showPersonalityResult()/PersonalityResultView가 채움 */}
      <div id="personality-result" className="module-content hidden" />

      {/* 성격돋보기 모듈 공통 하단 - 버튼 제거됨 */}
      <div className="module-footer" style={{ display: 'none' }} />
    </>
  );
}
