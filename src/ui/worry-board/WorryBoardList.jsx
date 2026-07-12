import React, { useState } from 'react';
import { emotionTags } from './worry-constants.js';
import { getEmotionTagById, formatDateFriendly } from '../../data/worry-helpers.js';
import { deriveListAuthorDisplay } from '../../data/worry-permissions.js';

function PostRow({ post, index, start, totalPosts, userData, role, onOpen }) {
  const postNumber = totalPosts - (start + index);
  const commentCount = post.comments ? post.comments.length : 0;
  const { text: authorDisplay, isMyPost } = deriveListAuthorDisplay(post, userData, role);
  const emotionTag = getEmotionTagById(post.emotionTagId || 'worried', emotionTags);
  const emotionDisplayName = (post.emotionTagId === 'other' && post.customEmotion) ? post.customEmotion : emotionTag.name;
  const totalReactions = (post.reactions ? Object.values(post.reactions).reduce((s, c) => s + c, 0) : 0) + (post.likes || 0);
  const showAuthorColumn = role.isRealTeacher || role.isRealAdmin;

  return (
    <tr
      className={`post-row${post.solved ? ' solved-post' : ''}${isMyPost ? ' my-post' : ''}`}
      onClick={() => onOpen(post.id)}
    >
      <td className="text-center post-number" data-label="번호">{postNumber}</td>
      <td className="text-center post-emotion" data-label="감정">
        <span className="emotion-tag" style={{ backgroundColor: emotionTag.color }}>
          <span className="emotion-tag-icon">{emotionTag.icon}</span>
          <span className="emotion-tag-text">{emotionDisplayName}</span>
        </span>
      </td>
      <td className="post-title" data-label="제목">
        <div className="title-container">
          <span className="post-title-text" title={post.title}>{post.title}</span>
          {post.solved && <span className="solved-badge">해결완료</span>}
          {!showAuthorColumn && isMyPost && <span className="my-post-badge">내 글</span>}
          {commentCount > 0 && <span className="comment-count">💬 {commentCount}</span>}
        </div>
      </td>
      {showAuthorColumn && (
        <td className="text-center post-author" data-label="작성자">{authorDisplay}</td>
      )}
      <td className="text-center post-date" data-label="작성일">{formatDateFriendly(post.date)}</td>
      <td className="text-center post-reactions" data-label="반응">{totalReactions > 0 ? `❤️ ${totalReactions}` : '-'}</td>
    </tr>
  );
}

function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  const startPage = Math.max(1, page - 2);
  const endPage = Math.min(totalPages, startPage + 4);
  const pages = [];
  for (let i = startPage; i <= endPage; i++) pages.push(i);

  return (
    <div className="pagination">
      {page > 1 && (
        <button type="button" className="pagination-btn prev-btn" onClick={() => onPageChange(page - 1)}>
          <i className="bx bx-chevron-left" /> 이전
        </button>
      )}
      {pages.map((i) => (
        <button
          type="button"
          key={i}
          className={`pagination-btn page-number-btn${i === page ? ' active' : ''}`}
          onClick={() => onPageChange(i)}
        >
          {i}
        </button>
      ))}
      <div className="page-info">{page} / {totalPages} 페이지</div>
      {page < totalPages && (
        <button type="button" className="pagination-btn next-btn" onClick={() => onPageChange(page + 1)}>
          다음 <i className="bx bx-chevron-right" />
        </button>
      )}
    </div>
  );
}

export function WorryBoardList({ userData, role, list, onOpenPost, onWrite, hideHeader = false }) {
  const [searchType, setSearchType] = useState('title');
  const [searchText, setSearchText] = useState('');
  const showAuthorColumn = role.isRealTeacher || role.isRealAdmin;
  const colSpan = showAuthorColumn ? 6 : 5;

  const handleSearch = () => {
    const text = searchText.trim();
    if (!text) {
      alert('검색어를 입력해주세요.');
      return;
    }
    list.search({ searchType, searchText: text });
  };

  const handleReset = () => {
    setSearchText('');
    setSearchType('title');
    list.resetSearch();
  };

  return (
    <div id="worry-list" className="module-content">
      {/* 교사 대시보드 탭은 이미 상단 공통 헤더에 같은 제목/설명을 보여주므로 이 미니
          헤더는 생략한다 — 두 번째로는 .worry-module-header의 그라데이션 배경 규칙이
          #worry-module/.module-screen 조상에만 걸려 있어(학생 화면 전용), 교사 탭
          트리에는 조상이 없어 배경 없이 흰 글자만 남아 텍스트가 안 보이는 문제도 있었다
          (2026-07-11 피드백). */}
      {!hideHeader && (
        <div className="worry-module-header">
          <div className="header-content">
            <div className="header-icon-container"><span className="header-icon">🔭</span></div>
            <div className="header-text">
              <h2>고민 망원경</h2>
              <p className="module-description">친구들과 고민을 나누고 함께 해결해요! 마음이 무거운 고민은 나눌수록 가벼워져요.</p>
            </div>
          </div>
          <div className="header-decoration">
            <div className="stars">
              <span className="star">⭐</span><span className="star">✨</span><span className="star">💫</span>
              <span className="star">⭐</span><span className="star">✨</span>
            </div>
          </div>
        </div>
      )}

      <div className="board-top-controls">
        <div className="search-container">
          <div className="search-input-group">
            <select value={searchType} onChange={(e) => setSearchType(e.target.value)}>
              <option value="title">제목</option>
              <option value="content">내용</option>
              {showAuthorColumn && <option value="author">작성자</option>}
            </select>
            <input
              type="text"
              placeholder="검색어를 입력하세요"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
            />
            <button type="button" className="btn" onClick={handleSearch}>
              <i className="bx bx-search" /> 검색
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              <i className="bx bx-refresh" /> 초기화
            </button>
          </div>
        </div>
        {showAuthorColumn && (
          <label className="unsolved-only-toggle" style={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
            <input
              type="checkbox"
              checked={list.unsolvedOnly}
              onChange={() => list.toggleUnsolvedOnly()}
            />
            미해결만 보기
          </label>
        )}
        <button type="button" className="btn btn-primary" onClick={onWrite}>
          <i className="bx bx-pencil" /> 고민 글쓰기
        </button>
      </div>

      <div className="emotion-tag-filter-container">
        <span className="filter-label"><i className="bx bx-filter" style={{ color: '#4DB6AC' }} /> 어떤 감정의 고민을 찾고 있나요?</span>
        <div className="emotion-tag-buttons">
          {emotionTags.map((tag) => (
            <button
              type="button"
              key={tag.id}
              className={`emotion-tag-btn${list.activeEmotionTag === tag.id ? ' active' : ''}`}
              title={tag.name}
              onClick={() => list.filterByEmotionTag(tag.id)}
            >
              <div className="tag-icon-container">
                <span className="tag-icon-circle">{tag.icon}</span>
                <span className="tag-name-text">{tag.name}</span>
              </div>
            </button>
          ))}
          <button
            type="button"
            className={`emotion-tag-btn${list.activeEmotionTag === 'all' ? ' active' : ''}`}
            title="전체"
            onClick={() => list.filterByEmotionTag('all')}
          >
            <div className="tag-icon-container">
              <span className="tag-icon-circle">🔍</span>
              <span className="tag-name-text">모두 보기</span>
            </div>
          </button>
        </div>
      </div>

      <div className="board-table-container">
        <table className="board-table">
          <thead>
            <tr>
              <th width="8%" className="text-center">번호</th>
              <th width="12%" className="text-center">감정</th>
              <th width={showAuthorColumn ? '35%' : '50%'}>제목</th>
              {showAuthorColumn && <th width="15%" className="text-center">작성자</th>}
              <th width="15%" className="text-center">작성일</th>
              <th width="10%" className="text-center">반응</th>
            </tr>
          </thead>
          <tbody id="posts-container">
            {list.error && (
              <tr><td colSpan={colSpan} className="text-center">{list.error}</td></tr>
            )}
            {!list.error && !list.loading && list.posts.length === 0 && (
              <tr>
                <td colSpan={colSpan} className="no-posts">
                  <div className="no-posts-message">
                    <div className="no-posts-icon">📭</div>
                    <p>해당하는 고민 글이 없어요!</p>
                    <p>첫 번째 고민을 작성해보는 건 어떨까요?</p>
                  </div>
                </td>
              </tr>
            )}
            {!list.error && list.posts.map((post, index) => (
              <PostRow
                key={post.id}
                post={post}
                index={index}
                start={list.start}
                totalPosts={list.totalPosts}
                userData={userData}
                role={role}
                onOpen={onOpenPost}
              />
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={list.page} totalPages={list.totalPages} onPageChange={list.setPage} />
    </div>
  );
}
