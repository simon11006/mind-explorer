import { describe, it, expect } from 'vitest';
import { computeMeasurement, renderMeasurementHTML } from '../../src/ui/measurement-view.js';

const R = (key, emotion, intensity, date, name) => ({
  studentId: key, name, emotion, intensity, date,
});

describe('computeMeasurement', () => {
  it('학생별로 묶어 지표 계산 + 학급 요약', () => {
    const emotions = [
      R('s1', '행복해', 3, '2026-03-01', '가가'),
      R('s1', '슬퍼', 4, '2026-03-02', '가가'),
      R('s2', '화가 나', 5, '2026-03-01', '나나'),
    ];
    const r = computeMeasurement({ emotions });
    expect(r.classSummary.studentCount).toBe(2);
    expect(r.classSummary.recordCount).toBe(3);
    expect(r.students.find((s) => s.key === 's1').granularity.distinctEmotions).toBe(2);
    expect(r.classSummary.distribution.counts.negative).toBe(2); // 슬퍼, 화가나
  });

  it('빈 입력 안전', () => {
    const r = computeMeasurement({ emotions: [] });
    expect(r.classSummary.studentCount).toBe(0);
    expect(r.students).toEqual([]);
  });
});

describe('renderMeasurementHTML', () => {
  it('요약/분포/표 + 면책문구 포함', () => {
    const emotions = [R('s1', '행복해', 3, '2026-03-01', '가가')];
    const html = renderMeasurementHTML(computeMeasurement({ emotions }));
    expect(html).toContain('진단이 아니라');
    expect(html).toContain('감정 분포');
    expect(html).toContain('학생별 마음 지표');
  });

  it('학생 이름을 XSS 이스케이프', () => {
    const emotions = [R('s1', '행복해', 3, '2026-03-01', '<script>x</script>')];
    const html = renderMeasurementHTML(computeMeasurement({ emotions }));
    expect(html).not.toContain('<script>x</script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
