import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { analysisItemToText, normalizeAnalysisItems, isBrokenSavedAnalysisHtml } from '../../src/data/relationship-ai-analysis-items.js';

/*
 * 교사 대시보드 교우관계 탭 'AI 기반 종합 분석'에서 재생성을 누르면 '학급의 강점'과
 * '주의 필요 영역'이 "[object Object]"로 찍혔다(2026-10-03 처인초 4-1). AI가 항목을 문자열
 * 대신 객체로 답했기 때문이다.
 */
describe('종합 분석 항목 정리', () => {
  it('문자열 항목은 그대로 둔다', () => {
    expect(analysisItemToText('상호 선택 관계가 20쌍으로 안정적입니다.')).toBe('상호 선택 관계가 20쌍으로 안정적입니다.');
  });

  it('객체로 온 항목은 안의 글을 꺼내 잇는다', () => {
    const item = { 관찰근거: '상호 관계가 20쌍으로 활발함', 교사행동: '짝 활동을 꾸준히 유지하세요.' };
    expect(analysisItemToText(item)).toBe('상호 관계가 20쌍으로 활발함. 짝 활동을 꾸준히 유지하세요.');
  });

  it('겹겹이 싸인 값과 배열도 풀어낸다', () => {
    const item = { point: '고립 위험 3명', detail: { target: ['5번', '9번'], action: '2~3인 협력 활동부터 연결' } };
    const text = analysisItemToText(item);
    expect(text).toContain('고립 위험 3명');
    expect(text).toContain('9번');
    expect(text).not.toContain('[object');
  });

  it('목록 전체를 문자열 목록으로 바꾸고 빈 항목은 버린다', () => {
    expect(normalizeAnalysisItems([{ a: '가' }, '나.', {}, null, '  '])).toEqual(['가.', '나.']);
    expect(normalizeAnalysisItems(undefined)).toEqual([]);
  });

  it('깨진 채 저장된 결과를 알아본다', () => {
    expect(isBrokenSavedAnalysisHtml('<li>[object Object]</li>')).toBe(true);
    expect(isBrokenSavedAnalysisHtml('<li>정상 문장</li>')).toBe(false);
    expect(isBrokenSavedAnalysisHtml(null)).toBe(false);
  });
});

describe('교우관계 종합 분석 배선(classic)', () => {
  const source = fs.readFileSync(
    path.resolve(__dirname, '../../src/ui/teacher-relationship/relationship-classic.js'),
    'utf-8',
  );

  it('강점·주의 항목은 정리 함수를 거친 뒤에만 화면에 쓴다', () => {
    expect(source).toContain('normalizeAnalysisItems(analysis.strengths)');
    expect(source).toContain('normalizeAnalysisItems(analysis.concerns)');
    expect(source).not.toMatch(/analysis\.(strengths|concerns)\.map\(cleanLooseJsonText\)/);
  });

  it('깨진 채 저장된 결과는 다시 쓰지 않는다(두 곳 모두)', () => {
    expect(source.split('!isBrokenSavedAnalysisHtml(savedAnalysis)').length - 1).toBe(2);
  });

  // 9월에 검사하고 10월에 접속하면 조회월은 '9월'인데 학생 목록이 전원 '미완료'로 나왔다:
  // 목록을 조회월 옵션이 채워지기 전에 그려 '오늘의 달' 기준으로 조회했기 때문.
  it('조회월이 정해진 뒤 학생별 검사 현황을 그 달 기준으로 다시 그린다', () => {
    const start = source.indexOf('async function initializeRelationshipMonthSelector()');
    const end = source.indexOf('async function ', start + 10);
    const body = source.slice(start, end);
    const optionsFilled = body.indexOf('monthSelect.appendChild(option)');
    const redraw = body.indexOf('updateStudentParticipationList()');
    expect(optionsFilled).toBeGreaterThan(-1);
    expect(redraw).toBeGreaterThan(optionsFilled);
  });
});
