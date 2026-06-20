import { describe, expect, it, vi } from 'vitest';
import { createWindowStateSnapshot } from '../../src/app/AppStateContext.jsx';

describe('createWindowStateSnapshot', () => {
  it('returns login defaults when window is null', () => {
    expect(createWindowStateSnapshot(null)).toEqual({
      currentScreen: 'login-screen',
      previousScreen: null,
      currentModule: null,
      userType: null,
      isAuthenticated: false,
      currentUser: null,
    });
  });

  it('reads currentUser and userType from AppState', () => {
    const windowRef = {
      AppState: {
        currentUser: { name: '김철수', grade: '4', class: '2', number: '7' },
        userType: 'student',
        currentScreen: 'student-dashboard',
        previousScreen: 'login-screen',
        currentModule: null,
      },
    };
    const snap = createWindowStateSnapshot(windowRef);
    expect(snap.isAuthenticated).toBe(true);
    expect(snap.currentUser.name).toBe('김철수');
    expect(snap.userType).toBe('student');
    expect(snap.currentScreen).toBe('student-dashboard');
  });

  it('prefers router screen over AppState screen', () => {
    const windowRef = {
      AppState: { currentScreen: 'student-dashboard', currentUser: null },
      MaumRouter: {
        getState: () => ({ currentScreen: 'emotion-module', previousScreen: 'student-dashboard' }),
      },
    };
    const snap = createWindowStateSnapshot(windowRef);
    expect(snap.currentScreen).toBe('emotion-module');
    expect(snap.previousScreen).toBe('student-dashboard');
  });

  it('marks unauthenticated when currentUser is null', () => {
    const windowRef = {
      AppState: { currentUser: null, userType: null, currentScreen: 'login-screen' },
    };
    expect(createWindowStateSnapshot(windowRef).isAuthenticated).toBe(false);
  });

  it('reads teacher userType', () => {
    const windowRef = {
      AppState: {
        currentUser: { name: '이선생', isTeacher: true },
        userType: 'teacher',
        currentScreen: 'teacher-dashboard',
      },
    };
    expect(createWindowStateSnapshot(windowRef).userType).toBe('teacher');
  });
});
