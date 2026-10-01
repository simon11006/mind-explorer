// 그림 검사(PITR·KFD) AI 호출에 쓸 키를 정한다.
// 학생은 자기 반 선생님이 등록한 키를 써야 하는데, 그 키는 window.getActiveApiKey()
// (legacy-globals.js, 비동기)가 찾아 준다. 예전 코드는
//  - PITR: 이 함수를 await 없이 불러 키 자리에 Promise가 들어갔고("?key=[object Promise]"),
//  - KFD: 아예 부르지 않고 AppState.apiKey(시스템 키)만 봤다.
// 그래서 시스템 키가 없거나 막힌 환경에서는 AI 질문·분석이 조용히 기본 문구로 떨어졌다.
export async function resolveActiveApiKey(appState) {
  try {
    if (typeof window !== 'undefined' && typeof window.getActiveApiKey === 'function') {
      const key = await window.getActiveApiKey();
      if (typeof key === 'string' && key.trim()) return key.trim();
    }
  } catch {
    // 아래 기본값으로
  }
  return typeof appState?.apiKey === 'string' ? appState.apiKey.trim() : '';
}
