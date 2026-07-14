# 검사결과 화면 시각 재설계 (Part 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `TeacherTestsView.jsx`(교사 검사결과 화면)의 표와 통계 카드를 옛 클래식 CSS 의존
없이 전면 재설계한다 — 테두리 제거, 버튼 3종(위험도 칩/생성/보기)을 하나의 pill 언어로 통일,
칼럼을 "개별 검사(SCT·HTP·PITR·KFD) / 종합 / 추가 검사(성격·교우관계)" 3그룹으로 재배치,
통계 카드에 KFD 카드 추가 + 카테고리 색 배경.

**Architecture:** `src/ui/teacher-tests/TeacherTestsView.jsx`와 `src/ui/teacher-tests/teacher-tests.css`만
수정한다(둘 다 이미 React로 이전 완료, classic-ratchet 무관). classic 파일(`overview-classic.js`)은
전혀 건드리지 않는다 — 콜백 시그니처, prop 이름, 데이터 흐름은 전부 그대로 유지하고 표시 방식만
바꾼다. `.personality-separator` 클래스는 이 컴포넌트에서 더 이상 참조하지 않는 방식으로
"삭제"한다(옛 클래식 CSS 파일 자체는 건드리지 않음 — 다른 화면이 같은 클래스를 쓸 수도 있어
grep 없이 삭제하면 위험).

**Tech Stack:** React 19, Vitest + @testing-library/react (jsdom), 일반 CSS
(`teacher-tests.css`, `!important` 금지, `src/design/tokens.css`의 기존 토큰만 사용 — 새 토큰
발명 안 함)

**설계 문서:** `docs/superpowers/specs/2026-07-14-test-results-full-redesign-design.md` Part 1

**검증 명령 요약** (Windows: `npx.cmd`/`npm.cmd`):

```bash
npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx tests/ui/teacher-tests-view.test.jsx tests/ui/kfd-teacher-column.rtl.test.jsx
node tools/check-syntax.mjs
npx.cmd vitest run
npm.cmd run build
```

---

### Task 1: 실패하는 테스트 추가 — 2행 헤더, 칼럼 순서, 통일된 칩, KFD 카드

**Files:**
- Modify: `tests/ui/teacher-tests-view.rtl.test.jsx`

- [ ] **Step 1: 새 테스트 케이스 추가**

파일 하단, 마지막 `it(...)` 블록(`renders 미완료 for tests the student has not taken`) 뒤,
`});`(describe 닫는 괄호) 바로 앞에 추가:

```jsx
  it('renders a two-row thead with group headers and no 위험도 columns', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const theadRows = container.querySelectorAll('.test-status-table thead tr');
    expect(theadRows.length).toBe(2);
    expect(theadRows[0].textContent).toContain('개별 검사');
    expect(theadRows[0].textContent).toContain('추가 검사');
    expect(theadRows[0].textContent).not.toContain('위험도');
    expect(theadRows[1].textContent).not.toContain('위험도');
  });

  it('orders individual test columns SCT, HTP, PITR, KFD before 종합분석', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    const row2Headers = Array.from(container.querySelectorAll('.test-status-table thead tr')[1].querySelectorAll('th')).map((th) => th.textContent);
    expect(row2Headers[0]).toContain('생각탐험수첩');
    expect(row2Headers[1]).toContain('마음그림여행');
    expect(row2Headers[2]).toContain('빗속의 나');
    expect(row2Headers[3]).toContain('가족그림탐험');
  });

  it('renders no elements with the legacy personality-separator class', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={[]} />);
    expect(container.querySelectorAll('.personality-separator').length).toBe(0);
  });

  it('renders a KFD summary card reflecting kfdStatuses count', () => {
    const { container } = render(<TeacherTestsView stats={SAMPLE_STATS} priorityStudents={[]} sortedStudents={ROW_STUDENTS} />);
    const cards = Array.from(container.querySelectorAll('.summary-card'));
    const kfdCard = cards.find((c) => c.className.includes('kfd'));
    expect(kfdCard).toBeTruthy();
    expect(kfdCard.textContent).toContain('가족그림탐험');
    // 이 파일의 useKfdStatuses.js는 정적으로 { loading: false, statuses: {} }를 반환하는
    // vi.mock으로 고정돼 있으므로(Task 1의 vi.mock 참고), KFD 완료 수는 항상 0이다.
    expect(kfdCard.textContent).toContain('0/28');
  });

  it('unifies generate and view buttons under generate-chip/view-chip classes', () => {
    const stats = rowStats({ 1: { htp: true, htpReportGenerated: false, htpTest: { id: 'htp-1' } } });
    const { container } = render(<TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={ROW_STUDENTS} />);
    const row = container.querySelector('tr[data-student-number="1"]');
    expect(row.querySelector('button.generate-chip')).toBeTruthy();
    expect(row.querySelector('button.btn-xs')).toBeFalsy();
    const relationshipBtn = Array.from(row.querySelectorAll('button')).find((b) => b.title.includes('교우관계'));
    expect(relationshipBtn.className).toContain('view-chip');
    expect(relationshipBtn.textContent).toBe('보기');
  });
```

이 파일 상단에는 이미 (선행 위험도 칩 작업 때 추가된) 정적 mock이 있다:

```jsx
vi.mock('../../src/ui/teacher-tests/useKfdStatuses.js', () => ({
  useKfdStatuses: () => ({ loading: false, statuses: {} }),
}));
```

이 mock은 항상 빈 `statuses`를 반환하는 고정값이라 `mockReturnValue`로 제어할 수 없다.
`renders a KFD summary card...` 테스트는 이 고정값(0건)을 그대로 전제로 작성했으므로
**이 mock을 변경할 필요는 없다** — 그대로 둔다.

- [ ] **Step 2: 실패 확인**

Run: `npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx`
Expected: 새 테스트 5개 FAIL(헤더 구조·칼럼 순서·personality-separator·KFD 카드·칩 클래스
전부 아직 옛 구조라서), 기존 테스트는 그대로 PASS.

- [ ] **Step 3: 커밋**

```bash
git add tests/ui/teacher-tests-view.rtl.test.jsx
git commit -m "test: add failing specs for test-results visual redesign"
```

---

### Task 2: TeacherTestsView.jsx — 칼럼 재배치, 2행 헤더, 칩 통일, KFD 카드

**Files:**
- Modify: `src/ui/teacher-tests/TeacherTestsView.jsx`

- [ ] **Step 1: TestStatusCell·KfdCell을 generate-chip 클래스로 통일**

`TestStatusCell` 함수 전체(현재 51~64행 부근)를 다음으로 교체:

```jsx
// 검사 1종 = 셀 1개. 상태: 미완료 → 텍스트 / 완료·보고서 없음 → 생성 칩 / 보고서 있음 → 위험도 칩.
function TestStatusCell({ completed, reportGenerated, riskLevel, onView, onGenerate, generateTitle }) {
  if (!completed) return <td><span className="incomplete-status">미완료</span></td>;
  if (!reportGenerated) {
    return (
      <td>
        <button className="generate-chip" type="button" onClick={onGenerate} title={generateTitle}>생성</button>
      </td>
    );
  }
  return <td><RiskChipButton level={riskLevel} onClick={onView} /></td>;
}
```

`KfdCell` 함수 전체를 다음으로 교체:

```jsx
// KFD 상태는 studentTestStatus(classic 소유)와 분리된 useKfdStatuses 훅에서 온다.
// 그래서 legacy status가 아직 로딩 중이어도(kfdStatus는) 독립적으로 렌더할 수 있다.
function KfdCell({ kfdStatus, kfdLoading, onOpenKfdReport }) {
  if (!kfdStatus) {
    return <td><span className="incomplete-status">{kfdLoading ? '상태 확인 중' : '미완료'}</span></td>;
  }
  const { kfdReportGenerated, kfdRiskLevel, kfdTest } = kfdStatus;
  if (!kfdReportGenerated) {
    return (
      <td>
        <button className="generate-chip" type="button" onClick={() => onOpenKfdReport?.(kfdTest?.id)} title="KFD 분석 생성">생성</button>
      </td>
    );
  }
  return <td><RiskChipButton level={kfdRiskLevel || 'excellent'} onClick={() => onOpenKfdReport?.(kfdTest?.id)} /></td>;
}
```

- [ ] **Step 2: StudentStatusRow 재배치 — KFD를 종합분석 앞으로, personality-separator 제거**

`StudentStatusRow` 함수 전체를 다음으로 교체(로딩 행·본문 행 모두 칼럼 순서를
`체크박스, 번호, 이름, SCT, HTP, PITR, KFD, 종합분석, 성격돋보기, 교우관계`로 맞춘다):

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
        <KfdCell kfdStatus={kfdStatus} kfdLoading={kfdLoading} onOpenKfdReport={onOpenKfdReport} />
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
        <td><span className="incomplete-status">상태 확인 중</span></td>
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
      <KfdCell kfdStatus={kfdStatus} kfdLoading={kfdLoading} onOpenKfdReport={onOpenKfdReport} />
      <td>
        {(sct && htp && sctReportGenerated && htpReportGenerated)
          ? (comprehensiveReportGenerated
            ? <RiskChipButton level={status.comprehensiveRiskLevel || 'excellent'} onClick={() => onShowProfessionalReport?.(student.number)} />
            : <button className="generate-chip" type="button" onClick={() => onGenerateReport?.(student.number, 'comprehensive')} title="종합분석 생성">생성</button>)
          : (sct && htp)
            ? <span className="status-pending">개별분석 대기중</span>
            : <span className="not-available">-</span>}
      </td>
      <td>
        {personalityCompleted
          ? (personalityTeacherReportGenerated
            ? <button className="view-chip" type="button" onClick={() => onViewPersonalityReport?.(status.personalityTest?.id)} title="교사용 전문보고서 보기">보기</button>
            : <button className="generate-chip" type="button" onClick={() => onGeneratePersonalityReport?.(status.personalityTest?.id)} title="교사용 전문보고서 생성">생성</button>)
          : <span className="incomplete-status">미완료</span>}
      </td>
      <td>
        <button className="view-chip" type="button" onClick={() => onOpenRelationshipReport?.(student.number)} title="교우관계 교사용 보고서 보기(없으면 생성 안내)">보기</button>
      </td>
    </tr>
  );
}
```

- [ ] **Step 3: 헤더를 2행 그룹 구조로 교체**

`<thead>` 블록 전체(현재 405~423행 부근)를 다음으로 교체:

```jsx
            <thead>
              <tr>
                <th className="checkbox-column" rowSpan={2}>
                  <label className="checkbox-container">
                    <input type="checkbox" id="select-all-tests" onChange={onToggleSelectAll} />
                    <span className="checkmark" />
                  </label>
                </th>
                <th rowSpan={2}>번호</th>
                <th rowSpan={2}>이름</th>
                <th colSpan={4} className="test-status-table-group">개별 검사</th>
                <th rowSpan={2}>종합분석<br />(SCT, HTP)</th>
                <th colSpan={2} className="test-status-table-group">추가 검사</th>
              </tr>
              <tr>
                <th>생각탐험수첩<br />(SCT 검사)</th>
                <th>마음그림여행<br />(HTP 검사)</th>
                <th>빗속의 나<br />(PITR 검사)</th>
                <th>가족그림탐험<br />(KFD 검사)</th>
                <th>성격돋보기<br />(성격검사)</th>
                <th>교우관계<br />(교사 보고서)</th>
              </tr>
            </thead>
```

- [ ] **Step 4: 통계 카드에 KFD 카드 추가**

`<div className="test-summary-cards">` 블록(현재 360~367행 부근)을 다음으로 교체
(PITR 카드 뒤, 성격검사 카드 앞에 KFD 카드 삽입):

```jsx
      <div className="test-summary-cards">
        <SummaryCard type="total" title="전체 학생" value={stats.totalStudents || 0} subtext="명" />
        <SummaryCard type="sct" title="SCT 완료" value={`${stats.sctCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.sctCompletionRate || 0}% 완료`} />
        <SummaryCard type="htp" title="HTP 완료" value={`${stats.htpCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.htpCompletionRate || 0}% 완료`} />
        <SummaryCard type="pitr" title="PITR 완료" value={`${Object.keys(pitrStatuses || {}).length}/${stats.totalStudents || 0}`} subtext="빗속의 나" />
        <SummaryCard type="kfd" title="KFD 완료" value={`${Object.keys(kfdStatuses || {}).length}/${stats.totalStudents || 0}`} subtext="가족그림탐험" />
        <SummaryCard type="personality" title="성격검사 완료" value={`${stats.personalityCompleted || 0}/${stats.totalStudents || 0}`} subtext={`${stats.personalityCompletionRate || 0}% 완료`} />
        <SummaryCard type="attention" title="AI 위험도 분석" value={stats.highRiskStudents || 0} subtext="명 주의 / 위험" hasRisk={(stats.highRiskStudents || 0) > 0} />
      </div>
```

- [ ] **Step 5: 테스트 통과 확인**

Run: `npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx tests/ui/teacher-tests-view.test.jsx`
Expected: Task 1의 새 테스트 5개 포함 전부 PASS. `tests/ui/teacher-tests-view.test.jsx`(구조
검사, 훅을 직접 호출하는 파일)는 이미 `useKfdStatuses`를 모킹하고 있으므로 영향 없어야 한다.

- [ ] **Step 6: 커밋**

```bash
git add src/ui/teacher-tests/TeacherTestsView.jsx
git commit -m "feat: reorder test-results columns, unify action chips, add KFD summary card"
```

---

### Task 3: CSS 재설계 — 테두리 제거, 지브라 스트라이핑, 칩 통일, 카드 색

**Files:**
- Modify: `src/ui/teacher-tests/teacher-tests.css`

- [ ] **Step 1: 섹션 테두리 제거**

`.mte-teacher-tests .risk-detection-section, .mte-teacher-tests .test-status-section` 규칙에서
`border: 1px solid var(--mte-border-subtle);` 줄만 삭제:

```css
.mte-teacher-tests .risk-detection-section,
.mte-teacher-tests .test-status-section {
  background: var(--mte-bg-surface);
  border-radius: var(--mte-radius-md);
  padding: var(--mte-space-5);
  margin-bottom: var(--mte-space-5);
}
```

- [ ] **Step 2: 표 테두리 제거 + 지브라 스트라이핑 + 그룹 헤더 스타일**

`.mte-teacher-tests .test-status-table th`부터 `.mte-teacher-tests .test-status-table tbody
tr:hover`까지(현재 147~163행 부근) 전체를 다음으로 교체:

```css
.mte-teacher-tests .test-status-table th {
  padding: var(--mte-space-2) var(--mte-space-3);
  background: var(--mte-bg-surface-muted);
  color: var(--mte-text-secondary);
  font-weight: 600;
  text-align: left;
  white-space: nowrap;
}

.mte-teacher-tests .test-status-table th[rowSpan] {
  vertical-align: middle;
}

.mte-teacher-tests .test-status-table th.test-status-table-group {
  text-align: center;
  font-weight: 500;
  font-size: var(--mte-font-size-xs);
}

.mte-teacher-tests .test-status-table td {
  padding: var(--mte-space-2) var(--mte-space-3);
}

.mte-teacher-tests .test-status-table tbody tr:nth-child(even) td {
  background: var(--mte-bg-surface-muted);
}

.mte-teacher-tests .test-status-table tbody tr:nth-child(even) td:first-child {
  border-radius: var(--mte-radius-sm) 0 0 var(--mte-radius-sm);
}

.mte-teacher-tests .test-status-table tbody tr:nth-child(even) td:last-child {
  border-radius: 0 var(--mte-radius-sm) var(--mte-radius-sm) 0;
}

.mte-teacher-tests .test-status-table tbody tr:hover td {
  background: color-mix(in srgb, var(--mte-color-brand-400) 10%, var(--mte-bg-surface));
}
```

- [ ] **Step 3: 칩 3종(위험도/보기/생성) 통일**

`.mte-teacher-tests .risk-chip, .mte-teacher-tests .view-chip`부터
`.mte-teacher-tests .risk-chip:hover, .mte-teacher-tests .view-chip:hover`까지(현재
186~207행 부근) 전체를 다음으로 교체:

```css
/* 위험도 칩 배경색은 JSX가 RISK_LEVEL_COLOR로 인라인 지정, 여기선 3종 칩의 형태만 통일. */
.mte-teacher-tests .risk-chip,
.mte-teacher-tests .view-chip,
.mte-teacher-tests .generate-chip {
  border: none;
  cursor: pointer;
  padding: var(--mte-space-1) var(--mte-space-3);
  border-radius: var(--mte-radius-pill);
  font-size: var(--mte-font-size-xs);
  font-weight: 600;
  white-space: nowrap;
  transition: filter var(--mte-motion-normal);
}

.mte-teacher-tests .risk-chip,
.mte-teacher-tests .view-chip {
  color: var(--mte-text-inverse);
}

.mte-teacher-tests .view-chip {
  background: var(--mte-color-brand-400);
}

.mte-teacher-tests .generate-chip {
  background: var(--mte-bg-surface-muted);
  color: var(--mte-text-secondary);
}

.mte-teacher-tests .risk-chip:hover,
.mte-teacher-tests .view-chip:hover,
.mte-teacher-tests .generate-chip:hover {
  filter: brightness(0.94);
}
```

- [ ] **Step 4: 통계 카드 카테고리 색 추가**

`.mte-teacher-tests .summary-card.attention.has-risk .card-subtext`(현재 없음 — 마지막
`.summary-card` 관련 규칙인 `.mte-teacher-tests .summary-card .card-subtext` 블록, 50~54행
부근) 바로 뒤에 추가:

```css
.mte-teacher-tests .summary-card.sct,
.mte-teacher-tests .summary-card.htp,
.mte-teacher-tests .summary-card.pitr,
.mte-teacher-tests .summary-card.kfd {
  background: color-mix(in srgb, var(--mte-color-brand-400) 10%, var(--mte-bg-surface));
}

.mte-teacher-tests .summary-card.sct .card-label,
.mte-teacher-tests .summary-card.htp .card-label,
.mte-teacher-tests .summary-card.pitr .card-label,
.mte-teacher-tests .summary-card.kfd .card-label {
  color: var(--mte-text-brand);
}

.mte-teacher-tests .summary-card.personality {
  background: color-mix(in srgb, var(--mte-color-info) 10%, var(--mte-bg-surface));
}

.mte-teacher-tests .summary-card.personality .card-label {
  color: var(--mte-color-info);
}
```

- [ ] **Step 5: 문법 검사 + 테스트 확인**

Run: `node tools/check-syntax.mjs`
Expected: 에러 0건(CSS는 이 도구 대상이 아니지만 JSX와 같이 커밋하는 습관 유지 차원).

Run: `npx.cmd vitest run tests/ui/teacher-tests-view.rtl.test.jsx tests/ui/teacher-tests-view.test.jsx`
Expected: 전부 PASS(CSS 변경은 jsdom 렌더 테스트에 직접 영향 없음 — 클래스명 검증만 하므로
Task 2에서 이미 통과했어야 함, 여기서는 회귀 없는지 재확인).

- [ ] **Step 6: 커밋**

```bash
git add src/ui/teacher-tests/teacher-tests.css
git commit -m "style: remove borders, add zebra striping and category-tinted cards"
```

---

### Task 4: kfd-teacher-column.rtl.test.jsx 헤더 개수 검증 갱신

**Files:**
- Modify: `tests/ui/kfd-teacher-column.rtl.test.jsx`

- [ ] **Step 1: 헤더 구조 테스트 교체**

`테이블 헤더가 위험도 열 없이 10개이며 KFD 검사 열이 있다` 테스트(현재 98~107행 부근) 전체를
다음으로 교체:

```jsx
  it('테이블 헤더가 위험도 열 없이 2행 그룹 구조이며 KFD 검사 열이 있다', () => {
    mockUseKfdStatuses.mockReturnValue({ loading: false, statuses: {} });
    const stats = SAMPLE_STATS({});
    const { container } = render(
      <TeacherTestsView stats={stats} priorityStudents={[]} sortedStudents={[]} />
    );
    expect(container.textContent).toContain('빗속의 나');
    expect(container.textContent).toContain('가족그림탐험');
    expect(container.querySelectorAll('.test-status-table thead tr')).toHaveLength(2);
    expect(container.querySelectorAll('.test-status-table thead th').length).toBeGreaterThan(0);
    const headerText = container.querySelector('.test-status-table thead').textContent;
    expect(headerText).not.toContain('위험도');
  });
```

- [ ] **Step 2: 테스트 통과 확인**

Run: `npx.cmd vitest run tests/ui/kfd-teacher-column.rtl.test.jsx --reporter=verbose`
Expected: 5개 전부 PASS.

- [ ] **Step 3: 커밋**

```bash
git add tests/ui/kfd-teacher-column.rtl.test.jsx
git commit -m "test: update KFD column header assertions for two-row grouped thead"
```

---

### Task 5: 전체 검증

**Files:** 없음 (검증만)

- [ ] **Step 1: 전체 단위 테스트**

Run: `npx.cmd vitest run`
Expected: 전체 PASS. 실패가 있으면 이 변경으로 깨진 것인지 확인하고 고친 뒤 재실행.

- [ ] **Step 2: 빌드**

Run: `npm.cmd run build`
Expected: 에러 없음.

- [ ] **Step 3: PROGRESS.md 갱신 + 커밋**

`docs/superpowers/PROGRESS.md` 끝에 한 줄 요약 추가: 검사결과 화면 시각 재설계(테두리 제거,
칩 3종 통일, 칼럼 재배치, KFD 통계 카드) 완료, 다음 할 일은 Part 2(종합분석 4종 검사 확장,
별도 계획서).

```bash
git add docs/superpowers/PROGRESS.md
git commit -m "docs: record test-results visual redesign completion"
```

---

### Task 6: 라이브 눈 확인 (dev 서버)

**Files:** 없음 (검증만)

- [ ] **Step 1: dev 서버 실행 + teacher401/1234 로그인**

브라우저 프리뷰 도구로 `vite-dev` 서버 실행(http://localhost:5199) → 선생님 탭 →
teacher401/1234 로그인 → 검사 결과 탭 진입.

- [ ] **Step 2: 확인 항목**

- 표에 도드라지는 테두리/세로줄이 없는지(짝수 행만 은은한 배경으로 구분되는지).
- 헤더가 "개별 검사"(4칸) / 종합분석(1칸) / "추가 검사"(2칸) 그룹으로 보이는지, KFD가
  종합분석 앞(4번째 개별 검사)에 있는지.
- 위험도 칩, "생성" 칩, "보기" 칩이 전부 같은 둥근 pill 모양인지(생성=회색, 보기=청록,
  위험도=등급색).
- 통계 카드 7개(전체 학생 포함) 전부 렌더되고, KFD 카드가 있는지, SCT/HTP/PITR/KFD가 같은
  청록 계열 색, 성격이 파란 계열 색으로 통일되어 보이는지.
- 콘솔 에러 0건.

- [ ] **Step 3: 문제 없으면 완료, 문제 있으면 수정 후 Task 5 재실행**

시각 문제는 `teacher-tests.css`만 수정 → `node tools/check-syntax.mjs` → `style:` 커밋으로
마무리.
