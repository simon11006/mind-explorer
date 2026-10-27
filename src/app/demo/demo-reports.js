/*
 * 체험 교실의 "이미 만들어 둔" 교사용 보고서.
 *
 * 실제 앱에서는 교사가 '생성'을 눌러 AI가 보고서를 쓰지만, 체험에는 AI가 없어 생성하면
 * "(예시) …" 같은 틀만 채운 글이 나온다. 체험하는 선생님이 처음부터 완성된 보고서를 볼 수
 * 있도록, 앱이 저장하는 것과 같은 모양의 보고서를 미리 만들어 둔다.
 * 글은 그 학생의 가상 응답(문장완성 답, 그림 질문 답, 성격 점수, 친구 선택)을 인용해 만들어
 * 학생마다 내용이 다르고, 이야기가 있는 학생(은우·지아 등)은 그 이야기와 맞게 쓴다.
 * 저장 모양은 각 화면이 읽는 필드에 맞춘다:
 *  - SCT/HTP: ai_analysis_results/{학교_학년_반_번호_검사ID_종류}.analysisResult
 *  - 종합: comprehensive_reports/comprehensive_{학교_학년_반_번호} (report·comprehensiveData 둘 다)
 *  - 성격: personalityTeacherReports (personalityResultId로 최신 검사와 연결)
 *  - KFD: kfd_tests 문서의 teacherAnalysis
 *  - 교우관계: relationshipTeacherReports (relationshipResultId로 최신 검사와 연결)
 */
import { getRiskLevelFromScore } from '../../lib/risk-level.js';
import { demoDrawingStyle, demoFamilyScene } from './demo-drawings.js';

// 학생마다 한두 줄의 관찰 메모. 보고서 문장이 학생마다 달라지는 뼈대다.
// good/watch는 문장 중간에 끼워 쓰는 짧은 말(강점 명사구 / 살펴볼 모습 꾸밈말).
const NOTES = {
  1: { good: '분위기를 이끄는 활발함', watch: '차례를 기다리기 어려워하는', strength: '운동과 몸으로 하는 활동을 좋아하고 친구들 사이에서 분위기를 이끕니다', care: '신이 나면 차례를 기다리기 어려워할 때가 있습니다' },
  2: { good: '친구 마음을 알아채는 섬세함', watch: '속마음을 먼저 말하지 못하는', strength: '그림과 상상하기를 좋아하고 친구의 마음을 잘 알아챕니다', care: '자기 생각보다 친구에게 먼저 양보하는 편이라 속마음을 놓치기 쉽습니다' },
  3: { good: '끝까지 파고드는 탐구심', watch: '새 친구에게 다가가기 망설이는', strength: '궁금한 것을 끝까지 파고드는 탐구심이 있습니다', care: '처음 만나는 친구에게 먼저 말을 거는 데 시간이 걸립니다' },
  4: { good: '모둠을 이끄는 책임감', watch: '부담을 혼자 안는', strength: '책임감이 강하고 모둠을 차분하게 이끄는 힘이 있습니다', care: '잘해야 한다는 부담을 혼자 안고 있을 때가 있습니다' },
  5: { good: '놀이를 만들어 내는 재치', watch: '마무리에서 집중이 흐트러지는', strength: '새로운 놀이를 잘 만들어 내고 친구들을 즐겁게 합니다', care: '마무리가 필요한 과제에서 집중이 흐트러질 때가 있습니다' },
  6: { good: '친구를 챙기는 성실함', watch: '평가를 앞두고 걱정이 커지는', strength: '성실하고 친구를 세심하게 챙깁니다', care: '시험과 평가를 앞두고 걱정이 커져 잠을 설친다고 합니다' },
  7: { good: '누구와도 어울리는 밝음', watch: '재미를 먼저 좇는', strength: '밝고 활발해 누구와도 금방 어울립니다', care: '규칙보다 재미를 먼저 좇을 때가 있습니다' },
  8: { good: '이야기를 들어 주는 다정함', watch: '싫다고 말하기 어려워하는', strength: '다정하고 친구의 이야기를 잘 들어 줍니다', care: '싫은 것을 싫다고 말하기 어려워합니다' },
  9: { good: '혼자서도 해내는 차분함', watch: '혼자 지내는 시간이 늘어난', strength: '가족과의 유대가 안정적이고 혼자서도 차분히 과제를 해냅니다', care: '최근 또래 관계에서 소외감을 느끼며 혼자 있는 시간이 늘었습니다' },
  10: { good: '계획을 지키는 꼼꼼함', watch: '계획이 바뀌면 당황하는', strength: '계획을 세워 꼼꼼하게 해내고 약속을 잘 지킵니다', care: '예상과 다르게 일이 흘러가면 당황할 때가 있습니다' },
  11: { good: '분명한 자기 의견', watch: '화를 참기 어려워하는', strength: '에너지가 넘치고 자기 의견이 분명합니다', care: '같은 모둠의 하은이와 자주 부딪히며 화를 참기 어려워합니다' },
  12: { good: '긍정적인 말과 손재주', watch: '여러 일을 한꺼번에 하다 지치는', strength: '요리와 만들기를 좋아하고 긍정적인 말을 잘 합니다', care: '여러 일을 한꺼번에 하려다 지칠 때가 있습니다' },
  13: { good: '묵묵히 해내는 성실함', watch: '도움을 먼저 청하지 못하는', strength: '조용히 자기 할 일을 해내는 성실함이 있습니다', care: '도움이 필요해도 먼저 요청하지 않는 편입니다' },
  14: { good: '또렷한 표현력', watch: '억울함을 자주 느끼는', strength: '표현력이 풍부하고 자기 생각을 또렷하게 말합니다', care: '예준이와의 갈등으로 억울함을 자주 표현합니다' },
  15: { good: '새 방법을 시도하는 창의성', watch: '설명이 짧아지는', strength: '아이디어가 많고 새로운 방법을 시도하는 것을 즐깁니다', care: '생각이 앞서 설명이 짧아질 때가 있습니다' },
  16: { good: '믿음을 주는 차분함', watch: '스스로에게 엄격한', strength: '차분하고 꼼꼼하며 친구들이 믿고 의지합니다', care: '스스로에게 높은 기준을 둡니다' },
  17: { good: '관심사에 몰입하는 힘', watch: '기분이 들쭉날쭉한', strength: '관심 있는 일에는 누구보다 깊이 몰입합니다', care: '감정 기록이 들쭉날쭉해 변화 관찰이 필요합니다' },
  18: { good: '가리지 않고 어울리는 꾸준함', watch: '의견을 아껴 두는', strength: '꾸준하고 친구를 가리지 않고 잘 어울립니다', care: '자기 의견을 말할 기회를 더 주면 좋겠습니다' },
  19: { good: '밖에서 빛나는 호기심', watch: '실내 활동에서 지루해하는', strength: '호기심이 많고 밖에서 하는 활동을 좋아합니다', care: '실내 활동에서는 지루함을 쉽게 느낍니다' },
  20: { good: '음악을 즐기는 감수성', watch: '속상함을 오래 담아 두는', strength: '음악을 좋아하고 감수성이 풍부합니다', care: '마음이 상하면 오래 담아 두는 편입니다' },
};

const nowIso = (ms) => new Date(ms).toISOString();
const sanitize = (school) => String(school).replace(/[^a-zA-Z0-9가-힣]/g, '');
const clampScore = (n) => Math.max(1, Math.min(10, Math.round(n)));
const avg = (list) => list.reduce((a, b) => a + b, 0) / list.length;

// 받침에 맞는 조사를 붙인다: withJosa('활발함', '을/를') → '활발함을'
function withJosa(word, pair) {
  const [withFinal, withoutFinal] = pair.split('/');
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const hasFinal = code >= 0 && code <= 11171 && code % 28 !== 0;
  return word + (hasFinal ? withFinal : withoutFinal);
}

// ── SCT ─────────────────────────────────────────────────────────────────
const SCT_DOMAINS = [
  ['familyRelations', 'family', '가족'],
  ['socialRelations', 'social', '친구 관계'],
  ['schoolLife', 'school', '학교생활'],
  ['selfConcept', 'self', '자기 자신'],
];

const SCT_BASE_SCORES = { family: 8, social: 7, school: 7, self: 8 };
const SCT_SCORE_OVERRIDES = {
  1: { social: 9, self: 9 },
  4: { school: 8, self: 9 },
  6: { school: 4, self: 6 },
  9: { family: 7, social: 3, school: 5, self: 5 },
  16: { family: 9, school: 9 },
};

const SCT_READING = {
  family: {
    high: '가족을 정서적 안전기지로 느끼고 있으며, 집에서 받는 지지가 학교생활의 힘이 되고 있습니다.',
    mid: '가족과의 관계는 대체로 안정적이지만, 속마음을 나누는 대화는 더 늘릴 여지가 있습니다.',
    low: '가족 안에서 충분히 이해받지 못한다고 느끼는 응답이 있어 살펴볼 필요가 있습니다.',
  },
  social: {
    high: '친구 관계에 자신감이 있고, 갈등이 생겨도 스스로 풀어 가려는 힘이 보입니다.',
    mid: '친구들과 무난하게 지내지만 새로운 관계를 시작할 때는 조심스러운 모습입니다.',
    low: '친구들이 자신을 잘 찾지 않는다고 느끼는 응답이 반복되어, 또래 관계에서의 소외감이 드러납니다.',
  },
  school: {
    high: '학교생활에 즐겁게 참여하고 있으며 어려운 과제도 도움을 청해 해결하려 합니다.',
    mid: '학교생활에 적응하고 있으나 발표나 시험 같은 평가 상황에서 긴장을 느낍니다.',
    low: '평가 상황에 대한 걱정이 커서 실력보다 불안이 앞서는 모습이 보입니다.',
  },
  self: {
    high: '자신이 잘하는 것과 좋아하는 것을 분명히 알고 있어 자아개념이 건강합니다.',
    mid: '자신의 장점을 알고 있지만, 스스로를 평가할 때 조심스러운 면이 있습니다.',
    low: '자신에 대한 평가가 낮아지는 시기로, 작은 성공 경험이 필요합니다.',
  },
};

// 실제 AI 보고서의 영역 분석은 2~3문장이다. 인용·해석 뒤에 붙는 교사 관찰 관점 한 문장.
const SCT_READING_NEXT = {
  family: {
    high: '가족 이야기를 할 때 표정이 밝아지는지, 가정의 경험이 친구 관계로 이어지는지 함께 살펴보면 강점을 더 잘 활용할 수 있습니다.',
    mid: '가족과 보내는 시간의 양보다 대화의 질이 중요하므로, 집에서 마음을 털어놓을 상대가 누구인지 확인해 보면 좋습니다.',
    low: '가정 상황을 단정하기보다 학생이 편하게 이야기할 수 있는 시간을 먼저 마련하는 것이 좋습니다.',
  },
  social: {
    high: '친구들 사이에서 맡고 있는 역할이 학생에게 부담이 되지 않는지도 가끔 확인해 주면 좋습니다.',
    mid: '익숙한 친구와는 편안하지만 새 모둠에서는 말수가 줄어드는지 관찰해 보면 지원 시점을 정하기 쉽습니다.',
    low: '쉬는 시간과 점심시간에 실제로 누구와 지내는지, 감정 기록에 같은 마음이 반복되는지 함께 확인할 필요가 있습니다.',
  },
  school: {
    high: '이 태도가 유지되도록 과정에 대한 구체적인 칭찬을 이어 가면 좋겠습니다.',
    mid: '긴장이 실제 수행을 방해하는 정도인지, 준비하면 나아지는 정도인지 구분해 보면 지원 방법을 정하기 쉽습니다.',
    low: '걱정이 수면이나 등교 같은 생활 전반으로 번지지 않았는지 1~2주 동안 함께 확인해 주세요.',
  },
  self: {
    high: '좋아하는 일과 꿈을 구체적으로 말할 수 있다는 점은 어려운 상황에서도 버틸 수 있는 힘이 됩니다.',
    mid: '잘한 일을 스스로 말해 보는 경험이 쌓이면 자신을 보는 시선이 더 단단해질 것입니다.',
    low: '실패 경험보다 해낸 경험을 떠올릴 수 있도록 작은 성공을 자주 확인시켜 주는 것이 필요합니다.',
  },
};

const SCT_RECOMMEND = {
  family: {
    high: '가정에서의 긍정적인 경험을 학급 활동(가족 소개, 주말 이야기 나누기)과 연결해 자신감을 넓혀 주세요.',
    mid: '가족과 함께한 일을 짧게 적어 오는 활동으로 가정과의 대화 계기를 만들어 주세요.',
    low: '보호자 상담으로 가정의 상황을 살피고, 학교에서 믿을 수 있는 어른과의 관계를 먼저 만들어 주세요.',
  },
  social: {
    high: '모둠 활동에서 친구들을 연결하는 역할을 맡겨 강점을 살려 주세요.',
    mid: '짝 활동처럼 부담이 적은 관계부터 경험을 쌓게 해 주세요.',
    low: '잘 맞을 만한 친구와 짝을 지어 주고, 쉬는 시간에 함께할 수 있는 역할(도서 도우미 등)을 마련해 주세요. 한두 주 뒤 감정 기록과 함께 변화를 다시 확인하세요.',
  },
  school: {
    high: '도전 과제나 친구 돕기 역할로 학습 동기를 이어 가게 해 주세요.',
    mid: '발표 전 미리 연습할 시간을 주고, 짧은 발표부터 성공 경험을 쌓게 해 주세요.',
    low: '평가 전 준비 방법을 함께 계획하고, 결과보다 노력한 과정을 구체적으로 칭찬해 주세요. 필요하면 평가 방식을 미리 안내해 불확실성을 줄여 주세요.',
  },
  self: {
    high: '잘하는 분야를 친구들에게 소개하는 기회를 주어 자부심을 키워 주세요.',
    mid: '스스로 정한 작은 목표를 이루었을 때 바로 알아봐 주세요.',
    low: '할 수 있는 작은 과제를 맡겨 성공 경험을 쌓게 하고, 잘한 점을 구체적으로 짚어 주세요.',
  },
};

// 학부모에게 드리는 영역별 가정 지원 문장(교사용 지도 방안과 따로 둔다).
const SCT_HOME_TIP = {
  family: '주말에 가족이 함께하는 짧은 활동을 정해 아이가 가족 안에서 편안함을 느끼게 해 주세요.',
  social: '요즘 누구와 놀았는지 부담 없이 물어보고, 친구를 집에 초대할 기회를 만들어 주세요.',
  school: '결과보다 준비한 과정을 칭찬하고, 걱정되는 일은 함께 계획을 세워 작게 나눠 주세요.',
  self: '아이가 잘하는 일을 가족 앞에서 보여 줄 기회를 만들어 자신감을 키워 주세요.',
};

const band = (score) => (score >= 7 ? 'high' : score >= 5 ? 'mid' : 'low');

function quoteAnswers(responses, category, count = 2) {
  const picked = Object.values(responses || {}).filter((r) => r.category === category).slice(0, count);
  return picked.map((r) => `'${r.question}…' 문장에 "${r.answer}"`).join(', ');
}

function buildSctAnalysis(test, n, analysisDate) {
  const scores = { ...SCT_BASE_SCORES, ...(SCT_SCORE_OVERRIDES[n] || {}) };
  const note = NOTES[n];
  const result = {};
  SCT_DOMAINS.forEach(([field, category]) => {
    const score = scores[category];
    const quotes = quoteAnswers(test.responses, category);
    result[field] = {
      score,
      analysis: `${quotes ? `${quotes}라고 답했습니다. ` : ''}${SCT_READING[category][band(score)]} ${SCT_READING_NEXT[category][band(score)]}`,
      recommendations: SCT_RECOMMEND[category][band(score)],
    };
  });
  const totalScore = n === 9 ? 4 : clampScore(avg(Object.values(scores)));
  const lowest = SCT_DOMAINS.reduce((a, b) => (scores[a[1]] <= scores[b[1]] ? a : b));
  const highest = SCT_DOMAINS.reduce((a, b) => (scores[a[1]] >= scores[b[1]] ? a : b));
  const name = test.student.name;
  const lowNeedsCare = scores[lowest[1]] < 7;
  // 실제 AI 종합평가는 네 문단(특성·주의 영역·지도 포인트·향후 방향) 각 2~3문장이다.
  const overallAssessment = [
    `${name} 학생은 ${note.strength}. 문장완성 응답 전반에서 ${highest[2]} 영역이 가장 안정적으로 나타났으며, 자신의 경험을 자기 말로 풀어 쓰는 힘이 있습니다. 특히 ${withJosa(note.good, '은/는')} 학급 생활에서도 강점으로 활용할 수 있습니다.`,
    lowNeedsCare
      ? `${lowest[2]} 영역은 다른 영역보다 점수가 낮아 주의 깊게 지원할 필요가 있습니다. ${SCT_READING[lowest[1]][band(scores[lowest[1]])]} 평소 관찰에서도 ${note.care}.`
      : `${lowest[2]} 영역은 상대적으로 덜 드러났지만 걱정할 수준은 아닙니다. 다만 평소 관찰에서 ${note.care}. 이런 모습이 특정 상황에서 반복되는지 지켜볼 필요가 있습니다.`,
    `${name} 학생을 지도할 때는 ${note.watch} 순간을 미리 알아차리고 짧게 기다려 주는 것이 도움이 됩니다. 잘한 점은 결과보다 과정을 구체적으로 짚어 칭찬하면 동기가 오래 유지됩니다.`,
    lowNeedsCare
      ? `${lowest[2]} 영역의 변화를 2~4주 간격으로 감정 기록·교사 관찰과 함께 확인하고, 필요하면 보호자 상담으로 연결해 주세요. 강점인 ${highest[2]} 영역의 경험을 지렛대로 삼으면 부담 없이 변화를 이끌 수 있습니다.`
      : `지금의 안정적인 적응이 이어지도록 강점을 살릴 수 있는 역할을 맡기고, 새 학기·모둠 변경처럼 환경이 바뀌는 시기에는 한 번 더 살펴봐 주세요. 학생 스스로 정한 작은 목표를 이루는 경험이 자신감을 더 단단하게 해 줄 것입니다.`,
  ].join('\n\n');
  return {
    ...result,
    overallAssessment,
    observationPoints: [],
    homeSupportSuggestions: [
      `1. 하루 한 번 5분 대화 - ${test.student.name} 학생이 오늘 있었던 일 가운데 좋았던 일과 힘들었던 일을 하나씩 이야기하게 해 주세요.`,
      `2. ${lowest[2]} 영역 살피기 - ${SCT_HOME_TIP[lowest[1]]}`,
      `3. 강점 알아봐 주기 - ${withJosa(note.good, '이/가')} 드러날 때 구체적으로 칭찬해 주세요.`,
    ].join('\n'),
    totalScore,
    riskLevel: getRiskLevelFromScore(totalScore),
    analysisDate,
    studentInfo: { name: test.student.name, grade: test.student.grade, class: test.student.class, number: n },
  };
}

// ── HTP ─────────────────────────────────────────────────────────────────
const HTP_SCORE = { 2: 8, 4: 8, 6: 6, 9: 4, 11: 6, 12: 7, 14: 6, 16: 9 };

function htpAnswer(test, part, index) {
  return test.answers?.[part]?.[index]?.answer || '';
}

function buildHtpAnalysis(test, n, analysisDate) {
  const score = HTP_SCORE[n] ?? 7;
  const lonely = n === 9;
  const name = test.studentInfo.name;
  const domain = (analysisHigh, analysisLow, rec) => ({
    score: lonely ? Math.min(score + 1, 5) : score,
    analysis: lonely ? analysisLow : analysisHigh,
    recommendations: rec,
  });
  return {
    houseInterpretation: `집에 사는 사람을 묻자 "${htpAnswer(test, 'house', 0)}"라고 답했고, 가장 편안한 곳은 "${htpAnswer(test, 'house', 1)}"라고 설명했습니다. 편안한 장소를 이유와 함께 말할 수 있다는 점은 집을 쉴 수 있는 곳으로 경험하고 있을 가능성을 보여 줍니다. 마음에 드는 부분으로는 "${htpAnswer(test, 'house', 2)}"를 꼽아, 집에 대한 긍정적인 기억을 대화의 출발점으로 삼을 수 있습니다. 다만 문이나 창문의 수, 집의 크기만으로 가정의 소통 상태를 판단하지 않으며, 실제 생활 경험은 학생의 말로 확인합니다.`,
    treeInterpretation: lonely
      ? `나무의 나이를 묻자 "${htpAnswer(test, 'tree', 0)}"라고 답했고, 나무가 할 말로는 「${htpAnswer(test, 'tree', 1)}」를 떠올렸습니다. 나무에 자신의 바람을 실어 말했다면, 곁에 누군가가 있기를 바라는 마음이 담겨 있을 수 있습니다. 나무 위에 사는 것으로 "${htpAnswer(test, 'tree', 2)}"를 말한 점은 함께 지내는 존재에 대한 관심으로도 읽힙니다. 가지나 줄기의 모양만으로 같은 결론을 내리지는 않으며, 또래 관계 경험을 직접 물어 확인합니다.`
      : `나무의 나이를 묻자 "${htpAnswer(test, 'tree', 0)}"라고 답했고, 나무가 할 말로는 「${htpAnswer(test, 'tree', 1)}」를 떠올렸습니다. 나무의 형태보다 이 설명을 중심으로 학생이 지금 바라는 것과 기대하는 것을 더 물어볼 수 있습니다. 나무 위에 "${htpAnswer(test, 'tree', 2)}"라고 답한 것처럼 주변의 생명과 관계를 함께 떠올리는 모습은 환경을 따뜻하게 바라보는 시선과 연결될 수 있습니다. 성장 욕구나 적응력은 그림 하나보다 평소 생활 모습과 함께 판단합니다.`,
    personInterpretation: lonely
      ? `사람 그림에 대해 "${htpAnswer(test, 'person', 0)}"라고 답했습니다. 누군가를 기다리는 모습은 또래와 연결되고 싶은 마음을 보여 줍니다. 행복할 때로는 "${htpAnswer(test, 'person', 1)}"를, 잘하는 것으로는 "${htpAnswer(test, 'person', 2)}"를 말해 자신의 즐거움과 강점은 분명히 알고 있습니다. 이 강점을 친구들과 나눌 기회가 생기면 기다리는 마음이 다가가는 경험으로 바뀔 수 있습니다.`
      : `사람의 생각은 "${htpAnswer(test, 'person', 0)}", 행복할 때는 "${htpAnswer(test, 'person', 1)}"라고 답했습니다. 두 설명을 함께 읽으며 현재 마음에 걸리는 일과 편안해지는 조건을 탐색할 수 있습니다. 잘하는 것으로 "${htpAnswer(test, 'person', 2)}"를 꼽은 점은 자기 강점을 인식하고 있다는 단서입니다. 표정이나 크기만으로 자기상을 확정하지 않으며, 그림 속 인물과 자신이 닮은 점을 직접 물어보면 더 정확히 이해할 수 있습니다.`,
    developmentalLevel: domain(
      `집·나무·사람을 모두 끝까지 그리고 각 질문에 자기 말로 답했습니다. 질문의 뜻을 이해하고 이유를 덧붙여 설명하는 모습은 학년에 맞는 사고와 표현 능력을 보여 줍니다. 그림의 완성도는 시간·흥미·연습 경험의 영향을 받으므로 이 자료만으로 발달 수준을 판정하지 않습니다.`,
      '세 그림을 모두 마치고 질문에 답했으며, 답변에는 자신의 바람이 분명하게 담겨 있습니다. 그림이 작고 간단한 편이지만 이런 표현만으로 발달 지연이나 위축을 판단하지 않습니다. 시간이 충분했는지, 더 그리고 싶은 부분이 있었는지 학생에게 확인해 봅니다.',
      '그림을 설명하는 기회를 주어 생각을 말로 정리하는 경험을 넓혀 주세요.'),
    emotionalExpression: domain(
      `흑백 연필로 표현했으며 관찰할 표현 양상은 ${demoDrawingStyle(n)}입니다. 답변에서는 "${htpAnswer(test, 'person', 1)}"처럼 즐거운 경험을 구체적으로 떠올리는 모습이 보입니다. 선의 진하기나 지운 흔적만으로 불안을 판단하지 않으며, 정서 경험은 학생의 설명을 통해 확인합니다.`,
      '그림의 여백과 작은 크기는 관찰 사실이고, 외로움의 근거는 학생이 친구를 기다린다고 설명한 답변입니다. 즐거운 순간도 함께 말할 수 있어 감정 표현 자체는 막혀 있지 않습니다. 최근 감정 기록(외로움·속상함)과 함께 보면 또래 관계에서의 아쉬움이 반복되고 있을 가능성이 있습니다.',
      lonely ? '감정 기록과 함께 요즘 마음을 짧게 나누는 시간을 가져 주세요.' : '좋아하는 활동을 그림일기로 남기게 해 주세요.'),
    environmentalPerception: domain(
      `집에서 편안한 장소와 나무가 살아가는 이야기를 자기 말로 설명했습니다. 가족과 함께하는 장면을 떠올리며 집을 쉴 수 있는 곳으로 표현한 점이 눈에 띕니다. 실제 생활에서 느끼는 편안함과 차이가 있는지는 평소 대화로 확인합니다.`,
      '집은 편안하다는 답과 친구를 기다린다는 답이 함께 있습니다. 가정은 안정적인 지지 기반으로 보이는 반면, 학교에서의 소속감은 아직 충분하지 않을 수 있습니다. 가정과 학교에서의 경험을 나누어 들어 봅니다.',
      lonely ? '학급에서 소속감을 느낄 수 있는 역할을 맡겨 주세요.' : '좋아하는 장소를 친구에게 소개하는 활동을 권합니다.'),
    selfProjection: domain(
      `사람의 생각과 좋아하는 활동에 대한 답변을 강점 대화에 활용할 수 있습니다. 잘하는 것을 분명히 말할 수 있다는 점은 건강한 자기 인식의 단서입니다. 그림의 크기는 자기 가치와 동일하지 않으므로, 학생이 스스로를 어떻게 소개하는지 함께 들어 봅니다.`,
      '작은 사람 그림만으로 위축을 단정하지 않습니다. 친구와 연결되고 싶다는 답변에 주목해 실제 또래 경험을 확인합니다. 잘하는 것을 말할 수 있으므로, 그 강점을 친구들 앞에서 보여 줄 기회가 자존감 회복에 도움이 될 수 있습니다.',
      lonely ? '잘하는 것을 친구들 앞에서 보여 줄 작은 기회를 마련해 주세요.' : '자신의 강점을 말로 표현해 보게 해 주세요.'),
    formalAnalysis: { house: {}, tree: {}, person: {} },
    contentAnalysis: { house: {}, tree: {}, person: {} },
    overallAssessment: lonely
      ? `${name} 학생은 가정에서는 안정감을 느끼지만, 그림과 답변 곳곳에서 친구를 기다리는 마음과 외로움이 드러납니다. 집과 가족을 편안한 곳으로 설명한 점은 중요한 보호 요인입니다. 반면 나무와 사람 그림에 대한 답변에서는 또래와 함께하고 싶은 바람이 반복해서 나타납니다. 최근 감정 기록(외로움·속상함)과도 일치하므로 또래 관계 지원을 우선 권합니다. 쉬는 시간의 실제 모습과 감정 기록의 변화를 1~2주 간격으로 함께 확인해 주세요.`
      : `${name} 학생은 ${NOTES[n].strength}. 세 그림 모두를 끝까지 완성하고 질문마다 이유를 덧붙여 답해, 자신의 생각을 표현하는 데 적극적인 모습을 보였습니다. 가상 학급의 기존 기록에서는 이 강점과 함께 살펴볼 모습도 있습니다. ${NOTES[n].care}. 그림의 표현 양상은 ${demoDrawingStyle(n)}이며, 정서 상태는 학생 답변과 평소 관찰을 함께 확인해야 합니다.`,
    homeSupport: [],
    homeSupportSuggestions: lonely
      ? '1. 학교에서 누구와 이야기했는지 부담 없이 물어봐 주세요. 캐묻기보다 하루 한 번 짧게 묻는 것이 아이가 편하게 말하는 데 도움이 됩니다.\n2. 주말에 친구 한 명을 초대해 함께 노는 기회를 만들어 주세요. 학교 밖에서 쌓은 친밀감이 교실에서 먼저 다가가는 용기로 이어질 수 있습니다.\n3. 아이가 외롭다고 말하면 해결책보다 공감을 먼저 해 주세요. "그랬구나, 속상했겠다"는 한마디가 마음을 털어놓는 통로를 열어 줍니다.'
      : `1. 아이가 그린 그림에 대해 이야기를 나누며 생각을 표현하게 해 주세요. 그림을 평가하기보다 "이 사람은 무슨 생각을 할까?"처럼 물어보면 속마음을 자연스럽게 들을 수 있습니다.\n2. ${NOTES[n].watch} 모습이 보이면 기다려 주고 격려해 주세요. 결과보다 노력한 과정을 짚어 주면 스스로 조절하는 힘이 자랍니다.\n3. 가족이 함께하는 짧은 활동을 정기적으로 만들어 주세요. 그림에서 집을 편안한 곳으로 설명한 만큼, 이 경험이 꾸준히 이어지면 정서적 안정감이 더 단단해집니다.`,
    schoolSupportSuggestions: lonely
      ? '1. 잘 맞는 친구와 짝 활동을 배치해 주세요. 관계의 출발점을 교사가 자연스럽게 만들어 주는 것이 가장 부담이 적습니다.\n2. 쉬는 시간에 함께할 역할(도서 도우미 등)을 맡겨 주세요. 역할이 있으면 혼자 있는 시간이 줄고 친구와 말을 나눌 계기가 생깁니다.\n3. 1~2주 뒤 감정 기록과 교우관계 검사로 변화를 다시 확인해 주세요. 외로움이 계속되면 개별 상담으로 연결합니다.'
      : '1. 강점을 살릴 수 있는 역할을 모둠에서 맡겨 주세요. 잘하는 일로 친구들에게 인정받는 경험이 자신감을 키웁니다.\n2. 그림·만들기 결과물을 친구들에게 소개할 기회를 주세요. 자기 생각을 말로 설명하는 연습이 되고 표현의 폭도 넓어집니다.\n3. 정기적으로 감정 기록을 함께 살펴봐 주세요. 작은 변화를 일찍 알아차리면 필요한 지원을 제때 할 수 있습니다.',
    totalScore: score,
    riskLevel: getRiskLevelFromScore(score),
    analysisDate,
    studentInfo: { name, grade: test.studentInfo.grade, class: test.studentInfo.class, number: n },
    drawings: test.drawings,
    responses: test.answers,
  };
}

// ── 종합(SCT+HTP) ───────────────────────────────────────────────────────
function buildComprehensive(n, name, sct, htp, reportDate) {
  const overallScore = clampScore((sct.totalScore + htp.totalScore) / 2);
  const riskLevel = getRiskLevelFromScore(overallScore);
  const note = NOTES[n];
  const lonely = n === 9;
  const domainScores = {
    cognitive: { score: clampScore(sct.schoolLife.score), content: sct.schoolLife.analysis },
    emotional: { score: clampScore(htp.emotionalExpression.score), content: `${htp.emotionalExpression.analysis} 교실에서는 ${note.care}.` },
    social: { score: clampScore(sct.socialRelations.score), content: sct.socialRelations.analysis },
    selfConcept: { score: clampScore((sct.selfConcept.score + htp.selfProjection.score) / 2), content: `${sct.selfConcept.analysis} ${lonely ? '그림검사에서도 잘하는 것은 분명히 말했지만 친구를 기다리는 마음이 함께 드러나, 또래 속에서 인정받는 경험이 자존감 회복에 중요합니다.' : '그림검사에서도 잘하는 것을 분명히 말해 건강한 자기 인식이 함께 확인됩니다.'}` },
  };
  const report = {
    keyInsights: [
      `1. ${note.strength}. 문장완성검사의 자기 영역과 그림검사의 사람 그림 답변 모두에서 이 강점이 확인되어, 학급 활동에서 역할로 살려 주기 좋습니다.`,
      `2. ${lonely ? '문장완성과 그림 모두에서 또래 관계의 외로움이 일관되게 나타납니다. 가족 영역은 안정적이어서, 가정의 지지를 바탕으로 학교에서의 연결 경험을 늘리는 것이 핵심입니다.' : '문장완성과 그림 결과가 서로 일치해 안정적인 적응 상태로 보입니다. 가족을 편안한 곳으로 설명하고 학교생활에도 무난히 참여하고 있어 정서적 기반이 튼튼합니다.'}`,
      `3. 관찰 포인트: ${note.care}. 두 검사 모두 이 모습의 원인을 확정하지는 않으므로, 감정 기록과 평소 관찰로 반복 여부를 확인해 주세요.`,
    ].join('\n'),
    studentProfile: [
      `**[인지적특성]** ${domainScores.cognitive.content}`,
      `**[정서적특성]** ${domainScores.emotional.content}`,
      `**[사회적특성]** ${domainScores.social.content}`,
      `**[자아개념]** ${domainScores.selfConcept.content}`,
    ].join('\n'),
    classroomStrategy: lonely
      ? '1. 잘 맞는 친구와 짝 활동을 먼저 배치해 관계의 출발점을 만들어 주세요. 교우관계 검사에서 학생이 고른 친구부터 짝을 지으면 부담이 적습니다.\n2. 쉬는 시간에 맡을 수 있는 역할을 주어 자연스럽게 어울리게 해 주세요. 도서 도우미나 놀이 준비처럼 친구와 말을 나눌 계기가 있는 역할이 좋습니다.\n3. 감정 기록을 주 1회 함께 살펴보고 필요하면 상담으로 연결해 주세요. 외로움이 2주 이상 이어지면 보호자와도 상황을 공유합니다.\n4. 한 달 뒤 교우관계 검사로 변화를 확인해 주세요. 받은 선택이 생겼는지, 감정 기록이 달라졌는지 함께 비교합니다.'
      : `1. ${withJosa(note.good, '을/를')} 살릴 수 있는 모둠 역할을 맡겨 주세요. 강점으로 인정받는 경험이 학급 소속감을 키웁니다.\n2. ${note.watch} 순간에는 짧게 기다려 주고 구체적으로 격려해 주세요. 미리 약속한 신호를 정해 두면 학생이 스스로 조절하기 쉽습니다.\n3. 좋아하는 활동을 학습과 연결해 동기를 이어 가게 해 주세요. 그림검사에서 말한 즐거운 경험을 글쓰기나 발표 주제로 활용할 수 있습니다.\n4. 한 학기에 두세 번 감정 기록과 검사 결과를 함께 살펴보며 변화를 확인해 주세요. 새 모둠·새 학기처럼 환경이 바뀌는 시기에 특히 도움이 됩니다.`,
    overallRiskLevel: riskLevel,
    overallScore,
    fullReport: `${name} 학생의 문장완성검사(${sct.totalScore}점)와 집-나무-사람 그림검사(${htp.totalScore}점)를 함께 살펴본 결과입니다. ${sct.overallAssessment} ${htp.overallAssessment}`,
    reportDate,
    sctAnalysis: sct,
    htpAnalysis: htp,
    testsIncluded: ['sct', 'htp'],
    scoreExplanation: `SCT ${sct.totalScore}점과 HTP ${htp.totalScore}점을 평균해 종합 ${overallScore}점(${riskLevel === 'attention' ? '관심 필요' : riskLevel === 'normal' ? '성장중' : riskLevel === 'good' ? '건강함' : '매우 건강함'})으로 판단했습니다.`,
    scoreBreakdown: { sctScore: sct.totalScore, htpScore: htp.totalScore, baseScore: overallScore, consistencyWeight: 1, finalScore: overallScore, grade: 4, evaluationMethod: 'SCT·HTP 균형 평가' },
    domainScores,
  };
  return report;
}

// ── 성격돋보기 교사용 ────────────────────────────────────────────────────
// [높을 때, 낮을 때] — '○○ 학생은 A, B 학생입니다'로 이어 붙이는 꾸밈말.
const TRAIT_TEXT = {
  extraversion: ['사람들과 어울리며 에너지를 얻는', '혼자 차분히 생각하는 시간을 좋아하는'],
  agreeableness: ['친구를 배려하고 협력을 중요하게 여기는', '자기 기준이 분명해 쉽게 휩쓸리지 않는'],
  conscientiousness: ['계획을 세워 끝까지 해내는', '자유롭게 여러 가지를 시도하는'],
  neuroticism: ['감정을 섬세하게 느끼고 걱정이 많은', '마음이 안정적이고 스트레스를 잘 이겨내는'],
  openness: ['새로운 것에 호기심이 많은', '익숙하고 안정된 방식을 편안해하는'],
};

function traitSentences(scores) {
  return Object.entries(TRAIT_TEXT).map(([trait, [high, low]]) => {
    const v = Number(scores[trait]) || 3;
    return { trait, v, text: v >= 3.5 ? high : v <= 2.8 ? low : null };
  }).filter((t) => t.text);
}

function buildPersonalityTeacherReport(result, n, timestamp) {
  const name = result.name;
  const s = result.scores;
  const notable = traitSentences(s);
  const note = NOTES[n];
  const worried = (Number(s.neuroticism) || 3) >= 3.5;
  const v = (trait) => Number(s[trait]) || 3;
  const outgoing = v('extraversion') >= 3.5;
  const planful = v('conscientiousness') >= 3.5;
  const kind = v('agreeableness') >= 3.5;
  const curious = v('openness') >= 3.5;
  const score = (trait) => v(trait).toFixed(1);
  const ranked = Object.keys(TRAIT_TEXT).filter((t) => t !== 'neuroticism').sort((a, b) => v(b) - v(a));
  const LABEL = { extraversion: '외향성', agreeableness: '친화성', conscientiousness: '성실성', neuroticism: '정서 민감성', openness: '개방성' };
  // 실제 AI 보고서처럼 '핵심 조합/종합 해석', 네 가지 교실 장면, 강점·조건·전략·지표로 나눠 쓴다.
  // 각 줄의 '라벨:'은 PersonalityTeacherReportView가 굵은 제목으로 바꿔 보여 준다.
  const overallPersonality = [
    `${name} 학생은 ${notable.length ? notable.map((t) => t.text).join(', ') : '다섯 가지 성격 특성이 고르게 나타나는'} 학생입니다. 교실에서도 ${note.strength}.`,
    `핵심 조합: ${LABEL[ranked[0]]}(${score(ranked[0])}점)과 ${LABEL[ranked[1]]}(${score(ranked[1])}점)이 상대적으로 높게 나타납니다. ${outgoing ? '사람들과 함께할 때 힘을 얻는 성향' : '혼자 생각을 정리할 때 힘을 얻는 성향'}이 ${planful ? '맡은 일을 끝까지 챙기는 꼼꼼함' : '여러 가지를 자유롭게 시도하는 유연함'}과 만나, 학습과 관계에서 ${planful ? '믿고 맡길 수 있는 모습' : '새로운 아이디어를 내는 모습'}으로 드러날 가능성이 큽니다.`,
    `종합 해석: ${withJosa(note.good, '은/는')} 학생이 활용할 수 있는 가장 큰 자원입니다. ${worried ? `다만 정서 민감성이 ${score('neuroticism')}점으로 높은 편이어서 평가·실수·갈등 상황에서 부담이 빠르게 커질 수 있습니다` : `정서 민감성은 ${score('neuroticism')}점으로 안정적인 편입니다. 다만 ${note.care}`}. 이 결과는 자기보고에 기초한 가설이므로 실제 교실 관찰로 확인해 주세요.`,
  ].join('\n');
  const classroomBehavior = [
    `학습 참여: ${outgoing ? '모둠 활동과 토의에서 먼저 의견을 내고 분위기를 이끄는 모습' : '발표보다 글이나 그림으로 생각을 표현할 때 더 편안해하는 모습'}이 예상됩니다. ${planful ? '과제를 시작하면 끝까지 마무리하려는 편이므로 역할과 마감을 분명히 주면 좋습니다.' : '과제를 작은 단계로 나눠 주면 끝까지 해내기 쉽습니다.'}`,
    `또래 관계: ${kind ? '친구의 마음을 살피고 양보하는 편이라 협력 활동에서 갈등을 줄이는 역할을 합니다. 반면 자기 의견을 뒤로 미루다 속상함을 쌓아 둘 수 있습니다.' : '자기 기준이 분명해 쉽게 휩쓸리지 않습니다. 의견이 부딪히는 상황에서는 상대의 입장을 한 번 더 들어 보도록 도와주면 좋습니다.'}`,
    `교사와의 상호작용: ${planful ? '규칙과 안내를 잘 따르고 피드백을 성실히 반영하는 편입니다.' : '새로운 요구에는 금방 흥미를 보이지만 반복되는 규칙은 지루해할 수 있습니다.'} ${worried ? '도움이 필요해도 먼저 말하지 못할 수 있으니 교사가 짧게 먼저 확인해 주세요.' : '도움이 필요할 때 비교적 편하게 요청할 수 있습니다.'}`,
    `정서 조절: ${worried ? '시험이나 발표 전에 말수가 줄거나 표정이 굳는 신호가 나타날 수 있습니다. 미리 순서와 방법을 안내하면 긴장이 줄어듭니다.' : '실수나 갈등이 있어도 비교적 빨리 회복하는 편입니다. 다만 감정을 드러내지 않고 넘어가는지 가끔 확인해 주세요.'}`,
  ].join('\n');
  const growthPotential = [
    `강점: ${withJosa(note.good, '을/를')} 살려 ${curious ? '새로운 활동을 제안하거나 친구들에게 아이디어를 나누는 장면' : '모둠의 약속을 지키고 마무리를 돕는 장면'}에서 크게 성장할 수 있습니다.`,
    `부담이 커지는 조건: ${note.care}. ${worried ? '평가가 연달아 있거나 결과가 공개되는 상황에서 초기 신호(질문 줄어듦, 잦은 확인)를 살펴 주세요.' : '역할이 갑자기 바뀌거나 기대가 모호할 때 초기 신호가 나타날 수 있습니다.'}`,
    `지도 전략: ① 활동 시작 전 1분 동안 순서를 미리 안내합니다. ② 모둠 활동에서 ${outgoing ? '발표·진행' : '기록·정리'} 역할을 맡겨 강점으로 참여하게 합니다. ③ 하루 한 번 잘한 과정을 구체적으로 짚어 말해 줍니다.`,
    `관찰 지표: 2~4주 동안 ① 스스로 질문하거나 도움을 요청한 횟수, ② 모둠 활동에서 의견을 낸 횟수, ③ 감정 기록에서 ${worried ? '걱정·긴장' : '즐거움·편안함'} 감정의 변화를 확인합니다.`,
  ].join('\n');
  return {
    personalityResultId: result.id,
    studentInfo: { school: result.school, grade: result.grade, class: result.class, number: n, name },
    scores: s,
    answers: result.answers,
    aiAnalysis: {
      overallPersonality,
      classroomBehavior,
      growthPotential,
      familySupport: [
        `하루 있었던 일 나누기\n• 이유: ${name} 학생이 자기 마음을 말로 정리하는 연습이 됩니다. ${outgoing ? '이야기하며 힘을 얻는 성향이라 대화 자체가 정서적 충전이 됩니다.' : '혼자 생각을 정리하는 성향이라 편안한 대화 시간이 따로 있으면 속마음을 꺼내기 쉽습니다.'}\n• 실행방법: 저녁 식사 때나 잠들기 전에 좋았던 일과 아쉬웠던 일을 하나씩 이야기해 주세요. 해결책을 바로 주기보다 "그랬구나"로 먼저 들어 주세요.`,
        `강점 칭찬하기\n• 이유: 자신의 ${withJosa(note.good, '을/를')} 스스로 알게 되면 어려운 상황에서도 버틸 힘이 생깁니다.\n• 실행방법: 결과보다 과정을 구체적으로 짚어 칭찬해 주세요. 예: "끝까지 다시 해 보는 모습이 멋졌어." 일주일에 두세 번이면 충분합니다.`,
        worried
          ? '걱정 노트 함께 쓰기\n• 이유: 정서 민감성이 높은 편이라 막연한 걱정이 커지기 쉽습니다. 걱정을 적으면 구체적인 할 일로 바꿀 수 있습니다.\n• 실행방법: 걱정이 생긴 날 노트에 적고, 할 수 있는 일 한 가지를 함께 정해 보세요. 다음 날 그 일을 해 봤는지 짧게 확인합니다.'
          : '새로운 경험 함께하기\n• 이유: 호기심과 자신감을 함께 키울 수 있습니다. 낯선 일을 가족과 함께 해 보면 실패에 대한 부담도 줄어듭니다.\n• 실행방법: 한 달에 한 번 가족이 처음 해 보는 활동(새 요리, 새 산책길 등)을 정해 보세요. 아이가 계획을 직접 세우게 하면 더 좋습니다.',
      ],
    },
    timestamp,
    createdBy: '김하늘',
  };
}

// ── KFD 교사용 ──────────────────────────────────────────────────────────
function kfdAnswer(test, id) {
  return (test.answers || []).find((a) => a.id === id)?.answer || '';
}

function buildKfdTeacherAnalysis(test, n) {
  const name = test.studentInfo.name;
  const omitted = kfdAnswer(test, 'omitted');
  const scene = demoFamilyScene(n);
  const feeling = kfdAnswer(test, 'feelings');
  const needsConversation = [6, 9, 11, 14].includes(n);
  return {
    summary: `${name} 학생은 "${kfdAnswer(test, 'doing')}"라고 그림을 설명했습니다. "${feeling}"라는 답을 함께 보면 가족과 지내는 경험 및 현재 마음을 더 탐색할 수 있습니다. 표현 양상은 ${scene.style}이며 그림의 완성도나 가족 수만으로 관계의 질을 판단하지 않습니다. 아래 내용은 학생의 설명과 평소 관찰을 함께 확인할 상담 가설입니다.`,
    areas: {
      actions: {
        observed: `${scene.observed}. 학생 설명: "${kfdAnswer(test, 'doing')}"`,
        interpretation: '익숙하거나 기억에 남은 일상을 선택했을 수 있습니다. 같은 활동은 친밀감, 서로 다른 활동은 갈등이라고 곧바로 해석하지 않습니다.',
        note: '실제로 자주 하는 일인지, 바라는 장면인지 먼저 물어봅니다.',
      },
      styles: {
        observed: `흑백 연필 표현이며 ${scene.style}이 특징입니다.`,
        interpretation: '선의 양·크기·덧그림에는 시간, 흥미, 그림 경험도 영향을 줍니다. 작은 그림이나 진한 선만으로 불안·위축을 확정할 수 없습니다.',
        note: '시간이 충분했는지, 고치고 싶었던 부분이 무엇인지 학생에게 확인합니다.',
      },
      symbols: {
        observed: `장면은 ${scene.observed}으로 구성되어 있습니다.`,
        interpretation: '사물과 배치는 일상 행동을 설명하기 위한 요소일 수 있으며, 상징적 의미는 학생의 말을 듣기 전에는 알 수 없습니다.',
        note: '가장 이야기하고 싶은 물건이나 인물을 골라 설명하도록 합니다.',
      },
      dynamics: {
        observed: `그린 순서: "${kfdAnswer(test, 'order')}" / 가까운 사람: "${kfdAnswer(test, 'ai_3')}"`,
        interpretation: '먼저 떠오른 행동이나 배치 계획이 그린 순서에 영향을 주었을 수 있습니다. 순서를 애정의 순위로 해석하지 않습니다.',
        note: '현재 가족과 함께하고 싶은 일과 혼자 쉬고 싶은 시간도 함께 물어봅니다.',
      },
      figures: {
        observed: `그린 사람: "${kfdAnswer(test, 'who')}" / 빠진 사람: "${omitted}"`,
        interpretation: '학생이 자신의 가족이라고 설명한 구성원을 기준으로 이해합니다. 가족 수, 한부모·조부모 동거 여부 자체는 적응이나 위험도의 근거가 아닙니다.',
        note: '함께 사는 사람과 가깝게 지내는 사람을 학생의 표현으로 확인하고 특정 가족 형태를 전제하지 않습니다.',
      },
    },
    strengths: [`가상 학급의 기존 기록에서 보이는 강점: ${NOTES[n].strength}.`, '자신의 가족과 일상 장면을 설명하고 원하는 시간을 말로 표현했습니다.'],
    attentionPoints: needsConversation
      ? [`학생 답변: "${feeling}"`, `${NOTES[n].care}. 이런 경험이 반복되는지 평소 모습과 함께 확인합니다.`]
      : ['간단한 그림이나 가족 형태 자체에 의미를 부여하지 않고, 학생이 이 장면을 고른 이유를 먼저 확인합니다.'],
    homeConnection: [`학생이 제안한 활동인 '${scene.activity}'를 가족의 상황과 가능한 시간에 맞게 선택하도록 권합니다.`, '함께하기 어려운 날에는 짧은 대화나 안부 나누기로 조정하고, 학생에게 참여를 강요하지 않습니다.'],
    riskLevel: needsConversation ? 'normal' : 'good',
    safetyNote: '그림검사는 진단이 아닙니다. 학생의 답변·감정 기록·교사 관찰을 함께 확인하세요.',
  };
}

// ── 교우관계 교사용 ─────────────────────────────────────────────────────
const CATEGORY_LABEL = { trust: '신뢰', study: '학업', leader: '리더십', support: '지지', play: '놀이' };

function buildRelationshipFacts(rel, monthResults, nameByDocId, nameByNumber) {
  const n = rel.studentNumber;
  const choices = rel.choices || {};
  const selectionsByCategory = {};
  const selected = new Set();
  Object.entries(CATEGORY_LABEL).forEach(([key, label]) => {
    const names = (choices[key] || []).filter((id) => id && id !== 'none').map((id) => nameByDocId[id] || id);
    if (names.length) selectionsByCategory[label] = names;
    names.forEach((x) => selected.add(x));
  });
  const avoidReasons = choices.avoidReasons || {};
  const avoid = Object.entries(avoidReasons).map(([id, reason]) => ({ friend: nameByDocId[id] || id, reason: String(reason || '') }));
  const myDocId = `demo-s${String(n).padStart(2, '0')}`;
  const incoming = [];
  const incomingAvoid = [];
  monthResults.forEach((other) => {
    if (other.studentNumber === n) return;
    const oc = other.choices || {};
    Object.keys(CATEGORY_LABEL).forEach((key) => {
      if ((oc[key] || []).includes(myDocId)) {
        incoming.push({ fromNumber: other.studentNumber, fromName: nameByNumber[other.studentNumber], category: CATEGORY_LABEL[key], reason: '' });
      }
    });
    if ((oc.avoid || []).includes(myDocId)) {
      incomingAvoid.push({ fromNumber: other.studentNumber, fromName: nameByNumber[other.studentNumber], category: 'avoid', reason: String(oc.avoidReasons?.[myDocId] || '') });
    }
  });
  return {
    name: nameByNumber[n],
    number: n,
    styleKey: rel.relationshipStyle,
    selectedFriends: [...selected],
    selectionsByCategory,
    avoid,
    hasPersonalityLink: !!rel.personalityLinked,
    analysisText: '',
    incoming,
    incomingAvoid,
  };
}

function buildRelationshipReport(facts, styleName) {
  const name = facts.name;
  const receivers = new Set(facts.incoming.map((i) => i.fromName));
  const received = receivers.size;
  const topCategory = Object.entries(facts.incoming.reduce((acc, i) => ({ ...acc, [i.category]: (acc[i.category] || 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  const isolated = received === 0;
  const conflicted = facts.incomingAvoid.length >= 2 || (facts.avoid.length && facts.incomingAvoid.length);
  const headline = isolated
    ? `${name} 학생은 이번 검사에서 어느 친구에게도 선택받지 못했습니다. 본인은 친구들을 고르고 있어 관계를 원하고 있으므로, 연결의 계기를 만들어 주는 것이 우선입니다.`
    : `${name} 학생은 친구 ${received}명에게 선택받았고${topCategory ? ` 특히 '${topCategory}' 영역에서 많이 꼽혔습니다` : ''}. ${styleName ? `관계 스타일은 ${styleName}입니다.` : ''}`;
  // 실제 AI 보고서(relationship-report.js 프롬프트)와 같은 네 섹션 제목, 각 2~4문장.
  const picked = facts.selectedFriends.slice(0, 3).join(', ');
  const mutual = facts.incoming.map((i) => i.fromName).filter((x) => facts.selectedFriends.includes(x));
  const mutualNames = [...new Set(mutual)].slice(0, 3).join(', ');
  const sections = [
    {
      title: '관계 양상',
      body: `${name} 학생은 서로 다른 친구 ${facts.selectedFriends.length}명을 골랐고, ${received}명에게 선택받았습니다. ${picked ? `주로 ${picked} 등을 함께하고 싶은 친구로 꼽았습니다. ` : ''}${isolated ? '받은 선택이 없어 학급 안에서 연결 고리가 약한 상태입니다. 다만 본인이 고른 친구가 있어 관계를 시작할 실마리는 분명합니다.' : `${mutualNames ? `${withJosa(mutualNames, '과/와')}는 서로를 고른 상호 관계여서 안정적인 관계 기반이 있습니다. ` : ''}받은 선택이 여러 영역에 걸쳐 있어 친구들에게 다양한 모습으로 인식되고 있습니다.`}`,
    },
    {
      title: '강점',
      body: isolated
        ? '자신이 함께하고 싶은 친구를 분명히 고를 수 있고, 관계를 맺고 싶은 마음이 있습니다. 이 바람은 관계를 넓혀 가는 데 가장 중요한 출발점입니다. 고른 친구들과의 공통 관심사를 찾아 주면 자연스러운 대화의 계기가 됩니다.'
        : `${topCategory ? `'${topCategory}' 영역에서 친구들이 ${name} 학생을 믿고 찾습니다. ` : ''}${styleName ? `${styleName} 스타일답게 관계 안에서 자기 역할을 찾는 힘이 있습니다. ` : ''}이 강점을 모둠 활동에서 역할로 살려 주면 학급 전체 분위기에도 좋은 영향을 줄 수 있습니다.`,
    },
    {
      title: '유의점',
      body: conflicted
        ? `같이 놀고 싶지 않다는 지목이 ${facts.incomingAvoid.length}건 있어, 특정 친구와의 갈등이 반복되는지 살펴볼 필요가 있습니다. 지목 자체를 학생에게 알리지 말고, 쉬는 시간과 모둠 활동에서 실제로 부딪히는 장면이 있는지 관찰해 주세요. 갈등이 한쪽의 문제로만 굳어지지 않도록 양쪽 이야기를 모두 들어 보는 것이 중요합니다.`
        : isolated
          ? '쉬는 시간과 점심시간에 혼자 지내는지, 감정 기록에 외로움이 반복되는지 함께 확인해 주세요. 받은 선택이 없다는 결과는 학생에게 직접 알리지 않습니다. 한 번의 검사로 고립을 확정하지 말고 2~4주 동안 실제 모습을 함께 살펴봐 주세요.'
          : '두드러지는 갈등 신호는 없습니다. 다만 친한 친구 몇 명에게만 관계가 몰려 있다면 모둠이 바뀔 때 어색해할 수 있습니다. 지금의 관계를 유지하면서 새 친구와 만날 기회도 조금씩 늘려 주세요.',
    },
    {
      title: '담임 지원 제언',
      body: isolated
        ? '자신을 고른 친구가 없더라도, 본인이 고른 친구와 짝 활동을 먼저 배치해 연결의 출발점을 만들어 주세요. 쉬는 시간에 함께할 수 있는 역할(도서 도우미, 놀이 준비 등)을 맡기면 자연스럽게 어울릴 계기가 생깁니다. 한 달 뒤 검사로 받은 선택이 생겼는지 확인하세요.'
        : conflicted
          ? '갈등이 있는 친구와는 당분간 다른 모둠에 배치하고, 갈등 해결 대화법("나는 ~해서 속상했어, ~해 줄래?")을 짧게 연습시켜 주세요. 감정이 가라앉은 뒤 교사가 함께 있는 자리에서 서로의 이야기를 듣는 시간을 마련하면 좋습니다. 2주 뒤 관계 변화를 다시 확인하세요.'
          : `서로 다른 그룹의 친구와 함께하는 활동을 맡겨 관계의 폭을 넓혀 주세요. ${topCategory ? `친구들이 '${topCategory}' 영역에서 ${name} 학생을 찾는 만큼, 그 강점을 쓰는 역할을 주면 효과적입니다. ` : ''}다음 검사에서 받은 선택의 영역이 더 넓어졌는지 비교해 보세요.`,
    },
  ];
  return { headline, sections };
}

// ── 조립 ────────────────────────────────────────────────────────────────
export function buildDemoTeacherReports({ students, sctTests, htpTests, kfdTests, personalityResults, relationshipResults, nowMs }) {
  const reportDate = nowIso(nowMs);
  const nameByNumber = Object.fromEntries(students.map((s) => [s.number, s.name]));
  const nameByDocId = Object.fromEntries(students.map((s) => [`demo-s${String(s.number).padStart(2, '0')}`, s.name]));

  const aiAnalysisResults = {};
  const sctByNumber = {};
  Object.entries(sctTests).forEach(([testId, test]) => {
    const n = test.student.number;
    const analysisResult = buildSctAnalysis(test, n, reportDate);
    sctByNumber[n] = analysisResult;
    const info = test.student;
    aiAnalysisResults[`${sanitize(info.school)}_${info.grade}_${info.class}_${n}_${testId}_sct`] = {
      testId, testType: 'sct', analysisResult, studentInfo: info, createdAt: reportDate, updatedAt: reportDate, version: 2,
    };
  });

  const htpByNumber = {};
  Object.entries(htpTests).forEach(([testId, test]) => {
    const n = test.studentInfo.number;
    const analysisResult = buildHtpAnalysis(test, n, reportDate);
    htpByNumber[n] = analysisResult;
    const info = test.studentInfo;
    aiAnalysisResults[`${sanitize(info.school)}_${info.grade}_${info.class}_${n}_${testId}_htp`] = {
      testId, testType: 'htp', analysisResult, studentInfo: info, createdAt: reportDate, updatedAt: reportDate, version: 2,
    };
  });

  const comprehensiveReports = {};
  Object.keys(htpByNumber).forEach((key) => {
    const n = Number(key);
    if (!sctByNumber[n]) return;
    const student = students.find((s) => s.number === n);
    const report = buildComprehensive(n, student.name, sctByNumber[n], htpByNumber[n], reportDate);
    comprehensiveReports[`comprehensive_${sanitize(student.school)}_${student.grade}_${student.class}_${n}`] = {
      studentNumber: n,
      studentInfo: { school: student.school, grade: student.grade, class: student.class, number: n, name: student.name },
      report,
      comprehensiveData: report,
      createdAt: reportDate,
      updatedAt: reportDate,
      version: 2,
    };
  });

  const personalityTeacherReports = {};
  Object.entries(personalityResults).forEach(([id, result]) => {
    const n = result.studentNumber;
    personalityTeacherReports[`demo-ptr-${String(n).padStart(2, '0')}`] = buildPersonalityTeacherReport({ ...result, id }, n, reportDate);
  });

  const kfdTeacherAnalyses = {};
  Object.entries(kfdTests).forEach(([id, test]) => {
    kfdTeacherAnalyses[id] = buildKfdTeacherAnalysis(test, test.studentInfo.number);
  });

  const relationshipTeacherReports = {};
  const latestMonth = Object.values(relationshipResults).map((r) => r.month).sort().pop();
  const monthEntries = Object.entries(relationshipResults).filter(([, r]) => r.month === latestMonth);
  const monthResults = monthEntries.map(([, r]) => r);
  monthEntries.forEach(([relId, rel]) => {
    const facts = buildRelationshipFacts(rel, monthResults, nameByDocId, nameByNumber);
    const styleName = rel.analysis?.character || '';
    relationshipTeacherReports[`demo-rtr-${String(rel.studentNumber).padStart(2, '0')}`] = {
      studentId: rel.studentId,
      studentNumber: rel.studentNumber,
      relationshipResultId: relId,
      report: buildRelationshipReport(facts, styleName),
      facts,
      styleName,
      createdAt: reportDate,
    };
  });

  return { aiAnalysisResults, comprehensiveReports, personalityTeacherReports, kfdTeacherAnalyses, relationshipTeacherReports, reportDate };
}
