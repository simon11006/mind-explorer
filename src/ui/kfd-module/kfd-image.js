export const KFD_PEN_COLOR = '#000000';
export const toGrayPixel = (r, g, b) => Math.round(0.299 * r + 0.587 * g + 0.114 * b);

/** 업로드 이미지 → 흰 배경 + 그레이스케일 dataURL. KFD는 무채색 검사라 색을 정규화한다. */
export function toGrayscaleDataUrl(image, maxSize = 1024) {
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < data.data.length; i += 4) {
    const g = toGrayPixel(data.data[i], data.data[i + 1], data.data[i + 2]);
    data.data[i] = data.data[i + 1] = data.data[i + 2] = g;
  }
  ctx.putImageData(data, 0, 0);
  return canvas.toDataURL('image/png');
}
