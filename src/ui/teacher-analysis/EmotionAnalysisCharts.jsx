import React, { useState } from 'react';
import { EMOTION_QUADRANTS } from '../../data/emotion-analysis-v2.js';

function chartPoints(values, width, height, padding) {
  const usableWidth = width - padding.left - padding.right;
  const usableHeight = height - padding.top - padding.bottom;
  return values.map((value, index) => ({
    x: padding.left + (values.length <= 1 ? usableWidth / 2 : (index / (values.length - 1)) * usableWidth),
    y: padding.top + usableHeight - (Math.max(0, Math.min(100, value)) / 100) * usableHeight,
  }));
}

function linePath(points) {
  return points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
}

export function EmotionLineChart({ weekly, mode = 'quadrants' }) {
  const width = 760;
  const height = 280;
  const padding = { top: 18, right: 20, bottom: 42, left: 46 };
  const series = mode === 'combined'
    ? [
      { id: 'comfortableRate', label: '편안 영역', color: '#178d83', description: '두 편안 영역의 합계' },
      { id: 'uncomfortableRate', label: '불편 영역', color: '#d25c78', description: '두 불편 영역의 합계' },
    ]
    : EMOTION_QUADRANTS.map((quadrant) => ({
      ...quadrant,
      valueKey: quadrant.id,
      description: {
        comfortableHigh: '편안하면서 활력이 높은 정서',
        comfortableLow: '편안하면서 차분한 정서',
        uncomfortableHigh: '불편하면서 긴장·활성이 높은 정서',
        uncomfortableLow: '불편하면서 힘이 낮아진 정서',
      }[quadrant.id],
    }));
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(Math.max(0, weekly.length - 1));
  const [emphasizedSeries, setEmphasizedSeries] = useState(null);

  if (!weekly?.some((point) => point.total > 0)) {
    return <div className="tea-empty-chart">선택한 기간에 감정 기록이 없습니다.</div>;
  }

  const activeIndex = hoveredPoint?.index ?? Math.min(selectedIndex, weekly.length - 1);
  const activeWeek = weekly[activeIndex];
  const axisLabelStep = Math.max(1, Math.ceil(weekly.length / 10));

  return (
    <div className="tea-chart-wrap">
      <div className="tea-chart-main-layout">
        <div className="tea-chart-plot">
          <svg className="tea-line-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={mode === 'combined' ? '편안 영역과 불편 영역 변화 그래프' : '네 가지 정서 영역 변화 그래프'}>
        {[0, 25, 50, 75, 100].map((value) => {
          const y = padding.top + ((100 - value) / 100) * (height - padding.top - padding.bottom);
          return (
            <g key={value}>
              <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} className="tea-chart-grid" />
              <text x={padding.left - 10} y={y + 4} textAnchor="end" className="tea-chart-axis">{value}%</text>
            </g>
          );
        })}
        {weekly.map((point, index) => {
          const x = chartPoints(weekly.map(() => 0), width, height, padding)[index].x;
          const showLabel = index % axisLabelStep === 0 || index === weekly.length - 1;
          return showLabel ? <text key={point.key} x={x} y={height - 14} textAnchor="middle" className="tea-chart-axis">{point.label}</text> : null;
        })}
        {series.map((item) => {
          const values = weekly.map((point) => mode === 'combined' ? point[item.id] : point.rates[item.valueKey]);
          const points = chartPoints(values, width, height, padding);
          const isEmphasized = !emphasizedSeries || emphasizedSeries === item.id;
          return (
            <g key={item.id} className="tea-chart-series" opacity={isEmphasized ? 1 : .22}>
              <path d={linePath(points)} fill="none" stroke={item.color} strokeWidth={emphasizedSeries === item.id ? 4 : 3} strokeLinejoin="round" strokeLinecap="round" />
              {points.map((point, index) => {
                const value = values[index];
                const isActive = activeIndex === index;
                return (
                  <circle
                    key={`${item.id}-${weekly[index].key}`}
                    cx={point.x}
                    cy={point.y}
                    r={isActive ? 6 : 4}
                    fill={item.color}
                    className="tea-chart-point"
                    role="button"
                    tabIndex="0"
                    aria-label={`${weekly[index].label} ${item.label} ${value.toFixed(1)}%`}
                    onMouseEnter={() => setHoveredPoint({ index, seriesId: item.id })}
                    onMouseLeave={() => setHoveredPoint(null)}
                    onFocus={() => setHoveredPoint({ index, seriesId: item.id })}
                    onBlur={() => setHoveredPoint(null)}
                    onClick={() => setSelectedIndex(index)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedIndex(index);
                      }
                    }}
                  />
                );
              })}
            </g>
          );
        })}
          </svg>
          <div className="tea-chart-legend">
            {series.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`${emphasizedSeries === item.id ? 'active' : ''}${emphasizedSeries && emphasizedSeries !== item.id ? ' muted' : ''}`}
                aria-label={`${item.label} 선 강조`}
                aria-pressed={emphasizedSeries === item.id}
                onClick={() => setEmphasizedSeries((current) => current === item.id ? null : item.id)}
              >
                <i style={{ background: item.color }} />{item.label}
              </button>
            ))}
          </div>
        </div>
        <aside className="tea-chart-side">
          <div className="tea-chart-readout" aria-live="polite">
            <strong>{activeWeek.periodLabel}</strong>
            <div>
              {series.map((item) => {
                const value = mode === 'combined' ? activeWeek[item.id] : activeWeek.rates[item.valueKey];
                const count = mode === 'combined' ? null : activeWeek.counts[item.valueKey];
                return (
                  <span key={item.id} className={hoveredPoint?.seriesId === item.id ? 'active' : ''}>
                    <i style={{ background: item.color }} />
                    <b>{item.label}</b>
                    <em>{value.toFixed(1)}%{count !== null ? ` · ${count}건` : ''}</em>
                  </span>
                );
              })}
            </div>
            <small>점에 마우스를 올리거나 클릭하면 해당 주의 값이 표시됩니다.</small>
          </div>
          <div className="tea-chart-definitions">
            {series.map((item) => <span key={item.id}><i style={{ background: item.color }} /><b>{item.label}</b>{item.description}</span>)}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function QuadrantComparisonBars({ baseline, recent, periods }) {
  const rows = [
    { id: 'baseline', label: '기준 기간 (4주)', period: periods?.baseline, summary: baseline },
    { id: 'recent', label: '최근 기간 (2주)', period: periods?.recent, summary: recent },
  ];
  const [hoveredSegment, setHoveredSegment] = useState(null);
  const [selectedSegment, setSelectedSegment] = useState(null);
  const activeSegment = hoveredSegment || selectedSegment;
  return (
    <div className="tea-person-bars" aria-label="학생 개인 정서 영역 전후 비교">
      <p className="tea-person-bar-caption"><strong>기준 기간</strong>의 평소 경향과 <strong>최근 기간</strong>의 변화를 정서 영역별 비율로 비교합니다.</p>
      {rows.map(({ id, label, period, summary }) => (
        <div className="tea-person-bar-row" key={id}>
          <span className="tea-person-period"><b>{label}</b><small>{period}</small></span>
          <div className="tea-person-bar-track">
            {EMOTION_QUADRANTS.map((quadrant) => {
              const rate = summary.rates[quadrant.id];
              if (rate <= 0) return null;
              const segment = { rowId: id, rowLabel: label, quadrant, rate, count: summary.counts[quadrant.id] };
              const isSelected = selectedSegment?.rowId === id && selectedSegment?.quadrant.id === quadrant.id;
              return (
                <button
                  key={quadrant.id}
                  type="button"
                  className="tea-person-bar-segment"
                  aria-label={`${label} ${quadrant.label} ${rate.toFixed(1)}%, ${segment.count}건`}
                  aria-pressed={isSelected}
                  style={{ width: `${rate}%`, background: quadrant.color }}
                  onMouseEnter={() => setHoveredSegment(segment)}
                  onMouseLeave={() => {
                    setHoveredSegment(null);
                    setSelectedSegment(null);
                  }}
                  onFocus={() => setHoveredSegment(segment)}
                  onBlur={() => {
                    setHoveredSegment(null);
                    setSelectedSegment(null);
                  }}
                  onClick={() => setSelectedSegment(segment)}
                />
              );
            })}
            {activeSegment?.rowId === id && (
              <span
                className="tea-person-bar-tooltip"
                role="status"
                style={{
                  '--tea-tooltip-color': activeSegment.quadrant.color,
                  '--tea-tooltip-left': `${EMOTION_QUADRANTS
                    .slice(0, EMOTION_QUADRANTS.findIndex((item) => item.id === activeSegment.quadrant.id))
                    .reduce((total, item) => total + summary.rates[item.id], 0) + (activeSegment.rate / 2)}%`,
                }}
              >
                <b>{activeSegment.quadrant.label}</b>
                <strong>{activeSegment.rate.toFixed(1)}%</strong>
                <em>{activeSegment.count}건</em>
              </span>
            )}
          </div>
          <strong>{summary.total}회</strong>
        </div>
      ))}
      <div className={`tea-person-bar-readout${activeSegment ? ' is-visible' : ''}`} aria-live="polite">
        {activeSegment ? (
          <>
            <i style={{ background: activeSegment.quadrant.color }} />
            <span>{activeSegment.rowLabel} · {activeSegment.quadrant.label}</span>
            <strong>{activeSegment.rate.toFixed(1)}%</strong>
            <em>{activeSegment.count}건</em>
          </>
        ) : <span>색상 영역을 선택하면 비율과 기록 건수가 표시됩니다.</span>}
      </div>
    </div>
  );
}
