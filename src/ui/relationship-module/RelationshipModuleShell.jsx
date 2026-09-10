import React from 'react';
import { useRelationshipFlow, t } from './useRelationshipFlow.js';

/*
 * Phase P: relationship-intro/relationship-question/relationship-complete 세 화면의 상태와
 * 이벤트를 이 컴포넌트가 직접 소유한다(useRelationshipFlow 훅). id/class는 css가 그대로
 * 적용되도록 기존 정적 마크업/생성 HTML과 동일하게 유지한다.
 *
 * #relationship-result는 여전히 비운 채로 둔다 — 결과 표시/AI분석/참여현황조회는 지금도
 * relationship-module.js(classic)가 담당한다. 화면 재진입 시 전체 화면 토글은 app.js의
 * showRelationshipIntro()가 여전히 DOM class를 직접 토글해서 처리한다(수정하지 않음).
 */

const CATEGORIES = [
  { emoji: '📚', key: 'modules.friendship.categories.study', text: '함께 공부하는 친구' },
  { emoji: '🎮', key: 'modules.friendship.categories.play', text: '함께 놀이하는 친구' },
  { emoji: '💪', key: 'modules.friendship.categories.support', text: '도움을 주는 친구' },
  { emoji: '👑', key: 'modules.friendship.categories.leader', text: '리더십 있는 친구' },
  { emoji: '🤝', key: 'modules.friendship.categories.trust', text: '신뢰할 수 있는 친구' },
  { emoji: '😔', key: 'modules.friendship.categories.avoid', text: '같이 놀고 싶지 않은 친구' },
];

function FriendsGrid({ classmates, selectedFriends, onSelect }) {
  return (
    <div className="friends-grid">
      {classmates.map((classmate) => {
        const isSelected = selectedFriends.includes(classmate.id);
        return (
          <div
            key={classmate.id}
            className={isSelected ? 'friend-card selected' : 'friend-card'}
            data-friend-id={classmate.id}
            onClick={() => onSelect(classmate.id)}
          >
            <div className="friend-number">{classmate.studentNumber}</div>
            <div className="friend-name">{classmate.name}</div>
            <div className="friend-check-icon">{isSelected ? '✅' : ''}</div>
          </div>
        );
      })}
    </div>
  );
}

function AvoidReasons({ question, selectedFriends, classmates, avoidReasons, onChangeReason }) {
  const friendIds = selectedFriends.filter((id) => id !== 'none');
  if (question.id !== 'avoid' || friendIds.length === 0) return null;

  return (
    <div id="avoid-reasons-container" className="avoid-reasons-container" style={{ display: 'block', marginTop: 20 }}>
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 20 }}>
        <h4 style={{ margin: '0 0 15px 0', color: '#1e293b', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '1.2rem' }}>📝</span> 선택한 친구와 같이 놀고 싶지 않은 이유를 적어주세요
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {friendIds.map((friendId) => {
            const classmate = classmates.find((c) => c.id === friendId);
            if (!classmate) return null;
            return (
              <div key={friendId} style={{ background: 'white', border: '1px solid #cbd5e1', borderRadius: 8, padding: 12 }}>
                <div style={{ fontWeight: 600, color: '#334155', marginBottom: 8 }}>{classmate.studentNumber}번 {classmate.name}</div>
                <textarea
                  className="avoid-reason-input"
                  data-friend-id={friendId}
                  placeholder="같이 놀고 싶지 않은 이유를 간단히 적어주세요. (필수 입력)"
                  style={{ width: '100%', border: '1px solid #e2e8f0', borderRadius: 6, padding: 10, fontSize: 14, minHeight: 60, resize: 'vertical' }}
                  value={avoidReasons[friendId] || ''}
                  onChange={(e) => onChangeReason(friendId, e.target.value)}
                />
              </div>
            );
          })}
        </div>
        <p style={{ margin: '10px 0 0 0', fontSize: 12, color: '#64748b' }}>
          * 입력해주신 내용은 선생님만 확인하실 수 있으며, 학급 환경 개선을 위해 소중하게 사용됩니다.
        </p>
      </div>
    </div>
  );
}

function CompleteAllDone({ onBack, onShowResults }) {
  return (
    <>
      <div className="complete-icon">🎉</div>
      <h2>{t('modules.relationship.complete.title', '교우관계지도 완성!')}</h2>
      <p>{t('modules.relationship.complete.description1', '정말 잘했어요! 솔직하게 답해줘서 고마워요.')}</p>
      <p>{t('modules.relationship.complete.allCompleted', '우리 반 모든 친구들이 참여했어요!')}</p>
      <p>{t('modules.relationship.complete.description2', '이제 여러분의 관계 스타일과 친구 추천을 확인해보세요!')}</p>
      <div className="complete-button-row" style={{ display: 'flex', justifyContent: 'center', gap: 15, marginTop: 20 }}>
        <button type="button" className="btn btn-secondary" style={{ whiteSpace: 'nowrap', padding: '12px 24px', fontSize: 16 }} onClick={onBack}>
          {t('modules.relationship.complete.backToDashboard', '🏠 첫 화면으로')}
        </button>
        <button type="button" className="btn btn-primary" style={{ whiteSpace: 'nowrap', padding: '12px 24px', fontSize: 16 }} onClick={onShowResults}>
          {t('modules.relationship.complete.analyzeButton', '🔍 결과 분석 보기')}
        </button>
      </div>
    </>
  );
}

function CompleteWaiting({ status, onBack }) {
  return (
    <>
      <div className="complete-icon">✅</div>
      <h2>{t('modules.relationship.complete.title', '검사 완료!')}</h2>
      <p>{t('modules.relationship.complete.description1', '정말 잘했어요! 솔직하게 답해줘서 고마워요.')}</p>
      <div className="participation-status">
        <p><strong>{t('modules.relationship.complete.participationStatus', '현재 {total}명 중 {completed}명이 참여했습니다', { total: status.totalStudents, completed: status.completedCount })}</strong></p>
        <div className="progress-bar">
          <div className="progress-fill completed" id="relationship-progress-fill" style={{ width: `${status.percentage}%` }} />
        </div>
        <p className="progress-text">{t('modules.relationship.complete.completionRate', '{percent}% 완료', { percent: status.percentage })}</p>
      </div>
      <p>🤝 {t('modules.relationship.complete.waitingMessage', '모든 친구들이 참여할 때까지 조금만 기다려주세요!')}</p>
      <p>{t('modules.relationship.complete.encourageMessage', '친구들에게도 참여하도록 알려주면 더 좋은 결과를 얻을 수 있어요.')}</p>
      <div className="complete-actions" style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
        <button type="button" className="btn btn-secondary" style={{ whiteSpace: 'nowrap', padding: '12px 24px', fontSize: 16 }} onClick={onBack}>
          {t('modules.relationship.complete.backToDashboard', '🏠 첫 화면으로')}
        </button>
      </div>
    </>
  );
}

export function RelationshipModuleShell() {
  const flow = useRelationshipFlow();

  return (
    <>
      <div id="relationship-intro" className={`module-content${flow.screen === 'intro' ? '' : ' hidden'}`} style={{ padding: 20 }}>
        <div style={{ textAlign: 'center', margin: '0 0 20px 0' }}>
          <span style={{ fontSize: '3em' }}>🤝</span>
        </div>
        <h2 style={{ margin: '0 0 15px 0', textAlign: 'center' }} data-i18n="modules.friendship.intro.title">교우관계지도를
          탐험해보세요!</h2>
        <p style={{ margin: '0 0 8px 0', lineHeight: 1.4, textAlign: 'center' }} data-i18n="modules.friendship.intro.description1">이 검사는 우리 반 친구들과의 관계를 알아보는 특별한 시간이에요.</p>
        <p style={{ margin: '0 0 20px 0', lineHeight: 1.4, textAlign: 'center' }} data-i18n="modules.friendship.intro.description2">6가지 상황에서 함께하고 싶은 친구들을 선택하고, 나만의 관계 스타일을 발견해보세요!
        </p>

        <div className="example-box" style={{ padding: 15, margin: '15px 0' }}>
          <h3 style={{ margin: '0 0 10px 0' }} data-i18n="modules.friendship.intro.methodTitle">검사 방법</h3>
          <p style={{ margin: '0 0 6px 0', lineHeight: 1.4 }} data-i18n="modules.friendship.intro.methodDescription1">
            각 상황에 해당하는 친구들을 선택해주세요.</p>
          <p style={{ margin: '0 0 6px 0', lineHeight: 1.4 }} data-i18n="modules.friendship.intro.methodDescription2">
            해당하는 친구가 없다면 "없음"을 선택할 수 있습니다.</p>
          <p style={{ margin: '0 0 10px 0', lineHeight: 1.4 }} data-i18n="modules.friendship.intro.methodDescription3">정답은 없어요! 솔직한 마음으로 선택하면 돼요.</p>
          <div className="friendship-categories-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, margin: '15px 0' }}>
            {CATEGORIES.map((category) => (
              <div key={category.key} className="personality-option-btn" style={{ pointerEvents: 'none', padding: '8px 6px', textAlign: 'center', minHeight: 'auto' }}>
                <span className="option-emoji" style={{ fontSize: '1.2em', display: 'block', marginBottom: 3 }}>{category.emoji}</span>
                <span className="option-text" style={{ fontSize: '0.75em', lineHeight: 1.2 }} data-i18n={category.key}>{category.text}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          id="start-relationship-test"
          className="btn"
          type="button"
          style={{ marginTop: 15 }}
          data-i18n="modules.friendship.intro.startButton"
          disabled={flow.starting}
          onClick={flow.start}
        >
          {flow.starting ? '준비하는 중...' : '검사 시작하기'}
        </button>
      </div>

      <div id="relationship-question" className={`module-content${flow.screen === 'question' ? '' : ' hidden'}`}>
        <div className="relationship-container">
          <div className="relationship-progress-container">
            <div className="relationship-progress-track">
              <div id="relationship-progress-bar" className="relationship-progress-fill" style={{ width: `${flow.progress}%` }} />
            </div>
            <div className="relationship-progress-text">
              <span className="relationship-progress-label" data-i18n="modules.friendship.progress.label">진행률:</span>
              <span id="relationship-progress-percent">
                {t('modules.friendship.progress.percentFormat', '{percent}% ({stepText})', {
                  percent: flow.progress,
                  stepText: t('modules.friendship.progress.stepFormat', '{current}단계/{total}단계', {
                    current: flow.questionIndex + 1,
                    total: flow.totalQuestions,
                  }),
                })}
              </span>
            </div>
          </div>

          {flow.question && (
            <div className="relationship-question-header">
              <h2 id="relationship-question-title">
                {flow.question.icon} {t(`modules.friendship.questions.${flow.question.id}.title`, flow.question.title)}
              </h2>
              <p id="relationship-question-description">{t(`modules.friendship.questions.${flow.question.id}.description`, flow.question.description)}</p>
              <p id="relationship-question-instruction">{t(`modules.friendship.questions.${flow.question.id}.instruction`, flow.question.instruction)}</p>
            </div>
          )}

          {flow.question && (
            <div id="relationship-friends-container">
              <FriendsGrid classmates={flow.classmates} selectedFriends={flow.selectedFriends} onSelect={flow.selectFriend} />
              <div className="none-option-container">
                <button
                  type="button"
                  className={`none-option-btn${flow.selectedFriends.includes('none') ? ' selected' : ''}`}
                  onClick={() => flow.selectFriend('none')}
                >
                  {t('modules.friendship.ui.noneOption', '❌ 해당하는 친구가 없어요')}
                </button>
              </div>
              <div className="selection-status">
                {flow.selectedFriends.includes('none') ? (
                  <span style={{ color: '#888' }}>{t('modules.friendship.ui.noneSelected', '해당하는 친구가 없다고 선택했습니다.')}</span>
                ) : (
                  <>
                    <span className="selection-count">{flow.selectedFriends.filter((id) => id !== 'none').length}</span>
                    {' '}/ {flow.question.maxSelections} {t('modules.friendship.ui.selectedCount', '명 선택됨')}
                  </>
                )}
              </div>
              <AvoidReasons
                question={flow.question}
                selectedFriends={flow.selectedFriends}
                classmates={flow.classmates}
                avoidReasons={flow.avoidReasons}
                onChangeReason={flow.setAvoidReason}
              />
              <div className="relationship-navigation-inline" style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center', margin: '15px 0' }}>
                <button type="button" className="btn btn-secondary" onClick={flow.prev} disabled={flow.questionIndex === 0}>
                  {t('modules.friendship.ui.previousButton', '이전')}
                </button>
                {/* 마지막 문항에서는 이 버튼이 곧 제출이다. AI 분석이 끝날 때까지 몇 초가
                    걸리므로, 그동안 다시 눌리면 같은 답이 중복 저장된다. 제출 중에는 잠근다. */}
                <button type="button" className="btn" onClick={flow.next} disabled={flow.submitting}>
                  {flow.submitting
                    ? t('modules.friendship.ui.analyzing', '분석 중...')
                    : t('modules.friendship.ui.nextButton', '다음')}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ backgroundColor: '#6c757d', color: 'white', fontSize: '0.9rem' }}
                  onClick={flow.backToDashboard}
                >
                  {t('modules.friendship.ui.backToDashboard', '🏠 첫 화면으로')}
                </button>
              </div>
            </div>
          )}

          {/* 원본의 non-inline 네비게이션(항상 숨김, 인라인 버튼으로 대체됨) — 구조만 유지 */}
          <div className="relationship-navigation" style={{ display: 'none' }} />
        </div>
      </div>

      <div id="relationship-complete" className={`module-content${flow.screen === 'complete' ? '' : ' hidden'}`}>
        <div className="relationship-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <div className="relationship-complete" style={{ width: '100%', maxWidth: 600 }}>
            <div id="relationship-complete-message">
              {!flow.completionLoading && flow.completionStatus && (
                flow.completionStatus.allCompleted
                  ? <CompleteAllDone onBack={() => window.goBackToMainDashboard?.()} onShowResults={flow.showResults} />
                  : <CompleteWaiting status={flow.completionStatus} onBack={() => window.goBackToMainDashboard?.()} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 교우관계지도 결과 화면 — 내용은 동적으로 로드됩니다 */}
      <div id="relationship-result" className="module-content hidden">
        <div className="relationship-container" />
      </div>
    </>
  );
}
