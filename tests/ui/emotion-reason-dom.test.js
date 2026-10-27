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

  // 교사 설정(예: 50자)은 화면을 연 뒤 비동기로 불러온다. 연결할 때의 값(기본 30)을
  // 붙잡아 두면 입력 중 카운터가 "30자"로 바뀌고 30자에서 버튼이 켜졌다(2026-10-28 확인).
  it('reads the latest minimum on every input when minLength is a getter', () => {
    const submit = element();
    const input = element();
    const counter = element();
    const nodes = { 'submit-emotion': submit, 'emotion-reason-input': input, 'reason-char-counter': counter };
    const doc = { getElementById: (id) => nodes[id] || null, createElement: () => element() };
    const settings = { min: 30 };

    bindReasonControls({ documentRef: doc, minLength: () => settings.min, onSubmit() {} });
    settings.min = 50;
    input.value = 'ㄱ'.repeat(35);
    input.listeners.input.call(input);

    expect(counter.textContent).toBe('35 / 50자 이상 입력해주세요');
    expect(submit.disabled).toBe(true);
  });
});
