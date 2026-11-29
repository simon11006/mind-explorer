import React from 'react';

/* 상담 기록 '학생별' 보기의 학생 선택 버튼들. 숫자는 그 학생 본인의 상담 기록 건수다. */
export function StudentRecordPicker({ groups = [], selectedKey = null, loading = false, onSelect = () => {} }) {
  if (loading) return <p className="records-student-loading" role="status">학생 목록을 불러오는 중...</p>;
  return (
    <div className="records-student-picker" role="group" aria-label="학생 선택">
      {groups.map((g) => {
        const active = g.key === selectedKey;
        const classes = ['records-student-chip'];
        if (active) classes.push('is-active');
        if (g.records.length === 0) classes.push('is-empty');
        return (
          <button
            key={g.key}
            type="button"
            className={classes.join(' ')}
            aria-pressed={active}
            title={g.inRoster ? undefined : '현재 학생 명단에 없는 이름으로 저장된 기록이에요'}
            onClick={() => onSelect(g.key)}
          >
            {`${g.number}번 ${g.name}`}
            {g.inRoster ? null : <span className="records-pick-former">명단에 없음</span>}
            <span className="records-pick-count">{`${g.records.length}건`}</span>
          </button>
        );
      })}
    </div>
  );
}
