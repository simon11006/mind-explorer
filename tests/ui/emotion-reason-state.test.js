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

  it('교사가 0(제한 없음)으로 두면 글자 수를 요구하지 않는다', () => {
    expect(getReasonCounterState(0, 0)).toEqual({
      count: 0,
      min: 0,
      complete: true,
      color: '#22c55e',
      text: '0자',
      submitDisabled: false,
    });
    expect(getReasonCounterState(3, 0)).toMatchObject({ text: '3자', submitDisabled: false });
  });

  it('minLength가 비정상이면 기본 30자로 되돌린다', () => {
    expect(getReasonCounterState(1, -5).min).toBe(30);
    expect(getReasonCounterState(1, undefined).min).toBe(30);
    expect(getReasonCounterState(1, 'abc').min).toBe(30);
  });
});
