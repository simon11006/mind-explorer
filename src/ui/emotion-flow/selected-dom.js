import { renderEmotionImageElement } from '../emotion-image/dom.js';

export function renderSelectedEmotion({
  documentRef = document,
  emotion,
  intensity,
  iconId,
  textId,
  translateEmotion = (name) => name,
  includeIntensity = false,
  intensityLabel = '강도',
  initialIconSize = '3em',
} = {}) {
  if (!documentRef || !emotion) {
    return false;
  }

  const iconElement = documentRef.getElementById?.(iconId);
  const textElement = documentRef.getElementById?.(textId);
  const translatedName = translateEmotion(emotion.name);

  if (iconElement) {
    iconElement.textContent = '';
    const imageElement = renderEmotionImageElement(documentRef, emotion, 'selected-emotion-image');
    if (imageElement) {
      iconElement.appendChild(imageElement);
    } else {
      iconElement.textContent = emotion.icon;
    }
    if (initialIconSize) {
      iconElement.style.fontSize = initialIconSize;
    }
  }

  if (textElement) {
    textElement.textContent = includeIntensity
      ? `${translatedName} (${intensityLabel}: ${intensity || 3})`
      : translatedName;
  }

  return Boolean(iconElement || textElement);
}
