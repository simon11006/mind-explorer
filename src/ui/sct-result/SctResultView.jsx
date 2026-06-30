import React from 'react';

/*
 * sct-module.js의 prepareStudentResults()가 #sct-result에 매번 새로 만들던
 * 결과 화면 마크업을 React로 옮긴 컴포넌트. 모든 텍스트(i18n 포함)·점수 계산·
 * AI 분석 결과 매핑은 classic JS(prepareStudentResults)가 그대로 계산해서
 * 이미 완성된 문자열/배열을 props로 넘긴다 — 이 컴포넌트는 순수 렌더만 한다.
 *
 * 렌더 후 classic JS가 그대로 이어서 하는 일(변경 없음, 전부 id/class 기준 조회):
 * - .map-region 클릭 시 해당 .journal-entry 강조 + 스크롤
 * - #sct-reanalyze-btn 클릭 시 재분석
 * - #sct-reflection-*, #save-sct-reflection 성찰일기 작성/저장
 * 그래서 모든 id/class를 기존과 동일하게 유지한다.
 */
export function SctResultView({
  testId = '',
  studentName = '',
  dateString = '',
  titleText,
  dateLabelText,
  reanalyzeLabel = '재분석',
  mapGuideLabel = '생각 지도 사용 방법',
  mapGuideText = '이 지도는 여러분의 마음과 생활을 4개 영역으로 나누어 보여줍니다. 중앙의 나침반 주위에 있는 각 영역을 클릭해보세요!',
  legend = {
    treasure: '잘하고 있어요!',
    explore: '괜찮아요',
    adventure: '조금 더 노력해요',
    unknown: '도움이 필요해요',
  },
  summaryText = '',
  compassLine1 = '',
  compassLine2 = '생각 지도',
  regions = [],
  journalTitle = '탐험 일지',
  journalEntries = [],
  strengthsTitle = '탐험가의 능력',
  strengths = [],
  questsTitle = '다음 탐험 미션',
  suggestions = [],
  reflectionTitle = '생각 탐험 소감 일기',
  reflectionSubtitle = '탐험을 마치고 느낀 점이나 새롭게 알게 된 점을 자유롭게 적어주세요',
  reflectionQuestions = {
    surprised: { label: '💭 탐험 결과 중 가장 놀라웠던 부분은?', placeholder: '예: 내가 친구들과 놀 때 리더 역할을 한다는 게 신기했어요' },
    discovery: { label: '🎯 새롭게 알게 된 나의 모습이 있나요?', placeholder: '예: 나는 혼자 있는 시간도 좋아한다는 걸 알았어요' },
    strengths: { label: '🌟 앞으로 더 키우고 싶은 나의 모습은?', placeholder: '예: 친구들을 도와주는 마음을 더 키우고 싶어요' },
  },
  saveReflectionLabel = '성찰일기 저장하기',
  disclaimerHeader = '💡 이 결과는 AI가 도와준 참고자료예요!',
  disclaimerItems = [
    '이 검사 결과는 여러분을 더 잘 이해하기 위한 참고자료입니다',
    '정확한 상담이 필요하다면 선생님이나 전문 상담선생님과 이야기해보세요',
    '궁금한 점이 있으면 언제든 담임 선생님께 물어보세요',
  ],
  footerText = '탐험 결과는 자동으로 탐험대장(선생님)에게 전달됩니다!',
}) {
  return (
    <div className="explorer-result" data-test-id={testId}>
      <div className="sct-title-container">
        <div className="sct-title-icon">📝</div>
        <div className="sct-title-content">
          <h2>{titleText ?? `${studentName}님의 생각 탐험수첩`}</h2>
          <p className="sct-title-date">{dateLabelText ?? `탐험일: ${dateString}`}</p>
        </div>
        <div className="sct-reanalyze-container" id="sct-reanalyze-container">
          <button id="sct-reanalyze-btn" className="reanalyze-btn" type="button" title="결과를 다시 분석합니다">
            <i className="bx bx-refresh" />
            <span>{reanalyzeLabel}</span>
          </button>
        </div>
      </div>

      <div className="map-guide">
        <p><strong>{mapGuideLabel}:</strong> {mapGuideText}</p>
        <div className="map-legend">
          <span className="legend-item"><span className="legend-icon treasure">😊</span> {legend.treasure}</span>
          <span className="legend-item"><span className="legend-icon explore">😐</span> {legend.explore}</span>
          <span className="legend-item"><span className="legend-icon adventure">😟</span> {legend.adventure}</span>
          <span className="legend-item"><span className="legend-icon unknown">🤗</span> {legend.unknown}</span>
        </div>
      </div>

      <div className="explorer-summary">
        <div className="explorer-icon">🧭</div>
        <p>{summaryText}</p>
      </div>

      <div className="thought-map-container">
        <div className="thought-map">
          <div className="compass-center">
            <div className="compass-inner">
              <div className="compass-needle" />
              <div className="compass-center-text">{compassLine1}<br />{compassLine2}</div>
            </div>
          </div>

          {regions.map((region) => (
            <div className="map-region" data-region={region.key} key={region.key}>
              <div className="region-card">
                <div className="region-icon-container">
                  <div className="region-icon">{region.icon}</div>
                </div>
                <div className="region-name">{region.name}</div>
                <div className="region-status-display">
                  <span className="status-icon">{region.statusIcon}</span>
                  <span className="status-text">{region.statusText}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="explorer-journal">
        <h3>{journalTitle}</h3>
        <div className="journal-entries">
          {journalEntries.map((entry) => (
            <div
              className={`journal-entry${entry.isTreasure ? ' journal-treasure' : ''}`}
              id={`journal-${entry.key}`}
              key={entry.key}
            >
              <div className="entry-header">
                <span className="entry-icon">{entry.icon}</span>
                <h4>{entry.name}</h4>
              </div>
              <div className="entry-description">
                <p>{entry.description}</p>
              </div>
              <div className="entry-content">
                <p>{entry.content}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="explorer-strengths">
        <h3>{strengthsTitle}</h3>
        <ul className="strengths-list">
          {strengths.map((strength, index) => (
            <li key={index}><span className="strength-icon">⭐</span><span className="strength-text">{strength}</span></li>
          ))}
        </ul>
      </div>

      <div className="explorer-quests">
        <h3>{questsTitle}</h3>
        <ul className="quests-list">
          {suggestions.map((suggestion, index) => (
            <li key={index}>
              <div className="quest-number">{index + 1}</div>
              <div className="quest-content">{suggestion}</div>
            </li>
          ))}
        </ul>
      </div>

      <div className="reflection-section" id="sct-reflection-section">
        <div className="reflection-header">
          <h3>📝 {reflectionTitle}</h3>
          <p className="reflection-subtitle">{reflectionSubtitle}</p>
        </div>
        <div className="reflection-questions">
          <div className="reflection-question-group">
            <label className="reflection-question">{reflectionQuestions.surprised.label}</label>
            <textarea id="sct-reflection-surprised" className="reflection-textarea" placeholder={reflectionQuestions.surprised.placeholder} rows={3} />
          </div>
          <div className="reflection-question-group">
            <label className="reflection-question">{reflectionQuestions.discovery.label}</label>
            <textarea id="sct-reflection-discovery" className="reflection-textarea" placeholder={reflectionQuestions.discovery.placeholder} rows={3} />
          </div>
          <div className="reflection-question-group">
            <label className="reflection-question">{reflectionQuestions.strengths.label}</label>
            <textarea id="sct-reflection-strengths" className="reflection-textarea" placeholder={reflectionQuestions.strengths.placeholder} rows={3} />
          </div>
        </div>
        <div className="reflection-actions">
          <button id="save-sct-reflection" className="btn btn-primary" type="button">💾 {saveReflectionLabel}</button>
        </div>
      </div>

      <div className="test-disclaimer" style={{ background: '#f8f9fa', padding: 20, borderRadius: 15, border: '1px solid #dee2e6', margin: '30px 0' }}>
        <div className="disclaimer-header">
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 15 }}>
            <h4 style={{ margin: 0, color: '#495057', fontSize: '1rem', fontWeight: 600 }}>{disclaimerHeader}</h4>
          </div>
        </div>
        <div className="disclaimer-content">
          <ul style={{ margin: 0, paddingLeft: 20, color: '#6c757d', fontSize: '0.9rem', lineHeight: 1.8 }}>
            {disclaimerItems.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
        </div>
      </div>

      <div className="explorer-footer">
        <p>{footerText}</p>
      </div>

      {/* sct-module.js의 setupSctResultButtons()가 상황별(검사완료/기록조회/교사조회) 액션
          버튼을 그려 넣는 명시적 슬롯. 이 슬롯이 없던 시절엔 #sct-result(이 컴포넌트의 루트)에
          직접 appendChild해서, React가 소유한 트리에 classic이 끼어드는 형태였다. 빈 슬롯을
          React가 직접 선언해두면 classic은 자기 영역(이 div 안)에서만 DOM을 다루므로 안전하다. */}
      <div id="sct-result-actions-slot" />
    </div>
  );
}
