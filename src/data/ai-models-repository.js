// 관리자가 정한 AI 모델(system/aiModels). 교사와 학생은 읽기만 하고 바꿀 수 없는 화면을 쓴다.
// 관리자 비밀번호가 있는 system/admin과 섞이지 않도록 다른 문서에 저장한다.
import { AI_MODEL_CATALOG } from './ai-model-catalog.js';

// 관리자가 저장한 적이 없으면 목록에서 가장 저렴한 첫 번째 모델을 쓴다.
export const DEFAULT_AI_MODELS = Object.freeze(Object.fromEntries(
  Object.entries(AI_MODEL_CATALOG).map(([provider, { models }]) => [provider, models[0].id]),
));

const PROVIDERS = Object.keys(DEFAULT_AI_MODELS);

// 모델 이름은 요청 주소에 들어가므로 주소를 바꿀 수 있는 글자는 받지 않는다.
export function isValidModelName(name) {
  return typeof name === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/.test(name);
}

function modelsRef(deps) {
  return deps.doc(deps.db, 'system', 'aiModels');
}

export async function fetchAiModels(deps) {
  const snapshot = await deps.getDoc(modelsRef(deps));
  const saved = snapshot.exists() ? snapshot.data() : {};
  return Object.fromEntries(PROVIDERS.map((provider) => (
    [provider, isValidModelName(saved[provider]) ? saved[provider] : DEFAULT_AI_MODELS[provider]]
  )));
}

export async function saveAiModels(models, deps) {
  const next = Object.fromEntries(PROVIDERS.map((provider) => [provider, String(models[provider] ?? '').trim()]));
  if (!Object.values(next).every(isValidModelName)) {
    throw new Error('모델 이름은 영문, 숫자, 점(.), 밑줄(_), 줄표(-), 쌍점(:)만 사용할 수 있습니다.');
  }
  await deps.setDoc(modelsRef(deps), { ...next, updatedAt: new Date().toISOString() });
  return next;
}

// AI를 쓸 때마다 DB를 읽지 않도록 잠시 기억한다. 열려 있는 화면에도 ttl이 지나면 새 설정이 적용된다.
export function createAiModelLoader({ load, now = Date.now, ttl = 5 * 60 * 1000 }) {
  let models = null;
  let loadedAt = 0;
  let pending = null;

  return {
    async get() {
      if (models && now() - loadedAt < ttl) return models;
      pending ??= load()
        .then((loaded) => {
          models = loaded;
          loadedAt = now();
          return loaded;
        })
        .catch((error) => {
          console.warn('AI 모델 설정을 불러오지 못했습니다:', error);
          return models || { ...DEFAULT_AI_MODELS };
        })
        .finally(() => { pending = null; });
      return pending;
    },
    set(next) {
      models = next;
      loadedAt = now();
    },
  };
}
