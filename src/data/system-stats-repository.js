import { db, collection, query, where, getDocs, limit } from '../app/firebase.js';
import { queryStudents } from './students-repository.js';

// queryStudents의 requireFirestore가 where까지 요구한다 — 빠뜨리면 통계가 영원히
// '로딩중'으로 남는 기존 버그가 있었다(2026-07-11 설정 화면 재설계 중 발견·수정).
const fsDeps = { db, collection, query, where, getDocs };

async function getApproximateCount(collectionRef) {
  let snapshot = await getDocs(query(collectionRef, limit(1000)));
  if (snapshot.size < 1000) return snapshot.size;

  const ranges = [2000, 3000, 4000, 5000];
  for (let i = 0; i < ranges.length; i++) {
    snapshot = await getDocs(query(collectionRef, limit(ranges[i])));
    if (snapshot.size < ranges[i]) {
      const prev = i === 0 ? 1000 : ranges[i - 1];
      return `${prev}+`;
    }
  }
  return '5000+';
}

export async function fetchSystemStats() {
  const teachersRef = collection(db, 'teachers');
  const studentsRef = collection(db, 'students');
  const emotionsRef = collection(db, 'emotions');

  const [teachersCount, studentsCount, emotionsCount, allStudents] = await Promise.all([
    getApproximateCount(teachersRef),
    getApproximateCount(studentsRef),
    getApproximateCount(emotionsRef),
    queryStudents([], fsDeps),
  ]);

  const schools = new Set();
  allStudents.forEach(s => {
    if (s.school && s.school !== '전체관리') schools.add(s.school);
  });

  return {
    teachers: teachersCount,
    students: studentsCount,
    schools: schools.size,
    emotions: emotionsCount,
  };
}
