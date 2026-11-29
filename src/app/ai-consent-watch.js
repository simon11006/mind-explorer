// 쓸 수 있는 API가 있는데 아직 동의하지 않은 교사에게, 로그인한 뒤 한 번 동의 안내를 띄운다.
// 동의하기 전에는 AI 요청이 막히므로, 기존 교사가 이유를 모른 채 AI를 쓰지 못하는 일을 막는다.
import { isDemoFirestore } from './firebase.js';
import { agreeTeacherAi, loadTeacherAiState, readLoggedInUser } from './ai-gateway-setup.js';
import { createAiConsentWatch } from '../ui/ai-consent/consent-watch.js';
import { showAiConsentPrompt } from '../ui/ai-consent/mount.js';

if (!isDemoFirestore) {
  const check = createAiConsentWatch({
    getUser: readLoggedInUser,
    loadState: loadTeacherAiState,
    showPrompt: () => showAiConsentPrompt({ onAgree: agreeTeacherAi }),
  });
  window.addEventListener('maum:app-state-change', check);
  check();
}
