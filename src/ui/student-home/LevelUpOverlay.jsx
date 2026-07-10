import React, { useEffect, useState } from 'react';

/*
 * 레벨업 축하 오버레이. XP는 파생 계산이라 서버 레벨업 이벤트가 없으므로,
 * localStorage에 마지막으로 본 레벨을 기억해 상승 시 1회 축하한다.
 * 첫 방문(저장값 없음)에는 축하 없이 현재 레벨만 기록한다.
 */
export function lastSeenLevelKey(studentKey) {
  return `maum:lastSeenLevel:${studentKey}`;
}

export function LevelUpOverlay({ levelInfo, studentKey }) {
  const [celebration, setCelebration] = useState(null);

  useEffect(() => {
    if (!levelInfo || !studentKey || typeof window === 'undefined') return;
    try {
      const key = lastSeenLevelKey(studentKey);
      const prev = parseInt(window.localStorage.getItem(key), 10);
      if (Number.isFinite(prev) && levelInfo.level > prev) {
        setCelebration({ level: levelInfo.level, title: levelInfo.title, icon: levelInfo.icon });
      }
      window.localStorage.setItem(key, String(levelInfo.level));
    } catch (_) {
      // localStorage 접근 실패는 축하 생략으로 충분
    }
  }, [levelInfo, studentKey]);

  if (!celebration) return null;

  return (
    <div className="sh-levelup" role="dialog" aria-label="레벨업 축하">
      <div className="sh-levelup-card">
        <div className="sh-levelup-sparkles" aria-hidden="true">
          {['✨', '🎉', '⭐', '🎊', '✨', '🌟'].map((s, i) => (
            <span key={i} className={`sh-spark sh-spark-${i + 1}`}>{s}</span>
          ))}
        </div>
        <div className="sh-levelup-icon">{celebration.icon}</div>
        <p className="sh-levelup-eyebrow">LEVEL UP!</p>
        <h2 className="sh-levelup-level">Lv.{celebration.level}</h2>
        <p className="sh-levelup-title">{celebration.title}</p>
        <button type="button" className="sh-levelup-btn" onClick={() => setCelebration(null)}>
          좋아요!
        </button>
      </div>
    </div>
  );
}
