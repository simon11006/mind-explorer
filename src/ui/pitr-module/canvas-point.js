// 화면 좌표(clientX/Y) → 캔버스 비트맵 좌표.
// 캔버스의 비트맵 크기(width/height 속성)와 화면에 보이는 크기(CSS)가 다르면, 화면 좌표를
// 그대로 쓰면 펜을 댄 곳과 다른 곳에 선이 그어진다(태블릿 1024×768에서 비트맵 높이 320,
// 보이는 높이 276 → 아래로 갈수록 최대 44px 어긋남, 2026-10-02 확인). 비율로 환산한다.
export function canvasPointFromClient(canvas, rect, clientX, clientY) {
  const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
  const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

// 캔버스 비트맵을 화면에 보이는 크기와 똑같이 맞춘다. 예전에는 최소 320으로 올려 잡아
// 보이는 높이가 그보다 작으면 비트맵과 화면이 어긋났다(그림도 세로로 눌려 보였다).
export function canvasBitmapSize(rect) {
  return {
    width: Math.max(1, Math.round(rect.width)),
    height: Math.max(1, Math.round(rect.height)),
  };
}
