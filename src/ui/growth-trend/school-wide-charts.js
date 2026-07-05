// teacher/t-growth-trend.js Sub-Tab A(전체 분석)의 차트 config 빌더. 그대로 옮긴 것이다.
import { calcMonthlyRiskDistribution } from '../../data/growth-trend-stats.js';

export function buildRiskDistConfig(months, emotionData, classifyEmotion, getMonthFromDate, formatMonth, mode) {
  const raw = calcMonthlyRiskDistribution(months, emotionData, classifyEmotion, getMonthFromDate);

  function toPercent(key) {
    return raw[key].map((v, i) => {
      const total = ['excellent', 'good', 'normal', 'attention', 'danger'].reduce((s, k) => s + (raw[k][i] || 0), 0);
      return total ? Math.round((v / total) * 1000) / 10 : 0;
    });
  }

  const isPercent = mode === 'percent';
  const mkData = (key) => (isPercent ? toPercent(key) : raw[key]);
  const yLabel = isPercent ? '%' : '학생 수';

  const allValues = ['excellent', 'good', 'normal', 'attention', 'danger'].flatMap((k) => mkData(k));
  const dataMax = allValues.length ? Math.max(...allValues) : 0;
  const yMax = isPercent ? Math.min(100, Math.ceil(dataMax + 5)) : Math.ceil(dataMax + 1);

  const datasets = [
    { label: '매우 건강함', data: mkData('excellent'), borderColor: '#00BCD4', backgroundColor: 'rgba(0,188,212,0.1)', fill: false, tension: 0.3, pointRadius: 4 },
    { label: '건강함', data: mkData('good'), borderColor: '#8BC34A', backgroundColor: 'rgba(139,195,74,0.1)', fill: false, tension: 0.3, pointRadius: 4 },
    { label: '성장중', data: mkData('normal'), borderColor: '#F9A825', backgroundColor: 'rgba(249,168,37,0.1)', fill: false, tension: 0.3, pointRadius: 4 },
    { label: '관심 필요', data: mkData('attention'), borderColor: '#F57C00', backgroundColor: 'rgba(245,124,0,0.1)', fill: false, tension: 0.3, pointRadius: 4 },
    { label: '집중 지원', data: mkData('danger'), borderColor: '#F44336', backgroundColor: 'rgba(244,67,54,0.1)', fill: false, tension: 0.3, pointRadius: 4 },
  ];

  return {
    type: 'line',
    data: { labels: months.map(formatMonth), datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          mode: 'index', intersect: false,
          callbacks: { label: (c) => `${c.dataset.label}: ${c.parsed.y}${isPercent ? '%' : '명'}` },
        },
      },
      scales: {
        y: {
          beginAtZero: true, max: yMax, title: { display: true, text: yLabel },
          ticks: { stepSize: isPercent ? 10 : 1, callback: (v) => (isPercent ? `${v}%` : v) },
        },
      },
    },
  };
}

export function buildEmotionRatioConfig(months, emotionData, classifyEmotion, getMonthFromDate, formatMonth) {
  const posRates = [];
  const negRates = [];
  months.forEach((month) => {
    const monthEmotions = emotionData.filter((e) => getMonthFromDate(e.date) === month);
    const total = monthEmotions.length || 1;
    const pos = monthEmotions.filter((e) => classifyEmotion(e.emotion) === 'positive').length;
    const neg = monthEmotions.filter((e) => classifyEmotion(e.emotion) === 'negative').length;
    posRates.push(Math.round((pos / total) * 100));
    negRates.push(Math.round((neg / total) * 100));
  });

  return {
    type: 'line',
    data: {
      labels: months.map(formatMonth),
      datasets: [
        { label: '긍정 비율(%)', data: posRates, borderColor: '#4CAF50', backgroundColor: 'rgba(76,175,80,0.1)', fill: true, tension: 0.3 },
        { label: '부정 비율(%)', data: negRates, borderColor: '#F44336', backgroundColor: 'rgba(244,67,54,0.1)', fill: true, tension: 0.3 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      scales: { y: { min: 0, max: 100, title: { display: true, text: '%' } } },
    },
  };
}

export function buildIntensityConfig(months, emotionData, getMonthFromDate, formatMonth) {
  const avgIntensities = months.map((month) => {
    const monthEmotions = emotionData.filter((e) => getMonthFromDate(e.date) === month);
    if (monthEmotions.length === 0) return null;
    const sum = monthEmotions.reduce((acc, e) => acc + (parseInt(e.intensity) || 3), 0);
    return Math.round((sum / monthEmotions.length) * 1000) / 1000;
  });

  return {
    type: 'line',
    data: {
      labels: months.map(formatMonth),
      datasets: [{ label: '평균 감정 강도', data: avgIntensities, borderColor: '#667eea', backgroundColor: 'rgba(102,126,234,0.1)', fill: true, tension: 0.3, pointRadius: 5 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { min: 1, max: 5, title: { display: true, text: '강도' } } },
    },
  };
}

export function buildParticipationConfig(months, { emotionData, sctTests, htpTests, studentData }, getMonthFromDate, getStudentKey, formatMonth) {
  const totalStudents = studentData.length || 1;
  const emotionPart = [];
  const sctPart = [];
  const htpPart = [];

  months.forEach((month) => {
    const eStudents = new Set(emotionData.filter((e) => getMonthFromDate(e.date) === month).map(getStudentKey));
    emotionPart.push(Math.round((eStudents.size / totalStudents) * 100));

    const sStudents = new Set(sctTests.filter((t) => getMonthFromDate(t.date || t.createdAt) === month).map(getStudentKey));
    sctPart.push(Math.round((sStudents.size / totalStudents) * 100));

    const hStudents = new Set(htpTests.filter((t) => getMonthFromDate(t.date || t.createdAt) === month).map(getStudentKey));
    htpPart.push(Math.round((hStudents.size / totalStudents) * 100));
  });

  return {
    type: 'bar',
    data: {
      labels: months.map(formatMonth),
      datasets: [
        { label: '감정 기록', data: emotionPart, backgroundColor: '#667eea' },
        { label: 'SCT', data: sctPart, backgroundColor: '#F9A825' },
        { label: 'HTP', data: htpPart, backgroundColor: '#8BC34A' },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      scales: { y: { min: 0, max: 100, title: { display: true, text: '참여율(%)' } } },
    },
  };
}

export function buildWorryConfig(months, worryData, getMonthFromDate, formatMonth) {
  const counts = months.map((month) => worryData.filter((w) => {
    let d = w.createdAt;
    if (d && d.toDate) d = d.toDate();
    if (d instanceof Date) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === month;
    return getMonthFromDate(w.date || w.createdAt) === month;
  }).length);

  return {
    type: 'line',
    data: {
      labels: months.map(formatMonth),
      datasets: [{ label: '고민 작성 수', data: counts, borderColor: '#F57C00', backgroundColor: 'rgba(245,124,0,0.1)', fill: true, tension: 0.3, pointRadius: 5 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, title: { display: true, text: '건수' } } },
    },
  };
}

export function buildIsolationConfig(months, relationshipData, getStudentKey, formatMonth) {
  const isolationCounts = months.map((month) => {
    const monthRel = relationshipData.filter((r) => r.month === month);
    if (monthRel.length === 0) return null;

    const receivedCounts = {};
    monthRel.forEach((r) => {
      const answers = r.answers || {};
      Object.values(answers).forEach((selections) => {
        if (Array.isArray(selections)) {
          selections.forEach((sel) => { receivedCounts[sel] = (receivedCounts[sel] || 0) + 1; });
        }
      });
    });

    const allStudents = new Set(monthRel.map((r) => getStudentKey(r)));
    let isolated = 0;
    allStudents.forEach((sk) => { if (!receivedCounts[sk] || receivedCounts[sk] === 0) isolated++; });
    return isolated;
  });

  return {
    type: 'line',
    data: {
      labels: months.map(formatMonth),
      datasets: [{ label: '고립 위험 학생 수', data: isolationCounts, borderColor: '#dc2626', backgroundColor: 'rgba(220,38,38,0.1)', fill: true, tension: 0.3, pointRadius: 5 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, title: { display: true, text: '명' } } },
    },
  };
}

export function buildNegCauseConfig(emotionData, classifyEmotion) {
  const negEmotions = emotionData.filter((e) => classifyEmotion(e.emotion) === 'negative');
  const causeCounts = {};
  negEmotions.forEach((e) => {
    const cause = e.reason || e.cause || '기타';
    causeCounts[cause] = (causeCounts[cause] || 0) + 1;
  });

  const sorted = Object.entries(causeCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const labels = sorted.map((s) => s[0]);
  const data = sorted.map((s) => s[1]);

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [{ label: '건수', data, backgroundColor: ['#F44336', '#F57C00', '#F9A825', '#8BC34A', '#00BCD4', '#667eea', '#9C27B0', '#795548'] }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true } },
    },
  };
}
