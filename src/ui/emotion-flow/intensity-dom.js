import { getIntensityViewState } from './intensity-state.js';

function replaceWithClone(element) {
  if (!element || !element.parentNode || typeof element.cloneNode !== 'function') {
    return element;
  }
  const clone = element.cloneNode(true);
  element.parentNode.replaceChild(clone, element);
  return clone;
}

export function bindIntensityControls({ documentRef, onChange } = {}) {
  const doc = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!doc || typeof onChange !== 'function') {
    return { sliderBound: false, numberCount: 0 };
  }

  const originalSlider = doc.getElementById?.('intensity-slider');
  const slider = replaceWithClone(originalSlider);
  let sliderBound = false;

  if (slider && typeof slider.addEventListener === 'function') {
    slider.addEventListener('input', function onSliderInput() {
      const state = getIntensityViewState(this.value);
      onChange(String(state.value), state);
    });
    sliderBound = true;
  }

  const numbers = Array.from(doc.querySelectorAll?.('.intensity-number') || []);
  let numberCount = 0;

  numbers.forEach((number) => {
    const nextNumber = replaceWithClone(number);
    if (!nextNumber || typeof nextNumber.addEventListener !== 'function') {
      return;
    }
    nextNumber.addEventListener('click', function onIntensityNumberClick() {
      const state = getIntensityViewState(this.dataset?.value);
      const currentSlider = doc.getElementById?.('intensity-slider');
      if (currentSlider) {
        currentSlider.value = String(state.value);
      }
      onChange(String(state.value), state);
    });
    numberCount += 1;
  });

  return { sliderBound, numberCount };
}
