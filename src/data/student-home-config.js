import { testCollections } from './collections.js';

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
        icon: '🔗',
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
