/*
 * 감정 복습하기 — 배운 감정 중 오늘의 10개를 한 장씩 넘겨보는 화면.
 * 학습(마음 탐정 미션)과 달리 퀴즈도 저장도 없다. 다시 읽어보는 것이 전부다.
 * 고르는 규칙은 src/data/emotion-review.js가 단일 출처다.
 */
import React, { useMemo, useState } from 'react';
import { getEmotionContent } from '../../data/emotion-content.js';
import { EMOTION_REVIEW_DAILY_COUNT, pickDailyReviewEmotions, reviewSeed } from '../../data/emotion-review.js';
import { EmotionImage } from '../emotion-image/EmotionImage.jsx';
import './emotion-review.css';

function defaultOpenCompass() {
  if (typeof window !== 'undefined' && typeof window.openModule === 'function') {
    window.openModule('emotion');
  }
}

function ReviewCard({ emotion }) {
  const content = getEmotionContent(emotion.name);
  return (
    <div className="erv-card" style={{ '--erv-accent': emotion.color }}>
      <div className="erv-card-top">
        <EmotionImage emotion={emotion} className="erv-card-image" />
        <span className="erv-card-name">{emotion.name}</span>
      </div>
      {emotion.coreOf ? <div className="erv-card-anchor">‘{emotion.coreOf}’와 비슷한 마음</div> : null}
      {content?.meaning ? <p className="erv-card-meaning">{content.meaning}</p> : null}
      {content?.examples?.length ? (
        <>
          <p className="erv-card-ex-label">이럴 때 느껴요</p>
          <ul className="erv-card-ex-list">
            {content.examples.map((example) => <li key={example}>{example}</li>)}
          </ul>
        </>
      ) : null}
    </div>
  );
}

export function EmotionReview({
  emotions = [],
  studentKey = '',
  todayYmd = '',
  count = EMOTION_REVIEW_DAILY_COUNT,
  onBack,
  onOpenCompass = defaultOpenCompass,
}) {
  const picked = useMemo(
    () => pickDailyReviewEmotions(emotions, { seed: reviewSeed({ studentKey, ymd: todayYmd }), count }),
    [emotions, studentKey, todayYmd, count],
  );
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);

  if (!picked.length) {
    return (
      <div className="erv-root">
        <div className="erv-header">
          <h2 className="erv-title">감정 복습하기</h2>
          <p className="erv-subtitle">아직 복습할 감정이 없어요. 감정 학습하기에서 단어를 먼저 배워봐요.</p>
        </div>
        {onBack ? <button type="button" className="erv-btn" onClick={onBack}>돌아가기</button> : null}
      </div>
    );
  }

  if (done) {
    return (
      <div className="erv-root">
        <div className="erv-celebrate">
          <div className="erv-celebrate-icon">🎉</div>
          <h2 className="erv-title">오늘의 복습 끝!</h2>
          <p className="erv-subtitle">
            감정 {picked.length}개를 다시 살펴봤어요. 내일 들어오면 또 다른 감정 {count}개를 골라 줄게요.
          </p>
          <div className="erv-actions">
            <button type="button" className="erv-btn erv-btn-primary" onClick={onOpenCompass}>
              🧭 오늘 기분 기록하러 가기
            </button>
            <button type="button" className="erv-btn" onClick={() => { setIndex(0); setDone(false); }}>
              한 번 더 보기
            </button>
          </div>
        </div>
      </div>
    );
  }

  const emotion = picked[index];
  const isLast = index === picked.length - 1;

  return (
    <div className="erv-root">
      <div className="erv-header">
        {onBack ? (
          <button type="button" className="erv-back" onClick={onBack}>
            <i className="bx bx-arrow-back" aria-hidden="true" /> 돌아가기
          </button>
        ) : null}
        <h2 className="erv-title">감정 복습하기</h2>
        <p className="erv-subtitle">오늘 골라 준 감정 {picked.length}개를 한 장씩 다시 살펴봐요.</p>
      </div>

      <div className="erv-progress" aria-label={`${picked.length}개 중 ${index + 1}번째`}>
        <div className="erv-progress-bar">
          <span style={{ width: `${((index + 1) / picked.length) * 100}%` }} />
        </div>
        <small>{index + 1} / {picked.length}</small>
      </div>

      <ReviewCard emotion={emotion} />

      <div className="erv-actions">
        <button
          type="button"
          className="erv-btn"
          disabled={index === 0}
          onClick={() => setIndex((current) => Math.max(0, current - 1))}
        >
          이전
        </button>
        <button
          type="button"
          className="erv-btn erv-btn-primary"
          onClick={() => (isLast ? setDone(true) : setIndex((current) => current + 1))}
        >
          {isLast ? '복습 마치기' : '다음'}
        </button>
      </div>
    </div>
  );
}
