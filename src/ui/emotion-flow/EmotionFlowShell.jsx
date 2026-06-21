import React from 'react';
import { EmotionSelectionScreen } from './EmotionSelectionScreen.jsx';
import { EmotionIntensityScreen } from './EmotionIntensityScreen.jsx';
import { EmotionReasonScreen } from './EmotionReasonScreen.jsx';
import { EmotionRecommendationScreen } from './EmotionRecommendationScreen.jsx';
import { CounselingOptionsScreen } from './CounselingOptionsScreen.jsx';
import { MealCheckScreen } from './MealCheckScreen.jsx';
import { AiChatModal } from './AiChatModal.jsx';
import { EmotionModuleFooter } from './EmotionModuleFooter.jsx';

export function EmotionFlowShell({
  onMealBack,
  onChangeMealDate,
} = {}) {
  return (
    <>
      <EmotionSelectionScreen />
      <EmotionIntensityScreen />
      <EmotionReasonScreen />
      <EmotionRecommendationScreen />
      <CounselingOptionsScreen />
      <MealCheckScreen onBack={onMealBack} onChangeMealDate={onChangeMealDate} />
      <AiChatModal />
      <EmotionModuleFooter />
    </>
  );
}
