// 학급 감정 단계 Firestore 읽기/쓰기.
// 파일: src/ui/class-emotion-level-classic/class-emotion-level-classic.js (Phase P: class-emotion-level.js에서 이전, 로직 동일)
// Firestore 접근은 src/data/class-settings-repository.js를 직접 사용.
import { db, doc, getDoc, setDoc } from '../../app/firebase.js';
import { getDefaultLevel } from '../../data/emotion-catalog.js';
import { testCollections } from '../../data/collections.js';
import {
  fetchClassEmotionLevel,
  fetchClassEmotionInfo,
  saveEmotionLevelPrompted,
  fetchClassHiddenModules,
  saveClassHiddenModules,
  saveClassEmotionLevel as saveClassEmotionLevelRepo,
} from '../../data/class-settings-repository.js';

function firestoreDeps() {
  return { db, doc, getDoc, setDoc };
}

function getStudentModuleIds() {
  const ids = Array.isArray(testCollections)
    ? testCollections.map(c => c && c.id).filter(Boolean)
    : [];
  ids.push('emotion-learning');
  return ids;
}

// 학급의 현재 감정 단계(1~8) 조회. 실패/미설정 시 학년 기본값.
async function getClassEmotionLevel(school, grade, cls) {
  try {
    return await fetchClassEmotionLevel({ school, grade, class: cls }, firestoreDeps());
  } catch (e) {
    console.warn('학급 감정 단계 조회 실패, 기본값 사용:', e);
    return getDefaultLevel(grade);
  }
}
window.getClassEmotionLevel = getClassEmotionLevel;

// 학급 감정 단계 + 부가정보(학기 진급 제안 여부) 조회. 실패 시 학년 기본값/플래그 없음.
async function getClassEmotionInfo(school, grade, cls) {
  try {
    return await fetchClassEmotionInfo({ school, grade, class: cls }, firestoreDeps());
  } catch (e) {
    console.warn('학급 감정 정보 조회 실패, 기본값 사용:', e);
    return { level: getDefaultLevel(grade), promptedSemester: null };
  }
}
window.getClassEmotionInfo = getClassEmotionInfo;

// 이번 학기 진급 제안을 이미 보여줬음을 기록(같은 학기 반복 제안 방지).
async function markEmotionLevelPrompted(school, grade, cls, semesterKey) {
  return saveEmotionLevelPrompted({ school, grade, class: cls, semesterKey }, firestoreDeps());
}
window.markEmotionLevelPrompted = markEmotionLevelPrompted;

// 학급에서 학생에게 숨길 모듈 id 목록 조회(기본: 빈 배열 = 전체 노출).
async function getClassHiddenModules(school, grade, cls) {
  try {
    return await fetchClassHiddenModules(
      { school, grade, class: cls },
      firestoreDeps(),
      getStudentModuleIds()
    );
  } catch (e) {
    console.warn('학급 숨김 모듈 조회 실패, 전체 노출로 처리:', e);
    return [];
  }
}
window.getClassHiddenModules = getClassHiddenModules;

// 학급 숨김 모듈 목록 저장(교사용).
async function setClassHiddenModules(school, grade, cls, hiddenModules) {
  return saveClassHiddenModules(
    { school, grade, class: cls, hiddenModules, allowedIds: getStudentModuleIds() },
    firestoreDeps()
  );
}
window.setClassHiddenModules = setClassHiddenModules;

// 학급 감정 단계 저장(교사용). 1~8로 보정.
async function setClassEmotionLevel(school, grade, cls, level) {
  return saveClassEmotionLevelRepo({ school, grade, class: cls, level }, firestoreDeps());
}
window.setClassEmotionLevel = setClassEmotionLevel;
