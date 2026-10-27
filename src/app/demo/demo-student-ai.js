/*
 * 체험 모드: 학생이 직접 검사를 마쳤을 때 나오는 결과지(문장완성·그림·성격돋보기) AI 응답.
 *
 * 일반 틀 채우기(demo-ai.js)는 칸마다 "(예시) …" 한 문장만 넣고, 글로만 답하는 성격돋보기
 * 프롬프트에는 안내 한 줄만 돌려준다. 그러면 체험 결과지가 실제 결과지보다 훨씬 짧아 보인다.
 * 그래서 이 검사들은 프롬프트가 요구하는 분량(영역별 2~3문장, 종합평가 4~5문장, 3~4문단 편지,
 * 활동 3개 등)과 형식에 맞춰, 프롬프트에 든 학생 답변·점수를 인용한 예시 결과를 만든다.
 */

const DEMO_TAIL = '(체험 모드 예시 결과 — 실제로는 AI가 학생의 답을 읽고 새로 써 줘요)';

function studentName(prompt) {
  const m = String(prompt).match(/이름:\s*([^\n]+)/);
  return m ? m[1].trim() : '탐험대원';
}

// ── 문장완성(SCT) 학생 결과지 ───────────────────────────────────────────
// 프롬프트의 영역 제목(### 가족 관계 등) 아래 '응답: "…"' 줄에서 첫 답을 뽑는다.
function sctAnswers(prompt) {
  const text = String(prompt);
  return [...text.matchAll(/응답:\s*"([^"\n]+)"/g)].map((m) => m[1].trim());
}

function sctStudentReport(prompt) {
  const answers = sctAnswers(prompt);
  const quote = (i, fallback) => `"${answers[i] || answers[0] || fallback}"`;
  const q = Math.max(1, Math.floor(answers.length / 4));
  return {
    summary: '가족·친구·학교·나 자신에 대한 문장을 끝까지 성실하게 완성했어요. 전반적으로 따뜻하고 긍정적인 응답이 많고, 걱정되는 마음도 솔직하게 적은 점이 돋보여요. 자신의 마음을 말로 표현하는 힘이 앞으로 큰 도움이 될 거예요.',
    categoryResults: {
      family: `가족에 대한 문장에서 ${quote(0, '가족이 좋아요')}라고 답했어요. 가족과 함께하는 시간을 소중히 여기고 집을 편안한 곳으로 느끼고 있어요. 이런 든든한 응원은 새로운 일에 도전할 때 큰 힘이 된답니다.`,
      social: `친구에 대한 문장에서 ${quote(q, '친구랑 노는 게 좋아요')}라고 답했어요. 친구와 어울리는 것을 즐기고, 친구의 마음도 살필 줄 알아요. 새로운 친구에게 먼저 인사해 보면 관계가 더 넓어질 수 있어요.`,
      school: `학교생활에 대한 문장에서 ${quote(q * 2, '학교가 재미있어요')}라고 답했어요. 배우는 것에 관심이 있고 어려울 때 방법을 찾으려는 모습이 보여요. 발표나 시험 전에 미리 연습하면 긴장도 훨씬 줄어들 거예요.`,
      self: `나 자신에 대한 문장에서 ${quote(q * 3, '나는 잘하는 것이 있어요')}라고 답했어요. 좋아하는 것과 잘하는 것을 알고 있어 자신을 이해하는 힘이 있어요. 그 강점을 친구들과 나누면 자신감이 더 커질 거예요.`,
    },
    categoryStatus: { family: 'excellent', social: 'good', school: 'good', self: 'excellent' },
    strengths: [
      '자신의 감정을 솔직하게 표현할 줄 알아요. 기쁜 마음뿐 아니라 걱정되는 마음도 문장으로 써 내려간 건 큰 용기예요.',
      '가족과의 유대가 튼튼해요. 힘들 때 이야기할 사람이 곁에 있다는 건 마음을 지켜 주는 든든한 울타리예요.',
      '좋아하는 활동을 분명히 알고 있어요. 스스로 즐거움을 찾을 줄 알아서 지칠 때도 다시 힘을 낼 수 있어요.',
    ],
    suggestions: [
      '이번 주에 새로운 친구 한 명에게 먼저 인사해 보기 — 쉬는 시간에 "같이 놀래?" 한마디로 시작해요',
      '가족에게 오늘 있었던 좋은 일 하나 이야기하기 — 저녁 먹을 때 딱 한 가지만 골라 보세요',
      '걱정되는 일은 종이에 적고 해결 방법 찾아보기 — 내가 할 수 있는 일 하나에 동그라미를 쳐 봐요',
    ],
  };
}

// ── 집·나무·사람(HTP) 학생 결과지 ───────────────────────────────────────
function htpStudentReport(prompt) {
  const name = (String(prompt).match(/([^\s"]+)님에게 보내는/) || [])[1] || '탐험대원';
  const answers = [...String(prompt).matchAll(/^[^\n:]+\?\s*:\s*(.+)$/gm)].map((m) => m[1].trim());
  const said = (i, fallback) => `"${answers[i] || fallback}"`;
  return {
    overallMindState: `집·나무·사람을 끝까지 그리고 질문마다 자신의 생각을 설명했습니다. 집에 대해 ${said(1, '편안한 곳이에요')}라고 답해 가정을 편안한 쉼터로 느끼고 있음을 나타냅니다. 나무에 대한 답변에서는 성장하고 싶은 마음과 주변을 따뜻하게 바라보는 시선이 드러납니다. 사람 그림에 대해 ${said(7, '친구들과 놀 때 행복해요')}라고 답한 것은 즐거움을 주는 경험을 스스로 잘 알고 있다는 뜻입니다. 전반적으로 자신의 마음을 표현하는 힘이 안정적으로 자라고 있습니다.`,
    positiveFindings: [
      '집·나무·사람을 끝까지 그렸어요. 하나하나 마무리하는 끈기가 있다는 뜻이에요.',
      '질문마다 이유를 덧붙여 설명했어요. 생각을 말로 표현하는 힘이 자라고 있어요.',
      '편안한 장소와 행복한 순간을 분명히 떠올렸어요. 나를 쉬게 하는 방법을 알고 있어요.',
      '잘하는 것을 자신 있게 말했어요. 나의 강점을 아는 건 정말 멋진 일이에요.',
    ],
    challengingFindings: [
      '마음이 복잡한 날에는 그 마음을 말로 꺼내 보는 연습을 해 보면 좋아요.',
      '새로운 친구에게 먼저 다가가는 경험을 조금씩 늘려 보면 좋아요.',
      '걱정이 생기면 혼자 오래 담아 두지 말고 믿을 수 있는 어른에게 이야기해 보아요.',
    ],
    recommendations: [
      '그림 속 이야기를 친구에게 소개하기 — 내가 그린 사람이 무슨 생각을 하는지 들려줘 보세요.',
      '가족과 함께 그림 전시회 열어 보기 — 거실 벽에 그림을 붙이고 가족에게 설명해 보세요.',
      '좋아하는 장소를 그려 보기 — 그곳에서 어떤 기분이 드는지 한 줄로 적어 보세요.',
    ],
    encouragementLetter: [
      `<p>${name}님, 집과 나무와 사람을 하나하나 정성껏 그려 줘서 정말 고마워요. 그림마다 덧붙여 준 이야기 덕분에 ${name}님이 어떤 마음으로 하루를 보내는지 조금 더 알 수 있었어요.</p>`,
      `<p>특히 집에 대해 ${said(1, '편안한 곳이에요')}라고 말해 준 부분이 기억에 남아요. 나를 편안하게 해 주는 곳을 알고 있다는 건, 힘든 날에도 다시 힘을 낼 수 있는 자리가 있다는 뜻이에요.</p>`,
      '<p>잘하는 것을 자신 있게 말한 모습도 멋졌어요. 그 강점을 친구들과 나누면 함께하는 시간이 더 즐거워질 거예요.</p>',
      `<p>앞으로도 ${name}님의 마음을 그림과 말로 자유롭게 표현해 줘요. 어떤 마음이든 소중하고, 언제나 응원하고 있을게요! ${DEMO_TAIL}</p>`,
    ].join(''),
  };
}

// ── 성격돋보기 학생 결과지(글로 답하는 프롬프트) ─────────────────────────
function percentOf(prompt, label) {
  const m = String(prompt).match(new RegExp(`${label}:\\s*[\\d.]*\\s*\\(?(\\d+)%`));
  if (m) return Number(m[1]);
  const raw = String(prompt).match(new RegExp(`${label}:\\s*([\\d.]+)`));
  return raw ? Math.round((Number(raw[1]) - 1) / 4 * 100) : 50;
}

function personalityComprehensive(prompt) {
  const ext = percentOf(prompt, '외향성');
  const con = percentOf(prompt, '성실성');
  const opn = percentOf(prompt, '개방성');
  return [
    `종합 성격 특성 분석: 이 학생은 ${ext >= 56 ? '사람들과 어울리며 에너지를 얻는 외향적인 특성' : '혼자 생각을 정리하며 힘을 얻는 신중한 특성'}과 ${con >= 56 ? '맡은 일을 계획적으로 끝까지 해내는 성실성' : '여러 가지를 자유롭게 시도하는 유연함'}이 함께 나타납니다. 다섯 가지 특성이 서로 균형을 이루며, 상황에 따라 다른 강점을 꺼내 쓸 수 있는 프로필입니다.`,
    `개별 특성 분석: 친구를 배려하는 친화성은 모둠 활동에서 협력을 이끄는 힘이 됩니다. ${opn >= 56 ? '개방성이 높아 새로운 것에 호기심이 많고 아이디어를 잘 떠올립니다.' : '익숙한 방식을 편안해해 차분하게 과제를 이어 가는 힘이 있습니다.'} 감정을 섬세하게 느끼는 면은 친구의 마음을 이해하는 데 도움이 됩니다.`,
    '발달적 특성과 성장 방향: 지금 시기는 자신의 성격을 이해하고 장점을 넓혀 가는 때입니다. 잘하는 점은 더 키우고, 어려운 점은 작은 목표부터 하나씩 도전하면 자신감이 자랍니다. 다양한 친구와 활동을 경험하며 자신만의 방식을 찾아가길 응원합니다.',
  ].join('\n\n');
}

function personalityTrait(prompt) {
  const name = studentName(prompt);
  const trait = (String(prompt).match(/특성:\s*([^\n]+)/) || [])[1]?.trim() || '이 성격';
  const pct = Number((String(prompt).match(/점수:\s*(\d+)%/) || [])[1] || 50);
  const level = pct >= 76 ? '매우 높은' : pct >= 56 ? '높은' : pct >= 46 ? '보통인' : '낮은';
  return `${name}의 '${trait}' 점수는 ${pct}%로 ${level} 편이다. 이는 일상생활에서 ${trait}의 특징이 ${pct >= 56 ? '자주 드러난다' : pct >= 46 ? '상황에 따라 알맞게 나타난다' : '조용하고 차분한 방식으로 나타난다'}는 뜻이다. 예를 들어 친구들과 활동할 때나 새로운 과제를 만났을 때 ${name}만의 방식으로 문제를 풀어 가는 모습이 보인다. 이 특성의 가장 큰 장점은 자신에게 맞는 속도로 꾸준히 성장할 수 있다는 점이다. ${name}은 이 강점을 살려 학교와 가정에서 더 많은 성공 경험을 쌓을 수 있다.`;
}

function personalitySummary(prompt) {
  const name = studentName(prompt);
  const ext = percentOf(prompt, '외향성');
  const agr = percentOf(prompt, '친화성');
  return `${name} 학생은 ${ext >= 56 ? '활발하게 친구들과 어울리는' : '조용히 생각을 정리하는 신중한'} 성격과 ${agr >= 56 ? '친구를 배려하는 다정한' : '자기 기준이 분명한'} 면을 함께 가지고 있습니다. 다섯 가지 특성이 고르게 어우러져 상황에 맞게 강점을 꺼내 쓸 수 있습니다. 좋아하는 일에는 꾸준히 몰입하고, 새로운 일도 차근차근 해 나가는 힘이 있습니다. 이런 모습을 잘 살리면 학교생활에서 더 많은 즐거움과 자신감을 얻을 수 있습니다.`;
}

function personalityActivities(prompt) {
  const name = studentName(prompt);
  return [
    `[제목1] 나만의 감정 캐릭터 그림책 만들기`,
    `[설명1] ${name}에게 이 활동을 추천하는 이유는 생각과 느낌을 섬세하게 표현하는 힘이 있기 때문이에요.`,
    '활동 방법: A4 종이 4장, 색연필, 스테이플러를 준비해요. 먼저 기쁨·걱정·화남·편안함 같은 감정 네 가지를 골라요. 감정마다 캐릭터를 하나씩 그리고 이름을 붙여 줘요. 각 캐릭터가 언제 나타나는지 짧은 이야기를 한 줄씩 적어요. 다 만들면 종이를 묶어 그림책으로 완성하고 가족에게 읽어 줘요.',
    '기대 효과: 내 마음을 알아차리고 말로 표현하는 연습이 돼요. 가족과 마음을 나누는 대화도 자연스럽게 늘어나요.',
    '',
    `[제목2] 가족과 함께하는 보물찾기 산책`,
    `[설명2] ${name}에게 이 활동을 추천하는 이유는 몸을 움직이며 새로운 것을 발견하는 즐거움을 느낄 수 있기 때문이에요.`,
    '활동 방법: 종이와 연필, 작은 봉투를 준비해요. 산책 전에 "빨간 잎", "동그란 돌", "새소리"처럼 찾을 보물 목록을 5개 적어요. 가족과 함께 동네를 걸으며 목록의 보물을 하나씩 찾아요. 찾은 물건은 봉투에 담고, 소리나 풍경은 그림으로 남겨요. 집에 돌아와 가장 마음에 든 보물을 서로 소개해요.',
    '기대 효과: 주변을 자세히 살피는 관찰력이 자라요. 가족과 함께 몸을 움직이며 즐거운 추억도 쌓을 수 있어요.',
    '',
    `[제목3] 궁금한 것 탐구 노트 쓰기`,
    `[설명3] ${name}에게 이 활동을 추천하는 이유는 궁금한 것을 끝까지 알아보려는 마음이 있기 때문이에요.`,
    '활동 방법: 공책 한 권과 필기도구를 준비해요. 일주일 동안 궁금했던 것을 하루에 하나씩 적어요. 그중 가장 알고 싶은 질문 하나를 골라 책이나 어른에게 물어보며 답을 찾아요. 알게 된 내용을 그림과 함께 한 쪽으로 정리해요. 마지막으로 친구나 가족 앞에서 1분 동안 발표해 봐요.',
    '기대 효과: 스스로 질문하고 답을 찾는 공부 습관이 생겨요. 알게 된 것을 설명하며 발표에 대한 자신감도 커져요.',
  ].join('\n');
}

function personalityFriendAdvice(prompt) {
  const name = studentName(prompt);
  return [
    `💬 친구와 대화하기: ${name}은 친구의 이야기를 끝까지 들어 준 뒤 내 생각을 한 문장으로 말해 보아요. "나는 이렇게 생각해, 너는 어때?"처럼 물어보면 대화가 더 즐거워져요.`,
    `🤝 싸웠을 때 화해하기: 마음이 가라앉을 때까지 잠깐 쉬었다가 "아까 속상했어. 다음엔 이렇게 해 줄래?"라고 말해 보아요. 먼저 사과할 부분이 있다면 짧게라도 사과하면 금방 다시 가까워질 수 있어요.`,
    `✨ 더 친해지는 방법: ${name}이 좋아하는 놀이나 그림을 친구와 함께 해 보아요. 함께 무언가를 만들거나 웃는 경험이 쌓이면 우정이 단단해져요.`,
  ].join('\n');
}

// 학생 결과지 프롬프트면 예시 응답 문자열, 아니면 null.
export function demoStudentResultText(prompt, template) {
  const text = String(prompt || '');
  if (template && typeof template === 'object') {
    if (template.categoryResults && template.summary !== undefined) return JSON.stringify(sctStudentReport(text));
    if (template.overallMindState !== undefined && template.encouragementLetter !== undefined) return JSON.stringify(htpStudentReport(text));
    return null;
  }
  if (text.includes('종합 성격 특성 분석:')) return personalityComprehensive(text);
  if (text.includes('[제목1]')) return personalityActivities(text);
  if (text.includes('💬 친구와 대화하기')) return personalityFriendAdvice(text);
  if (/특성:\s*[^\n]+\n점수:\s*\d+%/.test(text)) return personalityTrait(text);
  if (text.includes('성격검사 결과를 한국어로 작성')) return personalitySummary(text);
  return null;
}
