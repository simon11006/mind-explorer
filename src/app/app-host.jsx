import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';

const roots = new WeakMap();

export function createAppHostSnapshot({
  appState = typeof window !== 'undefined' ? window.AppState : null,
  router = typeof window !== 'undefined' ? window.MaumRouter : null,
} = {}) {
  const routeState = typeof router?.getState === 'function' ? router.getState() : {};
  const currentUser = appState?.currentUser || null;
  const userType =
    appState?.userType ||
    (appState?.isAdmin ? 'admin' : appState?.isTeacher ? 'teacher' : currentUser ? 'student' : null);

  return {
    currentScreen: routeState.currentScreen || appState?.currentScreen || 'login-screen',
    previousScreen: routeState.previousScreen || appState?.previousScreen || null,
    currentModule: appState?.currentModule || null,
    userType,
    isAuthenticated: Boolean(currentUser),
  };
}

export function installAppHostStateBridge({
  windowRef = typeof window !== 'undefined' ? window : null,
  onChange,
} = {}) {
  if (!windowRef || typeof windowRef.addEventListener !== 'function') {
    return () => {};
  }

  const sync = () => {
    const snapshot = createAppHostSnapshot({
      appState: windowRef.AppState,
      router: windowRef.MaumRouter,
    });
    if (typeof onChange === 'function') {
      onChange(snapshot);
    }
    return snapshot;
  };

  windowRef.addEventListener('maum:route-after-change', sync);
  windowRef.addEventListener('maum:app-state-change', sync);
  windowRef.MaumReactAppHost = {
    getSnapshot: sync,
    sync,
  };

  return () => {
    if (typeof windowRef.removeEventListener === 'function') {
      windowRef.removeEventListener('maum:route-after-change', sync);
      windowRef.removeEventListener('maum:app-state-change', sync);
    }
  };
}

export function AppHost({
  windowRef = typeof window !== 'undefined' ? window : null,
  appState = windowRef?.AppState,
  router = windowRef?.MaumRouter,
} = {}) {
  const [snapshot, setSnapshot] = useState(() => createAppHostSnapshot({ appState, router }));

  useEffect(() => {
    if (!windowRef || typeof windowRef.addEventListener !== 'function') {
      return undefined;
    }

    return installAppHostStateBridge({ windowRef, onChange: setSnapshot });
  }, [windowRef]);

  const serialized = useMemo(() => JSON.stringify(snapshot), [snapshot]);

  return (
    <div
      data-maum-react-app-host="mounted"
      data-current-screen={snapshot.currentScreen}
      data-previous-screen={snapshot.previousScreen || ''}
      data-current-module={snapshot.currentModule || ''}
      data-user-type={snapshot.userType || ''}
      data-authenticated={snapshot.isAuthenticated ? 'true' : 'false'}
      hidden
    >
      {serialized}
    </div>
  );
}

export function mountAppHost({
  documentRef = typeof document !== 'undefined' ? document : null,
  windowRef = typeof window !== 'undefined' ? window : null,
  containerId = 'maum-react-app-host',
} = {}) {
  if (!documentRef?.body) {
    return null;
  }

  let container = documentRef.getElementById(containerId);
  if (!container) {
    container = documentRef.createElement('div');
    container.id = containerId;
    documentRef.body.appendChild(container);
  }

  let root = roots.get(container);
  if (!root) {
    root = createRoot(container);
    roots.set(container, root);
  }

  root.render(React.createElement(AppHost, { windowRef }));
  return root;
}

if (typeof window !== 'undefined' && window.document) {
  mountAppHost({ windowRef: window, documentRef: window.document });
}
