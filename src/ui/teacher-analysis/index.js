import { mountTeacherAnalysisView } from './mount.js';

export function renderTeacherAnalysisTab() {
  const container = document.getElementById('tab-content');
  if (!container) return null;
  const dashboard = window.TeacherDashboard || {};
  const teacher = dashboard.teacherInfo || window.AppState?.currentUser || {};
  const filters = dashboard.isAdminMode ? (dashboard.filters || {}) : {};
  const scope = {
    school: filters.school || teacher.school || '',
    grade: filters.grade || teacher.grade || '',
    class: filters.class || teacher.class || '',
    needsFilter: Boolean(dashboard.isAdminMode && (!filters.school || !filters.grade || !filters.class)),
  };
  return mountTeacherAnalysisView(container, { needsFilter: scope.needsFilter, scope });
}

if (typeof window !== 'undefined') {
  window.renderAnalysisTab = renderTeacherAnalysisTab;
}
