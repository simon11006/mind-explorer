export function resolveUserType(state = {}) {
  if (state.userType) return state.userType;
  if (state.isAdmin) return 'admin';
  if (state.isTeacher) return 'teacher';
  if (state.currentUser) return 'student';
  return null;
}

export function createAppStateSnapshot(state = {}) {
  return {
    currentScreen: state.currentScreen || 'login-screen',
    previousScreen: state.previousScreen || null,
    currentModule: state.currentModule || null,
    userType: resolveUserType(state),
    isAuthenticated: Boolean(state.currentUser),
  };
}

export function setAuthenticatedUser(state, user, { userType, isTeacher = false, isAdmin = false } = {}) {
  if (!state) return null;

  state.currentUser = {
    ...user,
    isTeacher,
    isAdmin,
  };
  state.isTeacher = isTeacher;
  state.isAdmin = isAdmin;
  state.isStudent = !isTeacher && !isAdmin;
  state.userType = userType || (isAdmin ? 'admin' : isTeacher ? 'teacher' : 'student');
  return state.currentUser;
}

export function clearAuthenticatedUser(state, { defaultApiKey } = {}) {
  if (!state) return null;

  state.currentUser = null;
  state.isTeacher = false;
  state.isAdmin = false;
  state.isStudent = false;
  state.currentModule = null;
  state.userType = null;
  if (defaultApiKey) {
    state.apiKey = defaultApiKey;
  }
  return state;
}
