// 학급 감정 단계 Firestore 읽기/쓰기 (클래식 스크립트).
// 순수 로직은 window.MaumData(classSettingsDocId/resolveEmotionLevel/getEmotionDefaultLevel)에서,
// Firestore 접근은 window.doc/getDoc/setDoc(클래식 노출)로 한다.
// 학생 대시보드(감정 학습하기/나침반)와 교사 단계 화면이 공용으로 사용.

(function () {
  'use strict';

  function firestoreDeps() {
    return {
      db: window.db,
      doc: window.doc,
      getDoc: window.getDoc,
      setDoc: window.setDoc
    };
  }

  // 학급의 현재 감정 단계(1~8) 조회. 실패/미설정 시 학년 기본값.
  async function getClassEmotionLevel(school, grade, cls) {
    const md = window.MaumData;
    try {
      if (md && typeof md.fetchClassEmotionLevel === 'function') {
        return await md.fetchClassEmotionLevel({ school: school, grade: grade, class: cls }, firestoreDeps());
      }
      const id = md.classSettingsDocId(school, grade, cls);
      const ref = window.doc(window.db, 'classSettings', id);
      const snap = await window.getDoc(ref);
      const data = snap && snap.exists() ? snap.data() : null;
      return md.resolveEmotionLevel(data, grade);
    } catch (e) {
      console.warn('학급 감정 단계 조회 실패, 기본값 사용:', e);
      return md && md.getEmotionDefaultLevel ? md.getEmotionDefaultLevel(grade) : 1;
    }
  }
  window.getClassEmotionLevel = getClassEmotionLevel;

  // 학급 감정 단계 + 부가정보(학기 진급 제안 여부) 조회. 실패 시 학년 기본값/플래그 없음.
  async function getClassEmotionInfo(school, grade, cls) {
    const md = window.MaumData;
    try {
      if (md && typeof md.fetchClassEmotionInfo === 'function') {
        return await md.fetchClassEmotionInfo({ school: school, grade: grade, class: cls }, firestoreDeps());
      }
      const id = md.classSettingsDocId(school, grade, cls);
      const ref = window.doc(window.db, 'classSettings', id);
      const snap = await window.getDoc(ref);
      const data = snap && snap.exists() ? snap.data() : null;
      return {
        level: md.resolveEmotionLevel(data, grade),
        promptedSemester: (data && data.emotionLevelPromptedSemester) || null,
      };
    } catch (e) {
      console.warn('학급 감정 정보 조회 실패, 기본값 사용:', e);
      const lvl = md && md.getEmotionDefaultLevel ? md.getEmotionDefaultLevel(grade) : 1;
      return { level: lvl, promptedSemester: null };
    }
  }
  window.getClassEmotionInfo = getClassEmotionInfo;

  // 이번 학기 진급 제안을 이미 보여줬음을 기록(같은 학기 반복 제안 방지).
  async function markEmotionLevelPrompted(school, grade, cls, semesterKey) {
    const md = window.MaumData;
    if (md && typeof md.saveEmotionLevelPrompted === 'function') {
      return await md.saveEmotionLevelPrompted({
        school: school,
        grade: grade,
        class: cls,
        semesterKey: semesterKey
      }, firestoreDeps());
    }
    const id = md.classSettingsDocId(school, grade, cls);
    const ref = window.doc(window.db, 'classSettings', id);
    await window.setDoc(ref, {
      school: school,
      grade: grade,
      class: cls,
      emotionLevelPromptedSemester: semesterKey,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  }
  window.markEmotionLevelPrompted = markEmotionLevelPrompted;

  function getStudentModuleIds() {
    const md = window.MaumData;
    const ids = (md && Array.isArray(md.testCollections))
      ? md.testCollections.map(c => c && c.id).filter(Boolean)
      : [];
    ids.push('emotion-learning');
    return ids;
  }

  function normalizeHiddenModulesForClass(hiddenModules) {
    const md = window.MaumData;
    const allowed = getStudentModuleIds();
    if (md && typeof md.normalizeHiddenModules === 'function') {
      return md.normalizeHiddenModules(hiddenModules, allowed);
    }
    return Array.isArray(hiddenModules) ? hiddenModules.filter(id => allowed.indexOf(id) !== -1) : [];
  }

  // 학급에서 학생에게 숨길 모듈 id 목록 조회(기본: 빈 배열 = 전체 노출).
  async function getClassHiddenModules(school, grade, cls) {
    const md = window.MaumData;
    try {
      const allowed = getStudentModuleIds();
      if (md && typeof md.fetchClassHiddenModules === 'function') {
        return await md.fetchClassHiddenModules({
          school: school,
          grade: grade,
          class: cls
        }, firestoreDeps(), allowed);
      }
      const id = md.classSettingsDocId(school, grade, cls);
      const ref = window.doc(window.db, 'classSettings', id);
      const snap = await window.getDoc(ref);
      const data = snap && snap.exists() ? snap.data() : null;
      return normalizeHiddenModulesForClass(data && data.hiddenModules);
    } catch (e) {
      console.warn('학급 숨김 모듈 조회 실패, 전체 노출로 처리:', e);
      return [];
    }
  }
  window.getClassHiddenModules = getClassHiddenModules;

  // 학급 숨김 모듈 목록 저장(교사용).
  async function setClassHiddenModules(school, grade, cls, hiddenModules) {
    const md = window.MaumData;
    const allowed = getStudentModuleIds();
    if (md && typeof md.saveClassHiddenModules === 'function') {
      return await md.saveClassHiddenModules({
        school: school,
        grade: grade,
        class: cls,
        hiddenModules: hiddenModules,
        allowedIds: allowed
      }, firestoreDeps());
    }
    const id = md.classSettingsDocId(school, grade, cls);
    const ref = window.doc(window.db, 'classSettings', id);
    await window.setDoc(ref, {
      school: school,
      grade: grade,
      class: cls,
      hiddenModules: normalizeHiddenModulesForClass(hiddenModules),
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  }
  window.setClassHiddenModules = setClassHiddenModules;

  // 학급 감정 단계 저장(교사용). 1~8로 보정.
  async function setClassEmotionLevel(school, grade, cls, level) {
    const md = window.MaumData;
    if (md && typeof md.saveClassEmotionLevel === 'function') {
      return await md.saveClassEmotionLevel({
        school: school,
        grade: grade,
        class: cls,
        level: level
      }, firestoreDeps());
    }
    const max = (md && md.emotionMaxLevel) || 8;
    let lvl = parseInt(level, 10);
    if (!Number.isFinite(lvl) || lvl < 1) lvl = 1;
    if (lvl > max) lvl = max;

    const id = md.classSettingsDocId(school, grade, cls);
    const ref = window.doc(window.db, 'classSettings', id);
    await window.setDoc(ref, {
      school: school,
      grade: grade,
      class: cls,
      emotionLevel: lvl,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
    return lvl;
  }
  window.setClassEmotionLevel = setClassEmotionLevel;
})();
