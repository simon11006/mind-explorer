// 관리자 API 키와, 교사 키가 없을 때 그 키를 자동으로 쓸 학급.
// 키와 학급 목록을 다른 문서에 저장한다. 앱은 학급 목록을 먼저 보고, 선택된 학급일 때만 키를 읽는다.
import { isUsableApiKey } from '../services/ai-gateway.js';
import { createAiConsent, isAiConsentValid } from './ai-consent.js';

const normalize = (value) => String(value ?? '').trim();

function toClass(info) {
  return { school: normalize(info?.school), grade: normalize(info?.grade), class: normalize(info?.class) };
}

// 학급을 구분하는 값. 학교·학년·반 중 하나라도 없으면 null.
export function aiClassKey(info) {
  const { school, grade, class: cls } = toClass(info);
  return school && grade && cls ? JSON.stringify([school, grade, cls]) : null;
}

function cleanClasses(classes) {
  const found = new Map();
  (Array.isArray(classes) ? classes : []).forEach((item) => {
    const key = aiClassKey(item);
    if (key) found.set(key, toClass(item));
  });
  return [...found.values()];
}

const keyRef = (deps) => deps.doc(deps.db, 'system', 'aiSharedKey');
const classesRef = (deps) => deps.doc(deps.db, 'system', 'aiSharedClasses');

async function readClasses(deps) {
  const snapshot = await deps.getDoc(classesRef(deps));
  return snapshot.exists() ? cleanClasses(snapshot.data().classes) : [];
}

async function readKeySettings(deps) {
  const snapshot = await deps.getDoc(keyRef(deps));
  const { apiKey, consent } = snapshot.exists() ? snapshot.data() : {};
  return { apiKey: isUsableApiKey(apiKey) ? apiKey.trim() : '', consented: isAiConsentValid(consent) };
}

export async function fetchSharedAiSettings(deps) {
  const [settings, classes] = await Promise.all([readKeySettings(deps), readClasses(deps)]);
  return { ...settings, classes };
}

export async function saveSharedAiConsent(deps) {
  await deps.setDoc(keyRef(deps), { consent: createAiConsent() }, { merge: true });
}

// 철회하면 관리자와, 관리자 키를 쓰던 학급이 AI를 쓸 수 없다. 기록은 남긴다.
export async function withdrawSharedAiConsent(deps) {
  await deps.setDoc(keyRef(deps), { consent: { withdrawnAt: new Date().toISOString() } }, { merge: true });
}

export async function saveSharedAiKey(apiKey, deps) {
  const key = normalize(apiKey);
  if (key && !isUsableApiKey(key)) throw new Error('API 키는 한 개만, 띄어쓰기 없이 입력해주세요.');
  if (key && !(await readKeySettings(deps)).consented) throw new Error('먼저 AI 사용에 동의해주세요.');
  await deps.setDoc(keyRef(deps), { apiKey: key, updatedAt: new Date().toISOString() }, { merge: true });
}

export async function saveSharedAiClasses(classes, deps) {
  const next = cleanClasses(classes);
  await deps.setDoc(classesRef(deps), { classes: next, updatedAt: new Date().toISOString() });
  return next;
}

// 이 학급에 연결된 관리자 키. 연결되지 않았거나 관리자가 동의하지 않았으면 빈 글자.
export async function findSharedAiKey(place, deps) {
  const key = aiClassKey(place);
  if (!key) return '';
  const classes = await readClasses(deps);
  if (!classes.some((item) => aiClassKey(item) === key)) return '';
  const { apiKey, consented } = await readKeySettings(deps);
  return consented ? apiKey : '';
}

// 교사나 학생이 있는 학급. 비밀번호 같은 다른 정보는 돌려주지 않는다.
export async function loadAiClasses(deps) {
  const readAll = async (name) => (await deps.getDocs(deps.collection(deps.db, name))).docs.map((item) => item.data());
  const [teachers, students] = await Promise.all([readAll('teachers'), readAll('students')]);

  const found = new Map();
  const add = (info) => {
    const key = aiClassKey(info);
    if (!key) return null;
    if (!found.has(key)) found.set(key, { ...toClass(info), teachers: [], studentCount: 0 });
    return found.get(key);
  };
  teachers.filter(({ id }) => id !== 'admin').forEach((teacher) => {
    const item = add(teacher);
    if (item && teacher.name) item.teachers.push(teacher.name);
  });
  students.forEach((student) => {
    const item = add(student);
    if (item) item.studentCount += 1;
  });
  return [...found.values()].sort(compareAiClasses);
}

export function compareAiClasses(a, b) {
  return ['school', 'grade', 'class']
    .map((field) => a[field].localeCompare(b[field], 'ko', { numeric: true }))
    .find((result) => result !== 0) || 0;
}

// 학교 이름이 바뀌면 연결을 옮기고, 삭제하면(to가 null) 지운다. 학교 기록과 함께 저장할 내용을 돌려준다.
export async function planSharedClassChange(from, to, deps) {
  const classes = await readClasses(deps);
  if (!classes.some(({ school }) => school === from)) return [];
  const next = to
    ? classes.map((item) => (item.school === from ? { ...item, school: to } : item))
    : classes.filter(({ school }) => school !== from);
  return [{ kind: 'update', ref: classesRef(deps), data: { classes: cleanClasses(next) } }];
}
