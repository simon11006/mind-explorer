export function isNewShellEnabled({
  storage = window.localStorage,
  locationRef = window.location,
} = {}) {
  try {
    if (storage?.getItem('useNewShell') === 'true') {
      return true;
    }
  } catch (_error) {
    // Ignore restricted storage environments and fall back to the URL flag.
  }

  try {
    const params = new URLSearchParams(locationRef?.search || '');
    return params.get('shell') === 'new';
  } catch (_error) {
    return false;
  }
}

export function applyAppShell({
  documentRef = window.document,
  cssHref = 'src/shell/app-shell.css',
} = {}) {
  if (!documentRef?.documentElement || !documentRef?.head) {
    return false;
  }

  documentRef.documentElement.classList.add('app-shell');

  if (!documentRef.head.querySelector(`link[href="${cssHref}"]`)) {
    const link = documentRef.createElement('link');
    link.rel = 'stylesheet';
    link.href = cssHref;
    documentRef.head.appendChild(link);
  }

  return true;
}

export function bootstrapAppShell({
  windowRef = window,
  documentRef = windowRef.document,
} = {}) {
  if (!isNewShellEnabled({
    storage: windowRef.localStorage,
    locationRef: windowRef.location,
  })) {
    console.log('[app-shell] useNewShell flag OFF - app shell not applied');
    return false;
  }

  console.log('[app-shell] useNewShell flag ON - applying scoped app-shell CSS');
  return applyAppShell({ documentRef });
}

if (typeof window !== 'undefined' && window.document) {
  bootstrapAppShell({ windowRef: window, documentRef: window.document });
}
