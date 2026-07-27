import React, { useState } from 'react';
import { useBadgesData } from './useBadgesData.js';

/*
 * student-dashboard.js의 loadBadgesCollection()이 만들던 #badges-list innerHTML을
 * React로 옮긴 순수 표시 컴포넌트. 탭(획득/미획득) 전환은 useState로 관리.
 *
 * BadgesCollectionManaged: userInfo만 받아 자체적으로 데이터를 페치한다(Phase 9).
 */
export function BadgesCollectionManaged({ userInfo }) {
  const { loading, error, viewModel, refetch } = useBadgesData(userInfo);
  if (loading) return <BadgesCollection loading />;
  if (error) return <BadgesCollection error errorMessage={error} onRetry={refetch} />;
  return <BadgesCollection {...viewModel} onRetry={refetch} />;
}

export function BadgesCollection({
  loading = false,
  error = false,
  errorMessage = '배지 정보를 불러오는 중 오류가 발생했습니다.',
  retryButtonLabel = '다시 시도',
  onRetry = () => window.loadBadgesCollection?.(),
  badgeTitle = '🏅 나의 배지 컬렉션',
  progressText = '',
  progressPercent = 0,
  earnedLabel = '획득한 배지',
  notEarnedLabel = '다음 목표',
  earnedCount = 0,
  totalCount = 0,
  earnedBadges = [],
  notEarnedBadges = [],
  noBadgesTitle = '아직 획득한 배지가 없어요!',
  noBadgesSubtitle = '감정을 기록하면 첫 번째 배지를 받을 수 있어요.',
  noBadgesButton = '감정 기록하기',
  newBadgeLabel = 'NEW!',
  showDetail = false,
  earnedXp = 0,
  totalAvailableXp = 0,
  onOpenEmotionModule = () => window.openModule?.('emotion'),
}) {
  const [activeTab, setActiveTab] = useState('earned');

  if (loading) {
    return <p className="loading-text"><i className="bx bx-loader bx-spin" /> 배지 정보를 불러오는 중...</p>;
  }

  if (error) {
    return (
      <div className="error-message">
        <div className="error-icon">❌</div>
        <p>{errorMessage}</p>
        <button className="btn btn-secondary" type="button" onClick={onRetry}>{retryButtonLabel}</button>
      </div>
    );
  }

  return (
    <>
      <div className="badge-progress">
        <h3>{badgeTitle}</h3>
        <div className="progress-text">{progressText}</div>
        <div className="progress-bar">
          <div className="progress-fill static-progress" style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="badge-xp-summary">
          카드로 모은 경험치 <strong>{earnedXp} XP</strong>
          {totalAvailableXp > 0 ? <span> / 전체 {totalAvailableXp} XP</span> : null}
        </div>
      </div>

      <div className="badge-tabs">
        <div className={`badge-tab${activeTab === 'earned' ? ' active' : ''}`} data-tab="earned" onClick={() => setActiveTab('earned')}>
          {earnedLabel} ({earnedCount})
        </div>
        <div className={`badge-tab${activeTab === 'not-earned' ? ' active' : ''}`} data-tab="not-earned" onClick={() => setActiveTab('not-earned')}>
          {notEarnedLabel} ({totalCount - earnedCount})
        </div>
      </div>

      <div className={`badge-tab-content${activeTab === 'earned' ? ' active' : ''}`} id="earned-badges">
        {earnedCount === 0 ? (
          <div className="empty-badges">
            <div className="empty-badges-icon">🏅</div>
            <p>{noBadgesTitle}</p>
            <p>{noBadgesSubtitle}</p>
            <button className="btn" type="button" onClick={onOpenEmotionModule}>{noBadgesButton}</button>
          </div>
        ) : (
          <div className="badges-grid">
            {earnedBadges.map((badge) => (
              <div className="badge-card earned" style={{ position: 'relative' }} key={badge.type}>
                <div className="badge-icon">{badge.icon}</div>
                <div className="badge-info">
                  <div className="badge-name">{badge.name}</div>
                  <div className="badge-xp">+{badge.xp} XP</div>
                  {showDetail && badge.description
                    ? <div className="badge-description">{badge.description}</div>
                    : null}
                  <div className="badge-date">{badge.earnedText}</div>
                </div>
                {badge.isToday ? <div className="new-badge-floating">{newBadgeLabel}</div> : null}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={`badge-tab-content${activeTab === 'not-earned' ? ' active' : ''}`} id="not-earned-badges">
        <div className="badges-grid">
          {notEarnedBadges.map((badge) => (
            <div className="badge-card not-earned" key={badge.type}>
              <div className="badge-icon">{badge.icon}</div>
              <div className="badge-info">
                <div className="badge-name">{badge.name}</div>
                <div className="badge-xp">+{badge.xp} XP</div>
                {showDetail ? (
                  <>
                    {badge.description ? <div className="badge-description">{badge.description}</div> : null}
                    {badge.hint ? <div className="badge-hint">{badge.hint}</div> : null}
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
