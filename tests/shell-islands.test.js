import { describe, expect, it } from 'vitest';
import { mountShellIslands } from '../src/app/shell-islands.js';

function fakeLogger() {
  const entries = [];
  return {
    entries,
    log: (...args) => entries.push(args),
  };
}

describe('mountShellIslands', () => {
  it('mounts legacy test shells and student dashboard shell', () => {
    const logger = fakeLogger();
    const result = mountShellIslands({
      mountLegacyTestModuleShells: () => ['sct', 'htp'],
      mountStudentDashboardShell: (targetId) => targetId === 'student-dashboard',
      logger,
    });

    expect(result).toEqual({
      legacyTestShellsMounted: ['sct', 'htp'],
      studentShellMounted: true,
    });
    expect(logger.entries[0][1]).toBe('react-rendered (sct, htp)');
    expect(logger.entries[1][1]).toBe('react-rendered');
  });

  it('reports static fallback when mount functions are unavailable', () => {
    const logger = fakeLogger();
    const result = mountShellIslands({ logger });

    expect(result).toEqual({
      legacyTestShellsMounted: [],
      studentShellMounted: false,
    });
    expect(logger.entries.map((entry) => entry[1])).toEqual([
      'static (fallback)',
      'static (fallback)',
    ]);
  });
});
