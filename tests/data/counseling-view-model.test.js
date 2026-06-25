import { describe, it, expect } from 'vitest';
import {
  getConsultationStatus, getUrgencyText, getResultText, getTopicIcon, getResultIcon,
  formatActualDate, getTimeAgo, applyRecordsTypeFilter, buildCounselingRequestViewModel,
  buildCounselingRecordViewModel,
} from '../../src/data/counseling-view-model.js';

const NOW = new Date(2026, 5, 15); // 2026-06-15

describe('getConsultationStatus', () => {
  it('returns "completed" when isCompleted is true regardless of date', () => {
    expect(getConsultationStatus('2020-01-01', true, NOW)).toBe('completed');
  });

  it('returns "pending" for a past date that is not completed', () => {
    expect(getConsultationStatus('2026-06-01', false, NOW)).toBe('pending');
  });

  it('returns "scheduled" for a future date that is not completed', () => {
    expect(getConsultationStatus('2026-07-01', false, NOW)).toBe('scheduled');
  });
});

describe('text/icon lookup helpers', () => {
  it('getUrgencyText maps known levels and falls back to 일반', () => {
    expect(getUrgencyText('urgent')).toBe('긴급');
    expect(getUrgencyText('unknown')).toBe('일반');
  });

  it('getResultText maps known results and falls back to the raw value', () => {
    expect(getResultText('resolved')).toBe('문제 해결됨');
    expect(getResultText('xyz')).toBe('xyz');
  });

  it('getTopicIcon maps known topics and falls back to a default icon', () => {
    expect(getTopicIcon('가족문제')).toBe('👪');
    expect(getTopicIcon('알수없음')).toBe('💬');
  });

  it('getResultIcon maps known results and falls back to a default icon', () => {
    expect(getResultIcon('improved')).toBe('📈');
    expect(getResultIcon('xyz')).toBe('📝');
  });
});

describe('formatActualDate', () => {
  it('returns a placeholder for missing input', () => {
    expect(formatActualDate(null)).toBe('시간 정보 없음');
  });

  it('formats AM/PM and 12-hour clock correctly', () => {
    expect(formatActualDate('2026-06-15T09:05:00')).toBe('2026.6.15 오전 9:05 신청');
    expect(formatActualDate('2026-06-15T13:30:00')).toBe('2026.6.15 오후 1:30 신청');
    expect(formatActualDate('2026-06-15T00:00:00')).toBe('2026.6.15 오전 12:00 신청');
    expect(formatActualDate('2026-06-15T12:00:00')).toBe('2026.6.15 오후 12:00 신청');
  });
});

describe('getTimeAgo', () => {
  it('returns a placeholder for missing input', () => {
    expect(getTimeAgo(null, NOW)).toBe('시간 정보 없음');
  });

  it('formats days/hours/minutes ago, falling back to "방금 전"', () => {
    expect(getTimeAgo(new Date(NOW.getTime() - 2 * 86400000).toISOString(), NOW)).toBe('2일 전');
    expect(getTimeAgo(new Date(NOW.getTime() - 3 * 3600000).toISOString(), NOW)).toBe('3시간 전');
    expect(getTimeAgo(new Date(NOW.getTime() - 5 * 60000).toISOString(), NOW)).toBe('5분 전');
    expect(getTimeAgo(NOW.toISOString(), NOW)).toBe('방금 전');
  });
});

describe('applyRecordsTypeFilter', () => {
  const records = [
    { result: 'resolved', followUpNeeded: false },
    { result: 'improved', followUpNeeded: true },
    { result: 'ongoing', followUpNeeded: false },
  ];

  it('filters by each named type', () => {
    expect(applyRecordsTypeFilter(records, 'follow-up')).toEqual([records[1]]);
    expect(applyRecordsTypeFilter(records, 'resolved')).toEqual([records[0]]);
    expect(applyRecordsTypeFilter(records, 'improved')).toEqual([records[1]]);
    expect(applyRecordsTypeFilter(records, 'ongoing')).toEqual([records[2]]);
  });

  it('returns all records for "all" or an unknown type', () => {
    expect(applyRecordsTypeFilter(records, 'all')).toEqual(records);
    expect(applyRecordsTypeFilter(records, 'nonsense')).toEqual(records);
  });
});

const students = [
  { school: '한국초', grade: 4, class: 1, number: 7, name: '실제이름' },
];
const getAvatarInfo = (name) => ({ icon: '🙂', background: `bg-${name}` });
const getEmotionIcon = (emotion) => `icon-${emotion}`;
const formatDateKorean = (date) => `포맷:${date}`;

describe('buildCounselingRequestViewModel', () => {
  it('resolves the display name from the student list when a match is found', () => {
    const request = {
      school: '한국초', grade: '4', class: '1', studentNumber: 7, studentName: '저장된이름',
      date: '2026-06-15', urgency: 'urgent', topic: '학업어려움',
    };
    const vm = buildCounselingRequestViewModel(request, { students, getAvatarInfo, getEmotionIcon, now: NOW });
    expect(vm.displayName).toBe('실제이름');
    expect(vm.urgencyText).toBe('긴급');
    expect(vm.avatarIcon).toBe('🙂');
  });

  it('falls back to the stored studentName when no student matches', () => {
    const request = { school: '다른초', grade: 4, class: 1, studentNumber: 99, studentName: '저장된이름', date: '2026-06-15' };
    const vm = buildCounselingRequestViewModel(request, { students, getAvatarInfo, getEmotionIcon, now: NOW });
    expect(vm.displayName).toBe('저장된이름');
  });

  it('resolves emotion icon only when an emotion is present', () => {
    const withEmotion = buildCounselingRequestViewModel(
      { studentName: 'A', emotion: '슬퍼', date: '2026-06-15' },
      { students: [], getAvatarInfo, getEmotionIcon, now: NOW },
    );
    expect(withEmotion.emotionIcon).toBe('icon-슬퍼');

    const withoutEmotion = buildCounselingRequestViewModel(
      { studentName: 'A', date: '2026-06-15' },
      { students: [], getAvatarInfo, getEmotionIcon, now: NOW },
    );
    expect(withoutEmotion.emotionIcon).toBeNull();
  });

  it('appends a default time when the date has no time component', () => {
    const vm = buildCounselingRequestViewModel(
      { studentName: 'A', date: '2026-06-15' },
      { students: [], getAvatarInfo, getEmotionIcon, now: NOW },
    );
    expect(vm.actualDate).toContain('2026.6.15');
  });
});

describe('buildCounselingRecordViewModel', () => {
  it('builds a full view model with resolved name, icons, and formatted date', () => {
    const record = {
      id: 'r1', school: '한국초', grade: 4, class: 1, studentNumber: 7, studentName: '저장된이름',
      date: '2026-06-15', time: '14:00', topic: '가족문제', result: 'resolved', summary: '요약', followUpNeeded: false,
    };
    const vm = buildCounselingRecordViewModel(record, { students, getAvatarInfo, formatDateKorean });
    expect(vm.displayName).toBe('실제이름');
    expect(vm.statusClass).toBe('completed');
    expect(vm.topicIcon).toBe('👪');
    expect(vm.resultIcon).toBe('✅');
    expect(vm.resultText).toBe('문제 해결됨');
    expect(vm.dateLabel).toBe('포맷:2026-06-15');
  });

  it('marks statusClass as follow-up when followUpNeeded is true', () => {
    const record = { studentName: 'A', date: '2026-06-15', followUpNeeded: true };
    const vm = buildCounselingRecordViewModel(record, { students: [], getAvatarInfo, formatDateKorean });
    expect(vm.statusClass).toBe('follow-up');
  });

  it('leaves result fields null when there is no result yet', () => {
    const record = { studentName: 'A', date: '2026-06-15', followUpNeeded: false };
    const vm = buildCounselingRecordViewModel(record, { students: [], getAvatarInfo, formatDateKorean });
    expect(vm.result).toBeNull();
    expect(vm.resultIcon).toBeNull();
    expect(vm.resultText).toBeNull();
  });
});
