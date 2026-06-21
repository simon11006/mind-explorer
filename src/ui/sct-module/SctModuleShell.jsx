import React from 'react';

/*
 * index.html의 정적 #sct-module 마크업을 그대로 옮긴 셸 (PersonalityModuleShell과 동일 패턴).
 * sct-module.js는 이 안의 id/class를 getElementById/querySelectorAll로 그대로 찾아 쓰므로
 * (showSctScreen 등), 동작은 바꾸지 않고 구조만 React가 그린다. #sct-result는 기존처럼
 * 비워두고 동적 렌더(prepareStudentResults/displaySctResults)가 채운다.
 */
export function SctModuleShell() {
  return (
    <>
      {/* SCT 안내 화면 */}
      <div id="sct-intro" className="module-content">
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

        <button id="start-sct" className="btn" type="button" data-i18n="sct.intro.startButton">시작하기</button>
      </div>

      {/* SCT 문항 화면 (🔧 진행바 수정됨) */}
      <div id="sct-question" className="module-content hidden">
        <div className="sct-progress-container">
          <div className="sct-progress-track">
            <div id="sct-progress-bar" className="sct-progress-fill" />
          </div>
          <div className="sct-progress-text">
            <span className="sct-progress-label" data-i18n="sct.question.progressLabel">진행률: </span>
            <span id="sct-progress-percent">0%</span>
          </div>
        </div>
        <div className="question-count">
          <span id="current-question">1</span>/<span id="total-questions">16</span>
        </div>
        <h2 id="sct-question-text">나는 학교에서...</h2>
        <div className="form-group">
          <textarea
            id="sct-answer"
            data-i18n-placeholder="sct.question.placeholder"
            placeholder="생각과 느낌, 이유 등을 구체적으로 설명하며 문장을 완성해 보세요. 한 문장이 아니어도 괜찮아요."
          />
        </div>
        <div className="question-nav" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button id="prev-question" className="btn btn-secondary" type="button" disabled data-i18n="sct.question.previous">이전</button>
          <button id="next-question" className="btn" type="button" data-i18n="sct.question.next">다음</button>
          <button
            id="sct-question-back-btn"
            className="btn btn-secondary"
            type="button"
            style={{ marginLeft: 'auto', backgroundColor: '#6c757d', color: 'white', fontSize: '0.9rem' }}
            data-i18n="sct.question.backToDashboard"
          >
            대시보드로 돌아가기
          </button>
        </div>
      </div>

      {/* SCT 완료 화면 */}
      <div id="sct-complete" className="module-content hidden">
        <div className="character-circle">
          <span>✅</span>
        </div>
        <h2 data-i18n="sct.complete.title">모든 문항을 완료했어요!</h2>
        <p data-i18n="sct.complete.description1">정말 잘했어요! 솔직하게 답해줘서 고마워요.</p>
        <p data-i18n="sct.complete.description2">결과를 확인하려면 결과 분석 버튼을 눌러주세요!</p>

        <button id="show-sct-result" className="btn" type="button" data-i18n="sct.complete.analyzeButton">결과 분석</button>
      </div>

      {/* SCT 결과 화면 — 내용은 동적으로 로드됨(기존과 동일하게 빈 채로 둠) */}
      <div id="sct-result" className="module-content hidden" />
    </>
  );
}
