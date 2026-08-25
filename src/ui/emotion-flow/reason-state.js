/*
 * minLength 0 = 교사가 "제한 없음"으로 둔 상태 — 글자 수 요구를 걸지 않고 센 글자 수만 보여준다.
 * (0을 30으로 접어버리던 예전 동작은 교사 설정과 어긋났다. 2026-08-25 수정)
 */
export function getReasonCounterState(length, minLength = 30) {
  const count = Math.max(0, Number(length) || 0);
  const raw = Number(minLength);
  const min = Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 30;
  const complete = count >= min;
  if (min === 0) {
    return {
      count,
      min,
      complete: true,
      color: '#22c55e',
      text: `${count}자`,
      submitDisabled: false,
    };
  }
  return {
    count,
    min,
    complete,
    color: complete ? '#22c55e' : '#f59e0b',
    text: complete ? `${count}자 (${min}자 이상)` : `${count} / ${min}자 이상 입력해주세요`,
    submitDisabled: !complete,
  };
}
