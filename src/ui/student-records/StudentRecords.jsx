import React from 'react';
import { summarizeStudentRecords } from '../../data/student-records.js';
import { useStudentRecordsData } from './useStudentRecordsData.js';
import './student-records.css';

const TEST_LABEL_LINES = {
  sct: ['생각 탐험', '수첩'],
  htp: ['마음 그림', '여행'],
  relationship: ['교우관계', '지도'],
};

function formatDate(value) {
  if (!value) return '기록 없음';
  if (typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)) return value;
  const date = value && typeof value.toDate === 'function' ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
}

function StatTile({ label, value, hint }) {
  return (
    <div className="sr-tile">
      <div className="sr-tile-value">{value}</div>
      <div className="sr-tile-label">{label}</div>
      {hint && <div className="sr-tile-hint">{hint}</div>}
    </div>
  );
}

export function StudentRecordsManaged({ userInfo }) {
  const { loading, error, data, refetch } = useStudentRecordsData(userInfo);
  return <StudentRecords data={data} loading={loading} error={error} />;
}

export function StudentRecords({ data, loading = false, error = '' }) {
  if (loading) {
    return (
      <section className="sr-root sr-root--loading">
        <div className="sr-spinner" />
        <span>내 기록을 불러오는 중...</span>
      </section>
    );
  }

  if (error) {
    return (
      <section className="sr-root sr-root--error">
        <strong>내 기록 요약을 불러오지 못했어요.</strong>
        <span>{error}</span>
      </section>
    );
  }

  const summary = summarizeStudentRecords(data);
  const latest = summary.latestEmotion;

  return (
    <section className="sr-root" aria-label="내 기록 요약">
      <div className="sr-tiles">
        <StatTile label="감정 기록" value={`${summary.emotionCount}개`} hint={latest ? `${latest.name} · ${formatDate(latest.date)}` : '아직 감정 기록이 없어요'} />
        <StatTile label="완료한 검사" value={`${summary.totalTests}개`} hint="SCT, 그림검사, 성격, 교우관계 포함" />
        <StatTile label="감정 학습" value={summary.learning.bestLevel ? `${summary.learning.bestLevel}단계` : '-'} hint={`${summary.learning.completedLevels}개 단계 완료`} />
      </div>

      <div className="sr-test-row">
        {summary.tests.map((item) => (
          <div className={`sr-test ${item.count > 0 ? 'sr-test--done' : ''}`} key={item.id}>
            <span className="sr-test-icon">{item.icon}</span>
            <span className="sr-test-name">
              {TEST_LABEL_LINES[item.id]
                ? <>{TEST_LABEL_LINES[item.id][0]}<br />{TEST_LABEL_LINES[item.id][1]}</>
                : item.label}
            </span>
            <span className="sr-test-count">{item.count}</span>
            {item.count > 0 && <span className="sr-test-date">{formatDate(item.latestDate)}</span>}
          </div>
        ))}
      </div>
    </section>
  );
}
