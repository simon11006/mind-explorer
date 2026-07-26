import { describe, it, expect } from 'vitest';
import {
  ASSESSMENT_GUIDES, ASSESSMENT_TYPES, ANNUAL_ROADMAP, COMMON_PRINCIPLES,
  findAssessmentGuide, countGuidesByType,
} from '../../src/data/assessment-guide.js';
import { SCT_QUESTION_COUNTS } from '../../src/data/sct-analysis-helpers.js';

describe('ASSESSMENT_GUIDES 구조', () => {
  it('앱에서 실시하는 검사를 모두 수록한다', () => {
    const ids = ASSESSMENT_GUIDES.map((g) => g.id).sort();
    expect(ids).toEqual(['emotion', 'htp', 'kfd', 'personality', 'pitr', 'relationship', 'sct']);
  });

  it('id가 유일하다', () => {
    const ids = ASSESSMENT_GUIDES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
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
  it('교우관계 검사는 학기 초 즉시 실시하지 말라는 경고를 포함한다', () => {
    const relationship = findAssessmentGuide('relationship');
    expect(relationship.timing.warning).toBeTruthy();
    expect(`${relationship.timing.why} ${relationship.timing.warning}`).toContain('4~6주');
  });

  it('그림·문장검사 4종이 학기 초 기준으로 1·2학기에 나뉘어 배치된다', () => {
    const scheduled = ANNUAL_ROADMAP.flatMap((term) => term.months.flatMap((m) => m.tests));
    ['sct', 'htp', 'kfd', 'pitr'].forEach((id) => {
      expect(scheduled, `${id}가 로드맵에 없음`).toContain(id);
    });
    const firstTerm = ANNUAL_ROADMAP[0].months.flatMap((m) => m.tests);
    const secondTerm = ANNUAL_ROADMAP[1].months.flatMap((m) => m.tests);
    expect(firstTerm).toContain('sct');
    expect(firstTerm).toContain('htp');
    expect(secondTerm).toContain('kfd');
    expect(secondTerm).toContain('pitr');
  });

  it('로드맵이 참조하는 검사 id가 모두 실제 안내서에 존재한다', () => {
    ANNUAL_ROADMAP.forEach((term) => {
      term.months.forEach((slot) => {
        slot.tests.forEach((id) => {
          expect(findAssessmentGuide(id), `로드맵의 ${id}를 찾을 수 없음`).not.toBeNull();
        });
      });
    });
  });

  it('상시 활동인 감정 기록은 특정 월 로드맵에 넣지 않는다', () => {
    const scheduled = ANNUAL_ROADMAP.flatMap((term) => term.months.flatMap((m) => m.tests));
    expect(scheduled).not.toContain('emotion');
    expect(findAssessmentGuide('emotion').type).toBe('daily');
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
