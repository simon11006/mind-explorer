import React from 'react';

function StudentOption({ group }) {
  return <option value={group.key}>{`${group.number}번 ${group.name} (${group.records.length}건)`}</option>;
}

/*
 * 상담 기록 '학생별' 보기의 학생 선택 칸. 누르면 스크롤 목록이 열린다.
 * 괄호 안 숫자는 그 학생 본인의 상담 기록 건수다.
 */
export function StudentRecordPicker({ groups = [], selectedKey = null, loading = false, onSelect = () => {} }) {
  const current = groups.filter((g) => g.inRoster);
  const former = groups.filter((g) => !g.inRoster);
  return (
    <select
      className="records-pick-select"
      aria-label="학생 선택"
      value={selectedKey || ''}
      disabled={loading}
      onChange={(event) => onSelect(event.target.value)}
    >
      <option value="" disabled>{loading ? '학생 목록을 불러오는 중...' : '학생을 선택하세요'}</option>
      {current.map((g) => <StudentOption key={g.key} group={g} />)}
      {former.length > 0 ? (
        <optgroup label="현재 명단에 없음">
          {former.map((g) => <StudentOption key={g.key} group={g} />)}
        </optgroup>
      ) : null}
    </select>
  );
}
