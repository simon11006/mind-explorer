import React, { useState } from 'react';
import { emotionTags } from './worry-constants.js';

/**
 * Shared write/edit form. In "edit" mode, `initial` pre-fills the fields.
 */
export function WorryPostForm({ mode = 'write', initial, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [content, setContent] = useState(initial?.content || '');
  const [emotionTagId, setEmotionTagId] = useState(initial?.emotionTagId || '');
  const [customEmotion, setCustomEmotion] = useState(initial?.customEmotion || '');
  const [submitting, setSubmitting] = useState(false);

  const isEdit = mode === 'edit';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent || !emotionTagId) {
      alert('모든 필수 항목을 입력해주세요.');
      return;
    }
    if (emotionTagId === 'other' && !customEmotion.trim()) {
      alert('기타 감정을 선택하셨습니다. 감정을 직접 입력해주세요.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({ title: trimmedTitle, content: trimmedContent, emotionTagId, customEmotion: customEmotion.trim() });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="worry-write" className="module-content">
      <div className="write-post-container">
        <h2><i className={`bx ${isEdit ? 'bx-edit' : 'bx-pencil'}`} /> {isEdit ? '고민 글 수정하기' : '고민 나누기'}</h2>
        <p className="write-description">
          {isEdit
            ? '제목, 감정, 내용을 모두 수정할 수 있어요!'
            : '마음이 무거운 고민을 친구들과 나누어보세요. 혼자 끙끙 앓지 말고 함께 해결해요!'}
        </p>

        <form className="worry-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="post-title">제목 <span className="required">*</span></label>
            <input
              type="text"
              id="post-title"
              placeholder="고민의 제목을 간단히 적어주세요"
              maxLength={100}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>지금 기분은 어떤가요? <span className="required">*</span></label>
            <div className="emotion-tag-selector">
              {emotionTags.map((tag) => (
                <button
                  type="button"
                  key={tag.id}
                  className={`emotion-select-btn${emotionTagId === tag.id ? ' selected' : ''}`}
                  style={{ '--tag-color': tag.color }}
                  onClick={() => setEmotionTagId(tag.id)}
                >
                  <span className="emotion-icon">{tag.icon}</span>
                  <span className="emotion-name">{tag.name}</span>
                </button>
              ))}
            </div>
            {emotionTagId === 'other' && (
              <div className="custom-emotion-container">
                <input
                  type="text"
                  placeholder="어떤 기분인지 직접 적어주세요"
                  maxLength={20}
                  value={customEmotion}
                  onChange={(e) => setCustomEmotion(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="post-content">고민 내용 <span className="required">*</span></label>
            <textarea
              id="post-content"
              placeholder="어떤 고민이 있나요? 친구들이 도움을 줄 수 있도록 자세히 적어주세요."
              rows={8}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
              <i className="bx bx-x" /> 취소
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <i className={`bx ${isEdit ? 'bx-save' : 'bx-send'}`} /> {isEdit ? '수정 완료' : '게시하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
