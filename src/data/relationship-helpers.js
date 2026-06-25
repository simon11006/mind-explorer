// 교우관계지도(relationship-module.js)의 작은 순수 헬퍼 함수들.
// 그대로 옮긴 것이다(진행 상태 console.log만 제거 — 기능에 영향 없음). RelationshipModule의
// 전역 상태(answers/avoidReasons)는 매개변수로 주입받는다.

export function generateDefaultBig5Scores(personalityType) {
  const defaultScores = {
    openness: 50,
    conscientiousness: 50,
    extraversion: 50,
    agreeableness: 50,
    neuroticism: 50,
  };

  if (typeof personalityType === 'string') {
    const type = personalityType.toLowerCase();

    if (type.includes('외향') || type.includes('활발')) {
      defaultScores.extraversion = 70;
    } else if (type.includes('내향') || type.includes('조용')) {
      defaultScores.extraversion = 30;
    }

    if (type.includes('성실') || type.includes('꼼꼼')) {
      defaultScores.conscientiousness = 70;
    }

    if (type.includes('개방') || type.includes('창의')) {
      defaultScores.openness = 70;
    }

    if (type.includes('친화') || type.includes('협력')) {
      defaultScores.agreeableness = 70;
    }
  }

  return defaultScores;
}

export function extractStudentNumberFromId(studentId) {
  const parts = studentId.split('_');
  return parts.length >= 4 ? parseInt(parts[3]) : null;
}

export function getParticipationText(completedCount, totalStudents, participationRate, currentLanguage = 'ko') {
  const safeCompletedCount = completedCount || 0;
  const safeTotalStudents = totalStudents || '?';
  const safeParticipationRate = participationRate || 0;

  if (currentLanguage === 'en') {
    return `Currently ${safeCompletedCount} out of ${safeTotalStudents} students (${safeParticipationRate.toFixed(1)}%) have completed the Personality Explorer.`;
  } else if (currentLanguage === 'th') {
    return `ปัจจุบันนักเรียนในชั้นของเรา ${safeCompletedCount} คนจาก ${safeTotalStudents} คน (${safeParticipationRate.toFixed(1)}%) ได้ทำเครื่องมือสำรวจบุคลิกภาพเสร็จแล้ว`;
  } else {
    return `현재 우리 반 ${safeCompletedCount}명/${safeTotalStudents}명 (${safeParticipationRate.toFixed(1)}%)이 성격돋보기를 완료했어요.`;
  }
}

export function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function createStudentId(userInfo) {
  if (!userInfo) {
    return null;
  }

  const studentNumber = userInfo.studentNumber || userInfo.number;
  const classNumber = userInfo.class || userInfo.className || '1';

  if (!userInfo.school || !userInfo.grade || !studentNumber) {
    return null;
  }

  return `${userInfo.school}_${userInfo.grade}_${classNumber}_${studentNumber}`;
}

// questions: RELATIONSHIP_QUESTIONS, answers: RelationshipModule.answers(+ avoidReasons)
export function validateAllAnswers(questions, answers) {
  const incompleteQuestions = [];

  questions.forEach((question) => {
    if (question.optional) {
      return;
    }

    const questionAnswers = answers[question.id] || [];

    if (questionAnswers.length === 0) {
      incompleteQuestions.push({
        id: question.id,
        title: question.title,
        type: question.type,
      });
      return;
    }

    if (question.type === 'friend-selection') {
      const hasNoneSelected = questionAnswers.includes('none');
      const hasFriendSelected = questionAnswers.some((answer) => answer !== 'none');

      if (!hasNoneSelected && !hasFriendSelected) {
        incompleteQuestions.push({
          id: question.id,
          title: question.title,
          type: question.type,
        });
      } else if (question.id === 'avoid' && hasFriendSelected) {
        const selectedFriendIds = questionAnswers.filter((id) => id !== 'none');
        const allReasonsProvided = selectedFriendIds.every((id) => {
          const reason = answers.avoidReasons[id];
          return reason && reason.trim().length > 0;
        });

        if (!allReasonsProvided) {
          incompleteQuestions.push({
            id: question.id,
            title: question.title,
            type: question.type,
            message: '모든 친구에 대한 이유를 입력해주세요.',
          });
        }
      }
    }
  });

  return incompleteQuestions;
}
