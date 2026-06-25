import { describe, it, expect } from 'vitest';
import {
  STUDENT_STATUS_CLASS,
  STUDENT_STATUS_TEXT,
  getStatusTooltip,
  formatTestDateShort,
  calculateTestStatus,
  formatDateRelative,
  computeStudentStatus,
  buildStudentRowViewModel,
} from '../../src/data/student-row-view-model.js';

// ── formatTestDateShort ─────────────────────────────────────────────────────

describe('formatTestDateShort', () => {
  it('returns 날짜 미상 for falsy input', () => {
    expect(formatTestDateShort(null)).toBe('날짜 미상');
    expect(formatTestDateShort(undefined)).toBe('날짜 미상');
    expect(formatTestDateShort('')).toBe('날짜 미상');
  });

  it('formats a YYYY-MM-DD string to MM.DD', () => {
    expect(formatTestDateShort('2024-06-15')).toBe('06.15');
  });

  it('handles Firebase Timestamp {seconds}', () => {
    const ts = { seconds: new Date('2024-03-07').getTime() / 1000, nanoseconds: 0 };
    expect(formatTestDateShort(ts)).toBe('03.07');
  });

  it('handles Firebase Timestamp object with toDate()', () => {
    const ts = { toDate: () => new Date('2024-11-01') };
    expect(formatTestDateShort(ts)).toBe('11.01');
  });

  it('returns 날짜 미상 for invalid date string', () => {
    expect(formatTestDateShort('not-a-date')).toBe('날짜 미상');
  });
});

// ── calculateTestStatus ─────────────────────────────────────────────────────

describe('calculateTestStatus', () => {
  const now = new Date();
  const minus1m = new Date(now); minus1m.setMonth(now.getMonth() - 1);
  const minus4m = new Date(now); minus4m.setMonth(now.getMonth() - 4);
  const minus8m = new Date(now); minus8m.setMonth(now.getMonth() - 8);

  it('returns no-test for falsy input', () => {
    expect(calculateTestStatus(null, now)).toBe('no-test');
    expect(calculateTestStatus(undefined, now)).toBe('no-test');
  });

  it('returns recent for test within 3 months', () => {
    expect(calculateTestStatus(toDateStr(minus1m), now)).toBe('recent');
  });

  it('returns warning for test 3-6 months ago', () => {
    expect(calculateTestStatus(toDateStr(minus4m), now)).toBe('warning');
  });

  it('returns overdue for test 6+ months ago', () => {
    expect(calculateTestStatus(toDateStr(minus8m), now)).toBe('overdue');
  });

  it('handles Firebase Timestamp with toDate()', () => {
    const ts = { toDate: () => minus1m };
    expect(calculateTestStatus(ts, now)).toBe('recent');
  });
});

// ── formatDateRelative ──────────────────────────────────────────────────────

describe('formatDateRelative', () => {
  const now = new Date('2026-06-25');
  const todayStr = '2026-06-25';

  it('returns empty string for falsy input', () => {
    expect(formatDateRelative(null, now)).toBe('');
    expect(formatDateRelative(undefined, now)).toBe('');
  });

  it('returns 오늘 for today', () => {
    expect(formatDateRelative(todayStr, now)).toBe('오늘');
  });

  it('returns 어제 for yesterday', () => {
    expect(formatDateRelative('2026-06-24', now)).toBe('어제');
  });

  it('returns N일 전 within a week', () => {
    expect(formatDateRelative('2026-06-22', now)).toBe('3일 전');
  });

  it('returns N주 전 within a month', () => {
    expect(formatDateRelative('2026-06-04', now)).toBe('3주 전');
  });

  it('returns N개월 전 for over a month', () => {
    expect(formatDateRelative('2026-04-25', now)).toBe('2개월 전');
  });

  it('handles future date', () => {
    expect(formatDateRelative('2026-06-26', now)).toBe('내일');
    expect(formatDateRelative('2026-06-30', now)).toBe('5일 후');
    expect(formatDateRelative('2026-07-02', now)).toBe('1주 후');
  });

  it('handles ISO datetime string', () => {
    const result = formatDateRelative('2026-06-25T10:00:00', now);
    expect(result).toBe('오늘');
  });
});

// ── computeStudentStatus ────────────────────────────────────────────────────

describe('computeStudentStatus', () => {
  const ref = new Date('2026-06-25');

  it('returns inactive for null/missing emotionData', () => {
    expect(computeStudentStatus(null)).toBe('inactive');
    expect(computeStudentStatus({})).toBe('inactive');
    expect(computeStudentStatus({ recent: null })).toBe('inactive');
  });

  it('returns inactive if last record > 7 days ago', () => {
    const ed = { recent: { intensity: 4 }, lastDate: '2026-06-10' };
    expect(computeStudentStatus(ed, ref)).toBe('inactive');
  });

  it('returns active when recent emotion intensity >= 3', () => {
    const ed = { recent: { intensity: 4 }, lastDate: '2026-06-23' };
    expect(computeStudentStatus(ed, ref)).toBe('active');
  });

  it('returns attention when recent emotion intensity < 3', () => {
    const ed = { recent: { intensity: 2 }, lastDate: '2026-06-24' };
    expect(computeStudentStatus(ed, ref)).toBe('attention');
  });
});

// ── getStatusTooltip ────────────────────────────────────────────────────────

describe('getStatusTooltip', () => {
  it('returns tooltip for each status', () => {
    expect(getStatusTooltip('active')).toContain('양호');
    expect(getStatusTooltip('attention')).toContain('주의');
    expect(getStatusTooltip('inactive')).toContain('미참여');
  });

  it('returns fallback for unknown status', () => {
    expect(getStatusTooltip('unknown')).toBe('마음 상태 정보 없음');
  });
});

// ── constants ───────────────────────────────────────────────────────────────

describe('STUDENT_STATUS constants', () => {
  it('maps active/attention/inactive to CSS class', () => {
    expect(STUDENT_STATUS_CLASS.active).toBe('status-active');
    expect(STUDENT_STATUS_CLASS.attention).toBe('status-attention');
    expect(STUDENT_STATUS_CLASS.inactive).toBe('status-inactive');
  });

  it('maps active/attention/inactive to Korean text', () => {
    expect(STUDENT_STATUS_TEXT.active).toBe('양호');
    expect(STUDENT_STATUS_TEXT.attention).toBe('주의');
    expect(STUDENT_STATUS_TEXT.inactive).toBe('미참여');
  });
});

// ── buildStudentRowViewModel ────────────────────────────────────────────────

const makeStudent = (overrides = {}) => ({
  id: 'school_4_1_5',
  number: 5,
  name: '홍길동',
  gender: '남',
  ...overrides,
});

// 실제 현재 날짜 기준으로 동적 생성 (테스트 실행 시점에 무관하게 통과)
// toISOString()은 UTC로 변환하므로 KST 등 UTC+오프셋 시간대에서 자정 근처에 실행되면
// 로컬 달력 날짜와 하루 어긋날 수 있다 — 로컬 날짜 구성요소로 직접 포맷한다.
const today = new Date();
const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
const toDateStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const makeEmotionData = (overrides = {}) => ({
  recent: { emotion: '행복해', intensity: 4 },
  lastDate: toDateStr(yesterday),
  totalCount: 12,
  ...overrides,
});

const makeTestStatus = () => {
  const recentDate = new Date(today); recentDate.setMonth(today.getMonth() - 1);
  const warningDate = new Date(today); warningDate.setMonth(today.getMonth() - 4);
  const oldDate = new Date(today); oldDate.setFullYear(today.getFullYear() - 1);
  return {
    sct: { date: toDateStr(recentDate), id: 'sct-doc-1' },
    htp: { date: toDateStr(warningDate), id: 'htp-doc-1' },
    personality: null,
    relationship: { date: toDateStr(oldDate) },
  };
};

const mockDeps = {
  getEmotionCategory: (emotion) => (emotion === '행복해' ? 'positive' : 'neutral'),
  getEmotionIcon: (emotion) => (emotion === '행복해' ? '😊' : '😶'),
};

describe('buildStudentRowViewModel — loading stub', () => {
  it('returns loading row with null fields', () => {
    const now = new Date('2024-06-25');
    const row = buildStudentRowViewModel(makeStudent(), null, null, null, 0, { loading: true }, mockDeps);
    expect(row.loading).toBe(true);
    expect(row.number).toBe(5);
    expect(row.name).toBe('홍길동');
    expect(row.emotion).toBeNull();
    expect(row.tests).toBeNull();
    expect(row.status).toBeNull();
  });
});

describe('buildStudentRowViewModel — full row', () => {
  const student = makeStudent();
  const emotionData = makeEmotionData();
  const testStatus = makeTestStatus();
  const row = buildStudentRowViewModel(student, emotionData, testStatus, 'active', 0, {}, mockDeps);

  it('includes base fields', () => {
    expect(row.id).toBe('school_4_1_5');
    expect(row.number).toBe(5);
    expect(row.genderClass).toBe('male');
    expect(row.loading).toBe(false);
  });

  it('resolves emotion via deps', () => {
    expect(row.emotion.category).toBe('positive');
    expect(row.emotion.icon).toBe('😊');
    expect(row.emotion.label).toBe('행복해');
  });

  it('formats totalCount and lastDateLabel', () => {
    expect(row.totalCount).toBe(12);
    expect(row.lastDateLabel).toBe('어제'); // makeEmotionData uses yesterday
  });

  it('resolves tests — sct/htp with reportId, relationship without', () => {
    expect(row.tests.sct.reportId).toBe('sct-doc-1');
    expect(row.tests.htp.reportId).toBe('htp-doc-1');
    expect(row.tests.personality).toBeNull();
    expect(row.tests.relationship.reportId).toBeNull();
  });

  it('maps status to text and class', () => {
    expect(row.status).toBe('active');
    expect(row.statusText).toBe('양호');
    expect(row.statusClass).toBe('status-active');
    expect(row.statusTooltip).toContain('양호');
  });
});

describe('buildStudentRowViewModel — no emotion data', () => {
  it('shows 기록 없음 for missing emotion', () => {
    const row = buildStudentRowViewModel(
      makeStudent(),
      { recent: null, lastDate: null, totalCount: 0 },
      makeTestStatus(),
      'inactive',
      1,
      {},
      mockDeps
    );
    expect(row.emotion).toBeNull();
    expect(row.lastDateLabel).toBe('기록 없음');
    expect(row.totalCount).toBe(0);
  });
});

describe('buildStudentRowViewModel — female gender', () => {
  it('sets genderClass female', () => {
    const row = buildStudentRowViewModel(
      makeStudent({ gender: '여' }),
      makeEmotionData(),
      makeTestStatus(),
      'active',
      0,
      {},
      mockDeps
    );
    expect(row.genderClass).toBe('female');
    expect(row.genderLabel).toBe('여');
  });
});
