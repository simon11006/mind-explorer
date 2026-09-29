import React, { useMemo, useState } from 'react';
import { compareNetworkModels } from '../../data/relationship-network.js';
import { useRelationshipNetwork } from './useRelationshipNetwork.js';
import './relationship-network.css';

/*
 * 교우관계 관계망(소시오그램) 패널 — 교사 교우관계 탭.
 * 원형 배치 SVG: 노드=학생(받은 선택 수만큼 크게), 간선=선택 관계.
 *  - 상호 선택: 굵은 초록 실선 / 한쪽 선택: 회색 실선 / 기피: 붉은 점선
 *  - 비교 달을 고르면 새로 생긴 관계(파랑)와 사라진 관계(회색 점선)가 함께 표시된다.
 * 월 선택은 relationshipResults의 month(YYYY-MM) 목록에서 고른다.
 */

const SIZE = 620;
const CENTER = SIZE / 2;
const RADIUS = SIZE / 2 - 74;

function nodePositions(nodes) {
  const map = new Map();
  const n = nodes.length || 1;
  nodes.forEach((node, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    map.set(node.number, {
      x: CENTER + RADIUS * Math.cos(angle),
      y: CENTER + RADIUS * Math.sin(angle),
      angle,
    });
  });
  return map;
}

function monthLabel(month) {
  if (!month) return '';
  const [y, m] = month.split('-');
  return `${y}년 ${parseInt(m, 10)}월`;
}

function nodeRadius(received) {
  return 12 + Math.min(received * 2.2, 12);
}

// 한 방향 간선은 "누가 누구를 선택했는지"가 핵심 정보다 — 화살표가 선택받은 친구를
// 가리키도록, 곡선 끝을 노드 테두리 앞에서 끊고 marker-end 화살촉을 단다.
function Edge({ pair, pos, dimmed, tone, targetRadius = 0 }) {
  const from = pos.get(pair.source);
  const to = pos.get(pair.target);
  if (!from || !to) return null;

  // 살짝 휘는 곡선(중심 방향) — 겹치는 간선 구분에 도움.
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const cx = mx + (CENTER - mx) * 0.18;
  const cy = my + (CENTER - my) * 0.18;

  const styles = {
    mutual: { stroke: '#16a34a', strokeWidth: 2.6, dash: '', marker: null },
    // 서로를 같이 놀고 싶지 않은 친구로 고른 상호 기피 — 긍정 상호(초록 실선)의 부정 대응, 빨간 실선.
    avoidMutual: { stroke: '#dc2626', strokeWidth: 2.6, dash: '', marker: null },
    oneway: { stroke: '#94a3b8', strokeWidth: 1.4, dash: '', marker: 'url(#rnp-arrow-oneway)' },
    // 학생 포커스 시 방향을 같은 계열의 진하기로 구분: 긍정은 파랑 계열
    // (out=진한 파랑, in=연한 파랑), 기피는 빨강 계열(out=진한 빨강, in=연한 빨강).
    out: { stroke: '#2563eb', strokeWidth: 3, dash: '', marker: 'url(#rnp-arrow-out)' },
    in: { stroke: '#60a5fa', strokeWidth: 3, dash: '', marker: 'url(#rnp-arrow-in)' },
    avoid: { stroke: '#ef4444', strokeWidth: 1.6, dash: '5 4', marker: 'url(#rnp-arrow-avoid)' },
    avoidOut: { stroke: '#dc2626', strokeWidth: 2.6, dash: '5 4', marker: 'url(#rnp-arrow-avoid-out)' },
    avoidIn: { stroke: '#f87171', strokeWidth: 2.6, dash: '5 4', marker: 'url(#rnp-arrow-avoid-in)' },
    added: { stroke: '#2563eb', strokeWidth: 2.4, dash: '', marker: 'url(#rnp-arrow-added)' },
    removed: { stroke: '#b6c2d4', strokeWidth: 1.6, dash: '3 5', marker: 'url(#rnp-arrow-removed)' },
  }[tone];

  // 화살촉이 노드 원 아래에 숨지 않도록, 끝점을 (제어점→끝점) 방향으로 노드 반지름만큼 당긴다.
  let ex = to.x;
  let ey = to.y;
  if (styles.marker && targetRadius > 0) {
    const dx = to.x - cx;
    const dy = to.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    ex = to.x - (dx / len) * (targetRadius + 4);
    ey = to.y - (dy / len) * (targetRadius + 4);
  }

  return (
    <path
      d={`M ${from.x} ${from.y} Q ${cx} ${cy} ${ex} ${ey}`}
      fill="none"
      stroke={styles.stroke}
      strokeWidth={styles.strokeWidth}
      strokeDasharray={styles.dash}
      markerEnd={styles.marker || undefined}
      opacity={dimmed ? 0.08 : tone === 'out' || tone === 'in' || tone === 'avoidOut' || tone === 'avoidIn' ? 1 : tone === 'oneway' ? 0.65 : 0.9}
    />
  );
}

function ArrowDefs() {
  const arrows = [
    ['rnp-arrow-oneway', '#94a3b8'],
    ['rnp-arrow-out', '#2563eb'],
    ['rnp-arrow-in', '#60a5fa'],
    ['rnp-arrow-avoid', '#ef4444'],
    ['rnp-arrow-avoid-out', '#dc2626'],
    ['rnp-arrow-avoid-in', '#f87171'],
    ['rnp-arrow-added', '#2563eb'],
    ['rnp-arrow-removed', '#b6c2d4'],
  ];
  return (
    <defs>
      {arrows.map(([id, color]) => (
        <marker key={id} id={id} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={color} stroke="#ffffff" strokeWidth="0.6" strokeLinejoin="round" />
        </marker>
      ))}
    </defs>
  );
}

const TYPE_LABELS = { study: '공부', play: '놀이', support: '도움', leader: '리더', trust: '신뢰' };

// 포커스한 학생의 관계를 글로 풀어주는 요약 — "누가 누구를 선택했는지"를 명확히.
// 오른쪽 패널에 위치해 왼쪽 전체 관계망은 항상 그대로 보인다(2026-07-11: 포커스 상세가
// 차트 아래에 있어 "전체 관계망을 다시 보려면 어떻게 하냐"는 피드백 반영).
function FocusDetail({ focus, model, onClear }) {
  const node = model.nodes.find((n) => n.number === focus);
  if (!node) return null;

  const label = (n) => {
    const found = model.nodes.find((x) => x.number === n);
    return found ? `${found.number}번 ${found.name}` : `${n}번`;
  };
  const withTypes = (pair, name) => {
    const types = (pair.types || []).map((t) => TYPE_LABELS[t]).filter(Boolean);
    return types.length ? `${name} (${types.join('·')})` : name;
  };

  const chose = model.pairs.filter((p) => p.kind === 'positive' && p.source === focus);
  const chosenBy = model.pairs.filter((p) => p.kind === 'positive' && p.target === focus);
  const avoidsOut = model.pairs.filter((p) => p.kind === 'avoid' && p.source === focus);
  const avoidsIn = model.pairs.filter((p) => p.kind === 'avoid' && p.target === focus);

  return (
    <div className="rnp-focus">
      <div className="rnp-focus-head">
        <p className="rnp-focus-title">{node.number}번 {node.name}의 관계</p>
        <button type="button" className="rnp-focus-clear" onClick={onClear}>
          ✕ 선택 해제
        </button>
      </div>
      <div className="rnp-focus-row">
        <span className="rnp-focus-label rnp-focus-out">→ 내가 선택한 친구</span>
        <span>{chose.length ? chose.map((p) => withTypes(p, label(p.target))).join(', ') : '없음'}</span>
      </div>
      <div className="rnp-focus-row">
        <span className="rnp-focus-label rnp-focus-in">← 나를 선택한 친구</span>
        <span>{chosenBy.length ? chosenBy.map((p) => withTypes(p, label(p.source))).join(', ') : '없음'}</span>
      </div>
      {avoidsOut.length > 0 && (
        <div className="rnp-focus-row rnp-focus-avoid-out">
          <span className="rnp-focus-label">⚠ 내가 같이 놀고 싶지 않은 친구</span>
          <span>{avoidsOut.map((p) => label(p.target)).join(', ')}</span>
        </div>
      )}
      {avoidsIn.length > 0 && (
        <div className="rnp-focus-row rnp-focus-avoid-in">
          <span className="rnp-focus-label">⚠ 나와 같이 놀고 싶지 않은 친구</span>
          <span>{avoidsIn.map((p) => label(p.source)).join(', ')}</span>
        </div>
      )}
    </div>
  );
}

function deltaText(delta) {
  if (delta === 0) return '변화 없음';
  return `${delta > 0 ? '+' : '−'}${Math.abs(delta)}`;
}

function StudentChangeList({ items, emptyText }) {
  if (!items.length) return <p className="rnp-empty">{emptyText}</p>;
  return (
    <ul className="rnp-change-list">
      {items.slice(0, 6).map((item) => (
        <li key={item.number}>
          <span>{item.number}번 {item.name}</span>
          <strong className={item.delta > 0 ? 'is-up' : 'is-down'}>
            {item.before}표 → {item.current}표 ({deltaText(item.delta)})
          </strong>
        </li>
      ))}
    </ul>
  );
}

function TransferStudentList({ items }) {
  if (!items.length) return null;
  return (
    <ul className="rnp-change-list rnp-transfer-list">
      {items.map((item) => (
        <li key={item.number}>
          <span>{item.number}번 {item.name}<em>전학생</em></span>
          <strong>비교 달 미재적 · 현재 {item.received}표</strong>
        </li>
      ))}
    </ul>
  );
}

function RelationshipChangeList({ items, emptyText }) {
  if (!items.length) return <p className="rnp-empty">{emptyText}</p>;
  return (
    <ul className="rnp-change-list rnp-change-list-relations">
      {items.slice(0, 6).map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

function NetworkComparison({ baseMonth, comparisonMonth, comparison }) {
  return (
    <section className="rnp-comparison" aria-label="월별 관계망 비교">
      <div className="rnp-comparison-head">
        <div>
          <h4>월별 관계 변화 비교</h4>
          <p>{monthLabel(comparisonMonth)}에서 {monthLabel(baseMonth)}까지의 변화를 같은 기준으로 비교합니다.</p>
        </div>
        <span className="rnp-comparison-period">{monthLabel(comparisonMonth)} → {monthLabel(baseMonth)}</span>
      </div>

      <p className="rnp-comparison-note">
        아래 변화는 친구로 선택한 <strong>긍정 선택 관계</strong>만 비교한 결과입니다. ‘어려운 친구’로 지목한 기피 응답은 포함하지 않습니다.
        비교 달에 재적하지 않았던 전학생은 선택 증가와 새 관계 변화에서 제외하고 별도로 표시합니다.
      </p>

      <div className="rnp-compare-table" role="table" aria-label="월별 핵심 지표 비교">
        <div className="rnp-compare-row rnp-compare-row-head" role="row">
          <span role="columnheader">지표</span>
          <span role="columnheader">비교 달</span>
          <span role="columnheader">기준 달</span>
          <span role="columnheader">변화</span>
        </div>
        {comparison.metrics.map((metric) => (
          <div className="rnp-compare-row" role="row" key={metric.key}>
            <strong role="rowheader">{metric.label}</strong>
            <span role="cell">{metric.comparisonValue}{metric.unit}</span>
            <span role="cell">{metric.baseValue}{metric.unit}</span>
            <span role="cell" className={`rnp-metric-change is-${metric.trend}`}>{deltaText(metric.delta)}{metric.delta ? metric.unit : ''}</span>
          </div>
        ))}
      </div>

      <div className="rnp-watch-strip">
        <span><strong>관계 회복</strong> {comparison.reconnected.length ? comparison.reconnected.map((student) => `${student.number}번 ${student.name}`).join(', ') : '없음'}</span>
        <span><strong>새 관심 필요</strong> {comparison.newlyUnchosen.length ? comparison.newlyUnchosen.map((student) => `${student.number}번 ${student.name}`).join(', ') : '없음'}</span>
      </div>

      <div className="rnp-change-columns">
        <div className="rnp-change-column is-positive">
          <h5>선택이 늘어난 학생 <span>(긍정 선택)</span></h5>
          <StudentChangeList items={comparison.gained} emptyText="선택 수가 늘어난 학생이 없습니다." />
          {comparison.transferStudents.length ? <>
            <h5>비교 달 이후 전학생 <span>(증감 제외)</span></h5>
            <TransferStudentList items={comparison.transferStudents} />
          </> : null}
          <h5>새로 생긴 관계 <span>(긍정 선택)</span></h5>
          <RelationshipChangeList items={comparison.addedRelationships} emptyText="새로 생긴 관계가 없습니다." />
        </div>
        <div className="rnp-change-column is-negative">
          <h5>선택이 줄어든 학생 <span>(긍정 선택)</span></h5>
          <StudentChangeList items={comparison.declined} emptyText="선택 수가 줄어든 학생이 없습니다." />
          <h5>사라진 관계 <span>(긍정 선택)</span></h5>
          <RelationshipChangeList items={comparison.removedRelationships} emptyText="사라진 관계가 없습니다." />
        </div>
      </div>
    </section>
  );
}

function SnapshotStudentList({ students, ordered = false, showVotes = false, warning = false, emptyText }) {
  if (!students.length) return <p className="rnp-snapshot-empty">{emptyText}</p>;
  const List = ordered ? 'ol' : 'ul';
  return (
    <List className={`rnp-snapshot-list${warning ? ' is-warning' : ''}`}>
      {students.map((student) => (
        <li key={student.number}>
          {student.number}번 {student.name}
          {showVotes ? <em>{student.received}표</em> : null}
        </li>
      ))}
    </List>
  );
}

function MonthStudentComparison({ baseMonth, comparisonMonth, baseStudents, comparisonStudents, ordered, showVotes, warning, emptyText }) {
  return (
    <div className="rnp-month-student-comparison">
      <section>
        <h6>비교 달 <span>{monthLabel(comparisonMonth)}</span></h6>
        <SnapshotStudentList students={comparisonStudents} ordered={ordered} showVotes={showVotes} warning={warning} emptyText={emptyText} />
      </section>
      <section>
        <h6>기준 달 <span>{monthLabel(baseMonth)}</span></h6>
        <SnapshotStudentList students={baseStudents} ordered={ordered} showVotes={showVotes} warning={warning} emptyText={emptyText} />
      </section>
    </div>
  );
}

export function RelationshipNetworkPanel({ classInfo }) {
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedComparisonMonth, setSelectedComparisonMonth] = useState('');
  // hover는 스치는 강조, pinned는 클릭 고정 — 고정해 두면 마우스를 떼도 아래 요약이 남는다.
  const [hover, setHover] = useState(null);
  const [pinned, setPinned] = useState(null);
  const focus = hover ?? pinned;
  const setFocusHover = setHover;
  const togglePinned = (n) => setPinned((cur) => (cur === n ? null : n));
  const net = useRelationshipNetwork(classInfo, selectedMonth || undefined, selectedComparisonMonth || undefined);

  const pos = useMemo(() => (net.model ? nodePositions(net.model.nodes) : new Map()), [net.model]);
  const comparison = useMemo(
    () => compareNetworkModels(net.model, net.comparisonModel, net.diff),
    [net.model, net.comparisonModel, net.diff],
  );

  if (!net.enabled) return null;

  const model = net.model;
  const stats = model?.stats;
  const comparing = Boolean(net.comparisonMonth && net.comparisonModel && comparison);
  const focusName = focus != null ? (model?.nodes.find((n) => n.number === focus)?.name || `${focus}번`) : null;

  const touchesFocus = (pair) => focus == null || pair.source === focus || pair.target === focus;

  return (
    <div className="dashboard-card rnp">
      <div className="rnp-head">
        <h3 className="today-section-title">
          <i className="bx bx-network-chart" /> 관계망 분석
        </h3>
        <div className="rnp-controls">
          <label className="rnp-month">
            <span>기준 달</span>
            <select
              value={net.month || ''}
              onChange={(e) => {
                const nextMonth = e.target.value;
                setSelectedMonth(nextMonth);
                if (selectedComparisonMonth === nextMonth) setSelectedComparisonMonth('');
              }}
            >
              {net.months.map((m) => (
                <option key={m} value={m}>{monthLabel(m)}</option>
              ))}
            </select>
          </label>
          <label className={`rnp-month rnp-comparison-month${net.months.length < 2 ? ' is-disabled' : ''}`}>
            <span>비교 달</span>
            <select
              value={net.comparisonMonth || ''}
              disabled={net.months.length < 2}
              onChange={(e) => setSelectedComparisonMonth(e.target.value)}
            >
              <option value="">비교 안 함</option>
              {net.months.filter((month) => month !== net.month).map((month) => (
                <option key={month} value={month}>{monthLabel(month)}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {net.loading ? (
        <p className="rnp-note">관계망 데이터를 불러오는 중...</p>
      ) : net.error ? (
        <p className="rnp-note rnp-error">{net.error}</p>
      ) : !model ? (
        <p className="rnp-note">아직 교우관계 검사 결과가 없습니다. 학생들이 검사를 완료하면 관계망이 그려집니다.</p>
      ) : (
        <div className="rnp-body">
          <div className="rnp-chart-wrap">
            <svg
              className="rnp-svg"
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              role="img"
              aria-label={`${monthLabel(net.month)} 학급 관계망`}
              onMouseLeave={() => setFocusHover(null)}
            >
              <ArrowDefs />
              {/* 간선 — 화살촉이 노드에 가리지 않도록 선택받은 쪽 노드 반지름을 넘긴다 */}
              {model.pairs.filter((p) => p.kind === 'avoid').map((p) => {
                // 상호 기피는 방향 구분 없이 빨간 실선(긍정 상호의 초록 실선과 대응).
                let tone = p.mutual ? 'avoidMutual' : 'avoid';
                if (!p.mutual && focus != null && touchesFocus(p)) {
                  tone = p.source === focus ? 'avoidOut' : 'avoidIn';
                }
                return (
                  <Edge
                    key={`a${p.source}-${p.target}`}
                    pair={p}
                    pos={pos}
                    tone={tone}
                    dimmed={!touchesFocus(p)}
                    targetRadius={nodeRadius(model.nodes.find((n) => n.number === p.target)?.received || 0)}
                  />
                );
              })}
              {model.pairs.filter((p) => p.kind === 'positive' && !p.mutual).map((p) => {
                // 포커스 중에는 방향을 색으로 보여준다: 포커스 학생이 선택한 선=파랑(out),
                // 포커스 학생을 선택한 선=주황(in). 화살촉만으로는 선이 몰리는 노드 근처에서
                // 방향이 안 보인다는 피드백(2026-07-11) 반영.
                let tone = 'oneway';
                if (focus != null && touchesFocus(p)) {
                  tone = p.source === focus ? 'out' : 'in';
                }
                return (
                  <Edge
                    key={`p${p.source}-${p.target}`}
                    pair={p}
                    pos={pos}
                    tone={tone}
                    dimmed={!touchesFocus(p)}
                    targetRadius={nodeRadius(model.nodes.find((n) => n.number === p.target)?.received || 0)}
                  />
                );
              })}
              {model.pairs.filter((p) => p.kind === 'positive' && p.mutual).map((p) => (
                <Edge
                  key={`m${p.source}-${p.target}`}
                  pair={p}
                  pos={pos}
                  tone="mutual"
                  dimmed={!touchesFocus(p)}
                  targetRadius={nodeRadius(model.nodes.find((n) => n.number === p.target)?.received || 0)}
                />
              ))}
              {/* 노드 */}
              {model.nodes.map((node) => {
                const p = pos.get(node.number);
                const r = nodeRadius(node.received);
                const dimmed = focus != null && focus !== node.number
                  && !model.pairs.some((pair) => (pair.source === focus && pair.target === node.number) || (pair.target === focus && pair.source === node.number));
                const labelOut = 1 + (r + 14) / RADIUS;
                const lx = CENTER + (p.x - CENTER) * labelOut;
                const ly = CENTER + (p.y - CENTER) * labelOut;
                return (
                  <g
                    key={node.number}
                    opacity={dimmed ? 0.25 : 1}
                    onMouseEnter={() => setFocusHover(node.number)}
                    onClick={() => togglePinned(node.number)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={r}
                      fill={node.participated ? '#dbeafe' : '#f1f5f9'}
                      stroke={node.received === 0 && node.participated ? '#f97316' : node.participated ? '#2563eb' : '#cbd5e1'}
                      strokeWidth={node.received === 0 && node.participated ? 2.4 : 1.6}
                    />
                    <text x={p.x} y={p.y + 4} textAnchor="middle" className="rnp-node-num">{node.number}</text>
                    <text x={lx} y={ly + 4} textAnchor="middle" className="rnp-node-name">{node.name}</text>
                  </g>
                );
              })}
            </svg>
            <div className="rnp-legend">
              <span><i className="rnp-line rnp-line-mutual" /> 서로 선택</span>
              {model.pairs.some((p) => p.kind === 'avoid' && p.mutual) ? (
                <span className="rnp-dir-avoid-out"><i className="rnp-line rnp-line-avoid-mutual" /> 서로 같이 놀고 싶지 않음</span>
              ) : null}
              {focus == null ? (
                <span><i className="rnp-line rnp-line-oneway rnp-line-arrow" /> 한쪽만 선택 (화살표 = 선택받은 친구)</span>
              ) : (
                <>
                  <span className="rnp-dir-out"><i className="rnp-line rnp-line-out rnp-line-arrow-out" /> {focusName}이(가) 선택한 친구</span>
                  <span className="rnp-dir-in"><i className="rnp-line rnp-line-in rnp-line-arrow-in" /> {focusName}을(를) 선택한 친구</span>
                </>
              )}
              {focus == null ? (
                <span><i className="rnp-line rnp-line-avoid rnp-line-arrow-red" /> 기피 관계</span>
              ) : (
                <>
                  <span className="rnp-dir-avoid-out"><i className="rnp-line rnp-line-avoid-strong rnp-line-arrow-avoid-out" /> {focusName}이(가) 같이 놀고 싶지 않은 친구</span>
                  <span className="rnp-dir-avoid-in"><i className="rnp-line rnp-line-avoid-in rnp-line-arrow-avoid-in" /> {focusName}와(과) 같이 놀고 싶지 않은 친구</span>
                </>
              )}
              <span><i className="rnp-dot rnp-dot-unchosen" /> 선택 못 받음</span>
            </div>
            <p className="rnp-tip">
              {focus == null
                ? '학생 원을 클릭하면 그 학생이 선택한 친구와 그 학생을 선택한 친구가 오른쪽에 정리돼요. 원이 클수록 많이 선택된 학생이에요.'
                : '화살표는 항상 선택받은 친구를 가리켜요. 관계망은 그대로 있고, 오른쪽 상세는 다시 클릭하거나 선택 해제로 닫을 수 있어요.'}
            </p>
          </div>

          <div className="rnp-side">
            {focus != null ? <FocusDetail focus={focus} model={model} onClear={() => setPinned(null)} /> : null}
            <div className="rnp-stats">
              <div className="rnp-stat">
                <span className="rnp-stat-label">검사 참여</span>
                <strong>{stats.participatedCount} / {stats.totalCount}명</strong>
              </div>
              <div className="rnp-stat">
                <span className="rnp-stat-label">서로 선택한 쌍</span>
                <strong>
                  {stats.mutualPairCount}쌍
                  {comparing ? (
                    <em className="rnp-delta">
                      {' '}({monthLabel(net.comparisonMonth)} {net.comparisonModel.stats.mutualPairCount}쌍)
                    </em>
                  ) : null}
                </strong>
              </div>
              <div className="rnp-stat">
                <span className="rnp-stat-label">기피 관계</span>
                <strong>{stats.avoidCount}건</strong>
              </div>
              {comparing ? (
                <div className="rnp-stat rnp-stat-change">
                  <span className="rnp-stat-label">비교 달 → 기준 달 선택 관계 변화</span>
                  <div className="rnp-change-summary">
                    <span>
                      <small>새로 생긴 선택</small>
                      <strong className="rnp-delta-plus">{net.diff.added.length}건</strong>
                    </span>
                    <span>
                      <small>사라진 선택</small>
                      <strong className="rnp-delta-minus">{net.diff.removed.length}건</strong>
                    </span>
                  </div>
                </div>
              ) : null}
              <div className="rnp-stat rnp-stat-block">
                <span className="rnp-stat-label">많이 선택받은 학생</span>
                {comparing ? (
                  <MonthStudentComparison
                    baseMonth={net.month}
                    comparisonMonth={net.comparisonMonth}
                    baseStudents={stats.popularTop}
                    comparisonStudents={net.comparisonModel.stats.popularTop}
                    ordered
                    showVotes
                    emptyText="선택 데이터 없음"
                  />
                ) : stats.popularTop.length ? (
                  <ol className="rnp-list">
                    {stats.popularTop.map((s) => (
                      <li key={s.number}>{s.number}번 {s.name} <em>({s.received}표)</em></li>
                    ))}
                  </ol>
                ) : <p className="rnp-empty">데이터 없음</p>}
              </div>
              <div className="rnp-stat rnp-stat-block">
                <span className="rnp-stat-label">선택받지 못한 학생 (관심 필요)</span>
                {comparing ? (
                  <MonthStudentComparison
                    baseMonth={net.month}
                    comparisonMonth={net.comparisonMonth}
                    baseStudents={stats.unchosen}
                    comparisonStudents={net.comparisonModel.stats.unchosen}
                    warning
                    emptyText="해당 학생 없음"
                  />
                ) : stats.unchosen.length ? (
                  <ul className="rnp-list rnp-list-warn">
                    {stats.unchosen.map((s) => (
                      <li key={s.number}>{s.number}번 {s.name}</li>
                    ))}
                  </ul>
                ) : <p className="rnp-empty">모든 학생이 1표 이상 받았어요 🎉</p>}
              </div>
            </div>
          </div>
          {comparing ? (
            <NetworkComparison
              baseMonth={net.month}
              comparisonMonth={net.comparisonMonth}
              comparison={comparison}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
