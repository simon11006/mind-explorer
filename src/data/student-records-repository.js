function requireFirestore(deps) {
  for (const key of ['db', 'collection', 'query', 'where', 'getDocs']) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

function docsFromSnapshot(snapshot) {
  if (Array.isArray(snapshot?.docs)) {
    return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  }

  const out = [];
  snapshot?.forEach?.((docSnap) => {
    out.push({ id: docSnap.id, ...docSnap.data() });
  });
  return out;
}

export function studentRecordIdentity(student = {}) {
  const school = student.school;
  const grade = student.grade;
  const cls = student.class;
  const number = student.studentNumber || student.number;
  return {
    school,
    grade,
    class: cls,
    number,
    numberStr: String(number),
    studentId: `${school}_${grade}_${cls}_${number}`,
  };
}

export function studentRecordConditionSets(student = {}) {
  const identity = studentRecordIdentity(student);
  const { school, grade, class: cls, number, numberStr, studentId } = identity;

  return {
    sct: {
      collection: 'sct_tests',
      conditionSets: [
        [['student.school', school], ['student.grade', grade], ['student.class', cls], ['student.number', number]],
        [['student.school', school], ['student.grade', String(grade)], ['student.class', cls], ['student.number', numberStr]],
      ],
    },
    htp: {
      collection: 'htp_tests',
      conditionSets: [
        [['studentInfo.school', school], ['studentInfo.grade', grade], ['studentInfo.class', cls], ['studentInfo.number', number]],
        [['studentInfo.school', school], ['studentInfo.grade', String(grade)], ['studentInfo.class', cls], ['studentInfo.number', numberStr]],
      ],
    },
    pitr: {
      collection: 'pitr_tests',
      conditionSets: [
        [['student.school', school], ['student.grade', grade], ['student.class', cls], ['student.number', number]],
        [['student.school', school], ['student.grade', String(grade)], ['student.class', cls], ['student.number', numberStr]],
      ],
    },
    kfd: {
      collection: 'kfd_tests',
      conditionSets: [
        [['student.school', school], ['student.grade', grade], ['student.class', cls], ['student.number', number]],
        [['student.school', school], ['student.grade', String(grade)], ['student.class', cls], ['student.number', numberStr]],
      ],
    },
    personality: {
      collection: 'personalityResults',
      conditionSets: [
        [['studentId', studentId]],
        [['school', school], ['grade', grade], ['class', cls], ['studentNumber', number]],
        [['school', school], ['grade', String(grade)], ['class', cls], ['studentNumber', numberStr]],
      ],
    },
    relationship: {
      collection: 'relationshipResults',
      conditionSets: [
        [['studentId', studentId]],
        [['school', school], ['grade', grade], ['class', cls], ['studentNumber', number]],
        [['school', school], ['grade', String(grade)], ['class', cls], ['studentNumber', numberStr]],
      ],
    },
    worry: {
      collection: 'worryPosts',
      conditionSets: [
        [['studentId', studentId]],
        [['school', school], ['grade', grade], ['class', cls], ['studentNumber', number]],
        [['school', school], ['grade', String(grade)], ['class', cls], ['studentNumber', numberStr]],
      ],
    },
  };
}

export async function fetchRecordsByConditionSets(collectionName, conditionSets, deps) {
  const fs = requireFirestore(deps);
  const out = [];
  const seen = new Set();

  for (const conditions of conditionSets || []) {
    const ref = fs.collection(fs.db, collectionName);
    const q = fs.query(ref, ...conditions.map(([field, value]) => fs.where(field, '==', value)));
    const snap = await fs.getDocs(q);
    for (const record of docsFromSnapshot(snap)) {
      const key = record.id || JSON.stringify(record);
      if (!seen.has(key)) {
        seen.add(key);
        out.push(record);
      }
    }
  }

  return out;
}

export async function fetchStudentRecordTests(student, deps) {
  const specs = studentRecordConditionSets(student);
  const entries = await Promise.all(Object.entries(specs).map(async ([key, spec]) => [
    key,
    await fetchRecordsByConditionSets(spec.collection, spec.conditionSets, deps),
  ]));
  return Object.fromEntries(entries);
}
