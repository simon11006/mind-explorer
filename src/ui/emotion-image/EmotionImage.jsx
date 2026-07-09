import React from 'react';
import { resolveEmotionImage } from '../../data/emotion-images.js';

export function getEmotionImageSrc(emotion) {
  return resolveEmotionImage(emotion);
}

export function EmotionImage({ emotion, className = '', alt, fallback = true }) {
  const src = getEmotionImageSrc(emotion);
  if (!src) {
    return fallback ? <span className={className}>{emotion?.icon || ''}</span> : null;
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt || emotion?.name || '감정'}
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}
