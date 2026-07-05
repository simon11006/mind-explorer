// teacher/t-growth-trend.js Sub-Tab D(연구 통계)의 차트 config 빌더. 그대로 옮긴 것이다.

export function buildPrePostConfig(prepost) {
  const valid = prepost.filter((r) => !r.insufficient);
  return {
    type: 'bar',
    data: {
      labels: valid.map((r) => r.label),
      datasets: [
        { label: '사전(Pre)', data: valid.map((r) => r.preMean), backgroundColor: 'rgba(108,117,125,0.6)', borderColor: '#6c757d', borderWidth: 1 },
        { label: '사후(Post)', data: valid.map((r) => r.postMean), backgroundColor: 'rgba(13,148,136,0.6)', borderColor: '#0D9488', borderWidth: 1 },
      ],
    },
    options: {
      responsive: true,
      plugins: { title: { display: true, text: '사전-사후 평균 비교', font: { size: 14 } }, legend: { position: 'top' } },
      scales: { y: { beginAtZero: true } },
    },
  };
}

export function buildParticipationRateConfig(participation, formatMonth) {
  return {
    type: 'line',
    data: {
      labels: participation.map((p) => formatMonth(p.month)),
      datasets: [
        { label: '응답률(%)', data: participation.map((p) => p.rate), borderColor: '#0D9488', backgroundColor: 'rgba(13,148,136,0.1)', fill: true, tension: 0.3 },
        { label: '활성 학생 수', data: participation.map((p) => p.activeCount), borderColor: '#F59E0B', borderDash: [5, 5], yAxisID: 'y1', tension: 0.3 },
      ],
    },
    options: {
      responsive: true,
      plugins: { title: { display: true, text: '월별 응답률 및 활성 학생 수', font: { size: 14 } } },
      scales: {
        y: { beginAtZero: true, max: 100, title: { display: true, text: '응답률(%)' } },
        y1: { position: 'right', beginAtZero: true, title: { display: true, text: '학생 수' }, grid: { drawOnChartArea: false } },
      },
    },
  };
}

export function buildRCIChartConfig(rciResults) {
  const improved = rciResults.details.filter((d) => d.category === 'improved').map((d) => ({ x: d.pre.posRate, y: d.post.posRate }));
  const stable = rciResults.details.filter((d) => d.category === 'stable').map((d) => ({ x: d.pre.posRate, y: d.post.posRate }));
  const worsened = rciResults.details.filter((d) => d.category === 'worsened').map((d) => ({ x: d.pre.posRate, y: d.post.posRate }));

  return {
    type: 'scatter',
    data: {
      datasets: [
        { label: '유의한 호전', data: improved, backgroundColor: '#10B981', pointRadius: 6 },
        { label: '변화 없음', data: stable, backgroundColor: '#9CA3AF', pointRadius: 5 },
        { label: '유의한 악화', data: worsened, backgroundColor: '#EF4444', pointRadius: 6 },
      ],
    },
    options: {
      responsive: true,
      plugins: { title: { display: true, text: 'RCI 산점도: 사전 vs 사후 긍정 감정 비율', font: { size: 14 } }, legend: { position: 'top' } },
      scales: {
        x: { title: { display: true, text: '사전 긍정비율(%)' }, min: 0, max: 100 },
        y: { title: { display: true, text: '사후 긍정비율(%)' }, min: 0, max: 100 },
      },
    },
  };
}
