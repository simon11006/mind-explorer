// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { GrowthTrend } from '../../src/ui/growth-trend/GrowthTrend.jsx';

afterEach(cleanup);

const BASE_STATE = { currentSubTab: 'semester-compare', selectedSchool: '', startMonth: '', endMonth: '' };

describe('GrowthTrend (RTL)', () => {
  it('renders growth trend container', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(<GrowthTrend state={BASE_STATE} onInitialLoad={onInitialLoad} />));
    });
    expect(container.querySelector('.growth-trend-container')).toBeTruthy();
  });

  it('renders page title 성장 추이 분석', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(<GrowthTrend state={BASE_STATE} onInitialLoad={onInitialLoad} />));
    });
    expect(container.textContent).toContain('성장 추이 분석');
  });

  it('calls onInitialLoad on mount', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    await act(async () => {
      render(<GrowthTrend state={BASE_STATE} onInitialLoad={onInitialLoad} />);
    });
    expect(onInitialLoad).toHaveBeenCalledTimes(1);
  });

  it('renders teacher mode scope with 학급 label (not admin)', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} isAdminMode={false} teacherInfo={{ grade: '2', class: '3' }} onInitialLoad={onInitialLoad} />
      ));
    });
    expect(container.textContent).toContain('학급');
    expect(container.textContent).toContain('2학년 3반');
  });

  it('renders admin mode scope with school dropdown', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} isAdminMode={true} schools={['A학교', 'B학교']} onInitialLoad={onInitialLoad} />
      ));
    });
    const select = container.querySelector('#gt-school-select');
    expect(select).toBeTruthy();
    expect(container.textContent).toContain('A학교');
  });

  it('renders sub-tab buttons (non-admin sees semester-compare and research-stats)', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} isAdminMode={false} onInitialLoad={onInitialLoad} />
      ));
    });
    const tabs = container.querySelectorAll('.sub-tab-btn');
    expect(tabs.length).toBeGreaterThanOrEqual(2);
    const tabTexts = Array.from(tabs).map(t => t.textContent);
    expect(tabTexts.some(t => t.includes('학기 비교'))).toBe(true);
    expect(tabTexts.some(t => t.includes('연구 통계'))).toBe(true);
  });

  it('active tab has active class', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={{ ...BASE_STATE, currentSubTab: 'semester-compare' }} onInitialLoad={onInitialLoad} />
      ));
    });
    const activeTab = container.querySelector('.sub-tab-btn.active');
    expect(activeTab).toBeTruthy();
    expect(activeTab.textContent).toContain('학기 비교');
  });

  it('clicking a different tab calls onSwitchSubTab', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    const onSwitchSubTab = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} isAdminMode={false} onInitialLoad={onInitialLoad} onSwitchSubTab={onSwitchSubTab} />
      ));
    });
    const tabs = container.querySelectorAll('.sub-tab-btn');
    const researchTab = Array.from(tabs).find(t => t.textContent.includes('연구 통계'));
    await act(async () => {
      fireEvent.click(researchTab);
    });
    expect(onSwitchSubTab).toHaveBeenCalledWith('research-stats');
  });

  it('renders PDF and Excel export buttons', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    const onExportPDF = vi.fn();
    const onExportExcel = vi.fn();
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} onInitialLoad={onInitialLoad} onExportPDF={onExportPDF} onExportExcel={onExportExcel} />
      ));
    });
    const buttons = container.querySelectorAll('.report-btn');
    expect(buttons.length).toBe(2);
    const pdfBtn = Array.from(buttons).find(b => b.textContent.includes('PDF'));
    fireEvent.click(pdfBtn);
    expect(onExportPDF).toHaveBeenCalledTimes(1);
  });

  it('calls onApplyScope when 적용 button clicked', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    const onApplyScope = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} onInitialLoad={onInitialLoad} onApplyScope={onApplyScope} />
      ));
    });
    const applyBtn = container.querySelector('.scope-apply-btn');
    await act(async () => {
      fireEvent.click(applyBtn);
    });
    expect(onApplyScope).toHaveBeenCalledTimes(1);
  });
});
