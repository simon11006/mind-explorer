import { describe, expect, it } from 'vitest';
import {
  clearAuthenticatedUser,
  createAppStateSnapshot,
  resolveUserType,
  setAuthenticatedUser,
} from '../../src/app/app-state.js';

describe('app-state helpers', () => {
  it('resolves user type from explicit or legacy flags', () => {
    expect(resolveUserType({ userType: 'student' })).toBe('student');
    expect(resolveUserType({ isAdmin: true })).toBe('admin');
    expect(resolveUserType({ isTeacher: true })).toBe('teacher');
    expect(resolveUserType({ currentUser: { name: '학생' } })).toBe('student');
    expect(resolveUserType({})).toBe(null);
  });

  it('creates a React-friendly snapshot', () => {
    expect(createAppStateSnapshot({
      currentScreen: 'teacher-dashboard',
      previousScreen: 'login-screen',
      currentUser: { name: '교사' },
      isTeacher: true,
    })).toEqual({
      currentScreen: 'teacher-dashboard',
      previousScreen: 'login-screen',
      currentModule: null,
      userType: 'teacher',
      isAuthenticated: true,
    });
  });

  it('sets and clears authenticated user state', () => {
    const state = { apiKey: 'old' };
    const user = setAuthenticatedUser(state, { id: 'u1' }, { userType: 'student' });

    expect(user).toEqual({ id: 'u1', isTeacher: false, isAdmin: false });
    expect(state.userType).toBe('student');
    expect(state.isStudent).toBe(true);

    clearAuthenticatedUser(state, { defaultApiKey: 'default' });

    expect(state.currentUser).toBe(null);
    expect(state.userType).toBe(null);
    expect(state.apiKey).toBe('default');
  });
});
