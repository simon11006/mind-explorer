/*
 * 체험 모드: 그림 검사(비 내리는 날·우리 가족 그림) AI 응답.
 *
 * 일반 틀 채우기(demo-ai.js)는 모든 칸에 같은 예시 문장을 돌려 넣는다. 그림 검사에서는 그게
 * 학생에게 "질문"으로 나오고("(예시) 친구들과 함께하는…"에 답하라는 꼴), 결과지·교사용
 * 보고서도 칸의 뜻과 맞지 않는 글이 된다. 그래서 이 두 검사는 프롬프트에 든 학생 답변을
 * 인용해 칸의 뜻에 맞는 예시 응답을 따로 만든다. 그림 자체는 보지 않는다(체험에는 AI가 없다).
 */
import { PITR_FALLBACK_AI_QUESTIONS } from '../../data/pitr-analysis.js';
import { KFD_FALLBACK_AI_QUESTIONS } from '../../data/kfd-prompts.js';

// 프롬프트의 "Q: …\nA: …" 쌍에서 학생 답변만 뽑는다.
function studentAnswers(prompt) {
  return [...String(prompt).matchAll(/^A:\s*(.+)$/gm)].map((m) => m[1].trim()).filter(Boolean);
}

const quote = (answers, index, fallback) => answers[index] || answers[0] || fallback;

function pitrStudentReport(answers) {
  return {
    studentReport: {
      title: '비 오는 날에도 씩씩한 나의 마음',
      weatherSummary: `그림 속 사람에 대해 "${quote(answers, 1, '비를 맞으며 걷고 있어요')}"라고 말해 줬어. 비가 오는 날에도 자기 할 일을 차분히 해 나가는 모습이 느껴져.`,
      strengths: `"${quote(answers, 4, '우산이 있으면 좋겠어요')}"라고 한 것처럼, 너는 힘들 때 무엇이 필요한지 스스로 알고 있어. 그건 마음을 지켜 주는 큰 힘이야.`,
      encouragement: '비는 언젠가 그치고, 그동안 너를 도와줄 사람과 방법이 곁에 있어. 힘들 땐 도움을 청해도 괜찮아.',
      nextSteps: ['마음이 무거운 날, 믿을 수 있는 어른에게 한 문장으로 말해 보기', '나를 편안하게 해 주는 것 세 가지 적어 보기', '비 오는 날 좋아하는 일 하나 해 보기'],
    },
  };
}

function pitrTeacherReport(answers) {
  return {
    summary: `학생은 그림 속 인물에 대해 "${quote(answers, 1, '걷고 있다')}"라고 설명했고, 기분은 "${quote(answers, 2, '괜찮다')}"라고 답했습니다. 스트레스 상황을 인식하면서도 대처할 방법을 떠올리고 있을 가능성이 있습니다. 평소 관찰과 함께 참고해 주세요.`,
    areas: {
      stress: { observed: `비의 세기에 대한 답: "${quote(answers, 3, '조금 온다')}"`, interpretation: '현재 느끼는 부담이 감당 가능한 수준일 가능성이 있습니다.', note: '최근 부담을 느끼는 일이 있는지 가볍게 물어봐 주세요.' },
      resources: { observed: `필요한 것에 대한 답: "${quote(answers, 4, '우산')}"`, interpretation: '도움이 되는 자원을 스스로 떠올릴 수 있음을 시사합니다.', note: '도움을 청하는 방법을 구체적으로 알려 주면 좋습니다.' },
      selfImage: { observed: `인물에 대한 답: "${quote(answers, 0, '나')}"`, interpretation: '그림 속 인물에 자신을 투영하고 있을 가능성이 있습니다.', note: '인물의 표정·자세에 대해 학생의 말을 더 들어 보세요.' },
      additionalStressors: { observed: '답변에서 번개·웅덩이 등 부가 요소에 대한 언급은 두드러지지 않음.', interpretation: '추가적인 압박 요인이 크지 않을 가능성이 있습니다.', note: '그림에 부가 요소가 있다면 어떤 의미인지 직접 물어봐 주세요.' },
      pdi: { observed: `추가 질문에 대한 답: "${quote(answers, 5, '집에 가고 싶어요')}"`, interpretation: '그림과 답변이 대체로 일치해, 상황을 일관되게 이해하고 있는 것으로 보입니다.', note: '답변과 평소 모습이 다른 점이 있는지 확인해 주세요.' },
    },
    strengths: ['필요한 도움을 스스로 말할 수 있습니다.', '자신의 기분을 솔직하게 표현합니다.'],
    attentionPoints: ['부담을 느끼는 상황이 반복되는지 감정 기록과 함께 살펴봐 주세요.'],
    conversationStarters: ['그림 속 사람이 가장 힘들 때는 언제일까?', '비가 그치면 이 사람은 무엇을 하고 싶을까?'],
    supportPlan: ['힘들 때 도움을 청할 수 있는 사람을 함께 정해 보기', '긴장되는 일을 앞두고 미리 준비할 시간 주기'],
    riskLevel: 'good',
    safetyNote: '',
  };
}

function kfdStudentReport(answers) {
  return {
    greeting: '가족 그림을 정성껏 그려 줘서 고마워!',
    familyStrengths: [`"${quote(answers, 1, '함께 시간을 보내요')}"라고 말해 준 것처럼, 함께하는 시간을 소중히 여겨요.`, '서로를 생각하는 따뜻한 마음이 느껴져요.'],
    heartMessage: `"${quote(answers, 3, '다들 행복해요')}"라고 말해 줬구나. 가족과 함께 있을 때의 네 마음이 그림에 잘 담겨 있어.`,
    familyActivity: '이번 주말에 가족과 함께 할 일을 하나 정해서 같이 해 보면 어떨까?',
    cheerMessage: '너는 가족에게 소중한 사람이야. 오늘도 멋진 하루 보내!',
  };
}

function kfdTeacherReport(answers) {
  return {
    summary: `학생은 가족의 모습을 "${quote(answers, 1, '함께 무언가를 하고 있다')}"라고 설명했습니다. 가족을 정서적 지지의 원천으로 느끼고 있을 가능성이 있습니다. 평소 관찰과 함께 참고해 주세요.`,
    areas: {
      actions: { observed: `가족의 행동: "${quote(answers, 1, '함께 있어요')}"`, interpretation: '가족이 같은 활동을 하는 모습은 협력적인 분위기를 시사할 수 있습니다.', note: '가족과 함께한 일을 발표 주제로 활용해 볼 수 있습니다.' },
      styles: { observed: '답변에서 인물을 따로 떼어 설명하는 표현은 두드러지지 않음.', interpretation: '가족 사이의 거리를 가깝게 느끼고 있을 가능성이 있습니다.', note: '그림의 배치는 직접 확인해 주세요.' },
      symbols: { observed: '답변에서 특별한 상징물에 대한 언급은 없음.', interpretation: '해석할 상징 단서가 적습니다.', note: '그림 속 물건의 의미를 학생에게 물어봐 주세요.' },
      dynamics: { observed: `그린 순서: "${quote(answers, 2, '저를 먼저 그렸어요')}"`, interpretation: '먼저 그린 인물은 학생에게 정서적으로 중요한 사람일 가능성이 있습니다.', note: '상담 때 중요하게 여기는 가족을 함께 확인해 보세요.' },
      figures: { observed: `그린 사람: "${quote(answers, 0, '가족')}" / 빠진 사람: "${quote(answers, 4, '없어요')}"`, interpretation: '가족 구성원에 대한 소속감을 살펴볼 수 있습니다.', note: '빠진 가족이 있다면 이유를 가볍게 물어봐 주세요.' },
    },
    strengths: ['가족과 함께하는 시간을 즐겁게 기억합니다.', '가족에 대한 생각을 말로 표현할 수 있습니다.'],
    attentionPoints: ['그림과 답변에서 두드러진 우려 신호는 없습니다.'],
    homeConnection: ['가족 그림을 집에 가져가 그림 속 이야기를 함께 나눠 보도록 권해 주세요.'],
    riskLevel: 'good',
    safetyNote: '',
  };
}

// 그림 검사 프롬프트면 맞춤 예시 응답(JSON 문자열), 아니면 null.
export function demoDrawingTestText(prompt, template) {
  if (!template || typeof template !== 'object') return null;
  const text = String(prompt || '');
  const isKfd = text.includes('가족');
  const answers = studentAnswers(text);
  if (Array.isArray(template.questions)) {
    if (!isKfd && !text.includes('빗속')) return null;
    return JSON.stringify({ questions: (isKfd ? KFD_FALLBACK_AI_QUESTIONS : PITR_FALLBACK_AI_QUESTIONS).slice(0, 5) });
  }
  if (template.studentReport) return JSON.stringify(pitrStudentReport(answers));
  if (template.areas?.stress) return JSON.stringify(pitrTeacherReport(answers));
  if (template.areas?.actions) return JSON.stringify(kfdTeacherReport(answers));
  if (template.familyStrengths) return JSON.stringify(kfdStudentReport(answers));
  return null;
}
