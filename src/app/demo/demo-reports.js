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
      analysis: `${quotes ? `${quotes}라고 답했습니다. ` : ''}${SCT_READING[category][band(score)]}`,
      recommendations: SCT_RECOMMEND[category][band(score)],
    };
  });
  const totalScore = n === 9 ? 4 : clampScore(avg(Object.values(scores)));
  const lowest = SCT_DOMAINS.reduce((a, b) => (scores[a[1]] <= scores[b[1]] ? a : b));
  const highest = SCT_DOMAINS.reduce((a, b) => (scores[a[1]] >= scores[b[1]] ? a : b));
  return {
    ...result,
    overallAssessment: `${test.student.name} 학생은 ${note.strength}. 문장완성 응답에서는 ${highest[2]} 영역이 가장 안정적이고, ${lowest[2]} 영역은 ${scores[lowest[1]] >= 7 ? '상대적으로 덜 드러났지만 무난한 수준입니다' : '더 살펴볼 필요가 있습니다'}. 관찰 포인트: ${note.care}.`,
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
    houseInterpretation: `집을 그린 뒤, "${htpAnswer(test, 'house', 1)}"라고 답했습니다. 편안한 장소에 대한 설명에서 가족과 집에 대한 경험을 더 탐색할 수 있습니다. 문이나 창문의 수만으로 소통 상태를 판단하지 않습니다.`,
    treeInterpretation: lonely
      ? `나무가 할 말을 묻자 '${htpAnswer(test, 'tree', 1)}'라고 답했습니다. 학생의 말에서는 곁에 누군가가 있기를 바라는 마음을 탐색할 수 있습니다. 가지나 줄기의 모양만으로 같은 결론을 내리지는 않습니다.`
      : `나무를 그리고 할 말을 묻자 '${htpAnswer(test, 'tree', 1)}'라고 답했습니다. 나무의 형태보다 이 설명을 중심으로 바람과 기대를 더 물어볼 수 있습니다.`,
    personInterpretation: lonely
      ? `사람 그림에 대해 "${htpAnswer(test, 'person', 0)}"라고 답했습니다. 누군가를 기다리는 모습은 또래와 연결되고 싶은 마음을 보여 줍니다.`
      : `사람의 생각은 "${htpAnswer(test, 'person', 0)}", 행복할 때는 "${htpAnswer(test, 'person', 1)}"라고 답했습니다. 두 설명을 함께 읽으며 현재 부담과 편안해지는 조건을 탐색할 수 있습니다. 표정이나 크기만으로 자기상을 확정하지 않습니다.`,
    developmentalLevel: domain('그림의 완성도는 시간·흥미·연습 경험의 영향을 받으므로 이 자료만으로 발달 수준을 판정하지 않습니다.', '작고 간단한 표현만으로 발달 지연이나 위축을 판단하지 않습니다.', '그림을 설명하는 기회를 주어 표현을 더 넓혀 주세요.'),
    emotionalExpression: domain(`흑백 연필로 표현했으며 관찰할 표현 양상은 ${demoDrawingStyle(n)}입니다. 정서 경험은 학생의 설명을 통해 확인합니다.`, '그림의 여백과 작은 크기는 관찰 사실이고, 외로움의 근거는 학생이 친구를 기다린다고 설명한 답변입니다.', lonely ? '감정 기록과 함께 요즘 마음을 짧게 나누는 시간을 가져 주세요.' : '좋아하는 활동을 그림일기로 남기게 해 주세요.'),
    environmentalPerception: domain('집에서 편안한 장소와 나무가 살아가는 이야기를 자기 말로 설명했습니다. 실제 생활에서 느끼는 편안함과 차이가 있는지 확인합니다.', '집은 편안하다는 답과 친구를 기다린다는 답이 함께 있습니다. 가정과 학교에서의 경험을 나누어 들어 봅니다.', lonely ? '학급에서 소속감을 느낄 수 있는 역할을 맡겨 주세요.' : '좋아하는 장소를 친구에게 소개하는 활동을 권합니다.'),
    selfProjection: domain('사람의 생각과 좋아하는 활동에 대한 답변을 강점 대화에 활용할 수 있습니다. 그림의 크기는 자기 가치와 동일하지 않습니다.', '작은 사람 그림만으로 위축을 단정하지 않습니다. 친구와 연결되고 싶다는 답변에 주목해 실제 또래 경험을 확인합니다.', lonely ? '잘하는 것을 친구들 앞에서 보여 줄 작은 기회를 마련해 주세요.' : '자신의 강점을 말로 표현해 보게 해 주세요.'),
    formalAnalysis: { house: {}, tree: {}, person: {} },
    contentAnalysis: { house: {}, tree: {}, person: {} },
    overallAssessment: lonely
      ? `${name} 학생은 가정에서는 안정감을 느끼지만, 그림과 답변 곳곳에서 친구를 기다리는 마음과 외로움이 드러납니다. 최근 감정 기록(외로움·속상함)과도 일치하므로 또래 관계 지원을 우선 권합니다.`
      : `${name} 학생은 ${NOTES[n].strength}. 가상 학급의 기존 기록에서는 이 강점과 함께 살펴볼 모습도 있습니다. ${NOTES[n].care}. 그림의 표현 양상은 ${demoDrawingStyle(n)}이며, 정서 상태는 학생 답변과 평소 관찰을 함께 확인해야 합니다.`,
    homeSupport: [],
    homeSupportSuggestions: lonely
      ? '1. 학교에서 누구와 이야기했는지 부담 없이 물어봐 주세요.\n2. 주말에 친구 한 명을 초대해 함께 노는 기회를 만들어 주세요.\n3. 아이가 외롭다고 말하면 해결책보다 공감을 먼저 해 주세요.'
      : `1. 아이가 그린 그림에 대해 이야기를 나누며 생각을 표현하게 해 주세요.\n2. ${NOTES[n].watch} 모습이 보이면 기다려 주고 격려해 주세요.\n3. 가족이 함께하는 짧은 활동을 정기적으로 만들어 주세요.`,
    schoolSupportSuggestions: lonely
      ? '1. 잘 맞는 친구와 짝 활동을 배치해 주세요.\n2. 쉬는 시간에 함께할 역할(도서 도우미 등)을 맡겨 주세요.\n3. 1~2주 뒤 감정 기록과 교우관계 검사로 변화를 다시 확인해 주세요.'
      : '1. 강점을 살릴 수 있는 역할을 모둠에서 맡겨 주세요.\n2. 그림·만들기 결과물을 친구들에게 소개할 기회를 주세요.\n3. 정기적으로 감정 기록을 함께 살펴봐 주세요.',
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
    emotional: { score: clampScore(htp.emotionalExpression.score), content: `${htp.emotionalExpression.analysis} ${htp.overallAssessment}` },
    social: { score: clampScore(sct.socialRelations.score), content: sct.socialRelations.analysis },
    selfConcept: { score: clampScore((sct.selfConcept.score + htp.selfProjection.score) / 2), content: `${sct.selfConcept.analysis} ${htp.selfProjection.analysis}` },
  };
  const report = {
    keyInsights: [
      `1. ${note.strength}.`,
      `2. ${lonely ? '문장완성과 그림 모두에서 또래 관계의 외로움이 일관되게 나타납니다.' : '문장완성과 그림 결과가 서로 일치해 안정적인 적응 상태로 보입니다.'}`,
      `3. 관찰 포인트: ${note.care}.`,
    ].join('\n'),
    studentProfile: [
      `**[인지적특성]** ${domainScores.cognitive.content}`,
      `**[정서적특성]** ${domainScores.emotional.content}`,
      `**[사회적특성]** ${domainScores.social.content}`,
      `**[자아개념]** ${domainScores.selfConcept.content}`,
    ].join('\n'),
    classroomStrategy: lonely
      ? '1. 잘 맞는 친구와 짝 활동을 먼저 배치해 관계의 출발점을 만들어 주세요.\n2. 쉬는 시간에 맡을 수 있는 역할을 주어 자연스럽게 어울리게 해 주세요.\n3. 감정 기록을 주 1회 함께 살펴보고 필요하면 상담으로 연결해 주세요.\n4. 한 달 뒤 교우관계 검사로 변화를 확인해 주세요.'
      : `1. ${withJosa(note.good, '을/를')} 살릴 수 있는 모둠 역할을 맡겨 주세요.\n2. ${note.watch} 순간에는 짧게 기다려 주고 구체적으로 격려해 주세요.\n3. 좋아하는 활동을 학습과 연결해 동기를 이어 가게 해 주세요.`,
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
  return {
    personalityResultId: result.id,
    studentInfo: { school: result.school, grade: result.grade, class: result.class, number: n, name },
    scores: s,
    answers: result.answers,
    aiAnalysis: {
      overallPersonality: `${name} 학생은 ${notable.length ? notable.map((t) => t.text).join(', ') : '다섯 가지 성격 특성이 고르게 나타나는'} 학생입니다. 교실에서도 ${note.strength}.`,
      classroomBehavior: `${(Number(s.extraversion) || 3) >= 3.5 ? '모둠 활동에서 먼저 의견을 내고 분위기를 이끄는 모습' : '발표보다 글이나 그림으로 생각을 표현할 때 더 편안해하는 모습'}이 예상됩니다. ${(Number(s.conscientiousness) || 3) >= 3.5 ? '맡은 일을 끝까지 챙기므로 역할을 분명히 주면 좋습니다.' : '과제를 작은 단계로 나눠 주면 끝까지 해내기 쉽습니다.'} ${worried ? '평가나 새로운 상황 앞에서 긴장이 커질 수 있어 미리 안내해 주면 도움이 됩니다.' : ''}`.trim(),
      growthPotential: `${note.care}. ${worried ? '걱정을 말로 꺼내고 해결 방법을 함께 찾는 경험이 쌓이면 안정감이 커질 것입니다.' : '지금의 강점을 친구를 돕는 데 쓰는 경험이 성장의 발판이 될 것입니다.'}`,
      familySupport: [
        `하루 있었던 일 나누기\n• 이유: ${name} 학생이 자기 마음을 말로 정리하는 연습이 됩니다.\n• 실행방법: 저녁 시간에 좋았던 일과 아쉬웠던 일을 하나씩 이야기해 주세요.`,
        `강점 칭찬하기\n• 이유: 자신의 ${withJosa(note.good, '을/를')} 스스로 알게 됩니다.\n• 실행방법: 결과보다 과정을 구체적으로 짚어 칭찬해 주세요.`,
        worried
          ? '걱정 노트 함께 쓰기\n• 이유: 막연한 걱정을 구체적인 할 일로 바꿀 수 있습니다.\n• 실행방법: 걱정을 적고, 할 수 있는 일 한 가지를 함께 정해 보세요.'
          : '새로운 경험 함께하기\n• 이유: 호기심과 자신감을 함께 키울 수 있습니다.\n• 실행방법: 한 달에 한 번 가족이 처음 해 보는 활동을 정해 보세요.',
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
  const sections = [
    {
      title: '관계 양상',
      body: `${name} 학생은 서로 다른 친구 ${facts.selectedFriends.length}명을 골랐고, ${received}명에게 선택받았습니다. ${isolated ? '받은 선택이 없어 학급 안에서 연결 고리가 약한 상태입니다.' : `받은 선택이 여러 영역에 걸쳐 있어 친구들에게 다양한 모습으로 인식되고 있습니다.`}`,
    },
    {
      title: '강점',
      body: isolated
        ? '자신이 함께하고 싶은 친구를 분명히 고를 수 있고, 관계를 맺고 싶은 마음이 있습니다.'
        : `${topCategory ? `'${topCategory}' 영역에서 친구들이 ${name} 학생을 믿고 찾습니다. ` : ''}이 강점을 모둠 활동에서 역할로 살려 주면 좋습니다.`,
    },
    {
      title: '살펴볼 점',
      body: conflicted
        ? `같이 놀고 싶지 않다는 지목이 ${facts.incomingAvoid.length}건 있어, 특정 친구와의 갈등이 반복되는지 살펴볼 필요가 있습니다.`
        : isolated
          ? '쉬는 시간과 점심시간에 혼자 지내는지, 감정 기록에 외로움이 반복되는지 함께 확인해 주세요.'
          : '두드러지는 갈등 신호는 없습니다. 지금의 관계를 유지하도록 지켜봐 주세요.',
    },
    {
      title: '지도 제안',
      body: isolated
        ? '자신을 고른 친구가 없더라도, 본인이 고른 친구와 짝 활동을 먼저 배치해 연결의 출발점을 만들어 주세요. 한 달 뒤 검사로 변화를 확인하세요.'
        : conflicted
          ? '갈등이 있는 친구와는 당분간 다른 모둠에 배치하고, 갈등 해결 대화법을 짧게 연습시켜 주세요.'
          : '서로 다른 그룹의 친구와 함께하는 활동을 맡겨 관계의 폭을 넓혀 주세요.',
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
