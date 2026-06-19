function replaceWithClone(element) {
  if (!element || !element.parentNode || typeof element.cloneNode !== 'function') {
    return element;
  }
  const clone = element.cloneNode(true);
  element.parentNode.replaceChild(clone, element);
  return clone;
}

function bindButton(doc, id, handler, { clone = false } = {}) {
  const original = doc.getElementById?.(id);
  const button = clone ? replaceWithClone(original) : original;
  if (!button || typeof button.addEventListener !== 'function' || typeof handler !== 'function') {
    return false;
  }
  button.addEventListener('click', handler);
  return true;
}

export function bindRecommendationActions({ documentRef, onComplete, onNeedHelp } = {}) {
  const doc = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!doc) return { completeBound: false, needHelpBound: false };
  return {
    completeBound: bindButton(doc, 'try-recommendations', onComplete, { clone: true }),
    needHelpBound: bindButton(doc, 'need-more-help', (event) => {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      onNeedHelp?.();
    }),
  };
}

export function bindCounselingActions({
  documentRef,
  onTeacher,
  onAi,
  onBoard,
  onMeal,
} = {}) {
  const doc = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!doc) {
    return { teacherBound: false, aiBound: false, boardBound: false, mealBound: false };
  }
  return {
    teacherBound: bindButton(doc, 'teacher-counseling', onTeacher),
    aiBound: bindButton(doc, 'ai-counseling', onAi),
    boardBound: bindButton(doc, 'goto-board', onBoard),
    mealBound: bindButton(doc, 'check-meal', onMeal),
  };
}
