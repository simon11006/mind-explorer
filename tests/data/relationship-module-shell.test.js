import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RelationshipModuleShell } from '../../src/ui/relationship-module/RelationshipModuleShell.jsx';

describe('RelationshipModuleShell', () => {
  it('renders the four module-content screens with required IDs', () => {
    const html = renderToStaticMarkup(React.createElement(RelationshipModuleShell));
    expect(html).toContain('id="relationship-intro"');
    expect(html).toContain('id="relationship-question"');
    expect(html).toContain('id="relationship-complete"');
    expect(html).toContain('id="relationship-result"');
  });

  it('renders classic-script hook IDs used by relationship-module.js', () => {
    const html = renderToStaticMarkup(React.createElement(RelationshipModuleShell));
    [
      'start-relationship-test', 'relationship-progress-bar', 'relationship-progress-percent',
      'relationship-question-title', 'relationship-question-description', 'relationship-question-instruction',
      'relationship-friends-container', 'prev-relationship-question', 'next-relationship-question',
      'relationship-question-back-btn', 'relationship-complete-message', 'show-relationship-result',
    ].forEach((id) => {
      expect(html, id).toContain(`id="${id}"`);
    });
  });

  it('renders all 6 friendship category options in the intro guide', () => {
    const html = renderToStaticMarkup(React.createElement(RelationshipModuleShell));
    [
      'modules.friendship.categories.study', 'modules.friendship.categories.play',
      'modules.friendship.categories.support', 'modules.friendship.categories.leader',
      'modules.friendship.categories.trust', 'modules.friendship.categories.avoid',
    ].forEach((key) => {
      expect(html, key).toContain(`data-i18n="${key}"`);
    });
  });

  it('leaves dynamic containers empty for classic-script rendering', () => {
    const html = renderToStaticMarkup(React.createElement(RelationshipModuleShell));
    expect(html.match(/<div id="relationship-friends-container"[^>]*><\/div>/)).not.toBeNull();
    expect(html.match(/<div id="relationship-complete-message"[^>]*><\/div>/)).not.toBeNull();
  });
});
