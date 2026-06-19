export const EMOTION_FLOW_SCREEN_IDS = [
  'emotion-selection',
  'emotion-intensity',
  'emotion-reason',
  'emotion-recommendation',
  'counseling-options',
  'ai-chat-modal',
  'meal-check-screen',
];

export function showEmotionFlowScreen({ documentRef, contentId } = {}) {
  const doc = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!doc || !contentId) {
    return false;
  }

  EMOTION_FLOW_SCREEN_IDS.forEach((id) => {
    const element = doc.getElementById?.(id);
    element?.classList?.add?.('hidden');
  });

  const selected = doc.getElementById?.(contentId);
  if (!selected) {
    return false;
  }

  selected.classList?.remove?.('hidden');

  const backButton = doc.getElementById?.('emotion-back-btn');
  if (backButton?.style) {
    backButton.style.display = contentId === 'emotion-recommendation' ? 'none' : '';
  }

  return true;
}
