// teacher/t-counseling.js(상담 관리 탭)의 순수 헬퍼 + React용 뷰모델 빌더. 그대로 옮긴
// 것이다. `window.StudentManagement.students`/캐시된 아바타 조회/전역 `formatDateKorean`
// 등 외부 의존성은 매개변수로 주입받는다.

export function getConsultationStatus(consultationDate, isCompleted, now = new Date()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const consultDate = new Date(consultationDate);
  consultDate.setHours(0, 0, 0, 0);

  if (isCompleted) {
    return 'completed';
  } else if (consultDate < today) {
    return 'pending';
  } else {
    return 'scheduled';
  }
}

export function getUrgencyText(urgency) {
  const texts = { urgent: '긴급', high: '중요', normal: '일반' };
  return texts[urgency] || '일반';
}

export function getResultText(result) {
  const texts = {
    resolved: '문제 해결됨',
    improved: '개선됨',
    ongoing: '지속 관찰 필요',
    'follow-up': '추가 상담 필요',
  };
  return texts[result] || result;
}

export function getTopicIcon(topic) {
  const topicIcons = {
    감정문제: '😊',
    친구관계: '👫',
    학업어려움: '📚',
    가족문제: '👪',
    진로상담: '🚀',
    기타: '✨',
  };
  return topicIcons[topic] || '💬';
}

export function getResultIcon(result) {
  const icons = { resolved: '✅', improved: '📈', ongoing: '👀', 'follow-up': '🔄' };
  return icons[result] || '📝';
}

export function formatActualDate(dateString) {
  if (!dateString) return '시간 정보 없음';

  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();

  const period = hours >= 12 ? '오후' : '오전';
  const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);

  return `${year}.${month}.${day} ${period} ${displayHours}:${minutes.toString().padStart(2, '0')} 신청`;
}

export function getTimeAgo(dateString, now = new Date()) {
  if (!dateString) return '시간 정보 없음';

  const date = new Date(dateString);
  const diffMs = now - date;

  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays > 0) return `${diffDays}일 전`;
  if (diffHours > 0) return `${diffHours}시간 전`;
  if (diffMinutes > 0) return `${diffMinutes}분 전`;
  return '방금 전';
}

export function applyRecordsTypeFilter(records, filterType) {
  switch (filterType) {
    case 'follow-up': return records.filter((record) => record.followUpNeeded);
    case 'resolved': return records.filter((record) => record.result === 'resolved');
    case 'improved': return records.filter((record) => record.result === 'improved');
    case 'ongoing': return records.filter((record) => record.result === 'ongoing');
    case 'all':
    default: return records;
  }
}

// request/record의 school/grade/class/studentNumber로 학생 명단에서 실제 이름을 찾는다
// (없으면 기록에 저장된 이름 그대로). 두 뷰모델 빌더가 공유하는 로직.
function resolveStudentDisplayName(entity, students) {
  let displayName = entity.studentName;
  if (students) {
    const student = students.find((s) => s.school === entity.school
      && String(s.grade) === String(entity.grade)
      && String(s.class) === String(entity.class)
      && s.number === entity.studentNumber);
    if (student) {
      displayName = student.name;
    }
  }
  return displayName;
}

// renderRequestCard와 동일한 계산을 React용 평범한 객체로. deps: { students, getAvatarInfo,
// getEmotionIcon, now }.
export function buildCounselingRequestViewModel(request, deps = {}) {
  const { students, getAvatarInfo, getEmotionIcon, now } = deps;

  const urgencyClass = request.urgency || 'normal';
  const urgencyText = getUrgencyText(request.urgency);

  let timeSource = request.createdAt || request.date;
  if (timeSource && !timeSource.includes('T') && !timeSource.includes(' ')) {
    timeSource = timeSource + 'T09:00:00.000Z';
  }
  const timeAgo = getTimeAgo(timeSource, now);
  const actualDate = formatActualDate(timeSource);

  const displayName = resolveStudentDisplayName(request, students);
  const avatar = getAvatarInfo(displayName, request.studentNumber);

  return {
    id: request.id || request.date,
    urgencyClass,
    urgencyText,
    timeAgo,
    actualDate,
    displayName,
    studentNumber: request.studentNumber,
    avatarIcon: avatar.icon,
    avatarBg: avatar.background,
    topic: request.topic,
    emotion: request.emotion || null,
    emotionIcon: request.emotion ? getEmotionIcon(request.emotion) : null,
    intensity: request.intensity || null,
    reason: request.reason || null,
  };
}

// renderRecordCard와 동일한 계산을 React용 평범한 객체로. deps: { students, getAvatarInfo,
// formatDateKorean }.
export function buildCounselingRecordViewModel(record, deps = {}) {
  const { students, getAvatarInfo, formatDateKorean } = deps;

  const displayName = resolveStudentDisplayName(record, students);
  const avatar = getAvatarInfo(displayName, record.studentNumber);

  return {
    id: record.id,
    statusClass: record.followUpNeeded ? 'follow-up' : 'completed',
    studentNumber: record.studentNumber,
    displayName,
    avatarIcon: avatar.icon,
    avatarBg: avatar.background,
    dateLabel: formatDateKorean(record.date),
    time: record.time,
    topic: record.topic,
    topicIcon: getTopicIcon(record.topic),
    result: record.result || null,
    resultIcon: record.result ? getResultIcon(record.result) : null,
    resultText: record.result ? getResultText(record.result) : null,
    summary: record.summary,
    followUpNeeded: record.followUpNeeded,
  };
}

// 상담 진행(늦은 기록 포함) 폼 → counselingRecords 업데이트 payload.
// relatedStudents: [{ number, name }] (주 상담 학생 외 관련 학생), teacherOpinion: 교사 의견 및 지도 내용.
export function normalizeRelatedStudents(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const s of list) {
    const name = String(s?.name ?? '').trim();
    if (!name) continue;
    const number = s?.number == null || s.number === '' ? null : String(s.number);
    const key = `${number ?? ''}|${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ number, name });
  }
  return out;
}

// '3번 김하늘, 박지민' 같은 직접 입력을 [{ number, name }]으로. 쉼표·줄바꿈·、로 구분한다.
export function parseRelatedStudentsText(text) {
  const items = String(text ?? '')
    .split(/[,，、\n]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const m = /^(\d+)\s*번?\s+(.+)$/.exec(t) || /^(\d+)번\s*(.+)$/.exec(t);
      return m ? { number: m[1], name: m[2].trim() } : { number: null, name: t };
    });
  return normalizeRelatedStudents(items);
}

export function formatRelatedStudents(list) {
  return normalizeRelatedStudents(list)
    .map((s) => (s.number ? `${s.number}번 ${s.name}` : s.name))
    .join(', ');
}

// 상담 대상: 학생 본인(student) 또는 학부모(parent, 관계: 어머니/아버지/보호자 등).
export function normalizeCounselee(data) {
  if (data?.counselee === 'parent') {
    const rel = String(data.parentRelation ?? '').trim();
    return { counselee: 'parent', parentRelation: rel || null };
  }
  return { counselee: 'student', parentRelation: null };
}

export function buildCounselingConductUpdate(data, { teacherName, now = new Date() } = {}) {
  const teacherOpinion = String(data.teacherOpinion ?? '').trim();
  return {
    status: 'completed',
    summary: data.summary,
    ...normalizeCounselee(data),
    result: data.result,
    studentCondition: data.studentCondition || null,
    notes: data.notes || null,
    relatedStudents: normalizeRelatedStudents(data.relatedStudents),
    teacherOpinion: teacherOpinion || null,
    followUpNeeded: data.result === 'follow-up',
    nextDate: data.nextDate || null,
    completedAt: now.toISOString(),
    updatedBy: teacherName || 'Unknown',
  };
}

// 상담 시간 선택지(08:30~17:00, 5분 단위). 저장된 시간이 목록에 없으면 앞에 넣어 그대로 유지한다.
export function getCounselingTimeSlots(selected) {
  const slots = [];
  for (let hour = 8; hour <= 17; hour++) {
    const startMinute = hour === 8 ? 30 : 0;
    const endMinute = hour === 17 ? 0 : 55;
    for (let minute = startMinute; minute <= endMinute; minute += 5) {
      slots.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
    }
  }
  if (selected && !slots.includes(selected)) slots.unshift(selected);
  return slots;
}

// 상담 기록 수정 폼 → counselingRecords 업데이트 payload(기존 submitEditCounseling 필드 + 새 칸).
export function buildCounselingEditUpdate(data, { teacherName, now = new Date() } = {}) {
  const teacherOpinion = String(data.teacherOpinion ?? '').trim();
  return {
    date: data.date,
    time: data.time,
    location: data.location,
    summary: data.summary,
    ...normalizeCounselee(data),
    result: data.result,
    studentCondition: data.studentCondition || null,
    notes: data.notes || null,
    relatedStudents: normalizeRelatedStudents(data.relatedStudents),
    teacherOpinion: teacherOpinion || null,
    followUpNeeded: data.result === 'follow-up',
    nextDate: data.nextDate || null,
    updatedAt: now.toISOString(),
    updatedBy: teacherName || 'Unknown',
  };
}
