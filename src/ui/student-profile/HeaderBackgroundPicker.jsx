import React, { useEffect, useState } from 'react';
import { db, collection, query, where, getDocs, doc, updateDoc } from '../../app/firebase.js';
import { STUDENT_HEADER_BACKGROUNDS, resolveStudentHeaderBackground } from '../../data/student-header-backgrounds.js';
import { saveStudentHeaderBackground } from '../../data/student-header-background-repository.js';

const fsDeps = { db, collection, query, where, getDocs, doc, updateDoc };

function updateStoredUser(student, backgroundId) {
  if (student) student.headerBackground = backgroundId;
  try {
    if (typeof window.localStorage?.getItem === 'function') {
      const stored = JSON.parse(window.localStorage.getItem('currentUser') || 'null');
      if (stored) {
        stored.headerBackground = backgroundId;
        window.localStorage.setItem('currentUser', JSON.stringify(stored));
      }
    }
  } catch (_) {
    // Firestore 저장은 완료됐으므로 로컬 캐시 실패는 무시한다.
  }
  window.dispatchEvent(new Event('maum:app-state-change'));
}

export function HeaderBackgroundPicker({ student }) {
  const savedBackground = resolveStudentHeaderBackground(student?.headerBackground).id;
  const [selected, setSelected] = useState(() => savedBackground);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setSelected(savedBackground);
  }, [savedBackground]);

  async function choose(backgroundId) {
    if (saving || backgroundId === selected) return;
    const previous = selected;
    setSelected(backgroundId);
    setSaving(true);
    setMessage('저장 중...');
    try {
      const saved = await saveStudentHeaderBackground(student, backgroundId, fsDeps);
      updateStoredUser(student, saved);
      setMessage('메인 화면 배경이 바뀌었어요.');
    } catch (error) {
      console.error('학생 헤더 배경 저장 실패:', error);
      setSelected(previous);
      setMessage('배경을 저장하지 못했어요. 다시 선택해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="profile-background-picker">
      <label>메인 화면 배경</label>
      <p>마음에 드는 풍경을 선택하면 바로 저장돼요.</p>
      <div className="profile-background-options">
        {STUDENT_HEADER_BACKGROUNDS.map((background) => (
          <button key={background.id} type="button"
            className={`profile-background-option${selected === background.id ? ' active' : ''}`}
            aria-pressed={selected === background.id} disabled={saving}
            onClick={() => choose(background.id)}>
            <span className="profile-background-preview" style={{ backgroundImage: `url(${background.image})` }} />
            <span><strong>{background.name}</strong><small>{background.description}</small></span>
            {selected === background.id ? <i className="bx bx-check" aria-hidden="true" /> : null}
          </button>
        ))}
      </div>
      <div className="profile-background-message" aria-live="polite">{message}</div>
    </div>
  );
}
