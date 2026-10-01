import { describe, it, expect } from 'vitest';
import { buildPitrPayload } from '../../src/data/pitr-repository.js';

describe('buildPitrPayload', () => {
  const base = { student: { school: 'A초', grade: '4', class: '1', number: 1, name: '권율' }, drawingDataUrl: 'data:x', responses: [], analysis: {} };

  it('검사 날짜는 한국 시간 기준이다(오전 9시 전 검사가 전날로 저장되던 문제)', () => {
    // 한국 시간 10월 2일 오전 8시 = UTC 10월 1일 23시
    expect(buildPitrPayload({ ...base, now: new Date('2026-10-01T23:00:00Z') }).date).toBe('2026-10-02');
    expect(buildPitrPayload({ ...base, now: new Date('2026-10-02T05:00:00Z') }).date).toBe('2026-10-02');
  });

  it('그림은 drawing.pitr와 drawings.pitr 양쪽에 저장한다(교사 화면 호환)', () => {
    const p = buildPitrPayload({ ...base, now: new Date('2026-10-02T05:00:00Z') });
    expect(p.drawing.pitr).toBe('data:x');
    expect(p.drawings.pitr).toBe('data:x');
    expect(p.testType).toBe('pitr');
  });
});
