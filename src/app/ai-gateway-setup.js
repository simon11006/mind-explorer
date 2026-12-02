// 앱의 fetch를 AI 공용 코드로 감싼다. AI를 쓰는 코드보다 먼저 실행되어야 한다(main.js 순서 참고).
// 체험 모드에서는 관리자 키를 브라우저로 전달하지 않고 체험 전용 서버를 통해 실제 AI를 쓴다.
import {
  collection, db, doc, getDoc, getDocs, isDemoFirestore, query, setDoc, updateDoc, where,
} from './firebase.js';
import {
  createAiAccessResolver, fetchTeacherAiState, resolveAiAccess, saveTeacherAiConsent, withdrawTeacherAiConsent,
} from '../data/ai-access-repository.js';
import { createAiModelLoader, fetchAiModels, saveAiModels } from '../data/ai-models-repository.js';
import {
  fetchSharedAiSettings, loadAiClasses, saveSharedAiClasses, saveSharedAiConsent, saveSharedAiKey,
  withdrawSharedAiConsent,
} from '../data/shared-ai-key-repository.js';
import { createAiFetch, testAiConnection } from '../services/ai-gateway.js';
import { createDemoAiFetch } from './demo/demo-live-ai.js';

const deps = { collection, db, doc, getDoc, getDocs, query, setDoc, updateDoc, where };
const baseFetch = window.fetch.bind(window);
const modelLoader = createAiModelLoader({ load: () => fetchAiModels(deps) });

// 교사가 학생 결과를 볼 때 AppState의 사용자는 잠시 학생으로 바뀌므로, 실제 로그인 정보를 본다.
export function readLoggedInUser() {
  try {
    return JSON.parse(window.localStorage.getItem('currentUser') || 'null');
  } catch (_error) {
    return null;
  }
}

const accessResolver = createAiAccessResolver({
  load: (user) => resolveAiAccess(user, deps),
  getUser: readLoggedInUser,
});

// 교사에게만 이유를 알린다. 여러 요청이 한꺼번에 막혀도 1분에 한 번만 알린다.
let lastNoticeAt = 0;
function notifyBlocked(message) {
  const user = readLoggedInUser();
  if (!(user?.isTeacher || user?.isAdmin) || Date.now() - lastNoticeAt < 60 * 1000) return;
  lastNoticeAt = Date.now();
  window.showNotification?.(message, 'warning');
}

window.fetch = isDemoFirestore ? createDemoAiFetch({ fetchImpl: baseFetch }) : createAiFetch({
  fetchImpl: baseFetch,
  getModels: modelLoader.get,
  getAccess: accessResolver.resolve,
  onBlocked: notifyBlocked,
});

// 설정을 바꾼 뒤에는 기억한 결과를 지워 바로 적용한다.
const thenClear = (save) => async (...args) => {
  const result = await save(...args);
  accessResolver.clear();
  return result;
};

export const clearAiAccess = accessResolver.clear;
export const loadTeacherAiState = () => fetchTeacherAiState(readLoggedInUser(), deps);
export const agreeTeacherAi = thenClear(() => saveTeacherAiConsent(readLoggedInUser()?.id, deps));
export const withdrawTeacherAi = thenClear(() => withdrawTeacherAiConsent(readLoggedInUser()?.id, deps));

export const loadSharedAiSettings = () => fetchSharedAiSettings(deps);
export const loadAiClassList = () => loadAiClasses(deps);
export const agreeSharedAi = thenClear(() => saveSharedAiConsent(deps));
export const withdrawSharedAi = thenClear(() => withdrawSharedAiConsent(deps));
export const saveSharedKey = thenClear((apiKey) => saveSharedAiKey(apiKey, deps));
export const saveSharedClasses = thenClear((classes) => saveSharedAiClasses(classes, deps));

export const loadSavedAiModels = () => fetchAiModels(deps);

export async function saveAiModelSettings(models) {
  const saved = await saveAiModels(models, deps);
  modelLoader.set(saved);
  return saved;
}

// models를 넘기지 않으면 관리자가 저장한 모델로 확인한다.
export async function testAiKey(apiKey, models) {
  return testAiConnection({ apiKey, models: models || await modelLoader.get(), fetchImpl: baseFetch });
}
