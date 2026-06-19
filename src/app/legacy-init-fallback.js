export function installLegacyInitFallback({
  windowRef = window,
  delayMs = 1000,
  schedule = (callback, timeout) => windowRef.setTimeout(callback, timeout),
} = {}) {
  if (!windowRef || typeof windowRef.addEventListener !== 'function') {
    return false;
  }

  windowRef.addEventListener('load', () => {
    schedule(() => {
      if (windowRef.AppState?.currentScreen) {
        return;
      }

      if (typeof windowRef.initApp === 'function') {
        windowRef.initApp();
      }
    }, delayMs);
  });

  return true;
}

if (typeof window !== 'undefined') {
  installLegacyInitFallback({ windowRef: window });
}
