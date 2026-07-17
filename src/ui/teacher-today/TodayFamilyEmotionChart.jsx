import React, { useMemo, useState } from 'react';
import { ChartCanvas } from '../growth-trend/ChartCanvas.jsx';
import { computeFamilyEmotionGroups } from './family-emotion-summary.js';
import { buildFamilyEmotionChartConfig } from './family-emotion-chart-config.js';
import { FamilyEmotionModal } from './FamilyEmotionModal.jsx';

// "오늘의 감정 분포" 카드 — 감정 낱개가 아니라 가족(joy/calm/sad/anger/worry/neutral)
// 단위로 도넛차트를 그린다. 조각을 클릭하면 그 가족에 속한 학생 목록 모달을 띄운다.
// 클래식 drawTodayEmotionChart()/showEmotionStudentsList()를 완전히 대체한다.
export function TodayFamilyEmotionChart({ emotionGroups = {} }) {
  const [selectedFamily, setSelectedFamily] = useState(null);
  const familyGroups = useMemo(() => computeFamilyEmotionGroups(emotionGroups), [emotionGroups]);
  const config = useMemo(
    () => buildFamilyEmotionChartConfig(familyGroups, { onSelectFamily: setSelectedFamily }),
    [familyGroups],
  );
  const selectedGroup = familyGroups.find((group) => group.family === selectedFamily) || null;

  return (
    <>
      <ChartCanvas id="today-emotion-chart" config={config} />
      {selectedGroup ? (
        <FamilyEmotionModal group={selectedGroup} onClose={() => setSelectedFamily(null)} />
      ) : null}
    </>
  );
}
