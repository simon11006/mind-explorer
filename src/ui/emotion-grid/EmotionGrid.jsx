import React, { useMemo, useState } from 'react';
import { groupEmotionsByFamily } from '../../data/emotion-grid.js';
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
        background: `color-mix(in srgb, ${emotion.color} 72%, white)`,
        border: `3px solid ${emotion.color}`,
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
}) {
  const canUseFamilies = useFamilies && emotions.every((emotion) => emotion && emotion.family);
  const familyGroups = useMemo(
    () => (canUseFamilies ? groupEmotionsByFamily(emotions) : []),
    [canUseFamilies, emotions]
  );
  const [selectedFamily, setSelectedFamily] = useState(null);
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
    );
  }

  return (
    <>
      {emotions.map(renderButton)}
    </>
  );
}
