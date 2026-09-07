import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(__dirname, '../..');

describe('교우관계 모둠 생성 연결', () => {
  it('React 수동 배치 설정을 AI 모둠 생성 함수까지 전달한다', () => {
    const source = fs.readFileSync(
      path.join(repoRoot, 'src/ui/teacher-main/main-classic.js'),
      'utf-8',
    );

    // 이 인자가 빠지면 React의 { groupSizes, pins }가 탭 마운트 래퍼에서 버려져
    // 기본 4명 균등 배치가 실행된다. 그 결과 직접 지정한 모둠 수와 수동 배치가 모두 무시된다.
    expect(source).toContain('onGenerateGroups: (manualConfig) => window.generateGroupsWithAI?.(true, manualConfig)');
  });

  it('AI 조건 검증 실패를 자동 구성으로 조용히 대체하지 않는다', () => {
    const source = fs.readFileSync(
      path.join(repoRoot, 'src/ui/teacher-relationship/relationship-classic.js'),
      'utf-8',
    );

    expect(source).toContain("if (aiGroups?.source !== 'ai')");
    expect(source).toContain('자동 구성으로 대체하지 않았습니다');
    expect(source).not.toContain('setTimeout(() => generateGroups(manualConfig), 1000)');
  });
});
