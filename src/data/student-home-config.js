import { testCollections } from './collections.js';
import { normalizeStudentHomeSiteIcon } from './class-settings.js';

// 'custom'(아이콘 직접 추가)은 프리셋 아이콘이 아니라 "추가하기" 동작이라, 다른 사이트 아이콘
// 프리셋과 헷갈리지 않도록 목록의 맨 끝에 둔다(UI에서도 점선 테두리로 시각적으로 구분).
export const STUDENT_HOME_SITE_ICONS = Object.freeze([
  { id: 'auto', label: '사이트 아이콘 자동', className: 'bx bx-globe-alt' },
  { id: 'link', label: '링크', className: 'bx bx-link' },
  { id: 'book', label: '책과 학습', className: 'bx bx-book-open' },
  { id: 'search', label: '검색', className: 'bx bx-search-alt-2' },
  { id: 'science', label: '과학', className: 'bx bx-test-tube' },
  { id: 'art', label: '미술', className: 'bx bx-palette' },
  { id: 'school', label: '학교', className: 'bx bx-building-house' },
  { id: 'globe', label: '웹사이트', className: 'bx bx-world' },
  { id: 'video', label: '영상', className: 'bx bx-video' },
  { id: 'music', label: '음악', className: 'bx bx-music' },
  { id: 'calculator', label: '계산', className: 'bx bx-calculator' },
  { id: 'idea', label: '아이디어', className: 'bx bx-bulb' },
  { id: 'nature', label: '자연', className: 'bx bx-leaf' },
  { id: 'game', label: '게임', className: 'bx bx-joystick' },
  { id: 'heart', label: '마음', className: 'bx bx-heart' },
  { id: 'language', label: '언어', className: 'bx bx-font-family' },
  { id: 'sports', label: '운동', className: 'bx bx-football' },
  { id: 'custom', label: '아이콘 직접 추가', className: 'bx bx-plus' },
]);

export function resolveStudentHomeSiteIcon(icon) {
  const normalized = normalizeStudentHomeSiteIcon(icon);
  return STUDENT_HOME_SITE_ICONS.find((item) => item.id === normalized) || STUDENT_HOME_SITE_ICONS[0];
}

export function getStudentHomeFaviconCandidates(url) {
  try {
    const parsed = new URL(url);
    return [
      `${parsed.origin}/favicon.ico`,
      `https://www.google.com/s2/favicons?sz=128&domain_url=${encodeURIComponent(parsed.origin)}`,
    ];
  } catch (_) {
    return [];
  }
}

export const STUDENT_HOME_MODULES = [
  ...testCollections.map((collection) => ({
    id: collection.id,
    title: collection.ui.title,
    description: collection.ui.description,
    icon: collection.ui.icon,
  })),
  {
    id: 'emotion-learning',
    title: '감정 학습하기',
    description: '감정 단어와 표현을 익혀요',
    icon: '📚',
  },
  {
    id: 'emotion-review',
    title: '감정 복습하기',
    description: '배운 감정 중 매일 10개를 다시 살펴봐요',
    icon: '🔁',
    // 교사 화면에서만 보이는 안내(학생 화면에는 description만 나간다).
    teacherNote: '우리 반 단계 학습을 다 마친 학생에게만 보입니다.',
  },
];

/*
 * 학습을 다 마쳐야 보이는 활동(2026-08-26 요청).
 * 3단계 학급인데 3단계 학습을 못 끝낸 학생에게 복습을 띄우면, 배운 적 없는 단어를
 * "복습"하게 된다. 교사는 언제든 활동에 넣어 둘 수 있고, 학생 화면에서만 가려진다.
 */
export const LEARNING_COMPLETE_ONLY_MODULE_IDS = Object.freeze(['emotion-review']);

export function filterStudentHomeItemsByProgress(items, { learningComplete = true } = {}) {
  const list = Array.isArray(items) ? items : [];
  if (learningComplete) return list;
  return list.filter((item) => !LEARNING_COMPLETE_ONLY_MODULE_IDS.includes(item?.moduleId));
}

export const STUDENT_HOME_MODULE_IDS = STUDENT_HOME_MODULES.map((module) => module.id);

/*
 * 오늘의 미션 카탈로그 — 교사가 "학생 화면 구성"에서 넣고 뺄 수 있는 매일 미션 목록.
 * 제목·아이콘의 단일 출처이고(daily-quests.js가 여기서 가져다 쓴다), 완료 판정과
 * 상황별 안내 문구는 daily-quests.js가 만든다.
 * 교사가 한 번도 저장하지 않은 학급은 이 순서 그대로 전부 노출된다(기존 동작 유지).
 */
export const STUDENT_HOME_QUESTS = [
  {
    id: 'emotion-today',
    title: '오늘 마음 기록하기',
    description: '감정나침반으로 지금 기분을 남겨요',
    icon: '🧭',
  },
  {
    id: 'emotion-learning',
    title: '오늘의 감정 단어 배우기',
    description: '새 감정 단어를 익혀요',
    icon: '📚',
  },
  {
    id: 'worry-friends',
    title: '친구들의 고민 살펴보기',
    description: '고민망원경에서 친구들의 이야기를 읽어봐요',
    icon: '👀',
  },
];

export const STUDENT_HOME_QUEST_IDS = STUDENT_HOME_QUESTS.map((quest) => quest.id);

/* 교사 화면 미리보기용 — 저장된 id 순서대로 카탈로그 정보를 붙인다. */
export function materializeStudentHomeQuests(questIds) {
  const byId = new Map(STUDENT_HOME_QUESTS.map((quest) => [quest.id, quest]));
  const source = Array.isArray(questIds) ? questIds : STUDENT_HOME_QUEST_IDS;
  const seen = new Set();
  return source.flatMap((id) => {
    const quest = byId.get(id);
    if (!quest || seen.has(id)) return [];
    seen.add(id);
    return [{ key: `quest:${quest.id}`, type: 'quest', questId: quest.id, ...quest }];
  });
}

export function materializeStudentHomeItems({ items = [], links = [] } = {}) {
  const modulesById = new Map(STUDENT_HOME_MODULES.map((module) => [module.id, module]));
  const linksById = new Map(links.map((link) => [link.id, link]));
  return items.flatMap((item) => {
    if (item.type === 'link') {
      const link = linksById.get(item.linkId);
      return link ? [{
        key: `link:${link.id}`,
        type: 'link',
        icon: normalizeStudentHomeSiteIcon(link.icon),
        customIcon: link.customIcon || '',
        title: link.title,
        url: link.url,
      }] : [];
    }
    const module = modulesById.get(item.moduleId);
    return module ? [{
      key: `module:${module.id}`,
      type: 'module',
      moduleId: module.id,
      icon: module.icon,
      title: module.title,
      description: module.description,
    }] : [];
  });
}
