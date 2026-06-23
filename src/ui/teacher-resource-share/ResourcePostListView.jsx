import React from 'react';

function Tag({ tag }) {
  if (!tag) return <span className="tag-none">-</span>;
  return <span className={tag.className}>{tag.label}</span>;
}

function PostRow({ post }) {
  return (
    <tr className="board-row" onClick={() => window.viewResourcePost?.(post.id)}>
      <td className="post-number" data-label="번호">{post.postNumber}</td>
      <td className="post-grade" data-label="학년">
        {post.grades.length ? post.grades.map((g, i) => <Tag key={i} tag={g} />) : <Tag tag={null} />}
      </td>
      <td className="post-category" data-label="교과">
        {post.subjects.length ? post.subjects.map((s, i) => <Tag key={i} tag={s} />) : <Tag tag={null} />}
      </td>
      <td className="post-module" data-label="모듈"><Tag tag={post.moduleTag} /></td>
      <td className="post-title" data-label="제목">
        <div className="title-content">
          <span className="title-text">
            {post.title}{post.hasFiles ? <i className="bx bx-paperclip file-icon" title="첨부파일" /> : null}
          </span>
        </div>
      </td>
      <td className="post-author" data-label="작성자">
        <div className="author-compact">
          <div className="author-name">{post.authorName}</div>
          <div className="author-school">{post.authorSchool}</div>
        </div>
      </td>
      <td className="post-date" data-label="작성일">{post.dateLabel}</td>
      <td className="post-views" data-label="조회">{post.views || 0}</td>
      <td className="post-likes" data-label="좋아요">{post.likeCount}</td>
      <td className="post-comments" data-label="댓글">{post.commentCount}</td>
    </tr>
  );
}

function Pagination({ totalPages, currentPage, onChangePage }) {
  const startPage = Math.max(1, currentPage - 2);
  const endPage = Math.min(totalPages, currentPage + 2);
  const pages = [];
  for (let i = startPage; i <= endPage; i++) pages.push(i);

  return (
    <div className="pagination">
      {currentPage > 1 ? (
        <button className="page-btn" type="button" onClick={() => onChangePage(currentPage - 1)}>‹ 이전</button>
      ) : null}
      {startPage > 1 ? (
        <>
          <button className="page-btn" type="button" onClick={() => onChangePage(1)}>1</button>
          {startPage > 2 ? <span className="page-dots">...</span> : null}
        </>
      ) : null}
      {pages.map((page) => (
        <button
          key={page}
          className={`page-btn${page === currentPage ? ' active' : ''}`}
          type="button"
          onClick={() => onChangePage(page)}
        >
          {page}
        </button>
      ))}
      {endPage < totalPages ? (
        <>
          {endPage < totalPages - 1 ? <span className="page-dots">...</span> : null}
          <button className="page-btn" type="button" onClick={() => onChangePage(totalPages)}>{totalPages}</button>
        </>
      ) : null}
      {currentPage < totalPages ? (
        <button className="page-btn" type="button" onClick={() => onChangePage(currentPage + 1)}>다음 ›</button>
      ) : null}
    </div>
  );
}

export function ResourcePostListView({
  posts = [],
  totalCount = 0,
  currentPage = 1,
  postsPerPage = 10,
  onChangePage = (page) => window.changeResourcePage?.(page),
  onSortChange = (value) => window.sortResourcePosts?.(value),
  onShowResourceWrite = () => window.showResourceWrite?.(),
}) {
  if (totalCount === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📝</div>
        <h3>아직 공유된 자료가 없습니다</h3>
        <p>첫 번째 자료를 공유해보세요!</p>
        <button className="btn btn-primary" type="button" onClick={onShowResourceWrite}>
          <i className="bx bx-edit" /> 글쓰기
        </button>
      </div>
    );
  }

  const totalPages = Math.ceil(totalCount / postsPerPage);

  return (
    <>
      <div className="board-header">
        <div className="board-stats">
          총 <strong>{totalCount}</strong>개의 자료가 공유되고 있습니다
        </div>
        <div className="sort-options">
          <select id="sort-select" defaultValue="latest" onChange={(event) => onSortChange(event.target.value)}>
            <option value="latest">최신순</option>
            <option value="popular">인기순</option>
            <option value="views">조회순</option>
          </select>
        </div>
      </div>

      <div className="board-table-container">
        <table className="board-table">
          <thead>
            <tr>
              <th style={{ width: 50 }}>번호</th>
              <th style={{ width: 120 }}>학년</th>
              <th style={{ width: 120 }}>교과</th>
              <th style={{ width: 80 }}>모듈</th>
              <th style={{ width: 380 }}>제목</th>
              <th style={{ width: 90 }}>작성자</th>
              <th style={{ width: 110 }}>작성일</th>
              <th style={{ width: 60 }}>조회</th>
              <th style={{ width: 65 }}>좋아요</th>
              <th style={{ width: 55 }}>댓글</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => <PostRow key={post.id} post={post} />)}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? <Pagination totalPages={totalPages} currentPage={currentPage} onChangePage={onChangePage} /> : null}
    </>
  );
}
