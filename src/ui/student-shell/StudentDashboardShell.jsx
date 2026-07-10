import React from 'react';
import { StudentHome } from '../student-home/StudentHome.jsx';

/*
 * 학생 대시보드 셸 — 마운트 지점(src/ui/student-shell/mount.js)은 그대로 두고,
 * 실제 화면은 src/ui/student-home/StudentHome.jsx(게이미피케이션 리디자인)가 소유한다.
 * classic 호환 계약(필수 ID/클래스/즉시 렌더되는 .module-card, kfd openModule 가드 등)은
 * student-home 폴더에서 유지·문서화되어 있다.
 * 설계: docs/superpowers/specs/2026-07-10-student-home-gamification-design.md
 */
export function StudentDashboardShell() {
  return <StudentHome />;
}

export function mountStudentDashboardShellLegacyCompat(el) {
  if (!el) return false;
  const nameEl = el.querySelector('#student-name') || el.querySelector('[id="student-name"]');
  return nameEl ? nameEl.hasAttribute('data-react-rendered') : false;
}
