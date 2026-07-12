const FAMILY_HINTS = {
  joy: ['좋', '기쁘', '행복', '재밌', '재미', '웃', '칭찬', '성공', '상', '이겼', '잘했', '기대', '선물', '놀', '친구랑'],
  calm: ['편안', '차분', '쉬', '휴식', '괜찮', '안심', '따뜻', '가만', '조용', '포근', '든든', '만족'],
  sad: ['슬프', '속상', '울', '눈물', '외롭', '혼자', '서운', '그립', '실망', '미안', '헤어', '잃어', '쓸쓸'],
  anger: ['화', '짜증', '억울', '분', '답답', '공평', '불공평', '약올', '놀림', '싸웠', '싫', '질투', '못마땅'],
  worry: ['걱정', '무섭', '불안', '긴장', '떨', '시험', '발표', '혼날', '실수', '부끄', '당황', '조마', '망설'],
  neutral: ['모르', '애매', '그냥', '복잡', '고민', '궁금', '피곤', '졸', '지루', '심심', '어색', '놀라', '집중'],
};

const EMOTION_HINTS = {
  행복해: ['행복', '좋', '웃', '기분 좋'],
  기대돼: ['기대', '기다리', '앞으로', '설레'],
  편안해: ['편안', '안심', '괜찮', '쉬'],
  만족해: ['만족', '충분', '괜찮았', '마음에 들어'],
  슬퍼: ['슬프', '울', '눈물', '마음 아'],
  '화가 나': ['화', '화났', '화가', '분노'],
  걱정돼: ['걱정', '어떡', '잘 될까', '불안'],
  지루해: ['지루', '재미없', '따분'],
  궁금해: ['궁금', '알고 싶', '왜', '어떻게'],
  피곤해: ['피곤', '졸', '힘들', '지쳤'],
  뿌듯해: ['뿌듯', '해냈', '잘했', '성공'],
  외로워: ['외롭', '혼자', '아무도', '따로'],
  고민돼: ['고민', '선택', '어떻게 할지', '생각이 많'],
  신나: ['신나', '재밌', '놀', '들뜸'],
  짜증나: ['짜증', '귀찮', '거슬', '짜증났'],
  포근해: ['포근', '따뜻', '감싸', '편안'],
  긴장돼: ['긴장', '발표', '시험', '떨'],
  즐거워: ['즐거', '재미', '웃', '놀았'],
  속상해: ['속상', '마상', '서운', '기분 나빠'],
  무서워: ['무섭', '두려', '겁', '깜깜'],
  평화로워: ['평화', '조용', '고요', '차분'],
  설레: ['설레', '두근', '기대', '좋아하는'],
  서운해: ['서운', '나만', '빼고', '섭섭'],
  억울해: ['억울', '오해', '내 잘못 아닌', '공평하지'],
  자랑스러워: ['자랑', '인정', '칭찬', '해냈'],
  든든해: ['든든', '믿음', '함께', '도와'],
  불안해: ['불안', '초조', '걱정', '마음이 불편'],
  실망했어: ['실망', '기대했는데', '아쉬', '안 됐'],
  부끄러워: ['부끄', '창피', '민망', '얼굴'],
  당황스러워: ['당황', '갑자기', '어쩔 줄', '놀라서'],
  고마워: ['고마', '감사', '도와', '선물'],
  미안해: ['미안', '잘못', '사과', '미안했'],
  쓸쓸해: ['쓸쓸', '허전', '비어', '혼자'],
  기뻐: ['기뻐', '좋았', '웃음', '기분 좋'],
  차분해: ['차분', '침착', '천천히', '조용'],
  안정돼: ['안정', '괜찮', '안심', '든든'],
  여유로워: ['여유', '느긋', '천천히', '급하지'],
  따뜻해: ['따뜻', '친절', '다정', '포근'],
  눈물나: ['눈물', '울컥', '울었', '눈물이'],
  그리워: ['그리워', '보고 싶', '생각나', '떠올라'],
  분해: ['분해', '화가 치밀', '참을 수', '열받'],
  답답해: ['답답', '막힌', '말이 안', '숨 막'],
  불공평해: ['불공평', '공평하지', '차별', '나만'],
  약올라: ['약올', '놀려', '일부러', '짜증'],
  못마땅해: ['못마땅', '마음에 안', '싫었', '불만'],
  질투나: ['질투', '부러', '나도', '비교'],
  조마조마해: ['조마', '아슬', '걱정', '마음 졸'],
  떨려: ['떨', '두근', '발표', '긴장'],
  망설여져: ['망설', '고민', '선택', '결정'],
  어색해: ['어색', '처음', '낯설', '불편'],
  집중돼: ['집중', '몰입', '열심히', '빠져'],
  놀라워: ['놀라', '깜짝', '예상 못', '신기'],
  심심해: ['심심', '할 일 없', '무료', '지루'],
  복잡해: ['복잡', '여러 가지', '섞여', '모르겠'],
  얄미워: ['얄미', '밉살', '얄밉', '일부러 놀'],
  두려워: ['두려', '겁나', '무슨 일이 생길까', '겁이'],
};

function normalizeText(text) {
  return String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function includesAny(text, terms = []) {
  return terms.filter((term) => text.includes(term.toLowerCase()));
}

function emotionStem(name) {
  return String(name || '')
    .replace(/(해|돼|되어|스러워|했어|나|워|려|져)$/u, '')
    .trim();
}

export function recommendEmotionFromText(text, emotions = []) {
  const normalized = normalizeText(text);
  const candidates = Array.isArray(emotions) ? emotions.filter(Boolean) : [];
  if (!normalized || candidates.length === 0) return null;

  let best = null;
  for (const emotion of candidates) {
    const emotionTerms = EMOTION_HINTS[emotion.name] || [];
    const familyTerms = FAMILY_HINTS[emotion.family] || [];
    const directTerms = [emotion.name, emotion.coreOf].filter(Boolean);
    const directMatches = includesAny(normalized, directTerms);
    const emotionMatches = includesAny(normalized, emotionTerms);
    const familyMatches = includesAny(normalized, familyTerms);
    const stem = emotionStem(emotion.name).toLowerCase();
    const stemBonus = stem && stem.length >= 1 && normalized.includes(stem) ? 4 : 0;
    const score = directMatches.length * 10 + emotionMatches.length * 5 + familyMatches.length * 2 + stemBonus;

    const ranked = {
      emotion,
      score,
      matches: [...new Set([...directMatches, ...emotionMatches, ...familyMatches])],
    };
    if (!best || ranked.score > best.score || (ranked.score === best.score && emotion.unlockLevel < best.emotion.unlockLevel)) {
      best = ranked;
    }
  }

  if (!best || best.score <= 0) {
    const fallback = candidates.find((emotion) => emotion.name === '복잡해')
      || candidates.find((emotion) => emotion.name === '고민돼')
      || candidates[0];
    return {
      emotion: fallback,
      confidence: 'low',
      matchedTerms: [],
      explanation: `쓴 내용에는 여러 마음이 섞여 있어서, 지금 학급에서 고를 수 있는 단어 중 '${fallback.name}'가 가장 가까워 보여요.`,
    };
  }

  const terms = best.matches.slice(0, 3);
  const clue = terms.length > 0 ? `'${terms.join("', '")}'` : '쓴 내용';
  return {
    emotion: best.emotion,
    confidence: best.score >= 10 ? 'high' : 'medium',
    matchedTerms: terms,
    explanation: `쓴 내용에서 ${clue} 같은 표현이 보여서 '${best.emotion.name}'와 가장 가까워 보여요.`,
  };
}
