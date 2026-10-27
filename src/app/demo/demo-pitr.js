import { PITR_FIXED_QUESTIONS, PITR_FALLBACK_AI_QUESTIONS } from '../../data/pitr-analysis.js';
import { buildPitrPayload } from '../../data/pitr-repository.js';
import { DEMO_COMPLETED_STUDENTS, demoDrawingStyle, demoDrawingUrl } from './demo-drawings.js';

const DAY = 86400000;
const protectionOf = (number) => number === 11 ? 'none' : number === 18 ? 'raincoat' : 'umbrella';

function responsesFor(number) {
  const worried = number === 6;
  const lonely = number === 9;
  const conflict = number === 11 || number === 14;
  const protection = protectionOf(number);
  const feelings = worried ? '내일 시험 생각에 걱정돼요.' : lonely ? '친구랑 같이 가고 싶어서 쓸쓸해요.' : conflict ? '오늘 친구랑 다퉈서 아직 속상해요.' : protection === 'raincoat' ? '장화를 신고 물웅덩이에서 노니까 신나요.' : '비가 와도 우산이 있어서 괜찮아요.';
  const need = worried ? '시험 전에 모르는 것을 선생님께 물어보고 싶어요.' : lonely ? '같이 이야기하며 걸어갈 친구가 필요해요.' : conflict ? '마음을 가라앉히고 친구에게 이야기할 시간이 필요해요.' : '집에 가서 따뜻하게 쉬고 싶어요.';
  const fixed = [
    protection === 'umbrella' ? '저예요. 저도 비가 오면 우산을 쓰고 걸어가요.' : '저예요. 저도 비 오는 날을 그려 봤어요.',
    protection === 'raincoat' ? '우비와 장화를 신고 물웅덩이에서 놀아요.' : number % 2 ? '학교가 끝나서 집으로 걸어가요.' : '비 오는 길을 조심조심 지나가요.',
    feelings,
    protection === 'none' ? '비가 많이 오고 우산이 없어서 옷이 젖었어요.' : protection === 'raincoat' ? '비가 조금 와요. 우비와 장화가 있어서 괜찮아요.' : worried || conflict ? '비가 많이 와요. 우산이 있지만 바지 밑은 젖었어요.' : '비가 조금씩 와요. 우산 덕분에 머리는 안 젖었어요.',
    need,
  ];
  const extra = [
    protection === 'none' ? '비를 막아 주는 것이 없어요. 가까운 곳에서 비를 피하고 싶어요.' : protection === 'raincoat' ? '우비와 장화가 비를 막아 줘요.' : '우산이 비를 막아 줘요.', '바람은 조금만 불어요.', protection === 'raincoat' ? '집 앞에서 잠깐 놀고 있어요.' : '학교가 끝난 뒤 집에 가는 길이에요.',
    lonely ? '친구랑 같이 놀고 싶어요.' : '집에서 쉬다가 좋아하는 놀이를 하고 싶어요.',
    worried ? '모르는 걸 알려 주는 선생님이요.' : lonely ? '먼저 말 걸어 주는 친구요. 선생님께도 이야기할 수 있어요.' : '가족이나 선생님에게 이야기할 수 있어요.',
  ];
  return [
    ...PITR_FIXED_QUESTIONS.map(({ id, text }, i) => ({ id, question: text, answer: fixed[i] })),
    ...PITR_FALLBACK_AI_QUESTIONS.map((question, i) => ({ id: `ai_${i + 1}`, question, answer: extra[i] })),
  ];
}

function teacherReport(student, qa) {
  const n = student.number;
  const answer = (id) => qa.find((a) => a.id === id).answer;
  const worried = n === 6;
  const lonely = n === 9;
  const conflict = n === 11 || n === 14;
  const protection = protectionOf(n);
  const protectionObserved = protection === 'none' ? '우산이나 우비 같은 직접 보호물은 그리지 않았습니다.' : protection === 'raincoat' ? '우산 대신 우비와 장화를 그렸습니다.' : '우산을 그렸습니다.';
  const focus = worried ? '평가를 앞둔 걱정' : lonely ? '또래와 함께하고 싶은 마음' : conflict ? '친구와 다툰 뒤의 속상함' : '비를 피하며 일상을 이어 가는 경험';
  const plan = worried ? '평가 전에 연습 문제와 질문 시간을 제공하고, 잠이나 등교에 영향을 주는 걱정이 있는지 1~2주 동안 확인합니다.'
    : lonely ? '학생이 편안해하는 친구와 짧은 짝 활동을 마련하고, 쉬는 시간의 실제 상호작용과 감정 기록을 1~2주 동안 함께 확인합니다.'
      : conflict ? '충분히 진정한 뒤 각자의 말을 듣고, 감정과 요청을 나누어 말하는 짧은 문장을 연습합니다. 다음 공동 활동에서 변화를 살펴봅니다.'
        : '어려울 때 도움을 청할 사람과 한 문장 요청을 함께 정하고, 일주일 뒤 실제로 써 보았는지 이야기합니다.';
  return {
    summary: `${student.name} 학생은 "${answer('feeling')}"라고 설명했습니다. "${answer('need')}"라는 답변을 함께 보면 ${focus}을 대화의 출발점으로 삼을 수 있습니다. ${demoDrawingStyle(n)}은 표현 방식의 차이이며, 선의 진하기나 그림 크기만으로 정서 상태를 판정할 수 없습니다. 아래 해석은 평소 모습과 함께 확인할 가설입니다.`,
    areas: {
      stress: { observed: `비와 인물을 그렸으며 비에 대해 "${answer('rain')}"라고 답했습니다.`, interpretation: `학생이 ${focus}을 현재 상황과 연결해 표현했을 가능성이 있습니다. 비의 양만으로 부담의 크기를 정하지 않습니다.`, note: '학생이 최근 부담을 느끼는 장면, 빈도, 생활에 미치는 영향을 구체적으로 확인합니다.' },
      resources: { observed: `${protectionObserved} "${answer('ai_1')}"라고 설명했습니다. 필요한 도움은 "${answer('need')}"라고 답했습니다.`, interpretation: protection === 'none' ? '그림의 보호물은 없지만 비를 피할 장소와 도움을 주는 사람을 말했습니다. 보호물 생략 하나로 대처 능력의 부족을 확정하지 않습니다.' : '보호물과 도움에 대한 설명은 대처 자원을 인식하고 있다는 단서일 수 있으나, 실제 활용 가능성은 별도 확인이 필요합니다.', note: '누구에게 언제 어떤 말로 도움을 청할 수 있는지 함께 연습합니다.' },
      selfImage: { observed: `인물을 자신이라고 설명했습니다. 표현 특징은 ${demoDrawingStyle(n)}이며, 기분은 "${answer('feeling')}"라고 답했습니다.`, interpretation: '자신의 현재 경험을 인물에게 연결했을 수 있습니다. 간단한 표현은 시간·흥미·그림 경험의 영향도 받습니다.', note: '완성도 평가 대신 그릴 때의 마음과 설명하고 싶은 부분을 물어봅니다.' },
      additionalStressors: { observed: '구름과 웅덩이를 포함한 비 오는 장면을 그렸습니다. 바람에 대해서는 조금 분다고 설명했습니다.', interpretation: '날씨 요소는 장면 설명이나 놀이적 표현일 수도 있어 별도의 부정적 의미를 부여하지 않습니다.', note: '학생이 더 이야기하고 싶은 요소가 있는지 먼저 확인합니다.' },
      pdi: { observed: `비가 그친 뒤에는 "${answer('ai_4')}"라고, 도와줄 사람은 "${answer('ai_5')}"라고 답했습니다.`, interpretation: '이후에 대한 기대와 지지 대상의 언급은 후속 대화에 활용할 수 있습니다. 그림·답변·교사 관찰 사이의 차이도 살펴봅니다.', note: '가상 학급의 감정 기록 및 관계 경험과 함께 검토하며 답변을 단독으로 일반화하지 않습니다.' },
    },
    strengths: ['그림과 답변으로 자신의 경험을 표현했습니다.', `필요한 것을 "${answer('need')}"라고 구체적으로 말했습니다.`, '도움을 청할 수 있는 사람과 비가 그친 뒤의 활동을 떠올렸습니다.'],
    attentionPoints: worried || lonely || conflict ? [`${focus}이 일회적인지 반복되는지 학생의 말을 먼저 듣습니다.`, '수면·수업 참여·또래 활동의 변화를 관찰하되 그림의 특징으로 원인을 확정하지 않습니다.'] : ['표현이 간단하거나 여백이 많아도 참여 태도나 정서 문제로 곧바로 연결하지 않습니다.'],
    conversationStarters: ['이 장면에서 가장 이야기하고 싶은 부분은 어디니?', '필요하다고 말한 도움을 학교에서는 어떻게 받을 수 있을까?', '내일 조금 편안해지려면 선생님이 무엇을 도와주면 좋을까?'],
    supportPlan: [plan, '학생과 정한 작은 실천을 다음 면담에서 확인하고, 감정 기록과 평소 행동의 변화를 함께 살펴봅니다.'],
    riskLevel: lonely ? 'attention' : worried || conflict ? 'normal' : 'good',
    safetyNote: '',
  };
}

export function buildDemoPitr({ students, nowMs, withinThisQuarter }) {
  return Object.fromEntries(DEMO_COMPLETED_STUDENTS.map((n, i) => {
    const student = students.find((s) => s.number === n);
    const qa = responsesFor(n);
    const report = teacherReport(student, qa);
    const taken = withinThisQuarter(nowMs - (5 + i) * DAY, nowMs);
    const analysis = {
      studentReport: {
        title: `${student.name}의 비 오는 날 마음 이야기`,
        weatherSummary: `"${qa[2].answer}"라고 이야기해 줬구나. 비 오는 장면 속 사람에게 네 마음을 담아 솔직하게 표현해 줬어. 어떤 마음이든 네 말로 들려줘서 고마워.`,
        strengths: `"${qa[4].answer}"라고 말해 줬어. 나에게 필요한 것을 알아차리고 말하는 건 너를 지켜 주는 힘이야. 비가 그친 뒤에 하고 싶은 일까지 떠올린 걸 보면, 힘든 순간이 지나간다는 것도 알고 있구나.`,
        encouragement: '그림을 얼마나 자세히 그렸는지보다 네 이야기가 소중해. 마음이 무거운 날에는 믿을 수 있는 어른에게 도움을 청해도 괜찮아. 비는 언젠가 그치고, 그동안 곁에서 우산이 되어 줄 사람들이 있다는 걸 기억해 줘.',
        nextSteps: ['오늘 마음을 한 문장으로 이야기하기', '도움을 청하고 싶은 사람 떠올리기', '나를 편안하게 하는 활동 하나 해 보기'],
      },
      teacherReport: { summary: report.summary, conversationStarters: report.conversationStarters, supportPlan: report.supportPlan },
      riskSignals: { level: n === 9 ? 'attention' : [6, 11, 14].includes(n) ? 'medium' : 'low', reasons: report.attentionPoints },
      generatedAt: new Date(nowMs).toISOString(),
      model: 'demo-authored',
    };
    return [`demo-pitr-${String(n).padStart(2, '0')}`, {
      ...buildPitrPayload({ student, drawingDataUrl: demoDrawingUrl('pitr', n), responses: qa, analysis, now: new Date(taken) }),
      studentId: `demo-s${String(n).padStart(2, '0')}`,
      teacherAnalysis: report,
      teacherReportGeneratedAt: new Date(nowMs).toISOString(),
    }];
  }));
}
