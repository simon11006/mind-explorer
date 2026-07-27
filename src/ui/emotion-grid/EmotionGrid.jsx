import React, { useMemo, useState } from 'react';
import { groupEmotionsByFamily } from '../../data/emotion-grid.js';
import { recommendEmotionFromText } from '../../data/emotion-recommendation.js';
import { EmotionImage } from '../emotion-image/EmotionImage.jsx';

function EmotionButton({ emotion, onSelect, onHover, onLeave, getName, getDescription }) {
  const description = getDescription?.(emotion.name) || '';
  const translatedName = getName?.(emotion.name) || emotion.name;

  return (
    <button
      className="emotion-button"
      data-emotion={emotion.name}
      data-category={emotion.category}
      type="button"
      style={{
        '--emotion-color': emotion.color,
        background: `color-mix(in srgb, ${emotion.color} 66%, white)`,
        border: 0,
        transition: 'all 0.3s ease',
      }}
      onClick={() => onSelect?.(emotion.name)}
      onMouseEnter={(event) => onHover?.(emotion, event.currentTarget)}
      onMouseLeave={onLeave}
    >
      <EmotionImage emotion={emotion} className="emotion-icon emotion-image" />
      <div className="emotion-name">{translatedName}</div>
      <div className="emotion-desc">{description}</div>
    </button>
  );
}

export function EmotionGrid({
  emotions = [],
  useFamilies = true,
  onSelect,
  getName,
  getDescription,
  // 잠금 안내에 쓰는 학급 단계. 학급이 3단계로 시작하면 "3단계"라고 안내해야 하는데
  // 예전에는 "1단계"로 하드코딩돼 있었다(2026-07-28 라이브 확인에서 발견).
  lockLevel = 1,
}) {
  const canUseFamilies = useFamilies && emotions.every((emotion) => emotion && emotion.family);
  const familyGroups = useMemo(
    () => (canUseFamilies ? groupEmotionsByFamily(emotions) : []),
    [canUseFamilies, emotions]
  );
  const [selectedFamily, setSelectedFamily] = useState(null);
  const [assistOpen, setAssistOpen] = useState(false);
  const [assistText, setAssistText] = useState('');
  const [assistResult, setAssistResult] = useState(null);
  const activeGroup = familyGroups.find((group) => group.family === selectedFamily) || null;

  function showTooltip(emotion, target) {
    const tooltip = document.getElementById('emotion-tooltip');
    if (!tooltip || !target) return;
    tooltip.textContent = getDescription?.(emotion.name) || '';
    tooltip.style.display = 'block';
    tooltip.style.top = `${target.offsetTop + target.offsetHeight}px`;
    tooltip.style.left = `${target.offsetLeft + target.offsetWidth / 2}px`;
  }

  function hideTooltip() {
    const tooltip = document.getElementById('emotion-tooltip');
    if (tooltip) tooltip.style.display = 'none';
  }

  const renderButton = (emotion) => (
    <EmotionButton
      emotion={emotion}
      getName={getName}
      getDescription={getDescription}
      onSelect={onSelect}
      onHover={showTooltip}
      onLeave={hideTooltip}
      key={emotion.name}
    />
  );

  function recommendFromSituation() {
    setAssistResult(recommendEmotionFromText(assistText, emotions));
  }

  function acceptRecommendation() {
    if (assistResult?.emotion?.name) {
      onSelect?.(assistResult.emotion.name);
    }
  }

  if (emotions.length === 0) {
    return (
      <section className="emotion-learning-lock" aria-labelledby="emotion-learning-lock-title">
        <div className="emotion-learning-lock-icon" aria-hidden="true">📚</div>
        <div>
          <span>{lockLevel}단계 준비 학습</span>
          <h3 id="emotion-learning-lock-title">
            {lockLevel === 1 ? '기본 감정을 먼저 배우고 있어요' : `${lockLevel}단계 감정을 먼저 배우고 있어요`}
          </h3>
          <p>마음 탐정 미션에서 {lockLevel}단계 감정을 모두 배우면 감정 나침반이 열려요.</p>
        </div>
        <button type="button" onClick={() => window.openModule?.('emotion-learning')}>감정 학습하러 가기</button>
      </section>
    );
  }

  if (canUseFamilies) {
    if (activeGroup) {
      return (
        <div
          className="emotion-family-detail"
          data-active-family={activeGroup.family}
          style={{
            '--family-accent': activeGroup.accent,
            '--family-tint': activeGroup.tint,
          }}
        >
          <div className="emotion-family-detail-header">
            <button
              className="emotion-family-back"
              type="button"
              onClick={() => setSelectedFamily(null)}
            >
              다른 마음
            </button>
            <div className="emotion-family-detail-title">
              <span className="emotion-family-detail-emoji" aria-hidden="true">{activeGroup.emoji}</span>
              <span>{activeGroup.title}</span>
            </div>
            <div className="emotion-family-detail-count">{activeGroup.emotions.length}개</div>
          </div>
          <div className="emotion-family-detail-cards">
            {activeGroup.emotions.map(renderButton)}
          </div>
        </div>
      );
    }

    return (
      <div className={`emotion-family-stage${assistOpen ? ' emotion-family-stage-assist' : ''}`}>
        {assistOpen ? (
          <div className="emotion-assist-panel">
            <div className="emotion-assist-header">
              <button
                className="emotion-family-back"
                type="button"
                onClick={() => {
                  setAssistOpen(false);
                  setAssistResult(null);
                }}
              >
                감정 가족 고르기
              </button>
              <div>
                <h3>감정을 잘 모르겠다면</h3>
                <p>오늘 있었던 일을 먼저 적어보세요. 지금 학급에서 쓰는 감정단어 중 가까운 단어를 찾아볼게요.</p>
              </div>
            </div>
            <textarea
              className="emotion-assist-textarea"
              value={assistText}
              onChange={(event) => {
                setAssistText(event.target.value);
                setAssistResult(null);
              }}
              placeholder="예: 발표를 해야 해서 떨리고, 친구들이 나를 볼까 봐 걱정됐어요."
              rows={5}
            />
            <div className="emotion-assist-actions">
              <button
                className="emotion-assist-primary"
                type="button"
                onClick={recommendFromSituation}
                disabled={assistText.trim().length < 2}
              >
                가까운 감정 찾기
              </button>
            </div>
            {assistResult && (
              <div className="emotion-assist-result">
                <div className="emotion-assist-result-copy">
                  <span className="emotion-assist-kicker">추천 감정</span>
                  <strong>{assistResult.emotion.name}</strong>
                  <p>{assistResult.explanation}</p>
                </div>
                <button
                  className="emotion-assist-accept"
                  type="button"
                  data-emotion={assistResult.emotion.name}
                  onClick={acceptRecommendation}
                >
                  이 감정으로 강도 체크하기
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <button
              className="emotion-uncertain-entry"
              type="button"
              onClick={() => setAssistOpen(true)}
            >
              <span>내 감정을 잘 모르겠어요</span>
              <strong>있었던 일을 적고 가까운 감정을 추천받기</strong>
            </button>
            <div className="emotion-family-picker" role="list" aria-label="감정 가족 선택">
              {familyGroups.map((group) => (
                <button
                  className="emotion-family-choice"
                  data-family={group.family}
                  type="button"
                  style={{
                    '--family-accent': group.accent,
                    '--family-tint': group.tint,
                  }}
                  key={group.family}
                  onClick={() => setSelectedFamily(group.family)}
                >
                  <div className="emotion-family-choice-art" aria-hidden="true">
                    <span>{group.emoji}</span>
                  </div>
                  <div className="emotion-family-choice-copy">
                    <div className="emotion-family-choice-title">
                      <span className="emotion-family-choice-emoji" aria-hidden="true">{group.emoji}</span>
                      <span>{group.title}</span>
                    </div>
                    <div className="emotion-family-choice-summary">{group.summary}</div>
                  </div>
                  <div className="emotion-family-choice-count">{group.emotions.length}개 감정</div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <>
      {emotions.map(renderButton)}
    </>
  );
}
