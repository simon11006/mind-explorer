import React from 'react';
import { useSctFlow } from './useSctFlow.js';

const t = (key, fallback) => (typeof window !== 'undefined' && typeof window.t === 'function' ? window.t(key) : fallback);

/*
 * Phase P: sct-intro/sct-question/sct-complete 세 화면의 상태와 이벤트를 이 컴포넌트가
 * 직접 소유한다(useSctFlow 훅). id/class는 css/11-sct-module.css가 그대로 적용되도록
 * 기존 정적 마크업과 동일하게 유지한다.
 *
 * #sct-result는 여전히 비운 채로 둔다 — 결과 표시/AI분석/성찰일기/교사뷰는 지금도
 * sct-module.js(classic)+SctResultView.jsx가 담당하며, 이 화면 전환은 showSctScreen()이
 * DOM class를 직접 토글해서 처리한다(수정하지 않음). 이 컴포넌트는 그 전환 이후 별도
 * state 변경을 하지 않으므로 리렌더로 그 상태를 덮어쓰지 않는다.
 */
export function SctModuleShell() {
  const flow = useSctFlow();

  return (
    <>
      <div id="sct-intro" className={`module-content${flow.screen === 'intro' ? '' : ' hidden'}`}>
        <div className="character-circle bounce">
          <span>📝</span>
        </div>
        <h2 data-i18n="sct.intro.title">생각 탐험수첩에 오신 것을 환영합니다!</h2>
        <p data-i18n="sct.intro.description1">이 활동은 문장을 완성하면서 나의 생각을 자유롭게 표현하는 것이에요.</p>
        <p data-i18n="sct.intro.description2">정답은 없어요. 그냥 떠오르는 대로 솔직하게 적어주세요!</p>

        <div className="example-box">
          <h3 data-i18n="sct.intro.exampleTitle">예시</h3>
          <p data-i18n="sct.intro.example1">"우리 엄마는..." → "우리 엄마는 <strong>요리를 정말 잘하세요.</strong>"</p>
          <p data-i18n="sct.intro.example2">"학교에서 가장 좋은 시간은..." → "학교에서 가장 좋은 시간은 <strong>친구들과 노는 쉬는
            시간이에요.</strong>"</p>
        </div>

        <button
          id="start-sct"
          className="btn"
          type="button"
          data-i18n="sct.intro.startButton"
          disabled={flow.starting}
          onClick={flow.start}
        >
          {flow.starting ? t('sct.question.starting', '시작하는 중...') : t('sct.intro.startButton', '시작하기')}
        </button>
      </div>

      <div id="sct-question" className={`module-content${flow.screen === 'question' ? '' : ' hidden'}`}>
        <div className="sct-progress-container">
          <div className="sct-progress-track">
            <div
              id="sct-progress-bar"
              className="sct-progress-fill"
              style={{ width: `${flow.progress}%` }}
              data-progress={flow.progress >= 100 ? 'complete' : flow.progress >= 70 ? 'high' : flow.progress >= 30 ? 'medium' : 'low'}
            />
          </div>
          <div className="sct-progress-text">
            <span className="sct-progress-label" data-i18n="sct.question.progressLabel">진행률: </span>
            <span id="sct-progress-percent">
              {flow.progress}% ({flow.currentIndex + 1}{t('sct.question.questionsOf', '문항/총')} {flow.totalQuestions}{t('sct.question.questionsTotal', '문항)')}
            </span>
          </div>
        </div>
        <div className="question-count">
          <span id="current-question">{flow.currentIndex + 1}</span>/<span id="total-questions">{flow.totalQuestions}</span>
        </div>
        <h2 id="sct-question-text">{flow.questionText}</h2>
        <div className="form-group">
          <textarea
            id="sct-answer"
            data-i18n-placeholder="sct.question.placeholder"
            placeholder="생각과 느낌, 이유 등을 구체적으로 설명하며 문장을 완성해 보세요. 한 문장이 아니어도 괜찮아요."
            value={flow.answer}
            onChange={(e) => flow.question && flow.setAnswer(flow.question.id, e.target.value)}
          />
        </div>
        <div className="question-nav" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            id="prev-question"
            className="btn btn-secondary"
            type="button"
            disabled={flow.currentIndex === 0}
            data-i18n="sct.question.previous"
            onClick={flow.prev}
          >
            {t('sct.question.previous', '이전')}
          </button>
          <button id="next-question" className="btn" type="button" onClick={flow.next}>
            {flow.isLastQuestion ? t('sct.question.complete', '완료') : t('sct.question.next', '다음')}
          </button>
          <button
            id="sct-question-back-btn"
            className="btn btn-secondary"
            type="button"
            style={{ marginLeft: 'auto', backgroundColor: '#6c757d', color: 'white', fontSize: '0.9rem' }}
            data-i18n="sct.question.backToDashboard"
            onClick={flow.backToDashboard}
          >
            대시보드로 돌아가기
          </button>
        </div>
      </div>

      <div id="sct-complete" className={`module-content${flow.screen === 'complete' ? '' : ' hidden'}`}>
        <div className="character-circle">
          <span>✅</span>
        </div>
        <h2 data-i18n="sct.complete.title">모든 문항을 완료했어요!</h2>
        <p data-i18n="sct.complete.description1">정말 잘했어요! 솔직하게 답해줘서 고마워요.</p>
        <p data-i18n="sct.complete.description2">결과를 확인하려면 결과 분석 버튼을 눌러주세요!</p>

        <button id="show-sct-result" className="btn" type="button" data-i18n="sct.complete.analyzeButton" onClick={flow.showResults}>
          결과 분석
        </button>
      </div>

      {/* SCT 결과 화면 — 내용은 여전히 classic showSctResults()/SctResultView가 동적으로 채움 */}
      <div id="sct-result" className="module-content hidden" />
    </>
  );
}
