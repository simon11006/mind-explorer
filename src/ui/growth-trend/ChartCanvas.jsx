import { useEffect, useRef } from 'react';

// Chart.js canvas를 선언적으로 관리 — config가 바뀌면 이전 차트를 destroy하고 새로 만든다.
// (원본 클래식 gtDraw*Chart 함수들이 매번 new Chart(ctx, {...})로 만들고
// gtDestroyAllCharts()에서 일괄 destroy하던 것과 동일한 생명주기를 컴포넌트 단위로 재현.)
export function ChartCanvas({ id, config }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !config || typeof window.Chart === 'undefined') return undefined;
    chartRef.current = new window.Chart(canvasRef.current, config);
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  return (
    <div className="chart-canvas-wrapper">
      <canvas id={id} ref={canvasRef} />
    </div>
  );
}
