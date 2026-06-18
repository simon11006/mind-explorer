import React, { useMemo } from 'react';
import { computeMeasurement } from '../measurement-view.js';

const TREND_LABEL = { eased: '완화', same: '유지', worsened: '심화', na: '비교 어려움' };
const FAMILY_LABEL = {
  joy: '기쁨',
  calm: '편안',
  sad: '슬픔',
  anger: '분노',
  worry: '걱정',
  neutral: '그 밖',
};
const FAMILY_ORDER = ['joy', 'calm', 'sad', 'anger', 'worry', 'neutral'];

function fmt1(value) {
  return value === null || value === undefined ? '-' : Math.round(value * 10) / 10;
}

function FamilyBars({ byFamily = {} }) {
  const max = Math.max(1, ...FAMILY_ORDER.map((family) => byFamily[family] || 0));
  return (
    <div className="mm-fam-bars">
      {FAMILY_ORDER.map((family) => {
        const count = byFamily[family] || 0;
        const width = Math.round((count / max) * 100);
        return (
          <div className="mm-fam-row" key={family}>
            <span className="mm-fam-label">{FAMILY_LABEL[family]}</span>
            <span className="mm-fam-bar">
              <span className={`mm-fam-fill mm-fam-${family}`} style={{ width: `${width}%` }} />
            </span>
            <span className="mm-fam-n">{count}</span>
          </div>
        );
      })}
    </div>
  );
}

function SummaryCard({ value, label }) {
  return (
    <div className="mm-card">
      <div className="mm-card-num">{value}</div>
      <div className="mm-card-label">{label}</div>
    </div>
  );
}

function StudentRows({ students }) {
  const rows = [...students].sort((a, b) => String(a.key).localeCompare(String(b.key), 'ko', { numeric: true }));
  if (rows.length === 0) {
    return (
      <tr>
        <td colSpan="6" className="mm-empty">표시할 데이터가 없습니다.</td>
      </tr>
    );
  }

  return rows.map((student) => {
    const trendKey = student.trend.direction === null ? 'na' : student.trend.direction;
    return (
      <tr key={student.key}>
        <td>{student.key}</td>
        <td>{student.name}</td>
        <td>{student.granularity.distinctEmotions}<span className="mm-sub">가지</span></td>
        <td><span className={`mm-trend mm-${trendKey}`}>{TREND_LABEL[trendKey]}</span></td>
        <td>{student.intensity.negMeanIntensity === null ? '-' : fmt1(student.intensity.negMeanIntensity)}</td>
        <td>
          {student.signals.length > 0
            ? student.signals.map((signal) => <span className="mm-sig" key={signal.id}>{signal.message}</span>)
            : <span className="mm-none">-</span>}
        </td>
      </tr>
    );
  });
}

export function MeasurementView({ emotions = [], thresholds }) {
  const result = useMemo(() => computeMeasurement({ emotions, thresholds }), [emotions, thresholds]);
  const summary = result.classSummary;

  return (
    <div className="measurement-view">
      <p className="mm-disclaimer">
        이 지표는 진단이 아니라 대화의 출발점이에요. "관찰 필요" 기준은 선생님이 해석합니다.
      </p>

      <div className="mm-cards">
        <SummaryCard value={fmt1(summary.avgDistinctEmotions)} label="학생 평균 감정 어휘 수" />
        <SummaryCard value={`${summary.trendCounts.eased}·${summary.trendCounts.worsened}`} label="강도 완화·심화 학생" />
        <SummaryCard value={summary.studentsWithSignals} label="살펴볼 신호가 있는 학생" />
        <SummaryCard value={summary.studentCount} label={`학생 수(기록 ${summary.recordCount}건)`} />
      </div>

      <div className="mm-section">
        <h4>감정 분포 (가치판단이 아니라 모든 감정은 정상이에요)</h4>
        <FamilyBars byFamily={summary.distribution.byFamily} />
      </div>

      <div className="mm-section">
        <h4>학생별 마음 지표</h4>
        <table className="mm-table">
          <thead>
            <tr>
              <th>학생</th>
              <th>이름</th>
              <th>감정 어휘</th>
              <th>강한 힘든 감정 추이</th>
              <th>힘든 감정 평균 강도</th>
              <th>살펴볼 신호</th>
            </tr>
          </thead>
          <tbody>
            <StudentRows students={result.students} />
          </tbody>
        </table>
      </div>
    </div>
  );
}
