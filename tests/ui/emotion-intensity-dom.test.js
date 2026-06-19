import { describe, expect, it } from 'vitest';
import { bindIntensityControls } from '../../src/ui/emotion-flow/intensity-dom.js';

function fakeElement({ value = '', dataset = {} } = {}) {
  const listeners = {};
  return {
    value,
    dataset,
    listeners,
    parentNode: {
      replaceChild(next, prev) {
        prev.__replacement = next;
      },
    },
    cloneNode() {
      return fakeElement({ value: this.value, dataset: { ...this.dataset } });
    },
    addEventListener(type, handler) {
      listeners[type] = handler;
    },
  };
}

describe('bindIntensityControls', () => {
  it('binds slider and number controls through one onChange adapter', () => {
    const slider = fakeElement({ value: '2' });
    const number = fakeElement({ dataset: { value: '5' } });
    const replacements = new Map();
    const doc = {
      getElementById(id) {
        if (id !== 'intensity-slider') return null;
        return replacements.get('slider') || slider.__replacement || slider;
      },
      querySelectorAll(selector) {
        return selector === '.intensity-number' ? [number] : [];
      },
    };

    slider.parentNode.replaceChild = (next) => replacements.set('slider', next);
    number.parentNode.replaceChild = (next) => replacements.set('number', next);

    const changes = [];
    const bound = bindIntensityControls({
      documentRef: doc,
      onChange: (value, state) => changes.push({ value, state }),
    });

    expect(bound).toEqual({ sliderBound: true, numberCount: 1 });

    replacements.get('slider').value = '4';
    replacements.get('slider').listeners.input.call(replacements.get('slider'));
    replacements.get('number').listeners.click.call(replacements.get('number'));

    expect(changes.map((change) => change.value)).toEqual(['4', '5']);
    expect(changes[1].state.iconSizeEm).toBe(3.5);
    expect(replacements.get('slider').value).toBe('5');
  });
});
