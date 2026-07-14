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
