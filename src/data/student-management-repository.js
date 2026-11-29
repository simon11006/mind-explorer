// teacher/t-students-main.js(학생 관리)의 CRUD/캐스케이드 삭제/일괄등록 로직. 그대로 옮긴 것이다.
import { deleteComprehensiveReportOf } from './report-cache-repository.js';
import { clearReportCaches } from './student-linked-records.js';
import { commitStudentMove, hasIdentityChanged, planStudentMove, planStudentRename } from './student-tests-move.js';

export function generateDefaultPassword() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function generateRandomPassword() {
  const chars = '0123456789';
  let password = '';
  for (let i = 0; i < 6; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

// 같은 학급 내 번호 중복 확인.
export function findDuplicateStudentNumber(students, studentId, newNumber, scope) {
  return students.find((s) =>
    s.id !== studentId &&
    s.number === newNumber &&
    s.school === scope.school &&
    String(s.grade) === String(scope.grade) &&
    String(s.class) === String(scope.class));
}

// 학생 문서를 updateData로 바꾸고 관련 기록을 함께 옮긴다. 정보가 바뀌었으면 true.
// 확인(읽기만) → 감정·고민 → 학생 문서·검사·상담·보고서(일괄 쓰기 하나) 순서다.
async function applyStudentChange(currentStudent, updateData, deps) {
  const pick = ({ id, school, grade, class: cls, number, name }) => ({ id, school, grade, class: cls, number, name });
  const oldData = pick(currentStudent);
  const newData = pick({ ...currentStudent, ...updateData });
  const moved = hasIdentityChanged(oldData, newData);

  if (!moved && newData.name === oldData.name) {
    await deps.updateStudentById(currentStudent.id, updateData, deps);
    return false;
  }

  const plan = moved
    ? await planStudentMove(currentStudent, newData, deps)
    : await planStudentRename(currentStudent, newData.name, deps);
  // 학생 정보를 마지막에 바꾼다. 중간에 실패해도 학생은 이전 정보로 남아, 다시 저장하면 이어서 옮겨진다.
  try {
    // 감정 기록·고민 글(검사·상담·보고서는 plan에 들어 있다).
    if (typeof window !== 'undefined' && typeof window.updateStudentRelatedData === 'function') {
      await window.updateStudentRelatedData(oldData, newData);
    }
    await commitStudentMove(plan, updateData, deps);
  } catch (error) {
    error.userMessage = '학생의 기록을 모두 옮기지 못했습니다.\n인터넷 연결을 확인하고 같은 내용으로 다시 저장해주세요.';
    throw error;
  }
  clearReportCaches();
  return true;
}

// 관리자의 '학생 이전'(학교·학년·반·번호 변경).
export async function transferStudent(studentId, { school, grade, class: cls, number }, deps) {
  const snapshot = await deps.getDoc(deps.doc(deps.db, 'students', studentId));
  if (!snapshot.exists()) {
    const error = new Error('학생 정보를 찾을 수 없습니다.');
    error.userMessage = error.message;
    throw error;
  }
  await applyStudentChange({ ...snapshot.data(), id: studentId }, { school, grade, class: cls, number }, deps);
}

// 학생 정보 수정 — 이름/번호/성별(+관리자만 학교/학년/반)/비밀번호(선택) 업데이트.
// 반환값: 변경 여부 플래그(관련 데이터 자동 업데이트 트리거 판단용).
export async function saveStudentEdit(currentStudent, formValues, isAdminMode, deps) {
  const newNumber = parseInt(formValues.number);

  const updateData = {
    name: formValues.name,
    number: newNumber,
    gender: formValues.gender,
  };

  if (isAdminMode) {
    const newSchool = formValues.school;
    const newGrade = formValues.grade;
    const newClass = formValues.class;

    if (newSchool) updateData.school = newSchool;
    if (newGrade) updateData.grade = String(newGrade);
    if (newClass) updateData.class = String(newClass);
  }

  if (formValues.newPassword && formValues.newPassword.trim() !== '') {
    updateData.password = formValues.newPassword.trim();
  }

  const relatedDataChanged = await applyStudentChange(currentStudent, updateData, deps);

  return {
    passwordChanged: !!(formValues.newPassword && formValues.newPassword.trim() !== ''),
    relatedDataChanged,
  };
}

// SCT·HTP 외 검사 4종의 학생 정보 위치. prefix가 빈 값이면 문서 맨 위에 있다.
const OTHER_TEST_FIELDS = [
  { type: 'pitr', countKey: 'pitrTests', prefix: 'student.', numberField: 'number' },
  { type: 'kfd', countKey: 'kfdTests', prefix: 'studentInfo.', numberField: 'number' },
  { type: 'personality', countKey: 'personalityTests', prefix: '', numberField: 'studentNumber' },
  { type: 'relationship', countKey: 'relationshipTests', prefix: '', numberField: 'studentNumber' },
];

// 값 하나라도 비어 있으면 조건이 느슨해져 다른 학생 기록까지 지울 수 있으므로 삭제하지 않는다.
// 학년·반·번호는 문서마다 숫자/문자열이 섞여 있어 모든 조합으로 찾되, 네 값이 모두 같은 문서만 지운다.
async function deleteOtherTests({ type, prefix, numberField }, student, deps) {
  const { school, grade, class: cls, number } = student;
  const numeric = [grade, cls, number].map((value) => parseInt(value, 10));
  if (!school || numeric.some((value) => !Number.isFinite(value))) return 0;

  let deleted = 0;
  for (const castClass of [Number, String]) {
    for (const castNumber of [Number, String]) {
      const { deletedCount } = await deps.deleteTestResultsByConditions(type, [
        [`${prefix}school`, '==', school],
        [`${prefix}grade`, '==', castClass(numeric[0])],
        [`${prefix}class`, '==', castClass(numeric[1])],
        [`${prefix}${numberField}`, '==', castNumber(numeric[2])],
      ], deps);
      deleted += deletedCount;
    }
  }
  return deleted;
}

// 학생 + 관련 데이터(검사 6종/종합보고서/감정/고민) 전부 삭제. 문자열/숫자 타입 혼재 대응(원본 그대로).
export async function deleteStudentCascade(student, deps) {
  const { deleteTestResultsByConditions, deleteEmotionsByConditions, deleteStudentById } = deps;
  const { school, grade, class: cls, number } = student;

  const deletedCounts = {
    sctTests: 0, htpTests: 0, pitrTests: 0, kfdTests: 0, personalityTests: 0, relationshipTests: 0,
    comprehensiveReports: 0, emotions: 0, worryPosts: 0,
  };

  // 종합보고서는 번호로 찾으므로, 남겨 두면 이 번호를 새로 쓰는 학생에게 보인다.
  // 가장 먼저 지우고, 실패하면 다른 기록과 학생을 그대로 둔 채 멈춰 다시 시도할 수 있게 한다.
  deletedCounts.comprehensiveReports = await deleteComprehensiveReportOf(student, deps);

  try {
    const { deletedCount: sctStr } = await deleteTestResultsByConditions('sct', [
      ['student.school', '==', school], ['student.grade', '==', String(grade)],
      ['student.class', '==', String(cls)], ['student.number', '==', number],
    ], deps);
    const { deletedCount: sctNum } = await deleteTestResultsByConditions('sct', [
      ['student.school', '==', school], ['student.grade', '==', parseInt(grade)],
      ['student.class', '==', parseInt(cls)], ['student.number', '==', number],
    ], deps);
    deletedCounts.sctTests = sctStr + sctNum;
  } catch (error) { console.warn('SCT 검사 결과 삭제 중 오류:', error); }

  try {
    const { deletedCount: htpStr } = await deleteTestResultsByConditions('htp', [
      ['studentInfo.school', '==', school], ['studentInfo.grade', '==', String(grade)],
      ['studentInfo.class', '==', String(cls)], ['studentInfo.number', '==', number],
    ], deps);
    const { deletedCount: htpNum } = await deleteTestResultsByConditions('htp', [
      ['studentInfo.school', '==', school], ['studentInfo.grade', '==', parseInt(grade)],
      ['studentInfo.class', '==', parseInt(cls)], ['studentInfo.number', '==', number],
    ], deps);
    deletedCounts.htpTests = htpStr + htpNum;
  } catch (error) { console.warn('HTP 검사 결과 삭제 중 오류:', error); }

  for (const test of OTHER_TEST_FIELDS) {
    try {
      deletedCounts[test.countKey] = await deleteOtherTests(test, student, deps);
    } catch (error) { console.warn(`${test.type} 검사 결과 삭제 중 오류:`, error); }
  }

  try {
    const { deletedCount: emoNum } = await deleteEmotionsByConditions([
      ['school', '==', school], ['grade', '==', parseInt(grade)],
      ['class', '==', parseInt(cls)], ['studentNumber', '==', number],
    ], deps);
    const { deletedCount: emoStr } = await deleteEmotionsByConditions([
      ['school', '==', school], ['grade', '==', String(grade)],
      ['class', '==', String(cls)], ['studentNumber', '==', number],
    ], deps);
    deletedCounts.emotions = emoNum + emoStr;
  } catch (error) { console.warn('감정 기록 삭제 중 오류:', error); }

  try {
    const { deletedCount: worryNum } = await deleteTestResultsByConditions('worry', [
      ['school', '==', school], ['grade', '==', parseInt(grade)],
      ['class', '==', parseInt(cls)], ['studentNumber', '==', number],
    ], deps);
    const { deletedCount: worryStr } = await deleteTestResultsByConditions('worry', [
      ['school', '==', school], ['grade', '==', String(grade)],
      ['class', '==', String(cls)], ['studentNumber', '==', number],
    ], deps);
    deletedCounts.worryPosts = worryNum + worryStr;
  } catch (error) { console.warn('고민 게시글 삭제 중 오류:', error); }

  await deleteStudentById(student.id, deps);
  clearReportCaches();

  return deletedCounts;
}

export function formatDeleteSummary(deletedCounts) {
  const total = Object.values(deletedCounts).reduce((sum, count) => sum + (count || 0), 0);
  return `학생이 삭제되었습니다.\n삭제된 관련 데이터: ${total}개`;
}

// 일괄등록 CSV(엑셀→CSV 변환 결과) 파싱 — 헤더 자동 감지, 컬럼 2개 이상만 유효.
export function parseStudentCsv(content, scope) {
  const students = [];
  const lines = content.split(/\r?\n/).filter((line) => line.trim());

  const firstLine = lines[0] || '';
  const startIndex = (firstLine.includes('번호') || firstLine.includes('이름') || firstLine.includes('number') || firstLine.includes('name')) ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const columns = line.split(',').map((col) => col.trim().replace(/^["']|["']$/g, '').trim());
    if (columns.length < 2) continue;

    const rawNumber = columns[0];
    const rawName = columns[1];
    const rawGender = columns.length >= 3 ? columns[2] : '';
    const rawPassword = columns.length >= 4 ? columns[3] : '';

    const student = {
      number: parseInt(rawNumber),
      name: rawName,
      gender: (rawGender === '남' || rawGender === '여' || rawGender === 'M' || rawGender === 'F')
        ? (rawGender === 'M' ? '남' : rawGender === 'F' ? '여' : rawGender)
        : '',
      password: rawPassword || (rawGender && !['남', '여', 'M', 'F'].includes(rawGender) ? rawGender : generateDefaultPassword()),
      school: scope.school,
      grade: scope.grade,
      class: scope.class,
      createdAt: new Date().toISOString(),
    };

    if (!isNaN(student.number) && student.name && student.name.length > 0) {
      students.push(student);
    }
  }

  return students;
}

// Excel(.xlsx/.xls) 파일 → CSV 문자열. XLSX(라이브러리)는 인자로 주입.
export function readExcelFileAsCsv(file, XLSX) {
  return new Promise((resolve, reject) => {
    const isExcel = file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls');
    if (!isExcel) {
      reject(new Error('Excel 파일(.xlsx, .xls)만 지원됩니다.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        resolve(XLSX.utils.sheet_to_csv(firstSheet));
      } catch (error) {
        reject(new Error('Excel 파일 처리 중 오류가 발생했습니다: ' + error.message));
      }
    };
    reader.onerror = () => reject(new Error('파일 읽기 실패'));
    reader.readAsArrayBuffer(file);
  });
}

// 일괄 학생 저장 — 번호 중복 확인 후 생성.
export async function saveBulkStudents(students, existingStudents, deps) {
  const { createStudent } = deps;
  const saved = [];
  for (const student of students) {
    const existing = existingStudents.concat(saved).find((s) => s.number === student.number);
    if (existing) {
      throw new Error(`번호 ${student.number}번은 이미 존재합니다.`);
    }
    const docRef = await createStudent(student, deps);
    saved.push({ id: docRef.id, ...student });
  }
  return saved;
}

// Excel 템플릿 다운로드. XLSX(라이브러리)는 인자로 주입.
export function downloadStudentTemplate(XLSX) {
  const data = [
    ['번호', '이름', '성별', '비밀번호'],
    [1, '김철수', '남', '1234'],
    [2, '이영희', '여', '5678'],
    [3, '박민수', '남', '9012'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '학생목록');
  XLSX.writeFile(wb, '학생_일괄등록_템플릿.xlsx');
}
