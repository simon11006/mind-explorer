import { AppState } from './app-classic.js';
import { isUsableApiKey } from '../services/ai-gateway.js';
import { FALLBACK_GEMINI_API_KEY } from '../services/default-ai-key.js';
import { showFindIdModal, showFindPasswordModal, hideFindModals } from './find-account-modals.js';

export { showFindIdModal, showFindPasswordModal, hideFindModals };

export { FALLBACK_GEMINI_API_KEY };

function parseCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('currentUser') || '{}');
  } catch (_error) {
    return {};
  }
}

export async function getActiveApiKey() {
  if (window._forcedApiKey) {
    return window._forcedApiKey;
  }

  const currentUser = parseCurrentUser();
  const systemApiKey = AppState.apiKey;

  if (currentUser.userType === 'admin') {
    return isUsableApiKey(systemApiKey) ? systemApiKey.trim() : FALLBACK_GEMINI_API_KEY;
  }

  if (currentUser.userType === 'teacher') {
    try {
      if (typeof window.getTeacherApiKey === 'function') {
        const teacherApiKey = await window.getTeacherApiKey(
          currentUser.school,
          currentUser.grade,
          currentUser.class
        );
        if (isUsableApiKey(teacherApiKey)) return teacherApiKey.trim();
      }

      if (isUsableApiKey(currentUser.apiKey)) return currentUser.apiKey.trim();
      if (isUsableApiKey(systemApiKey)) return systemApiKey.trim();
      return FALLBACK_GEMINI_API_KEY;
    } catch (error) {
      console.warn('교사 API 키 조회 실패, 시스템 기본 키 사용:', error);
      return isUsableApiKey(systemApiKey) ? systemApiKey.trim() : FALLBACK_GEMINI_API_KEY;
    }
  }

  if (currentUser.userType === 'student' && currentUser.school && currentUser.grade && currentUser.class) {
    try {
      if (typeof window.getTeacherApiKey === 'function') {
        const teacherApiKey = await window.getTeacherApiKey(
          currentUser.school,
          currentUser.grade,
          currentUser.class
        );
        if (isUsableApiKey(teacherApiKey) && teacherApiKey !== FALLBACK_GEMINI_API_KEY) {
          return teacherApiKey.trim();
        }
      }

      if (isUsableApiKey(systemApiKey)) return systemApiKey.trim();
      return FALLBACK_GEMINI_API_KEY;
    } catch (_error) {
      return isUsableApiKey(systemApiKey) ? systemApiKey.trim() : FALLBACK_GEMINI_API_KEY;
    }
  }

  return isUsableApiKey(systemApiKey) ? systemApiKey.trim() : FALLBACK_GEMINI_API_KEY;
}

function shouldRetryGeminiError(error) {
  return (
    error.name === 'TypeError' ||
    error.message.includes('fetch') ||
    error.message.includes('503') ||
    error.message.includes('502') ||
    error.message.includes('서버')
  );
}

async function delay(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

// gemini-2.5-flash는 사고(thinking) 모델이라, 사고예산을 따로 주지 않으면 사고 토큰이
// maxOutputTokens를 먼저 써버려 답이 문장 중간에서 잘린다(2026-07~09 성격돋보기 결과지
// 49건이 '권하진 학생은 아주 활'처럼 잘려 저장됨). 호출부가 따로 정하지 않으면 끈다.
// pro 계열은 사고를 끌 수 없으므로(0 거부) 건드리지 않는다.
function resolveThinkingBudget(options, model) {
  if (Number.isFinite(options.thinkingBudget)) return options.thinkingBudget;
  return /flash/i.test(model) ? 0 : undefined;
}

async function callGeminiWithKey({ prompt, options, apiKey, model }) {
  const thinkingBudget = resolveThinkingBudget(options, model);
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: options.temperature || 0.7,
        topK: options.topK || 40,
        topP: options.topP || 0.95,
        maxOutputTokens: options.maxOutputTokens || 1024,
        ...(options.responseMimeType ? { responseMimeType: options.responseMimeType } : {}),
        ...(Number.isFinite(thinkingBudget) ? { thinkingConfig: { thinkingBudget } } : {}),
      },
    }),
  });

  return response;
}

export async function callGeminiAPI(prompt, options = {}) {
  const maxRetries = options.maxRetries || 3;
  const baseDelay = options.baseDelay || 2000;
  const retryOn503 = options.retryOn503 !== false;
  const model = options.model || 'gemini-2.5-flash';
  let hasTriedAdminFallback = false;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      if (options.debug) console.log(`Gemini API 호출 시도 ${attempt}/${maxRetries}`);

      const apiKey = options._forceApiKey || await getActiveApiKey();
      if (!apiKey) throw new Error('API 키를 찾을 수 없습니다.');

      const response = await callGeminiWithKey({ prompt, options, apiKey, model });

      if (!response.ok) {
        if (response.status === 403) {
          // 동의나 키가 없어 앱이 막은 요청은 그 이유를 알려 준다.
          const body = await response.json().catch(() => null);
          if (body?.error?.status === 'AI_BLOCKED') throw new Error(body.error.message);
        }

        if (response.status === 429) {
          const currentUser = parseCurrentUser();
          if (!hasTriedAdminFallback && currentUser.userType === 'teacher') {
            hasTriedAdminFallback = true;
            try {
              const adminResponse = await callGeminiWithKey({
                prompt,
                options,
                apiKey: AppState.apiKey || FALLBACK_GEMINI_API_KEY,
                model,
              });
              if (adminResponse.ok) {
                const adminData = await adminResponse.json();
                if (adminData.candidates?.[0]?.content) {
                  return adminData.candidates[0].content.parts[0].text;
                }
              }
            } catch (adminError) {
              console.warn('관리자 API fallback 실패:', adminError.message);
            }
          }

          if (attempt < maxRetries) {
            await delay(baseDelay * 2 * attempt);
            continue;
          }
          throw new Error('API 사용량이 초과되었습니다. 잠시 후 다시 시도해주세요.');
        }

        if (response.status === 503 && retryOn503) {
          if (attempt < maxRetries) {
            await delay(baseDelay * attempt);
            continue;
          }
          throw new Error('서버가 일시적으로 사용 불가능합니다. 잠시 후 다시 시도해주세요.');
        }

        if (response.status >= 500) {
          if (attempt < maxRetries) {
            await delay(baseDelay * attempt);
            continue;
          }
          throw new Error(`서버 오류가 발생했습니다 (${response.status}). 잠시 후 다시 시도해주세요.`);
        }

        if (response.status === 400) throw new Error('API 요청 형식이 잘못되었습니다.');
        if (response.status === 403) throw new Error('API 키 권한이 없습니다. 새로운 API 키가 필요합니다.');
        throw new Error(`API 오류: ${response.status}`);
      }

      const data = await response.json();
      if (!data.candidates?.[0]?.content) {
        if (attempt < maxRetries) {
          await delay(baseDelay);
          continue;
        }
        throw new Error('API 응답 형식이 올바르지 않습니다.');
      }

      return data.candidates[0].content.parts[0].text;
    } catch (error) {
      if (options.debug) console.error(`Gemini API 호출 오류 (시도 ${attempt}/${maxRetries}):`, error);

      if (attempt < maxRetries && shouldRetryGeminiError(error)) {
        await delay(baseDelay * attempt);
        continue;
      }

      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('네트워크 연결을 확인해주세요.');
      }

      throw error;
    }
  }

  throw new Error('최대 재시도 횟수를 초과했습니다.');
}

// showModal/hideModal은 app.js가 항상 먼저 정의(window.showModal = showModal 등, main.js에서
// app.js가 이 파일보다 먼저 로드됨) — installModalFallbacks()의 `if (!window.showModal)` 가드가
// 결코 통과하지 못해 완전히 죽은 코드였다(2026-07-01 제거, load-order grep으로 증명).

function bindLegacyGlobalActions() {
  document.addEventListener('click', (event) => {
    // Login tab switching is now owned by React (LoginScreen.jsx onClick).
    // No delegation needed here.

    const actionEl = event.target.closest('[data-action]');
    if (!actionEl) return;

    const action = actionEl.dataset.action;
    if (action === 'hide-modal') window.hideModal?.();
    if (action === 'download-student-manual') window.downloadStudentManual?.(event);
    if (action === 'download-teacher-manual') window.downloadTeacherManual?.(event);
    if (action === 'show-teacher-register') window.showTeacherRegister?.();
    if (action === 'show-find-id') showFindIdModal();
    if (action === 'show-find-password') showFindPasswordModal();
    if (action === 'hide-find-modals') hideFindModals();
    if (action === 'show-emotion-content') window.showEmotionContent?.(actionEl.dataset.contentId);
    if (action === 'change-meal-date') window.changeMealDate?.(Number(actionEl.dataset.delta || 0));
    if (action === 'go-student-dashboard') window.showScreen?.('student-dashboard');
    if (action === 'edit-user-name') window.editUserName?.();
    if (action === 'save-user-name') window.saveUserName?.();
    if (action === 'cancel-edit-name') window.cancelEditName?.();
  });
}

if (typeof window !== 'undefined') {
  // window.switchLoginTab removed — tab switching is now owned by React (LoginScreen.jsx).
  // window.showTeacherRegister is set by app.js before this module loads; no fallback needed.
  // window.showFindIdModal/showFindPasswordModal 제거(2026-07-01): 외부 호출자 0(grep 증명) —
  // LoginScreen.jsx가 find-account-modals.js를 직접 import하도록 전환됨. bindLegacyGlobalActions()의
  // data-action 디스패처는 여전히 bare showFindIdModal()/showFindPasswordModal()로 직접 호출.
  // window.hideFindModals 제거(2026-07-01): 외부 호출자 0(grep 증명). 내부적으로는
  // bindLegacyGlobalActions()가 bare hideFindModals()로 직접 호출.
  // window.getActiveApiKey: relationship-report.js가 UMD 클래식 스크립트(file:// 호환)로
  // 남아 있어(그 파일 상단 주석 참고) 유일하게 window 경유로 여전히 필요 — 삭제 불가.
  // window.callGeminiAPI 브릿지는 2026-07-01 제거(외부 호출자 0, grep 증명 —
  // teacher/t-overview.js가 마지막 사용처였고 직접 import로 전환됨).
  window.getActiveApiKey = getActiveApiKey;

  bindLegacyGlobalActions();
}
