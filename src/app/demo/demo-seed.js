/*
 * 처인초등학교 4학년 2반을 배경으로 새로 지은 가상 학급(실제 재학생 자료 아님).
 *
 * 원칙
 *  - 실제 아이들의 데이터는 한 줄도 쓰지 않는다. 이름·문장은 모두 새로 지었고, 운영 DB에서는
 *    필드 이름과 타입(스키마)만 참고했다.
 *  - 날짜는 항상 '오늘'을 기준으로 만든다 → 언제 체험해도 최근 5주 기록처럼 보인다.
 *    달 단위로 보는 화면(교우관계·성장 추이)은 '이번 달'이 기준이 되게 맞춘다 — 이번 달 검사,
 *    견줄 지난달 순위, 학년 초(3월) 기준 자료를 함께 넣는다.
 *  - 고정 시드 난수라 같은 날 체험하면 같은 학급이 나온다.
 *  - 점수·관계 유형·해석 문구는 앱의 실제 함수로 계산해 화면과 모순이 없게 한다.
 *  - 학급에 이야기가 있다: 요즘 외로워하는 은우(9번), 서로 부딪히는 하은(14번)·예준(11번),
 *    시험을 걱정하는 지아(6번). 교사가 대시보드에서 무엇을 발견할 수 있는지 보여주기 위함이다.
 */
import { EMOTION_CATALOG } from '../../data/emotion-catalog.js';
import { PERSONALITY_ITEMS_V2 } from '../../data/personality-questions-bank.js';
import {
  computeBig5Scores,
  generatePersonalityAnalysisFallback,
  generateImprovedTraitDescriptionsFallback,
} from '../../data/personality-scoring.js';
import { RELATIONSHIP_QUESTIONS } from '../../data/relationship-questions-bank.js';
import { analyzeRelationshipStyle, getRelationshipStyleData } from '../../data/relationship-style-analysis.js';
import { buildDefaultAnalysisResult } from '../../data/relationship-analysis-fallback.js';
import { KFD_FIXED_QUESTIONS, KFD_FALLBACK_AI_QUESTIONS } from '../../data/kfd-prompts.js';
import { classSettingsDocId } from '../../data/class-settings.js';
import { buildDemoTeacherReports } from './demo-reports.js';
import { DEMO_COMPLETED_STUDENTS, demoDrawingUrl, demoFamilyScene } from './demo-drawings.js';
import { buildDemoPitr } from './demo-pitr.js';
import { applyRealDemoReports } from './demo-real-reports.js';

export const DEMO_SCHOOL = '처인초등학교';
export const DEMO_GRADE = '4';
export const DEMO_CLASS = '2';
export const DEMO_TEACHER = { id: 'demo', password: 'demo', name: '김하늘' };
export const DEMO_STUDENT_NUMBER = 2;
export const DEMO_STUDENT_PASSWORD = '1234';

const STUDENT_ID_PREFIX = `${DEMO_SCHOOL}_${DEMO_GRADE}_${DEMO_CLASS}_`;

// ── 난수·날짜 ────────────────────────────────────────────────────────────
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KST = 9 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

function kstKey(ms) { return new Date(ms + KST).toISOString().slice(0, 10); }
function kstMonth(ms) { return kstKey(ms).slice(0, 7); }
// 한국 날짜 key의 hh:mm 시각 → 실제 순간(ms)
function kstAt(key, hh, mm) { return Date.parse(`${key}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+09:00`); }
function weekdayOfKey(key) { return new Date(`${key}T00:00:00Z`).getUTCDay(); }
// 학년이 시작한 달(3월). 1~2월에는 지난해 3월이다.
function schoolYearStartMonth(nowMs) {
  const [year, month] = kstMonth(nowMs).split('-').map(Number);
  return `${month >= 3 ? year : year - 1}-03`;
}

// 분기(3~5·6~8·9~11·12~2월)의 첫날. 교사 '검사 결과' 탭은 이번 분기에 본 검사만 보여 준다.
function quarterStartMs(nowMs) {
  const [year, month] = kstMonth(nowMs).split('-').map(Number);
  const startMonth = month <= 2 ? 12 : month - (month % 3);
  return Date.parse(`${month <= 2 ? year - 1 : year}-${String(startMonth).padStart(2, '0')}-01T00:00:00+09:00`);
}
// '며칠 전'에 본 검사가 지난 분기로 넘어가면(분기가 바뀐 뒤 3주쯤) 검사 결과 탭이 비어 보인다.
// 그런 검사는 이번 분기 첫날~지금 사이로 당긴다.
function withinThisQuarter(takenMs, nowMs) {
  const start = quarterStartMs(nowMs);
  if (takenMs >= start) return takenMs;
  return start + ((start - takenMs) % Math.max(nowMs - start, 1));
}

// ── 학생 ────────────────────────────────────────────────────────────────
const STUDENTS = [
  [1, '김민준', '남', 'athlete', 'blue', '상'],
  [2, '이서연', '여', 'artist', 'pink', '중상'],
  [3, '박도윤', '남', 'scientist', 'green', '중'],
  [4, '최하윤', '여', 'musician', 'purple', '상'],
  [5, '정시우', '남', 'gamer', 'orange', '중'],
  [6, '강지아', '여', 'doctor', 'mint', '중상'],
  [7, '조하준', '남', 'explorer', 'blue', '중'],
  [8, '윤서아', '여', 'cat', 'pink', '중'],
  [9, '장은우', '남', 'bear', 'mint', '중하'],
  [10, '임지우', '여', 'astronaut', 'purple', '중상'],
  [11, '한예준', '남', 'ninja', 'red', '중'],
  [12, '오수아', '여', 'chef', 'orange', '중'],
  [13, '서지호', '남', 'police', 'green', '중하'],
  [14, '신하은', '여', 'wizard', 'red', '중'],
  [15, '권유찬', '남', 'dog', 'blue', '중상'],
  [16, '황채원', '여', 'artist', 'mint', '상'],
  [17, '안건우', '남', 'gamer', 'green', '하'],
  [18, '송다은', '여', 'teacher', 'purple', '중'],
  [19, '전로운', '남', 'explorer', 'orange', '중'],
  [20, '홍나윤', '여', 'musician', 'pink', '중상'],
].map(([number, name, gender, avatar, theme, learningLevel]) => ({ number, name, gender, avatar, theme, learningLevel }));

const docIdOf = (n) => `demo-s${String(n).padStart(2, '0')}`;
const studentIdOf = (n) => `${STUDENT_ID_PREFIX}${n}`;
const nameOf = (n) => STUDENTS[n - 1].name;
const scope = { school: DEMO_SCHOOL, grade: DEMO_GRADE, class: DEMO_CLASS };

// ── 감정 ────────────────────────────────────────────────────────────────
const EMOTIONS_BY_FAMILY = {};
for (const e of EMOTION_CATALOG) {
  if (e.unlockLevel <= 4) (EMOTIONS_BY_FAMILY[e.family] ||= []).push(e);
}
const CATEGORY_OF = Object.fromEntries(EMOTION_CATALOG.map((e) => [e.name, e.category]));

const REASONS = {
  joy: [
    '체육 시간에 피구를 했는데 우리 팀이 이겼어요!', '쉬는 시간에 친구들이랑 보드게임을 했어요.',
    '받아쓰기에서 하나도 안 틀렸어요.', '주말에 가족이랑 캠핑을 가기로 했어요.',
    '급식에 제가 제일 좋아하는 떡볶이가 나왔어요.', '미술 시간에 그린 그림을 선생님이 칭찬해 주셨어요.',
    '짝꿍이 저한테 사탕을 나눠 줬어요.', '오늘 방과 후에 친구 생일 파티가 있어요.',
    '과학 실험에서 화산이 진짜로 터졌어요!', '어제 동생이랑 레고로 큰 성을 만들었어요.',
  ],
  calm: [
    '아침에 일찍 와서 조용히 책을 읽었어요.', '비가 와서 교실이 조용하고 좋아요.',
    '숙제를 어제 다 끝내서 마음이 편해요.', '엄마가 싸 주신 간식을 먹어서 든든해요.',
    '친구랑 운동장 벤치에 앉아서 이야기했어요.', '어제 푹 자서 컨디션이 좋아요.',
    '음악 시간에 리코더를 연주하니까 마음이 차분해졌어요.', '오늘은 특별한 일 없이 평화로운 하루예요.',
  ],
  sad: [
    '키우던 금붕어가 아파서 걱정되고 슬퍼요.', '할머니 댁에 못 가게 돼서 속상해요.',
    '아끼던 지우개를 잃어버렸어요.', '친구가 약속을 잊어버려서 서운했어요.',
    '달리기에서 넘어져서 꼴찌를 했어요.', '어제 엄마한테 혼나서 아직 마음이 안 좋아요.',
  ],
  anger: [
    '동생이 제 색연필을 허락 없이 부러뜨렸어요.', '모둠 활동에서 제 의견을 아무도 안 들어줬어요.',
    '줄 서는데 누가 새치기를 했어요.', '게임에서 억울하게 졌어요.',
    '숙제를 했는데 집에 두고 와서 짜증나요.', '월요일인데 해야 할 게 너무 많아요.',
  ],
  worry: [
    '내일 수학 단원평가가 있어서 걱정돼요.', '발표 순서가 다가와서 떨려요.',
    '엄마가 아프셔서 걱정돼요.', '새로 배우는 줄넘기가 잘 안 될까 봐 불안해요.',
    '친구랑 싸운 게 아직 안 풀려서 조마조마해요.', '학원 시험 결과가 나올까 봐 긴장돼요.',
  ],
  neutral: [
    '어제 늦게 자서 좀 피곤해요.', '새로 배운 과학 실험이 궁금해요.',
    '비가 올지 안 올지 궁금해요.', '쉬는 시간이 조금 지루했어요.',
    '오늘 뭘 해야 할지 고민돼요.', '그냥 평소랑 비슷한 하루예요.',
  ],
};

// 학생별 감정 성향(가족별 가중치). 특별한 학생은 아래 스토리에서 덮어쓴다.
const DEFAULT_WEIGHTS = { joy: 40, calm: 30, neutral: 14, worry: 6, sad: 5, anger: 5 };
// 감정 분석의 '우선 확인' 판정: 최근 2주 강도 4 이상 불편 감정 2회 이상.
const PROFILE_WEIGHTS = {
  1: { joy: 48, calm: 22, neutral: 12, worry: 6, sad: 4, anger: 8 },
  4: { joy: 46, calm: 28, neutral: 12, worry: 6, sad: 4, anger: 4 },
  6: { joy: 22, calm: 18, neutral: 12, worry: 36, sad: 7, anger: 5 },
  11: { joy: 26, calm: 16, neutral: 14, worry: 8, sad: 8, anger: 28 },
  14: { joy: 22, calm: 14, neutral: 14, worry: 10, sad: 12, anger: 28 },
  16: { joy: 30, calm: 40, neutral: 14, worry: 8, sad: 4, anger: 4 },
  // 건우는 기록이 들쭉날쭉한 학생('변화 관찰'). 기록이 적어 비율이 쉽게 튀므로 성향은 무난하게 둔다.
  17: { joy: 34, calm: 28, neutral: 22, worry: 6, sad: 5, anger: 5 },
};

function pickWeighted(rand, weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (const [k, w] of Object.entries(weights)) { r -= w; if (r <= 0) return k; }
  return Object.keys(weights)[0];
}

function pick(rand, list) { return list[Math.floor(rand() * list.length)]; }

function emotionRecord(n, key, ms, emotion, intensity, reason) {
  return {
    ...scope,
    studentNumber: n,
    studentName: nameOf(n),
    emotion,
    category: CATEGORY_OF[emotion] || 'neutral',
    intensity: String(intensity),
    reason,
    date: key,
    dateTime: new Date(ms).toISOString(),
  };
}

// 이야기의 주인공들이 최근 등교일에 남긴 기록. 우연(난수)에 맡기면 시드를 조금만 바꿔도
// 교사 화면에서 사라지므로 날짜별로 고정한다. 0 = 오늘, -1 = 직전 등교일 …
const STORIES = {
  // 은우: 점점 외로워지다 오늘 강도 5(긴급 알림).
  9: {
    [-4]: ['외로워', 3, '쉬는 시간에 같이 놀 친구가 없었어요.'],
    [-3]: ['슬퍼', 3, '점심시간에 혼자 앉아서 밥을 먹었어요.'],
    [-2]: ['외로워', 4, '모둠을 정할 때 저만 남았어요.'],
    [-1]: ['속상해', 4, '친구들이 저 빼고 놀자고 하는 걸 들었어요.'],
    0: ['외로워', 5, '요즘 학교에 오면 아무도 저랑 이야기를 안 해요. 혼자인 것 같아요.'],
  },
  // 지아: 다가오는 수학 단원평가 걱정.
  6: {
    [-3]: ['걱정돼', 4, '수학 문제집을 풀다가 모르는 게 너무 많아서 걱정돼요.'],
    0: ['걱정돼', 4, '다음 주 수학 단원평가 때문에 밤에 잠이 잘 안 와요.'],
  },
  // 예준 ↔ 하은: 같은 모둠에서 부딪히는 중(서로 맞물리는 사건).
  11: {
    [-4]: ['짜증나', 4, '하은이가 제가 말할 때마다 끼어들어요.'],
    [-1]: ['화가 나', 4, '모둠 활동에서 하은이랑 또 싸웠어요.'],
  },
  14: {
    [-2]: ['억울해', 4, '예준이가 먼저 놀렸는데 저만 혼났어요.'],
    0: ['화가 나', 4, '모둠 활동에서 예준이가 제가 만든 걸 망가뜨렸어요.'],
  },
};

function buildEmotions(rand, todayKey, nowMs) {
  const docs = {};
  let seq = 0;
  const keys = [];
  for (let d = EMOTION_WINDOW_DAYS; d >= 0; d--) {
    const key = kstKey(nowMs - d * DAY);
    const wd = weekdayOfKey(key);
    if (d !== 0 && (wd === 0 || wd === 6)) continue; // 주말은 기록 없음(오늘은 요일과 무관하게 채운다)
    keys.push(key);
  }
  const storyOffset = new Map(keys.map((key, i) => [key, i - (keys.length - 1)]));
  // 오늘 아직 기록하지 않은 학생. 체험 학생(2번 서연)도 비워 둔다 — 체험자가 직접 오늘 감정을
  // 기록하고, 선생님 화면으로 바꿨을 때 그 기록이 더해지는 걸 볼 수 있게.
  const notYetToday = new Set([DEMO_STUDENT_NUMBER, 5, 12, 13, 17, 20]);

  for (const key of keys) {
    const isToday = key === todayKey;
    for (const s of STUDENTS) {
      const n = s.number;
      if (isToday && notYetToday.has(n)) continue;
      const story = STORIES[n]?.[storyOffset.get(key)];
      const participation = n === 17 ? 0.6 : n === 13 ? 0.75 : 0.9;
      if (!story && !isToday && rand() > participation) continue;

      let hh = 8 + Math.floor(rand() * 2);
      let mm = Math.floor(rand() * 60);
      let ms = kstAt(key, hh, mm);
      if (isToday && ms > nowMs) ms = nowMs - Math.floor(rand() * 90 + 5) * 60 * 1000;

      let emotion; let intensity; let reason;
      if (story) {
        [emotion, intensity, reason] = story;
      } else {
        const family = pickWeighted(rand, PROFILE_WEIGHTS[n] || DEFAULT_WEIGHTS);
        emotion = pick(rand, EMOTIONS_BY_FAMILY[family]).name;
        const positive = family === 'joy' || family === 'calm';
        // 부정 감정의 강도 4 이상은 위 이야기에서만 나온다 → '우선 확인'에 주인공만 뜬다.
        intensity = positive ? 2 + Math.floor(rand() * 4) : 2 + Math.floor(rand() * 2);
        reason = pick(rand, REASONS[family]);
      }
      seq += 1;
      docs[`demo-emo-${String(seq).padStart(4, '0')}`] = emotionRecord(n, key, ms, emotion, intensity, reason);
    }
  }
  return docs;
}

// 학년 초(3월) 감정 기록. '성장 추이 분석'은 기본으로 학년 초와 이번 달을 견주는데, 최근 5주
// 기록만 있으면 사전 집단이 0명이라 "분석 불가"만 보인다. 새 학급에 적응하던 때라 지금보다
// 걱정·어색함이 조금 많다. 난수는 따로 써서 기존 가상 기록(최근 5주)이 달라지지 않게 한다.
const EMOTION_WINDOW_DAYS = 34;
const SCHOOL_START_SHIFT = { joy: 0.7, calm: 0.8, neutral: 1.3, worry: 2.2, sad: 1.5, anger: 1 };

function buildSchoolStartEmotions(seed, nowMs) {
  const docs = {};
  const rand = mulberry32(seed + 303);
  const month = schoolYearStartMonth(nowMs);
  const windowStartKey = kstKey(nowMs - EMOTION_WINDOW_DAYS * DAY);
  let seq = 0;
  for (let day = 2; day <= 31; day += 1) {
    const key = `${month}-${String(day).padStart(2, '0')}`;
    if (key >= windowStartKey) break; // 최근 5주 기록과 겹치지 않게(3~4월에 체험할 때)
    const wd = weekdayOfKey(key);
    if (wd === 0 || wd === 6) continue;
    for (const s of STUDENTS) {
      const n = s.number;
      if (rand() > (n === 17 ? 0.5 : 0.8)) continue;
      const base = PROFILE_WEIGHTS[n] || DEFAULT_WEIGHTS;
      const weights = Object.fromEntries(Object.entries(base).map(([family, w]) => [family, w * SCHOOL_START_SHIFT[family]]));
      const family = pickWeighted(rand, weights);
      const emotion = pick(rand, EMOTIONS_BY_FAMILY[family]).name;
      const positive = family === 'joy' || family === 'calm';
      const intensity = positive ? 2 + Math.floor(rand() * 4) : 2 + Math.floor(rand() * 2);
      const reason = pick(rand, REASONS[family]);
      const ms = kstAt(key, 8 + Math.floor(rand() * 2), Math.floor(rand() * 60));
      seq += 1;
      docs[`demo-emo-start-${String(seq).padStart(4, '0')}`] = emotionRecord(n, key, ms, emotion, intensity, reason);
    }
  }
  return docs;
}

// ── 성격돋보기(BFI-2 60문항) ───────────────────────────────────────────
// 목표 성향(1~5)에서 답안을 만들고 점수는 앱의 채점 함수로 계산한다 → 교사 보고서의
// 하위요인 재계산과도 모순이 없다.
const PERSONALITY_TARGETS = {
  1: { extraversion: 4.4, agreeableness: 3.9, conscientiousness: 3.4, neuroticism: 2.1, openness: 3.8 },
  2: { extraversion: 3.6, agreeableness: 4.3, conscientiousness: 3.9, neuroticism: 2.6, openness: 4.4 },
  3: { extraversion: 2.8, agreeableness: 3.7, conscientiousness: 3.8, neuroticism: 2.5, openness: 4.3 },
  4: { extraversion: 4.2, agreeableness: 4.4, conscientiousness: 4.1, neuroticism: 2.0, openness: 3.9 },
  5: { extraversion: 4.5, agreeableness: 3.2, conscientiousness: 2.9, neuroticism: 2.9, openness: 4.6 },
  6: { extraversion: 2.9, agreeableness: 4.1, conscientiousness: 4.3, neuroticism: 3.9, openness: 3.5 },
  7: { extraversion: 4.6, agreeableness: 3.6, conscientiousness: 3.0, neuroticism: 2.4, openness: 3.6 },
  8: { extraversion: 3.2, agreeableness: 4.2, conscientiousness: 3.6, neuroticism: 2.8, openness: 3.7 },
  9: { extraversion: 2.1, agreeableness: 3.8, conscientiousness: 3.3, neuroticism: 3.8, openness: 3.6 },
  10: { extraversion: 3.4, agreeableness: 4.1, conscientiousness: 4.7, neuroticism: 2.1, openness: 3.8 },
  11: { extraversion: 4.1, agreeableness: 2.7, conscientiousness: 2.8, neuroticism: 3.4, openness: 3.3 },
  12: { extraversion: 3.1, agreeableness: 3.8, conscientiousness: 3.5, neuroticism: 2.7, openness: 3.1 },
  14: { extraversion: 3.8, agreeableness: 2.8, conscientiousness: 3.2, neuroticism: 3.6, openness: 3.9 },
  15: { extraversion: 3.9, agreeableness: 3.6, conscientiousness: 4.5, neuroticism: 2.6, openness: 4.7 },
  16: { extraversion: 2.7, agreeableness: 4.5, conscientiousness: 4.4, neuroticism: 2.1, openness: 4.1 },
  18: { extraversion: 3.3, agreeableness: 4.0, conscientiousness: 3.4, neuroticism: 2.9, openness: 3.8 },
};

function clamp15(v) { return Math.max(1, Math.min(5, Math.round(v))); }

function buildPersonality(rand, nowMs) {
  const docs = {};
  const items = PERSONALITY_ITEMS_V2;
  for (const [nStr, target] of Object.entries(PERSONALITY_TARGETS)) {
    const n = Number(nStr);
    const answers = items.map((item) => {
      const desired = clamp15(target[item.dimension] + (rand() - 0.5) * 1.6);
      return item.reverse ? 6 - desired : desired;
    });
    const scores = computeBig5Scores(items, answers);
    const rounded = Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, Math.round(v * 100) / 100]));
    const taken = withinThisQuarter(nowMs - (10 + Math.floor(rand() * 12)) * DAY, nowMs);
    docs[`demo-per-${String(n).padStart(2, '0')}`] = {
      ...scope,
      studentNumber: n,
      name: nameOf(n),
      answers,
      scores: rounded,
      analysis: generatePersonalityAnalysisFallback(rounded),
      aiResults: {
        comprehensiveAnalysis: generatePersonalityAnalysisFallback(rounded),
        traitDescriptions: generateImprovedTraitDescriptionsFallback(rounded),
        friendAdvice: '나와 성향이 다른 친구에게도 먼저 말을 걸어 보면 새로운 점을 많이 배울 수 있어요.',
        recommendations: '잘하는 점은 더 키우고, 어려운 점은 작은 목표부터 하나씩 도전해 보세요.',
      },
      isReanalysis: false,
      timestamp: new Date(taken).toISOString(),
    };
  }
  return docs;
}

// ── 교우관계 ─────────────────────────────────────────────────────────────
// 긍정 지목(친구 번호). 은우(9)는 누구에게도 지목받지 않는다 → '선택받지 못한 학생'.
const PICKS_THIS_MONTH = {
  1: { study: [4, 10], play: [3, 7, 15], support: [15, 4], leader: [4, 16], trust: [3, 15] },
  2: { study: [16, 10], play: [4, 8, 12], support: [8, 16], leader: [4, 1], trust: [8, 4] },
  3: { study: [1, 16], play: [1, 7, 5], support: [1, 15], leader: [1, 4], trust: [1, 7] },
  4: { study: [16, 10], play: [2, 8, 1], support: [2, 16], leader: [1, 16], trust: [2, 8] },
  5: { study: [1, 3], play: [7, 1, 15], support: [7, 3], leader: [1, 4], trust: [7, 1] },
  6: { study: [16, 4], play: [10, 2, 18], support: [16, 10], leader: [4, 16], trust: [10, 16] },
  7: { study: [1, 4], play: [1, 3, 5], support: [5, 3], leader: [1, 4], trust: [5, 3] },
  8: { study: [4, 16], play: [2, 4, 12], support: [2, 4], leader: [4, 1], trust: [2, 12] },
  9: { study: [16, 1], play: [1, 3, 7], support: [4, 16], leader: [1, 4], trust: [3, 1] },
  10: { study: [16, 4], play: [6, 2, 18], support: [6, 16], leader: [16, 4], trust: [6, 18] },
  11: { study: [1, 3], play: [5, 7, 17], support: [5, 7], leader: [1, 4], trust: [5, 17] },
  12: { study: [4, 10], play: [8, 2, 20], support: [8, 20], leader: [4, 16], trust: [20, 8] },
  13: { study: [16, 3], play: [19, 18, 17], support: [18, 19], leader: [1, 16], trust: [19, 18] },
  14: { study: [16, 4], play: [19, 20, 18], support: [18, 20], leader: [4, 1], trust: [20, 19] },
  15: { study: [1, 16], play: [1, 3, 7], support: [1, 3], leader: [1, 4], trust: [1, 3] },
  16: { study: [4, 10], play: [4, 10, 6], support: [10, 4], leader: [4, 1], trust: [10, 6] },
  17: { study: [3, 1], play: [11, 13, 19], support: [11, 13], leader: [1, 4], trust: [11, 13] },
  18: { study: [16, 10], play: [13, 14, 20], support: [20, 13], leader: [16, 4], trust: [20, 14] },
  19: { study: [3, 16], play: [13, 14, 17], support: [13, 14], leader: [1, 16], trust: [13, 14] },
  20: { study: [4, 16], play: [12, 18, 14], support: [18, 12], leader: [4, 16], trust: [18, 12] },
};
// 같이 놀고 싶지 않은 친구: 11↔14 서로(갈등 신호), 17은 두 명에게 지목(기피 집중)
const AVOID_THIS_MONTH = {
  11: [[14, '제가 말할 때마다 끼어들고 화를 내요.']],
  14: [[11, '모둠 활동할 때 제 물건을 자꾸 건드리고 놀려요.']],
  5: [[17, '놀이할 때 규칙을 자꾸 안 지켜요.']],
  7: [[17, '장난이 너무 심해서 같이 놀기 힘들어요.']],
};
// 지난달: 은우를 한 명(3번)이 지목했다 → 이번 달 '새로 선택받지 못하게 된 학생'으로 보인다.
function picksLastMonth(n) {
  const base = PICKS_THIS_MONTH[n];
  if (n === 3) return { ...base, play: [1, 9, 5] };
  if (n === 10) return { ...base, trust: [6, 2] };
  if (n === 2) return { ...base, play: [4, 8, 10] };
  return base;
}
const AVOID_LAST_MONTH = { 11: AVOID_THIS_MONTH[11], 5: AVOID_THIS_MONTH[5] };
// 학년 초(3월): 아직 서로를 잘 몰라 고른 친구가 적다. 은우는 이때 두 명(3번·15번)에게 선택받았다
// → 3월 2명, 지난달 1명, 이번 달 0명으로 점점 혼자가 되는 흐름이 성장 추이에 보인다.
function picksAtSchoolStart(n) {
  const base = PICKS_THIS_MONTH[n];
  const picks = {
    study: base.study.slice(0, 1), play: base.play.slice(0, 2), support: base.support.slice(0, 1),
    leader: base.leader.slice(0, 1), trust: base.trust.slice(0, 1),
  };
  if (n === 3 || n === 15) picks.play = [1, 9];
  return picks;
}
const AVOID_AT_SCHOOL_START = { 5: AVOID_THIS_MONTH[5] };

function toChoices(picks, avoid) {
  const choices = {};
  for (const [type, nums] of Object.entries(picks)) choices[type] = nums.map(docIdOf);
  const avoidList = avoid || [];
  choices.avoid = avoidList.length ? avoidList.map(([n]) => docIdOf(n)) : ['none'];
  choices.avoidReasons = Object.fromEntries(avoidList.map(([n, why]) => [docIdOf(n), why]));
  return choices;
}

const FRIEND_RECS_FOR_DEMO_STUDENT = {
  new: [
    { studentNumber: 16, compatibility: 91, reason: '채원이는 너처럼 새로운 걸 알아보는 걸 좋아하고, 차분하게 끝까지 해내는 친구야. 함께 과제를 하면 서로에게 좋은 자극이 될 거야.', approachTips: ['도서관에서 채원이가 읽는 책을 물어보기', '과학 실험 시간에 같은 모둠 하자고 말해 보기'] },
    { studentNumber: 10, compatibility: 86, reason: '지우는 따뜻하고 계획을 잘 세우는 친구야. 네가 아이디어를 내면 지우가 차근차근 정리해 줄 수 있어.', approachTips: ['쉬는 시간에 같이 그림 그리자고 해 보기', '지우가 잘하는 것을 칭찬해 주기'] },
    { studentNumber: 3, compatibility: 80, reason: '도윤이는 조용하지만 궁금한 게 많은 친구야. 너의 상상력과 도윤이의 탐구심이 만나면 재미있는 놀이가 생길 거야.', approachTips: ['도윤이가 좋아하는 과학 이야기를 물어보기', '같이 보드게임 하자고 먼저 말해 보기'] },
  ],
};

// 검사 회차: 이번 달(cur)·지난달(prev)·학년 초(start). [이름표, 달, 학생별 선택, 기피, 검사 시각]
function relationshipRounds(nowMs) {
  const thisMonth = kstMonth(nowMs);
  const lastMonthMs = Date.parse(`${thisMonth}-01T12:00:00+09:00`) - 5 * DAY;
  const lastMonth = kstMonth(lastMonthMs);
  // 이번 달 검사는 반드시 이번 달 날짜여야 한다. '3일 전'으로만 잡으면 월초(1~3일)에는 검사일이
  // 지난달로 넘어가, 조회월 목록(검사일 기준)과 month 필드(이번 달)가 어긋난다 → 교우관계 탭이
  // 지난달 자료를 보여 주고 이번 달 이야기(은우가 선택받지 못함 등)가 사라졌다.
  const monthStartMs = Date.parse(`${thisMonth}-01T00:00:00+09:00`);
  const curBaseMs = Math.max(nowMs - 3 * DAY, Math.min(monthStartMs + 9 * 60 * 60 * 1000, nowMs - 3 * 60 * 60 * 1000), monthStartMs);
  const rounds = [
    ['cur', thisMonth, (n) => PICKS_THIS_MONTH[n], AVOID_THIS_MONTH, curBaseMs],
    ['prev', lastMonth, picksLastMonth, AVOID_LAST_MONTH, lastMonthMs - 6 * DAY],
  ];
  // 3~4월에 체험하면 학년 초가 곧 이번 달·지난달이라 따로 넣지 않는다.
  const startMonth = schoolYearStartMonth(nowMs);
  if (startMonth < lastMonth) {
    rounds.push(['start', startMonth, picksAtSchoolStart, AVOID_AT_SCHOOL_START, Date.parse(`${startMonth}-20T12:00:00+09:00`)]);
  }
  return rounds;
}

function buildRelationships(nowMs, personalityScoresByNumber) {
  const docs = {};
  for (const [label, month, picksOf, avoidMap, baseMs] of relationshipRounds(nowMs)) {
    for (const s of STUDENTS) {
      const n = s.number;
      const choices = toChoices(picksOf(n), avoidMap[n]);
      const style = analyzeRelationshipStyle(choices, RELATIONSHIP_QUESTIONS, personalityScoresByNumber[n] || null);
      const analysis = buildDefaultAnalysisResult(style, getRelationshipStyleData(style));
      const testMs = baseMs + n * 7 * 60 * 1000;
      docs[`demo-rel-${label}-${String(n).padStart(2, '0')}`] = {
        ...scope,
        studentId: studentIdOf(n),
        studentNumber: n,
        number: n,
        month,
        testDate: new Date(testMs),
        createdAt: new Date(testMs).toISOString(),
        choices,
        relationshipStyle: style,
        analysis,
        personalityLinked: !!PERSONALITY_TARGETS[n],
        friendRecommendations: label === 'cur' && n === DEMO_STUDENT_NUMBER ? FRIEND_RECS_FOR_DEMO_STUDENT : null,
      };
    }
  }
  return docs;
}

// 지난 검사들의 주제별 순위. 교우관계 탭은 이 문서와 견줘 이번 달 순위 변동(↗️ ↘️)을 보여 준다.
// 실제로는 교사가 그 달 화면을 열 때 저장되는데, 체험에서는 지난달을 연 적이 없으니 미리 넣어 둔다.
// 순위 규칙은 화면과 같다(relationship-classic.js analyzeStudentSelections): 표가 같으면 같은 순위.
function buildRelationshipRankings(nowMs) {
  const docs = {};
  const school = DEMO_SCHOOL.replace(/[^a-zA-Z0-9가-힣]/g, '');
  for (const [label, month, picksOf, avoidMap, baseMs] of relationshipRounds(nowMs)) {
    if (label === 'cur') continue; // 이번 달은 화면이 열릴 때 저장한다
    const counts = { study: {}, play: {}, support: {}, trust: {}, leader: {}, avoid: {} };
    for (const s of STUDENTS) {
      const picks = { ...picksOf(s.number), avoid: (avoidMap[s.number] || []).map(([n]) => n) };
      for (const [topic, targets] of Object.entries(picks)) {
        for (const target of targets) counts[topic][target] = (counts[topic][target] || 0) + 1;
      }
    }
    const rankings = {};
    for (const [topic, byStudent] of Object.entries(counts)) {
      const sorted = Object.entries(byStudent).sort((a, b) => b[1] - a[1]);
      rankings[topic] = {};
      let rank = 0;
      sorted.forEach(([number, count], i) => {
        if (i === 0 || count !== sorted[i - 1][1]) rank = i + 1;
        rankings[topic][number] = rank;
      });
    }
    docs[`${school}_${DEMO_GRADE}_${DEMO_CLASS}_${month}`] = {
      ...scope, month, rankings, savedAt: new Date(baseMs + 30 * DAY).toISOString(),
    };
  }
  return docs;
}

// ── 생각 탐험수첩(SCT) ───────────────────────────────────────────────────
const SCT_ITEMS = [
  [1, '우리 엄마는', 'family', ['요리를 정말 잘하세요.', '나를 제일 잘 알아주세요.', '가끔 잔소리를 하지만 다정해요.']],
  [4, '가족들과 함께 있을 때 나는', 'family', ['편하고 웃음이 많아져요.', '동생이랑 자주 다퉈요.', '제일 행복해요.']],
  [5, '우리 가족에서 가장 좋은 점은', 'family', ['주말마다 같이 산책하는 거예요.', '서로 이야기를 잘 들어주는 거예요.', '다 같이 게임하는 거예요.']],
  [9, '형제자매들과 나는', 'family', ['가끔 싸우지만 금방 화해해요.', '같이 레고를 만들어요.', '외동이라 친구들이랑 놀아요.']],
  [11, '집안일을 도울 때', 'family', ['설거지를 도와요.', '뿌듯한 기분이 들어요.', '조금 귀찮지만 해요.']],
  [13, '내 친구들은', 'social', ['재미있고 착해요.', '나를 잘 도와줘요.', '가끔 나를 빼고 놀아요.']],
  [15, '새로운 친구를 사귈 때 나는', 'social', ['먼저 말을 걸어요.', '조금 부끄러워요.', '같이 놀자고 해요.']],
  [16, '친구들과 싸웠을 때', 'social', ['먼저 사과해요.', '혼자 있고 싶어요.', '선생님께 말씀드려요.']],
  [17, '혼자 있을 때 나는', 'social', ['책을 읽어요.', '그림을 그려요.', '조금 심심해요.']],
  [21, '친구가 도움을 요청하면', 'social', ['기꺼이 도와줘요.', '내가 할 수 있는 만큼 도와요.', '같이 해결 방법을 찾아요.']],
  [25, '학교에서 나는', 'school', ['친구들이랑 노는 게 제일 좋아요.', '열심히 공부해요.', '가끔 지루해요.']],
  [26, '우리 선생님은', 'school', ['친절하고 재미있으세요.', '우리 이야기를 잘 들어주세요.', '화나시면 조금 무서워요.']],
  [28, '시험을 볼 때', 'school', ['떨리지만 최선을 다해요.', '너무 긴장돼요.', '아는 문제가 나오면 신나요.']],
  [31, '공부가 어려울 때', 'school', ['선생님께 여쭤봐요.', '친구한테 물어봐요.', '포기하고 싶어져요.']],
  [32, '발표를 해야 할 때 나는', 'school', ['목소리가 떨려요.', '자신 있게 말해요.', '미리 연습해요.']],
  [37, '내가 가장 행복할 때는', 'self', ['가족이랑 여행 갈 때예요.', '친구들이랑 놀 때예요.', '좋아하는 그림을 그릴 때예요.']],
  [39, '내가 가장 잘하는 것은', 'self', ['그림 그리기예요.', '달리기예요.', '레고 만들기예요.']],
  [40, '나의 꿈은', 'self', ['과학자가 되는 거예요.', '선생님이 되는 거예요.', '요리사가 되는 거예요.']],
  [45, '힘들 때 나는', 'self', ['엄마한테 이야기해요.', '음악을 들어요.', '혼자 조용히 있어요.']],
  [48, '나는 다른 사람들보다', 'self', ['상상력이 풍부해요.', '달리기가 빨라요.', '조금 더 조심스러워요.']],
];

const SCT_STUDENTS = DEMO_COMPLETED_STUDENTS;

function buildSct(rand, nowMs) {
  const docs = {};
  for (const n of SCT_STUDENTS) {
    const responses = {};
    for (const [id, question, category, answers] of SCT_ITEMS) {
      let answer = pick(rand, answers);
      if (n === 9 && id === 13) answer = '저를 잘 안 불러줘요.';
      if (n === 9 && id === 17) answer = '외롭고 쓸쓸해요.';
      if (n === 6 && id === 28) answer = '틀릴까 봐 너무 걱정돼요.';
      responses[id] = { question, answer, category };
    }
    const taken = withinThisQuarter(nowMs - (6 + Math.floor(rand() * 15)) * DAY, nowMs);
    const worried = n === 9;
    const iso = new Date(taken).toISOString();
    // 실제 학생용 결과지처럼 영역마다 학생의 답을 인용한 2~3문장으로 쓴다.
    const said = (category, i = 0) => {
      const r = Object.values(responses).filter((x) => x.category === category)[i];
      return r ? `'${r.question}…'에 "${r.answer}"` : '';
    };
    docs[`demo-sct-${String(n).padStart(2, '0')}`] = {
      student: { ...scope, name: nameOf(n), number: n },
      responses,
      analysis: {
        summary: worried
          ? '가족과의 관계는 안정적이지만, 최근 친구 관계에서 소외감을 느끼는 응답이 보입니다. 그래도 힘들 때 기댈 곳과 좋아하는 일을 분명히 알고 있어 마음의 힘이 있습니다. 또래와 연결될 기회를 만들어 주면 좋겠습니다.'
          : '가족·학교·친구 영역 전반에서 긍정적인 응답이 많습니다. 자신의 강점을 잘 알고 있으며 새로운 도전에 열린 마음을 보입니다. 발표나 시험처럼 긴장되는 순간에도 스스로 방법을 찾으려는 모습이 돋보입니다.',
        categoryResults: {
          family: `${said('family')}라고 답했어요. 가족과 함께하는 시간을 소중히 여기며 집에서 정서적 지지를 받고 있습니다. 이렇게 든든한 가족의 응원은 새로운 일에 도전할 때 큰 힘이 됩니다.`,
          social: worried
            ? `${said('social')}라고 답했어요. 친구들이 자신을 잘 불러주지 않는다고 느끼며 혼자 있는 시간에 쓸쓸함을 표현했습니다. 친구와 함께하고 싶은 마음이 분명하니, 먼저 작은 인사부터 건네 보면 관계가 조금씩 넓어질 수 있어요.`
            : `${said('social')}라고 답했어요. 친구 관계에서 적극적으로 어울리고 도움을 주고받습니다. 친구의 마음을 살피는 모습이 있어 함께 지내는 친구들도 편안함을 느낄 거예요.`,
          school: `${said('school')}라고 답했어요. 학교생활에 대체로 잘 적응하고 있으며, 발표나 시험에 약간의 긴장을 느낍니다. 긴장은 잘하고 싶은 마음에서 오는 자연스러운 감정이니, 미리 연습하는 방법을 쓰면 훨씬 편안해질 수 있어요.`,
          self: `${said('self')}라고 답했어요. 좋아하는 것과 잘하는 것을 분명히 알고 있고 미래에 대한 꿈이 있습니다. 자신을 잘 아는 힘은 앞으로 어떤 일을 하든 든든한 나침반이 되어 줄 거예요.`,
        },
        categoryStatus: {
          family: 'good',
          social: worried ? 'needs_attention' : (rand() > 0.5 ? 'excellent' : 'good'),
          school: n === 6 ? 'needs_attention' : 'good',
          self: rand() > 0.4 ? 'excellent' : 'good',
        },
        strengths: [
          '자신의 감정을 솔직하게 표현할 줄 압니다. 기쁜 마음뿐 아니라 걱정되거나 속상한 마음도 문장으로 써 내려간 것은 큰 용기예요.',
          '가족과의 유대가 튼튼합니다. 힘들 때 이야기할 사람이 곁에 있다는 것은 마음을 지켜 주는 든든한 울타리입니다.',
          '좋아하는 활동에 꾸준히 몰입합니다. 잘하는 것과 좋아하는 것을 알고 있어서 스스로 즐거움을 만들어 낼 수 있어요.',
        ],
        suggestions: ['이번 주에 새로운 친구 한 명에게 먼저 인사해 보기 — 쉬는 시간에 "같이 놀래?" 한마디로 시작해요', '가족에게 오늘 있었던 좋은 일 하나 이야기하기 — 저녁 먹을 때 딱 한 가지만 골라 보세요', '걱정되는 일은 종이에 적고 해결 방법 찾아보기 — 내가 할 수 있는 일 하나에 동그라미를 쳐 봐요'],
      },
      date: kstKey(taken),
      testDate: iso,
      testDateDisplay: kstKey(taken),
      createdAt: iso,
      completedAt: iso,
      timestamp: iso,
      testType: 'sct',
      shared: false,
    };
  }
  return docs;
}

// ── 그림 검사: 학생마다 다른 흑백 연필 그림 ────────────────────────────
const HTP_QA = {
  house: [
    ['이 집에는 어떤 사람들이 살고 있을 것 같아? 어떻게 알 수 있어?', ['엄마, 아빠, 나, 동생이 살아요.', '가족이 함께 사는 집이에요.']],
    ['이 집에서 가장 편안한 곳은 어디일까? 왜 그곳이 편안할 것 같아?', ['거실이요. 다 같이 모여서 TV를 봐요.', '내 방이요. 조용해서 좋아요.']],
    ['이 집에서 가장 마음에 드는 부분은 어디야? 왜 그 부분이 좋아?', ['해가 비치는 창문이요.', '지붕이요. 멀리서도 보여요.']],
  ],
  tree: [
    ['이 나무는 몇 살 정도로 보여? 어떤 부분을 보고 그 나이라고 생각해?', ['열 살쯤이요. 아직 크고 있어요.', '백 살이요. 줄기가 튼튼해요.']],
    ['이 나무가 말할 수 있다면 무엇을 말할까? 어떤 기분으로 그런 말을 할까?', ['"햇빛이 좋아!"라고 신나게 말할 것 같아요.', '"친구가 있었으면 좋겠어"라고 할 것 같아요.']],
    ['이 나무 위에는 무엇이 살고 있을까? 왜 그런 것들이 살 것 같아?', ['새가 쉬러 올 것 같아요.', '작은 곤충이 살 수 있을 것 같아요.']],
  ],
  person: [
    ['이 사람은 지금 무엇을 생각하고 있을까? 어떤 표정이나 모습을 보고 그렇게 생각해?', ['놀러 갈 생각이요. 웃고 있어서요.', '친구를 기다리고 있어요.']],
    ['이 사람이 가장 행복할 때는 언제일까? 어떤 이유로 그때 행복할까?', ['친구들이랑 축구할 때요.', '가족이랑 맛있는 걸 먹을 때요.']],
    ['이 사람이 가장 잘하는 것은 무엇일까? 어떤 모습에서 그걸 잘할 것 같다고 생각해?', ['달리기요. 다리가 길어서요.', '그림 그리기요. 손을 잘 써요.']],
  ],
};

function qaFor(rand, key) {
  const out = {};
  HTP_QA[key].forEach(([question, answers], i) => { out[i] = { question, answer: pick(rand, answers) }; });
  return out;
}

function buildHtp(rand, nowMs) {
  const docs = {};
  for (const [i, n] of DEMO_COMPLETED_STUDENTS.entries()) {
    const taken = withinThisQuarter(nowMs - (8 + i * 3) * DAY, nowMs);
    const iso = new Date(taken).toISOString();
    const answers = { house: qaFor(rand, 'house'), tree: qaFor(rand, 'tree'), person: qaFor(rand, 'person') };
    answers.house[0].answer = demoFamilyScene(n).who;
    if (n === 9) {
      answers.tree[1].answer = '친구가 있었으면 좋겠다고 말할 것 같아요.';
      answers.person[0].answer = '같이 놀 친구를 기다리고 있어요.';
    }
    if (n === 6) answers.person[0].answer = '시험을 잘 볼 수 있을지 걱정하고 있어요.';
    if (n === 11 || n === 14) answers.person[0].answer = '친구랑 다툰 일이 생각나서 속상해요.';
    const info = { ...scope, name: nameOf(n), number: n };
    docs[`demo-htp-${String(n).padStart(2, '0')}`] = {
      studentId: docIdOf(n),
      studentInfo: info,
      student: info,
      drawings: Object.fromEntries(['house', 'tree', 'person'].map((part) => [part, demoDrawingUrl(part, n)])),
      answers,
      questionsAndAnswers: answers,
      analysis: {
        comprehensive: {
          // 실제 결과지처럼 종합평가 4~5문장, 긍정 특성 4개, 3~4문단 편지로 쓴다.
          overallMindState: n === 9
            ? `집과 가족에 대한 안정감은 있지만, 사람 그림과 대답에서 친구를 기다리는 마음과 외로움이 드러납니다. 집에서 가장 편안한 곳을 "${answers.house[1].answer}"라고 설명해 가정이 쉼터가 되고 있음을 보여 줍니다. 나무와 사람에 대한 답변에는 누군가와 함께하고 싶은 바람이 반복해서 나타납니다. 이는 관계를 원하는 건강한 마음이 아직 충분히 채워지지 않았음을 나타냅니다. 친구와 연결되는 작은 경험이 쌓이면 마음이 한결 가벼워질 것으로 기대됩니다.`
            : `집·나무·사람을 자신만의 선으로 끝까지 표현했습니다. 집에서 가장 편안한 곳을 "${answers.house[1].answer}"라고 설명해 가정을 편안한 쉼터로 느끼고 있음을 보여 줍니다. 사람이 가장 행복할 때를 "${answers.person[1].answer}"라고 답한 것은 즐거움을 주는 경험을 스스로 잘 알고 있다는 뜻입니다. 질문마다 이유를 덧붙여 설명한 모습에서 자신의 생각을 표현하는 힘이 나타납니다. 그림과 함께 적어 준 이야기는 요즘 마음을 나누는 대화의 출발점이 될 수 있습니다.`,
          positiveFindings: [
            '집·나무·사람을 끝까지 그렸어요. 하나하나 마무리하는 끈기가 있다는 뜻이에요.',
            '그림 속 장면을 자기 말로 설명했어요. 생각을 말로 표현하는 힘이 자라고 있어요.',
            `좋아하는 일과 편안한 장소를 떠올렸어요. "${answers.house[1].answer}"처럼 나를 쉬게 하는 곳을 알고 있어요.`,
            `잘하는 것을 "${answers.person[2].answer}"라고 분명히 말했어요. 나의 강점을 알고 있는 건 정말 멋진 일이에요.`,
          ],
          challengingFindings: n === 9
            ? ['나무가 친구를 원한다고 답해 또래 관계의 아쉬움이 보입니다.', '사람이 누군가를 기다리고 있다고 표현했습니다.']
            : n === 6 ? ['시험을 생각하며 걱정된다고 말했어요. 어떤 도움이 필요한지 함께 이야기해 볼 수 있어요.']
              : [11, 14].includes(n) ? ['친구와 다툰 일이 속상하다고 말했어요. 마음을 가라앉힌 뒤 믿을 수 있는 어른과 이야기해도 괜찮아요.']
                : ['그림에 담긴 이야기를 편한 만큼 더 나누어 볼 수 있어요.', '마음이 복잡한 날에는 그 마음을 말로 꺼내 보는 연습을 해 보면 좋아요.', '새로운 친구에게 먼저 다가가는 경험을 조금씩 늘려 보면 좋아요.'],
          recommendations: [
            '그림 속 이야기를 친구에게 소개하는 활동 — 내가 그린 사람이 무슨 생각을 하는지 친구에게 들려줘 보세요.',
            '가족과 함께 그림 전시회 열어 보기 — 거실 벽에 그림을 붙이고 가족에게 설명해 보세요.',
            '좋아하는 장소를 그려 보는 후속 활동 — 그곳에서 어떤 기분이 드는지 한 줄로 적어 보세요.',
          ],
          encouragementLetter: [
            `<p>${nameOf(n)}님, 집과 나무와 사람을 하나하나 정성껏 그려 줘서 정말 고마워요. 그림마다 덧붙여 준 이야기 덕분에 ${nameOf(n)}님이 어떤 마음으로 하루를 보내는지 조금 더 알 수 있었어요.</p>`,
            `<p>특히 집에서 가장 편안한 곳을 "${answers.house[1].answer}"라고 말해 준 부분이 기억에 남아요. 나를 편안하게 해 주는 곳을 알고 있다는 건, 힘든 날에도 다시 힘을 낼 수 있는 자리가 있다는 뜻이에요.</p>`,
            n === 9
              ? '<p>친구를 기다리는 마음도 솔직하게 보여 줬지요. 그 마음은 전혀 이상한 게 아니고, 친구와 함께하고 싶은 따뜻한 마음이에요. 먼저 작은 인사를 건네 보거나 선생님께 이야기해도 괜찮아요.</p>'
              : `<p>잘하는 것을 "${answers.person[2].answer}"라고 자신 있게 말한 것도 멋졌어요. 그 강점을 친구들과 나누면 함께하는 시간이 더 즐거워질 거예요.</p>`,
            `<p>앞으로도 ${nameOf(n)}님의 마음을 그림과 말로 자유롭게 표현해 줘요. 어떤 마음이든 소중하고, 언제나 응원하고 있을게요!</p>`,
          ].join(''),
        },
      },
      date: kstKey(taken),
      createdAt: iso,
      completedAt: iso,
      timestamp: iso,
    };
  }
  return docs;
}

function buildKfd(rand, nowMs) {
  const docs = {};
  const answersPool = {
    who: ['아빠, 엄마, 나, 동생이에요.'],
    doing: ['다 같이 저녁을 먹고 있어요.', '식탁에 모여 밥을 먹으며 이야기하고 있어요.'],
    order: ['엄마를 제일 먼저 그렸어요. 제일 좋아해서요.', '저를 먼저 그렸어요.'],
    feelings: ['다들 행복해요. 저도 신나요.', '편안해 보여요.'],
    omitted: ['없어요. 다 그렸어요.'],
  };
  for (const [i, n] of DEMO_COMPLETED_STUDENTS.entries()) {
    const taken = withinThisQuarter(nowMs - (4 + i * 5) * DAY, nowMs);
    const iso = new Date(taken).toISOString();
    const scene = demoFamilyScene(n);
    const qa = KFD_FIXED_QUESTIONS.map((q) => ({ id: q.id, question: q.text, answer: pick(rand, answersPool[q.id] || ['잘 모르겠어요.']) }));
    qa.find((a) => a.id === 'who').answer = scene.who;
    qa.find((a) => a.id === 'doing').answer = scene.doing;
    qa.find((a) => a.id === 'order').answer = '저를 먼저 그렸어요. 제가 하는 일부터 생각났어요.';
    if (n === 6) qa.find((a) => a.id === 'feelings').answer = '가족은 편안한데 저는 내일 시험 생각이 나서 조금 걱정돼요.';
    if (n === 9) qa.find((a) => a.id === 'feelings').answer = '집에서는 편안해요. 학교에서도 이렇게 같이 이야기할 친구가 있으면 좋겠어요.';
    if (n === 11 || n === 14) qa.find((a) => a.id === 'feelings').answer = '가족이랑 있을 때는 괜찮아요. 오늘 친구랑 다툰 일은 아직 속상해요.';
    const extraAnswers = [scene.activity + '가 좋아요.', '가족과 함께 시간을 보내는 장면이에요.', scene.closeTo + ' 근처에 있어요.', '가족과 이야기하는 시간이 더 길면 좋겠어요.', '하던 일을 마치고 같이 쉬어요.'];
    qa.push(...KFD_FALLBACK_AI_QUESTIONS.map((question, j) => ({ id: 'ai_' + (j + 1), question, answer: extraAnswers[j] })));
    docs[`demo-kfd-${String(n).padStart(2, '0')}`] = {
      studentId: docIdOf(n),
      studentInfo: { ...scope, name: nameOf(n), number: n },
      drawing: demoDrawingUrl('kfd', n),
      answers: qa,
      questionsAndAnswers: qa,
      studentReflection: '가족이랑 함께 있는 게 제일 좋아요.',
      analysis: {
        greeting: `${nameOf(n)}아, 가족 그림을 정성껏 그려 줘서 고마워!`,
        heartMessage: `"${scene.doing}"라고 이야기해 줬구나. 네가 들려준 가족의 이야기가 소중해. 그림 속 장면을 떠올리며 그릴 때 어떤 기분이었는지도 언젠가 들려주면 좋겠어.`,
        familyStrengths: ['가족이 함께하는 시간을 소중히 여겨요. 같이 있는 장면을 골라 그린 것에서 그 마음이 느껴져요.', '가족에 대한 생각을 자기 말로 표현했어요. 누가 무엇을 하는지 차근차근 설명해 줬어요.'],
        familyActivity: `${scene.activity}부터 함께 해 볼까? 이번 주에 가족과 시간을 정해 두고, 끝나면 어땠는지 서로 한마디씩 나눠 보자.`,
        cheerMessage: '너는 가족에게 소중한 사람이야. 오늘도 멋진 하루 보내!',
      },
      teacherAnalysis: null,
      teacherReportGeneratedAt: null,
      date: kstKey(taken),
      createdAt: iso,
      completedAt: iso,
      timestamp: iso,
    };
  }
  return docs;
}

// ── 고민 망원경 ──────────────────────────────────────────────────────────
function buildWorries(nowMs) {
  const posts = [
    [3, 12, '친구랑 싸웠어요', '어제 친구랑 게임 때문에 싸웠는데 어떻게 화해해야 할지 모르겠어요. 먼저 말 걸기가 어색해요.', 'frustrated', true, true],
    [6, 9, '시험이 너무 걱정돼요', '다음 주에 수학 단원평가가 있는데 분수 나눗셈이 너무 어려워요. 틀릴까 봐 밤에 잠이 잘 안 와요.', 'anxious', false, true],
    [8, 7, '발표가 무서워요', '국어 시간에 발표를 해야 하는데 목소리가 떨려요. 다른 친구들은 어떻게 안 떨고 발표해요?', 'scared', true, true],
    [13, 5, '동생이 자꾸 제 물건을 만져요', '동생이 제 방에 들어와서 물건을 어지럽혀요. 엄마는 제가 형이니까 참으래요.', 'angry', false, true],
    [9, 2, '같이 놀 친구가 없어요', '요즘 쉬는 시간에 혼자 있을 때가 많아요. 친구들한테 같이 놀자고 하고 싶은데 거절당할까 봐 무서워요.', 'lonely', false, false],
    [12, 1, '키우던 햄스터가 아파요', '햄스터가 밥을 잘 안 먹어요. 동물병원에 가 봤는데도 걱정돼요.', 'sad', false, false],
  ];
  const docs = {};
  posts.forEach(([n, daysAgo, title, content, tag, solved, replied], i) => {
    const ms = nowMs - daysAgo * DAY - (3 + i) * 60 * 60 * 1000;
    const key = kstKey(ms);
    const comments = [];
    const reactors = [1, 4, 10, 16].filter((x) => x !== n);
    if (replied) {
      comments.push({ authorId: 'demo-teacher', authorName: `${DEMO_TEACHER.name} 선생님`, commentId: `c${i}t`, content: '용기 내서 이야기해 줘서 고마워. 내일 쉬는 시간에 선생님이랑 잠깐 이야기해 볼까?', date: key, isTeacher: true, liked: true });
    }
    comments.push({ authorId: docIdOf(reactors[0]), authorName: nameOf(reactors[0]), commentId: `c${i}a`, content: '나도 그런 적 있어. 힘내!', date: key, isTeacher: false, liked: false });
    docs[`demo-worry-${i + 1}`] = {
      ...scope,
      authorId: docIdOf(n),
      authorName: nameOf(n),
      studentName: nameOf(n),
      title,
      content,
      emotionTagId: tag,
      customEmotion: '',
      date: key,
      dateTime: new Date(ms).toISOString(),
      createdAt: new Date(ms).toISOString(),
      isTeacherPost: false,
      likes: reactors.length,
      reactions: { like: reactors.length },
      userReactions: Object.fromEntries(reactors.map((r) => [docIdOf(r), ['like']])),
      comments,
      solved,
      hasTeacherReply: replied,
    };
  });
  return docs;
}

// ── 상담 ────────────────────────────────────────────────────────────────
function buildCounseling(todayKey, nowMs) {
  const req = (n, emotion, intensity, reason, topic, urgency, minutesAgo) => {
    const ms = nowMs - minutesAgo * 60 * 1000;
    return {
      ...scope,
      studentNumber: String(n),
      studentName: nameOf(n),
      emotion,
      emotionCategory: CATEGORY_OF[emotion] || 'neutral',
      intensity: String(intensity),
      reason,
      topic,
      urgency,
      status: 'requested',
      requestDate: todayKey,
      requestSource: 'emotion-record',
      assignedTeacher: DEMO_TEACHER.name,
      date: new Date(ms).toISOString(),
      createdAt: new Date(ms).toISOString(),
      updatedAt: new Date(ms).toISOString(),
      clientTimestamp: ms,
      timezone: 'Asia/Seoul',
    };
  };
  const requests = {
    'demo-req-1': req(9, '외로워', 5, '요즘 학교에 오면 아무도 저랑 이야기를 안 해요. 혼자인 것 같아요.', '친구관계', 'urgent', 40),
    'demo-req-2': req(6, '걱정돼', 4, '다음 주 수학 단원평가 때문에 밤에 잠이 잘 안 와요.', '학업', 'normal', 25),
  };

  const record = (n, dateKey, time, status, topic, extra = {}) => ({
    ...scope,
    studentNumber: String(n),
    studentName: nameOf(n),
    date: dateKey,
    time,
    status,
    topic,
    location: '교실',
    teacherId: DEMO_TEACHER.id,
    teacherName: DEMO_TEACHER.name,
    createdBy: DEMO_TEACHER.name,
    updatedBy: DEMO_TEACHER.name,
    preparation: '',
    notes: null,
    nextDate: null,
    followUpNeeded: false,
    originalEmotion: '',
    originalReason: '',
    createdAt: new Date(nowMs - 2 * DAY).toISOString(),
    ...extra,
  });
  const past = (days) => kstKey(nowMs - days * DAY);
  const records = {
    'demo-rec-1': record(14, todayKey, '12:40', 'scheduled', '친구관계', { originalEmotion: '화가 나', originalReason: '모둠 활동에서 친구와 부딪혔어요.', preparation: '11번 예준이와의 갈등 상황 먼저 듣기' }),
    'demo-rec-2': record(3, past(9), '13:10', 'completed', '친구관계', { summary: '게임 중 다툼 후 화해 방법 이야기', result: '먼저 사과하기로 함', studentCondition: '안정적', completedAt: new Date(nowMs - 9 * DAY).toISOString() }),
    'demo-rec-3': record(8, past(6), '12:30', 'completed', '학교생활', { summary: '발표 불안 상담 — 연습 방법 안내', result: '짝과 발표 연습하기', studentCondition: '긴장했지만 밝음', completedAt: new Date(nowMs - 6 * DAY).toISOString() }),
    'demo-rec-4': record(17, past(3), '14:00', 'completed', '생활습관', { summary: '놀이 규칙 지키기 약속', result: '규칙 카드 만들기', studentCondition: '보통', followUpNeeded: true, completedAt: new Date(nowMs - 3 * DAY).toISOString() }),
  };
  return { counselingRequests: requests, counselingRecords: records };
}

// ── AI 마음돌봄이 대화 ───────────────────────────────────────────────────
function buildAiChats(todayKey, nowMs) {
  const session = (n, id, startMs, emotion, intensity, reason, turns, summary) => {
    const messages = turns.map(([role, content], i) => ({ role, content, timestamp: new Date(startMs + i * 60 * 1000).toISOString() }));
    return {
      sessionId: id,
      studentId: studentIdOf(n),
      studentName: nameOf(n),
      startTime: new Date(startMs).toISOString(),
      lastUpdateTime: new Date(startMs + turns.length * 60 * 1000).toISOString(),
      emotionContext: { emotion, intensity, reason },
      messages,
      aiSummary: { content: summary, generatedAt: new Date(startMs + (turns.length + 1) * 60 * 1000).toISOString() },
    };
  };
  const todayStart = Math.min(nowMs - 30 * 60 * 1000, kstAt(todayKey, 9, 5));
  return {
    'demo-chat-1': session(9, 'demo-chat-1', todayStart, '외로워', 5, '요즘 학교에 오면 아무도 저랑 이야기를 안 해요.', [
      ['ai', '은우야, 오늘 많이 외로웠구나. 이야기해 줘서 고마워. 어떤 일이 있었는지 조금 더 들려줄 수 있어?'],
      ['user', '쉬는 시간에 다들 자기들끼리만 놀아요. 저는 끼워 주지 않아요.'],
      ['ai', '혼자 남겨진 기분이 들면 정말 속상하지. 그래도 은우가 친구들과 함께하고 싶은 마음이 있다는 건 아주 소중한 거야.'],
      ['user', '말 걸었다가 싫다고 할까 봐 무서워요.'],
      ['ai', '그 마음 충분히 이해해. 선생님께도 지금 마음을 이야기해 보면 함께 방법을 찾아 주실 거야.'],
    ], '또래 관계에서 소외감을 강하게 느끼고 있으며, 거절에 대한 두려움 때문에 먼저 다가가기 어려워함. 교사와의 상담 연계 필요.'),
    'demo-chat-2': session(6, 'demo-chat-2', nowMs - DAY - 2 * 60 * 60 * 1000, '걱정돼', 4, '수학 시험이 걱정돼요.', [
      ['ai', '지아야, 시험 때문에 걱정이 많구나. 어떤 부분이 제일 걱정돼?'],
      ['user', '분수 나눗셈이요. 자꾸 틀려요.'],
      ['ai', '어려운 부분을 알고 있다는 게 벌써 절반은 해낸 거야. 오늘 한 문제만 천천히 같이 풀어 볼까?'],
    ], '시험 불안이 있으나 도움 요청에 적극적임. 학습 지원과 긍정적 격려가 효과적일 것으로 보임.'),
  };
}

// ── 학생 화면 구성(선생님이 준비했어요) ──────────────────────────────────
// 교사가 '학생 화면 구성'에서 고른 활동이 학생 홈에 뜬다. 체험 학생이 여러 검사를 직접
// 해볼 수 있도록 검사 활동을 미리 넣어 둔다.
function buildClassSettings(nowMs) {
  const id = classSettingsDocId(DEMO_SCHOOL, DEMO_GRADE, DEMO_CLASS);
  return {
    [id]: {
      ...scope,
      studentHomeItems: ['personality', 'sct', 'relationship', 'htp', 'pitr', 'kfd', 'worry', 'emotion-learning']
        .map((moduleId) => ({ type: 'module', moduleId })),
      studentHomeLinks: [],
      updatedAt: new Date(nowMs - 20 * DAY).toISOString(),
    },
  };
}

// ── 배지 ────────────────────────────────────────────────────────────────
function buildBadges() {
  return {
    'demo-badge-02': { ...scope, studentNumber: DEMO_STUDENT_NUMBER, badges: ['start', 'total', 'streak', 'variety', 'family'] },
  };
}

// ── 조립 ────────────────────────────────────────────────────────────────
export function buildDemoDataset({ now = Date.now(), seed = 20260930, useAiReports = true } = {}) {
  const rand = mulberry32(seed);
  const todayKey = kstKey(now);
  const createdAt = new Date(now - 200 * DAY).toISOString();

  const teachers = {
    'demo-teacher': {
      ...scope,
      id: DEMO_TEACHER.id,
      password: DEMO_TEACHER.password,
      name: DEMO_TEACHER.name,
      apiKey: 'demo-managed-ai', // 실제 키는 서버에서만 읽는다. 기존 검사 화면의 연결 여부 확인용.
      minReasonLength: 5,
      securityQuestion: 'pet',
      securityAnswer: '체험',
      createdAt,
    },
  };

  const students = {};
  for (const s of STUDENTS) {
    students[docIdOf(s.number)] = {
      ...scope,
      number: s.number,
      name: s.name,
      password: DEMO_STUDENT_PASSWORD,
      gender: s.gender,
      avatar: s.avatar,
      theme: s.theme,
      learningLevel: s.learningLevel,
      createdAt,
    };
  }

  const { counselingRequests, counselingRecords } = buildCounseling(todayKey, now);
  // rand를 쓰는 순서를 예전과 같게 둔다(감정 → 성격) — 순서가 바뀌면 가상 기록 전체가 달라진다.
  const emotions = { ...buildSchoolStartEmotions(seed, now), ...buildEmotions(rand, todayKey, now) };
  const personalityResults = buildPersonality(rand, now);
  // 교우관계 스타일은 실제 앱처럼 그 학생의 성격돋보기 점수와 친구 선택으로 판정한다.
  const personalityScoresByNumber = Object.fromEntries(
    Object.values(personalityResults).map((p) => [p.studentNumber, p.scores]),
  );

  const relationshipResults = buildRelationships(now, personalityScoresByNumber);
  const sctTests = buildSct(rand, now);
  const htpTests = buildHtp(rand, now);
  const kfdTests = buildKfd(rand, now);
  const pitrTests = buildDemoPitr({ students: Object.values(students), nowMs: now, withinThisQuarter });
  // 저장 스키마를 조립한 뒤 반환할 때 실제 AI로 생성한 보고서를 적용한다.
  const reports = buildDemoTeacherReports({
    students: Object.values(students), sctTests, htpTests, kfdTests, personalityResults, relationshipResults, nowMs: now,
  });
  Object.entries(reports.kfdTeacherAnalyses).forEach(([id, teacherAnalysis]) => {
    kfdTests[id] = { ...kfdTests[id], teacherAnalysis, teacherReportGeneratedAt: reports.reportDate };
  });

  const dataset = {
    teachers,
    students,
    emotions,
    personalityResults,
    relationshipResults,
    relationship_rankings: buildRelationshipRankings(now),
    sct_tests: sctTests,
    htp_tests: htpTests,
    kfd_tests: kfdTests,
    pitr_tests: pitrTests,
    ai_analysis_results: reports.aiAnalysisResults,
    comprehensive_reports: reports.comprehensiveReports,
    personalityTeacherReports: reports.personalityTeacherReports,
    relationshipTeacherReports: reports.relationshipTeacherReports,
    worryPosts: buildWorries(now),
    counselingRequests,
    counselingRecords,
    aiChatSessions: buildAiChats(todayKey, now),
    student_badges: buildBadges(),
    classSettings: buildClassSettings(now),
  };
  return useAiReports ? applyRealDemoReports(dataset) : dataset;
}

export const DEMO_STUDENTS = STUDENTS;
