// 아이디/비밀번호 찾기 모달 — DOM만 다루고 app.js(AppState)에 의존하지 않는다.
// legacy-globals.js에서 분리(2026-07-01): legacy-globals.js는 import { AppState } from
// '../../app.js' 를 최상단에 두고 있어, 이 파일에서 그 모듈을 함께 import하면 격리된
// 단위 테스트(예: LoginScreen.jsx RTL 테스트)에서 app.js 전체 그래프가 딸려 들어와
// 깨질 수 있다. 이 헬퍼들은 AppState가 필요 없으므로 별도 파일로 분리해 안전하게 만든다.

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
