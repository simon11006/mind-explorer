import React from 'react';
import { useHtpFlow } from './useHtpFlow.js';

/*
 * Phase P: 5개 화면(intro/drawing/questions/complete/result) 중 어느 것이 보이는지는
 * React(useHtpFlow)가 소유한다 — showHtpStep()이 유일한 진입점이라 그 함수 하나만 브릿지로
 * 연결하면 된다. 그 외 모든 동작(캔버스 드로잉, 파일업로드, AI 질문생성/표시, 답변 제출,
 * 3단계 교차 뒤로가기, 결과 분석)은 htp-module.js(classic)가 그대로 소유 — 이 컴포넌트의
 * #htp-drawing/#htp-questions 자식들은 기존 정적 마크업과 동일하게 유지해서
 * setupHtpEvents()/setupFileUploadForDrawing()가 그 위에 addEventListener로 그대로 붙는다
 * (컨테이너의 className만 바뀌고 이 자식 노드들은 한 번 마운트된 뒤 다시 생성되지 않는다).
 *
 * #htp-complete/#htp-result는 빈 채로 둔다 — customizeHtpCompleteScreen()/
 * displayHtpResults()가 매번 innerHTML을 완전히 새로 채우므로(#htp-result는 별도 React
 * 루트로 마운트) React가 그 자식을 선언하면 안 된다(외부 변경과 충돌).
 *
 * 주의(동작 보존): 원본 마크업의 <input id="file-upload" multiple="false">는 HTML 불리언
 * 속성 특성상 "false" 문자열도 존재만으로 true로 동작했다(원래도 다중 선택이 허용되던
 * 상태). React에 문자열 "false"를 그대로 넘기면 결과는 동일(true)하지만 콘솔 경고가 나서,
 * 실제 동작과 일치하는 진짜 불리언 multiple(=true)로 명시함(multiple={false}는 동작이
 * 바뀌므로 절대 쓰지 않음 — 반드시 true/생략 없는 multiple로 유지).
 */
export function HtpModuleShell() {
  const { screen } = useHtpFlow();
  const cls = (name) => `module-content${screen === name ? '' : ' hidden'}`;

  return (
    <>
      {/* HTP 안내 화면 */}
      <div id="htp-intro" className={cls('intro')}>
        <div className="character-circle bounce">
          <span>🎨</span>
        </div>
        <h2 data-i18n="htp.intro.title">🎨 마음 그림여행 탐험에 오신 것을 환영합니다!</h2>
        <p data-i18n="htp.intro.description1">이 탐험은 집, 나무, 사람 그림을 그리면서 너의 마음을 발견하는 특별한 여행이에요!</p>
        <p data-i18n="htp.intro.description2">그림 실력은 전혀 중요하지 않아! 마음으로 그리면 돼!</p>

        <div className="htp-steps">
          <div className="htp-step">
            <div className="step-icon">🏠</div>
            <div className="step-text" data-i18n="htp.intro.stepHouse">집 탐험</div>
          </div>
          <div className="step-arrow">→</div>
          <div className="htp-step">
            <div className="step-icon">🌳</div>
            <div className="step-text" data-i18n="htp.intro.stepTree">나무 탐험</div>
          </div>
          <div className="step-arrow">→</div>
          <div className="htp-step">
            <div className="step-icon">👤</div>
            <div className="step-text" data-i18n="htp.intro.stepPerson">사람 탐험</div>
          </div>
        </div>

        <div className="explorer-intro-message">
          <p data-i18n="htp.intro.explorerMessage">탐험가가 되어 세 가지 특별한 그림을 완성하고, 각각에 대한 질문에 답해보자!</p>
        </div>

        <button
          id="start-htp"
          className="btn"
          type="button"
          data-i18n="htp.intro.startButton"
          onClick={() => window.startHtpAdventure?.()}
        >
          🚀 탐험 시작하기!
        </button>
      </div>

      {/* HTP 그림 그리기 화면 (공통) */}
      <div id="htp-drawing" className={cls('drawing')}>
        <div className="htp-progress-container">
          <div className="htp-progress-track">
            <div id="htp-progress-bar" className="htp-progress-fill" />
          </div>
          <div className="htp-progress-text">
            <span className="htp-progress-label" data-i18n="htp.drawing.progress.label">탐험 진행률: </span>
            <span id="htp-progress-percent">0% (<span data-i18n="htp.drawing.ready">준비중</span>)</span>
          </div>
        </div>

        <div className="drawing-instruction-container">
          <h2 id="htp-drawing-title" data-i18n="htp.drawing.titles.house">🏠 첫 번째 탐험: 집 그리기</h2>
          <div id="htp-drawing-instruction" />
        </div>

        <div className="drawing-options">
          <button id="draw-option" className="option-btn active" type="button" data-i18n="htp.drawing.drawOption">🎨 직접
            그리기</button>
          <button id="upload-option" className="option-btn" type="button" data-i18n="htp.drawing.uploadOption">📤 그림
            업로드</button>
        </div>

        <div id="drawing-area" className="drawing-container">
          <div className="drawing-tools">
            <button id="pen-tool" className="tool-btn active" type="button" data-i18n-title="htp.drawing.penTool" title="펜">
              <i className="bx bxs-pencil" />
            </button>
            <button id="eraser-tool" className="tool-btn" type="button" data-i18n-title="htp.drawing.eraserTool" title="지우개">
              <i className="bx bxs-eraser" />
            </button>
            <button id="clear-canvas" className="tool-btn" type="button" data-i18n-title="htp.drawing.clearCanvas" title="전체 지우기">
              <i className="bx bxs-trash" />
            </button>
            <div className="size-control">
              <label data-i18n="htp.drawing.tools.thickness">굵기:</label>
              <input type="range" id="brush-size" min="1" max="10" defaultValue="2" />
              <span id="size-display">2</span>
            </div>
          </div>
          <canvas id="htp-canvas" className="drawing-canvas" />
        </div>

        <div id="upload-area" className="upload-container hidden">
          <div className="drop-zone">
            <p data-i18n="htp.drawing.upload.dragText">🖼️ 그림 파일을 여기에 드래그하거나</p>
            <input
              type="file"
              id="file-upload"
              className="hidden"
              accept="image/*,image/jpeg,image/jpg,image/png,image/gif,image/webp"
              multiple
            />
            <button id="file-select-btn" className="btn" type="button" data-i18n="htp.drawing.upload.selectFile">📁 파일
              선택</button>
          </div>
        </div>

        <div className="drawing-submit-area">
          <div className="step-navigation-buttons" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button id="htp-prev-step-drawing-btn" className="btn btn-secondary" type="button" style={{ display: 'none' }} data-i18n="htp.drawing.navigation.previous">⬅️ 이전으로</button>
            <button id="submit-drawing" className="btn" type="button" data-i18n="htp.drawing.navigation.complete">✅ 탐험 완료! 다음
              단계로</button>
            <button
              id="htp-drawing-back-btn"
              className="btn btn-secondary"
              type="button"
              style={{ marginLeft: 'auto', backgroundColor: '#6c757d', color: 'white', fontSize: '0.9rem' }}
              data-i18n="htp.drawing.navigation.backToDashboard"
            >
              대시보드로 돌아가기
            </button>
          </div>
        </div>
      </div>

      {/* HTP 질문 화면 */}
      <div id="htp-questions" className={cls('questions')}>
        <div className="htp-progress-container">
          <div className="htp-progress-track">
            <div id="htp-progress-bar" className="htp-progress-fill" />
          </div>
          <div className="htp-progress-text">
            <span className="htp-progress-label" data-i18n="htp.drawing.progress.label">탐험 진행률: </span>
            <span id="htp-progress-percent">0% (<span data-i18n="htp.drawing.progress.preparing">준비중</span>)</span>
          </div>
        </div>

        <h2 id="htp-question-title" data-i18n="htp.questions.titles.house">🏠 집 탐험 질문지</h2>
        <div id="htp-questions-container" />
        <div className="question-submit-area">
          <div className="step-navigation-buttons" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button id="htp-prev-step-questions-btn" className="btn btn-secondary" type="button" style={{ display: 'none' }} data-i18n="htp.drawing.navigation.previous">⬅️ 이전으로</button>
            <button id="submit-htp-answers" className="btn" type="button" data-i18n="htp.questions.submit">🚀 답변 완료! 다음
              탐험으로</button>
            <button
              id="htp-questions-back-btn"
              className="btn btn-secondary"
              type="button"
              style={{ marginLeft: 'auto', backgroundColor: '#6c757d', color: 'white', fontSize: '0.9rem' }}
              data-i18n="htp.drawing.navigation.backToDashboard"
            >
              대시보드로 돌아가기
            </button>
          </div>
        </div>
      </div>

      {/* HTP 완료 화면 — 내용은 customizeHtpCompleteScreen()이 매번 완전히 새로 채운다 */}
      <div id="htp-complete" className={cls('complete')} />

      {/* HTP 결과 화면 — 내용은 별도 React 루트(mountHtpResultView)로 동적으로 로드됩니다 */}
      <div id="htp-result" className={cls('result')} />
    </>
  );
}
