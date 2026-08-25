import {
  classSettingsDocId,
  normalizeHiddenModules,
  normalizeStudentHomeItems,
  normalizeStudentHomeLinks,
  normalizeStudentHomeQuests,
  resolveEmotionLevel,
  resolveEmotionCurriculumMode,
  resolveEmotionStartLevel,
  EMOTION_CURRICULUM_MODES,
} from './class-settings.js';
import { MAX_LEVEL, getDefaultLevel } from './emotion-catalog.js';

export const CLASS_SETTINGS_COLLECTION = 'classSettings';

function requireFirestore(deps) {
  for (const key of ['db', 'doc', 'getDoc', 'setDoc']) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

export async function fetchClassSettings({ school, grade, class: cls }, deps) {
  const fs = requireFirestore(deps);
  const id = classSettingsDocId(school, grade, cls);
  const ref = fs.doc(fs.db, CLASS_SETTINGS_COLLECTION, id);
  const snap = await fs.getDoc(ref);
  return snap && snap.exists() ? snap.data() : null;
}

export async function fetchClassEmotionLevel(args, deps) {
  const data = await fetchClassSettings(args, deps);
  return resolveEmotionLevel(data, args.grade);
}

export async function fetchClassEmotionInfo(args, deps) {
  const data = await fetchClassSettings(args, deps);
  const level = resolveEmotionLevel(data, args.grade);
  return {
    level,
    promptedSemester: data?.emotionLevelPromptedSemester || null,
    curriculumMode: resolveEmotionCurriculumMode(data),
    startLevel: resolveEmotionStartLevel(data, level),
  };
}

// startLevel: 학급이 감정 학습을 시작하는 단계. 커리큘럼을 처음 켤 때 한 번만 기록하고
// 이후 단계를 올려도 바뀌지 않는다(시작 단계 아래는 영원히 학습 대상이 아님).
export async function saveClassEmotionCurriculumMode({ school, grade, class: cls, mode, startLevel, now }, deps) {
  const fs = requireFirestore(deps);
  const normalizedMode = Object.values(EMOTION_CURRICULUM_MODES).includes(mode)
    ? mode
    : EMOTION_CURRICULUM_MODES.LEGACY;
  const id = classSettingsDocId(school, grade, cls);
  const ref = fs.doc(fs.db, CLASS_SETTINGS_COLLECTION, id);
  await fs.setDoc(ref, {
    school,
    grade,
    class: cls,
    emotionCurriculumMode: normalizedMode,
    ...(Number.isFinite(parseInt(startLevel, 10))
      ? { emotionStartLevel: Math.max(1, parseInt(startLevel, 10)) }
      : {}),
    updatedAt: now || new Date().toISOString(),
  }, { merge: true });
  return normalizedMode;
}

export async function saveEmotionLevelPrompted({ school, grade, class: cls, semesterKey, now }, deps) {
  const fs = requireFirestore(deps);
  const id = classSettingsDocId(school, grade, cls);
  const ref = fs.doc(fs.db, CLASS_SETTINGS_COLLECTION, id);
  await fs.setDoc(ref, {
    school,
    grade,
    class: cls,
    emotionLevelPromptedSemester: semesterKey,
    updatedAt: now || new Date().toISOString(),
  }, { merge: true });
}

export async function fetchClassHiddenModules(args, deps, allowedIds = []) {
  const data = await fetchClassSettings(args, deps);
  return normalizeHiddenModules(data?.hiddenModules, allowedIds);
}

export async function saveClassHiddenModules({ school, grade, class: cls, hiddenModules, allowedIds = [], now }, deps) {
  const fs = requireFirestore(deps);
  const id = classSettingsDocId(school, grade, cls);
  const ref = fs.doc(fs.db, CLASS_SETTINGS_COLLECTION, id);
  await fs.setDoc(ref, {
    school,
    grade,
    class: cls,
    hiddenModules: normalizeHiddenModules(hiddenModules, allowedIds),
    updatedAt: now || new Date().toISOString(),
  }, { merge: true });
}

export async function fetchClassStudentHomeConfig(args, deps, allowedModuleIds = [], allowedQuestIds = []) {
  const data = await fetchClassSettings(args, deps);
  const links = normalizeStudentHomeLinks(data?.studentHomeLinks);
  return {
    links,
    items: normalizeStudentHomeItems(data?.studentHomeItems, allowedModuleIds, links),
    // null = 교사가 오늘의 미션을 한 번도 저장하지 않음 → 학생 화면은 기본 전체 노출.
    quests: normalizeStudentHomeQuests(data?.studentHomeQuests, allowedQuestIds),
  };
}

export async function saveClassStudentHomeConfig({
  school, grade, class: cls, links, items, quests, allowedModuleIds = [], allowedQuestIds = [], now,
}, deps) {
  const fs = requireFirestore(deps);
  const normalizedLinks = normalizeStudentHomeLinks(links);
  const normalizedItems = normalizeStudentHomeItems(items, allowedModuleIds, normalizedLinks);
  const normalizedQuests = normalizeStudentHomeQuests(quests, allowedQuestIds);
  const id = classSettingsDocId(school, grade, cls);
  const ref = fs.doc(fs.db, CLASS_SETTINGS_COLLECTION, id);
  await fs.setDoc(ref, {
    school,
    grade,
    class: cls,
    studentHomeLinks: normalizedLinks,
    studentHomeItems: normalizedItems,
    // quests를 안 넘긴 호출자는 기존 저장값을 건드리지 않는다(merge라 키를 빼면 유지된다).
    ...(normalizedQuests ? { studentHomeQuests: normalizedQuests } : {}),
    updatedAt: now || new Date().toISOString(),
  }, { merge: true });
  return { links: normalizedLinks, items: normalizedItems, quests: normalizedQuests };
}

export async function saveClassEmotionLevel({ school, grade, class: cls, level, now }, deps) {
  const fs = requireFirestore(deps);
  const id = classSettingsDocId(school, grade, cls);
  const ref = fs.doc(fs.db, CLASS_SETTINGS_COLLECTION, id);
  let nextLevel = parseInt(level, 10);
  if (!Number.isFinite(nextLevel) || nextLevel < 1) nextLevel = getDefaultLevel(grade);
  if (nextLevel > MAX_LEVEL) nextLevel = MAX_LEVEL;
  await fs.setDoc(ref, {
    school,
    grade,
    class: cls,
    emotionLevel: nextLevel,
    updatedAt: now || new Date().toISOString(),
  }, { merge: true });
  return nextLevel;
}
