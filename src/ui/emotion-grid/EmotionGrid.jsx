import React from 'react';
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
        backgroundColor: emotion.color,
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
    return (
      <>
        {groupEmotionsByFamily(emotions).map((group) => (
          <div
            className="emotion-family-panel"
            data-family={group.family}
            style={{ background: group.tint }}
            key={group.family}
          >
            <div className="emotion-family-label">{group.label}</div>
            <div className="emotion-family-cards">
              {group.emotions.map(renderButton)}
            </div>
          </div>
        ))}
      </>
    );
  }

  return (
    <>
      {emotions.map(renderButton)}
    </>
  );
}
