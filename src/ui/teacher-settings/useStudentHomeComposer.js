import { useCallback, useEffect, useState } from 'react';
import { db, doc, getDoc, setDoc } from '../../app/firebase.js';
import {
  fetchClassStudentHomeConfig,
  saveClassStudentHomeConfig,
} from '../../data/class-settings-repository.js';
import { STUDENT_HOME_MODULE_IDS, STUDENT_HOME_QUEST_IDS } from '../../data/student-home-config.js';

const fsDeps = { db, doc, getDoc, setDoc };

// quests가 null이면 아직 저장 전이라는 뜻 — 편집 화면에서는 기본 전체를 올려놓고 시작한다.
const EMPTY_CONFIG = { links: [], items: [], quests: null };

export function useStudentHomeComposer(classInfo) {
  const school = classInfo?.school || '';
  const grade = classInfo?.grade ?? '';
  const cls = classInfo?.class ?? '';
  const enabled = Boolean(school && grade !== '' && cls !== '');
  const [state, setState] = useState({ loading: enabled, saving: false, error: '', config: EMPTY_CONFIG });

  const refetch = useCallback(async () => {
    if (!enabled) {
      setState({ loading: false, saving: false, error: '', config: EMPTY_CONFIG });
      return;
    }
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const config = await fetchClassStudentHomeConfig(
        { school, grade, class: cls }, fsDeps, STUDENT_HOME_MODULE_IDS, STUDENT_HOME_QUEST_IDS,
      );
      setState({ loading: false, saving: false, error: '', config });
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: error.message || '학생 화면 설정을 불러오지 못했습니다.' }));
    }
  }, [enabled, school, grade, cls]);

  useEffect(() => { refetch(); }, [refetch]);

  const save = useCallback(async (config) => {
    if (!enabled) return null;
    setState((current) => ({ ...current, saving: true, error: '' }));
    try {
      const saved = await saveClassStudentHomeConfig({
        school,
        grade,
        class: cls,
        ...config,
        allowedModuleIds: STUDENT_HOME_MODULE_IDS,
        allowedQuestIds: STUDENT_HOME_QUEST_IDS,
      }, fsDeps);
      setState({ loading: false, saving: false, error: '', config: saved });
      return saved;
    } catch (error) {
      setState((current) => ({ ...current, saving: false, error: error.message || '학생 화면 설정을 저장하지 못했습니다.' }));
      throw error;
    }
  }, [enabled, school, grade, cls]);

  return { ...state, enabled, refetch, save };
}
