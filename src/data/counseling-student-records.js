// 상담 기록 '학생별' 보기: 기록을 학생 단위로 묶는 순수 함수.
// 상담 기록은 학교/학년/반으로만 조회돼 작년 같은 반 기록도 섞여 올 수 있다. 번호만으로 묶으면
// 다른 학생의 상담이 합쳐지므로 반드시 번호와 이름을 함께 본다.
import { normalizeRelatedStudents } from './counseling-view-model.js';

function normNumber(value) {
  return String(value ?? '').trim().replace(/^0+(?=\d)/, '');
}

function normName(value) {
  return String(value ?? '').trim();
}

function createGroup(number, name, inRoster) {
  return { key: `${number}|${name}`, number, name, inRoster, records: [], relatedRecords: [] };
}

// 번호+이름이 일치하는 학생, 없으면 같은 이름이 한 명뿐일 때 그 학생(번호가 바뀌었거나 안 적힌 경우).
function findGroup(groups, number, name) {
  const sameName = groups.filter((g) => g.name === name);
  return sameName.find((g) => g.number === number) || (sameName.length === 1 ? sameName[0] : null);
}

function compareGroups(a, b) {
  if (a.inRoster !== b.inRoster) return a.inRoster ? -1 : 1;
  return (Number(a.number) || 0) - (Number(b.number) || 0) || a.name.localeCompare(b.name, 'ko');
}

/*
 * 반환: [{ key, number, name, inRoster, records, relatedRecords }] (명단 학생 번호순 → 명단에 없는 학생).
 * records는 본인 상담, relatedRecords는 다른 학생의 상담에 '관련 학생'으로 적힌 기록이다.
 * 명단(roster)이 비어 있으면 기록에 있는 학생만으로 만들고 모두 inRoster: true로 둔다.
 */
export function buildStudentRecordGroups(records = [], roster = []) {
  const rosterGroups = new Map();
  for (const s of roster) {
    const group = createGroup(normNumber(s.number), normName(s.name), true);
    if (group.name) rosterGroups.set(group.key, group);
  }
  const rosterList = [...rosterGroups.values()];
  const hasRoster = rosterList.length > 0;
  const otherGroups = new Map();

  const owners = records.map((record) => {
    const number = normNumber(record.studentNumber);
    const name = normName(record.studentName);
    let group = findGroup(rosterList, number, name);
    if (!group) {
      const key = `${number}|${name}`;
      group = otherGroups.get(key);
      if (!group) {
        group = createGroup(number, name, !hasRoster);
        otherGroups.set(key, group);
      }
    }
    group.records.push(record);
    return group;
  });

  const groups = [...rosterList, ...otherGroups.values()];
  records.forEach((record, i) => {
    const related = new Set(
      normalizeRelatedStudents(record.relatedStudents)
        .map((s) => findGroup(groups, normNumber(s.number), normName(s.name))),
    );
    for (const group of related) {
      if (group && group !== owners[i]) group.relatedRecords.push(record);
    }
  });

  return groups.sort(compareGroups);
}

export function getStudentCounselingCsvFileName(student, { className = '' } = {}) {
  return `상담기록_${className ? `${className}_` : ''}${student.number}번_${student.name}.csv`.replace(/\s+/g, '_');
}
