import React, { useState } from 'react';
import { RecordsView } from './RecordsView.jsx';
import { applyRecordsTypeFilter, formatRelatedStudents } from '../../data/counseling-view-model.js';
import {
  getPeriodLabel, getSchoolYearRangeLabel, isRecordInPeriod, shiftPeriod, switchPeriodMode,
  sortRecordsByDateTime, buildCounselingRecordsCsv, getCounselingCsvFileName, getCounseleeLabel,
  isParentCounseling, parseRecordDate,
} from '../../data/counseling-records-export.js';

// 탭을 오가며 재마운트돼도 보던 기간·필터를 유지한다(이전 CounselingState.recordsCurrentYear/Month 역할).
const persisted = { period: null, filterType: 'all' };

export function resetRecordsViewState() {
  persisted.period = null;
  persisted.filterType = 'all';
}

function initialPeriod(now = new Date()) {
  return { mode: 'month', year: now.getFullYear(), month: now.getMonth() };
}

export function downloadTextFile(fileName, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/*
 * 상담 기록 탭. 완료된 기록 전체를 받아 기간(월별/학년도: 3월~다음 해 2월)·결과 필터를 적용하고,
 * 보고 있는 목록을 CSV로 내려받게 한다. 카드 표시 계산(buildViewModel)과 상세/삭제 동작은 classic이 넘긴다.
 */
export function RecordsViewManaged({
  completedRecords = [],
  buildViewModel = (r) => r,
  classLabel = '',
  now,
  onView,
  onScheduleFollowUp,
  onDelete,
  onAddPastRecord,
  download = downloadTextFile,
}) {
  const [period, setPeriodState] = useState(() => persisted.period || initialPeriod(now));
  const [filterType, setFilterState] = useState(persisted.filterType || 'all');

  const setPeriod = (p) => { persisted.period = p; setPeriodState(p); };
  const setFilter = (f) => { persisted.filterType = f; setFilterState(f); };

  const visible = sortRecordsByDateTime(
    applyRecordsTypeFilter(completedRecords.filter((r) => isRecordInPeriod(r, period)), filterType),
  );

  const toCard = (r) => ({
    ...buildViewModel(r),
    counseleeLabel: isParentCounseling(r) ? getCounseleeLabel(r) : null,
    relatedText: formatRelatedStudents(r.relatedStudents) || null,
    teacherOpinion: r.teacherOpinion || null,
  });

  let groups = null;
  if (period.mode === 'schoolYear') {
    groups = [];
    for (const r of visible) {
      const p = parseRecordDate(r.date);
      const key = p ? `${p.year}-${p.month}` : 'unknown';
      let g = groups[groups.length - 1];
      if (!g || g.key !== key) {
        g = { key, label: p ? `${p.year}년 ${p.month + 1}월` : '날짜 미기록', records: [] };
        groups.push(g);
      }
      g.records.push(toCard(r));
    }
  }

  const handleDownload = () => {
    if (visible.length === 0) {
      window.showAlert?.('내려받을 상담 기록이 없습니다.');
      return;
    }
    download(getCounselingCsvFileName(period, { className: classLabel }), buildCounselingRecordsCsv(visible));
  };

  return (
    <RecordsView
      records={groups ? [] : visible.map(toCard)}
      groups={groups}
      totalCount={visible.length}
      monthName={getPeriodLabel(period)}
      periodMode={period.mode}
      periodRange={period.mode === 'schoolYear' ? getSchoolYearRangeLabel(period.schoolYear) : ''}
      filterType={filterType}
      onPrevMonth={() => setPeriod(shiftPeriod(period, -1))}
      onNextMonth={() => setPeriod(shiftPeriod(period, 1))}
      onPeriodModeChange={(mode) => setPeriod(switchPeriodMode(period, mode, now || new Date()))}
      onFilterChange={setFilter}
      onDownload={handleDownload}
      onAddPastRecord={onAddPastRecord}
      onView={onView}
      onScheduleFollowUp={onScheduleFollowUp}
      onDelete={onDelete}
    />
  );
}

