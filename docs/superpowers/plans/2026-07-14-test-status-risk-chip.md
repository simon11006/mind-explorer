# 학급 검사 현황 위험도 칩 통합 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 교사 대시보드 "학급 검사 현황" 테이블에서 검사별 결과·위험도 2열을 위험도 색 칩 버튼 1열로 통합해 15열 → 10열로 줄인다(칩 클릭 = 결과보고서 열기). 통계 카드를 평면 디자인으로 정리하고, "AI 통합 위험 감지"가 SCT+HTP 종합분석뿐 아니라 PITR·KFD 위험 신호도 반영하도록 확장한다.

**Architecture:** `src/ui/teacher-tests/TeacherTestsView.jsx`(React, 클래식 래칫 무관)와 신규 순수 함수 파일 `riskAlerts.js`만 수정/추가한다. 신규 `RiskChipButton`(위험도 색 칩 버튼)과 `TestStatusCell`(미완료/생성/칩 3상태 공통 셀)을 추가하고, 기존 `KfdCells`(2셀)를 `KfdCell`(1셀)로 교체한다. 통계 카드는 아이콘·테두리·그림자를 제거한 평면 메트릭 카드로 바꾼다. AI 위험 감지는 classic이 계산한 종합(SCT+HTP) 위험 목록에 `usePitrStatuses`/`useKfdStatuses` 훅의 위험 신호를 React 쪽에서 병합하는 신규 순수 함수(`computeCombinedRiskAlerts`)로 확장한다. 콜백·데이터 흐름(`overview-classic.js`의 mount 옵션)은 전혀 건드리지 않는다. 스펙: `docs/superpowers/specs/2026-07-14-test-status-risk-chip-design.md` (§10a가 이번 확장분).

**Tech Stack:** React 19, Vitest + @testing-library/react (jsdom), 일반 CSS(`teacher-tests.css`, `!important` 금지)

**검증 명령 요약** (Windows: `npx.cmd`/`npm.cmd`):

```bash
npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx tests/ui/teacher-tests-view.test.jsx
node tools/check-syntax.mjs
npx.cmd vitest run
npm.cmd run build
```

---

### Task 1: 실패하는 RTL 테스트 추가

**Files:**
- Modify: `tests/ui/teacher-tests-view.rtl.test.jsx`

- [ ] **Step 1: useKfdStatuses 모킹 추가**

파일 상단 import 아래(`afterEach(cleanup);` 위)에 추가한다. `sortedStudents`가 비어있지 않으면 진짜 훅이 Firestore 조회를 시도하므로, 새 행 단위 테스트를 결정적으로 만들기 위해 모킹한다(`tests/ui/teacher-tests-view.test.jsx`가 이미 쓰는 방식과 동일).

```jsx
vi.mock('../../src/ui/teacher-tests/useKfdStatuses.js', () => ({
  useKfdStatuses: () => ({ loading: false, statuses: {} }),
}));
```

- [ ] **Step 2: 새 테스트 케이스 추가**

파일 하단 `describe('TeacherTestsView (RTL)')` 블록 안, 마지막 `it` 뒤에 추가:

```jsx
  const ROW_STUDENTS = [{ id: 's1', number: 1, name: '권하진', school: '한빛초', grade: 4, class: 1 }];

  function rowStats(studentTestStatus) {
    return { ...SAMPLE_STATS, studentTestStatus };
  }

  it('renders 10 header columns without separate 위험도 columns', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const headers = Array.from(container.querySelectorAll('.test-status-table thead th'));
    expect(headers.length).toBe(10);
    expect(headers.some((th) => th.textContent.includes('위험도'))).toBe(false);
  });

  it('renders risk legend with all five levels', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const legend = container.querySelector('.risk-legend');
    expect(legend).toBeTruthy();
    ['매우 건강함', '건강함', '성장중', '관심 필요', '집중 지원'].forEach((label) => {
      expect(legend.textContent).toContain(label);
    });
  });

  it('renders risk chip for generated SCT report and opens report on click', () => {
    const onShowSCTDetail = vi.fn();
    const stats = rowStats({ 1: { sct: true, sctReportGenerated: true, sctRiskLevel: 'good', sctTest: { id: 'sct-1' } } });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} onShowSCTDetail={onShowSCTDetail} />
    );
    const chip = Array.from(container.querySelectorAll('tbody button.risk-chip')).find((b) => b.textContent === '건강함');
    expect(chip).toBeTruthy();
    fireEvent.click(chip);
    expect(onShowSCTDetail).toHaveBeenCalledWith('sct-1');
  });

  it('renders 생성 button for completed HTP without report', () => {
    const onGenerateReport = vi.fn();
    const stats = rowStats({ 1: { htp: true, htpReportGenerated: false, htpTest: { id: 'htp-1' } } });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} onGenerateReport={onGenerateReport} />
    );
    const btn = Array.from(container.querySelectorAll('tbody button')).find((b) => b.title === 'HTP 분석 생성');
    expect(btn).toBeTruthy();
    expect(btn.textContent).toContain('생성');
    fireEvent.click(btn);
    expect(onGenerateReport).toHaveBeenCalledWith(1, 'htp');
  });

  it('renders comprehensive risk chip that opens professional report', () => {
    const onShowProfessionalReport = vi.fn();
    const stats = rowStats({
      1: {
        sct: true, sctReportGenerated: true, sctRiskLevel: 'good', sctTest: { id: 'sct-1' },
        htp: true, htpReportGenerated: true, htpRiskLevel: 'normal', htpTest: { id: 'htp-1' },
        comprehensiveReportGenerated: true, comprehensiveRiskLevel: 'attention',
      },
    });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} onShowProfessionalReport={onShowProfessionalReport} />
    );
    const chip = Array.from(container.querySelectorAll('tbody button.risk-chip')).find((b) => b.textContent === '관심 필요');
    expect(chip).toBeTruthy();
    fireEvent.click(chip);
    expect(onShowProfessionalReport).toHaveBeenCalledWith(1);
  });

  it('renders 미완료 for tests the student has not taken', () => {
    const stats = rowStats({ 1: {} });
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} />
    );
    const row = container.querySelector('tbody tr');
    expect(row.textContent).toContain('미완료');
    expect(row.querySelectorAll('button.risk-chip').length).toBe(0);
  });
```

- [ ] **Step 3: 실패 확인**

Run: `npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx`
Expected: 새 테스트 6개 FAIL (헤더 15개, `.risk-legend`/`.risk-chip` 없음), 기존 테스트는 PASS.

- [ ] **Step 4: 커밋**

```bash
git add tests/ui/teacher-tests-view.rtl.test.jsx
git commit -m "test: add failing specs for risk-chip test status table"
```

---

### Task 2: TeacherTestsView.jsx 구현

**Files:**
- Modify: `src/ui/teacher-tests/TeacherTestsView.jsx`

- [ ] **Step 1: RiskChipButton·TestStatusCell·RiskLegend 컴포넌트 추가**

기존 `RiskBadge`(23~31행, KfdDetailReport가 재사용하므로 유지) 바로 아래에 추가:

```jsx
// 위험도 색이 곧 배경색인 클릭 가능한 칩. 클릭하면 해당 검사의 결과보고서가 열린다.
export function RiskChipButton({ level, onClick, title }) {
  const text = RISK_LEVEL_TEXT[level] || level || '-';
  const color = RISK_LEVEL_COLOR[level] || '#FFC107';
  return (
    <button
      type="button"
      className="risk-chip"
      style={{ backgroundColor: color }}
      onClick={onClick}
      title={title || `결과보고서 보기 · 위험도: ${text}`}
    >
      {text}
    </button>
  );
}

// 검사 1종 = 셀 1개. 상태: 미완료 → 텍스트 / 완료·보고서 없음 → 생성 버튼 / 보고서 있음 → 위험도 칩.
function TestStatusCell({ completed, reportGenerated, riskLevel, onView, onGenerate, generateTitle }) {
  if (!completed) return <td><span className="incomplete-status">미완료</span></td>;
  if (!reportGenerated) {
    return (
      <td>
        <button className="btn btn-xs btn-warning" type="button" onClick={onGenerate} title={generateTitle}>
          <i className="bx bx-brain" /> 생성
        </button>
      </td>
    );
  }
  return <td><RiskChipButton level={riskLevel} onClick={onView} /></td>;
}

function RiskLegend() {
  return (
    <div className="risk-legend">
      <span className="risk-legend-label">위험도 색상:</span>
      {Object.keys(RISK_LEVEL_TEXT).map((level) => (
        <span key={level} className="risk-legend-item">
          <span className="risk-legend-dot" style={{ backgroundColor: RISK_LEVEL_COLOR[level] }} />
          {RISK_LEVEL_TEXT[level]}
        </span>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: KfdCells(2셀) → KfdCell(1셀) 교체**

기존 `KfdCells` 함수 전체를 다음으로 교체(파일 상단 주석은 유지):

```jsx
function KfdCell({ kfdStatus, kfdLoading, onOpenKfdReport }) {
  if (!kfdStatus) {
    return <td><span className="incomplete-status">{kfdLoading ? '상태 확인 중' : '미완료'}</span></td>;
  }
  const { kfdReportGenerated, kfdRiskLevel, kfdTest } = kfdStatus;
  if (!kfdReportGenerated) {
    return (
      <td>
        <button className="btn btn-xs btn-warning" type="button" onClick={() => onOpenKfdReport?.(kfdTest?.id)} title="KFD 분석 생성">
          <i className="bx bx-brain" /> 생성
        </button>
      </td>
    );
  }
  return <td><RiskChipButton level={kfdRiskLevel || 'excellent'} onClick={() => onOpenKfdReport?.(kfdTest?.id)} /></td>;
}
```

- [ ] **Step 3: StudentStatusRow 재작성**

`StudentStatusRow` 함수 전체를 다음으로 교체한다. 시그니처(props)는 기존과 동일 —
콜백 이름·인자를 바꾸지 않는다.

```jsx
function StudentStatusRow({ student, status, kfdStatus, kfdLoading, onCheckboxChange, onShowSCTDetail, onGenerateReport, onShowHTPDetail, onShowProfessionalReport, onViewPersonalityReport, onGeneratePersonalityReport, onOpenRelationshipReport, onOpenPitrReport, onOpenKfdReport }) {
  if (!status) {
    return (
      <tr data-student-id={student.id} data-student-number={student.number}>
        <td className="checkbox-column">
          <label className="checkbox-container">
            <input type="checkbox" className="test-checkbox" value={student.id} onChange={onCheckboxChange} />
            <span className="checkmark" />
          </label>
        </td>
        <td>{student.number}</td>
        <td>{student.name}</td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td className="personality-separator"><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <KfdCell kfdStatus={kfdStatus} kfdLoading={kfdLoading} onOpenKfdReport={onOpenKfdReport} />
      </tr>
    );
  }

  const { sct, htp, pitr, sctReportGenerated, htpReportGenerated, pitrReportGenerated, comprehensiveReportGenerated, personalityCompleted, personalityTeacherReportGenerated } = status;

  return (
    <tr data-student-id={student.id} data-student-number={student.number}>
      <td className="checkbox-column">
        <label className="checkbox-container">
          <input type="checkbox" className="test-checkbox" value={student.id} onChange={onCheckboxChange} />
          <span className="checkmark" />
        </label>
      </td>
      <td>{student.number}</td>
      <td>{student.name}</td>
      <TestStatusCell
        completed={!!sct}
        reportGenerated={!!sctReportGenerated}
        riskLevel={status.sctRiskLevel || 'excellent'}
        onView={() => onShowSCTDetail?.(status.sctTest?.id)}
        onGenerate={() => onGenerateReport?.(student.number, 'sct')}
        generateTitle="SCT 분석 생성"
      />
      <TestStatusCell
        completed={!!htp}
        reportGenerated={!!htpReportGenerated}
        riskLevel={status.htpRiskLevel || 'excellent'}
        onView={() => onShowHTPDetail?.(status.htpTest?.id)}
        onGenerate={() => onGenerateReport?.(student.number, 'htp')}
        generateTitle="HTP 분석 생성"
      />
      <TestStatusCell
        completed={!!pitr}
        reportGenerated={!!pitrReportGenerated}
        riskLevel={status.pitrRiskLevel || 'normal'}
        onView={() => onOpenPitrReport?.(status.pitrTest?.id)}
        onGenerate={() => onOpenPitrReport?.(status.pitrTest?.id)}
        generateTitle="PITR 교사용 보고서 생성"
      />
      <td>
        {(sct && htp && sctReportGenerated && htpReportGenerated)
          ? (comprehensiveReportGenerated
            ? <RiskChipButton level={status.comprehensiveRiskLevel || 'excellent'} onClick={() => onShowProfessionalReport?.(student.number)} />
            : <button className="btn btn-xs btn-success" type="button" onClick={() => onGenerateReport?.(student.number, 'comprehensive')} title="종합분석 생성"><i className="bx bx-analyze" /> 생성</button>)
          : (sct && htp)
            ? <span className="status-pending">개별분석 대기중</span>
            : <span className="not-available">-</span>}
      </td>
      <td className="personality-separator">
        {personalityCompleted
          ? (personalityTeacherReportGenerated
            ? <button className="view-chip" type="button" onClick={() => onViewPersonalityReport?.(status.personalityTest?.id)} title="교사용 전문보고서 보기">📋 결과보기</button>
            : <button className="btn btn-xs btn-success" type="button" onClick={() => onGeneratePersonalityReport?.(status.personalityTest?.id)} title="교사용 전문보고서 생성">📋 생성</button>)
          : <span className="incomplete-status">미완료</span>}
      </td>
      <td>
        <button className="btn btn-xs btn-success" type="button" onClick={() => onOpenRelationshipReport?.(student.number)} title="교우관계 교사용 보고서 보기(없으면 생성 안내)">🤝 보고서</button>
      </td>
      <KfdCell kfdStatus={kfdStatus} kfdLoading={kfdLoading} onOpenKfdReport={onOpenKfdReport} />
    </tr>
  );
}
```

주의: PITR·KFD는 원래도 "생성"/"결과보기"가 같은 콜백(`onOpenPitrReport`/`onOpenKfdReport`)의
단일 진입점이다 — 이 구조를 그대로 유지한다. SCT의 생성 버튼 색이 기존 `btn-info`에서
`btn-warning`으로 통일되는 것은 의도된 변경(생성 버튼 색 통일)이다.

- [ ] **Step 4: 헤더 10열로 축소 + colSpan 수정 + 범례 삽입**

`StudentStatusTable`의 로딩 행을 `colSpan={15}` → `colSpan={10}`으로 수정:

```jsx
  if (!sortedStudents?.length) {
    return <tr><td colSpan={10}>데이터를 불러오는 중...</td></tr>;
  }
```

`<thead>`의 `<tr>` 내용을 다음 10개 `<th>`로 교체:

```jsx
              <tr>
                <th className="checkbox-column">
                  <label className="checkbox-container">
                    <input type="checkbox" id="select-all-tests" onChange={onToggleSelectAll} />
                    <span className="checkmark" />
                  </label>
                </th>
                <th>번호</th>
                <th>이름</th>
                <th>생각탐험수첩<br />(SCT 검사)</th>
                <th>마음그림여행<br />(HTP 검사)</th>
                <th>빗속의 나<br />(PITR 검사)</th>
                <th>종합분석<br />(SCT, HTP)</th>
                <th className="personality-separator">성격돋보기<br />(성격검사)</th>
                <th>교우관계<br />(교사 보고서)</th>
                <th>가족그림탐험<br />(KFD 검사)</th>
              </tr>
```

`<div className="test-status-table-container">` 바로 위에 범례 삽입:

```jsx
        <RiskLegend />
        <div className="test-status-table-container">
```

- [ ] **Step 5: 테스트 통과 확인**

Run: `npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx tests/ui/teacher-tests-view.test.jsx`
Expected: 전부 PASS (Task 1의 새 테스트 6개 포함, 구조 검사 테스트도 헤더 텍스트를 안 보므로 통과).

- [ ] **Step 6: 커밋**

```bash
git add src/ui/teacher-tests/TeacherTestsView.jsx
git commit -m "feat: consolidate risk columns into clickable risk chips"
```

---

### Task 3: 칩·범례 CSS 추가

**Files:**
- Modify: `src/ui/teacher-tests/teacher-tests.css` (파일 끝에 추가, `!important` 금지)

- [ ] **Step 1: 스타일 추가**

```css
/* 위험도 칩(risk-chip): 배경색은 JSX가 RISK_LEVEL_COLOR로 인라인 지정, 여기선 형태만. */
.mte-teacher-tests .risk-chip,
.mte-teacher-tests .view-chip {
  border: none;
  cursor: pointer;
  padding: var(--mte-space-1) var(--mte-space-2);
  border-radius: var(--mte-radius-pill);
  font-size: var(--mte-font-size-xs);
  font-weight: 600;
  color: var(--mte-text-inverse);
  white-space: nowrap;
  transition: filter var(--mte-motion-normal);
}

.mte-teacher-tests .view-chip {
  background: var(--mte-color-brand-400);
}

.mte-teacher-tests .risk-chip:hover,
.mte-teacher-tests .view-chip:hover {
  filter: brightness(0.9);
}

.mte-teacher-tests .risk-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mte-space-3);
  margin-bottom: var(--mte-space-3);
  font-size: var(--mte-font-size-xs);
  color: var(--mte-text-secondary);
}

.mte-teacher-tests .risk-legend-item {
  display: inline-flex;
  align-items: center;
  gap: var(--mte-space-1);
}

.mte-teacher-tests .risk-legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}
```

토큰 확인: `--mte-space-*`, `--mte-radius-pill`, `--mte-font-size-xs`, `--mte-text-inverse`,
`--mte-text-secondary`, `--mte-motion-normal`, `--mte-color-brand-400`은 전부 이 파일이
이미 쓰는 토큰이다(`src/design/tokens.css` 정의). 새 토큰을 만들지 않는다.

- [ ] **Step 2: 문법 검사 + 커밋**

Run: `node tools/check-syntax.mjs`
Expected: 에러 0건.

```bash
git add src/ui/teacher-tests/teacher-tests.css
git commit -m "style: add risk chip and legend styles for test status table"
```

---

### Task 4: 통계 카드 리디자인 (아이콘 제거, 평면 메트릭 카드)

**Files:**
- Modify: `src/ui/teacher-tests/TeacherTestsView.jsx` (`SummaryCard` 컴포넌트, 231~244행 부근)
- Modify: `src/ui/teacher-tests/teacher-tests.css`
- Modify: `tests/ui/teacher-tests-view.rtl.test.jsx`

- [ ] **Step 1: 실패하는 테스트 추가**

`tests/ui/teacher-tests-view.rtl.test.jsx`의 `renders 6 summary cards including PITR` 테스트
바로 뒤에 추가:

```jsx
  it('summary cards render without icon wrapper', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.querySelector('.summary-card .card-icon')).toBeFalsy();
  });

  it('highlights AI risk card when highRiskStudents > 0', () => {
    const { container } = render(<TeacherTestsView stats={{ ...SAMPLE_STATS, highRiskStudents: 3 }} priorityStudents={[]} sortedStudents={[]} />);
    const card = container.querySelector('.summary-card.attention');
    expect(card).toBeTruthy();
    expect(card.className).toContain('has-risk');
  });

  it('does not highlight AI risk card when highRiskStudents is 0', () => {
    const { container } = render(<TeacherTestsView stats={{ ...SAMPLE_STATS, highRiskStudents: 0 }} priorityStudents={[]} sortedStudents={[]} />);
    const card = container.querySelector('.summary-card.attention');
    expect(card.className).not.toContain('has-risk');
  });
```

Run: `npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx`
Expected: 새 테스트 3개 FAIL.

- [ ] **Step 2: SummaryCard 컴포넌트 교체**

`TeacherTestsView.jsx`의 `SummaryCard` 함수 전체를 교체:

```jsx
function SummaryCard({ type, title, value, subtext, hasRisk = false }) {
  return (
    <div className={`summary-card ${type}${hasRisk ? ' has-risk' : ''}`}>
      <p className="card-label">{title}</p>
      <p className="card-value">{value}</p>
      {subtext ? <p className="card-subtext">{subtext}</p> : null}
    </div>
  );
}
```

호출부(`TeacherTestsView` 함수 안, `<div className="test-summary-cards">` 블록)를 `icon` prop
제거하고 `attention` 카드에만 `hasRisk` 전달하도록 교체:

```jsx
      <div className="test-summary-cards">
        <SummaryCard type="total" title="전체 학생" value={stats.totalStudents || 0} subtext="명" />
        <SummaryCard type="sct" title="SCT 완료" value={`${stats.sctCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.sctCompletionRate || 0}% 완료`} />
        <SummaryCard type="htp" title="HTP 완료" value={`${stats.htpCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.htpCompletionRate || 0}% 완료`} />
        <SummaryCard type="pitr" title="PITR 완료" value={`${Object.keys(pitrStatuses || {}).length}/${stats.totalStudents || 0}`} subtext="빗속의 나" />
        <SummaryCard type="personality" title="성격검사 완료" value={`${stats.personalityCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.personalityCompletionRate || 0}% 완료`} />
        <SummaryCard type="attention" title="AI 위험도 분석" value={stats.highRiskStudents || 0} subtext="명 주의 / 위험" hasRisk={(stats.highRiskStudents || 0) > 0} />
      </div>
```

- [ ] **Step 3: CSS 교체**

`teacher-tests.css`에서 `.mte-teacher-tests .summary-card`부터 `.mte-teacher-tests .summary-card.attention .card-icon`까지
(11~56행 부근, `.test-summary-cards`~`.card-icon` 관련 규칙 전부)를 다음으로 교체:

```css
.mte-teacher-tests .test-summary-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: var(--mte-space-3);
  margin: var(--mte-space-5) 0;
}

.mte-teacher-tests .summary-card {
  background: var(--mte-bg-surface-muted);
  border-radius: var(--mte-radius-md);
  padding: var(--mte-space-4);
}

.mte-teacher-tests .summary-card.attention.has-risk {
  background: color-mix(in srgb, var(--mte-color-danger) 10%, var(--mte-bg-surface));
}

.mte-teacher-tests .summary-card .card-label {
  margin: 0 0 var(--mte-space-1);
  font-size: var(--mte-font-size-sm);
  color: var(--mte-text-secondary);
}

.mte-teacher-tests .summary-card.attention.has-risk .card-label {
  color: var(--mte-color-danger);
}

.mte-teacher-tests .summary-card .card-value {
  font-size: var(--mte-font-size-xl);
  font-weight: 700;
  color: var(--mte-text-primary);
  line-height: 1;
  margin: var(--mte-space-1) 0;
}

.mte-teacher-tests .summary-card.attention.has-risk .card-value {
  color: var(--mte-color-danger);
}

.mte-teacher-tests .summary-card .card-subtext {
  font-size: var(--mte-font-size-xs);
  color: var(--mte-text-secondary);
  margin: 0;
}
```

기존 `.card-content h3` 규칙(58~63행 부근)은 더 이상 쓰이지 않으므로(구조가 `card-content`
래퍼 없이 바뀜) 함께 삭제한다 — 삭제 전 `grep -rn "card-content" src/ tests/`로 다른 화면이
같은 클래스를 안 쓰는지 확인(이미 파일 상단 주석에서 `.summary-card`류가 이 파일 스코프
전용임을 확인했으므로 안전).

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx tests/ui/teacher-tests-view.test.jsx`
Expected: 전부 PASS.

Run: `node tools/check-syntax.mjs`
Expected: 에러 0건.

- [ ] **Step 5: 커밋**

```bash
git add src/ui/teacher-tests/TeacherTestsView.jsx src/ui/teacher-tests/teacher-tests.css tests/ui/teacher-tests-view.rtl.test.jsx
git commit -m "style: flatten summary cards, drop icons, highlight AI risk card"
```

---

### Task 5: AI 통합 위험 감지에 PITR·KFD 반영

**Files:**
- Create: `src/ui/teacher-tests/riskAlerts.js`
- Test: `tests/ui/risk-alerts.test.js`
- Modify: `src/ui/teacher-tests/TeacherTestsView.jsx`
- Modify: `tests/ui/teacher-tests-view.rtl.test.jsx`

- [ ] **Step 1: 실패하는 단위 테스트 작성**

`tests/ui/risk-alerts.test.js` 신규 생성:

```js
import { describe, expect, it } from 'vitest';
import { computeCombinedRiskAlerts } from '../../src/ui/teacher-tests/riskAlerts.js';

const SORTED_STUDENTS = [
  { number: 1, name: '권하진' },
  { number: 2, name: '김온유' },
  { number: 3, name: '김유정' },
];

describe('computeCombinedRiskAlerts', () => {
  it('returns classic comprehensive risk students wrapped with reasons', () => {
    const classicPriorityStudents = [
      { number: 1, name: '권하진', comprehensiveRisk: { level: 'danger', score: 90 } },
    ];
    const result = computeCombinedRiskAlerts({
      classicPriorityStudents, sortedStudents: SORTED_STUDENTS, pitrStatuses: {}, kfdStatuses: {},
    });
    expect(result).toEqual([
      { number: 1, name: '권하진', reasons: [{ source: 'comprehensive', level: 'danger', score: 90 }] },
    ]);
  });

  it('adds a new entry for a student flagged only by PITR', () => {
    const pitrStatuses = { 2: { pitrReportGenerated: true, pitrRiskLevel: 'attention' } };
    const result = computeCombinedRiskAlerts({
      classicPriorityStudents: [], sortedStudents: SORTED_STUDENTS, pitrStatuses, kfdStatuses: {},
    });
    expect(result).toEqual([
      { number: 2, name: '김온유', reasons: [{ source: 'pitr', level: 'attention' }] },
    ]);
  });

  it('merges KFD reason into an existing comprehensive entry for the same student', () => {
    const classicPriorityStudents = [
      { number: 3, name: '김유정', comprehensiveRisk: { level: 'attention', score: 60 } },
    ];
    const kfdStatuses = { 3: { kfdReportGenerated: true, kfdRiskLevel: 'danger' } };
    const result = computeCombinedRiskAlerts({
      classicPriorityStudents, sortedStudents: SORTED_STUDENTS, pitrStatuses: {}, kfdStatuses,
    });
    expect(result).toEqual([
      {
        number: 3, name: '김유정',
        reasons: [
          { source: 'comprehensive', level: 'attention', score: 60 },
          { source: 'kfd', level: 'danger' },
        ],
      },
    ]);
  });

  it('ignores PITR/KFD statuses that are not report-generated or not attention/danger', () => {
    const pitrStatuses = { 1: { pitrReportGenerated: false, pitrRiskLevel: 'danger' } };
    const kfdStatuses = { 2: { kfdReportGenerated: true, kfdRiskLevel: 'good' } };
    const result = computeCombinedRiskAlerts({
      classicPriorityStudents: [], sortedStudents: SORTED_STUDENTS, pitrStatuses, kfdStatuses,
    });
    expect(result).toEqual([]);
  });

  it('sorts danger-level students before attention-only students, then by number', () => {
    const classicPriorityStudents = [
      { number: 2, name: '김온유', comprehensiveRisk: { level: 'attention', score: 55 } },
    ];
    const kfdStatuses = { 1: { kfdReportGenerated: true, kfdRiskLevel: 'danger' } };
    const result = computeCombinedRiskAlerts({
      classicPriorityStudents, sortedStudents: SORTED_STUDENTS, pitrStatuses: {}, kfdStatuses,
    });
    expect(result.map((r) => r.number)).toEqual([1, 2]);
  });

  it('skips PITR/KFD entries for student numbers not present in sortedStudents', () => {
    const pitrStatuses = { 99: { pitrReportGenerated: true, pitrRiskLevel: 'danger' } };
    const result = computeCombinedRiskAlerts({
      classicPriorityStudents: [], sortedStudents: SORTED_STUDENTS, pitrStatuses, kfdStatuses: {},
    });
    expect(result).toEqual([]);
  });
});
```

Run: `npx.cmd vitest run tests/ui/risk-alerts.test.js`
Expected: FAIL (`riskAlerts.js` 모듈 없음).

- [ ] **Step 2: riskAlerts.js 구현**

`src/ui/teacher-tests/riskAlerts.js` 신규 생성:

```js
const RISK_ALERT_LEVELS = ['attention', 'danger'];

function severityRank(reasons) {
  return reasons.some((r) => r.level === 'danger') ? 0 : 1;
}

// classic(overview-classic.js, 축소 전용)이 계산한 종합(SCT+HTP) 위험 목록에
// PITR/KFD 위험 신호를 병합한다. classic 파일은 절대 수정하지 않는다는 전제 위에서,
// 새로 늘어난 검사 종류를 위험 감지에 반영하기 위한 유일한 확장 지점이 이 순수 함수다.
export function computeCombinedRiskAlerts({ classicPriorityStudents = [], sortedStudents = [], pitrStatuses = {}, kfdStatuses = {} }) {
  const byNumber = new Map();

  classicPriorityStudents.forEach((student) => {
    byNumber.set(student.number, {
      number: student.number,
      name: student.name,
      reasons: [{ source: 'comprehensive', level: student.comprehensiveRisk?.level, score: student.comprehensiveRisk?.score }],
    });
  });

  const studentByNumber = new Map(sortedStudents.map((s) => [s.number, s]));

  function addReason(source, statusesByKey, levelKey, generatedKey) {
    Object.entries(statusesByKey).forEach(([key, status]) => {
      const number = Number(key);
      const level = status?.[levelKey];
      if (!status?.[generatedKey] || !RISK_ALERT_LEVELS.includes(level)) return;
      const student = studentByNumber.get(number);
      if (!student) return;
      const existing = byNumber.get(number);
      if (existing) {
        existing.reasons.push({ source, level });
      } else {
        byNumber.set(number, { number, name: student.name, reasons: [{ source, level }] });
      }
    });
  }

  addReason('pitr', pitrStatuses, 'pitrRiskLevel', 'pitrReportGenerated');
  addReason('kfd', kfdStatuses, 'kfdRiskLevel', 'kfdReportGenerated');

  return Array.from(byNumber.values()).sort((a, b) => {
    const rankDiff = severityRank(a.reasons) - severityRank(b.reasons);
    return rankDiff !== 0 ? rankDiff : a.number - b.number;
  });
}
```

- [ ] **Step 3: 단위 테스트 통과 확인**

Run: `npx.cmd vitest run tests/ui/risk-alerts.test.js`
Expected: 전부 PASS.

- [ ] **Step 4: TeacherTestsView.jsx에 연결 + RiskList 다중 이유 렌더**

파일 상단 import 추가:

```jsx
import { computeCombinedRiskAlerts } from './riskAlerts.js';
```

`RiskList` 함수 전체를 교체(다중 `reasons` 지원):

```jsx
const RISK_SOURCE_LABEL = {
  comprehensive: 'AI 종합 위험도',
  pitr: '빗속의 나(PITR) 위험도',
  kfd: '가족그림탐험(KFD) 위험도',
};

function RiskList({ students = [] }) {
  if (!students.length) {
    return (
      <div className="no-risk" style={{ textAlign: 'center' }}>
        <i className="bx bx-check-circle" />
        <p style={{ textAlign: 'center', margin: '10px 0' }}>AI 분석 결과 현재 고위험 학생이 없습니다.</p>
        <p className="ai-confidence" style={{ textAlign: 'center', margin: '5px 0' }}>분석 신뢰도: 높음</p>
      </div>
    );
  }
  return (
    <>
      {students.map((student) => {
        const worstLevel = student.reasons.some((r) => r.level === 'danger') ? 'danger' : 'attention';
        const icon = worstLevel === 'danger' ? '🚨' : '⚠️';
        return (
          <div key={student.number} className={`risk-item ${worstLevel} ai-enhanced`}>
            <div className="risk-student-info">
              <div className="student-name">{student.number}번 {student.name}</div>
              {student.reasons.map((reason, idx) => (
                <div className="ai-risk-summary" key={`${reason.source}-${idx}`}>
                  <span className="risk-icon">{icon}</span>
                  <span className="risk-text">{RISK_SOURCE_LABEL[reason.source]}: {RISK_LEVEL_TEXT[reason.level] || reason.level}</span>
                  {reason.score != null ? <span className="risk-score">({reason.score}점)</span> : null}
                </div>
              ))}
              <div className="ai-recommendation-preview">전문적 상담과 지속적 관찰이 필요한 학생입니다</div>
            </div>
          </div>
        );
      })}
    </>
  );
}
```

`TeacherTestsView` 함수 본문에서 `useKfdStatuses` 호출 다음 줄에 추가(React import에
이미 `useMemo`가 없으므로 파일 상단 `import React from 'react';`를
`import React, { useMemo } from 'react';`로 변경):

```jsx
  const combinedRiskAlerts = useMemo(
    () => computeCombinedRiskAlerts({
      classicPriorityStudents: stats.priorityStudents || [],
      sortedStudents: sortedStudents || [],
      pitrStatuses,
      kfdStatuses,
    }),
    [stats.priorityStudents, sortedStudents, pitrStatuses, kfdStatuses]
  );
  const effectivePriorityStudents = priorityStudents !== null ? priorityStudents : combinedRiskAlerts;
```

`risk-detection-section` 블록을 다음으로 교체(배지 카운트가 실제 렌더 목록 길이를 쓰도록 수정,
`RiskList`에 `effectivePriorityStudents` 전달):

```jsx
      <div className="risk-detection-section">
        <h3 className="section-title">
          <i className="bx bx-bell" /> AI 통합 위험 감지 알림
          <span className="risk-count">{effectivePriorityStudents?.length || 0}</span>
        </h3>
        {priorityStudents !== null
          ? <div className="risk-list"><RiskList students={effectivePriorityStudents} /></div>
          : <div className="risk-list" dangerouslySetInnerHTML={{ __html: riskListHtml }} />}
      </div>
```

주: `priorityStudents`가 명시적으로 배열로 주어지는 기존 호출부(RTL 테스트 등)는 그 값을
그대로 쓰고, `null`(classic 경로의 기본값)일 때만 병합 계산을 쓴다 — 기존 테스트가 깨지지
않도록 하는 분기다.

- [ ] **Step 5: 기존 RTL 테스트가 여전히 통과하는지 + 새 시나리오 추가**

`tests/ui/teacher-tests-view.rtl.test.jsx`의 `renders risk items when priorityStudents provided`
테스트를 다음으로 교체(신규 `reasons` 배열 형태에 맞춤):

```jsx
  it('renders risk items when priorityStudents provided', () => {
    const risks = [
      { number: 3, name: '홍길동', reasons: [{ source: 'comprehensive', level: 'danger', score: 85 }] },
    ];
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={risks} sortedStudents={[]} />);
    expect(container.textContent).toContain('홍길동');
    expect(container.textContent).toContain('85점');
  });
```

새 테스트 추가(같은 `describe` 블록 안):

```jsx
  it('merges PITR risk into AI 통합 위험 감지 when priorityStudents prop is not overridden', () => {
    const stats = { ...SAMPLE_STATS, priorityStudents: [] };
    const students = [{ id: 's2', number: 2, name: '김온유', school: '한빛초', grade: 4, class: 1 }];
    const { container } = render(
      <TeacherTestsView stats={stats} sortedStudents={students} pitrStatuses={{ 2: { pitrReportGenerated: true, pitrRiskLevel: 'danger' } }} />
    );
    expect(container.textContent).toContain('김온유');
    expect(container.textContent).toContain('빗속의 나(PITR) 위험도');
  });
```

Run: `npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx tests/ui/teacher-tests-view.test.jsx tests/ui/risk-alerts.test.js`
Expected: 전부 PASS. `tests/ui/teacher-tests-view.test.jsx`(구조 검사, `priorityStudents`를
넘기지 않는 케이스)는 `stats={}`라 `sortedStudents`도 기본값(`null`)이라 `computeCombinedRiskAlerts`가
빈 배열을 반환 — 문제없이 통과해야 한다.

- [ ] **Step 6: 문법 검사 + 커밋**

Run: `node tools/check-syntax.mjs`
Expected: 에러 0건.

```bash
git add src/ui/teacher-tests/riskAlerts.js src/ui/teacher-tests/TeacherTestsView.jsx tests/ui/risk-alerts.test.js tests/ui/teacher-tests-view.rtl.test.jsx
git commit -m "feat: merge PITR/KFD risk signals into AI risk detection alert"
```

---

### Task 6: 전체 검증

**Files:** 없음 (검증만)

- [ ] **Step 1: 전체 단위 테스트**

Run: `npx.cmd vitest run`
Expected: 전체 PASS. 실패가 있으면 이 변경으로 깨진 것인지 확인하고 고친 뒤 재실행
(특히 `tests/ui/teacher-tests-view.*.test.jsx` 외에 `.test-status-table`을 참조하는 테스트가
있는지 `grep -r "test-status-table" tests/`로 확인).

- [ ] **Step 2: 빌드**

Run: `npm.cmd run build`
Expected: 에러 없음.

- [ ] **Step 3: PROGRESS.md 갱신 + 커밋**

`docs/superpowers/PROGRESS.md` 끝에 한 줄 요약 추가(마지막으로 끝낸 일: 검사 현황 위험도 칩
통합, 다음 할 일: 없음/후속은 검사 8종 도달 시 카테고리 탭).

```bash
git add docs/superpowers/PROGRESS.md
git commit -m "docs: record risk-chip table consolidation in progress log"
```

---

### Task 7: 라이브 눈 확인 (dev 서버)

**Files:** 없음 (검증만)

- [ ] **Step 1: dev 서버 실행**

브라우저 프리뷰 도구로 `.claude/launch.json`의 `vite-dev` 서버를 실행한다
(http://localhost:5199, `--strictPort`).

- [ ] **Step 2: 교사 계정으로 확인**

1. teacher401 / 1234 로 로그인 → 검사 결과 탭 진입.
2. 확인 항목:
   - 테이블 헤더가 10열(위험도 열 없음)인지.
   - 범례 한 줄(5개 등급 색 점 + 라벨)이 테이블 위에 보이는지.
   - 보고서가 이미 생성된 학생의 칩이 위험도 색·텍스트로 보이는지.
   - **칩 클릭 시 해당 결과보고서 모달/화면이 열리는지** (SCT·성격·교우 각 1회).
   - 완료+미생성 학생의 "생성" 버튼이 기존처럼 생성 플로우를 시작하는지 (실제 AI 생성은
     비용이 드므로 확인 창이 뜨는 것까지만 확인하고 취소해도 됨).
   - 가로 스크롤이 일반 노트북 폭(1280px)에서 사라졌거나 크게 줄었는지.
   - 통계 카드가 테두리·그림자·아이콘 없이 평면으로 보이는지, "AI 위험도 분석" 카드가
     위험 학생이 0명일 때는 중립색, 1명 이상일 때만 붉은 배경으로 강조되는지
     (KFD·PITR 결과가 있는 계정에서 확인 — 없으면 임시로 위험도 attention/danger인
     PITR·KFD 보고서를 하나 생성해 확인).
   - "AI 통합 위험 감지 알림" 목록에 PITR·KFD로만 위험이 감지된 학생도 뜨는지, 이유
     라벨("빗속의 나(PITR) 위험도" 등)이 정확히 붙는지.
3. 콘솔 에러 0건 확인.

- [ ] **Step 3: 문제 없으면 완료 보고, 문제 있으면 수정 후 Task 6 재실행**

시각 확인에서 스타일 문제가 나오면 `teacher-tests.css`만 수정하고
`node tools/check-syntax.mjs` → 커밋(`style:` 접두사)으로 마무리한다.
