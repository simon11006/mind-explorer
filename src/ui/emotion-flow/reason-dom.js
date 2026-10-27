import { getReasonCounterState } from './reason-state.js';

export function ensureReasonCounter({ documentRef, minLength = 30 } = {}) {
  const doc = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!doc) return null;
  let counter = doc.getElementById?.('reason-char-counter');
  if (counter) return counter;

  const input = doc.getElementById?.('emotion-reason-input');
  if (!input || !input.parentNode || typeof doc.createElement !== 'function') {
    return null;
  }
  counter = doc.createElement('div');
  counter.id = 'reason-char-counter';
  counter.style.cssText = 'font-size:0.82rem;margin-top:6px;text-align:right;transition:color 0.2s;';
  input.parentNode.insertBefore(counter, input.nextSibling);
  return counter;
}

export function applyReasonCounterState({ documentRef, length, minLength = 30 } = {}) {
  const doc = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!doc) return null;
  const counter = ensureReasonCounter({ documentRef: doc, minLength });
  const state = getReasonCounterState(length, minLength);
  if (counter) {
    counter.style.color = state.color;
    counter.textContent = state.text;
  }
  const submit = doc.getElementById?.('submit-emotion');
  if (submit) {
    submit.disabled = state.submitDisabled;
  }
  return state;
}

export function bindReasonControls({
  documentRef,
  minLength = 30,
  onInput,
  onCommonReason,
  onSubmit,
} = {}) {
  const doc = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!doc) return { inputBound: false, commonReasonsBound: false, submitBound: false };

  const submit = doc.getElementById?.('submit-emotion');
  const commonReasons = doc.getElementById?.('common-reasons');
  const input = doc.getElementById?.('emotion-reason-input');

  let submitBound = false;
  if (submit && typeof submit.addEventListener === 'function' && typeof onSubmit === 'function') {
    submit.addEventListener('click', onSubmit);
    submitBound = true;
  }

  let commonReasonsBound = false;
  if (commonReasons && typeof commonReasons.addEventListener === 'function') {
    commonReasons.addEventListener('click', (event) => {
      const target = event?.target;
      if (target?.classList?.contains?.('common-reason-btn')) {
        onCommonReason?.(target.dataset?.reason);
      }
    });
    commonReasonsBound = true;
  }

  let inputBound = false;
  if (input && typeof input.addEventListener === 'function') {
    // minLength는 숫자 또는 함수. 교사 설정은 연결 뒤에 비동기로 도착하므로 함수면 입력마다 다시 읽는다.
    const currentMin = () => (typeof minLength === 'function' ? minLength() : minLength);
    input.addEventListener('input', function onReasonInput() {
      const value = this.value || '';
      applyReasonCounterState({ documentRef: doc, length: value.length, minLength: currentMin() });
      onInput?.(value);
    });
    inputBound = true;
  }

  return { inputBound, commonReasonsBound, submitBound };
}
