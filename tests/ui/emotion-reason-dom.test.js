import { describe, expect, it } from 'vitest';
import { bindReasonControls } from '../../src/ui/emotion-flow/reason-dom.js';

function element({ value = '', dataset = {}, classNames = [] } = {}) {
  const listeners = {};
  return {
    value,
    dataset,
    disabled: false,
    textContent: '',
    style: {},
    listeners,
    nextSibling: null,
    parentNode: {
      insertBefore(node) {
        this.inserted = node;
      },
    },
    classList: {
      contains(name) {
        return classNames.includes(name);
      },
    },
    addEventListener(type, handler) {
      listeners[type] = handler;
    },
  };
}

describe('bindReasonControls', () => {
  it('binds submit, common-reason, and input events', () => {
    const submit = element();
    const input = element({ value: 'abc' });
    const commonReasons = element();
    const reasonButton = element({ dataset: { reason: '친구와 놀아서' }, classNames: ['common-reason-btn'] });
    const nodes = {
      'submit-emotion': submit,
      'emotion-reason-input': input,
      'common-reasons': commonReasons,
    };
    const doc = {
      getElementById(id) {
        return nodes[id] || null;
      },
      createElement() {
        return element();
      },
    };

    const seen = [];
    const bound = bindReasonControls({
      documentRef: doc,
      minLength: 5,
      onSubmit: () => seen.push(['submit']),
      onCommonReason: (reason) => seen.push(['reason', reason]),
      onInput: (value) => seen.push(['input', value]),
    });

    expect(bound).toEqual({ inputBound: true, commonReasonsBound: true, submitBound: true });
    submit.listeners.click();
    commonReasons.listeners.click({ target: reasonButton });
    input.value = 'abcdef';
    input.listeners.input.call(input);

    expect(seen).toEqual([
      ['submit'],
      ['reason', '친구와 놀아서'],
      ['input', 'abcdef'],
    ]);
    expect(submit.disabled).toBe(false);
  });
});
