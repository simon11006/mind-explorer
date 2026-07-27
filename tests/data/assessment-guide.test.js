import { describe, it, expect } from 'vitest';
import {
  ASSESSMENT_GUIDES, ASSESSMENT_TYPES, ASSESSMENT_CADENCES, COMMON_PRINCIPLES,
  findAssessmentGuide, countGuidesByType,
} from '../../src/data/assessment-guide.js';
import { SCT_QUESTION_COUNTS } from '../../src/data/sct-analysis-helpers.js';
import { EMOTION_CATALOG } from '../../src/data/emotion-catalog.js';
import { XP_RULES } from '../../src/data/student-xp.js';

describe('ASSESSMENT_GUIDES 구조', () => {
  it('앱에서 실시하는 검사와 상시 활동을 모두 수록한다', () => {
    const ids = ASSESSMENT_GUIDES.map((g) => g.id).sort();
    expect(ids).toEqual([
      'emotion', 'emotion-learning', 'htp', 'kfd', 'personality', 'pitr', 'relationship', 'sct',
    ]);
  });

  it('id가 유일하다', () => {
    const ids = ASSESSMENT_GUIDES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // 2026-07-28: 감정 학습하기가 맨 앞, 그 바로 다음에 감정 기록(감정나침반) 설명이 오도록
  // 배치해달라는 요청. 화면 표시 순서는 배열 순서를 그대로 따르므로 여기서 순서 자체를 고정한다.
  it('감정 학습하기가 첫 항목이고 바로 다음이 감정 기록이다', () => {
    const order = ASSESSMENT_GUIDES.map((g) => g.id);
    expect(order[0]).toBe('emotion-learning');
    expect(order[1]).toBe('emotion');
  });

  it('모든 검사가 안내서에 필요한 필드를 빠짐없이 갖는다', () => {
    ASSESSMENT_GUIDES.forEach((guide) => {
      expect(guide.icon, `${guide.id}.icon`).toBeTruthy();
      expect(guide.studentName, `${guide.id}.studentName`).toBeTruthy();
      expect(guide.formalName, `${guide.id}.formalName`).toBeTruthy();
      expect(guide.summary, `${guide.id}.summary`).toBeTruthy();
      expect(guide.format.items, `${guide.id}.format.items`).toBeTruthy();
      expect(guide.format.duration, `${guide.id}.format.duration`).toBeTruthy();
      expect(guide.timing.when, `${guide.id}.timing.when`).toBeTruthy();
      expect(guide.timing.why, `${guide.id}.timing.why`).toBeTruthy();
    });
  });

  it('모든 검사가 유효한 유형으로 분류된다', () => {
    ASSESSMENT_GUIDES.forEach((guide) => {
      expect(Object.keys(ASSESSMENT_TYPES)).toContain(guide.type);
    });
  });

  it('모든 검사가 문헌 근거를 최소 2개 이상 밝힌다', () => {
    ASSESSMENT_GUIDES.forEach((guide) => {
      expect(guide.origins.length, `${guide.id} origins`).toBeGreaterThanOrEqual(2);
      guide.origins.forEach((origin) => {
        expect(origin.source, `${guide.id} origin.source`).toBeTruthy();
        expect(origin.note, `${guide.id} origin.note`).toBeTruthy();
      });
    });
  });

  it('모든 검사가 측정 내용과 유의사항을 각각 2개 이상 제시한다', () => {
    ASSESSMENT_GUIDES.forEach((guide) => {
      expect(guide.measures.length, `${guide.id} measures`).toBeGreaterThanOrEqual(2);
      expect(guide.cautions.length, `${guide.id} cautions`).toBeGreaterThanOrEqual(2);
    });
  });
});

describe('문헌 근거의 정확성', () => {
  it('각 투사검사가 원전 개발자를 명시한다', () => {
    const expected = {
      sct: 'Sacks',
      htp: 'Buck',
      kfd: 'Burns & Kaufman',
      pitr: 'Verinis',
      personality: 'Soto & John',
      relationship: 'Coie, Dodge & Coppotelli',
      emotion: 'Russell',
    };
    Object.entries(expected).forEach(([id, author]) => {
      const sources = findAssessmentGuide(id).origins.map((o) => o.source).join(' | ');
      expect(sources, `${id} 근거에 ${author}가 없음`).toContain(author);
    });
  });

  it('SCT 안내가 실제 구현된 학년별 문항 수와 일치한다(문서-코드 동기화)', () => {
    const sct = findAssessmentGuide('sct');
    const text = `${sct.format.items} ${sct.designNote}`;
    expect(text).toContain(String(SCT_QUESTION_COUNTS['3']));
    expect(text).toContain(String(SCT_QUESTION_COUNTS['4']));
    expect(text).toContain(String(SCT_QUESTION_COUNTS['5']));
  });

  it('SCT 안내가 국내 표준(30~33문항) 근거를 밝힌다', () => {
    const notes = findAssessmentGuide('sct').origins.map((o) => o.note).join(' ');
    expect(notes).toContain('30');
    expect(notes).toContain('33');
  });

  it('성격검사만 자기보고식으로 분류되고 그림검사 3종은 투사검사다', () => {
    expect(findAssessmentGuide('personality').type).toBe('selfReport');
    ['htp', 'kfd', 'pitr', 'sct'].forEach((id) => {
      expect(findAssessmentGuide(id).type, id).toBe('projective');
    });
  });
});

describe('권장 실시 시기', () => {
  it('월 단위 지시 없이 주기만 안내한다(특정 달을 지정하지 않음)', () => {
    const allWhen = ASSESSMENT_GUIDES.map((g) => g.timing.when).join(' | ');
    expect(allWhen).not.toMatch(/\d+월/);
    const cadenceLabels = ASSESSMENT_CADENCES.map((c) => c.label).join(' | ');
    expect(cadenceLabels).not.toMatch(/\d+월/);
  });

  it('그림·문장검사 4종과 성격검사는 학기 초 1회로 안내한다', () => {
    ['sct', 'htp', 'kfd', 'pitr', 'personality'].forEach((id) => {
      expect(findAssessmentGuide(id).timing.when, id).toBe('학기 초 1회');
    });
    const perSemester = ASSESSMENT_CADENCES.find((c) => c.id === 'perSemester');
    expect(perSemester.tests.sort()).toEqual(['htp', 'kfd', 'personality', 'pitr', 'sct']);
  });

  it('교우관계 검사는 주기적 실시이며 자리 교체 전을 권장한다', () => {
    const relationship = findAssessmentGuide('relationship');
    expect(relationship.timing.when).toContain('주기적');
    expect(relationship.timing.when).toContain('자리 교체');

    const periodic = ASSESSMENT_CADENCES.find((c) => c.id === 'periodic');
    expect(periodic.tests).toEqual(['relationship']);
    expect(periodic.label).toContain('자리 교체');
  });

  it('교우관계 검사는 학급 편성 직후 실시하지 말라는 경고를 유지한다', () => {
    const relationship = findAssessmentGuide('relationship');
    expect(relationship.timing.warning).toBeTruthy();
    expect(relationship.timing.warning).toContain('4~6주');
  });

  it('상시 활동(감정 기록·감정 학습)은 학기 초/주기적 주기에 섞이지 않는다', () => {
    const always = ASSESSMENT_CADENCES.find((c) => c.id === 'always');
    expect(always.tests).toEqual(['emotion', 'emotion-learning']);
    expect(findAssessmentGuide('emotion').type).toBe('daily');
    // 감정 학습하기는 검사가 아니라 수업 활동이므로 별도 유형으로 구분한다.
    expect(findAssessmentGuide('emotion-learning').type).toBe('learning');
  });

  it('감정 학습하기 안내는 실제 카탈로그 단계 구성을 따른다', () => {
    const guide = findAssessmentGuide('emotion-learning');
    const maxLevel = Math.max(...EMOTION_CATALOG.map((e) => e.unlockLevel));
    // 단계 수와 최종 어휘 수를 문서에 적어두면 감정을 추가할 때 안내만 옛 값으로 남는다.
    expect(guide.format.items).toContain(`${maxLevel}단계`);
    expect(guide.summary).toContain(`${EMOTION_CATALOG.length}개`);
    // 퀴즈 통과 기준과 경험치도 실제 구현값과 일치해야 한다.
    expect(guide.designNote).toContain('80%');
    expect(guide.designNote).toContain(`${XP_RULES.learnedWord}XP`);
    expect(guide.designNote).toContain(`${XP_RULES.learningLevelPassed}XP`);
  });

  // 2026-07-28: 감정 학습하기가 Yale RULER 기법을 참고한다는 내용이 안내서에 빠져 있다는 지적.
  // '감정 단계 관리' 화면에는 이미 있었지만 검사 안내서 문헌 근거에는 없었다.
  it('감정 학습하기 문헌 근거에 Yale RULER가 명시된다', () => {
    const guide = findAssessmentGuide('emotion-learning');
    const rulerSource = guide.origins.find((origin) => origin.source.includes('RULER'));
    expect(rulerSource, 'RULER 출처가 origins에 없음').toBeTruthy();
    expect(rulerSource.source).toContain('Yale');
    expect(rulerSource.note).toContain('공식 RULER');
  });

  it('모든 검사가 정확히 하나의 주기에 속한다', () => {
    const assigned = ASSESSMENT_CADENCES.flatMap((c) => c.tests);
    expect(assigned.sort()).toEqual(ASSESSMENT_GUIDES.map((g) => g.id).sort());
    expect(new Set(assigned).size).toBe(assigned.length);
  });

  it('주기가 참조하는 검사 id가 모두 실제 안내서에 존재한다', () => {
    ASSESSMENT_CADENCES.forEach((cadence) => {
      cadence.tests.forEach((id) => {
        expect(findAssessmentGuide(id), `${cadence.id}의 ${id}를 찾을 수 없음`).not.toBeNull();
      });
    });
  });
});

describe('공통 원칙', () => {
  it('진단이 아님을 가장 먼저 명시한다', () => {
    expect(COMMON_PRINCIPLES[0].title).toContain('진단이 아닙니다');
  });

  it('재실시 간격과 개인정보 보호 원칙을 포함한다', () => {
    const text = COMMON_PRINCIPLES.map((p) => `${p.title} ${p.body}`).join(' ');
    expect(text).toContain('3개월');
    expect(text).toContain('Wee');
  });
});

describe('헬퍼 함수', () => {
  it('findAssessmentGuide는 없는 id에 null을 반환한다', () => {
    expect(findAssessmentGuide('nope')).toBeNull();
    expect(findAssessmentGuide()).toBeNull();
  });

  it('countGuidesByType 합계가 전체 검사 수와 같다', () => {
    const counts = countGuidesByType();
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    expect(total).toBe(ASSESSMENT_GUIDES.length);
  });
});
