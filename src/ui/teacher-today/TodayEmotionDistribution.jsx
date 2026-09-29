import React, { useMemo, useState } from 'react';
import { EMOTION_QUADRANTS, summarizeQuadrants } from '../../data/emotion-analysis-v2.js';
import { TodayFamilyEmotionChart } from './TodayFamilyEmotionChart.jsx';

function TodayQuadrantDistribution({ records = [], dayWord = '오늘' }) {
  const summary = useMemo(() => summarizeQuadrants(records), [records]);

  if (!summary.total) {
    return <div className="today-quadrant-empty">{dayWord} 기록된 감정이 없습니다.</div>;
  }

  return (
    <div className="today-quadrant-distribution" aria-label="오늘의 감정 4영역 분포">
      <div className="today-quadrant-bar" aria-label={`전체 ${summary.total}건`}>
        {EMOTION_QUADRANTS.map((quadrant) => {
          const rate = summary.rates[quadrant.id];
          if (rate <= 0) return null;
          return (
            <span
              key={quadrant.id}
              style={{ background: quadrant.color, width: `${rate}%` }}
              title={`${quadrant.label} ${rate.toFixed(1)}%, ${summary.counts[quadrant.id]}건`}
            />
          );
        })}
      </div>
      <div className="today-quadrant-list">
        {EMOTION_QUADRANTS.map((quadrant) => (
          <div key={quadrant.id}>
            <span><i style={{ background: quadrant.color }} />{quadrant.label}</span>
            <strong>{summary.rates[quadrant.id].toFixed(1)}%</strong>
            <small>{summary.counts[quadrant.id]}건</small>
          </div>
        ))}
      </div>
      <p>학생들이 {dayWord} 기록한 감정을 편안함과 에너지 높낮이에 따라 나누었습니다.</p>
    </div>
  );
}

export function TodayEmotionDistribution({ emotionGroups = {}, records = [], participatedStudents = 0, dayWord = '오늘' }) {
  const [mode, setMode] = useState('family');

  return (
    <>
      <div className="today-emotion-distribution-head">
        <h3 className="today-section-title">
          <i className="bx bx-pie-chart-alt-2" /> {dayWord}의 감정 분포
          <span className="count-badge">{participatedStudents}명</span>
        </h3>
        <div className="today-emotion-distribution-mode" role="tablist" aria-label="오늘의 감정 분포 기준">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'family'}
            className={mode === 'family' ? 'active' : ''}
            onClick={() => setMode('family')}
          >
            감정 가족
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'quadrants'}
            className={mode === 'quadrants' ? 'active' : ''}
            onClick={() => setMode('quadrants')}
          >
            4영역
          </button>
        </div>
      </div>
      <div className={`chart-container today-emotion-distribution-chart is-${mode}`}>
        {mode === 'family' ? (
          <TodayFamilyEmotionChart emotionGroups={emotionGroups} />
        ) : (
          <TodayQuadrantDistribution records={records} dayWord={dayWord} />
        )}
      </div>
    </>
  );
}
