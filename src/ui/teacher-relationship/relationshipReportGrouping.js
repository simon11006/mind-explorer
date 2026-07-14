// "나를 선택한 친구"(facts.incoming, relationship-classic.js rtrComputeIncoming의 반환값)는
// 학생 하나가 여러 카테고리로 나를 선택하면 항목이 그만큼 반복된다(예: 60개 항목이 실제로는
// 학생 15명). 학생별로 묶어 선택 횟수 내림차순으로 정렬한다 — 나열형 목록의 가독성 문제를
// 데이터 단계에서 해결한다.
export function groupIncomingByStudent(incoming) {
  const byName = new Map();
  (incoming || []).forEach((item) => {
    const key = item.fromName;
    if (!byName.has(key)) byName.set(key, { name: key, categories: [] });
    byName.get(key).categories.push(item.category);
  });
  return Array.from(byName.values())
    .map((entry) => ({ ...entry, count: entry.categories.length }))
    .sort((a, b) => b.count - a.count);
}

// 카테고리 태그 색상 — dataviz 팔레트(teal/amber/blue/purple/coral)의 50/900 stop 재사용,
// 새 색을 발명하지 않는다. relationship-classic.js의 RTR_CATEGORY_LABELS와 짝을 이룬다.
const CATEGORY_TAG_COLORS = {
  '신뢰': { bg: '#E1F5EE', text: '#085041' },
  '놀이': { bg: '#FAEEDA', text: '#633806' },
  '지지': { bg: '#E6F1FB', text: '#0C447C' },
  '리더십': { bg: '#EEEDFE', text: '#3C3489' },
  '학업': { bg: '#FAECE7', text: '#4A1B0C' },
};
const FALLBACK_TAG_COLOR = { bg: '#F1EFE8', text: '#444441' };

export function categoryTagColor(label) {
  return CATEGORY_TAG_COLORS[label] || FALLBACK_TAG_COLOR;
}
