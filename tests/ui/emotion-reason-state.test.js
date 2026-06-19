import { describe, expect, it } from 'vitest';
import { getReasonCounterState } from '../../src/ui/emotion-flow/reason-state.js';

describe('reason counter state', () => {
  it('marks submit disabled until the minimum length is reached', () => {
    expect(getReasonCounterState(4, 10)).toEqual({
      count: 4,
      min: 10,
      complete: false,
      color: '#f59e0b',
      text: '4 / 10자 이상 입력해주세요',
      submitDisabled: true,
    });
    expect(getReasonCounterState(12, 10)).toMatchObject({
      complete: true,
      color: '#22c55e',
      submitDisabled: false,
    });
  });
});
