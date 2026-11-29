/*
 * 로그인한 사용자가 AI를 쓸 수 있는지와 어떤 키를 쓸지 정한다.
 *  1) 교사가 AI 사용에 동의하지 않았으면 교사와 학생 모두 쓸 수 없다.
 *  2) 교사가 저장한 키가 있으면 그 키를 먼저 쓴다(관리자가 연결한 학급도 같다).
 *  3) 없으면 관리자가 연결한 학급만 관리자 키를 쓴다.
 *  4) 둘 다 없으면 쓸 수 없다. 교사가 키를 입력해야 한다.
 */
import { isUsableApiKey } from '../services/ai-gateway.js';
import { FALLBACK_GEMINI_API_KEY } from '../services/default-ai-key.js';
import { createAiConsent, isAiConsentValid } from './ai-consent.js';
import { aiClassKey, fetchSharedAiSettings, findSharedAiKey } from './shared-ai-key-repository.js';

const blocked = (status) => ({ status, apiKey: '' });
const ready = (apiKey) => ({ status: 'ready', apiKey });

// 예전 기본 키는 폐기되어 교사의 키로 보지 않는다.
function ownKeyOf(teacher) {
  return isUsableApiKey(teacher.apiKey) && teacher.apiKey.trim() !== FALLBACK_GEMINI_API_KEY ? teacher.apiKey.trim() : '';
}

async function queryTeachers(conditions, deps) {
  const snapshot = await deps.getDocs(deps.query(
    deps.collection(deps.db, 'teachers'),
    ...conditions.map(([field, value]) => deps.where(field, '==', value)),
  ));
  return snapshot.docs.map((docSnap) => ({ ref: docSnap.ref, data: docSnap.data() }));
}

async function findTeacher(teacherId, deps) {
  if (!teacherId) return null;
  return (await queryTeachers([['id', teacherId]], deps))[0] || null;
}

// 학년·반은 숫자와 문자열이 섞여 있어 두 형태를 모두 찾는다.
async function findClassTeachers(place, deps) {
  if (!aiClassKey(place)) return [];
  const variants = (value) => {
    const text = String(value).trim();
    return /^\d+$/.test(text) ? [text, Number(text)] : [text];
  };
  const school = String(place.school).trim();
  const results = await Promise.all(variants(place.grade).flatMap((grade) => (
    variants(place.class).map((cls) => queryTeachers([['school', school], ['grade', grade], ['class', cls]], deps))
  )));
  return results.flat().sort((a, b) => String(a.data.id).localeCompare(String(b.data.id)));
}

export async function resolveAiAccess(user, deps) {
  if (!user?.id) return blocked('no-user');
  if (user.isAdmin) {
    const { apiKey, consented } = await fetchSharedAiSettings(deps);
    if (!consented) return blocked('no-consent');
    return apiKey ? ready(apiKey) : blocked('no-key');
  }

  const teachers = user.isTeacher
    ? [await findTeacher(user.id, deps)].filter(Boolean)
    : await findClassTeachers(user, deps);
  const agreed = teachers.filter(({ data }) => isAiConsentValid(data.aiConsent, data));
  if (agreed.length === 0) return blocked('no-consent');

  const ownKey = agreed.map(({ data }) => ownKeyOf(data)).find(Boolean);
  if (ownKey) return ready(ownKey);
  const sharedKey = await findSharedAiKey(agreed[0].data, deps);
  return sharedKey ? ready(sharedKey) : blocked('no-key');
}

// 교사 화면에 보여 줄 상태. 키 자체는 돌려주지 않는다.
export async function fetchTeacherAiState(user, deps) {
  const teacher = await findTeacher(user?.id, deps);
  if (!teacher) throw new Error('교사 정보를 찾을 수 없습니다.');
  return {
    hasOwnKey: ownKeyOf(teacher.data) !== '',
    connected: (await findSharedAiKey(teacher.data, deps)) !== '',
    consented: isAiConsentValid(teacher.data.aiConsent, teacher.data),
  };
}

async function updateTeacherConsent(teacherId, buildConsent, deps) {
  const teacher = await findTeacher(teacherId, deps);
  if (!teacher) throw new Error('교사 정보를 찾을 수 없습니다.');
  await deps.updateDoc(teacher.ref, { aiConsent: buildConsent(teacher.data) });
}

export async function saveTeacherAiConsent(teacherId, deps) {
  await updateTeacherConsent(teacherId, (teacher) => createAiConsent(teacher), deps);
}

// 언제 동의하고 철회했는지 알 수 있도록 기록은 남긴다.
export async function withdrawTeacherAiConsent(teacherId, deps) {
  await updateTeacherConsent(teacherId, (teacher) => ({
    ...teacher.aiConsent, withdrawnAt: new Date().toISOString(),
  }), deps);
}

// AI를 쓸 때마다 DB를 읽지 않도록 잠시 기억한다. 사용자나 설정이 바뀌면 이전 결과를 쓰지 않는다.
export function createAiAccessResolver({ load, getUser, now = Date.now, ttl = 5 * 60 * 1000 }) {
  let saved = null; // { id, access, loadedAt }
  let pending = null; // { id, promise }

  const idOf = (user) => (user?.id
    ? JSON.stringify([user.id, Boolean(user.isAdmin), Boolean(user.isTeacher), aiClassKey(user)])
    : null);

  async function resolve() {
    const user = getUser();
    const id = idOf(user);
    if (!id) return blocked('no-user');
    if (saved?.id === id && now() - saved.loadedAt < ttl) return saved.access;
    if (pending?.id === id) return pending.promise;

    const request = { id };
    const run = async () => {
      try {
        const access = await load(user);
        if (idOf(getUser()) !== id) return blocked('no-user');
        if (pending !== request) return resolve(); // 확인하는 동안 설정이 바뀌었다.
        saved = { id, access, loadedAt: now() };
        return access;
      } catch (error) {
        // 동의했는지 알 수 없을 때는 학생 정보를 보내지 않는다.
        console.warn('AI 사용 동의와 키를 확인하지 못했습니다:', error);
        return blocked('error');
      } finally {
        if (pending === request) pending = null;
      }
    };
    pending = request;
    request.promise = run();
    return request.promise;
  }

  return {
    resolve,
    clear() {
      saved = null;
      pending = null;
    },
  };
}
