// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createAppStateContextSnapshot } from '../../src/app/AppStateContext.jsx';

describe('createAppStateContextSnapshot', () => {
  it('returns login defaults when state is empty', () => {
    expect(createAppStateContextSnapshot({})).toEqual({
      currentScreen: 'login-screen',
      previousScreen: null,
      currentModule: null,
      userType: null,
      isAuthenticated: false,
      currentUser: null,
    });
  });

  it('reads currentUser and userType from state', () => {
    const state = {
      currentUser: { name: '김철수', grade: '4', class: '2', number: '7' },
      userType: 'student',
      currentScreen: 'student-dashboard',
      previousScreen: 'login-screen',
      currentModule: null,
    };
    const snap = createAppStateContextSnapshot(state);
    expect(snap.isAuthenticated).toBe(true);
    expect(snap.currentUser.name).toBe('김철수');
    expect(snap.userType).toBe('student');
    expect(snap.currentScreen).toBe('student-dashboard');
  });

  it('reads currentScreen and previousScreen from state', () => {
    const state = { currentScreen: 'emotion-module', previousScreen: 'student-dashboard', currentUser: null };
    const snap = createAppStateContextSnapshot(state);
    expect(snap.currentScreen).toBe('emotion-module');
    expect(snap.previousScreen).toBe('student-dashboard');
  });

  it('marks unauthenticated when currentUser is null', () => {
    const state = { currentUser: null, userType: null, currentScreen: 'login-screen' };
    expect(createAppStateContextSnapshot(state).isAuthenticated).toBe(false);
  });

  it('reads teacher userType', () => {
    const state = {
      currentUser: { name: '이선생', isTeacher: true },
      userType: 'teacher',
      currentScreen: 'teacher-dashboard',
    };
    expect(createAppStateContextSnapshot(state).userType).toBe('teacher');
  });

  it('falls back to isAdmin/isTeacher/currentUser when userType is missing', () => {
    expect(createAppStateContextSnapshot({ isAdmin: true }).userType).toBe('admin');
    expect(createAppStateContextSnapshot({ isTeacher: true }).userType).toBe('teacher');
    expect(createAppStateContextSnapshot({ currentUser: { name: 'x' } }).userType).toBe('student');
  });
});
