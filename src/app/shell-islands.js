export function mountShellIslands({
  mountLegacyTestModuleShells,
  mountStudentDashboardShell,
  logger = console,
} = {}) {
  const legacyTestShellsMounted =
    typeof mountLegacyTestModuleShells === 'function' ? mountLegacyTestModuleShells() : [];
  logger.log(
    '[MaumData] legacy test module shells',
    legacyTestShellsMounted.length ? `react-rendered (${legacyTestShellsMounted.join(', ')})` : 'static (fallback)'
  );

  const studentShellMounted =
    typeof mountStudentDashboardShell === 'function'
      ? mountStudentDashboardShell('student-dashboard')
      : false;
  logger.log(
    '[MaumData] student dashboard shell',
    studentShellMounted ? 'react-rendered' : 'static (fallback)'
  );

  return {
    legacyTestShellsMounted,
    studentShellMounted,
  };
}
