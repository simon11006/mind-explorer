// 교우관계지도 AI 추천 텍스트의 "OOO" placeholder를 실제 학생 이름으로 교체하는 순수 로직.
// relationship-module.js의 replaceOOOWithRealNames()를 그대로 옮긴 것이다(진행 상태
// console.log만 제거). RelationshipModule.currentUser/classmates 전역 읽기는 매개변수로
// 주입받는다.

export function getNameByNumber(studentNumber, classmates) {
  const classmate = classmates.find((c) => c.studentNumber == studentNumber);
  return classmate?.name || `${studentNumber}번`;
}

export function replaceOOOInText(text, targetStudentNumber, classmates, currentUserName) {
  if (!text || typeof text !== 'string') return text;

  const targetName = getNameByNumber(targetStudentNumber, classmates);
  let result = text;

  const numberPattern = /OOO\((\d+)번[^)]*\)/g;
  result = result.replace(numberPattern, (match, number) => getNameByNumber(parseInt(number), classmates));

  result = result.replace(/OOO\([^)]*학생[^)]*이름[^)]*\)/g, currentUserName);
  result = result.replace(/OOO\([^)]*학생[^)]*\)/g, currentUserName);

  const sentences = result.split(/[.!?]\s*/);

  sentences.forEach((sentence, index) => {
    if (sentence.includes('OOO')) {
      let updatedSentence = sentence;

      const oooCount = (sentence.match(/OOO/g) || []).length;

      if (oooCount === 1) {
        if (sentence.includes('에게') || sentence.includes('한테') || sentence.includes('와') || sentence.includes('과')) {
          updatedSentence = updatedSentence.replace(/OOO/, targetName);
        } else {
          updatedSentence = updatedSentence.replace(/OOO/, currentUserName);
        }
      } else if (oooCount === 2) {
        updatedSentence = updatedSentence.replace(/OOO/, currentUserName);
        updatedSentence = updatedSentence.replace(/OOO/, targetName);
      } else if (oooCount > 2) {
        let currentReplace = true;
        updatedSentence = updatedSentence.replace(/OOO/g, () => {
          const name = currentReplace ? currentUserName : targetName;
          currentReplace = !currentReplace;
          return name;
        });
      }

      sentences[index] = updatedSentence;
    }
  });

  result = sentences.join('. ');

  result = result.replace(/OOO/g, targetName);

  return result;
}

export function replaceOOOWithRealNames(recommendations, classmates, currentUserName) {
  if (!recommendations) return recommendations;

  // existing 배열 처리 (제거됨) — 원본 그대로 보존(항상 false라 실행되지 않음)
  if (false && recommendations.existing && Array.isArray(recommendations.existing)) {
    recommendations.existing.forEach((item) => {
      if (item.reason) {
        item.reason = replaceOOOInText(item.reason, item.studentNumber, classmates, currentUserName);
      }
      if (item.activities && Array.isArray(item.activities)) {
        item.activities = item.activities.map((activity) => replaceOOOInText(activity, item.studentNumber, classmates, currentUserName));
      }
    });
  }

  if (recommendations.new && Array.isArray(recommendations.new)) {
    recommendations.new.forEach((item) => {
      if (item.reason) {
        item.reason = replaceOOOInText(item.reason, item.studentNumber, classmates, currentUserName);
      }
      if (item.approachTips && Array.isArray(item.approachTips)) {
        item.approachTips = item.approachTips.map((tip) => replaceOOOInText(tip, item.studentNumber, classmates, currentUserName));
      }
    });
  }

  return recommendations;
}
