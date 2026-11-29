import { resolveStudentHeaderBackground } from './student-header-backgrounds.js';

// 번호로 찾으면 번호가 겹치는 다른 학생의 문서가 바뀔 수 있으므로 학생 문서 ID로만 저장한다.
export async function saveStudentHeaderBackground(student, backgroundId, deps) {
  if (!deps?.updateDoc) throw new Error('Missing Firestore dependency: updateDoc');
  if (!student?.id) throw new Error('Student not found');
  const background = resolveStudentHeaderBackground(backgroundId);
  await deps.updateDoc(deps.doc(deps.db, 'students', student.id), {
    headerBackground: background.id,
    updatedAt: new Date(),
  });
  return background.id;
}
