const FALLBACK_GEMINI_API_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';

function parseCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('currentUser') || '{}');
  } catch (_error) {
    return {};
  }
}

export function switchLoginTab(tabName, event) {
  document.querySelectorAll('#login-screen .login-toggle-btn').forEach((btn) => {
    btn.classList.remove('active');
  });

  if (event?.target) {
    event.target.classList.add('active');
  } else {
    const targetBtn = document.querySelector(`[data-tab="${tabName}"]`);
    if (targetBtn) targetBtn.classList.add('active');
  }

  document.querySelectorAll('#login-screen .login-tab-content').forEach((content) => {
    content.classList.remove('active');
    content.style.display = 'none';
  });

  const selectedContent = document.getElementById(tabName);
  if (selectedContent) {
    selectedContent.classList.add('active');
    selectedContent.style.display = 'block';
  }
}

export function showTeacherRegisterFallback() {
  if (typeof window.showScreen === 'function') {
    window.showScreen('teacher-register');
  }
}

function showFindModal(modalId, formId, resultId, fallbackMessage) {
  const modal = document.getElementById(modalId);

  if (!modal) {
    alert(fallbackMessage);
    return;
  }

  modal.classList.remove('hidden');
  modal.style.display = 'flex';
  modal.style.visibility = 'visible';
  modal.style.opacity = '1';
  modal.style.zIndex = '9999';

  const form = document.getElementById(formId);
  if (form) form.reset();

  const result = document.getElementById(resultId);
  if (result) result.classList.add('hidden');
}

export function showFindIdModal() {
  showFindModal(
    'find-id-modal',
    'find-id-form',
    'find-id-result',
    '아이디 찾기 모달을 열 수 없습니다. 페이지를 새로고침 해주세요.'
  );
}

export function showFindPasswordModal() {
  showFindModal(
    'find-password-modal',
    'find-password-form',
    'find-password-result',
    '비밀번호 찾기 모달을 열 수 없습니다. 페이지를 새로고침 해주세요.'
  );
}

export function hideFindModals() {
  ['find-id-modal', 'find-password-modal'].forEach((id) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add('hidden');
    modal.style.display = 'none';
    modal.style.visibility = 'hidden';
    modal.style.opacity = '0';
  });
}

function validGeminiKey(apiKey) {
  return typeof apiKey === 'string' && apiKey.trim() !== '' && apiKey.startsWith('AIza');
}

export async function getActiveApiKey() {
  if (window._forcedApiKey) {
    return window._forcedApiKey;
  }

  const currentUser = parseCurrentUser();
  const systemApiKey = window.AppState?.apiKey;

  if (currentUser.userType === 'admin') {
    return validGeminiKey(systemApiKey) ? systemApiKey.trim() : FALLBACK_GEMINI_API_KEY;
  }

  if (currentUser.userType === 'teacher') {
    try {
      if (typeof window.getTeacherApiKey === 'function') {
        const teacherApiKey = await window.getTeacherApiKey(
          currentUser.school,
          currentUser.grade,
          currentUser.class
        );
        if (validGeminiKey(teacherApiKey)) return teacherApiKey.trim();
      }

      if (validGeminiKey(currentUser.apiKey)) return currentUser.apiKey.trim();
      if (validGeminiKey(systemApiKey)) return systemApiKey.trim();
      return FALLBACK_GEMINI_API_KEY;
    } catch (error) {
      console.warn('교사 API 키 조회 실패, 시스템 기본 키 사용:', error);
      return validGeminiKey(systemApiKey) ? systemApiKey.trim() : FALLBACK_GEMINI_API_KEY;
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
        if (validGeminiKey(teacherApiKey) && teacherApiKey !== FALLBACK_GEMINI_API_KEY) {
          return teacherApiKey.trim();
        }
      }

      if (validGeminiKey(systemApiKey)) return systemApiKey.trim();
      return FALLBACK_GEMINI_API_KEY;
    } catch (_error) {
      return validGeminiKey(systemApiKey) ? systemApiKey.trim() : FALLBACK_GEMINI_API_KEY;
    }
  }

  return validGeminiKey(systemApiKey) ? systemApiKey.trim() : FALLBACK_GEMINI_API_KEY;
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

async function callGeminiWithKey({ prompt, options, apiKey, model }) {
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
        if (response.status === 429) {
          const currentUser = parseCurrentUser();
          if (!hasTriedAdminFallback && currentUser.userType === 'teacher') {
            hasTriedAdminFallback = true;
            try {
              const adminResponse = await callGeminiWithKey({
                prompt,
                options,
                apiKey: window.AppState?.apiKey || FALLBACK_GEMINI_API_KEY,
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

function installModalFallbacks() {
  if (!window.showModal) {
    window.showModal = function showModal(title, content, size = 'medium') {
      const modal = document.getElementById('modal-backdrop');
      const modalTitle = document.getElementById('modal-title');
      const modalBody = document.getElementById('modal-body');
      const modalContainer = modal?.querySelector('.modal-container');

      if (modalTitle) modalTitle.textContent = title;
      if (modalBody) modalBody.innerHTML = content;
      if (modalContainer) {
        if (size === 'large') {
          modalContainer.style.maxWidth = '900px';
          modalContainer.style.width = '95%';
        } else if (size === 'small') {
          modalContainer.style.maxWidth = '450px';
          modalContainer.style.width = '90%';
        } else {
          modalContainer.style.maxWidth = '600px';
          modalContainer.style.width = '90%';
        }
      }
      modal?.classList.remove('hidden');
    };
  }

  if (!window.hideModal) {
    window.hideModal = function hideModal() {
      const modal = document.getElementById('modal-backdrop');
      modal?.classList.add('hidden');
      document.body.style.overflow = '';
    };
  }
}

function bindLegacyGlobalActions() {
  document.addEventListener('click', (event) => {
    const tabButton = event.target.closest('#login-screen .login-toggle-btn[data-tab]');
    if (tabButton) {
      switchLoginTab(tabButton.dataset.tab, event);
      return;
    }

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
  window.switchLoginTab = switchLoginTab;
  window.showTeacherRegister = window.showTeacherRegister || showTeacherRegisterFallback;
  window.showFindIdModal = showFindIdModal;
  window.showFindPasswordModal = showFindPasswordModal;
  window.hideFindModals = hideFindModals;
  window.getActiveApiKey = getActiveApiKey;
  window.callGeminiAPI = callGeminiAPI;

  installModalFallbacks();
  bindLegacyGlobalActions();
}
