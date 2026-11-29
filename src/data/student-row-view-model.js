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

// teacher/t-students-main.js의 filterAndDisplayStudents()에서 이관(동작 불변).
export function filterStudentsByKeyword(students, keyword) {
  if (!keyword) return [...students];
  const kw = keyword.toLowerCase();
  return students.filter(
    (student) => student.name.toLowerCase().includes(kw) || student.number.toString().includes(kw)
  );
}

// teacher/t-students-main.js의 sortStudents()에서 이관(동작 불변).
// ⚠️ 보존된 기존 버그: lastActivity/emotionCount 정렬은 student.emotionData를 읽지만,
// 이 필드는 어디서도 할당되지 않아(grep 확인) 항상 undefined → 두 정렬 옵션은 현재 사실상 no-op이다.
// 새로 옮기면서 "고치지" 않고 그대로 재현한다(동작 불변). 고칠지는 별도 논의 필요.
export function sortStudentsList(students, sortBy, sortOrder) {
  const sorted = [...students];
  sorted.sort((a, b) => {
    let compareValue = 0;
    switch (sortBy) {
      case 'number':
        compareValue = parseInt(a.number) - parseInt(b.number);
        break;
      case 'name':
        compareValue = a.name.localeCompare(b.name, 'ko-KR', { numeric: true, sensitivity: 'base' });
        break;
      case 'lastActivity': {
        const aLastActivity = a.emotionData?.lastDate || '1900-01-01';
        const bLastActivity = b.emotionData?.lastDate || '1900-01-01';
        compareValue = new Date(aLastActivity) - new Date(bLastActivity);
        break;
      }
      case 'emotionCount': {
        const aEmotionCount = a.emotionData?.totalCount || 0;
        const bEmotionCount = b.emotionData?.totalCount || 0;
        compareValue = aEmotionCount - bEmotionCount;
        break;
      }
    }
    return sortOrder === 'asc' ? compareValue : -compareValue;
  });
  return sorted;
}

// teacher/t-students-main.js의 calculateStudentStats()와 동일 기준(computeStudentStatus 위임)으로
// 학생 배열을 양호/주의/미참여 3종으로 집계.
export function computeStudentManagementStats(students, emotionDataById = {}, now = new Date()) {
  let active = 0;
  let attention = 0;
  let inactive = 0;
  students.forEach((student) => {
    const status = computeStudentStatus(emotionDataById[student.id], now);
    if (status === 'active') active++;
    else if (status === 'attention') attention++;
    else inactive++;
  });
  return { active, attention, inactive };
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
          pitr: buildTest(testStatus.pitr, true),
          kfd: buildTest(testStatus.kfd, true),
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
