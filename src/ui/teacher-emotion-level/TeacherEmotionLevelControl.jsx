import React, { useEffect, useMemo, useState } from 'react';
import { MAX_LEVEL, emotionsForLevel, nextLevelEmotions, emotionsAtLevel } from '../../data/emotion-catalog.js';
import { groupEmotionsByFamily } from '../../data/emotion-grid.js';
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
  curriculumSaving = false,
  onCurriculumChange,
  startLevel = 1,
  lockCompass = false,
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
  // 2026-08-26: 되돌릴 수 없던 '모드' 3종을 없애고 손잡이 둘(시작 단계 · 나침반 잠금)만 남겼다.
  const safeStartLevel = Math.min(Math.max(1, parseInt(startLevel, 10) || 1), level);
  const startLevelWordCount = useMemo(() => emotionsAtLevel(safeStartLevel).length, [safeStartLevel]);

  /* 2026-08-27 문의: "시작 2단계 + 학급 5단계면 1단계는 건너뛰고 2~5단계를 배우는 게 맞나?"
     맞다. 그런데 그 결과가 화면 어디에도 안 적혀 있어 교사가 매번 추론해야 했다.
     지금 손잡이 값으로 결과를 그대로 문장으로 적어준다. 저장 전이면 pending 기준이라
     "저장하면 이렇게 됩니다"가 되고, 단어 수는 카탈로그에서 직접 세므로 어긋나지 않는다. */
  const plan = useMemo(() => {
    const planLevel = Math.min(Math.max(1, pending), max);
    const planStart = Math.min(safeStartLevel, planLevel);
    const countLevels = (from, to) => {
      let sum = 0;
      for (let lv = from; lv <= to; lv += 1) sum += emotionsAtLevel(lv).length;
      return sum;
    };
    return {
      level: planLevel,
      start: planStart,
      skipped: planStart > 1 ? countLevels(1, planStart - 1) : 0,
      learning: countLevels(planStart, planLevel),
      locked: planLevel < max ? countLevels(planLevel + 1, max) : 0,
    };
  }, [pending, max, safeStartLevel]);

  return (
    <>
      {showPrompt ? (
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

      {/* 2026-08-26: "어떻게 시작할까요?" 3갈래 선택(모드)을 없앴다. 한 번 고르면 되돌릴 수
          없고 결과도 예측이 안 됐다. 이제 모든 학급이 순차 학습이고, 교사가 언제든 바꿀 수
          있는 손잡이 둘만 남긴다 — 학습 시작 단계, 그리고 나침반 잠금 여부. */}
      <section className="telc-onboarding is-active">
        <div className="telc-onboarding-copy">
          <span>감정 학습 운영 중</span>
          <h3>우리 반은 {level}단계를 운영하고 있어요</h3>
          <p>
            학생은 {safeStartLevel}단계부터 한 단계씩 차례로 배웁니다.
            못 마친 단계가 있으면 다음 단계를 열어도 자기 단계부터 이어서 배워요.
          </p>
        </div>
        <div className="telc-onboarding-badge"><i className="bx bx-check" aria-hidden="true" /> {level}단계 운영 중</div>
      </section>

      <section className="telc-curriculum">
        <div className="telc-curriculum-head">
          <strong>단계 설정</strong>
          <small>학생이 <b>어디서부터</b> <b>어디까지</b> 배울지, 여기 두 곳에서 정합니다.</small>
        </div>

        <div className="telc-knobs">
          <div className="telc-knob">
            <div className="telc-knob-head">
              <span className="telc-knob-order" aria-hidden="true">1</span>
              <span className="telc-curriculum-copy">
                <strong>학습 시작 단계</strong>
                <small>여기서부터 배웁니다. 아래 단계는 이미 아는 것으로 보고 넘어가요.</small>
              </span>
            </div>
            <div className="telc-curriculum-stepper">
              <button
                type="button"
                className="btn btn-secondary"
                aria-label="시작 단계 낮추기"
                disabled={curriculumSaving || safeStartLevel <= 1}
                onClick={() => onCurriculumChange?.({ startLevel: safeStartLevel - 1, lockCompass })}
              >
                <i className="bx bx-minus" aria-hidden="true" />
              </button>
              <span className="telc-curriculum-value">
                {safeStartLevel}단계
                <small>{startLevelWordCount}개 단어부터</small>
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                aria-label="시작 단계 높이기"
                disabled={curriculumSaving || safeStartLevel >= level}
                onClick={() => onCurriculumChange?.({ startLevel: safeStartLevel + 1, lockCompass })}
              >
                <i className="bx bx-plus" aria-hidden="true" />
              </button>
            </div>
            <p className="telc-knob-foot">누르면 바로 저장돼요. 학급 단계보다 높게는 못 올립니다.</p>
          </div>

          {/* 학급 단계 조절을 카드 밖 맨 아래 줄에 두었더니 "설정하는 곳"으로 안 보였다
              (2026-08-27 피드백). 시작 단계와 같은 카드·같은 스테퍼 모양으로 나란히 둔다. */}
          <div className={`telc-knob${dirty ? ' is-dirty' : ''}`}>
            <div className="telc-knob-head">
              <span className="telc-knob-order" aria-hidden="true">2</span>
              <span className="telc-curriculum-copy">
                <strong>우리 반 학습 단계</strong>
                <small>여기까지 열립니다. 학생은 시작 단계부터 한 단계씩 여기까지 배워요.</small>
              </span>
            </div>
            <div className="telc-controls">
              <button className="btn btn-secondary" type="button" onClick={() => setPending((p) => Math.max(1, p - 1))} disabled={pending <= 1}>
                내리기
              </button>
              <div className="telc-level">
                {dirty
                  ? <>현재 {level}단계 → <strong className="telc-level-pending">{pending}단계</strong> · 감정 {emotions.length}개</>
                  : <>현재 {level}단계 · 감정 {emotions.length}개</>}
              </div>
              <button className="btn btn-primary" type="button" onClick={() => setPending((p) => Math.min(max, p + 1))} disabled={pending >= max}>
                올리기
              </button>
            </div>
            {dirty ? (
              <div className="telc-save-actions">
                <button className="btn btn-primary telc-save" type="button" onClick={() => onAdjust?.(pending - level)}>
                  저장
                </button>
                <button className="btn btn-secondary" type="button" onClick={() => setPending(level)}>
                  취소
                </button>
              </div>
            ) : (
              <p className="telc-knob-foot">바꾼 뒤 <b>저장</b>을 눌러야 학생 화면에 적용돼요.</p>
            )}
          </div>
        </div>

        <div className="telc-plan">
          <strong className="telc-plan-title">
            {dirty ? '저장하면 이렇게 됩니다' : '지금 설정은 이렇게 됩니다'}
          </strong>
          <ul>
            {plan.start > 1 ? (
              <li className="is-skip">
                <span className="telc-plan-tag">건너뜀</span>
                <span>
                  <strong>1~{plan.start - 1}단계</strong> 단어 {plan.skipped}개는 <strong>배우지 않습니다</strong>.
                  이미 아는 것으로 보고 넘어가며, 나중에 따로 보충되지 않아요.
                </span>
              </li>
            ) : null}
            <li className="is-learn">
              <span className="telc-plan-tag">배움</span>
              <span>
                {plan.start === plan.level
                  ? <><strong>{plan.level}단계</strong> 단어 {plan.learning}개를 배웁니다.</>
                  : <><strong>{plan.start}단계부터 {plan.level}단계까지</strong> 단어 {plan.learning}개를 한 단계씩 차례로 배웁니다.</>}
                {' '}한 단계를 다 배워야 다음 단계가 열려요.
              </span>
            </li>
            {plan.locked > 0 ? (
              <li className="is-locked">
                <span className="telc-plan-tag">잠김</span>
                <span>
                  <strong>{plan.level + 1}~{max}단계</strong> 단어 {plan.locked}개는 아직 열리지 않았습니다.
                  학급 단계를 올리면 학생들이 이어서 배웁니다.
                </span>
              </li>
            ) : null}
          </ul>
        </div>

        <label className="telc-curriculum-row telc-curriculum-toggle">
          <input
            type="checkbox"
            checked={lockCompass}
            disabled={curriculumSaving}
            onChange={(event) => onCurriculumChange?.({ startLevel: safeStartLevel, lockCompass: event.target.checked })}
          />
          <span className="telc-curriculum-copy">
            <strong>학습을 마쳐야 감정 나침반 사용</strong>
            <small>
              켜면 {safeStartLevel}단계 학습을 마친 학생부터 감정 기록이 열립니다.
              끄면 모두 바로 쓸 수 있어요. 언제든 다시 바꿀 수 있습니다.
            </small>
          </span>
        </label>
      </section>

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
                      {/* 이름만 있으면 "6/7까지 온 학생"과 "아직 시작도 안 한 학생"이 똑같아
                          보인다. 단어 진도를 알 수 있으면 함께 적는다(2026-08-26). */}
                      {entry.pendingStudents.map((s) => (
                        s.wordTotal
                          ? `${s.number}번 ${s.name} (${s.learnedCount}/${s.wordTotal})`
                          : `${s.number}번 ${s.name}`
                      )).join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="telc-progress-note">
                괄호 안은 그 단계에서 배운 단어 수입니다. 단어를 다 배워야 단계 완료로 잡히고,
                학생 화면의 “감정 단어 배우기”도 같은 기준으로 완료 표시가 됩니다.
              </p>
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
      ) : progressSummary ? (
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

      {next.length ? (
        <div className="form-hint telc-hint">
          다음 단계에서 새로 배울 감정: {next.map((emotion) => emotion.name).join(', ')}
        </div>
      ) : (
        <div className="form-hint telc-hint">
          최고 단계예요. 모든 감정을 사용할 수 있어요.
        </div>
      )}

      {progressSummary ? (
        <div className="form-hint telc-hint">
          이번 단계 학습 완료: <strong>{progressSummary.completed}명</strong>
          {progressSummary.names?.length ? ` (${progressSummary.names.join(', ')})` : ''}
        </div>
      ) : null}
    </>
  );
}
