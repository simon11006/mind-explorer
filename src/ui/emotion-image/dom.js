import { resolveEmotionImage } from '../../data/emotion-images.js';

export function getEmotionImageSrc(emotion) {
  return resolveEmotionImage(emotion);
}

export function renderEmotionImageElement(documentRef, emotion, className = 'emotion-image') {
  const src = getEmotionImageSrc(emotion);
  if (!documentRef || !src || typeof documentRef.createElement !== 'function') return null;
  const img = documentRef.createElement('img');
  img.className = className;
  img.src = src;
  img.alt = emotion?.name || '감정';
  img.decoding = 'async';
  img.draggable = false;
  return img;
}
