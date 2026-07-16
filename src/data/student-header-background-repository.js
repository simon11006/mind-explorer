import { queryStudents } from './students-repository.js';
import { resolveStudentHeaderBackground } from './student-header-backgrounds.js';

export async function saveStudentHeaderBackground(identity, backgroundId, deps) {
  if (!deps?.updateDoc) throw new Error('Missing Firestore dependency: updateDoc');
  const background = resolveStudentHeaderBackground(backgroundId);
  const students = await queryStudents([
    ['school', '==', identity.school],
    ['grade', '==', identity.grade],
    ['class', '==', identity.class],
    ['number', '==', identity.number],
  ], deps);
  const student = students[0];
  if (!student?.id) throw new Error('Student not found');
  await deps.updateDoc(deps.doc(deps.db, 'students', student.id), {
    headerBackground: background.id,
    updatedAt: new Date(),
  });
  return background.id;
}
