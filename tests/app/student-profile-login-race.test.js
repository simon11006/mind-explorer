import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const appClassic = readFileSync('src/app/app-classic.js', 'utf8');
const studentDashboardClassic = readFileSync('src/ui/student-dashboard-classic/student-dashboard-classic.js', 'utf8');

describe('student profile login initialization', () => {
  it('does not erase the React-managed emotion history DOM during login or logout', () => {
    expect(appClassic).not.toContain("emotionHistoryTab.innerHTML = ''");
  });

  it('does not run stale delayed relationship-section checks', () => {
    expect(studentDashboardClassic).not.toContain('교우관계지도 섹션을 찾을 수 없음');
  });
});
