// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import React from 'react';
import { render, act, cleanup } from '@testing-library/react';
import {
  createAppStateContextSnapshot,
  AppStateProvider,
  useAppState,
} from '../../src/app/AppStateContext.jsx';

afterEach(cleanup);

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

function Probe() {
  const { currentUser, userType, isAuthenticated } = useAppState();
  return React.createElement(
    'div',
    { 'data-testid': 'probe' },
    `${isAuthenticated}|${userType}|${currentUser?.name || 'none'}`
  );
}

describe('AppStateProvider (real store reactivity)', () => {
  it('reads the initial snapshot from the injected state singleton', () => {
    const state = { currentUser: { name: '김철수' }, userType: 'student', currentScreen: 'student-dashboard' };
    const fakeWindow = { addEventListener: vi.fn(), removeEventListener: vi.fn() };

    const { getByTestId } = render(
      React.createElement(AppStateProvider, { state, windowRef: fakeWindow }, React.createElement(Probe))
    );

    expect(getByTestId('probe').textContent).toBe('true|student|김철수');
  });

  it('re-renders with a fresh snapshot when maum:app-state-change fires on the injected window', () => {
    // Mutating the same object classic code does (AppState.xxx = ...) then firing the
    // real notifyAppStateChange event — this is the exact bug this session fixed:
    // AppStateContext previously read a dead window.AppState bridge and never updated.
    const state = { currentUser: null, userType: null, currentScreen: 'login-screen' };
    let listener;
    const fakeWindow = {
      addEventListener: (event, cb) => {
        if (event === 'maum:app-state-change') listener = cb;
      },
      removeEventListener: vi.fn(),
    };

    const { getByTestId } = render(
      React.createElement(AppStateProvider, { state, windowRef: fakeWindow }, React.createElement(Probe))
    );
    expect(getByTestId('probe').textContent).toBe('false|null|none');

    state.currentUser = { name: '이영희' };
    state.userType = 'student';
    state.currentScreen = 'student-dashboard';
    act(() => listener());

    expect(getByTestId('probe').textContent).toBe('true|student|이영희');
  });
});
