import {
  classSettingsDocId,
  normalizeHiddenModules,
  normalizeStudentHomeItems,
  normalizeStudentHomeLinks,
  resolveEmotionLevel,
  resolveEmotionCurriculumMode,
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
  return {
    level: resolveEmotionLevel(data, args.grade),
    promptedSemester: data?.emotionLevelPromptedSemester || null,
    curriculumMode: resolveEmotionCurriculumMode(data),
  };
}

export async function saveClassEmotionCurriculumMode({ school, grade, class: cls, mode, now }, deps) {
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

export async function fetchClassStudentHomeConfig(args, deps, allowedModuleIds = []) {
  const data = await fetchClassSettings(args, deps);
  const links = normalizeStudentHomeLinks(data?.studentHomeLinks);
  return {
    links,
    items: normalizeStudentHomeItems(data?.studentHomeItems, allowedModuleIds, links),
  };
}

export async function saveClassStudentHomeConfig({
  school, grade, class: cls, links, items, allowedModuleIds = [], now,
}, deps) {
  const fs = requireFirestore(deps);
  const normalizedLinks = normalizeStudentHomeLinks(links);
  const normalizedItems = normalizeStudentHomeItems(items, allowedModuleIds, normalizedLinks);
  const id = classSettingsDocId(school, grade, cls);
  const ref = fs.doc(fs.db, CLASS_SETTINGS_COLLECTION, id);
  await fs.setDoc(ref, {
    school,
    grade,
    class: cls,
    studentHomeLinks: normalizedLinks,
    studentHomeItems: normalizedItems,
    updatedAt: now || new Date().toISOString(),
  }, { merge: true });
  return { links: normalizedLinks, items: normalizedItems };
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
