import { describe, expect, it } from 'vitest';
import { bindCounselingActions, bindRecommendationActions } from '../../src/ui/emotion-flow/action-dom.js';

function button() {
  const listeners = {};
  return {
    listeners,
    parentNode: {
      replaceChild(next, prev) {
        prev.__replacement = next;
      },
    },
    cloneNode() {
      return button();
    },
    addEventListener(type, handler) {
      listeners[type] = handler;
    },
  };
}

describe('emotion action DOM adapters', () => {
  it('binds recommendation actions', () => {
    const complete = button();
    const help = button();
    const nodes = {
      'try-recommendations': complete,
      'need-more-help': help,
    };
    const doc = { getElementById: (id) => nodes[id] || null };
    const seen = [];

    const bound = bindRecommendationActions({
      documentRef: doc,
      onComplete: () => seen.push('complete'),
      onNeedHelp: () => seen.push('help'),
    });

    expect(bound).toEqual({ completeBound: true, needHelpBound: true });
    complete.__replacement.listeners.click();
    help.listeners.click({ preventDefault() {}, stopPropagation() {} });
    expect(seen).toEqual(['complete', 'help']);
  });

  it('binds counseling option actions', () => {
    const ids = ['teacher-counseling', 'ai-counseling', 'goto-board', 'check-meal'];
    const nodes = Object.fromEntries(ids.map((id) => [id, button()]));
    const doc = { getElementById: (id) => nodes[id] || null };
    const seen = [];

    const bound = bindCounselingActions({
      documentRef: doc,
      onTeacher: () => seen.push('teacher'),
      onAi: () => seen.push('ai'),
      onBoard: () => seen.push('board'),
      onMeal: () => seen.push('meal'),
    });

    expect(bound).toEqual({
      teacherBound: true,
      aiBound: true,
      boardBound: true,
      mealBound: true,
    });
    ids.forEach((id) => nodes[id].listeners.click());
    expect(seen).toEqual(['teacher', 'ai', 'board', 'meal']);
  });
});
