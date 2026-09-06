import React, { useState, useEffect, useCallback, useRef } from 'react';
import { emotionTags, emotionReactions } from './worry-constants.js';
import { getEmotionTagById, formatDateFriendly } from '../../data/worry-helpers.js';
import { derivePostDetailPermissions, deriveCommentPermissions } from '../../data/worry-permissions.js';
import {
  fetchWorryPost, toggleWorryReaction, removeWorryPost, markWorryPostSolved,
  addWorryComment, editWorryComment, deleteWorryComment, toggleWorryCommentLike,
  saveWorryPostEdit,
} from '../../data/worry-post-actions.js';
import { recordWorryPostReadXp } from '../../data/worry-visit-xp.js';
import { db, doc, setDoc } from '../../app/firebase.js';
import { WorryPostForm } from './WorryPostForm.jsx';

function CommentItem({ comment, postId, post, activeUser, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.content);
  const perms = deriveCommentPermissions(comment, activeUser, post);
  const isPostAuthor = !!(
    activeUser && post.authorId &&
    (String(activeUser.id) === String(post.authorId) || activeUser.id == post.authorId)
  );

  const handleSave = async () => {
    const trimmed = draft.trim();
    if (!trimmed) { alert('댓글 내용을 입력해주세요.'); return; }
    try {
      await editWorryComment(postId, comment.commentId, trimmed);
      setEditing(false);
      onChanged();
    } catch (err) {
      alert('댓글 수정에 실패했습니다: ' + err.message);
    }
  };

  const handleDelete = async () => {
    if (!confirm('정말로 이 댓글을 삭제하시겠습니까?')) return;
    try {
      await deleteWorryComment(postId, comment.commentId);
      onChanged();
    } catch (err) {
      alert('댓글 삭제에 실패했습니다: ' + err.message);
    }
  };

  const handleToggleLike = async () => {
    try {
      await toggleWorryCommentLike(postId, comment.commentId, activeUser);
      onChanged();
      if (!comment.liked) alert('이 댓글이 도움이 되었군요! 표시해 주셔서 감사합니다.');
    } catch (err) {
      alert(err.message || '도움됨 표시 처리 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className={`comment${comment.liked ? ' liked-comment' : ''}`}>
      <div className={`comment-container ${comment.liked ? 'highlighted-comment' : ''}`}>
        <div className="comment-header">
          <div className="comment-author">
            <span className={`author-icon ${comment.isTeacher ? 'teacher-icon' : 'student-icon'}`}>
              {comment.isTeacher ? '👨‍🏫' : '👦'}
            </span>
            <span className="author-name">{perms.displayName}</span>
            {comment.liked && <span className="helped-indicator">✨ 도움이 된 댓글</span>}
          </div>
          <div className="comment-date">{formatDateFriendly(comment.date)}</div>
        </div>

        <div className="comment-body">
          {editing ? (
            <div className="edit-comment-form">
              <textarea
                className="edit-comment-textarea"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                autoFocus
              />
              <div className="edit-buttons">
                <button type="button" className="btn btn-sm btn-primary save-edit-btn" onClick={handleSave}>
                  <i className="bx bx-save" /> 저장
                </button>
                <button type="button" className="btn btn-sm btn-secondary cancel-edit-btn" onClick={() => { setEditing(false); setDraft(comment.content); }}>
                  <i className="bx bx-x" /> 취소
                </button>
              </div>
            </div>
          ) : (
            <p>{comment.content.split('\n').map((line, i) => <React.Fragment key={i}>{i > 0 && <br />}{line}</React.Fragment>)}</p>
          )}
        </div>

        {!editing && (
          <div className="comment-actions">
            {isPostAuthor ? (
              <button type="button" className={`like-comment-btn${comment.liked ? ' active' : ''}`} onClick={handleToggleLike}>
                {comment.liked ? '❤️ 도움됨' : '🤍 도움됐어요!'}
              </button>
            ) : comment.liked ? <span className="helped-badge">❤️ 도움됨</span> : null}

            {perms.canEditDelete && (
              <div className="manage-buttons">
                <button type="button" className="edit-comment-btn" onClick={() => setEditing(true)}>
                  <i className="bx bx-edit" /> 수정
                </button>
                <button type="button" className="delete-comment-btn" onClick={handleDelete}>
                  <i className="bx bx-trash" /> 삭제
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function WorryPostDetail({ postId, activeUser, onBack }) {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentInput, setCommentInput] = useState('');
  const [isEditingPost, setIsEditingPost] = useState(false);
  const awardedPostIdRef = useRef(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const p = await fetchWorryPost(postId);
    setPost(p);
    setLoading(false);
  }, [postId]);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }); }, [postId]);

  // 글 하나를 실제로 열람한 시점에만 방문 XP를 준다(클릭만 하고 나가는 경우 방지).
  // 같은 글을 댓글 등록 등으로 다시 불러와도(reload) 이 postId에 대해 한 번만 시도한다.
  useEffect(() => {
    if (!post || awardedPostIdRef.current === postId) return;
    awardedPostIdRef.current = postId;
    recordWorryPostReadXp(activeUser, { db, doc, setDoc });
  }, [post, postId, activeUser]);

  if (loading) {
    return <div id="worry-view" className="module-content"><p>불러오는 중...</p></div>;
  }
  if (!post) {
    return (
      <div id="worry-view" className="module-content">
        <p>게시글을 찾을 수 없습니다.</p>
        <button type="button" className="action-btn list-btn" onClick={onBack}>
          <i className="bx bx-arrow-back" /> 목록으로 돌아가기
        </button>
      </div>
    );
  }

  const accessPerms = derivePostDetailPermissions(post, activeUser);
  if (!accessPerms.canView) {
    return (
      <div id="worry-view" className="module-content">
        <p>다른 반의 게시글에는 접근할 수 없습니다.</p>
        <button type="button" className="action-btn list-btn" onClick={onBack}>
          <i className="bx bx-arrow-back" /> 목록으로 돌아가기
        </button>
      </div>
    );
  }

  if (isEditingPost) {
    return (
      <WorryPostForm
        mode="edit"
        initial={post}
        onCancel={() => setIsEditingPost(false)}
        onSubmit={async (data) => {
          try {
            await saveWorryPostEdit(postId, data);
            const goList = confirm('게시글이 성공적으로 수정되었습니다! 🎉\n\n확인을 누르면 게시판 목록으로 돌아갑니다.\n취소를 누르면 수정된 게시글을 확인할 수 있습니다.');
            setIsEditingPost(false);
            if (goList) onBack({ refresh: true });
            else reload();
          } catch (err) {
            alert('게시글 수정에 실패했습니다: ' + err.message);
          }
        }}
      />
    );
  }

  const perms = accessPerms;
  const emotionTag = getEmotionTagById(post.emotionTagId || 'worried', emotionTags);
  const emotionDisplayName = (post.emotionTagId === 'other' && post.customEmotion) ? post.customEmotion : emotionTag.name;
  const comments = [...(post.comments || [])].sort((a, b) => {
    if (a.liked && !b.liked) return -1;
    if (!a.liked && b.liked) return 1;
    return new Date(b.date) - new Date(a.date);
  });

  const handleReaction = async (reactionId) => {
    try {
      await toggleWorryReaction(postId, reactionId, activeUser);
      reload();
    } catch (err) {
      alert('반응 추가 중 오류가 발생했습니다.');
    }
  };

  const handleDelete = async () => {
    if (!confirm('정말로 이 게시글을 삭제하시겠습니까?')) return;
    try {
      await removeWorryPost(postId);
      alert('게시글이 삭제되었습니다.');
      onBack({ refresh: true });
    } catch (err) {
      alert('게시글 삭제에 실패했습니다.');
    }
  };

  const handleSolve = async () => {
    try {
      await markWorryPostSolved(postId);
      const goList = confirm('고민이 해결되었습니다! 축하해요! 👏\n\n확인을 누르면 게시판 목록으로 돌아갑니다.\n취소를 누르면 해결된 게시글을 다시 확인할 수 있습니다.');
      if (goList) onBack({ refresh: true });
      else reload();
    } catch (err) {
      alert('고민 해결 처리에 실패했습니다.');
    }
  };

  const handleAddComment = async () => {
    const trimmed = commentInput.trim();
    if (!trimmed) { alert('댓글 내용을 입력해주세요.'); return; }
    try {
      await addWorryComment(postId, trimmed, activeUser);
      setCommentInput('');
      reload();
      alert('댓글이 성공적으로 등록되었습니다.');
    } catch (err) {
      alert('댓글 등록에 실패했습니다. 오류: ' + err.message);
    }
  };

  return (
    <div id="worry-view" className="module-content">
      <div className="post-view-container">
        <div className="post-info-container">
          <div className="post-title-area">
            <span className="emotion-tag large" style={{ backgroundColor: emotionTag.color }}>
              {emotionTag.icon} {emotionDisplayName}
            </span>
            <h2 className="post-title">{post.title} {post.solved && <span className="solved-badge">해결완료</span>}</h2>
          </div>
          <div className="post-meta">
            <span className="post-author">{perms.authorDisplay}</span>
            <span className="post-date">{formatDateFriendly(post.date)}</span>
          </div>
        </div>

        <div className="post-content-box">
          <div className="post-content">
            {post.content.split('\n').map((line, i) => <React.Fragment key={i}>{i > 0 && <br />}{line}</React.Fragment>)}
          </div>
        </div>

        <div className="reactions-container">
          {emotionReactions.map((reaction) => {
            const count = post.reactions?.[reaction.id] || 0;
            const active = !!post.userReactions?.[activeUser?.id]?.includes(reaction.id);
            return (
              <button
                type="button"
                key={reaction.id}
                className={`reaction-btn${active ? ' active' : ''}`}
                onClick={() => handleReaction(reaction.id)}
              >
                {reaction.icon} {reaction.name} <span className="reaction-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="post-actions">
          {perms.canEditDelete && (
            <button type="button" className="action-btn edit-btn" onClick={() => setIsEditingPost(true)}>
              <i className="bx bx-edit" /> 수정하기
            </button>
          )}
          {perms.canEditDelete && (
            <button type="button" className="action-btn delete-btn" onClick={handleDelete}>
              <i className="bx bx-trash" /> 삭제하기
            </button>
          )}
          {perms.isAuthor && !post.solved && (
            <button type="button" className="action-btn solve-btn" onClick={handleSolve}>
              <i className="bx bx-check-circle" /> 고민해결!
            </button>
          )}
        </div>

        <div className="comments-section">
          <h3><i className="bx bx-message-dots" /> 친구들의 도움말</h3>
          <div className="comments-list">
            {comments.length === 0 ? (
              <div className="no-comments">
                <div className="no-comments-icon">💭</div>
                <p>아직 댓글이 없어요!</p>
                <p>첫 번째 도움말을 남겨보세요.</p>
              </div>
            ) : comments.map((comment) => (
              <CommentItem
                key={comment.commentId}
                comment={comment}
                postId={postId}
                post={post}
                activeUser={activeUser}
                onChanged={reload}
              />
            ))}
          </div>
          <div className="comment-input-wrapper">
            <textarea
              placeholder="친구에게 도움이 될 이야기나 해결 방법을 알려주세요."
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleAddComment();
                }
              }}
            />
            <button type="button" className="comment-btn" onClick={handleAddComment}>
              <i className="bx bx-send" /> 댓글 등록
            </button>
          </div>
        </div>

        <div className="post-navigation">
          <button type="button" className="action-btn list-btn" onClick={() => onBack()}>
            <i className="bx bx-arrow-back" /> 목록으로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}
