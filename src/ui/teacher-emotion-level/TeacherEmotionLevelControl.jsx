import React, { useEffect, useMemo, useState } from 'react';
import { MAX_LEVEL, emotionsForLevel, nextLevelEmotions, emotionsAtLevel } from '../../data/emotion-catalog.js';
import { groupEmotionsByFamily } from '../../data/emotion-grid.js';
import { EMOTION_CURRICULUM_MODES } from '../../data/class-settings.js';
import './teacher-emotion-level.css';

/*
 * 감정 단계 관리 (교사 설정 탭).
 * - 내리기/올리기는 화면에서 미리보기만 바꾸고, [저장]을 눌러야 실제 반영된다
 *   (2026-07-11 피드백: 저장 버튼 없이 즉시 반영되는 게 혼란스러움).
 * - 감정 목록은 감정 나침반과 같은 6개 감정 가족 컨테이너로 묶어 보여준다.
 * - 단계별 감정은 emotion-catalog(단일 출처)에서 직접 계산한다.
 */

export function TeacherEmotionLevelControl({
  level,
  max = MAX_LEVEL,
  showPrompt = false,
  progressSummary = null,
  onAdjust,
  onRaisePrompt,
  onDismissPrompt,
  curriculumMode = EMOTION_CURRICULUM_MODES.LEGACY,
  curriculumSaving = false,
  onCurriculumModeChange,
  rosterProgress = null,
  levelProgress = null,
}) {
  // pending = 화면에서 고른 단계(미저장). 저장하면 classic이 새 level로 재렌더 → 동기화.
  const [pending, setPending] = useState(level);
  useEffect(() => { setPending(level); }, [level]);

  const dirty = pending !== level;
  const emotions = useMemo(() => emotionsForLevel(pending), [pending]);
  const next = useMemo(() => nextLevelEmotions(pending), [pending]);
  const families = useMemo(() => groupEmotionsByFamily(emotions), [emotions]);
  // 1단계는 "기본 감정"이라 부르고, 그 위 단계는 "N단계 감정"으로 부른다(표현만 다르고 동작은 동일).
  const startWordCount = useMemo(() => emotionsAtLevel(level).length, [level]);
  const startWordLabel = level === 1
    ? `기본 감정 ${startWordCount}개`
    : `${level}단계 감정 ${startWordCount}개`;
  const isPreparing = curriculumMode === EMOTION_CURRICULUM_MODES.PREPARING;
  const isGuidedActive = curriculumMode === EMOTION_CURRICULUM_MODES.ACTIVE;

  return (
    <>
      {showPrompt && !isPreparing ? (
        <div className="telc-prompt">
          <div className="telc-prompt-title">새 학기예요!</div>
          <div className="form-hint telc-prompt-hint">
            감정 학습하기로 충분히 익혔다면 다음 단계로 올려보세요. 자동으로 오르지는 않아요.
          </div>
          <div className="telc-prompt-actions">
            <button className="btn btn-primary" type="button" onClick={onRaisePrompt}>한 단계 올리기</button>
            <button className="btn btn-secondary" type="button" onClick={onDismissPrompt}>이번 학기 그대로</button>
          </div>
        </div>
      ) : null}

      <section className="telc-ruler" aria-labelledby="telc-ruler-title">
        <div className="telc-ruler-head">
          <div>
            <span className="telc-ruler-kicker">감정 학습 설계</span>
            <h3 id="telc-ruler-title">RULER의 5가지 감정 기술을 참고해요</h3>
          </div>
          <a
            href="https://medicine.yale.edu/childstudy/services/community-and-schools-programs/center-for-emotional-intelligence/ruler/"
            target="_blank"
            rel="noreferrer"
            className="telc-ruler-source"
          >
            Yale 소개 보기 <i className="bx bx-link-external" aria-hidden="true" />
          </a>
        </div>
        <p className="telc-ruler-intro">
          학생은 마음 탐정 미션에서 상황을 보고 감정을 알아차린 뒤, 까닭을 생각하고 정확한 이름과 안전한 표현 방법을 연습합니다.
        </p>
        <ol className="telc-ruler-steps">
          <li><b>R</b><span><strong>알아차리기</strong><small>표정과 몸의 단서 찾기</small></span></li>
          <li><b>U</b><span><strong>이해하기</strong><small>무슨 일 때문에 생겼는지 생각하기</small></span></li>
          <li><b>L</b><span><strong>이름 붙이기</strong><small>가장 가까운 감정 단어 고르기</small></span></li>
          <li><b>E</b><span><strong>표현하기</strong><small>나와 친구를 지키는 말 고르기</small></span></li>
          <li><b>R</b><span><strong>마음 돌보기</strong><small>도움받기와 조절 방법 써보기</small></span></li>
        </ol>
        <p className="telc-ruler-note">
          Yale Center for Emotional Intelligence가 공개한 RULER 감정 기술 체계를 참고한 자체 학습 활동이며, 공식 RULER 교육과정 또는 인증 프로그램은 아닙니다.
        </p>
        <div className="telc-personal-access">
          <i className="bx bx-user-check" aria-hidden="true" />
          <span><strong>학생별 단어 적용:</strong> 아래 학급 단계는 모두에게 보이는 기본 단어입니다. 학생이 마음 탐정 미션에서 배운 새 단어는 그 학생의 감정 나침반에만 바로 추가됩니다.</span>
        </div>
      </section>

      {/* 감정 학습 커리큘럼 시작 — 예전에는 level === 1일 때만 보여서, 5단계처럼 중간
          단계에서 시작하는 학급은 이 화면을 아예 못 봤다. 그러면 커리큘럼이 legacy로 남아
          순차 학습·학생별 잠금 해제가 통째로 켜지지 않는다(2026-07-27 사용자 지적).
          이제 모든 단계에서 같은 방식으로 동작하고, 문구만 단계에 맞게 바뀐다.
          1단계만 "기본 감정"이라는 표현을 쓰는 예외다. */}
      <section className={`telc-onboarding${isPreparing ? ' is-preparing' : ''}${isGuidedActive ? ' is-active' : ''}`}>
        {isPreparing ? (
          <>
            <div className="telc-onboarding-copy">
              <span>{level}단계 준비 학습 중</span>
              <h3>{startWordLabel}를 먼저 배우고 있어요</h3>
              <p>학생들이 준비 학습을 마치면 아래 완료 현황을 확인한 뒤 {level}단계를 시작하세요.</p>
            </div>
            <div className="telc-onboarding-progress">
              <small>준비 학습 완료</small>
              <strong>{progressSummary?.completed || 0}명</strong>
              {progressSummary?.names?.length ? <p>{progressSummary.names.join(', ')}</p> : null}
            </div>
            <button
              className="btn btn-primary telc-onboarding-action"
              type="button"
              disabled={curriculumSaving}
              onClick={() => onCurriculumModeChange?.(EMOTION_CURRICULUM_MODES.ACTIVE)}
            >
              {level}단계 시작
            </button>
          </>
        ) : isGuidedActive ? (
          <>
            <div className="telc-onboarding-copy">
              <span>감정 학습 운영 중</span>
              <h3>우리 반은 {level}단계를 운영하고 있어요</h3>
              <p>학생이 {level}단계 학습을 마치면 그 학생부터 감정 나침반이 열립니다. 아래에서 아직 못 마친 학생을 확인할 수 있어요.</p>
            </div>
            <div className="telc-onboarding-badge"><i className="bx bx-check" aria-hidden="true" /> {level}단계 운영 중</div>
          </>
        ) : (
          <>
            <div className="telc-onboarding-copy">
              <span>처음 시작하는 학급</span>
              <h3>{level}단계를 어떻게 시작할까요?</h3>
              <p>
                {startWordLabel}를 먼저 학습시키면, 마친 학생부터 감정 나침반이 열립니다.
                {level > 1 ? ` ${level - 1}단계까지의 감정은 이미 아는 것으로 보고 넘어갑니다.` : ''}
              </p>
            </div>
            <div className="telc-onboarding-options">
              <button
                className="btn btn-primary"
                type="button"
                disabled={curriculumSaving}
                onClick={() => onCurriculumModeChange?.(EMOTION_CURRICULUM_MODES.PREPARING)}
              >
                {level === 1 ? '기본 감정 먼저 학습' : `${level}단계 감정 먼저 학습`}
              </button>
              <button
                className="btn btn-secondary"
                type="button"
                disabled={curriculumSaving}
                onClick={() => onCurriculumModeChange?.(EMOTION_CURRICULUM_MODES.ACTIVE)}
              >
                바로 {level}단계 시작
              </button>
            </div>
          </>
        )}
      </section>

      <div className="telc-controls">
        <button className="btn btn-secondary" type="button" onClick={() => setPending((p) => Math.max(1, p - 1))} disabled={pending <= 1 || isPreparing}>
          내리기
        </button>
        <div className="telc-level">
          {dirty
            ? <>현재 {level}단계 → <strong className="telc-level-pending">{pending}단계</strong> · 감정 {emotions.length}개</>
            : <>현재 {level}단계 · 감정 {emotions.length}개</>}
        </div>
        <button className="btn btn-primary" type="button" onClick={() => setPending((p) => Math.min(max, p + 1))} disabled={pending >= max || isPreparing}>
          올리기
        </button>
        {dirty ? (
          <div className="telc-save-actions">
            <button className="btn btn-primary telc-save" type="button" onClick={() => onAdjust?.(pending - level)}>
              저장
            </button>
            <button className="btn btn-secondary" type="button" onClick={() => setPending(level)}>
              취소
            </button>
          </div>
        ) : null}
      </div>

      {dirty ? (
        <div className="telc-dirty-hint">
          아직 저장되지 않았어요. <strong>저장</strong>을 눌러야 학생 화면에 적용돼요.
        </div>
      ) : (
        <div className="form-hint telc-hint">
          감정 학습하기로 충분히 익힌 뒤 단계를 올리면 감정 나침반에 더 많은 감정이 보여요.
        </div>
      )}

      {/* 현재 단계를 통과한 학생 현황. 예전에는 1단계 준비 학습 중에만 보여서, 그 뒤로는
          "우리 반이 이 단계를 다 익혔는지" 확인할 방법이 없었다(2026-07-27 사용자 문의).
          값은 이미 조회되고 있었으므로 표시 조건만 넓혔다. */}
      {/* 단계별 미완료 명단(2026-08-25). 학생은 자기가 지금 배우고 있는 단계 한 곳에만
          나온다 — 3단계 학급이라도 1단계에서 막힌 학생은 1단계 줄에 있어야 누구를 어디부터
          챙길지 바로 보인다. 학생이 실제로 보는 단계와 같은 계산을 쓴다. */}
      {levelProgress ? (
        <div className={`telc-progress${levelProgress.allDone ? ' is-done' : ''}`}>
          <div className="telc-progress-head">
            <span>{level}단계까지 학습 완료</span>
            <strong>{levelProgress.doneCount} / {levelProgress.total}명</strong>
          </div>
          {levelProgress.allDone ? (
            <p className="telc-progress-done">
              반 전체가 {level}단계를 마쳤어요. 다음 단계를 열어도 좋아요.
            </p>
          ) : (
            <>
              <ul className="telc-level-breakdown">
                {levelProgress.levels.filter((entry) => entry.pendingCount > 0).map((entry) => (
                  <li key={entry.level}>
                    <span className="telc-level-breakdown-label">{entry.level}단계 학습 중</span>
                    <span className="telc-level-breakdown-count">{entry.pendingCount}명</span>
                    <span className="telc-level-breakdown-names">
                      {entry.pendingStudents.map((s) => `${s.number}번 ${s.name}`).join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="telc-progress-note">
                각 학생은 자기가 못 마친 단계부터 이어서 배웁니다. 다음 단계를 열어도 이 학생들의 학습 순서는 바뀌지 않아요.
              </p>
            </>
          )}
        </div>
      ) : rosterProgress ? (
        <div className={`telc-progress${rosterProgress.allDone ? ' is-done' : ''}`}>
          <div className="telc-progress-head">
            <span>{level}단계 학습 완료</span>
            <strong>{rosterProgress.completed} / {rosterProgress.total}명</strong>
          </div>
          {rosterProgress.pendingCount > 0 ? (
            <>
              <p className="telc-progress-pending-title">
                아직 못 마친 학생 {rosterProgress.pendingCount}명
              </p>
              <p className="telc-progress-names">
                {rosterProgress.pendingStudents.map((s) => `${s.number}번 ${s.name}`).join(', ')}
              </p>
              <p className="telc-progress-note">
                이 학생들은 다음 단계를 열어도 {level}단계부터 이어서 배웁니다. 이전 단계를 마쳐야 다음 단계로 넘어가요.
              </p>
            </>
          ) : (
            <p className="telc-progress-done">
              반 전체가 {level}단계를 마쳤어요. 다음 단계를 열어도 좋아요.
            </p>
          )}
        </div>
      ) : !isPreparing && progressSummary ? (
        <div className="telc-progress">
          <div className="telc-progress-head">
            <span>{level}단계 학습 완료</span>
            <strong>{progressSummary.completed || 0}명</strong>
          </div>
          {progressSummary.names?.length ? (
            <p className="telc-progress-names">{progressSummary.names.join(', ')}</p>
          ) : (
            <p className="telc-progress-empty">아직 이 단계를 통과한 학생이 없어요.</p>
          )}
        </div>
      ) : null}

      <div className="telc-families-title">
        {dirty ? `${pending}단계의 감정 가족` : '지금 우리 반 감정 가족'}
      </div>
      <div className="telc-families">
        {families.map((f) => (
          <section key={f.family} className="telc-family" style={{ background: f.tint }}>
            <h4 className="telc-family-title" style={{ color: f.accent }}>
              {f.emoji} {f.title} <span className="telc-family-count">{f.emotions.length}개</span>
            </h4>
            <div className="telc-pills">
              {f.emotions.map((emotion) => (
                <span key={emotion.name} className="telc-pill">{emotion.icon} {emotion.name}</span>
              ))}
            </div>
          </section>
        ))}
      </div>

      {isPreparing ? (
        <div className="form-hint telc-hint">
          준비 학습 대상: {emotions.map((emotion) => emotion.name).join(', ')}
        </div>
      ) : next.length ? (
        <div className="form-hint telc-hint">
          다음 단계에서 새로 배울 감정: {next.map((emotion) => emotion.name).join(', ')}
        </div>
      ) : (
        <div className="form-hint telc-hint">
          최고 단계예요. 모든 감정을 사용할 수 있어요.
        </div>
      )}

      {progressSummary && !isPreparing ? (
        <div className="form-hint telc-hint">
          이번 단계 학습 완료: <strong>{progressSummary.completed}명</strong>
          {progressSummary.names?.length ? ` (${progressSummary.names.join(', ')})` : ''}
        </div>
      ) : null}
    </>
  );
}
