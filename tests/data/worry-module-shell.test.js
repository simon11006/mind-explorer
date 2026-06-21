import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorryModuleShell } from '../../src/ui/worry-module/WorryModuleShell.jsx';

describe('WorryModuleShell', () => {
  it('renders the three module-content screens with required IDs', () => {
    const html = renderToStaticMarkup(React.createElement(WorryModuleShell));
    expect(html).toContain('id="worry-list"');
    expect(html).toContain('id="worry-write"');
    expect(html).toContain('id="worry-view"');
  });

  it('renders classic-script hook IDs used by worry-module.js', () => {
    const html = renderToStaticMarkup(React.createElement(WorryModuleShell));
    [
      'search-type', 'search-input', 'search-btn', 'reset-search-btn', 'write-post-btn',
      'posts-container', 'pagination',
      'post-title', 'post-content', 'submit-post', 'cancel-post',
      'view-post-title', 'view-post-date', 'view-post-author', 'view-post-content',
      'like-post', 'like-count', 'solve-post', 'post-manage-buttons', 'edit-post', 'delete-post',
      'comments', 'comment-input', 'submit-comment', 'back-to-list',
      'worry-module-footer', 'worry-back-btn',
    ].forEach((id) => {
      expect(html, id).toContain(`id="${id}"`);
    });
  });

  it('leaves dynamic list containers empty for classic-script rendering', () => {
    const html = renderToStaticMarkup(React.createElement(WorryModuleShell));
    expect(html.match(/<tbody id="posts-container"[^>]*><\/tbody>/)).not.toBeNull();
    expect(html.match(/<div id="pagination"[^>]*><\/div>/)).not.toBeNull();
    expect(html.match(/<div id="comments"[^>]*><\/div>/)).not.toBeNull();
  });
});
