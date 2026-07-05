// teacher/t-students-main.js의 학생 상태 평가 로직(개별 Firestore 조회 방식) —
// teacher/t-students-detail.js가 bare 식별자(getStudentRecentEmotion/evaluateStudentStatus)로
// 참조하므로 그대로 옮긴다. 목록 화면(useTeacherStudentsData) 자체는 이미
// student-batch-repository.js의 배치 조회를 쓰므로 이 함수들을 쓰지 않는다.
import { db, collection, query, where, getDocs } from '../app/firebase.js';
import { emotionCategoryOf } from './emotion-catalog.js';

export async function getStudentRecentEmotion(student) {
  try {
    const emotionsRef = collection(db, 'emotions');

    let q = query(
      emotionsRef,
      where('school', '==', student.school),
      where('grade', '==', parseInt(student.grade)),
      where('class', '==', parseInt(student.class))
    );

    let snapshot = await getDocs(q);
    let emotions = [];

    snapshot.forEach((doc) => {
      const emotionData = doc.data();
      const studentNumber = emotionData.studentNumber || emotionData.number;
      if (studentNumber == student.number || String(studentNumber) === String(student.number)) {
        emotions.push({ id: doc.id, ...emotionData });
      }
    });

    if (emotions.length === 0) {
      q = query(
        emotionsRef,
        where('school', '==', student.school),
        where('grade', '==', String(student.grade)),
        where('class', '==', String(student.class))
      );
      snapshot = await getDocs(q);
      emotions = [];
      snapshot.forEach((doc) => {
        const emotionData = doc.data();
        const studentNumber = emotionData.studentNumber || emotionData.number;
        if (studentNumber == student.number || String(studentNumber) === String(student.number)) {
          emotions.push({ id: doc.id, ...emotionData });
        }
      });
    }

    emotions.sort((a, b) => new Date(b.date) - new Date(a.date));
    const recent = emotions.length > 0 ? emotions[0] : null;

    return { recent, lastDate: recent ? recent.date : null, totalCount: emotions.length };
  } catch (error) {
    console.error('학생 감정 데이터 조회 오류:', error);
    return { recent: null, lastDate: null, totalCount: 0 };
  }
}

async function getStudentWeeklyEmotions(student) {
  try {
    const emotionsRef = collection(db, 'emotions');
    const q = query(
      emotionsRef,
      where('studentNumber', '==', student.number),
      where('school', '==', student.school),
      where('grade', '==', student.grade),
      where('class', '==', student.class)
    );

    const snapshot = await getDocs(q);
    const allEmotions = [];
    snapshot.forEach((doc) => { allEmotions.push({ id: doc.id, ...doc.data() }); });

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return allEmotions.filter((emotion) => new Date(emotion.date) >= weekAgo);
  } catch (error) {
    console.error('일주일간 감정 기록 조회 오류:', error);
    return [];
  }
}

function analyzeStudentEmotionPattern(emotions) {
  const negativeEmotionRecords = emotions.filter((emotion) => {
    const cleanEmotion = emotion.emotion ? emotion.emotion.trim() : '';
    return emotionCategoryOf(cleanEmotion) === 'negative';
  });

  if (negativeEmotionRecords.length === 0) return false;

  const emotionsByDate = {};
  negativeEmotionRecords.forEach((emotion) => {
    const date = emotion.date;
    if (!emotionsByDate[date]) emotionsByDate[date] = [];
    emotionsByDate[date].push(emotion);
  });

  let intensity5Days = 0;
  let intensity4PlusDays = 0;

  Object.keys(emotionsByDate).forEach((date) => {
    const dayEmotions = emotionsByDate[date];
    if (dayEmotions.some((emotion) => emotion.intensity === 5)) intensity5Days++;
    if (dayEmotions.some((emotion) => emotionCategoryOf(emotion.emotion) === 'negative' && emotion.intensity === 5)) {
      intensity4PlusDays++;
    }
  });

  return intensity5Days >= 1 || intensity4PlusDays >= 2;
}

export async function evaluateStudentStatus(student, emotionData) {
  if (emotionData.lastDate) {
    const lastDate = new Date(emotionData.lastDate);
    const today = new Date();
    const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));

    if (diffDays <= 7) {
      const weeklyEmotions = await getStudentWeeklyEmotions(student);
      const attentionNeeded = analyzeStudentEmotionPattern(weeklyEmotions);
      return attentionNeeded ? 'attention' : 'active';
    }
    return 'inactive';
  }
  return 'inactive';
}
