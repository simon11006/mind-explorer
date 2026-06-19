import { describe, expect, it } from 'vitest';
import { applyAppShell, isNewShellEnabled } from '../src/shell/app-shell.js';

describe('app-shell bootstrap', () => {
  it('enables shell from local storage flag', () => {
    const storage = {
      getItem(key) {
        return key === 'useNewShell' ? 'true' : null;
      },
    };

    expect(isNewShellEnabled({ storage, locationRef: { search: '' } })).toBe(true);
  });

  it('enables shell from URL flag', () => {
    const storage = { getItem: () => null };

    expect(isNewShellEnabled({ storage, locationRef: { search: '?shell=new' } })).toBe(true);
  });

  it('applies scoped shell class and stylesheet once', () => {
    const links = [];
    const classNames = new Set();
    const documentRef = {
      documentElement: {
        classList: {
          add: (className) => classNames.add(className),
          contains: (className) => classNames.has(className),
        },
      },
      head: {
        querySelectorAll: (selector) =>
          selector === 'link[href="shell.css"]' ? links : [],
        querySelector: (selector) =>
          selector === 'link[href="shell.css"]' ? links[0] || null : null,
        appendChild: (node) => links.push(node),
      },
      createElement: () => ({ rel: '', href: '' }),
    };

    expect(applyAppShell({ documentRef, cssHref: 'shell.css' })).toBe(true);
    expect(applyAppShell({ documentRef, cssHref: 'shell.css' })).toBe(true);

    expect(documentRef.documentElement.classList.contains('app-shell')).toBe(true);
    expect(links).toHaveLength(1);
  });
});
