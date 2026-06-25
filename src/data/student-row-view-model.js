export const STUDENT_STATUS_CLASS = {
  active: 'status-active',
  attention: 'status-attention',
  inactive: 'status-inactive',
};

export const STUDENT_STATUS_TEXT = {
  active: '양호',
  attention: '주의',
  inactive: '미참여',
};

export function getStatusTooltip(status) {
  const tooltips = {
    active: '✅ 양호: 최근 7일 이내 정상적인 감정 기록을 보이는 학생',
    attention: '⚠️ 주의: 부정적 감정이 강하거나 지속적으로 나타나는 학생',
    inactive: '😴 미참여: 7일 이상 감정 기록이 없는 학생',
  };
  return tooltips[status] || '마음 상태 정보 없음';
}

export function formatTestDateShort(dateString) {
  if (!dateString) return '날짜 미상';

  let date;
  if (dateString && typeof dateString === 'object' && dateString.toDate) {
    date = dateString.toDate();
  } else if (dateString && typeof dateString === 'object' && dateString.seconds) {
    date = new Date(dateString.seconds * 1000);
  } else {
    date = new Date(dateString);
  }

  if (isNaN(date.getTime())) return '날짜 미상';

  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}.${day}`;
}

export function calculateTestStatus(testDate, now = new Date()) {
  if (!testDate) return 'no-test';

  let test;
  if (testDate && typeof testDate === 'object' && testDate.toDate) {
    test = testDate.toDate();
  } else if (testDate && typeof testDate === 'object' && testDate.seconds) {
    test = new Date(testDate.seconds * 1000);
  } else {
    test = new Date(testDate);
  }

  const diffMonths =
    (now.getFullYear() - test.getFullYear()) * 12 + (now.getMonth() - test.getMonth());

  if (diffMonths < 3) return 'recent';
  if (diffMonths < 6) return 'warning';
  return 'overdue';
}

export function formatDateRelative(dateString, now = new Date()) {
  if (!dateString) return '';

  let date;
  if (dateString && typeof dateString === 'object' && dateString.toDate) {
    date = dateString.toDate();
  } else if (dateString && typeof dateString === 'object' && dateString.seconds) {
    date = new Date(dateString.seconds * 1000);
  } else if (typeof dateString === 'string') {
    if (dateString.includes('T')) {
      date = new Date(dateString);
    } else {
      const [year, month, day] = dateString.split('-').map(Number);
      date = new Date(year, month - 1, day);
    }
  } else {
    date = new Date(dateString);
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const compareDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.floor((today - compareDate) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const futureDays = Math.abs(diffDays);
    if (futureDays === 1) return '내일';
    if (futureDays < 7) return `${futureDays}일 후`;
    if (futureDays < 30) return `${Math.floor(futureDays / 7)}주 후`;
    return `${Math.floor(futureDays / 30)}개월 후`;
  }
  if (diffDays === 0) return '오늘';
  if (diffDays === 1) return '어제';
  if (diffDays < 7) return `${diffDays}일 전`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}주 전`;
  return `${Math.floor(diffDays / 30)}개월 전`;
}

export function computeStudentStatus(emotionData, now = new Date()) {
  if (!emotionData || !emotionData.recent) return 'inactive';
  const recentDate = new Date(emotionData.lastDate);
  const daysDiff = (now - recentDate) / (1000 * 60 * 60 * 24);
  if (daysDiff > 7) return 'inactive';
  return emotionData.recent.intensity < 3 ? 'attention' : 'active';
}

export function buildStudentRowViewModel(student, emotionData, testStatus, status, rowIndex, opts = {}, deps = {}) {
  const { loading = false } = opts;
  const getEmotionCategory = deps.getEmotionCategory || (() => 'neutral');
  const getEmotionIcon = deps.getEmotionIcon || (() => '😶');

  const base = {
    id: student.id,
    number: student.number,
    name: student.name,
    genderLabel: student.gender || '-',
    genderClass: student.gender === '남' ? 'male' : student.gender === '여' ? 'female' : 'unknown',
    rowIndex,
    loading,
  };

  if (loading) {
    return {
      ...base,
      emotion: null,
      lastDateLabel: null,
      totalCount: null,
      tests: null,
      status: null,
      statusText: null,
      statusClass: null,
      statusTooltip: null,
    };
  }

  const buildTest = (info, withReportLink) => {
    if (!info || !info.date) return null;
    return {
      dateLabel: formatTestDateShort(info.date),
      reportId: withReportLink && info.id ? info.id : null,
    };
  };

  return {
    ...base,
    emotion: emotionData && emotionData.recent
      ? {
          category: getEmotionCategory(emotionData.recent.emotion),
          icon: getEmotionIcon(emotionData.recent.emotion),
          label: emotionData.recent.emotion,
        }
      : null,
    lastDateLabel: emotionData && emotionData.lastDate
      ? formatDateRelative(emotionData.lastDate)
      : '기록 없음',
    totalCount: emotionData ? emotionData.totalCount : 0,
    tests: testStatus
      ? {
          sct: buildTest(testStatus.sct, true),
          htp: buildTest(testStatus.htp, true),
          personality: buildTest(testStatus.personality, true),
          relationship: buildTest(testStatus.relationship, false),
        }
      : null,
    status,
    statusText: STUDENT_STATUS_TEXT[status],
    statusClass: STUDENT_STATUS_CLASS[status],
    statusTooltip: getStatusTooltip(status),
  };
}
