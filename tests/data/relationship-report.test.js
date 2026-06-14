import { describe, it, expect } from 'vitest';
import RR from '../../relationship-report.js';

const { summarizeRelationshipData, buildRelationshipReportPrompt, parseRelationshipReport } = RR;

describe('summarizeRelationshipData — 저장 문서를 보고서 입력으로 요약', () => {
  const rel = {
    relationshipStyle: 'bridge_builder',
    studentNumber: 7,
    choices: {
      study: [{ id: '3', name: '김하나' }, { id: '5', name: '이둘' }],
      play: ['9'],
      avoid: ['11'],
      avoidReasons: { 11: '자주 다퉈요' },
    },
    personalityLinked: true,
    analysis: { summary: '또래와 두루 어울림' },
  };

  it('스타일·선택친구(중복제거)·영역별 선택을 추출', () => {
    const f = summarizeRelationshipData({ number: 7, name: '박셋' }, rel);
    expect(f.styleKey).toBe('bridge_builder');
    expect(f.name).toBe('박셋');
    expect(f.selectionsByCategory.study).toEqual(['김하나', '이둘']);
    expect(f.selectionsByCategory.play).toEqual(['9']);
    expect(f.selectedFriends).toEqual(expect.arrayContaining(['김하나', '이둘', '9', '11']));
  });
  it('avoidReasons는 선택집계에서 제외하고 avoid로 분리', () => {
    const f = summarizeRelationshipData({ number: 7, name: '박셋' }, rel);
    expect(f.selectionsByCategory.avoidReasons).toBeUndefined();
    expect(f.avoid).toEqual([{ friend: '11', reason: '자주 다퉈요' }]);
  });
  it('roster로 친구 토큰을 이름으로 해석', () => {
    const f = summarizeRelationshipData({ number: 7, name: '박셋' }, rel, { 9: '최아홉', 11: '한열하나' });
    expect(f.selectionsByCategory.play).toEqual(['최아홉']);
    expect(f.avoid[0].friend).toBe('한열하나');
  });
  it('성격연계·분석 텍스트 반영', () => {
    const f = summarizeRelationshipData({ number: 7, name: '박셋' }, rel);
    expect(f.hasPersonalityLink).toBe(true);
    expect(f.analysisText).toBe('또래와 두루 어울림');
  });
  it('빈/이상 데이터에도 안전', () => {
    const f = summarizeRelationshipData({}, {});
    expect(f.selectedFriends).toEqual([]);
    expect(f.avoid).toEqual([]);
    expect(f.styleKey).toBe('');
  });
});

describe('buildRelationshipReportPrompt — 프롬프트 구성', () => {
  it('스타일 한글명·선택친구·JSON 형식 지시 포함', () => {
    const f = summarizeRelationshipData({ number: 7, name: '박셋' }, {
      relationshipStyle: 'bridge_builder',
      choices: { study: ['김하나'] },
    });
    const p = buildRelationshipReportPrompt(f, '다리를 놓는 친구');
    expect(p).toContain('박셋');
    expect(p).toContain('다리를 놓는 친구');
    expect(p).toContain('김하나');
    expect(p).toContain('"headline"');
    expect(p).toContain('담임 지원 제언');
  });
  it('받은 선택(incoming)을 프롬프트에 포함', () => {
    const p = buildRelationshipReportPrompt({
      name: '박셋', number: 7, styleKey: 'bridge_builder',
      incoming: [{ fromName: '김하나', category: 'study' }, { fromName: '이둘', category: 'play' }],
      incomingAvoid: [{ fromName: '최아홉' }],
    }, '');
    expect(p).toContain('받은 선택');
    expect(p).toContain('김하나');
    expect(p).toContain('어려운 친구');
    expect(p).toContain('최아홉');
  });
});

describe('parseRelationshipReport — 응답 파싱', () => {
  it('정상 JSON(코드펜스 포함)', () => {
    const txt = '```json\n{"headline":"두루 어울리는 학생","sections":[{"title":"관계 양상","body":"여러 친구와 어울립니다."},{"title":"강점","body":"공감 능력이 좋아 보입니다."}]}\n```';
    const r = parseRelationshipReport(txt);
    expect(r.headline).toBe('두루 어울리는 학생');
    expect(r.sections).toHaveLength(2);
    expect(r.sections[0].title).toBe('관계 양상');
  });
  it('빈 섹션/깨진 입력 → null', () => {
    expect(parseRelationshipReport('그냥 텍스트')).toBeNull();
    expect(parseRelationshipReport('{"headline":"x","sections":[]}')).toBeNull();
    expect(parseRelationshipReport('')).toBeNull();
  });
});
