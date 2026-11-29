import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// AI 마음돌봄 대화는 매우 민감하다. 이름이나 조건 없는 조회로 찾으면 다른 학교 학생의 대화까지
// 읽게 되므로, 학생 상세 화면은 반드시 학생을 구분하는 studentId로만 조회해야 한다.
describe('학생 상세 화면의 AI 대화 조회', () => {
  const source = readFileSync('src/ui/teacher-students-detail/students-detail-classic.js', 'utf8');
  const queries = source.split("window.collection(window.db, 'aiChatSessions')").slice(1)
    .map((rest) => rest.slice(0, rest.indexOf(');')));

  it('모든 조회에 studentId 조건이 있고, 이름으로는 찾지 않는다', () => {
    expect(queries.length).toBeGreaterThan(0);
    queries.forEach((query) => {
      expect(query).toContain("window.where('studentId', '==',");
      expect(query).not.toContain('studentName');
    });
  });
});
