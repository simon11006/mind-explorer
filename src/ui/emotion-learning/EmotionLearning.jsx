// 감정 학습하기 — 초등학생용 마음 탐정 미션.
// 실제 생활 장면에서 몸의 단서, 감정 이름, 안전한 표현 방법을 차례로 찾아본 뒤
// 감정 나침반에서 바로 사용한다. 정답 암기보다 이유를 이해하고 표현하는 데 초점을 둔다.
//
// classic(app-classic.js)이 넘기는 props 계약 유지: { grade, level, completedLevel, student, onSaveProgress }.
// level은 effective-level 래퍼를 거친 값(학급 레벨과 학생 통과 레벨의 최대)이다.
import React, { useEffect, useMemo, useState } from 'react';
import {
  MAX_LEVEL,
  emotionsForLevel,
  emotionsAtLevel,
  nextLevelEmotions,
  getDefaultLevel,
} from '../../data/emotion-catalog.js';
import { EMOTION_CURRICULUM_MODES } from '../../data/class-settings.js';
import { getEmotionContent } from '../../data/emotion-content.js';
import { buildEmotionMission } from '../../data/emotion-mission.js';
import {
  normalizeWordMap,
  wordsLearnedOn,
  nextWordToLearn,
} from '../../data/emotion-word-progress.js';
import {
  fetchStudentWordProgress,
  saveLearnedWord,
} from '../../data/emotion-word-progress-repository.js';
import { db, doc, getDoc, setDoc } from '../../app/firebase.js';
import { XP_RULES } from '../../data/student-xp.js';
import { EmotionImage } from '../emotion-image/EmotionImage.jsx';
import './emotion-learning.css';

const fsDeps = { db, doc, getDoc, setDoc };

function todayYmd() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function defaultLoadWords(student) {
  return fetchStudentWordProgress(student, fsDeps);
}

function defaultSaveWord({ student, emotionName, ymd }) {
  return saveLearnedWord({ student, emotionName, ymd }, fsDeps);
}

function defaultOpenCompass() {
  if (typeof window !== 'undefined' && typeof window.openModule === 'function') {
    window.openModule('emotion');
  }
}

function WordCard({ emotion, retry }) {
  const content = getEmotionContent(emotion.name);
  return (
    <div className="el-card el-card-hero" style={{ '--el-accent': emotion.color }}>
      {retry ? <div className="el-retry-note">카드를 다시 읽고 한 번 더 도전해요 💪</div> : null}
      <div className="el-card-top">
        <EmotionImage emotion={emotion} className="el-emoji el-emotion-image" />
        <span className="el-name">{emotion.name}</span>
      </div>
      {emotion.coreOf && <div className="el-anchor">‘{emotion.coreOf}’와 비슷한 마음</div>}
      {content?.meaning && <p className="el-meaning">{content.meaning}</p>}
      {content?.examples?.length > 0 && (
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

function MissionProgress({ step }) {
  const labels = ['사건', '단서', '감정', '행동'];
  return (
    <ol className="el-mission-progress" aria-label={`마음 탐정 미션 ${step + 1}단계`}>
      {labels.map((label, index) => (
        <li key={label} className={index < step ? 'is-done' : index === step ? 'is-now' : ''}>
          <span>{index < step ? '✓' : index + 1}</span>{label}
        </li>
      ))}
    </ol>
  );
}

function MissionStoryPanel({ mission, compact = false }) {
  return (
    <section className={`el-story-scene${compact ? ' is-compact' : ''}`} style={{ '--el-accent': mission.emotion.color }}>
      {mission.scene ? (
        <div
          className="el-scene-illustration"
          style={mission.scene.style}
          role="img"
          aria-label={`${mission.story.join(' ')} 상황 그림`}
        />
      ) : (
        <div className="el-scene-character">
          <EmotionImage emotion={mission.emotion} className="el-scene-image" alt={`${mission.character}이의 표정`} />
          <strong>{mission.character}</strong>
        </div>
      )}
      <div className="el-scene-dialogue">
        <div className="el-scene-setting"><span>{mission.settingIcon}</span>{mission.setting}</div>
        <small>{compact ? '사건 다시 보기' : `${mission.character}이에게 이런 일이 있었어요.`}</small>
        <div className="el-story-lines">
          {mission.story.map((line) => <p key={line}>{line}</p>)}
        </div>
        {!compact ? <span>{mission.thought}</span> : null}
      </div>
    </section>
  );
}

export function EmotionLearning({
  grade,
  level,
  completedLevel,
  student,
  onSaveProgress = (data) => (typeof window !== 'undefined' && typeof window.saveEmotionLearningProgress === 'function' && window.saveEmotionLearningProgress(data)),
  loadWords = defaultLoadWords,
  saveWord = defaultSaveWord,
  onOpenCompass = defaultOpenCompass,
}) {
  const curriculumMode = level?.curriculumMode || EMOTION_CURRICULUM_MODES.LEGACY;
  const guidedCurriculum = curriculumMode === EMOTION_CURRICULUM_MODES.PREPARING
    || curriculumMode === EMOTION_CURRICULUM_MODES.ACTIVE;
  const baseLevel = Number.isFinite(parseInt(level, 10)) ? parseInt(level, 10) : getDefaultLevel(grade);
  // level prop이 이미 effective지만, 래퍼가 없어도 통과 기록으로 스스로 전진하도록 방어적으로 한 번 더.
  const effectiveLevel = Math.min(
    MAX_LEVEL,
    Math.max(baseLevel, Number.isFinite(completedLevel) ? completedLevel + 1 : 1),
  );
  const targetLevel = guidedCurriculum
    ? Math.min(MAX_LEVEL + 1, Number.isFinite(completedLevel)
      ? completedLevel + 1
      : curriculumMode === EMOTION_CURRICULUM_MODES.PREPARING ? 1 : 2)
    : effectiveLevel;
  const waitingForTeacher = curriculumMode === EMOTION_CURRICULUM_MODES.PREPARING
    && Number.isFinite(completedLevel) && completedLevel >= 1;
  const pool = useMemo(
    () => (guidedCurriculum ? emotionsAtLevel(targetLevel) : nextLevelEmotions(effectiveLevel)),
    [guidedCurriculum, targetLevel, effectiveLevel],
  );
  const isMaxed = pool.length === 0;

  const [words, setWords] = useState(null); // null = 로딩
  const [view, setView] = useState('loading');
  const [word, setWord] = useState(null);
  const [picked, setPicked] = useState(null);
  const [justLeveled, setJustLeveled] = useState(false);
  const [learnedWordAvailable, setLearnedWordAvailable] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      let map = {};
      try {
        if (student?.school) map = normalizeWordMap(await loadWords(student));
      } catch (e) {
        console.warn('감정 단어 진도 조회 실패(빈 진도로 진행):', e);
      }
      if (!alive) return;
      setWords(map);
      if (waitingForTeacher) {
        setView('waiting');
        return;
      }
      if (isMaxed) {
        setView('review');
        return;
      }
      const next = nextWordToLearn(pool, map);
      if (next) {
        setWord(next);
        setView('meet');
      } else {
        // 풀은 있는데 전부 배운 상태(통과 기록 저장 전 재진입 등) → 레벨 완료 화면.
        setView('levelup');
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const learnedTodayCount = words ? wordsLearnedOn(words, todayYmd()).length : 0;
  const learnedInPool = words ? pool.filter((e) => e.name in words).length : 0;
  const mission = useMemo(
    () => (word ? buildEmotionMission({ emotion: word, level: targetLevel }) : null),
    [word, targetLevel],
  );

  function moveTo(nextView) {
    setPicked(null);
    setView(nextView);
  }

  async function finishWord(targetWord) {
    const ymd = todayYmd();
    const newWords = { ...(words || {}), [targetWord.name]: ymd };
    setWords(newWords);
    let savedForCompass = false;
    try {
      if (student?.school) {
        await saveWord({ student, emotionName: targetWord.name, ymd });
        savedForCompass = !guidedCurriculum || targetLevel > 1;
      }
    } catch (e) {
      console.error('감정 단어 학습 저장 실패:', e);
    }
    setLearnedWordAvailable(savedForCompass);

    const remaining = nextWordToLearn(pool, newWords);
    if (!remaining) {
      // 이 레벨의 단어를 모두 학습 → 레벨 통과 기록(교사 추적/나침반 해금).
      setJustLeveled(true);
      const progressLevel = guidedCurriculum ? targetLevel : effectiveLevel;
      if (student?.school && !(Number.isFinite(completedLevel) && completedLevel >= progressLevel)) {
        try {
          await onSaveProgress?.({
            school: student.school, grade: student.grade, class: student.class,
            number: student.number, name: student.name,
            level: progressLevel, quizTotal: pool.length, quizCorrect: pool.length,
          });
        } catch (e) {
          console.error('감정 학습 레벨 기록 실패:', e);
        }
      }
      setView('levelup');
    } else {
      setView('learned');
    }
  }

  function pick(option) {
    if (picked !== null) return;
    setPicked(option);
  }

  function nextWord() {
    const next = nextWordToLearn(pool, words);
    if (!next) { setView('levelup'); return; }
    setWord(next);
    setView('meet');
  }

  /* ---------- 화면들 ---------- */

  if (view === 'loading') {
    return (
      <div className="el-root">
        <div className="el-header"><h2 className="el-title">오늘의 감정 단어</h2>
          <p className="el-subtitle">학습 준비 중...</p></div>
      </div>
    );
  }

  if (view === 'meet' && word && mission) {
    return (
      <div className="el-root el-root-mission">
        <div className="el-header">
          <span className="el-mission-kicker">오늘의 마음 탐정 미션</span>
          <h2 className="el-title">{mission.character}이의 마음을 찾아주세요</h2>
          <p className="el-subtitle">
            단어 {pool.length}개 중 {Math.min(learnedInPool + 1, pool.length)}번째
            {learnedTodayCount > 0 ? ` · 오늘 ${learnedTodayCount}개째!` : ''}
          </p>
        </div>
        <MissionProgress step={0} />
        <MissionStoryPanel mission={mission} />
        <p className="el-guide-copy">그림 속 표정과 몸짓을 살펴보고 마음의 단서를 찾아봐요.</p>
        <div className="el-actions">
          <button className="el-quiz-btn" onClick={() => moveTo('clue')}>단서 찾으러 가기</button>
        </div>
      </div>
    );
  }

  if (view === 'clue' && mission) {
    const selected = mission.clueOptions.find((option) => option.text === picked);
    return (
      <div className="el-root el-root-mission">
        <div className="el-header">
          <span className="el-mission-kicker">단서 1</span>
          <h2 className="el-title">표정과 몸짓은 어떤 마음을 보여줄까요?</h2>
        </div>
        <MissionProgress step={1} />
        <MissionStoryPanel mission={mission} compact />
        <div className="el-mission-card">
          <p className="el-mission-prompt">그림에서 {mission.character}이의 마음 단서를 찾아보세요.</p>
          <div className="el-choice-list">
            {mission.clueOptions.map((option) => {
              let cls = 'el-quiz-option';
              if (picked !== null) {
                if (option.correct) cls += ' is-answer';
                else if (option.text === picked) cls += ' is-wrong';
                else cls += ' is-dim';
              }
              return (
                <button key={option.text} className={cls} disabled={picked !== null} onClick={() => pick(option.text)}>{option.text}</button>
              );
            })}
          </div>
          {picked !== null && (
            <div className={`el-feedback${selected?.correct ? ' is-correct' : ''}`}>
              <p className="el-feedback-head">{selected?.correct ? '좋은 단서를 찾았어요!' : '그럴 수도 있어요. 이 장면에서는 이 단서가 더 가까워요.'}</p>
              <p className="el-feedback-body">{mission.clueOptions.find((option) => option.correct)?.text}</p>
              <button className="el-quiz-btn" onClick={() => moveTo('label')}>마음 이름 찾기</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (view === 'label' && mission) {
    const selected = mission.labelOptions.find((option) => option.name === picked);
    const isCorrect = selected?.name === word.name;
    return (
      <div className="el-root el-root-mission">
        <div className="el-header">
          <span className="el-mission-kicker">단서 2</span>
          <h2 className="el-title">이 마음과 가장 가까운 이름은?</h2>
          <p className="el-subtitle">마음에는 여러 이름이 있을 수 있어요. 오늘 사건에 가장 가까운 말을 골라봐요.</p>
        </div>
        <MissionProgress step={2} />
        <MissionStoryPanel mission={mission} compact />
        <div className="el-mission-card">
          <div className="el-label-options">
            {mission.labelOptions.map((option) => (
              <button
                key={option.name}
                className={`el-label-option${picked !== null && option.name === word.name ? ' is-answer' : ''}${picked === option.name && option.name !== word.name ? ' is-wrong' : ''}`}
                disabled={picked !== null}
                onClick={() => pick(option.name)}
              >
                <EmotionImage emotion={option} className="el-label-image" />
                <span>{option.name}</span>
              </button>
            ))}
          </div>
          {picked !== null && (
            <div className={`el-feedback${isCorrect ? ' is-correct' : ''}`}>
              <p className="el-feedback-head">{isCorrect ? `맞아요. ‘${word.name}’에 가까워요!` : `‘${picked}’일 수도 있어요. 오늘은 ‘${word.name}’를 더 알아봐요.`}</p>
              <p className="el-feedback-body"><strong>{word.name}</strong> - {mission.meaning}</p>
              <button className="el-quiz-btn" onClick={() => moveTo('action')}>어떻게 말할지 골라보기</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (view === 'action' && mission) {
    const selected = mission.actionOptions.find((option) => option.text === picked);
    const helpful = mission.actionOptions.find((option) => option.helpful);
    return (
      <div className="el-root el-root-mission">
        <div className="el-header">
          <span className="el-mission-kicker">마지막 단서</span>
          <h2 className="el-title">이 마음을 어떻게 말하면 좋을까요?</h2>
          <p className="el-subtitle">내 마음도 지키고 다른 사람도 다치지 않는 방법을 찾아봐요.</p>
        </div>
        <MissionProgress step={3} />
        <div className="el-mission-card">
          <div className="el-choice-list">
            {mission.actionOptions.map((option) => (
              <button
                key={option.text}
                className={`el-quiz-option${picked !== null && option.helpful ? ' is-answer' : ''}${picked === option.text && !option.helpful ? ' is-wrong' : ''}`}
                disabled={picked !== null}
                onClick={() => pick(option.text)}
              >{option.text}</button>
            ))}
          </div>
          {picked !== null && (
            <div className={`el-feedback${selected?.helpful ? ' is-correct' : ''}`}>
              <p className="el-feedback-head">{selected?.helpful ? '마음을 잘 돌보는 방법이에요!' : '잠깐 멈추고, 이렇게 말해보면 더 좋아요.'}</p>
              {!selected?.helpful ? <p className="el-feedback-body">{helpful?.text}</p> : null}
              <p className="el-skill-tip">탐정의 발견: {mission.skill}</p>
              <button className="el-quiz-btn" onClick={() => finishWord(word)}>미션 완료하기</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (view === 'learned' && word) {
    return (
      <div className="el-root el-root-narrow">
        <div className="el-celebrate">
          <div className="el-celebrate-icon">🌟</div>
          <h2 className="el-title">마음 탐정 미션 성공!</h2>
          <p className="el-subtitle">+{XP_RULES.learnedWord} XP · 오늘 배운 단어 {learnedTodayCount}개</p>
          <div className="el-learned-word" style={{ '--el-accent': word.color }}>
            <EmotionImage emotion={word} className="el-learned-image" />
            <div><small>오늘 찾은 마음</small><strong>{word.name}</strong></div>
          </div>
          {mission ? <blockquote className="el-life-sentence">{mission.sentence}</blockquote> : null}
          <p className="el-cta-copy">
            {learnedWordAvailable
              ? '이 단어가 내 감정 나침반에 추가됐어요. 오늘 비슷한 마음이 생기면 직접 써보세요.'
              : '오늘 비슷한 마음이 생기면 이 문장을 떠올려보세요.'}
          </p>
          <div className="el-actions el-actions-col">
            {learnedWordAvailable ? <button className="el-quiz-btn" onClick={onOpenCompass}>감정 나침반에서 써보기</button> : null}
            <button className="el-quiz-btn el-quiz-btn--ghost" onClick={nextWord}>새 사건 맡기</button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'levelup') {
    const unlockedLevel = guidedCurriculum ? targetLevel : Math.min(effectiveLevel + 1, MAX_LEVEL);
    return (
      <div className="el-root el-root-narrow">
        <div className="el-celebrate">
          <div className="el-celebrate-icon">🏆</div>
          <h2 className="el-title">레벨 {unlockedLevel} 단어를 모두 배웠어요!</h2>
          {justLeveled && <p className="el-subtitle">감정 단어 {pool.length}개 완성 · 보너스 +{XP_RULES.learningLevelPassed} XP</p>}
          <p className="el-cta-copy">
            {curriculumMode === EMOTION_CURRICULUM_MODES.PREPARING
              ? '선생님이 학급의 1단계를 시작하면 감정 나침반이 열려요.'
              : '이제 감정 나침반에서 이 단어들을 고를 수 있어요.'}
          </p>
          <div className="el-actions el-actions-col">
            {curriculumMode === EMOTION_CURRICULUM_MODES.PREPARING
              ? null
              : <button className="el-quiz-btn" onClick={onOpenCompass}>🧭 나침반에서 새 단어 써보기</button>}
          </div>
        </div>
      </div>
    );
  }

  if (view === 'waiting') {
    return (
      <div className="el-root el-root-narrow">
        <div className="el-celebrate">
          <div className="el-celebrate-icon">🌱</div>
          <h2 className="el-title">1단계 준비를 모두 마쳤어요!</h2>
          <p className="el-cta-copy">선생님이 우리 반의 1단계를 시작하면 감정 나침반을 사용할 수 있어요.</p>
          <div className="el-waiting-note">기본 감정 10개 학습 완료</div>
        </div>
      </div>
    );
  }

  // review: 최고 레벨까지 모두 배운 상태 — 카드 복습 + CTA.
  const all = emotionsForLevel(MAX_LEVEL);
  const byCat = { positive: [], neutral: [], negative: [] };
  all.forEach((e) => { (byCat[e.category] || byCat.neutral).push(e); });
  const CATEGORY_LABEL = { positive: '기분 좋은 감정', neutral: '이런저런 감정', negative: '힘든 감정' };
  return (
    <div className="el-root">
      <div className="el-header">
        <h2 className="el-title">감정 단어 사전</h2>
        <p className="el-subtitle">모든 단어를 다 배웠어요! 다시 살펴보며 마음을 더 잘 표현해봐요.</p>
        <div className="el-actions">
          <button className="el-quiz-btn" onClick={onOpenCompass}>🧭 오늘 기분 기록하러 가기</button>
        </div>
      </div>
      {['positive', 'neutral', 'negative'].map((cat) => (
        byCat[cat].length > 0 && (
          <div key={cat}>
            <div className="el-section-title">{CATEGORY_LABEL[cat]}</div>
            <div className="el-grid">{byCat[cat].map((e) => <WordCard key={e.name} emotion={e} />)}</div>
          </div>
        )
      ))}
    </div>
  );
}
