import React from 'react';

// teacher/t-growth-trend.js의 gtRenderTestComparison() React 이전 — 학년별 SCT/HTP/Big Five
// 검사 비교 요약 카드.
function TestSummaryCard({ icon, label, monthsList, count, formatMonth }) {
  if (monthsList.length < 2) {
    return (
      <div style={{ background: '#f8f9fa', padding: 16, borderRadius: 10 }}>
        <h5 style={{ margin: '0 0 8px', color: '#555' }}>{icon} {label}</h5>
        <p style={{ fontSize: '0.85rem', color: '#999' }}>비교를 위한 충분한 검사 데이터가 없습니다 (최소 2회 필요)</p>
      </div>
    );
  }
  return (
    <div style={{ background: '#f8f9fa', padding: 16, borderRadius: 10 }}>
      <h5 style={{ margin: '0 0 8px', color: '#555' }}>{icon} {label}</h5>
      <p style={{ fontSize: '0.85rem', color: '#888' }}>검사 실시: {monthsList.map(formatMonth).join(', ')}</p>
      <p style={{ fontSize: '0.9rem' }}>첫 검사: {formatMonth(monthsList[0])}</p>
      <p style={{ fontSize: '0.9rem' }}>마지막 검사: {formatMonth(monthsList[monthsList.length - 1])}</p>
      <p style={{ fontSize: '0.85rem', color: '#667eea' }}>응시 학생: {count}명</p>
    </div>
  );
}

export function TestComparisonBlock({ grade, sctTests, htpTests, personalityTests, getMonthFromDate, formatMonth }) {
  const gradeSct = sctTests.filter((t) => (t.student ? parseInt(t.student.grade) : parseInt(t.grade)) === grade);
  const gradeHtp = htpTests.filter((t) => (t.student ? parseInt(t.student.grade) : parseInt(t.grade)) === grade);
  const gradePersonality = personalityTests.filter((t) => (t.student ? parseInt(t.student.grade) : parseInt(t.grade)) === grade);

  const sctMonths = [...new Set(gradeSct.map((t) => getMonthFromDate(t.date || t.createdAt)).filter(Boolean))].sort();
  const htpMonths = [...new Set(gradeHtp.map((t) => getMonthFromDate(t.date || t.createdAt)).filter(Boolean))].sort();
  const persMonths = [...new Set(gradePersonality.map((t) => getMonthFromDate(t.createdAt || t.date)).filter(Boolean))].sort();

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <TestSummaryCard icon="📝" label="SCT (문장완성검사)" monthsList={sctMonths} count={gradeSct.length} formatMonth={formatMonth} />
      <TestSummaryCard icon="🎨" label="HTP (그림검사)" monthsList={htpMonths} count={gradeHtp.length} formatMonth={formatMonth} />
      {persMonths.length >= 2 && gradePersonality.length > 0 && (
        <div style={{ background: '#f8f9fa', padding: 16, borderRadius: 10, gridColumn: '1 / -1' }}>
          <h5 style={{ margin: '0 0 8px', color: '#555' }}>🔍 Big Five (성격검사)</h5>
          <p style={{ fontSize: '0.85rem', color: '#888' }}>검사 실시: {persMonths.map(formatMonth).join(', ')}</p>
          <p style={{ fontSize: '0.85rem', color: '#667eea' }}>응시 학생: {gradePersonality.length}명</p>
        </div>
      )}
    </div>
  );
}
