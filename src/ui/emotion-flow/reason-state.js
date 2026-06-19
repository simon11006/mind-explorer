export function getReasonCounterState(length, minLength = 30) {
  const count = Math.max(0, Number(length) || 0);
  const min = Math.max(1, Number(minLength) || 30);
  const complete = count >= min;
  return {
    count,
    min,
    complete,
    color: complete ? '#22c55e' : '#f59e0b',
    text: complete ? `${count}자 (${min}자 이상)` : `${count} / ${min}자 이상 입력해주세요`,
    submitDisabled: !complete,
  };
}
