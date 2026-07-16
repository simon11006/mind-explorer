import { useCallback, useEffect, useState } from 'react';
import { db, doc, getDoc, setDoc } from '../../app/firebase.js';
import {
  fetchClassStudentHomeConfig,
  saveClassStudentHomeConfig,
} from '../../data/class-settings-repository.js';
import { STUDENT_HOME_MODULE_IDS } from '../../data/student-home-config.js';

const fsDeps = { db, doc, getDoc, setDoc };

export function useStudentHomeComposer(classInfo) {
  const school = classInfo?.school || '';
  const grade = classInfo?.grade ?? '';
  const cls = classInfo?.class ?? '';
  const enabled = Boolean(school && grade !== '' && cls !== '');
  const [state, setState] = useState({ loading: enabled, saving: false, error: '', config: { links: [], items: [] } });

  const refetch = useCallback(async () => {
    if (!enabled) {
      setState({ loading: false, saving: false, error: '', config: { links: [], items: [] } });
      return;
    }
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const config = await fetchClassStudentHomeConfig(
        { school, grade, class: cls }, fsDeps, STUDENT_HOME_MODULE_IDS,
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
        school, grade, class: cls, ...config, allowedModuleIds: STUDENT_HOME_MODULE_IDS,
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
