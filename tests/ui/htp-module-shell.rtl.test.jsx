// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { HtpModuleShell } from '../../src/ui/htp-module/HtpModuleShell.jsx';

afterEach(() => {
  cleanup();
  delete window.htpFlowSetScreen;
  delete window.startHtpAdventure;
});

describe('HtpModuleShell (RTL)', () => {
  it('renders htp-intro visible and the other four screens hidden by default', () => {
    const { container } = render(<HtpModuleShell />);
    expect(container.querySelector('#htp-intro').className).not.toContain('hidden');
    expect(container.querySelector('#htp-drawing').className).toContain('hidden');
    expect(container.querySelector('#htp-questions').className).toContain('hidden');
    expect(container.querySelector('#htp-complete').className).toContain('hidden');
    expect(container.querySelector('#htp-result').className).toContain('hidden');
  });

  it('registers the window.htpFlowSetScreen bridge that showHtpStep() calls', () => {
    render(<HtpModuleShell />);
    expect(typeof window.htpFlowSetScreen).toBe('function');
  });

  it('clicking start-htp calls window.startHtpAdventure (classic, unchanged)', () => {
    window.startHtpAdventure = vi.fn();
    const { container } = render(<HtpModuleShell />);
    fireEvent.click(container.querySelector('#start-htp'));
    expect(window.startHtpAdventure).toHaveBeenCalledTimes(1);
  });

  it('the bridge switches which of the five screens is visible, matching showHtpStep()', () => {
    const { container } = render(<HtpModuleShell />);
    act(() => { window.htpFlowSetScreen('drawing'); });
    expect(container.querySelector('#htp-intro').className).toContain('hidden');
    expect(container.querySelector('#htp-drawing').className).not.toContain('hidden');

    act(() => { window.htpFlowSetScreen('questions'); });
    expect(container.querySelector('#htp-drawing').className).toContain('hidden');
    expect(container.querySelector('#htp-questions').className).not.toContain('hidden');

    act(() => { window.htpFlowSetScreen('complete'); });
    expect(container.querySelector('#htp-questions').className).toContain('hidden');
    expect(container.querySelector('#htp-complete').className).not.toContain('hidden');

    act(() => { window.htpFlowSetScreen('result'); });
    expect(container.querySelector('#htp-complete').className).toContain('hidden');
    expect(container.querySelector('#htp-result').className).not.toContain('hidden');

    act(() => { window.htpFlowSetScreen('intro'); });
    expect(container.querySelector('#htp-result').className).toContain('hidden');
    expect(container.querySelector('#htp-intro').className).not.toContain('hidden');
  });

  it('keeps #htp-drawing and #htp-questions children as stable, always-mounted static markup', () => {
    // htp-module.js's setupHtpEvents()/setupFileUploadForDrawing() bind listeners once via
    // data-event-bound guards and expect these nodes to never be unmounted/recreated by React.
    const { container } = render(<HtpModuleShell />);
    const canvas = container.querySelector('#htp-canvas');
    const submitDrawingBtn = container.querySelector('#submit-drawing');
    const questionsContainer = container.querySelector('#htp-questions-container');

    act(() => { window.htpFlowSetScreen('drawing'); });
    act(() => { window.htpFlowSetScreen('questions'); });
    act(() => { window.htpFlowSetScreen('intro'); });
    act(() => { window.htpFlowSetScreen('drawing'); });

    expect(container.querySelector('#htp-canvas')).toBe(canvas);
    expect(container.querySelector('#submit-drawing')).toBe(submitDrawingBtn);
    expect(container.querySelector('#htp-questions-container')).toBe(questionsContainer);
  });

  it('leaves #htp-complete and #htp-result empty regardless of screen (classic-owned content holes)', () => {
    const { container } = render(<HtpModuleShell />);
    act(() => { window.htpFlowSetScreen('complete'); });
    expect(container.querySelector('#htp-complete').children.length).toBe(0);
    act(() => { window.htpFlowSetScreen('result'); });
    expect(container.querySelector('#htp-result').children.length).toBe(0);
  });
});
