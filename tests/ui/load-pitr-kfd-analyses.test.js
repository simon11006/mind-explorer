import { describe, expect, it, vi } from 'vitest';
import { loadLatestPitrKfdAnalyses } from '../../src/ui/teacher-tests/loadPitrKfdAnalyses.js';

const STUDENT = { school: '한빛초', grade: 4, class: 1, number: 2 };

// queryTestResults가 collection 이름으로 pitr_tests/kfd_tests를 구분하므로, 테스트에서는
// collection()이 호출된 인자를 보고 pitr/kfd 중 어느 쪽 조회인지 라우팅한다.
function makeRoutingDeps({ pitrDocs = [], kfdDocs = [] }) {
  return {
    db: {},
    collection: vi.fn((_db, name) => name),
    query: vi.fn((ref, ...constraints) => ({ ref, constraints })),
    where: vi.fn((field, op, value) => [field, op, value]),
    getDocs: vi.fn(async (q) => {
      const docs = q.ref === 'pitr_tests' ? pitrDocs : kfdDocs;
      return { docs: docs.map((d, i) => ({ id: `doc${i}`, data: () => d })) };
    }),
  };
}

describe('loadLatestPitrKfdAnalyses', () => {
  it('returns null for both when no test documents exist', async () => {
    const deps = makeRoutingDeps({});
    const result = await loadLatestPitrKfdAnalyses(STUDENT, deps);
    expect(result).toEqual({ pitr: null, kfd: null });
  });

  it('returns the latest PITR teacherAnalysis for the matching student number', async () => {
    const deps = makeRoutingDeps({
      pitrDocs: [
        { student: { number: 2 }, testDate: '2026-01-01', drawing: { pitr: true }, teacherAnalysis: { summary: '오래된', riskLevel: 'normal' } },
        { student: { number: 2 }, testDate: '2026-06-01', drawing: { pitr: true }, teacherAnalysis: { summary: '최신', riskLevel: 'attention' } },
        { student: { number: 3 }, testDate: '2026-07-01', drawing: { pitr: true }, teacherAnalysis: { summary: '다른학생', riskLevel: 'danger' } },
      ],
    });
    const result = await loadLatestPitrKfdAnalyses(STUDENT, deps);
    expect(result.pitr.summary).toBe('최신');
    expect(result.pitr.riskLevel).toBe('attention');
  });

  it('returns null pitr when the latest doc has no teacherAnalysis yet', async () => {
    const deps = makeRoutingDeps({
      pitrDocs: [{ student: { number: 2 }, testDate: '2026-06-01', drawing: { pitr: true } }],
    });
    const result = await loadLatestPitrKfdAnalyses(STUDENT, deps);
    expect(result.pitr).toBeNull();
  });

  it('returns the latest KFD teacherAnalysis using studentInfo field prefix', async () => {
    const deps = makeRoutingDeps({
      kfdDocs: [
        { studentInfo: { number: 2 }, timestamp: '2026-06-01', drawing: true, teacherAnalysis: { summary: 'KFD 최신', riskLevel: 'normal' } },
      ],
    });
    const result = await loadLatestPitrKfdAnalyses(STUDENT, deps);
    expect(result.kfd.summary).toBe('KFD 최신');
  });
});
