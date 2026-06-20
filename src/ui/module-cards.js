/*
 * 학생 대시보드 모듈 카드 HTML 생성 — 검사 레지스트리(src/data/collections.js) 순회.
 * index.html의 기존 정적 카드 구조를 그대로 재현한다(동등성은
 * tests/data/module-cards.test.js 가 정적 마크업과 비교해 강제).
 * 새 검사 추가 시 레지스트리에 항목을 추가하면 카드가 자동 생성된다.
 */
export function renderModuleCardsHTML(collections) {
  return collections
    .map(
      (c) => `<div class="module-card" data-module="${c.id}">
    <div class="module-icon">${c.ui.icon}</div>
    <h2 data-i18n="modules.${c.ui.i18nKey}.title">${c.ui.title}</h2>
    <p data-i18n="modules.${c.ui.i18nKey}.description">${c.ui.description}</p>
</div>`
    )
    .join('\n');
}

/*
 * 마운트: 정적 카드를 레지스트리 생성 카드로 교체.
 * - 모듈 스크립트는 모든 클래식 defer 스크립트 직후, DOMContentLoaded "이전"에 실행되므로
 *   클릭 핸들러(updateStudentDashboard, 로그인 후)와 i18n 번역(언어 변경 시)보다 항상 먼저다.
 * - 실패 시 아무것도 하지 않음 → 정적 카드가 그대로 남는다(안전 폴백).
 */
export function mountModuleCards(collections) {
  try {
    const grid = document.querySelector('#student-dashboard .modules-grid');
    if (!grid) return false;
    // React already rendered cards — skip innerHTML overwrite to avoid conflict.
    if (grid.getAttribute('data-react-rendered') === 'true') return true;
    grid.innerHTML = renderModuleCardsHTML(collections);
    return true;
  } catch (e) {
    console.error('[MaumData] module card mount 실패 — 정적 카드 유지:', e);
    return false;
  }
}
