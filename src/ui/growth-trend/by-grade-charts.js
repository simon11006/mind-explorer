// teacher/t-growth-trend.js Sub-Tab B(학년별 분석)의 차트 config 빌더. 그대로 옮긴 것이다.

export function buildGradeRiskConfig(months, gradeEmotions, getMonthFromDate, getStudentKey, classifyEmotion, formatMonth) {
  const riskAvgs = months.map((month) => {
    const me = gradeEmotions.filter((e) => getMonthFromDate(e.date) === month);
    const studentMap = {};
    me.forEach((e) => {
      const key = getStudentKey(e);
      if (!studentMap[key]) studentMap[key] = { pos: 0, total: 0 };
      studentMap[key].total++;
      if (classifyEmotion(e.emotion) === 'positive') studentMap[key].pos++;
    });
    const scores = Object.values(studentMap).map((s) => Math.round((s.pos / s.total) * 10));
    if (scores.length === 0) return null;
    return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
  });

  return {
    type: 'line',
    data: { labels: months.map(formatMonth), datasets: [{ label: '위험도 평균 점수', data: riskAvgs, borderColor: '#667eea', tension: 0.3, pointRadius: 5, fill: false }] },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 10 } }, plugins: { legend: { display: false } } },
  };
}

export function buildGradeEmotionConfig(months, gradeEmotions, getMonthFromDate, classifyEmotion, formatMonth) {
  const posR = [];
  const negR = [];
  months.forEach((month) => {
    const me = gradeEmotions.filter((e) => getMonthFromDate(e.date) === month);
    const t = me.length || 1;
    posR.push(Math.round((me.filter((e) => classifyEmotion(e.emotion) === 'positive').length / t) * 100));
    negR.push(Math.round((me.filter((e) => classifyEmotion(e.emotion) === 'negative').length / t) * 100));
  });
  return {
    type: 'line',
    data: {
      labels: months.map(formatMonth),
      datasets: [
        { label: '긍정(%)', data: posR, borderColor: '#4CAF50', fill: false, tension: 0.3 },
        { label: '부정(%)', data: negR, borderColor: '#F44336', fill: false, tension: 0.3 },
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { position: 'bottom' } } },
  };
}

export function buildGradeDiversityConfig(months, gradeEmotions, getMonthFromDate, formatMonth) {
  const diversities = months.map((month) => {
    const me = gradeEmotions.filter((e) => getMonthFromDate(e.date) === month);
    if (me.length === 0) return null;
    const counts = {};
    me.forEach((e) => { counts[e.emotion] = (counts[e.emotion] || 0) + 1; });
    const total = me.length;
    let H = 0;
    Object.values(counts).forEach((c) => {
      const p = c / total;
      if (p > 0) H -= p * Math.log2(p);
    });
    return Math.round(H * 100) / 100;
  });
  return {
    type: 'line',
    data: { labels: months.map(formatMonth), datasets: [{ label: '다양성 지수', data: diversities, borderColor: '#9C27B0', tension: 0.3, pointRadius: 5, fill: false }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
  };
}

export function buildGradeNegCauseConfig(gradeEmotions, classifyEmotion) {
  const negE = gradeEmotions.filter((e) => classifyEmotion(e.emotion) === 'negative');
  const cc = {};
  negE.forEach((e) => { const c = e.reason || '기타'; cc[c] = (cc[c] || 0) + 1; });
  const sorted = Object.entries(cc).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return {
    type: 'doughnut',
    data: { labels: sorted.map((s) => s[0]), datasets: [{ data: sorted.map((s) => s[1]), backgroundColor: ['#F44336', '#F57C00', '#F9A825', '#8BC34A', '#00BCD4', '#667eea'] }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
  };
}

export function buildGradeReciprocityConfig(months, gradeRelations, getStudentKey, formatMonth) {
  const reciprocity = months.map((month) => {
    const mr = gradeRelations.filter((r) => r.month === month);
    if (mr.length < 2) return null;
    let totalPairs = 0;
    let mutualPairs = 0;
    const allSelections = {};
    mr.forEach((r) => {
      const key = getStudentKey(r);
      const ans = r.answers || {};
      const selected = new Set();
      Object.values(ans).forEach((arr) => { if (Array.isArray(arr)) arr.forEach((s) => selected.add(s)); });
      allSelections[key] = selected;
    });
    Object.entries(allSelections).forEach(([k, sel]) => {
      sel.forEach((target) => {
        totalPairs++;
        if (allSelections[target] && allSelections[target].has(k)) mutualPairs++;
      });
    });
    return totalPairs > 0 ? Math.round((mutualPairs / totalPairs) * 100) : null;
  });
  return {
    type: 'line',
    data: { labels: months.map(formatMonth), datasets: [{ label: '호혜성(%)', data: reciprocity, borderColor: '#00BCD4', tension: 0.3, pointRadius: 5, fill: false }] },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } }, plugins: { legend: { display: false } } },
  };
}

export function buildGradeWorryConfig(months, gradeWorries, formatMonth) {
  const worryCounts = months.map((month) => gradeWorries.filter((w) => {
    let d = w.createdAt;
    if (d && d.toDate) d = d.toDate();
    if (d instanceof Date) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === month;
    return false;
  }).length);
  return {
    type: 'bar',
    data: { labels: months.map(formatMonth), datasets: [{ label: '고민 수', data: worryCounts, backgroundColor: '#F57C00' }] },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } }, plugins: { legend: { display: false } } },
  };
}
