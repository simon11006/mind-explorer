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
