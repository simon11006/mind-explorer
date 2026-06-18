import React from 'react';

export function LegacyTestModuleShell({ html, moduleId }) {
  return (
    <div
      className="legacy-test-module-shell"
      data-legacy-module-id={moduleId}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
