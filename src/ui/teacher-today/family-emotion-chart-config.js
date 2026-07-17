const EMPTY_CONFIG = {
  type: 'doughnut',
  data: {
    labels: ['감정 기록 없음'],
    datasets: [{ data: [1], backgroundColor: ['#e0e0e0'], borderWidth: 2, borderColor: '#fff' }],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  },
};

// familyGroups: computeFamilyEmotionGroups()의 결과. onSelectFamily(family)는 조각 클릭 시
// 호출된다. 클래식 drawTodayEmotionChart()의 툴팁/범례 포맷을 가족 단위로 재현한다.
export function buildFamilyEmotionChartConfig(familyGroups = [], { onSelectFamily } = {}) {
  if (familyGroups.length === 0) return EMPTY_CONFIG;

  const labels = familyGroups.map((g) => `${g.emoji} ${g.title} (${g.count}명)`);
  const data = familyGroups.map((g) => g.count);
  const colors = familyGroups.map((g) => g.color);
  const total = data.reduce((sum, n) => sum + n, 0);

  return {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: '#fff' }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { boxWidth: 25, boxHeight: 16, padding: 16, font: { size: 16 } },
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const group = familyGroups[context.dataIndex];
              const percentage = total > 0 ? Math.round((context.parsed / total) * 100) : 0;
              return `${group.emoji} ${group.title}: ${context.parsed}명 (${percentage}%)`;
            },
          },
        },
      },
      onClick: (_event, elements) => {
        if (elements.length > 0 && typeof onSelectFamily === 'function') {
          onSelectFamily(familyGroups[elements[0].index].family);
        }
      },
    },
  };
}
