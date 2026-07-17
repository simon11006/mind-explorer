import { describe, it, expect } from 'vitest';
import { buildTeacherReportPrompt } from '../../src/data/personality-teacher-prompt.js';
import { getPersonalityQuestionsForAnswerCount } from '../../src/data/personality-questions-bank.js';

const CONVERTED = { extraversion: 38, agreeableness: 50, conscientiousness: 63, neuroticism: 25, openness: 63 };

function buildArgs(answers) {
  return {
    studentName: '권율',
    grade: '4',
    className: '1',
    convertedScores: CONVERTED,
    answers,
    questions: getPersonalityQuestionsForAnswerCount(answers.length),
  };
}

describe('buildTeacherReportPrompt', () => {
  it('기존 프롬프트 골격(학생 정보/점수/4개 섹션)을 유지한다', () => {
    const prompt = buildTeacherReportPrompt(buildArgs(Array(60).fill(4)));
    expect(prompt).toContain('권율 (4학년 1반)');
    expect(prompt).toContain('- 외향성: 38점');
    expect(prompt).toContain('**1. 전체적인 성격특성**');
    expect(prompt).toContain('**4. 가정연계 지원방안**');
    expect(prompt).toContain('점수 해석 원칙');
    expect(prompt).toContain('또래 규준의 백분위나 표준점수가 아닙니다');
    expect(prompt).toContain('가장 두드러진 2~3개 요인');
    expect(prompt).toContain('학습 참여: 과제 시작·지속·마무리');
    expect(prompt).toContain('관찰 지표: 지원이 효과적인지 2~4주 동안 확인');
    expect(prompt).toContain('실행방법에는 가정에서 사용할 말이나 행동');
    expect(prompt).toContain('정확히 3가지 제시');
  });

  it('v2(60문항) 답안이면 하위요인 프로파일과 응답 신뢰도를 포함한다', () => {
    const prompt = buildTeacherReportPrompt(buildArgs(Array(60).fill(5)));
    expect(prompt).toContain('하위요인 프로파일');
    expect(prompt).toContain('사교성');
    expect(prompt).toContain('응답 신뢰도 판정');
    // 전부 5 선택 = 무성의/편향 신호 → 낮음 판정과 근거 포함
    expect(prompt).toContain('낮음');
    expect(prompt).toContain('역채점 문항의 응답이 서로 어긋남');
  });

  it('v1(44문항) 답안이면 하위요인 블록 없이 신뢰도만 포함한다', () => {
    const answers = Array.from({ length: 44 }, (_, i) => (i % 3) + 2);
    const prompt = buildTeacherReportPrompt(buildArgs(answers));
    expect(prompt).not.toContain('하위요인 프로파일');
    expect(prompt).toContain('응답 신뢰도 판정');
  });

  it('답안이 없으면(구 보고서) 두 블록 모두 생략하고 기본 프롬프트만 반환한다', () => {
    const prompt = buildTeacherReportPrompt({
      studentName: '권율', grade: '4', className: '1',
      convertedScores: CONVERTED, answers: {}, questions: [],
    });
    expect(prompt).not.toContain('하위요인 프로파일');
    expect(prompt).not.toContain('응답 신뢰도 판정');
    expect(prompt).toContain('**1. 전체적인 성격특성**');
  });
});
