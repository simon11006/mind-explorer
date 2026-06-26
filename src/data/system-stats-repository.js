import { db, collection, query, getDocs, limit } from '../app/firebase.js';
import { queryStudents } from './students-repository.js';

const fsDeps = { db, collection, query, getDocs };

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
