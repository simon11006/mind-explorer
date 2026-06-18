import React, { useState } from 'react';

function selectDiaryCard(date) {
  document.querySelectorAll('.diary-card').forEach((card) => {
    card.classList.toggle('selected', card.dataset.date === date);
  });
}

export function EmotionDiary({ items = [], empty = {}, onRecordEmotion }) {
  const [selectedDate, setSelectedDate] = useState('');

  if (items.length === 0) {
    return (
      <div className="empty-month-emotions">
        <div className="empty-emotions-icon">{empty.icon || 'No records'}</div>
        <p>{empty.title || 'No recent emotion records'}</p>
        <p>{empty.subtitle || 'Record today first.'}</p>
        <button className="btn" type="button" onClick={onRecordEmotion}>
          {empty.button || 'Record emotion'}
        </button>
      </div>
    );
  }

  return (
    <div className="emotion-diary-container">
      {items.map((item) => {
        const classes = [
          'diary-card',
          item.categoryClass,
          item.isToday ? 'today-emotion' : '',
          selectedDate === item.date ? 'selected' : '',
        ]
          .filter(Boolean)
          .join(' ');

        const activate = () => {
          setSelectedDate(item.date);
          selectDiaryCard(item.date);
        };

        return (
          <div
            className={classes}
            data-date={item.date}
            key={`${item.date}-${item.name}-${item.reason}`}
            onClick={activate}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                activate();
              }
            }}
          >
            <div className="diary-card-header">
              <div className={`diary-date ${item.isToday ? 'today-date' : ''}`}>{item.dateDisplay}</div>
              <div className="diary-intensity">{item.intensityLabel}</div>
            </div>
            <div className="diary-card-content">
              <div className="diary-emotion-icon" style={{ fontSize: item.iconSize }}>{item.icon}</div>
              <div className="diary-emotion-info">
                <div className="diary-emotion-name">{item.name}</div>
                <div className="diary-reason">"{item.reason}"</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
