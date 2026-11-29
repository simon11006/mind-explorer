// teacher/t-students-main.js(학생 관리)의 CRUD/캐스케이드 삭제/일괄등록 로직. 그대로 옮긴 것이다.
import { deleteStudentAndRecords } from './student-deletion.js';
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

function readIdentity({ school, grade, class: cls, number, name }) {
  return { school, grade, class: cls, number, name };
}

// 기록을 옮기거나 이름을 맞추기 위해 읽기만 한다. 바꿀 것이 없으면 null.
export async function planStudentChange(currentStudent, updateData, deps) {
  const oldData = readIdentity(currentStudent);
  const newData = readIdentity({ ...currentStudent, ...updateData });
  if (hasIdentityChanged(oldData, newData)) return planStudentMove(currentStudent, newData, deps);
  // 학생 화면은 자료형까지 같은 값으로 기록을 찾으므로, 자료형만 바뀌어도 기록을 함께 맞춘다.
  if (Object.keys(oldData).some((key) => oldData[key] !== newData[key])) {
    return planStudentRename(currentStudent, newData, deps);
  }
  return null;
}

// 확인한 내용을 저장한다. 실패하면 학생은 이전 정보로 남아, 다시 저장하면 이어서 끝난다.
export async function commitStudentChange(plan, updateData, deps) {
  try {
    await commitStudentMove(plan, updateData, deps);
  } catch (error) {
    error.userMessage = '학생의 기록을 모두 옮기지 못했습니다.\n인터넷 연결을 확인하고 같은 내용으로 다시 저장해주세요.';
    throw error;
  }
  clearReportCaches();
}

// 학생 문서를 updateData로 바꾸고 본인 기록을 함께 옮긴다.
// 반환: { changed, leftCount: 다른 학생의 것으로 보여 예전 번호에 둔 기록 수 }
async function applyStudentChange(currentStudent, updateData, deps) {
  const plan = await planStudentChange(currentStudent, updateData, deps);
  if (!plan) {
    await deps.updateStudentById(currentStudent.id, updateData, deps);
    return { changed: false, leftCount: 0 };
  }
  await commitStudentChange(plan, updateData, deps);
  return { changed: true, leftCount: plan.leftCount };
}

async function readStudent(studentId, deps) {
  const snapshot = studentId ? await deps.getDoc(deps.doc(deps.db, 'students', studentId)) : null;
  if (!snapshot?.exists()) {
    const error = new Error('학생 정보를 찾을 수 없습니다.');
    error.userMessage = error.message;
    throw error;
  }
  return { ...snapshot.data(), id: studentId };
}

// 관리자의 '학생 이전'(학교·학년·반·번호 변경).
export async function transferStudent(studentId, { school, grade, class: cls, number }, deps) {
  return applyStudentChange(await readStudent(studentId, deps), { school, grade, class: cls, number }, deps);
}

// 학생이 자기 이름을 바꿀 때. 반드시 학생 문서 ID로 찾아 다른 학생의 이름을 바꾸지 않는다.
export async function renameStudent(studentId, name, deps) {
  const student = await readStudent(studentId, deps);
  if (student.name === name) return { changed: false, leftCount: 0 };
  return applyStudentChange(student, { name }, deps);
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

  const { changed: relatedDataChanged, leftCount } = await applyStudentChange(currentStudent, updateData, deps);

  return {
    passwordChanged: !!(formValues.newPassword && formValues.newPassword.trim() !== ''),
    relatedDataChanged,
    leftCount,
  };
}

// 학생과 본인 기록을 모두 삭제한다. 반환: 종류별 삭제한 문서 수.
export async function deleteStudentCascade(student, deps) {
  const deletedCounts = await deleteStudentAndRecords(student, deps);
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
