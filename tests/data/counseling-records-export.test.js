import { describe, it, expect } from 'vitest';
import {
  getSchoolYear, getSchoolYearOfDate, isRecordInPeriod, shiftPeriod, switchPeriodMode, getPeriodLabel,
  buildCounselingRecordsCsv, getCounselingCsvFileName, getCounseleeLabel, normalizeCounselee,
  buildPastCounselingRecord, sortRecordsByDateTime,
} from '../../src/data/counseling-records-export.js';

describe('학년도(3월~다음 해 2월)', () => {
  it('3월부터 새 학년도, 1·2월은 전 학년도', () => {
    expect(getSchoolYear(2026, 2)).toBe(2026);
    expect(getSchoolYear(2026, 11)).toBe(2026);
    expect(getSchoolYear(2027, 0)).toBe(2026);
    expect(getSchoolYear(2027, 1)).toBe(2026);
    expect(getSchoolYearOfDate('2027-02-28')).toBe(2026);
    expect(getSchoolYearOfDate('2026-03-01')).toBe(2026);
    expect(getSchoolYearOfDate('2026-02-28')).toBe(2025);
  });

  it('기간 필터: 월별과 학년도', () => {
    const r = { date: '2027-02-10' };
    expect(isRecordInPeriod(r, { mode: 'month', year: 2027, month: 1 })).toBe(true);
    expect(isRecordInPeriod(r, { mode: 'month', year: 2027, month: 0 })).toBe(false);
    expect(isRecordInPeriod(r, { mode: 'schoolYear', schoolYear: 2026 })).toBe(true);
    expect(isRecordInPeriod(r, { mode: 'schoolYear', schoolYear: 2027 })).toBe(false);
    expect(isRecordInPeriod({ date: '' }, { mode: 'schoolYear', schoolYear: 2026 })).toBe(false);
  });

  it('이동·전환·이름', () => {
    expect(shiftPeriod({ mode: 'month', year: 2026, month: 11 }, 1)).toMatchObject({ year: 2027, month: 0 });
    expect(shiftPeriod({ mode: 'month', year: 2026, month: 0 }, -1)).toMatchObject({ year: 2025, month: 11 });
    expect(shiftPeriod({ mode: 'schoolYear', schoolYear: 2026 }, -1).schoolYear).toBe(2025);
    const sy = switchPeriodMode({ mode: 'month', year: 2027, month: 1 }, 'schoolYear');
    expect(sy.schoolYear).toBe(2026);
    expect(getPeriodLabel(sy)).toBe('2026학년도');
    // 학년도 → 월: 보던 달로 돌아간다
    expect(switchPeriodMode(sy, 'month')).toMatchObject({ mode: 'month', year: 2027, month: 1 });
    // 보던 달이 다른 학년도면 그 학년도의 3월
    const moved = shiftPeriod(sy, -1);
    expect(switchPeriodMode(moved, 'month', new Date(2026, 10, 11))).toMatchObject({ year: 2025, month: 2 });
    expect(getPeriodLabel({ mode: 'month', year: 2026, month: 10 })).toBe('2026년 11월');
  });
});

describe('상담 대상', () => {
  it('학생/학부모 표기', () => {
    expect(getCounseleeLabel({})).toBe('학생');
    expect(getCounseleeLabel({ counselee: 'parent', parentRelation: '어머니' })).toBe('학부모(어머니)');
    expect(getCounseleeLabel({ counselee: 'parent' })).toBe('학부모');
    expect(normalizeCounselee({ counselee: 'parent', parentRelation: ' 아버지 ' })).toEqual({ counselee: 'parent', parentRelation: '아버지' });
    expect(normalizeCounselee({ counselee: 'student', parentRelation: '어머니' })).toEqual({ counselee: 'student', parentRelation: null });
  });
});

describe('CSV 내보내기', () => {
  it('BOM·헤더·따옴표 처리', () => {
    const csv = buildCounselingRecordsCsv([{
      date: '2026-11-10', time: '12:30', location: '교실', studentNumber: '8', studentName: '윤승유',
      counselee: 'parent', parentRelation: '어머니', topic: '친구관계', summary: '말다툼, "사과"함\n다음 주 확인',
      relatedStudents: [{ number: '3', name: '김하늘' }], teacherOpinion: '지도함', result: 'improved',
      studentCondition: 'good', followUpNeeded: false, teacherName: '김선생',
    }]);
    expect(csv.startsWith('﻿날짜,시간,장소,번호,학생 이름,상담 대상,주제,상담 내용,관련 학생,교사 의견 및 지도 내용')).toBe(true);
    const line = csv.split('\r\n')[1];
    expect(line).toContain('학부모(어머니)');
    expect(line).toContain('"말다툼, ""사과""함\n다음 주 확인"');
    expect(line).toContain('3번 김하늘');
    expect(line).toContain('개선됨');
    expect(line).toContain('좋음');
  });

  it('파일 이름', () => {
    expect(getCounselingCsvFileName({ mode: 'schoolYear', schoolYear: 2026 }, { className: '4학년2반' })).toBe('상담기록_4학년2반_2026학년도.csv');
    expect(getCounselingCsvFileName({ mode: 'month', year: 2026, month: 2 })).toBe('상담기록_2026년_03월.csv');
  });

  it('날짜·시간 순 정렬', () => {
    const sorted = sortRecordsByDateTime([
      { id: 'b', date: '2026-11-10', time: '13:00' },
      { id: 'a', date: '2026-11-10', time: '09:00' },
      { id: 'c', date: '2026-03-02', time: '10:00' },
    ]);
    expect(sorted.map((r) => r.id)).toEqual(['c', 'a', 'b']);
  });
});

describe('지난 상담 바로 기록', () => {
  it('완료 상태 기록 문서를 만든다', () => {
    const now = new Date('2026-11-11T01:00:00Z');
    const rec = buildPastCounselingRecord({
      student: '8|윤승유', counselee: 'parent', parentRelation: '어머니', date: '2026-11-03', time: '15:00',
      location: '교실', topic: '가족문제', summary: '학부모 상담', result: 'ongoing', teacherOpinion: ' 가정과 협력 ',
      relatedStudents: [], nextDate: '',
    }, { school: '체험초', grade: '4', classNum: '2', teacherId: 't1', teacherName: '김선생', now });
    expect(rec).toMatchObject({
      studentNumber: '8', studentName: '윤승유', school: '체험초', grade: '4', class: '2',
      counselee: 'parent', parentRelation: '어머니', status: 'completed', date: '2026-11-03',
      teacherOpinion: '가정과 협력', followUpNeeded: false, nextDate: null,
      createdAt: now.toISOString(), completedAt: now.toISOString(), recordedDirectly: true,
    });
  });
});
