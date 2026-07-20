import React, { useMemo } from 'react';
import { EMOTION_QUADRANTS } from '../../data/emotion-analysis-v2.js';
import { buildStudentEmotionQuadrant } from '../../data/student-emotion-quadrant.js';
import './emotion-quadrant-chart.css';

const QUADRANT_LAYOUT = {
  uncomfortableHigh: { x: 70, y: 34, width: 310, height: 131 },
  comfortableHigh: { x: 380, y: 34, width: 310, height: 131 },
  uncomfortableLow: { x: 70, y: 165, width: 310, height: 131 },
  comfortableLow: { x: 380, y: 165, width: 310, height: 131 },
};

function formatPointDate(value) {
  if (!value) return '';
  if (typeof value?.toDate === 'function') return value.toDate().toLocaleDateString('ko-KR');
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value).slice(0, 10) : date.toLocaleDateString('ko-KR');
}

export function EmotionQuadrantChart({ records = [] }) {
  const model = useMemo(() => buildStudentEmotionQuadrant(records), [records]);

  return (
    <div className="ehq-root">
      <svg className="ehq-chart" viewBox="0 0 760 340" role="img" aria-label="최근 한 달 감정의 편안함과 에너지 분포">
        {EMOTION_QUADRANTS.map((quadrant) => {
          const box = QUADRANT_LAYOUT[quadrant.id];
          return (
            <g key={quadrant.id}>
              <rect {...box} fill={quadrant.color} fillOpacity="0.1" />
              <text
                x={box.x + (quadrant.id.includes('comfortable') && !quadrant.id.startsWith('uncomfortable') ? box.width - 14 : 14)}
                y={box.y + 22}
                textAnchor={quadrant.id.startsWith('uncomfortable') ? 'start' : 'end'}
                className="ehq-quadrant-label"
                fill={quadrant.color}
              >
                {quadrant.label.replace('&', ' · ')}
              </text>
            </g>
          );
        })}

        <line x1="380" x2="380" y1="34" y2="296" className="ehq-axis-line" />
        <line x1="70" x2="690" y1="165" y2="165" className="ehq-axis-line" />
        <text x="380" y="18" textAnchor="middle" className="ehq-axis-label">에너지 높음 ↑</text>
        <text x="380" y="322" textAnchor="middle" className="ehq-axis-label">↓ 에너지 낮음</text>
        <text x="70" y="319" textAnchor="start" className="ehq-axis-label">← 불편한 마음</text>
        <text x="690" y="319" textAnchor="end" className="ehq-axis-label">편안한 마음 →</text>

        {model.points.map((point) => {
          const x = 380 + point.x * 285;
          const y = 165 - point.y * 116;
          const radius = 8 + point.intensity * 1.6;
          return (
            <g className="ehq-point" key={point.id} transform={`translate(${x} ${y})`} tabIndex="0" role="img" aria-label={`${point.emotion}, 강도 ${point.intensity}, ${formatPointDate(point.date)}`}>
              <title>{`${point.icon} ${point.emotion} · 강도 ${point.intensity}${point.date ? ` · ${formatPointDate(point.date)}` : ''}`}</title>
              <circle r={radius} fill={point.color} fillOpacity="0.9" />
              <circle r={radius} className="ehq-point-ring" />
              <text textAnchor="middle" dominantBaseline="central" fontSize={Math.max(12, radius)}>{point.icon}</text>
            </g>
          );
        })}
      </svg>

      <div className="ehq-summary" aria-label={`최근 한 달 감정 기록 ${model.total}건`}>
        {EMOTION_QUADRANTS.map((quadrant) => (
          <span key={quadrant.id}>
            <i style={{ background: quadrant.color }} />
            {quadrant.label.replace('&', ' · ')} <strong>{model.counts[quadrant.id]}건</strong>
          </span>
        ))}
        <small>점의 크기는 기록한 감정 강도를 나타내요.</small>
      </div>
    </div>
  );
}
