// 학급 설정(감정 단계 등) 순수 헬퍼. Firestore 접근은 클래식 래퍼(class-emotion-level.js)에서 한다.
import { MAX_LEVEL, getDefaultLevel } from './emotion-catalog.js';

export const EMOTION_CURRICULUM_MODES = Object.freeze({
  LEGACY: 'legacy',
  PREPARING: 'level-one-preparing',
  ACTIVE: 'level-one-active',
});

export function resolveEmotionCurriculumMode(settingData) {
  const mode = settingData?.emotionCurriculumMode;
  return Object.values(EMOTION_CURRICULUM_MODES).includes(mode)
    ? mode
    : EMOTION_CURRICULUM_MODES.LEGACY;
}

/*
 * 학급이 감정 학습을 "시작한 단계". 교사가 4단계부터 시작하면 1~3단계는 배울 필요가 없다
 * (2026-07-27 사용자 확인). 순차 학습 규칙은 이 시작 단계 이후부터만 적용된다 —
 * 시작 단계 아래는 아예 커리큘럼에 없는 것으로 본다.
 * 저장값이 없으면(기존 학급) 현재 단계를 시작 단계로 본다.
 */
export function resolveEmotionStartLevel(settingData, currentLevel) {
  const raw = parseInt(settingData?.emotionStartLevel, 10);
  const current = parseInt(currentLevel, 10);
  const fallback = Number.isFinite(current) && current >= 1 ? current : 1;
  if (!Number.isFinite(raw) || raw < 1) return fallback;
  return Math.min(raw, MAX_LEVEL);
}

// 학급 설정 문서 id: 학교_학년_반 (특수문자 제거 — comprehensive_reports와 동일한 정규화 규칙).
export function classSettingsDocId(school, grade, cls) {
  const san = (v) => String(v == null ? '' : v).replace(/[^a-zA-Z0-9가-힣]/g, '');
  return `${san(school)}_${san(grade)}_${san(cls)}`;
}

// 저장된 설정 + 학년으로 현재 감정 단계 결정. 값 없으면 학년 기본값. 1~MAX_LEVEL로 클램프.
export function resolveEmotionLevel(settingData, grade) {
  const raw = settingData && settingData.emotionLevel;
  const n = parseInt(raw, 10);
  if (Number.isFinite(n) && n >= 1) return Math.min(n, MAX_LEVEL);
  return getDefaultLevel(grade);
}

// 학급별 학생 화면 모듈 숨김 목록 정규화.
// - 미설정/잘못된 값은 빈 배열(전체 표시)
// - 문자열 id만 허용
// - allowedIds가 있으면 실제 학생 모듈 id만 저장
// - 중복은 제거하되 기존 순서는 유지
export function normalizeHiddenModules(hiddenModules, allowedIds = []) {
  if (!Array.isArray(hiddenModules)) return [];
  const allowed = Array.isArray(allowedIds) && allowedIds.length
    ? new Set(allowedIds.map(String))
    : null;
  const seen = new Set();
  const result = [];
  for (const raw of hiddenModules) {
    if (typeof raw !== 'string') continue;
    const id = raw.trim();
    if (!id) continue;
    if (allowed && !allowed.has(id)) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

// 모듈 id 목록에서 숨김 목록을 제외한 표시 대상 계산(기본: 전체 표시).
export function visibleModuleIds(moduleIds, hiddenModules) {
  if (!Array.isArray(moduleIds)) return [];
  const hidden = new Set(normalizeHiddenModules(hiddenModules, moduleIds));
  return moduleIds.filter((id) => !hidden.has(String(id)));
}

export const STUDENT_HOME_SITE_ICON_IDS = Object.freeze([
  'auto', 'link', 'book', 'search', 'science', 'art', 'school', 'globe',
  'video', 'music', 'calculator', 'idea', 'nature', 'game', 'heart', 'language', 'sports', 'custom',
]);

const STUDENT_HOME_CUSTOM_ICON_MAX_LENGTH = 140_000;

export function normalizeStudentHomeCustomIcon(value) {
  if (typeof value !== 'string' || value.length > STUDENT_HOME_CUSTOM_ICON_MAX_LENGTH) return '';
  return /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value) ? value : '';
}

export function normalizeStudentHomeSiteIcon(icon) {
  const value = typeof icon === 'string' ? icon.trim() : '';
  return STUDENT_HOME_SITE_ICON_IDS.includes(value) ? value : 'auto';
}

export function normalizeStudentHomeLinks(links) {
  if (!Array.isArray(links)) return [];
  const seen = new Set();
  return links.flatMap((link) => {
    const id = typeof link?.id === 'string' ? link.id.trim() : '';
    const title = typeof link?.title === 'string' ? link.title.trim() : '';
    const url = typeof link?.url === 'string' ? link.url.trim() : '';
    if (!id || !title || !/^https?:\/\//i.test(url) || seen.has(id)) return [];
    seen.add(id);
    let icon = normalizeStudentHomeSiteIcon(link?.icon);
    const customIcon = normalizeStudentHomeCustomIcon(link?.customIcon);
    if (icon === 'custom' && !customIcon) icon = 'globe';
    return [{
      id,
      title,
      url,
      ...(icon === 'auto' ? {} : { icon }),
      ...(icon === 'custom' ? { customIcon } : {}),
    }];
  });
}

export function normalizeStudentHomeItems(items, allowedModuleIds = [], links = []) {
  if (!Array.isArray(items)) return [];
  const modules = new Set(allowedModuleIds.map(String));
  const linkIds = new Set(normalizeStudentHomeLinks(links).map((link) => link.id));
  const seen = new Set();
  return items.flatMap((item) => {
    const type = item?.type === 'link' ? 'link' : 'module';
    const id = String(type === 'link' ? item?.linkId || '' : item?.moduleId || '').trim();
    const key = `${type}:${id}`;
    if (!id || seen.has(key)) return [];
    if (type === 'module' && !modules.has(id)) return [];
    if (type === 'link' && !linkIds.has(id)) return [];
    seen.add(key);
    return [type === 'link' ? { type, linkId: id } : { type, moduleId: id }];
  });
}

/*
 * 오늘의 미션 구성. 배열이 아니면 null(= 교사가 한 번도 저장하지 않음)을 돌려주고,
 * 그 경우 학생 화면은 기본 미션 전체를 그대로 보여준다. 빈 배열([])은 "교사가 전부 뺐다"는
 * 명시적 상태라 null과 구분해야 한다 — 그래서 [] 를 null로 접지 않는다.
 */
export function normalizeStudentHomeQuests(quests, allowedQuestIds = []) {
  if (!Array.isArray(quests)) return null;
  const allowed = new Set(allowedQuestIds.map(String));
  const seen = new Set();
  return quests.flatMap((quest) => {
    const id = typeof quest === 'string' ? quest.trim() : '';
    if (!id || seen.has(id) || !allowed.has(id)) return [];
    seen.add(id);
    return [id];
  });
}
