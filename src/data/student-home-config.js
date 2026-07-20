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
];

export const STUDENT_HOME_MODULE_IDS = STUDENT_HOME_MODULES.map((module) => module.id);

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
