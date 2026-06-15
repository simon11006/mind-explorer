// 감정 학습하기 — 리액트 island (점진 도입 첫 사례).
// 현재 학급 단계(level)의 "다음 단계(+1)"에서 새로 등장하는 감정을 미리 배운다.
// 최고 단계면 전체 감정 복습 모드. 데이터는 카탈로그/콘텐츠 모듈에서 직접 가져온다.
import React from 'react';
import {
  MAX_LEVEL,
  emotionsForLevel,
  nextLevelEmotions,
  getDefaultLevel,
} from '../../data/emotion-catalog.js';
import { getEmotionContent } from '../../data/emotion-content.js';
import './emotion-learning.css';

const CATEGORY_LABEL = { positive: '기분 좋은 감정', neutral: '이런저런 감정', negative: '힘든 감정' };

function EmotionCard({ emotion }) {
  const content = getEmotionContent(emotion.name);
  return (
    <div className="el-card" style={{ '--el-accent': emotion.color }}>
      <div className="el-card-top">
        <span className="el-emoji" role="img" aria-label={emotion.name}>{emotion.icon}</span>
        <span className="el-name">{emotion.name}</span>
      </div>
      {emotion.coreOf && (
        <div className="el-anchor">‘{emotion.coreOf}’와 비슷한 마음</div>
      )}
      {content.meaning && <p className="el-meaning">{content.meaning}</p>}
      {content.examples && content.examples.length > 0 && (
        <>
          <p className="el-ex-label">이럴 때 느껴요</p>
          <ul className="el-ex-list">
            {content.examples.map((ex, i) => <li key={i}>{ex}</li>)}
          </ul>
        </>
      )}
    </div>
  );
}

export function EmotionLearning({ grade, level }) {
  const currentLevel = Number.isFinite(level) ? level : getDefaultLevel(grade);
  const newOnes = nextLevelEmotions(currentLevel);
  const isReview = newOnes.length === 0; // 최고 단계 → 복습 모드

  if (!isReview) {
    return (
      <div className="el-root">
        <div className="el-header">
          <h2 className="el-title">새로 배우는 감정</h2>
          <p className="el-subtitle">이번에 배울 감정 {newOnes.length}개예요. 익히면 감정 나침반에서 고를 수 있어요!</p>
        </div>
        <div className="el-grid">
          {newOnes.map((e) => <EmotionCard key={e.name} emotion={e} />)}
        </div>
      </div>
    );
  }

  // 복습 모드: 지금까지 배운 전체 감정을 분류별로
  const all = emotionsForLevel(MAX_LEVEL);
  const byCat = { positive: [], neutral: [], negative: [] };
  all.forEach((e) => { (byCat[e.category] || byCat.neutral).push(e); });

  return (
    <div className="el-root">
      <div className="el-header">
        <h2 className="el-title">감정 복습</h2>
        <p className="el-subtitle">지금까지 배운 감정을 다시 살펴봐요.</p>
      </div>
      {['positive', 'neutral', 'negative'].map((cat) => (
        byCat[cat].length > 0 && (
          <div key={cat}>
            <div className="el-section-title">{CATEGORY_LABEL[cat]}</div>
            <div className="el-grid">
              {byCat[cat].map((e) => <EmotionCard key={e.name} emotion={e} />)}
            </div>
          </div>
        )
      ))}
    </div>
  );
}
