function preferPresent(primary, fallback) {
  return primary !== undefined && primary !== null && primary !== '' ? primary : fallback;
}

export function normalizeStudentHomeIdentity(user = {}) {
  return {
    school: user.school,
    grade: preferPresent(user.grade, user.studentGrade),
    class: preferPresent(user.class, user.studentClass),
    number: preferPresent(user.number, user.studentNumber),
  };
}

export function hasCompleteStudentHomeIdentity(identity = {}) {
  return ['school', 'grade', 'class', 'number'].every((key) => (
    identity[key] !== undefined && identity[key] !== null && identity[key] !== ''
  ));
}
