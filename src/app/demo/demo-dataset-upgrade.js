import { buildDemoDataset } from './demo-seed.js';

export const DEMO_DRAWING_SEED_VERSION = 2;

// 이미 열려 있던 체험 탭에도 새 그림을 적용한다. 새로 작성한 기록과 학급 설정은 유지한다.
export function refreshDemoDrawingSamples(fs, { now = Date.now() } = {}) {
  const saved = JSON.parse(fs.serialize());
  if (saved.demoSeedState?.drawingSamples?.version === DEMO_DRAWING_SEED_VERSION) return false;
  const fresh = buildDemoDataset({ now });
  const collections = ['sct_tests', 'htp_tests', 'kfd_tests', 'pitr_tests', 'ai_analysis_results', 'comprehensive_reports'];
  fs.seed(Object.fromEntries(collections.map((name) => [name, fresh[name]])));
  fs.seed({ demoSeedState: { drawingSamples: { version: DEMO_DRAWING_SEED_VERSION } } });
  return true;
}
