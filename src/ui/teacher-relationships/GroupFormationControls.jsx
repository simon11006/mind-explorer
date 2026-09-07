import React, { useEffect, useState } from 'react';

// 교우관계 소시오그램 학생 목록 — app-classic import는 테스트 환경 부작용이 커서 피하고
// (TeacherRelationshipsView.jsx의 getTeacherClassInfo()와 같은 관례), window 전역을
// 직접 읽는다.
function getRosterStudents() {
  if (typeof window === 'undefined') return [];
  return window.TeacherRelationship?.sociogramData?.nodes || [];
}

function computeUniformGroupCount(studentCount, groupSize) {
  if (!studentCount || !groupSize) return 0;
  return Math.ceil(studentCount / groupSize);
}

function evenSplit(total, count) {
  if (count <= 0) return [];
  const base = Math.floor(total / count);
  const remainder = total % count;
  return Array.from({ length: count }, (_, i) => base + (i < remainder ? 1 : 0));
}

// 균등 모드(모둠별 인원 직접 지정을 안 쓸 때)의 실제 모둠 정원 — createOptimalGroups가
// 계산하는 방식과 반드시 같아야 한다: 마지막 모둠만 나머지 인원을 받고, 그 앞 모둠들은
// groupSize 그대로. 이전엔 모든 모둠을 똑같이 groupSize로 취급해서, 인원이 딱 나눠떨어지지
// 않는 학급(예: 17명÷4명)의 마지막(더 작은) 모둠에도 핀을 groupSize만큼 받아줬다 —
// 실제 생성 시점엔 createOptimalGroups가 그 초과분을 경고만 남기고 조용히 버렸다
// (2026-09-07, 코드 리뷰에서 발견: 이 기능이 고치려던 바로 그 "핀이 무시됨" 문제를
// 우회 없이 재현하고 있었음).
function uniformGroupCapacity(studentCount, groupSize, groupCount, groupNumber) {
  if (groupCount <= 0) return 0;
  return groupNumber < groupCount ? groupSize : studentCount - groupSize * (groupCount - 1);
}

/**
 * "AI 모둠 구성 추천"의 옵션 컨트롤 — 기존 모둠 인원 select/성별·학습수준 체크박스에
 * (1) 모둠별 인원 직접 지정, (2) 학생 수동 배치(핀) 기능을 더한다.
 * "생성"을 누르면 onGenerate({ groupSizes, pins })를 호출한다 — groupSizes는 커스텀
 * 모드가 아니면 null(기존처럼 #group-size select 값을 classic이 직접 읽음).
 */
export function GroupFormationControls({ onGenerate = () => {} }) {
  const students = getRosterStudents();
  const studentCount = students.length;
  // 소시오그램 노드 배열은 조회 순서에 따라 달라질 수 있으므로, 교사가 빠르게 찾을 수
  // 있도록 선택 목록에서는 항상 출석번호 오름차순으로 보여 준다. 원본 배열은 건드리지
  // 않아 기존 분석/생성 로직의 순서는 그대로 보존한다.
  const sortedStudents = [...students].sort((a, b) => Number(a.id) - Number(b.id));

  // window.TeacherRelationship.sociogramData.nodes는 비동기로(classic 코드가 Firestore를
  // 조회한 뒤) 채워지고, 이 컴포넌트는 전역을 직접 읽을 뿐이라 그 변화를 구독할 방법이
  // 없다 — React는 "관련 없는 전역이 바뀌었으니 다시 그려라"를 알 도리가 없다. 그래서
  // 학생 목록이 비어 있는 동안만 짧은 간격으로 재렌더를 유도해 데이터가 채워졌는지
  // 확인한다(채워지면 studentCount>0이 되어 아래 effect가 스스로 멈춘다). 이게 없으면
  // 페이지를 새로고침한 뒤 다른 조작(체크박스 클릭 등)을 먼저 하기 전까지 "학생 수동
  // 배치" 드롭다운이 영영 비어 있었다(2026-09-07, 실제 교사 계정 라이브 검증에서 발견).
  const [, forceRosterRecheck] = useState(0);
  useEffect(() => {
    if (studentCount > 0) return undefined;
    const id = setInterval(() => forceRosterRecheck((t) => t + 1), 400);
    return () => clearInterval(id);
  }, [studentCount]);

  const [groupSize, setGroupSize] = useState(4);
  const [manualSizeMode, setManualSizeMode] = useState(false);
  const [groupCount, setGroupCount] = useState(4);
  const [perGroupSizes, setPerGroupSizes] = useState(evenSplit(studentCount, 4));
  const [pins, setPins] = useState([]);
  const [pinStudentDraft, setPinStudentDraft] = useState('');
  const [pinGroupDraft, setPinGroupDraft] = useState('1');
  const [error, setError] = useState(null);

  const effectiveGroupCount = manualSizeMode ? groupCount : computeUniformGroupCount(studentCount, groupSize);

  function handleToggleManualSize() {
    const next = !manualSizeMode;
    const nextGroupCount = next ? groupCount : computeUniformGroupCount(studentCount, groupSize);
    setManualSizeMode(next);
    if (next) {
      // 항상 현재 studentCount 기준으로 다시 계산한다 — 소시오그램 데이터가 마운트
      // 이후(비동기)에 채워지는 경우, perGroupSizes의 최초 useState 초기값이 그때는
      // 0명 기준으로 굳어 있을 수 있다(길이만 같으면 그냥 두던 예전 조건은 이 값이
      // 전부 0이어도 "이미 맞다"고 오판했다 — 실제 화면에서 "현재 합계: 0명"으로
      // 재현됨, 2026-09-07).
      setPerGroupSizes(evenSplit(studentCount, groupCount));
    }
    // 모둠 수가 바뀌면(균등 모드로 되돌아가기 포함) 더는 유효하지 않은 모둠을 가리키는
    // 핀은 조용히 제거한다 — 존재하지 않는 모둠을 가리키는 핀이 남지 않게 한다.
    setPins((prev) => prev.filter((p) => p.groupNumber <= nextGroupCount));
  }

  function handleGroupCountChange(value) {
    const count = Math.max(1, parseInt(value, 10) || 1);
    setGroupCount(count);
    setPerGroupSizes(evenSplit(studentCount, count));
    setPins((prev) => prev.filter((p) => p.groupNumber <= count));
  }

  function handlePerGroupSizeChange(index, value) {
    const size = Math.max(0, parseInt(value, 10) || 0);
    setPerGroupSizes((prev) => prev.map((s, i) => (i === index ? size : s)));
  }

  const perGroupSizeTotal = manualSizeMode ? perGroupSizes.reduce((a, b) => a + b, 0) : studentCount;
  const sizeMismatch = manualSizeMode && perGroupSizeTotal !== studentCount;

  function handleAddPin() {
    const studentId = parseInt(pinStudentDraft, 10);
    const groupNumber = parseInt(pinGroupDraft, 10);
    if (!studentId || !groupNumber) return;

    const targetGroupSize = manualSizeMode
      ? perGroupSizes[groupNumber - 1]
      : uniformGroupCapacity(studentCount, groupSize, effectiveGroupCount, groupNumber);
    const currentPinsInGroup = pins.filter((p) => p.groupNumber === groupNumber && p.studentId !== studentId).length;
    if (targetGroupSize != null && currentPinsInGroup >= targetGroupSize) {
      setError(`${groupNumber}모둠 정원(${targetGroupSize}명)보다 지정된 학생이 많습니다.`);
      return;
    }

    setError(null);
    setPins((prev) => [...prev.filter((p) => p.studentId !== studentId), { studentId, groupNumber }]);
  }

  function handleRemovePin(studentId) {
    setPins((prev) => prev.filter((p) => p.studentId !== studentId));
  }

  function handleGenerate() {
    if (sizeMismatch) {
      setError(`배정 합계(${perGroupSizeTotal}명)가 전체 학생 수(${studentCount}명)와 다릅니다.`);
      return;
    }
    setError(null);
    onGenerate({
      groupSizes: manualSizeMode ? perGroupSizes : null,
      pins: pins.map((p) => ({ studentId: p.studentId, groupNumber: p.groupNumber })),
    });
  }

  // 수동 배치 대상 모둠 번호는 현재 유효한 모둠 수(effectiveGroupCount)로 제한한다 —
  // 존재하지 않을 모둠 번호를 미리 고를 수 있게 하면, 그 핀이 생성 시점에 조용히
  // 무시되는 함정이 생긴다(createOptimalGroups는 범위 밖 핀을 경고 없이 버림).
  const groupNumberOptions = Array.from({ length: effectiveGroupCount }, (_, i) => i + 1);

  return (
    <div className="group-formation-controls">
      <div className="group-controls">
        <div className="group-controls-options">
          {!manualSizeMode && (
            <label className="group-size-select" htmlFor="group-size">
              모둠 인원
              <select id="group-size" value={groupSize} onChange={(e) => setGroupSize(parseInt(e.target.value, 10))}>
                <option value="3">3명</option>
                <option value="4">4명</option>
                <option value="5">5명</option>
                <option value="6">6명</option>
              </select>
            </label>
          )}
          <label>
            <input type="checkbox" checked={manualSizeMode} onChange={handleToggleManualSize} />
            모둠별 인원 직접 지정
          </label>
          <label>
            <input type="checkbox" id="consider-gender" defaultChecked />
            남녀 비율 고려
          </label>
          <label>
            <input type="checkbox" id="consider-group-learning-level" defaultChecked />
            학습 수준 고려
          </label>
        </div>
        <button className="btn btn-primary btn-sm" type="button" onClick={handleGenerate}>
          <i className="bx bx-refresh" /> 모둠 생성
        </button>
      </div>

      {manualSizeMode ? (
        <div className="group-manual-config-grid">
          <section className="group-advanced-panel" aria-labelledby="group-size-settings-title">
            <div className="group-panel-heading">
              <div>
                <h4 id="group-size-settings-title">모둠별 인원 설정</h4>
                <p>각 모둠의 인원을 입력하세요.</p>
              </div>
              <label className="group-size-count group-size-count--heading" htmlFor="manual-group-count">
                <span>모둠 수</span>
                <input
                  id="manual-group-count"
                  aria-label="모둠 수:"
                  type="number"
                  min="1"
                  value={groupCount}
                  onChange={(e) => handleGroupCountChange(e.target.value)}
                />
              </label>
            </div>
            <div className="group-size-inputs">
              <div className="group-size-input-grid">
                {perGroupSizes.map((size, i) => (
                  // eslint-disable-next-line react/no-array-index-key -- 모둠 번호 자체가 안정적인 키
                  <label key={i} htmlFor={`manual-group-size-${i}`}>
                    <span>{i + 1}모둠:</span>
                    <input
                      id={`manual-group-size-${i}`}
                      type="number"
                      min="0"
                      value={size}
                      onChange={(e) => handlePerGroupSizeChange(i, e.target.value)}
                    />
                    <em>명</em>
                  </label>
                ))}
              </div>
              <span className={`group-size-total${sizeMismatch ? ' is-error' : ''}`}>
                {`현재 합계: ${perGroupSizeTotal}명 / 전체 ${studentCount}명`}
              </span>
            </div>
          </section>
          <ManualPlacementPanel
            students={students}
            sortedStudents={sortedStudents}
            pins={pins}
            pinStudentDraft={pinStudentDraft}
            pinGroupDraft={pinGroupDraft}
            groupNumberOptions={groupNumberOptions}
            error={error}
            onStudentChange={setPinStudentDraft}
            onGroupChange={setPinGroupDraft}
            onAdd={handleAddPin}
            onRemove={handleRemovePin}
          />
        </div>
      ) : (
        <ManualPlacementPanel
          students={students}
          sortedStudents={sortedStudents}
          pins={pins}
          pinStudentDraft={pinStudentDraft}
          pinGroupDraft={pinGroupDraft}
          groupNumberOptions={groupNumberOptions}
          error={error}
          onStudentChange={setPinStudentDraft}
          onGroupChange={setPinGroupDraft}
          onAdd={handleAddPin}
          onRemove={handleRemovePin}
        />
      )}
    </div>
  );
}

function ManualPlacementPanel({
  students, sortedStudents, pins, pinStudentDraft, pinGroupDraft, groupNumberOptions, error,
  onStudentChange, onGroupChange, onAdd, onRemove,
}) {
  return (
    <section className="group-pin-panel" aria-labelledby="group-pin-title">
        <div className="group-panel-heading">
          <div>
            <h4 id="group-pin-title">학생 수동 배치</h4>
            <p>학생과 모둠을 선택한 뒤 추가하면 AI가 해당 배치를 유지합니다.</p>
          </div>
        </div>
        <div className="group-pin-form">
          <div className="group-form-field">
            <label htmlFor="manual-pin-student">학생 선택</label>
            <select
              id="manual-pin-student"
              aria-label="학생 수동 배치:"
              value={pinStudentDraft}
              onChange={(e) => onStudentChange(e.target.value)}
            >
              <option value="">학생 선택</option>
              {sortedStudents.map((s) => (
                <option key={s.id} value={s.id}>{`${s.id}번 ${s.name}`}</option>
              ))}
            </select>
          </div>
          <div className="group-form-field">
            <label htmlFor="manual-pin-group">배치할 모둠 번호</label>
            <select
              id="manual-pin-group"
              value={pinGroupDraft}
              onChange={(e) => onGroupChange(e.target.value)}
            >
              {groupNumberOptions.map((n) => (
                <option key={n} value={n}>{n}모둠</option>
              ))}
            </select>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onAdd}>추가</button>
        </div>
        {pins.length > 0 && (
          <ul className="group-pin-list">
            {pins.map((p) => {
              const student = students.find((s) => s.id === p.studentId);
              return (
                <li key={p.studentId} className="group-pin-chip">
                  {`${p.studentId}번 ${student?.name || ''} → ${p.groupNumber}모둠`}
                  <button type="button" onClick={() => onRemove(p.studentId)} aria-label="삭제">삭제</button>
                </li>
              );
            })}
          </ul>
        )}
        {error && <p className="group-error-text">{error}</p>}
    </section>
  );
}
