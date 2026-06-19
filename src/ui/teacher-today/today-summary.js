export function computeTeacherTodayStats(students = [], todayEmotions = [], {
  getEmotionCategory = () => 'neutral',
} = {}) {
  const totalStudents = students.length;
  const participatedStudents = todayEmotions.length;
  const participationRate = totalStudents > 0
    ? Math.round((participatedStudents / totalStudents) * 100)
    : 0;

  const participatedIds = new Set(todayEmotions.map((emotion) => emotion.studentNumber));
  const notParticipated = students
    .filter((student) => !participatedIds.has(student.number))
    .sort((a, b) => Number(a.number) - Number(b.number));

  const emotionGroups = {};
  for (const emotion of todayEmotions) {
    if (!emotionGroups[emotion.emotion]) {
      emotionGroups[emotion.emotion] = [];
    }
    emotionGroups[emotion.emotion].push(emotion);
  }

  const attentionNeeded = todayEmotions.filter((emotion) =>
    getEmotionCategory(emotion.emotion) === 'negative' && Number(emotion.intensity) === 5
  ).length;

  return {
    totalStudents,
    participatedStudents,
    participationRate,
    notParticipated,
    emotionGroups,
    attentionNeeded,
    pendingActions: notParticipated.length,
  };
}
