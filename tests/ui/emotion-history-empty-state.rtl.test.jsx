// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { EmotionHistoryEmptyState } from '../../src/ui/emotion-history/EmotionHistoryView.jsx';

afterEach(() => {
  cleanup();
  delete window.openModule;
});

describe('EmotionHistoryEmptyState (RTL)', () => {
  it('renders the empty state container', () => {
    const { container } = render(<EmotionHistoryEmptyState />);
    expect(container.querySelector('.emotion-history-react')).toBeTruthy();
    expect(container.querySelector('.empty-emotions-main-container')).toBeTruthy();
  });

  it('renders three feature items', () => {
    const { container } = render(<EmotionHistoryEmptyState />);
    expect(container.querySelectorAll('.feature-item').length).toBe(3);
  });

  it('renders the record button', () => {
    const { container } = render(<EmotionHistoryEmptyState />);
    expect(container.querySelector('button.empty-emotions-btn')).toBeTruthy();
  });

  it('calls window.openModule("emotion") when button clicked', () => {
    const openModule = vi.fn();
    window.openModule = openModule;
    const { container } = render(<EmotionHistoryEmptyState />);
    fireEvent.click(container.querySelector('button.empty-emotions-btn'));
    expect(openModule).toHaveBeenCalledWith('emotion');
  });

  it('does not throw when window.openModule is absent', () => {
    const { container } = render(<EmotionHistoryEmptyState />);
    expect(() => {
      fireEvent.click(container.querySelector('button.empty-emotions-btn'));
    }).not.toThrow();
  });
});
