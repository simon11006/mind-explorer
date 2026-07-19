// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, fireEvent, cleanup, act } from '@testing-library/react';
import { GrowthTrend } from '../../src/ui/growth-trend/GrowthTrend.jsx';

afterEach(cleanup);

const BASE_STATE = { currentSubTab: 'research-stats', selectedSchool: '', startMonth: '', endMonth: '' };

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

  it('renders a single teacher analysis context without duplicate scope controls', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} isAdminMode={false} teacherInfo={{ grade: '2', class: '3' }} onInitialLoad={onInitialLoad} />
      ));
    });
    expect(container.textContent).toContain('분석 대상');
    expect(container.textContent).toContain('2학년 3반');
    expect(container.querySelector('.growth-trend-scope')).toBeNull();
  });

  it('hides the period scope panel on research-stats since that tab has its own period picker', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} isAdminMode={true} schools={['A학교', 'B학교']} onInitialLoad={onInitialLoad} />
      ));
    });
    expect(container.querySelector('.growth-trend-scope')).toBeNull();
    expect(container.querySelector('#gt-school-select')).toBeNull();
  });

  it('renders admin mode period scope on non-research-stats tabs without a school dropdown', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend
          state={{ ...BASE_STATE, currentSubTab: 'school-wide' }}
          isAdminMode={true}
          schools={['A학교', 'B학교']}
          onInitialLoad={onInitialLoad}
        />
      ));
    });
    expect(container.querySelector('.growth-trend-scope')).toBeTruthy();
    expect(container.querySelector('#gt-school-select')).toBeNull();
  });

  it('syncs school scope from the header adminFiltersChanged event', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    const onApplyScope = vi.fn().mockResolvedValue(undefined);
    await act(async () => {
      render(
        <GrowthTrend
          state={{ ...BASE_STATE, currentSubTab: 'school-wide' }}
          isAdminMode={true}
          schools={['A학교', 'B학교']}
          onInitialLoad={onInitialLoad}
          onApplyScope={onApplyScope}
        />
      );
    });
    await act(async () => {
      window.dispatchEvent(new CustomEvent('adminFiltersChanged', { detail: { school: 'B학교', grade: '', class: '' } }));
    });
    expect(onApplyScope).toHaveBeenCalledWith(expect.objectContaining({ selectedSchool: 'B학교' }));
  });

  it('does not render redundant sub-tabs in teacher mode', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} isAdminMode={false} onInitialLoad={onInitialLoad} />
      ));
    });
    const tabs = container.querySelectorAll('.sub-tab-btn');
    expect(tabs).toHaveLength(0);
  });

  it('active tab has active class', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} isAdminMode onInitialLoad={onInitialLoad} />
      ));
    });
    const activeTab = container.querySelector('.sub-tab-btn.active');
    expect(activeTab).toBeTruthy();
    expect(activeTab.textContent).toContain('사전·사후 분석');
  });

  it('clicking a different tab calls onSwitchSubTab', async () => {
    const onInitialLoad = vi.fn().mockResolvedValue(undefined);
    const onSwitchSubTab = vi.fn().mockResolvedValue(undefined);
    let container;
    await act(async () => {
      ({ container } = render(
        <GrowthTrend state={BASE_STATE} isAdminMode onInitialLoad={onInitialLoad} onSwitchSubTab={onSwitchSubTab} />
      ));
    });
    const tabs = container.querySelectorAll('.sub-tab-btn');
    const semesterTab = Array.from(tabs).find(t => t.textContent.includes('학기 비교'));
    await act(async () => {
      fireEvent.click(semesterTab);
    });
    expect(onSwitchSubTab).toHaveBeenCalledWith('semester-compare');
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
        <GrowthTrend
          state={{ ...BASE_STATE, currentSubTab: 'school-wide' }}
          isAdminMode
          onInitialLoad={onInitialLoad}
          onApplyScope={onApplyScope}
        />
      ));
    });
    const applyBtn = container.querySelector('.scope-apply-btn');
    await act(async () => {
      fireEvent.click(applyBtn);
    });
    expect(onApplyScope).toHaveBeenCalledTimes(1);
  });
});
