/*
 * 교사가 학생 상세의 '개별검사기록(학생용)'에서 학생용 결과지를 열었다가 돌아갈 때.
 * 돌아갈 곳은 학생 목록이 아니라 방금 보던 그 학생의 개별검사기록 탭이다(다른 검사들과 같은 동작).
 *
 * 결과지는 다른 화면(#kfd-module, #pitr-module)에 뜨므로 교사 대시보드의 #tab-content는
 * 학생 상세 화면 그대로 남아 있다 — 화면만 되돌리면 된다. 혹시 그 사이 탭 내용이 다시
 * 그려졌다면 보던 학생(window.currentDetailStudent)의 상세를 다시 열고 검사기록 탭을 누른다.
 */
function activateTestsTab() {
  const tab = document.querySelector('.detail-tab[data-tab="tests"]');
  if (tab && !tab.classList.contains('active')) tab.click();
}

export function returnToTeacherStudentDetail({ delayMs = 100 } = {}) {
  const go = window.navigateToScreen || window.showScreen;
  go?.('teacher-dashboard');
  setTimeout(async () => {
    if (document.querySelector('#tab-content .teacher-student-test-history-root')) {
      activateTestsTab();
      return;
    }
    const student = window.currentDetailStudent;
    if (student && typeof window.showStudentDetail === 'function') {
      await window.showStudentDetail(student);
      activateTestsTab();
      return;
    }
    window.TeacherDashboard?.showTab?.('students');
  }, delayMs);
}
