// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { ResearchStatsTab } from '../../src/ui/growth-trend/ResearchStatsTab.jsx';

afterEach(cleanup);

const months = ['2026-03', '2026-04', '2026-05', '2026-06'];
const students = Array.from({ length: 3 }, (_, index) => ({
  id: `s${index + 1}`,
  studentId: `s${index + 1}`,
  name: `학생${index + 1}`,
  grade: 4,
  class: 1,
}));
const emotionData = students.flatMap((student, index) => [
  { ...student, date: '2026-03', emotion: '슬퍼', intensity: 2 + index },
  { ...student, date: '2026-03', emotion: '행복해', intensity: 3 + index },
  { ...student, date: '2026-06', emotion: '행복해', intensity: 3 + index },
  { ...student, date: '2026-06', emotion: '행복해', intensity: 4 + index },
]);
const props = {
  data: { studentData: students, emotionData, worryData: [], relationshipData: [] },
  months,
  helpers: {
    formatMonth: (month) => `${month.slice(0, 4)}년 ${Number(month.slice(5))}월`,
    getMonthFromDate: (date) => date,
    classifyEmotion: (emotion) => (emotion === '행복해' ? 'positive' : 'negative'),
  },
  isAdminMode: false,
  teacherInfo: { grade: 4, class: 1 },
  selectedSchool: '마음초',
  researchPeriod: {
    researchPreStart: '2026-03', researchPreEnd: '2026-03',
    researchPostStart: '2026-06', researchPostEnd: '2026-06',
  },
  researchPeriods: { preMonths: ['2026-03'], postMonths: ['2026-06'] },
};

describe('ResearchStatsTab', () => {
  it('renders one professional pre/post report without legacy duplicate sections', () => {
    const { container } = render(<ResearchStatsTab {...props} onApplyResearchPeriod={vi.fn()} />);
    expect(container.textContent).toContain('사전·사후 측정 월 지정');
    expect(container.querySelectorAll('input[type="month"]')).toHaveLength(2);
    // 이 픽스처는 학생 3명(대응 3쌍)이라 양측 α=.05에 도달할 수 없는 구간이다.
    // 따라서 검정을 실시하지 않았다고 표시해야 하며, "유의하지 않음"으로 적으면 안 된다.
    expect(container.textContent).toContain('검정 미실시');
    expect(container.textContent).toContain('학급 집단 4영역 정서 변화');
    expect(container.textContent).toContain('감정 가족 구성 변화');
    expect(container.textContent).toContain('반복 불편 정서 신호 변화');
    expect(container.textContent).toContain('Big Five 5요인 집단 비교');
    expect(container.textContent).toContain('학급 관계망 사전·사후 변화');
    expect(container.textContent).toContain('학급 집단 기록 행동 변화');
    expect(container.textContent).toContain('SCT·HTP 사전·사후 자료 비교');
    expect(container.textContent).toContain('자료 검증 결과');
    expect(container.textContent).toContain("효과크기 Hedges' g");
    expect(container.textContent).toContain('논문·사례연구 보고서용 결과 서술');
    expect(container.textContent).toContain('집단 사전·사후 결과');
    expect(container.textContent).toContain('전체 문안 복사');
    expect(container.textContent).toContain('IQR =');
    expect(container.textContent).not.toContain('상관분석');
    expect(container.textContent).not.toContain('Reliable Change Index');
  });

  it('shows report values with at most two decimal places except p-values', () => {
    const { container } = render(<ResearchStatsTab {...props} onApplyResearchPeriod={vi.fn()} />);
    const row = Array.from(container.querySelectorAll('.ppa-composition-table tbody tr'))
      .find((item) => item.textContent.includes('편안&에너지↑ 비율'));
    const cells = row.querySelectorAll('td');
    expect(cells[0].textContent).toBe('3명 · 50.00 (0.00)');
    expect(cells[1].textContent).toBe('3명 · 100.00 (0.00)');
    expect(cells[2].textContent).toBe('3 / 0 / 0');
    expect(cells[3].textContent).toBe('+50.00');
    expect(cells[4].textContent).toBe('-');
    expect(cells[5].textContent).toContain('분산 0 · 추론 불가');
    expect(cells[6].textContent).toBe('-');
    expect(cells[7].textContent).toBe('-');
  });

  it('includes newcomers in the primary partially overlapping class comparison', () => {
    const newcomers = Array.from({ length: 7 }, (_, index) => ({
      id: `new-${index + 1}`, studentId: `new-${index + 1}`, name: `신규${index + 1}`,
      grade: 4, class: 1,
    }));
    const newcomerEmotions = newcomers.flatMap((student) => [
      { ...student, date: '2026-06', emotion: '행복해', intensity: 4 },
      { ...student, date: '2026-06', emotion: '행복해', intensity: 5 },
    ]);
    const turnoverProps = {
      ...props,
      data: {
        ...props.data,
        studentData: [...students, ...newcomers],
        emotionData: [...emotionData, ...newcomerEmotions],
      },
    };
    const { container } = render(<ResearchStatsTab {...turnoverProps} onApplyResearchPeriod={vi.fn()} />);

    expect(container.textContent).toContain('주 분석 · 학급 전체');
    expect(container.textContent).toContain('사후 신규 7명 · 사전만 0명');
    expect(container.textContent).toContain('사전 3명과 사후 10명의 자료를 모두 사용');
    expect(container.textContent).toContain('Welch형 부분중첩 표본 t 검정');
    expect(container.querySelector('.ppa-composition-table').textContent).toContain('3 / 0 / 7');
  });

  it('switches the full-height individual table between emotion ratio metrics', () => {
    const { container } = render(<ResearchStatsTab {...props} onApplyResearchPeriod={vi.fn()} />);
    expect(container.textContent).toContain('동일 학생별 편안&에너지↑ 변화');

    fireEvent.click(Array.from(container.querySelectorAll('.ppa-metric-switch button'))
      .find((button) => button.textContent === '불편&에너지↓'));
    expect(container.textContent).toContain('학생별 불편&에너지↓ 변화');
    let firstStudentRow = container.querySelector('.ppa-student-table tbody tr');
    expect(firstStudentRow.textContent).toContain('50.00%');
    expect(firstStudentRow.textContent).toContain('0.00%');

    fireEvent.click(Array.from(container.querySelectorAll('.ppa-metric-switch button'))
      .find((button) => button.textContent === '표현 감정 종류'));
    expect(container.textContent).toContain('학생별 표현 감정 종류 변화');
    firstStudentRow = container.querySelector('.ppa-student-table tbody tr');
    expect(firstStudentRow.textContent).toContain('2.00개');
    expect(firstStudentRow.textContent).toContain('1.00개');
  });

  it('영역별 인원·비율 변화 표를 렌더하고 표본 크기에 맞는 검정 방법을 안내한다', () => {
    const { container } = render(<ResearchStatsTab {...props} />);

    expect(container.textContent).toContain('영역별 인원·비율 변화');

    // 학생 3명 = 대응 표본 3명 → Wilcoxon 양측 검정이 유의에 도달할 수 없는 구간이므로
    // 유의성 대신 비율 변화로 해석하라고 안내해야 한다.
    const readiness = container.querySelector('.ppa-readiness');
    expect(readiness).toBeTruthy();
    expect(readiness.className).toContain('is-proportionOnly');
    expect(readiness.textContent).toContain('비율 변화로만 해석');
    expect(readiness.textContent).toContain('기술통계');

    // "몇 명(몇 %)" 형식이 사전·사후 칸에 그대로 나와야 보고서에 옮겨 쓸 수 있다.
    const tables = container.querySelectorAll('.ppa-proportion-table');
    expect(tables).toHaveLength(2);
    const firstRow = tables[0].querySelector('tbody tr');
    expect(firstRow.textContent).toMatch(/\d+명 \(\d+\.\d{2}%\)/);
  });

  it('사후에 편안 영역으로 이동한 인원 변화가 표에 반영된다', () => {
    const { container } = render(<ResearchStatsTab {...props} />);
    // 사전은 슬퍼/행복해 각 1건(편안 50%), 사후는 행복해 2건(편안 100%)이므로
    // '편안 70% 이상' 구간 인원이 0명 → 3명으로 늘어야 한다.
    const bandTable = container.querySelectorAll('.ppa-proportion-table')[1];
    const highRow = Array.from(bandTable.querySelectorAll('tbody tr'))
      .find((row) => row.textContent.includes('편안 70% 이상'));
    expect(highRow).toBeTruthy();
    expect(highRow.textContent).toContain('3명');
    expect(highRow.textContent).toContain('+3명');
  });

  it('applies the four selected period boundaries from the single period control', async () => {
    const onApplyResearchPeriod = vi.fn().mockResolvedValue(undefined);
    const { container } = render(<ResearchStatsTab {...props} onApplyResearchPeriod={onApplyResearchPeriod} />);
    await act(async () => {
      fireEvent.click(Array.from(container.querySelectorAll('button')).find((button) => button.textContent.includes('분석 실행')));
    });
    expect(onApplyResearchPeriod).toHaveBeenCalledWith(props.researchPeriod);
  });
});
