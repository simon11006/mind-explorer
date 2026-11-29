// 앱의 fetch를 AI 공용 코드로 감싼다. AI를 쓰는 코드보다 먼저 실행되어야 한다(main.js 순서 참고).
// 체험 모드에서는 먼저 설치된 가짜 AI(demo-ai.js)가 안쪽에 있어 실제 AI로 요청하지 않는다.
import { db, doc, getDoc, setDoc } from './firebase.js';
import { createAiModelLoader, fetchAiModels, saveAiModels } from '../data/ai-models-repository.js';
import { createAiFetch, testAiConnection } from '../services/ai-gateway.js';

const deps = { db, doc, getDoc, setDoc };
const baseFetch = window.fetch.bind(window);
const modelLoader = createAiModelLoader({ load: () => fetchAiModels(deps) });

window.fetch = createAiFetch({ fetchImpl: baseFetch, getModels: modelLoader.get });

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
