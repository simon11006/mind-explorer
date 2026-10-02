import { describe, it, expect, vi } from 'vitest';
import {
  listAvoidPairs, findAvoidPairsInGroups, buildAvoidSeparationInstructions, retryToSeparateAvoidPairs, findUnevenGroups,
} from '../../src/ui/teacher-relationship/group-formation.js';

/*
 * AI 모둠 구성: AI가 "회피 관계는 철저히 분리했다"고 쓰고도 '같이 놀고 싶지 않은 짝'을 같은
 * 모둠에 넣어 궁합 점수가 50점 안팎으로 나왔다. 금지 짝을 따로 알려 주고, 어기면 다시 요청한다.
 */
const links = [
  { source: 1, target: 5, type: 'avoid' },
  { source: 5, target: 1, type: 'avoid' }, // 서로 고른 경우도 한 짝
  { source: 8, target: 4, type: 'avoid' },
  { source: 1, target: 2, type: 'play' },
];
const group = (groupNumber, ids) => ({ groupNumber, members: ids.map((studentId) => ({ studentId })) });
const idOf = (m) => m.studentId;
const studentIds = [1, 2, 4, 5, 8, 9];

describe('금지 짝 목록', () => {
  it('방향과 중복을 없애고 좋은 선택은 뺀다', () => {
    expect(listAvoidPairs(links)).toEqual([[1, 5], [4, 8]]);
  });

  it('프롬프트에 한 줄씩 적는다. 금지 짝이 없으면 아무것도 넣지 않는다', () => {
    const text = buildAvoidSeparationInstructions(links);
    expect(text).toContain('- 1번 ↔ 5번');
    expect(text).toContain('- 4번 ↔ 8번');
    expect(buildAvoidSeparationInstructions([{ source: 1, target: 2, type: 'play' }])).toBe('');
  });

  it('같은 모둠에 들어간 금지 짝을 찾는다', () => {
    const groups = [group(1, [1, 5, 9]), group(2, [2, 4, 8])];
    expect(findAvoidPairsInGroups(groups, links, idOf)).toEqual([
      { groupNumber: 1, a: 1, b: 5 },
      { groupNumber: 2, a: 4, b: 8 },
    ]);
    expect(findAvoidPairsInGroups([group(1, [1, 4, 9]), group(2, [2, 5, 8])], links, idOf)).toEqual([]);
  });
});

describe('금지 짝이 남으면 다시 요청하기', () => {
  const bad = { groups: [group(1, [1, 5, 9]), group(2, [2, 4, 8])], overallStrategy: 'bad' };
  const good = { groups: [group(1, [1, 4, 9]), group(2, [2, 5, 8])], overallStrategy: 'good' };
  const base = { links, prompt: 'PROMPT', studentIds, idOf };

  it('이미 금지 짝이 없으면 다시 요청하지 않는다', async () => {
    const requestGroups = vi.fn();
    expect(await retryToSeparateAvoidPairs(good, { ...base, requestGroups })).toBe(good);
    expect(requestGroups).not.toHaveBeenCalled();
  });

  it('어긴 짝을 짚어 다시 요청하고, 나아진 결과로 바꾼다', async () => {
    const requestGroups = vi.fn().mockResolvedValue(good);
    const result = await retryToSeparateAvoidPairs(bad, { ...base, requestGroups });
    expect(result).toBe(good);
    expect(requestGroups).toHaveBeenCalledTimes(1);
    expect(requestGroups.mock.calls[0][0]).toContain('1번과 5번이 1모둠에 함께 있음');
    expect(requestGroups.mock.calls[0][0].startsWith('PROMPT')).toBe(true);
  });

  it('다시 받은 결과가 학생을 빠뜨리거나 모둠 인원을 바꾸면 버리고 원래 결과를 지킨다', async () => {
    const missing = { groups: [group(1, [1, 4]), group(2, [2, 5, 8])] }; // 9번 누락
    const resized = { groups: [group(1, [1, 4, 9, 2]), group(2, [5, 8])] }; // 3·3 → 4·2
    const requestGroups = vi.fn().mockResolvedValueOnce(missing).mockResolvedValueOnce(resized);
    expect(await retryToSeparateAvoidPairs(bad, { ...base, requestGroups })).toBe(bad);
    expect(requestGroups).toHaveBeenCalledTimes(2);
  });

  it('수동 배치를 어긴 결과도 버린다', async () => {
    const pins = [{ studentId: 9, groupNumber: 1 }];
    const breaksPin = { groups: [group(1, [1, 4, 8]), group(2, [2, 5, 9])] };
    const requestGroups = vi.fn().mockResolvedValue(breaksPin);
    expect(await retryToSeparateAvoidPairs(bad, { ...base, pins, requestGroups, maxRetries: 1 })).toBe(bad);
  });

  it('AI 호출이 실패해도 원래 결과를 돌려준다', async () => {
    const requestGroups = vi.fn().mockRejectedValue(new Error('network'));
    expect(await retryToSeparateAvoidPairs(bad, { ...base, requestGroups })).toBe(bad);
  });

  // 17명·4명 모둠에서 AI가 4·4·4·3·2로 나눠 2명짜리 모둠을 만든 적이 있다.
  it('희망 크기에서 ±1을 벗어난 모둠이 있으면 다시 요청하고, 고른 결과로 바꾼다', async () => {
    expect(findUnevenGroups([group(1, [1, 4, 9, 2]), group(2, [5, 8])], 3)).toEqual([]); // 4명·2명은 3±1 안
    const lopsided = { groups: [group(1, [1, 4, 9, 2, 8]), group(2, [5])] }; // 5명·1명
    expect(findUnevenGroups(lopsided.groups, 3)).toEqual([{ groupNumber: 1, size: 5 }, { groupNumber: 2, size: 1 }]);
    const requestGroups = vi.fn().mockResolvedValue(good);
    const result = await retryToSeparateAvoidPairs(lopsided, { ...base, groupSize: 3, requestGroups });
    expect(result).toBe(good);
    expect(requestGroups.mock.calls[0][0]).toContain('2모둠이 1명');
    expect(requestGroups.mock.calls[0][0]).toContain('2~4명');
  });

  it('완전히 없애지 못해도 금지 짝이 줄면 그 결과를 쓴다', async () => {
    const better = { groups: [group(1, [1, 4, 8]), group(2, [2, 5, 9])] }; // 4-8만 남음
    const requestGroups = vi.fn().mockResolvedValueOnce(better).mockResolvedValueOnce(null);
    expect(await retryToSeparateAvoidPairs(bad, { ...base, requestGroups })).toBe(better);
  });
});
