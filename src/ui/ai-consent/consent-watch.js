// 로그인 상태가 바뀔 때마다 부르는 함수를 만든다. 교사마다 로그인할 때 한 번만 확인한다.
export function createAiConsentWatch({ getUser, loadState, showPrompt }) {
  let checkedId = null;
  let closePrompt = null;

  return async function check() {
    const user = getUser();
    const id = user?.id && user.isTeacher && !user.isAdmin ? user.id : null;
    if (id === checkedId) return;
    // 로그아웃했거나 다른 사람으로 로그인하면 이전 교사의 안내를 닫는다.
    closePrompt?.();
    closePrompt = null;
    checkedId = id;
    if (!id) return;

    try {
      const { hasOwnKey, connected, consented } = await loadState();
      if (checkedId !== id || getUser()?.id !== id) return;
      if (!consented && (hasOwnKey || connected)) closePrompt = showPrompt();
    } catch (error) {
      console.warn('AI 사용 동의를 확인하지 못했습니다:', error);
      // 다음 화면 이동 때 다시 확인한다.
      if (checkedId === id) checkedId = null;
    }
  };
}
