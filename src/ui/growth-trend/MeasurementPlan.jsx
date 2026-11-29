import React from 'react';
import './measurement-plan.css';

function monthText(month, baseMonth, formatMonth) {
  return month === baseMonth ? formatMonth(month) : `${formatMonth(month)} (기준 ${formatMonth(baseMonth)})`;
}

/* 각 분석 제목 아래에 실제로 비교한 달과 같은 학생 수를 표기한다. */
export function MeasuredMonths({ item, formatMonth }) {
  if (!item?.preMonth) return null;
  return (
    <p className="ppa-measured-months">
      <i className="bx bx-calendar-check" aria-hidden="true" />
      {` 사전 ${formatMonth(item.preMonth)} → 사후 ${formatMonth(item.postMonth)} · 두 시점 모두 참여 ${item.keys.size}명`}
    </p>
  );
}

/* 자료별로 실제 비교에 쓴 달과 비교 학생 수. 기준 월과 다르면 기준 월을 함께 적는다. */
export function MeasurementPlanSection({ plan, usable, preMonth, postMonth, formatMonth }) {
  const excluded = plan.filter((item) => !usable.includes(item));
  return (
    <section className="ppa-section ppa-measurement-plan">
      <div className="ppa-section-heading compact">
        <div>
          <span className="ppa-kicker">실제 측정 시점</span>
          <h3>자료별로 비교한 달</h3>
          <p>
            기준 월에 비교할 자료가 없으면 사전은 그 이후, 사후는 그 이전에서 가장 가까운 달을 사용합니다.
            일부 학생만 참여한 달보다 3명 이상 비교할 수 있는 달을 먼저 고릅니다.
          </p>
        </div>
      </div>
      <div className="ppa-table-wrap">
        <table className="ppa-table ppa-compact-table">
          <thead>
            <tr>
              <th scope="col">자료</th>
              <th scope="col">사전 측정 월</th>
              <th scope="col">사후 측정 월</th>
              <th scope="col">두 시점 모두 참여</th>
            </tr>
          </thead>
          <tbody>
            {usable.map((item) => (
              <tr key={item.id} data-source={item.id}>
                <th scope="row">{item.label}</th>
                <td>{monthText(item.preMonth, preMonth, formatMonth)}</td>
                <td>{monthText(item.postMonth, postMonth, formatMonth)}</td>
                <td>{item.keys.size}명</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {excluded.length ? (
        <p className="ppa-interpretation-note">
          비교할 수 있는 자료가 없어 제외: {excluded.map((item) => item.label).join(', ')}
        </p>
      ) : null}
    </section>
  );
}
