export function createRouteState(initialScreen = 'login-screen') {
  let currentScreen = initialScreen;
  let previousScreen = null;

  return {
    get currentScreen() {
      return currentScreen;
    },
    get previousScreen() {
      return previousScreen;
    },
    transitionTo(screenId) {
      if (!screenId) {
        return false;
      }
      previousScreen = currentScreen;
      currentScreen = screenId;
      return true;
    },
    snapshot() {
      return { currentScreen, previousScreen };
    },
  };
}

function emitRouteEvent(windowRef, eventName, detail) {
  if (!windowRef || typeof windowRef.dispatchEvent !== 'function') {
    return;
  }

  const EventCtor = windowRef.CustomEvent;
  if (typeof EventCtor === 'function') {
    windowRef.dispatchEvent(new EventCtor(eventName, { detail }));
  }
}

export function installAppRouterBridge({ windowRef = window, appState = windowRef.AppState } = {}) {
  if (!windowRef) {
    return null;
  }

  if (windowRef.MaumRouter?.__reactMigrationRouter) {
    return windowRef.MaumRouter;
  }

  const originalShowScreen =
    typeof windowRef.showScreen === 'function' ? windowRef.showScreen.bind(windowRef) : null;
  const routeState = createRouteState(appState?.currentScreen || 'login-screen');

  // URL hash ↔ screen sync — track programmatic navigation to avoid popstate loops.
  let _programmaticNav = false;

  function pushHashState(screenId) {
    if (!windowRef.history || !windowRef.location) return;
    const hash = '#' + screenId;
    if (windowRef.location.hash !== hash) {
      _programmaticNav = true;
      windowRef.history.pushState(null, '', hash);
      _programmaticNav = false;
    }
  }

  function onPopState() {
    if (_programmaticNav) return;
    const screenId = (windowRef.location.hash || '').replace(/^#/, '') || 'login-screen';
    if (screenId !== routeState.currentScreen) {
      router.navigate(screenId, { skipHashPush: true });
    }
  }

  if (windowRef.addEventListener) {
    windowRef.addEventListener('popstate', onPopState);
  }

  const router = {
    __reactMigrationRouter: true,
    navigate(screenId, options = {}) {
      if (!screenId) {
        return false;
      }

      const before = {
        currentScreen: appState?.currentScreen || routeState.currentScreen,
        previousScreen: appState?.previousScreen || routeState.previousScreen,
        nextScreen: screenId,
      };
      emitRouteEvent(windowRef, 'maum:route-before-change', before);

      if (options.skipLegacy !== true && originalShowScreen) {
        originalShowScreen(screenId);
      } else if (appState) {
        appState.previousScreen = appState.currentScreen || routeState.currentScreen;
        appState.currentScreen = screenId;
      }

      routeState.transitionTo(appState?.currentScreen || screenId);

      if (!options.skipHashPush) {
        pushHashState(appState?.currentScreen || screenId);
      }

      const after = {
        ...routeState.snapshot(),
        requestedScreen: screenId,
      };
      emitRouteEvent(windowRef, 'maum:route-after-change', after);
      return true;
    },
    getState() {
      return routeState.snapshot();
    },
    syncFromAppState(nextAppState = appState) {
      const screenId = nextAppState?.currentScreen;
      if (!screenId || screenId === routeState.currentScreen) {
        return false;
      }
      return routeState.transitionTo(screenId);
    },
    getLegacyShowScreen() {
      return originalShowScreen;
    },
  };

  windowRef.MaumRouter = router;

  if (originalShowScreen) {
    windowRef.showScreen = function routedShowScreen(screenId) {
      return router.navigate(screenId);
    };
  }

  windowRef.navigateToScreen = function routedNavigateToScreen(screenId, options) {
    return router.navigate(screenId, options);
  };

  return router;
}
