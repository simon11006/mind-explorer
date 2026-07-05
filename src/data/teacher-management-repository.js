// teacher/t-teacher-management.js(관리자 전용 교사 관리)의 데이터/로직 레이어.
// Firestore 접근이 필요 없는 함수는 순수 함수로 분리해 테스트 가능하게 했다.
// 동작은 원본 클래식 파일과 동일하게 유지(그대로 옮김) — 삭제 캐스케이드 포함.

export const SECURITY_QUESTION_LABELS = {
  pet: '애완동물 이름',
  school: '출신 초등학교',
  teacher: '기억에 남는 선생님',
  friend: '가장 친한 친구',
  food: '좋아하는 음식',
  place: '기억에 남는 여행지',
};

export function getSecurityQuestionText(questionKey) {
  return SECURITY_QUESTION_LABELS[questionKey] || '알 수 없음';
}

function toDateValue(value) {
  if (!value) return null;
  return value.toDate ? value.toDate() : new Date(value);
}

// 학교 수 / 최근 7일 로그인 / 이번 달 신규가입 / 30일 이상(또는 한 번도 로그인 안 함) 미접속.
export function computeTeacherStats(teachers, now = new Date()) {
  const schools = [...new Set(teachers.map((t) => t.school).filter(Boolean))];

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentActiveTeachers = teachers.filter((t) => {
    if (!t.lastLogin) return false;
    return toDateValue(t.lastLogin) >= sevenDaysAgo;
  });

  const thisMonth = new Date(now);
  thisMonth.setDate(1);
  const newTeachers = teachers.filter((t) => {
    if (!t.createdAt) return false;
    return toDateValue(t.createdAt) >= thisMonth;
  });

  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const inactiveTeachers = teachers.filter((t) => {
    if (!t.lastLogin) return true; // 한 번도 로그인 안 한 경우
    return toDateValue(t.lastLogin) < thirtyDaysAgo;
  });

  return {
    schoolCount: schools.length,
    recentActiveCount: recentActiveTeachers.length,
    newTeacherCount: newTeachers.length,
    inactiveTeacherCount: inactiveTeachers.length,
  };
}

export function filterTeachers(teachers, { search = '', school = 'all' } = {}) {
  const searchTerm = search.toLowerCase();
  return teachers.filter((teacher) => {
    const matchesSearch = !searchTerm
      || (teacher.name && teacher.name.toLowerCase().includes(searchTerm))
      || (teacher.school && teacher.school.toLowerCase().includes(searchTerm))
      || (teacher.id && teacher.id.toLowerCase().includes(searchTerm));

    const matchesSchool = school === 'all' || teacher.school === school;

    return matchesSearch && matchesSchool;
  });
}

export function sortTeachers(teachers, key, dir) {
  const sorted = [...teachers];
  sorted.sort((a, b) => {
    let va;
    let vb;
    switch (key) {
      case 'name':
        va = a.name || ''; vb = b.name || '';
        break;
      case 'school':
        va = a.school || ''; vb = b.school || '';
        break;
      case 'grade':
        va = parseInt(a.grade) || 0; vb = parseInt(b.grade) || 0;
        return dir === 'asc' ? va - vb : vb - va;
      case 'class':
        va = parseInt(a.class) || 0; vb = parseInt(b.class) || 0;
        return dir === 'asc' ? va - vb : vb - va;
      case 'studentCount':
        va = a.studentCount || 0; vb = b.studentCount || 0;
        return dir === 'asc' ? va - vb : vb - va;
      case 'createdAt':
        va = a.createdAt ? toDateValue(a.createdAt) : new Date(0);
        vb = b.createdAt ? toDateValue(b.createdAt) : new Date(0);
        return dir === 'asc' ? va - vb : vb - va;
      case 'lastLogin':
        va = a.lastLogin ? toDateValue(a.lastLogin) : new Date(0);
        vb = b.lastLogin ? toDateValue(b.lastLogin) : new Date(0);
        return dir === 'asc' ? va - vb : vb - va;
      default:
        va = ''; vb = '';
    }
    const cmp = va.localeCompare(vb, 'ko');
    return dir === 'asc' ? cmp : -cmp;
  });
  return sorted;
}

// 같은 컬럼이면 방향 토글, 다른 컬럼이면 asc로 시작.
export function nextSortState(currentKey, currentDir, clickedKey) {
  if (currentKey === clickedKey) {
    return { key: clickedKey, dir: currentDir === 'asc' ? 'desc' : 'asc' };
  }
  return { key: clickedKey, dir: 'asc' };
}

// 교사 목록 + 학급별 학생 수 병합 로드. 관리자 계정(id === 'admin')은 제외.
export async function loadTeachersWithStudentCounts(deps) {
  const { db, collection, getDocs } = deps;
  const teachersRef = collection(db, 'teachers');
  const querySnapshot = await getDocs(teachersRef);

  const teachers = [];
  querySnapshot.forEach((docSnap) => {
    const teacher = { docId: docSnap.id, ...docSnap.data() };
    if (teacher.id !== 'admin') {
      teachers.push(teacher);
    }
  });
  teachers.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  try {
    const studentsSnap = await getDocs(collection(db, 'students'));
    const countMap = {};
    studentsSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.school && d.grade && d.class) {
        const key = `${d.school}__${d.grade}__${d.class}`;
        countMap[key] = (countMap[key] || 0) + 1;
      }
    });
    teachers.forEach((t) => {
      if (t.school && t.grade && t.class) {
        const key = `${t.school}__${t.grade}__${t.class}`;
        t.studentCount = countMap[key] || 0;
      } else {
        t.studentCount = null;
      }
    });
  } catch (e) {
    console.warn('학생 수 조회 실패:', e);
  }

  return teachers;
}

// 신규 교사 저장 — 중복 아이디 확인 + NEIS 코드/급식 캐시 저장 + 생성.
export async function saveNewTeacherRecord(formData, neisData, deps) {
  const { db, collection, query, where, getDocs, doc, addDoc, updateDoc, saveSchoolSettingsCache, createTeacher } = deps;

  const teachersRef = collection(db, 'teachers');
  const q = query(teachersRef, where('id', '==', formData.id));
  const querySnapshot = await getDocs(q);
  if (!querySnapshot.empty) {
    throw new Error('이미 존재하는 아이디입니다.');
  }

  const payload = { ...formData };
  if (neisData) {
    payload.neisAtptCode = neisData.atptCode;
    payload.neisSchulCode = neisData.schulCode;
    if (saveSchoolSettingsCache) {
      await saveSchoolSettingsCache(payload.school, payload.grade, payload.class, neisData.atptCode, neisData.schulCode);
    }
  }

  await createTeacher(payload, { db, doc, collection, addDoc, updateDoc });
}

// 교사 정보 수정 — 아이디 변경 시 학생/감정 데이터 teacherId 동기화,
// 학교/학년/반 변경 시 해당 학급 학생 정보 동기화까지 포함(원본과 동일).
// 반환값: { studentUpdateCount, schoolChanged } — 호출부가 알림 메시지를 구성하는 데 사용.
export async function saveTeacherEditRecord(currentEditingTeacher, formData, neisData, deps) {
  const {
    db, collection, query, where, getDocs, doc, writeBatch, updateDoc,
    saveSchoolSettingsCache, updateTeacherById,
  } = deps;

  const oldId = currentEditingTeacher.id;
  const newId = formData.id;
  const idChanged = oldId !== newId;

  const oldSchool = currentEditingTeacher.school;
  const oldGrade = String(currentEditingTeacher.grade || '');
  const oldClass = String(currentEditingTeacher.class || '');
  const newSchool = formData.school;
  const newGrade = String(formData.grade || '');
  const newClass = String(formData.class || '');

  const schoolChanged = oldSchool !== newSchool;
  const gradeChanged = oldGrade !== newGrade;
  const classChanged = oldClass !== newClass;

  if (idChanged) {
    const studentsRef = collection(db, 'students');
    const studentQuery = query(studentsRef, where('teacherId', '==', oldId));
    const studentSnapshot = await getDocs(studentQuery);

    const batch = writeBatch(db);
    studentSnapshot.docs.forEach((docSnap) => {
      const studentRef = doc(db, 'students', docSnap.id);
      batch.update(studentRef, { teacherId: newId });
    });
    if (studentSnapshot.size > 0) {
      await batch.commit();
    }

    try {
      const emotionsRef = collection(db, 'emotions');
      const emotionQuery = query(emotionsRef, where('teacherId', '==', oldId));
      const emotionSnapshot = await getDocs(emotionQuery);
      if (emotionSnapshot.size > 0) {
        const emotionBatch = writeBatch(db);
        emotionSnapshot.docs.forEach((docSnap) => {
          const emotionRef = doc(db, 'emotions', docSnap.id);
          emotionBatch.update(emotionRef, { teacherId: newId });
        });
        await emotionBatch.commit();
      }
    } catch (emotionError) {
      console.warn('감정 데이터 업데이트 중 오류 (무시 가능):', emotionError);
    }
  }

  if (neisData) {
    formData.neisAtptCode = neisData.atptCode;
    formData.neisSchulCode = neisData.schulCode;
    if (saveSchoolSettingsCache) {
      const finalSchool = formData.school || currentEditingTeacher.school;
      const finalGrade = formData.grade || currentEditingTeacher.grade;
      const finalClass = formData.class || currentEditingTeacher.class;
      await saveSchoolSettingsCache(finalSchool, finalGrade, finalClass, neisData.atptCode, neisData.schulCode);
    }
  }

  await updateTeacherById(currentEditingTeacher.docId, formData, { db, doc, collection, addDoc: deps.addDoc, updateDoc });

  let studentUpdateCount = 0;
  if (schoolChanged || gradeChanged || classChanged) {
    const studentsRef = collection(db, 'students');

    let studentsQuery = query(studentsRef,
      where('school', '==', oldSchool),
      where('grade', '==', oldGrade),
      where('class', '==', oldClass));
    let studentsSnapshot = await getDocs(studentsQuery);

    if (studentsSnapshot.empty) {
      studentsQuery = query(studentsRef,
        where('school', '==', oldSchool),
        where('grade', '==', String(oldGrade)),
        where('class', '==', String(oldClass)));
      studentsSnapshot = await getDocs(studentsQuery);
    }

    if (!studentsSnapshot.empty) {
      const batch = writeBatch(db);
      studentsSnapshot.forEach((docSnap) => {
        const updateData = {};
        if (schoolChanged) updateData.school = newSchool;
        if (gradeChanged && newGrade) updateData.grade = newGrade;
        if (classChanged && newClass) updateData.class = newClass;
        updateData.updatedAt = new Date();
        batch.update(docSnap.ref, updateData);
        studentUpdateCount++;
      });
      await batch.commit();
    }
  }

  return { studentUpdateCount, schoolChanged, idChanged, oldId, newId };
}

export async function changeTeacherPasswordRecord(docId, newPassword, deps) {
  const { db, doc, collection, addDoc, updateDoc, updateTeacherById } = deps;
  await updateTeacherById(docId, { password: newPassword }, { db, doc, collection, addDoc, updateDoc });
}

export async function resetTeacherPasswordRecord(docId, deps) {
  const { db, doc, collection, addDoc, updateDoc, updateTeacherById } = deps;
  await updateTeacherById(docId, { password: '1234' }, { db, doc, collection, addDoc, updateDoc });
}

const idKey = (g, c, n) => `${parseInt(g)}-${parseInt(c)}-${parseInt(n)}`;

// 삭제 전 영향 범위 미리보기(학급 학생 목록 + 확인 메시지) — 실제 삭제는 실행하지 않는다.
export async function previewTeacherDelete(teacher, deps) {
  const { db, collection, query, where, getDocs } = deps;

  const school = teacher.school;
  const grade = parseInt(teacher.grade);
  const cls = parseInt(teacher.class);

  const studentsSnapshot = await getDocs(query(collection(db, 'students'), where('school', '==', school)));
  const targetStudents = [];
  studentsSnapshot.forEach((d) => {
    const s = d.data();
    if (parseInt(s.grade) === grade && parseInt(s.class) === cls) {
      targetStudents.push({ docId: d.id, ref: d.ref, ...s });
    }
  });

  const names = targetStudents
    .sort((a, b) => (parseInt(a.number) || 0) - (parseInt(b.number) || 0))
    .map((s) => `${s.number}번 ${s.name || ''}`.trim());
  const preview = names.length
    ? names.slice(0, 10).join(', ') + (names.length > 10 ? ` 외 ${names.length - 10}명` : '')
    : '(이 학급에서 찾은 학생 없음)';

  const confirmMessage =
    `[되돌릴 수 없는 삭제]\n\n` +
    `교사: ${teacher.name || teacher.id}\n` +
    `학급: ${school} ${isNaN(grade) ? '?' : grade}학년 ${isNaN(cls) ? '?' : cls}반\n` +
    `삭제 대상 학생: ${targetStudents.length}명\n${preview}\n\n` +
    `이 학생들의 모든 기록(감정·검사·그림·고민·성격·교우관계·상담·AI상담·배지·보고서)과 ` +
    `교사 계정이 데이터베이스에서 영구 삭제됩니다.\n\n정말 삭제하시겠습니까?`;

  return { targetStudents, confirmMessage };
}

// 교사 + 학급 학생들의 모든 자료를 Firebase에서 삭제(되돌릴 수 없음). previewTeacherDelete로
// 확인을 마친 뒤에만 호출해야 한다. 컬렉션마다 학생 식별 구조가 달라(최상위/student.*/
// studentInfo.* 중첩, number vs studentNumber, worryPosts=authorId, aiChatSessions=studentId
// 문자열, comprehensive_reports=결정적 docId) 학교 단위로 가져온 뒤 클라이언트에서
// 정규화 키로 매칭·삭제한다(원본 로직 그대로).
export async function executeTeacherDeleteCascade(teacher, targetStudents, deps) {
  const { db, doc, collection, query, where, getDocs, writeBatch } = deps;

  const studentKeys = new Set(targetStudents.map((s) => idKey(s.grade, s.class, s.number)));
  const studentDocIds = new Set(targetStudents.map((s) => String(s.docId)));

  let batch = writeBatch(db);
  let ops = 0;
  const del = async (ref) => {
    batch.delete(ref);
    ops++;
    if (ops >= 450) { await batch.commit(); batch = writeBatch(db); ops = 0; }
  };

  const recordKey = (x) => {
    const s = x.student || x.studentInfo || x;
    const num = (s.number != null) ? s.number
      : (s.studentNumber != null) ? s.studentNumber
        : (x.number != null) ? x.number : x.studentNumber;
    const g = (s.grade != null) ? s.grade : x.grade;
    const c = (s.class != null) ? s.class : x.class;
    return idKey(g, c, num);
  };

  const counts = {};
  const inc = (k) => { counts[k] = (counts[k] || 0) + 1; };

  for (const s of targetStudents) { await del(s.ref); inc('students'); }

  const studentCollections = [
    { name: 'emotions', schoolField: 'school' },
    { name: 'sct_tests', schoolField: 'student.school' },
    { name: 'htp_tests', schoolField: 'student.school' },
    { name: 'pitr_tests', schoolField: 'student.school' },
    { name: 'kfd_tests', schoolField: 'student.school' },
    { name: 'personalityResults', schoolField: 'school' },
    { name: 'personalityTeacherReports', schoolField: 'studentInfo.school' },
    { name: 'relationshipResults', schoolField: 'school' },
    { name: 'counselingRecords', schoolField: 'school' },
    { name: 'counselingRequests', schoolField: 'school' },
    { name: 'student_badges', schoolField: 'school' },
  ];
  for (const c of studentCollections) {
    try {
      const snap = await getDocs(query(collection(db, c.name), where(c.schoolField, '==', teacher.school)));
      for (const d of snap.docs) {
        const x = d.data();
        const match = studentKeys.has(recordKey(x))
          || (c.name === 'counselingRecords' && String(x.teacherId) === String(teacher.id));
        if (match) { await del(d.ref); inc(c.name); }
      }
    } catch (e) {
      console.warn(`'${c.name}' 삭제 중 오류(건너뜀):`, e);
    }
  }

  try {
    const snap = await getDocs(query(collection(db, 'worryPosts'), where('school', '==', teacher.school)));
    for (const d of snap.docs) {
      const aid = String(d.data().authorId);
      if (studentDocIds.has(aid) || aid === String(teacher.id)) { await del(d.ref); inc('worryPosts'); }
    }
  } catch (e) { console.warn("'worryPosts' 삭제 중 오류(건너뜀):", e); }

  for (const s of targetStudents) {
    try {
      const sid = `${s.school}_${s.grade}_${s.class}_${s.number}`;
      const snap = await getDocs(query(collection(db, 'aiChatSessions'), where('studentId', '==', sid)));
      for (const d of snap.docs) { await del(d.ref); inc('aiChatSessions'); }
    } catch (e) { console.warn("'aiChatSessions' 삭제 중 오류(건너뜀):", e); }
  }

  for (const s of targetStudents) {
    const san = String(s.school || '').replace(/[^a-zA-Z0-9가-힣]/g, '');
    for (const id of [`comprehensive_${san}_${s.grade}_${s.class}_${s.number}`, `comprehensive_${s.number}`]) {
      await del(doc(db, 'comprehensive_reports', id));
    }
  }

  await del(doc(db, 'teachers', teacher.docId));

  if (ops > 0) await batch.commit();

  return counts;
}

// executeTeacherDeleteCascade()의 counts를 사용자 알림 메시지로 변환.
export function formatDeleteSummaryMessage(teacher, counts) {
  const testTotal = (counts.sct_tests || 0) + (counts.htp_tests || 0) + (counts.pitr_tests || 0) + (counts.kfd_tests || 0);
  const personalityTotal = (counts.personalityResults || 0) + (counts.personalityTeacherReports || 0);
  const counselingTotal = (counts.counselingRecords || 0) + (counts.counselingRequests || 0);
  return `${teacher.name || teacher.id} 교사 계정과 관련 데이터가 삭제되었습니다. ` +
    `(학생 ${counts.students || 0}명 · 감정 ${counts.emotions || 0} · 검사 ${testTotal} · 고민 ${counts.worryPosts || 0} · ` +
    `성격 ${personalityTotal} · 교우관계 ${counts.relationshipResults || 0} · 상담 ${counselingTotal} · ` +
    `AI상담 ${counts.aiChatSessions || 0} · 배지 ${counts.student_badges || 0})`;
}

// 아이디 변경 확인 메시지(원본 confirm() 문구 그대로).
export function buildIdChangeConfirmMessage(oldId, newId) {
  return `⚠️ 교사 아이디를 '${oldId}'에서 '${newId}'로 변경하시겠습니까?\n\n이 작업은 다음과 같은 영향을 미칩니다:\n` +
    `- 학생 데이터의 teacherId가 자동으로 업데이트됩니다\n- 기존 로그인 정보는 새 아이디로 변경됩니다\n\n변경하시겠습니까?`;
}
