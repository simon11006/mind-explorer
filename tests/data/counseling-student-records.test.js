import { describe, it, expect } from 'vitest';
import { buildStudentRecordGroups, getStudentCounselingCsvFileName } from '../../src/data/counseling-student-records.js';

const roster = [{ number: '10', name: '차' }, { number: '2', name: '나' }, { number: '1', name: '가' }];
const twins = [{ number: '3', name: '민준' }, { number: '7', name: '민준' }, { number: '1', name: '가' }];
const rec = (id, studentNumber, studentName, extra = {}) => ({ id, studentNumber, studentName, date: '2026-05-01', ...extra });
const ids = (list) => list.map((r) => r.id);
const find = (groups, name) => groups.find((g) => g.name === name);

describe('buildStudentRecordGroups', () => {
  it('번호순으로 묶고, 기록이 없는 학생도 포함한다', () => {
    const groups = buildStudentRecordGroups([rec('a', 2, '나'), rec('b', '02', ' 나 ')], roster);
    expect(groups.map((g) => `${g.number}${g.name}`)).toEqual(['1가', '2나', '10차']);
    expect(ids(find(groups, '나').records)).toEqual(['a', 'b']);
    expect(find(groups, '가').records).toEqual([]);
  });

  it('번호가 같아도 이름이 다르면 다른 학생으로 나누어 맨 뒤에 둔다(작년 같은 반 학생)', () => {
    const groups = buildStudentRecordGroups([rec('new', '1', '가'), rec('old', '1', '졸업생')], roster);
    expect(ids(find(groups, '가').records)).toEqual(['new']);
    const last = groups[groups.length - 1];
    expect(last).toMatchObject({ name: '졸업생', inRoster: false });
    expect(ids(last.records)).toEqual(['old']);
  });

  it('번호가 바뀐 학생은 이름이 명단에 하나뿐일 때만 이어 붙인다', () => {
    expect(ids(find(buildStudentRecordGroups([rec('a', '7', '나')], roster), '나').records)).toEqual(['a']);
    const groups = buildStudentRecordGroups([rec('a', '7', '민준'), rec('b', '9', '민준')], twins);
    expect(groups.map((g) => [g.number, g.inRoster, ids(g.records)])).toEqual([
      ['1', true, []], ['3', true, []], ['7', true, ['a']], ['9', false, ['b']],
    ]);
  });

  it('관련 학생으로 적힌 기록은 따로 모은다(본인 기록은 제외)', () => {
    const groups = buildStudentRecordGroups([
      rec('a', '1', '가', { relatedStudents: [{ number: '2', name: '나' }, { number: null, name: '차' }, { number: '1', name: '가' }] }),
    ], roster);
    expect(ids(find(groups, '나').relatedRecords)).toEqual(['a']);
    expect(ids(find(groups, '차').relatedRecords)).toEqual(['a']);
    expect(find(groups, '가').relatedRecords).toEqual([]);
  });

  it('번호 없이 적힌 관련 학생이 동명이인이면 누구인지 추측하지 않는다', () => {
    const groups = buildStudentRecordGroups(
      [rec('a', '1', '가', { relatedStudents: [{ number: null, name: '민준' }] })], twins,
    );
    expect(groups.every((g) => g.relatedRecords.length === 0)).toBe(true);
  });

  it('명단이 없으면 기록에 있는 학생으로 만든다', () => {
    const groups = buildStudentRecordGroups([rec('b', '2', '나'), rec('a', '1', '가')], []);
    expect(groups.map((g) => [g.name, g.inRoster])).toEqual([['가', true], ['나', true]]);
  });
});

describe('getStudentCounselingCsvFileName', () => {
  it('학급·번호·이름을 넣는다', () => {
    expect(getStudentCounselingCsvFileName({ number: '3', name: '김 하늘' }, { className: '4학년2반' }))
      .toBe('상담기록_4학년2반_3번_김_하늘.csv');
  });
});
