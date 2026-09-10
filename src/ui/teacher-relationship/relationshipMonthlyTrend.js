const CATEGORY_LABELS = {
  play: '놀이',
  study: '학업',
  support: '지지',
  leader: '리더십',
  trust: '신뢰',
  '놀이': '놀이',
  '학업': '학업',
  '지지': '지지',
  '리더십': '리더십',
  '신뢰': '신뢰',
};

function friendName(value, rosterById) {
  if (value && typeof value === 'object') return String(value.name || value.id || '').trim();
  const token = String(value || '').trim();
  return rosterById[token] || token;
}

function countChoices(choices = {}, rosterById = {}) {
  let positive = 0;
  let avoid = 0;
  const categories = {};
  const friendCategories = {};

  Object.entries(choices).forEach(([key, values]) => {
    if (!Array.isArray(values)) return;
    const friends = values
      .filter((value) => value && value !== 'none')
      .map((value) => friendName(value, rosterById))
      .filter(Boolean);
    const count = friends.length;
    if (key === 'avoid') avoid += count;
    else if (key !== 'avoidReasons') {
      positive += count;
      const category = CATEGORY_LABELS[key] || key;
      categories[category] = count;
      friends.forEach((name) => {
        const labels = friendCategories[name] || [];
        if (!labels.includes(category)) labels.push(category);
        friendCategories[name] = labels;
      });
    }
  });

  return { positive, avoid, categories, friendCategories };
}

export function buildMonthlyRelationshipTrend(results = [], rosterById = {}) {
  const byMonth = new Map();
  results.forEach((result) => {
    if (!result?.month) return;
    const current = byMonth.get(result.month);
    const candidate = { month: result.month, ...countChoices(result.choices, rosterById) };
    if (!current || candidate.positive + candidate.avoid >= current.positive + current.avoid) {
      byMonth.set(result.month, candidate);
    }
  });

  return [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export function summarizeMonthlyRelationshipTrend(trend = []) {
  if (!trend.length) return '월별 검사 기록이 쌓이면 관계 선택의 변화를 함께 확인할 수 있습니다.';
  if (trend.length === 1) return `${trend[0].month} 검사 기록을 기준으로 이후 변화 추이를 함께 살펴볼 수 있습니다.`;

  const first = trend[0];
  const latest = trend[trend.length - 1];
  const selectionChange = latest.positive - first.positive;
  const avoidChange = latest.avoid - first.avoid;
  const selectionText = selectionChange === 0
    ? '관계 선택 수가 비슷하게 유지되었습니다'
    : selectionChange > 0
      ? `관계 선택 수가 ${selectionChange}건 늘었습니다`
      : `관계 선택 수가 ${Math.abs(selectionChange)}건 줄었습니다`;
  const avoidText = avoidChange === 0
    ? '같이 놀고 싶지 않은 친구 응답도 비슷한 수준입니다'
    : avoidChange > 0
      ? `같이 놀고 싶지 않은 친구 응답은 ${avoidChange}건 늘었습니다`
      : `같이 놀고 싶지 않은 친구 응답은 ${Math.abs(avoidChange)}건 줄었습니다`;

  return `${first.month}부터 ${latest.month}까지 ${selectionText}. ${avoidText}.`;
}

function primaryCategories(item) {
  const entries = Object.entries(item.categories || {});
  if (!entries.length) return '특정 관계 영역이 두드러지지 않았습니다';
  const highest = Math.max(...entries.map(([, count]) => count));
  return entries.filter(([, count]) => count === highest).map(([label]) => label).join(', ');
}

export function describeMonthlyRelationshipTrend(trend = []) {
  return trend.map((item) => {
    const relationText = `${primaryCategories(item)} 영역의 친구 선택이 중심이었습니다`;
    const avoidText = item.avoid
      ? '거리두기 응답이 함께 있어 해당 관계의 맥락을 교실 관찰과 함께 살펴볼 필요가 있습니다'
      : '거리두기 응답은 나타나지 않았습니다';
    return { month: item.month, body: `${relationText}. ${avoidText}.` };
  });
}

function formatNames(names) {
  if (names.length <= 5) return names.join(', ');
  return `${names.slice(0, 5).join(', ')} 외 ${names.length - 5}명`;
}

export function buildRelationshipChangeNarrative(trend = []) {
  if (!trend.length) return '두 번 이상의 교우관계 검사 기록이 쌓이면 친구 관계의 변화 양상을 확인할 수 있습니다.';

  const first = trend[0];
  const firstFriends = Object.keys(first.friendCategories || {});
  if (trend.length === 1) {
    return `${first.month} 검사에서는 ${firstFriends.length ? `${formatNames(firstFriends)} 친구와의 관계 선택이 나타났습니다` : '선택한 친구 기록이 충분하지 않습니다'}. 이후 검사 결과와 함께 관계의 변화를 살펴볼 수 있습니다.`;
  }

  const sentences = firstFriends.length
    ? [`${first.month} 검사에서는 ${formatNames(firstFriends)} 친구와의 관계 선택이 두드러졌습니다`]
    : [`${first.month} 검사에서는 선택한 친구 기록이 충분하지 않았습니다`];

  for (let index = 1; index < trend.length; index += 1) {
    const previousFriends = Object.keys(trend[index - 1].friendCategories || {});
    const currentFriends = Object.keys(trend[index].friendCategories || {});
    const previousSet = new Set(previousFriends);
    const currentSet = new Set(currentFriends);
    const retained = currentFriends.filter((name) => previousSet.has(name));
    const newlyConnected = currentFriends.filter((name) => !previousSet.has(name));
    const lessVisible = previousFriends.filter((name) => !currentSet.has(name));
    const changes = [];

    if (retained.length) changes.push(`${formatNames(retained)} 친구와의 연결은 이어졌고`);
    if (newlyConnected.length) changes.push(`${formatNames(newlyConnected)} 친구와의 선택이 새롭게 나타났으며`);
    if (lessVisible.length) changes.push(`${formatNames(lessVisible)} 친구와의 선택은 이전보다 덜 두드러졌습니다`);
    if (!changes.length && currentFriends.length) changes.push(`${formatNames(currentFriends)} 친구와의 관계 선택이 비슷하게 이어졌습니다`);
    if (!currentFriends.length) changes.push('선택한 친구 기록이 충분하지 않았습니다');

    sentences.push(`${trend[index].month}에는 ${changes.join(' ')}`);
  }

  const stableAcrossAllMonths = firstFriends.filter((name) => trend.every((item) => Object.prototype.hasOwnProperty.call(item.friendCategories || {}, name)));
  if (stableAcrossAllMonths.length) {
    sentences.push(`전체 기간을 통틀어 ${formatNames(stableAcrossAllMonths)} 친구와의 연결은 계속 확인되어, 비교적 안정적으로 유지되는 관계로 볼 수 있습니다`);
  }

  return `${sentences.join('. ')}.`;
}
