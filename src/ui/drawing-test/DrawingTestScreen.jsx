import React from 'react';

function html(value) {
  return { __html: value || '' };
}

function ActionButton({ id, variant = 'primary', children }) {
  return (
    <button className={`dtest-btn dtest-btn-${variant}`} id={id} type="button">
      {children}
    </button>
  );
}

function Intro({ config }) {
  return (
    <div className="module-content dtest-content">
      <div className="dtest-intro">
        <div className="dtest-emoji">{config.emoji}</div>
        <h1 className="dtest-title">{config.title}</h1>
        <p className="dtest-lead" dangerouslySetInnerHTML={html(config.introLead)} />
        <ul className="dtest-guide">
          {(config.introGuide || []).map((guide, index) => (
            <li key={index} dangerouslySetInnerHTML={html(guide)} />
          ))}
        </ul>
        <ActionButton id="dtest-start">탐험 시작하기</ActionButton>
        <ActionButton id="dtest-back-intro" variant="ghost">대시보드로</ActionButton>
      </div>
    </div>
  );
}

function Drawing({ config, penColors = [] }) {
  return (
    <div className="module-content dtest-content">
      <h2 className="dtest-step-title">{config.stepTitle}</h2>
      <div className="dtest-toolbar">
        <div className="dtest-colors" id="dtest-colors">
          {penColors.map((color, index) => (
            <button
              key={color}
              className={`dtest-color${index === 0 ? ' active' : ''}`}
              data-color={color}
              style={{ background: color }}
              aria-label={`색 ${color}`}
              type="button"
            />
          ))}
        </div>
        <label className="dtest-width">
          굵기 <input type="range" id="dtest-width" min="1" max="14" defaultValue="3" />
        </label>
        <button className="dtest-tool" id="dtest-eraser" type="button">🩹 지우개</button>
        <button className="dtest-tool" id="dtest-undo" type="button">↶ 되돌리기</button>
        <button className="dtest-tool" id="dtest-clear" type="button">🗑 전체 지우기</button>
      </div>
      <div className="dtest-canvas-wrap">
        <canvas id="dtest-canvas" width="800" height="560" />
      </div>
      <div className="dtest-actions">
        <ActionButton id="dtest-back-draw" variant="ghost">← 처음으로</ActionButton>
        <ActionButton id="dtest-done">다 그렸어요 →</ActionButton>
      </div>
    </div>
  );
}

function Loading({ config, message }) {
  return (
    <div className="module-content dtest-content">
      <div className="dtest-ai-loading">
        <div className="dtest-emoji">{config.emoji}</div>
        <p className="dtest-lead" dangerouslySetInnerHTML={html(message)} />
        <div className="dtest-spinner" />
      </div>
    </div>
  );
}

function Questions({ config, drawingDataUrl, askedQuestions = [] }) {
  return (
    <div className="module-content dtest-content">
      <h2 className="dtest-step-title">{config.questionsTitle}</h2>
      <div className="dtest-preview">
        <img src={drawingDataUrl} alt="내가 그린 그림" />
      </div>
      <div className="dtest-questions">
        {askedQuestions.map((question, index) => (
          <div className="dtest-q" key={question.id}>
            <label htmlFor={`dtest-${question.id}`}>
              <span className="dtest-q-num">{index + 1}</span> {question.text}
            </label>
            <textarea id={`dtest-${question.id}`} rows="2" placeholder="자유롭게 적어줘" />
          </div>
        ))}
      </div>
      <div className="dtest-actions">
        <ActionButton id="dtest-back-q" variant="ghost">← 그림 다시 그리기</ActionButton>
        <ActionButton id="dtest-submit">제출하기</ActionButton>
      </div>
    </div>
  );
}

function Complete({ config }) {
  return (
    <div className="module-content dtest-content">
      <div className="dtest-complete">
        <div className="dtest-emoji">🌈</div>
        <h1 className="dtest-title">잘했어요!</h1>
        <p className="dtest-lead" dangerouslySetInnerHTML={html(config.completeLead)} />
        <ActionButton id="dtest-done-home">대시보드로 돌아가기</ActionButton>
      </div>
    </div>
  );
}

export function DrawingTestScreen({ view, config, penColors, drawingDataUrl, askedQuestions, message }) {
  if (view === 'intro') return <Intro config={config} />;
  if (view === 'drawing') return <Drawing config={config} penColors={penColors} />;
  if (view === 'loading') return <Loading config={config} message={message} />;
  if (view === 'questions') return <Questions config={config} drawingDataUrl={drawingDataUrl} askedQuestions={askedQuestions} />;
  if (view === 'complete') return <Complete config={config} />;
  return null;
}
