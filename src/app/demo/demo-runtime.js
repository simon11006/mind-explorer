/*
 * 체험 모드 런타임. src/app/firebase.js가 가장 먼저 import하므로, 앱의 어떤 코드보다
 * 먼저 실행된다(localStorage 격리는 누가 읽기 전에 끝나야 한다).
 *
 * 체험 모드가 아니면 아무것도 하지 않고 demoFirestore는 null이다.
 */
import { isDemoMode, getDemoRole, installIsolatedLocalStorage, loadDemoDb, saveDemoDb } from './demo-mode.js';
import { createFakeFirestore } from './fake-firestore.js';
import { buildDemoDataset } from './demo-seed.js';
import { refreshDemoDrawingSamples, refreshDemoSchool, DEMO_DRAWING_SEED_VERSION } from './demo-dataset-upgrade.js';

function createDemoFirestore() {
  let saveTimer = null;
  const fs = createFakeFirestore({
    onChange() {
      // 쓰기가 몰려도 한 번만 저장(탭 안 새로고침·역할 전환 뒤에도 체험 기록 유지)
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => { saveTimer = null; saveDemoDb(fs.serialize()); }, 250);
    },
  });

  const saved = loadDemoDb();
  let restored = false;
  if (saved) {
    try { fs.hydrate(saved); restored = true; } catch (err) { console.warn('[체험] 저장된 체험 데이터 복원 실패 — 새로 만듭니다.', err); }
  }
  if (!restored) {
    fs.seed(buildDemoDataset());
    fs.seed({ demoSeedState: { drawingSamples: { version: DEMO_DRAWING_SEED_VERSION } } });
    saveDemoDb(fs.serialize());
  } else {
    const schoolChanged = refreshDemoSchool(fs, window.localStorage);
    const samplesChanged = refreshDemoDrawingSamples(fs);
    if (schoolChanged || samplesChanged) saveDemoDb(fs.serialize());
  }
  return fs;
}

function init() {
  if (typeof window === 'undefined' || !isDemoMode()) return null;
  installIsolatedLocalStorage(window);
  const fs = createDemoFirestore();
  document.documentElement.dataset.demoRole = getDemoRole();
  window.__MTE_DEMO__ = { role: getDemoRole(), firestore: fs };
  console.info(`[체험] ${getDemoRole() === 'teacher' ? '선생님' : '학생'} 체험 모드 — 운영 DB에 연결하지 않고 가상 학급 데이터를 사용합니다.`);
  return fs;
}

export const demoFirestore = init();
