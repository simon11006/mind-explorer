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

// 친구추천 노출 조건. 예전에는 relationship-module-classic.js 안에 참여율 80% 상수와
// 3개 언어 안내문이 같이 박혀 있었다. 정책과 문구를 여기로 옮겨 테스트할 수 있게 했다.
export const RECOMMENDATION_MIN_PARTICIPATION_RATE = 60;
export const RECOMMENDATION_MIN_COMPLETED_STUDENTS = 5;

// 학급 인원이 5명보다 적으면 전원이 해도 5명을 못 채우므로 학급 인원을 상한으로 쓴다.
export function requiredCompletedCount(totalStudents) {
  const total = Number(totalStudents) || 0;
  if (total <= 0) return 0;
  return Math.max(
    Math.ceil((total * RECOMMENDATION_MIN_PARTICIPATION_RATE) / 100),
    Math.min(RECOMMENDATION_MIN_COMPLETED_STUDENTS, total),
  );
}

export function isFriendRecommendationAvailable(completedCount, totalStudents) {
  const total = Number(totalStudents) || 0;
  const completed = Number(completedCount) || 0;
  if (total <= 0 || completed <= 0) return false;
  return completed >= requiredCompletedCount(total);
}

export function getRecommendationPendingTexts(completedCount, totalStudents, currentLanguage = 'ko') {
  const total = Number(totalStudents) || 0;
  const completed = Number(completedCount) || 0;
  const targetCount = requiredCompletedCount(total);
  const remainingCount = Math.max(targetCount - completed, 0);
  const rate = RECOMMENDATION_MIN_PARTICIPATION_RATE;

  if (currentLanguage === 'en') {
    return {
      preparingTitle: 'Preparing Comprehensive Friend Recommendations',
      requirementText: `For accurate comprehensive friend recommendations, <strong>more than ${rate}% of classmates</strong> need to participate.`,
      encouragementText: 'You can receive more accurate recommendations when more friends complete the Personality Explorer!',
      goalText: total
        ? `<strong>Goal:</strong> ${targetCount} or more participants (${remainingCount} more needed)`
        : '<strong>Goal:</strong> More classmates need to participate',
    };
  }

  if (currentLanguage === 'th') {
    return {
      preparingTitle: 'กำลังเตรียมคำแนะนำเพื่อนแบบครอบคลุม',
      requirementText: `สำหรับคำแนะนำเพื่อนแบบครอบคลุมที่แม่นยำ จำเป็นต้องมี<strong>เพื่อนร่วมชั้นมากกว่า ${rate}%</strong> เข้าร่วม`,
      encouragementText: 'คุณจะได้รับคำแนะนำที่แม่นยำมากขึ้นเมื่อเพื่อนๆ ทำเครื่องมือสำรวจบุคลิกภาพให้เสร็จมากขึ้น!',
      goalText: total
        ? `<strong>เป้าหมาย:</strong> ${targetCount} คนขึ้นไป (ต้องการอีก ${remainingCount} คน)`
        : '<strong>เป้าหมาย:</strong> เพื่อนร่วมชั้นต้องเข้าร่วมมากขึ้น',
    };
  }

  return {
    preparingTitle: '종합 친구 추천 준비 중',
    requirementText: `정확한 종합 친구 추천을 위해서는 <strong>반 친구들의 ${rate}% 이상</strong> 참여가 필요해요.`,
    encouragementText: '더 많은 친구들이 성격돋보기를 완료하면 더 정확한 추천을 받을 수 있어요!',
    goalText: total
      ? `<strong>목표:</strong> ${targetCount}명 이상 참여 (현재 ${remainingCount}명 더 필요)`
      : '<strong>목표:</strong> 더 많은 반 친구들의 참여가 필요해요',
  };
}

// 학생 '검사 기록'의 교우관계 결과 잠금. 이번 달 검사는 반 친구들이 모두 마칠 때까지
// 기다리게 하지만(기존 정책), 지난달 검사는 더 기다려도 끝나지 않는다 — 전학·장기결석으로
// 한 명만 빠져도 그 달 결과가 영영 안 열렸다(2026-09-30 처인초 4-1 3·7월 확인).
export function isRelationshipResultUnlocked({ recordMonth, currentMonth, allCompleted }) {
  if (allCompleted) return true;
  return Boolean(recordMonth && currentMonth && recordMonth < currentMonth);
}

// 검사 달은 저장된 month를 우선한다. testDate를 UTC로 잘라 쓰면 한국 시간 1일 오전
// 검사가 전달로 잡힌다.
export function relationshipRecordMonth(data, testDate) {
  if (data && typeof data.month === 'string' && /^\d{4}-\d{2}$/.test(data.month)) return data.month;
  const d = testDate instanceof Date && !Number.isNaN(testDate.getTime()) ? testDate : null;
  if (!d) return '';
  const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 7);
}
