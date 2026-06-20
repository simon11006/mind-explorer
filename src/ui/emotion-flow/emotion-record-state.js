export function buildEmotionRecordPayload({ user, selectedEmotion, intensity, reason, date, dateTime }) {
  return {
    school: user.school,
    grade: user.grade,
    class: user.class,
    studentNumber: user.number,
    studentName: user.name,
    date,
    dateTime,
    emotion: selectedEmotion.name,
    intensity,
    reason,
    category: selectedEmotion.category,
  };
}

export function buildEmotionInfo({ selectedEmotion, intensity, reason, date, timestamp }) {
  return {
    emotion: selectedEmotion.name,
    icon: selectedEmotion.icon,
    intensity,
    reason,
    date,
    timestamp,
    category: selectedEmotion.category,
  };
}
