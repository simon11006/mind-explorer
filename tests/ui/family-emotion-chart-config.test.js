import { describe, it, expect, vi } from 'vitest';
import { buildFamilyEmotionChartConfig } from '../../src/ui/teacher-today/family-emotion-chart-config.js';

const GROUPS = [
  { family: 'joy', title: '기쁘고 신나는 마음', emoji: '😊', color: '#F59E0B', count: 2, records: [] },
  { family: 'sad', title: '슬프고 외로운 마음', emoji: '😢', color: '#3B82F6', count: 1, records: [] },
];

describe('buildFamilyEmotionChartConfig', () => {
  it('가족마다 조각 하나씩인 도넛차트를 만든다', () => {
    const config = buildFamilyEmotionChartConfig(GROUPS, { onSelectFamily: () => {} });
    expect(config.type).toBe('doughnut');
    expect(config.data.datasets[0].data).toEqual([2, 1]);
    expect(config.data.datasets[0].backgroundColor).toEqual(['#F59E0B', '#3B82F6']);
    expect(config.data.labels[0]).toContain('기쁘고 신나는 마음');
  });

  it('조각 클릭 시 해당 가족 키로 onSelectFamily를 호출한다', () => {
    const onSelectFamily = vi.fn();
    const config = buildFamilyEmotionChartConfig(GROUPS, { onSelectFamily });
    config.options.onClick({}, [{ index: 1 }]);
    expect(onSelectFamily).toHaveBeenCalledWith('sad');
  });

  it('클릭한 조각이 없으면 아무것도 하지 않는다', () => {
    const onSelectFamily = vi.fn();
    const config = buildFamilyEmotionChartConfig(GROUPS, { onSelectFamily });
    config.options.onClick({}, []);
    expect(onSelectFamily).not.toHaveBeenCalled();
  });

  it('가족이 없으면 "감정 기록 없음" 플레이스홀더 도넛을 반환한다', () => {
    const config = buildFamilyEmotionChartConfig([], {});
    expect(config.data.labels).toEqual(['감정 기록 없음']);
    expect(config.options.plugins.legend.display).toBe(false);
  });

  it('툴팁 라벨에 가족명·인원·퍼센트가 들어간다', () => {
    const config = buildFamilyEmotionChartConfig(GROUPS, {});
    const label = config.options.plugins.tooltip.callbacks.label({ dataIndex: 0, parsed: 2 });
    expect(label).toBe('😊 기쁘고 신나는 마음: 2명 (67%)');
  });
});
