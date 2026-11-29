import React from 'react';
import { meetsParticipation } from '../../data/pre-post-plan.js';
import './measurement-plan.css';

function monthText(month, baseMonth, formatMonth) {
  return month === baseMonth ? formatMonth(month) : `${formatMonth(month)} (기준 ${formatMonth(baseMonth)})`;
}

function MeasuredMonthCell({ month, baseMonth, count, total, formatMonth }) {
  // 80%에 못 미치는 달(79.6% 등)이 반올림돼 80%로 보이지 않게 내림한다.
  const percent = total ? Math.floor((count * 100) / total) : null;
  return (
    <td>
      <span className="ppa-plan-value">{monthText(month, baseMonth, formatMonth)}</span>
      {total ? (
        <small className={`ppa-plan-rate${meetsParticipation(count, total) ? '' : ' is-low'}`}>
          {`참여 ${count}/${total}명 (${percent}%)${meetsParticipation(count, total) ? '' : ' · 80% 미만'}`}
        </small>
      ) : null}
    </td>
  );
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
            전체 학생(현재 명단)의 80% 이상이 참여한 달을 먼저 고르고, 그중 사전은 기준 월 이후, 사후는 기준 월 이전에서
            가장 가까운 달을 사용합니다. 80% 이상인 달이 없으면 비교할 수 있는 가장 가까운 달을 사용합니다.
            감정 기록은 한 달에 2건 이상 남긴 학생을 참여한 것으로 셉니다.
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
                <MeasuredMonthCell
                  month={item.preMonth}
                  baseMonth={preMonth}
                  count={item.preCount}
                  total={item.totalStudents}
                  formatMonth={formatMonth}
                />
                <MeasuredMonthCell
                  month={item.postMonth}
                  baseMonth={postMonth}
                  count={item.postCount}
                  total={item.totalStudents}
                  formatMonth={formatMonth}
                />
                <td><span className="ppa-plan-value">{item.keys.size}명</span></td>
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
