// 교사 학생목록 탭의 배치(batch) 조회 — 한 반 학생들의 감정/검사 데이터를 한 번에 모은다.
// teacher/t-students-main.js의 getBatchStudentEmotions/getBatchStudentTests에서 그대로 이관(동작 불변).
// Firestore 원시는 deps로 주입(클래식 스크립트는 전역, 테스트는 fake 주입).
//
// ⚠️ 보존된 기존 특이동작:
//  - school/grade/class를 숫자(parseInt)로 먼저 조회하고, 0건이면 문자열로 재시도.
//  - 컬렉션마다 필드 경로가 다름: SCT=student.*, HTP=studentInfo.*, 성격/교우=평면 + studentInfo/student 폴백.
//  - 성격/교우는 1차 결과가 학생 수보다 적으면 2차 쿼리 결과를 snapshot.docs로 병합 시도(원본과 동일).
//  - 검사 status는 주입된 calculateTestStatus로 산출, 최신 날짜만 보존.

function requireFirestore(deps, keys) {
  for (const key of keys) {
    if (!deps?.[key]) {
      throw new Error(`Missing Firestore dependency: ${key}`);
    }
  }
  return deps;
}

const EMOTION_KEYS = ['db', 'collection', 'query', 'where', 'orderBy', 'limit', 'getDocs'];
const TEST_KEYS = ['db', 'collection', 'query', 'where', 'getDocs'];

/**
 * 한 반 학생들의 감정 데이터를 배치로 로드.
 * @returns {Object} { [studentId]: { recent, lastDate, totalCount } }
 */
export async function fetchBatchStudentEmotions(students, deps) {
  if (!students || students.length === 0) return {};

  try {
    const fs = requireFirestore(deps, EMOTION_KEYS);
    const emotionData = {};

    const firstStudent = students[0];
    const school = firstStudent.school;
    const grade = firstStudent.grade;
    const classNum = firstStudent.class;

    const emotionsRef = fs.collection(fs.db, 'emotions');

    // 숫자 타입으로 먼저 검색
    let emotionsQuery = fs.query(
      emotionsRef,
      fs.where('school', '==', school),
      fs.where('grade', '==', parseInt(grade)),
      fs.where('class', '==', parseInt(classNum)),
      fs.orderBy('date', 'desc'),
      fs.limit(500)
    );
    let emotionsSnapshot = await fs.getDocs(emotionsQuery);

    // 숫자로 못 찾았으면 문자열로 재시도
    if (emotionsSnapshot.size === 0) {
      emotionsQuery = fs.query(
        emotionsRef,
        fs.where('school', '==', school),
        fs.where('grade', '==', String(grade)),
        fs.where('class', '==', String(classNum)),
        fs.orderBy('date', 'desc'),
        fs.limit(500)
      );
      emotionsSnapshot = await fs.getDocs(emotionsQuery);
    }

    students.forEach(student => {
      emotionData[student.id] = { recent: null, lastDate: null, totalCount: 0 };
    });

    emotionsSnapshot.forEach(doc => {
      const emotion = doc.data();
      const studentNumber = emotion.studentNumber || emotion.number;
      const student = students.find(s => s.number === studentNumber || s.number === String(studentNumber));

      if (student) {
        const studentId = student.id;
        emotionData[studentId].totalCount++;

        // 가장 최근 감정 저장(쿼리가 date desc 정렬이라 첫 매칭이 최신)
        if (!emotionData[studentId].recent) {
          emotionData[studentId].recent = emotion;
          emotionData[studentId].lastDate = emotion.date;
        }
      }
    });

    return emotionData;
  } catch (error) {
    console.error('배치 감정 데이터 로드 오류:', error);
    return {};
  }
}

// 그림 검사 2종(빗속의 사람·가족화). 학생 정보 위치가 다르고, 그림이 없는 빈 문서(오류·중복 저장
// 잔재)는 실시한 것으로 보지 않는다(검사결과 탭의 usePitrStatuses/useKfdStatuses와 같은 기준).
const DRAWING_TESTS = [
  {
    type: 'pitr', collection: 'pitr_tests', path: 'student', label: '빗속의 사람',
    hasDrawing: (data) => Boolean(data.drawing?.pitr || data.drawings?.pitr),
  },
  {
    type: 'kfd', collection: 'kfd_tests', path: 'studentInfo', label: '가족화',
    hasDrawing: (data) => Boolean(data.drawing),
  },
];

async function collectDrawingTest(test, { students, testData, calculateTestStatus, fs }) {
  const { school, grade, class: classNum } = students[0];
  const ref = fs.collection(fs.db, test.collection);
  // 학년·반이 숫자로 저장된 문서와 문자열로 저장된 문서가 섞여 있을 수 있어 둘 다 조회한다.
  for (const cast of [(value) => parseInt(value, 10), String]) {
    const snapshot = await fs.getDocs(fs.query(
      ref,
      fs.where(`${test.path}.school`, '==', school),
      fs.where(`${test.path}.grade`, '==', cast(grade)),
      fs.where(`${test.path}.class`, '==', cast(classNum)),
    ));
    snapshot.forEach((doc) => {
      const data = doc.data();
      const student = students.find((s) => String(s.number) === String(data[test.path]?.number));
      const date = data.date || data.createdAt || data.completedAt;
      if (!student || !date || !test.hasDrawing(data)) return;
      const current = testData[student.id][test.type];
      // 같은 날 다시 검사했으면 저장 시각이 늦은 것을 쓴다.
      const savedAt = String(data.createdAt || data.completedAt || date);
      if (!current.date || date > current.date || (date === current.date && savedAt > current.savedAt)) {
        testData[student.id][test.type] = { date, savedAt, status: calculateTestStatus(date), id: doc.id };
      }
    });
  }
}

/**
 * 한 반 학생들의 6종 검사(SCT/HTP/빗속의 사람/가족화/성격/교우관계) 최신 실시 데이터를 배치로 로드.
 * @param {Array} students
 * @param {Object} deps Firestore 원시
 * @param {Object} helpers { calculateTestStatus }
 * @returns {Object} { [studentId]: { sct, htp, pitr, kfd, personality, relationship } }
 */
export async function fetchBatchStudentTests(students, deps, helpers = {}) {
  if (!students || students.length === 0) return {};

  const calculateTestStatus = helpers.calculateTestStatus || (() => 'no-test');

  try {
    const fs = requireFirestore(deps, TEST_KEYS);
    const testData = {};

    const firstStudent = students[0];
    const school = firstStudent.school;
    const grade = firstStudent.grade;
    const classNum = firstStudent.class;

    students.forEach(student => {
      testData[student.id] = {
        sct: { date: null, status: 'no-test' },
        htp: { date: null, status: 'no-test' },
        pitr: { date: null, status: 'no-test' },
        kfd: { date: null, status: 'no-test' },
        personality: { date: null, status: 'no-test' },
        relationship: { date: null, status: 'no-test' }
      };
    });

    // SCT 검사 데이터 조회 (student.* 경로, 숫자→문자열 폴백)
    try {
      const sctRef = fs.collection(fs.db, 'sct_tests');
      let sctQuery = fs.query(
        sctRef,
        fs.where('student.school', '==', school),
        fs.where('student.grade', '==', parseInt(grade)),
        fs.where('student.class', '==', parseInt(classNum))
      );
      let sctSnapshot = await fs.getDocs(sctQuery);

      if (sctSnapshot.size === 0) {
        sctQuery = fs.query(
          sctRef,
          fs.where('student.school', '==', school),
          fs.where('student.grade', '==', String(grade)),
          fs.where('student.class', '==', String(classNum))
        );
        sctSnapshot = await fs.getDocs(sctQuery);
      }

      sctSnapshot.forEach(doc => {
        const sctData = doc.data();
        const student = students.find(s =>
          s.number == sctData.student?.number &&
          s.school == sctData.student?.school &&
          s.grade == sctData.student?.grade &&
          s.class == sctData.student?.class
        );

        if (student && sctData.date) {
          const studentId = student.id;
          if (!testData[studentId].sct.date || sctData.date > testData[studentId].sct.date) {
            testData[studentId].sct.date = sctData.date;
            testData[studentId].sct.status = calculateTestStatus(sctData.date);
            testData[studentId].sct.id = doc.id;
          }
        }
      });
    } catch (sctError) {
      console.warn('SCT 검사 데이터 조회 오류:', sctError);
    }

    // HTP 검사 데이터 조회 (studentInfo.* 경로, 숫자→문자열 폴백)
    try {
      const htpRef = fs.collection(fs.db, 'htp_tests');
      let htpQuery = fs.query(
        htpRef,
        fs.where('studentInfo.school', '==', school),
        fs.where('studentInfo.grade', '==', parseInt(grade)),
        fs.where('studentInfo.class', '==', parseInt(classNum))
      );
      let htpSnapshot = await fs.getDocs(htpQuery);

      if (htpSnapshot.size === 0) {
        htpQuery = fs.query(
          htpRef,
          fs.where('studentInfo.school', '==', school),
          fs.where('studentInfo.grade', '==', String(grade)),
          fs.where('studentInfo.class', '==', String(classNum))
        );
        htpSnapshot = await fs.getDocs(htpQuery);
      }

      htpSnapshot.forEach(doc => {
        const htpData = doc.data();
        const student = students.find(s =>
          s.number == htpData.studentInfo?.number &&
          s.school == htpData.studentInfo?.school &&
          s.grade == htpData.studentInfo?.grade &&
          s.class == htpData.studentInfo?.class
        );

        if (student && htpData.date) {
          const studentId = student.id;
          if (!testData[studentId].htp.date || htpData.date > testData[studentId].htp.date) {
            testData[studentId].htp.date = htpData.date;
            testData[studentId].htp.status = calculateTestStatus(htpData.date);
            testData[studentId].htp.id = doc.id;
          }
        }
      });
    } catch (htpError) {
      console.warn('HTP 검사 데이터 조회 오류:', htpError);
    }

    for (const test of DRAWING_TESTS) {
      try {
        await collectDrawingTest(test, { students, testData, calculateTestStatus, fs });
      } catch (error) {
        console.warn(`${test.label} 검사 데이터 조회 오류:`, error);
      }
    }

    // 성격검사 데이터 조회 (평면 필드 → studentInfo 폴백 병합)
    try {
      const personalityRef = fs.collection(fs.db, 'personalityResults');

      let personalityQuery = fs.query(
        personalityRef,
        fs.where('school', '==', school),
        fs.where('grade', '==', grade),
        fs.where('class', '==', classNum)
      );
      let personalitySnapshot = await fs.getDocs(personalityQuery);

      if (personalitySnapshot.size < students.length) {
        const personalityQuery2 = fs.query(
          personalityRef,
          fs.where('studentInfo.school', '==', school),
          fs.where('studentInfo.grade', '==', grade),
          fs.where('studentInfo.class', '==', classNum)
        );
        const personalitySnapshot2 = await fs.getDocs(personalityQuery2);

        personalitySnapshot2.forEach(doc => {
          personalitySnapshot.docs.push(doc);
        });
      }

      personalitySnapshot.forEach(doc => {
        const personalityData = doc.data();
        const studentNumber = personalityData.studentNumber ||
                            personalityData.studentInfo?.number ||
                            personalityData.student?.number;

        const student = students.find(s => s.number == studentNumber);

        if (student) {
          const studentId = student.id;
          const testDate = personalityData.createdAt ||
                         personalityData.date ||
                         personalityData.timestamp ||
                         personalityData.testDate;

          if (testDate && (!testData[studentId].personality.date ||
            new Date(testDate) > new Date(testData[studentId].personality.date))) {
            testData[studentId].personality.date = testDate;
            testData[studentId].personality.status = calculateTestStatus(testDate);
            testData[studentId].personality.id = doc.id;
          }
        }
      });
    } catch (personalityError) {
      console.warn('성격검사 데이터 조회 오류:', personalityError);
    }

    // 교우관계검사 데이터 조회 (평면 → studentId 개별 조회 폴백 병합)
    try {
      const relationshipRef = fs.collection(fs.db, 'relationshipResults');

      let relationshipQuery = fs.query(
        relationshipRef,
        fs.where('school', '==', school),
        fs.where('grade', '==', grade),
        fs.where('class', '==', classNum)
      );
      let relationshipSnapshot = await fs.getDocs(relationshipQuery);

      if (relationshipSnapshot.size < students.length) {
        for (const student of students) {
          const studentId = `${school}_${grade}_${classNum}_${student.number}`;
          const relationshipQuery2 = fs.query(
            relationshipRef,
            fs.where('studentId', '==', studentId)
          );
          const relationshipSnapshot2 = await fs.getDocs(relationshipQuery2);

          relationshipSnapshot2.forEach(doc => {
            relationshipSnapshot.docs.push(doc);
          });
        }
      }

      relationshipSnapshot.forEach(doc => {
        const relationshipData = doc.data();
        let studentNumber = relationshipData.studentNumber;

        if (!studentNumber) {
          if (relationshipData.student?.number) {
            studentNumber = relationshipData.student.number;
          } else if (relationshipData.studentId) {
            const parts = relationshipData.studentId.split('_');
            studentNumber = parts[parts.length - 1];
          }
        }

        const student = students.find(s => s.number == studentNumber || s.number == parseInt(studentNumber));

        if (student) {
          const studentId = student.id;

          let testDate;
          if (relationshipData.testDate) {
            testDate = relationshipData.testDate.toDate ? relationshipData.testDate.toDate() : new Date(relationshipData.testDate);
          } else if (relationshipData.createdAt) {
            testDate = new Date(relationshipData.createdAt);
          } else if (relationshipData.date) {
            testDate = relationshipData.date.toDate ? relationshipData.date.toDate() : new Date(relationshipData.date);
          } else if (relationshipData.timestamp) {
            testDate = new Date(relationshipData.timestamp);
          } else if (relationshipData.completedAt) {
            testDate = relationshipData.completedAt.toDate ? relationshipData.completedAt.toDate() : new Date(relationshipData.completedAt);
          }

          if (testDate) {
            const existingDate = testData[studentId].relationship.date;
            if (!existingDate || testDate > new Date(existingDate)) {
              testData[studentId].relationship.date = testDate;
              testData[studentId].relationship.status = calculateTestStatus(testDate);
              testData[studentId].relationship.id = doc.id;
            }
          }
        }
      });
    } catch (relationshipError) {
      console.warn('교우관계검사 데이터 조회 오류:', relationshipError);
    }

    return testData;
  } catch (error) {
    console.error('배치 검사 데이터 로드 오류:', error);
    return {};
  }
}
