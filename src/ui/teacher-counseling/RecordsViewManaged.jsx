import React, { useState } from 'react';
import { RecordsView } from './RecordsView.jsx';
import { StudentRecordPicker } from './StudentRecordPicker.jsx';
import { useClassStudents } from './CounselingConductForm.jsx';
import { buildStudentRecordGroups, getStudentCounselingCsvFileName } from '../../data/counseling-student-records.js';
import { applyRecordsTypeFilter, formatRelatedStudents } from '../../data/counseling-view-model.js';
import {
  getPeriodLabel, getSchoolYearRangeLabel, isRecordInPeriod, shiftPeriod, switchPeriodMode,
  sortRecordsByDateTime, buildCounselingRecordsCsv, getCounselingCsvFileName, getCounseleeLabel,
  isParentCounseling, parseRecordDate,
} from '../../data/counseling-records-export.js';

// 탭을 오가며 재마운트돼도 보던 기간·필터·학생을 유지한다(이전 CounselingState.recordsCurrentYear/Month 역할).
// 학생별 보기의 필터는 따로 둔다 — 월별에서 쓰던 필터가 학생의 기록을 가리지 않게.
const persisted = {};
resetRecordsViewState();

export function resetRecordsViewState() {
  persisted.period = null;
  persisted.filterType = 'all';
  persisted.byStudent = false;
  persisted.studentKey = null;
  persisted.studentFilterType = 'all';
}

function groupByMonth(records, toCard) {
  const groups = [];
  for (const r of records) {
    const p = parseRecordDate(r.date);
    const key = p ? `${p.year}-${p.month}` : 'unknown';
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      g = { key, label: p ? `${p.year}년 ${p.month + 1}월` : '날짜 미기록', records: [] };
      groups.push(g);
    }
    g.records.push(toCard(r));
  }
  return groups;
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
 * 보고 있는 목록을 CSV로 내려받게 한다. '학생별'에서는 기간과 상관없이 고른 학생의 기록을 모두 보여준다.
 * 카드 표시 계산(buildViewModel)과 상세/삭제 동작은 classic이 넘긴다.
 */
export function RecordsViewManaged({
  completedRecords = [],
  buildViewModel = (r) => r,
  classLabel = '',
  now,
  loadStudents,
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

  const [byStudent, setByStudentState] = useState(persisted.byStudent);
  const [studentKey, setStudentKeyState] = useState(persisted.studentKey);
  const [studentFilterType, setStudentFilterState] = useState(persisted.studentFilterType);

  const setStudentFilter = (f) => { persisted.studentFilterType = f; setStudentFilterState(f); };
  const selectStudent = (key) => {
    persisted.studentKey = key;
    setStudentKeyState(key);
    setStudentFilter('all');
  };
  const changeMode = (mode) => {
    const next = mode === 'student';
    persisted.byStudent = next;
    setByStudentState(next);
    if (!next) setPeriod(switchPeriodMode(period, mode, now || new Date()));
  };

  // 학생 명단은 학생별 보기에서만 불러온다. 실패하면 기록에 있는 학생들로 보여준다.
  const { students, state: studentsState } = useClassStudents(byStudent ? loadStudents : null, null);

  const toCard = (r) => ({
    ...buildViewModel(r),
    counseleeLabel: isParentCounseling(r) ? getCounseleeLabel(r) : null,
    relatedText: formatRelatedStudents(r.relatedStudents) || null,
    teacherOpinion: r.teacherOpinion || null,
  });

  const downloadRecords = (list, fileName) => {
    if (list.length === 0) {
      window.showAlert?.('내려받을 상담 기록이 없습니다.');
      return;
    }
    download(fileName, buildCounselingRecordsCsv(list));
  };

  const commonProps = {
    onPeriodModeChange: changeMode, onAddPastRecord, onView, onScheduleFollowUp, onDelete,
  };

  if (byStudent) {
    const loading = Boolean(loadStudents) && studentsState !== 'ready' && studentsState !== 'error';
    const studentGroups = loading ? [] : buildStudentRecordGroups(completedRecords, students);
    const selected = studentGroups.find((g) => g.key === studentKey) || null;
    const pick = (list) => sortRecordsByDateTime(applyRecordsTypeFilter(list, studentFilterType));
    const own = selected ? pick(selected.records) : [];
    const related = selected ? pick(selected.relatedRecords) : [];
    // 카드 이름은 번호만으로 현재 명단에서 찾으므로, 본인 기록은 고른 학생의 이름으로 고정한다.
    const toOwnCard = (r) => ({ ...toCard(r), displayName: selected.name });

    let empty = { title: '해당 조건의 상담 기록이 없어요', text: '다른 필터를 선택해보세요' };
    if (!selected) {
      empty = { title: '학생을 선택해주세요', text: '위에서 학생을 고르면 그 학생의 상담 기록이 모두 보여요' };
    } else if (selected.records.length === 0) {
      empty = { title: '아직 상담 기록이 없어요', text: `${selected.name} 학생의 상담을 기록하면 여기에 모여요` };
    }

    return (
      <RecordsView
        {...commonProps}
        periodMode="student"
        monthName={selected ? `${selected.number}번 ${selected.name}` : '학생별'}
        picker={(
          <StudentRecordPicker
            groups={studentGroups}
            selectedKey={selected?.key}
            loading={loading}
            onSelect={selectStudent}
          />
        )}
        groups={groupByMonth(own, toOwnCard)}
        totalCount={own.length}
        relatedRecords={related.map(toCard)}
        empty={loading ? null : empty}
        filterType={studentFilterType}
        onFilterChange={selected ? setStudentFilter : null}
        onDownload={selected
          ? () => downloadRecords(own, getStudentCounselingCsvFileName(selected, { className: classLabel }))
          : null}
      />
    );
  }

  const visible = sortRecordsByDateTime(
    applyRecordsTypeFilter(completedRecords.filter((r) => isRecordInPeriod(r, period)), filterType),
  );
  const groups = period.mode === 'schoolYear' ? groupByMonth(visible, toCard) : null;

  return (
    <RecordsView
      {...commonProps}
      records={groups ? [] : visible.map(toCard)}
      groups={groups}
      totalCount={visible.length}
      monthName={getPeriodLabel(period)}
      periodMode={period.mode}
      periodRange={period.mode === 'schoolYear' ? getSchoolYearRangeLabel(period.schoolYear) : ''}
      filterType={filterType}
      onPrevMonth={() => setPeriod(shiftPeriod(period, -1))}
      onNextMonth={() => setPeriod(shiftPeriod(period, 1))}
      onFilterChange={setFilter}
      onDownload={() => downloadRecords(visible, getCounselingCsvFileName(period, { className: classLabel }))}
    />
  );
}

