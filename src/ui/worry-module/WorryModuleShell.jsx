import React from 'react';

/*
 * index.html의 정적 #worry-module 마크업을 그대로 옮긴 셸(PersonalityModuleShell과 동일 패턴).
 * worry-module.js는 이 안의 id/class를 getElementById/querySelectorAll로 그대로 찾아 쓰므로
 * 동작은 바꾸지 않고 구조만 React가 그린다. posts-container/pagination/comments 등 동적
 * 목록 컨테이너는 기존처럼 빈 채로 두어 classic JS의 innerHTML 렌더가 그대로 채운다.
 */
export function WorryModuleShell() {
  return (
    <>
      {/* 게시판 목록 화면 */}
      <div id="worry-list" className="module-content">
        <h2>고민 망원경</h2>
        <div className="board-controls">
          <div className="search-container">
            <select id="search-type">
              <option value="title">제목</option>
              <option value="content">내용</option>
            </select>
            <input type="text" id="search-input" placeholder="검색어를 입력하세요" />
            <button id="search-btn" className="btn" type="button">
              <i className="bx bx-search" /> 검색
            </button>
            <button id="reset-search-btn" className="btn btn-secondary" type="button">
              <i className="bx bx-refresh" /> 초기화
            </button>
          </div>
          <button id="write-post-btn" className="btn" type="button">글쓰기</button>
        </div>

        <div className="board-table-container">
          <table className="board-table">
            <thead>
              <tr>
                <th width="10%">번호</th>
                <th width="50%">제목</th>
                <th width="25%">작성일</th>
                <th width="15%">공감수</th>
              </tr>
            </thead>
            <tbody id="posts-container" />
          </table>
        </div>

        <div id="pagination" className="pagination" />
      </div>

      {/* 게시글 쓰기 화면 */}
      <div id="worry-write" className="module-content hidden">
        <h2>고민 글쓰기</h2>
        <div className="form-group">
          <label htmlFor="post-title">제목</label>
          <input type="text" id="post-title" placeholder="제목을 입력하세요" />
        </div>
        <div className="form-group">
          <label htmlFor="post-content">내용</label>
          <textarea id="post-content" placeholder="고민을 자유롭게 적어주세요" rows={8} />
        </div>
        <div className="form-actions">
          <button id="submit-post" className="btn" type="button">등록하기</button>
          <button id="cancel-post" className="btn btn-secondary" type="button">취소하기</button>
        </div>
      </div>

      {/* 게시글 보기 화면 */}
      <div id="worry-view" className="module-content hidden">
        <div className="post-title-container">
          <h1 id="view-post-title" className="post-title">게시글 제목</h1>
          <div className="post-meta-info">
            <span className="post-date"><i className="bx bx-time" /><span id="view-post-date">2023-05-01</span></span>
            <span className="post-author"><i className="bx bx-user" /><span id="view-post-author">작성자: 익명</span></span>
          </div>
        </div>

        <div className="post-content-container">
          <div id="view-post-content" className="post-content">
            게시글 내용이 여기에 표시됩니다.
          </div>
        </div>
        <div className="post-actions-container">
          <button id="like-post" className="btn action-btn like-btn" type="button">
            <i className="bx bxs-heart" /> 공감하기 (<span id="like-count">0</span>)
          </button>
          <button id="solve-post" className="btn action-btn solve-btn hidden" type="button">
            <i className="bx bx-check-circle" /> 고민해결 표시하기
          </button>
          <div className="edit-delete-buttons hidden" id="post-manage-buttons">
            <button id="edit-post" className="btn action-btn edit-btn" type="button">수정</button>
            <button id="delete-post" className="btn action-btn delete-btn" type="button">삭제</button>
          </div>
        </div>

        <div className="comments-section">
          <h3><i className="bx bx-message-dots" /> 댓글</h3>
          <div id="comments" className="comments-list" />
          <div className="comment-form">
            <textarea id="comment-input" placeholder="댓글을 작성해보세요" />
            <button id="submit-comment" className="btn comment-submit-btn" type="button">댓글 등록</button>
          </div>
        </div>

        <div className="post-navigation">
          <button id="back-to-list" className="btn btn-secondary" type="button">
            <i className="bx bx-arrow-back" /> 목록으로
          </button>
        </div>
      </div>

      {/* 고민 망원경 모듈 공통 하단 - 게시글 상세 화면에서는 표시 안함 */}
      <div className="module-footer" id="worry-module-footer">
        <button id="worry-back-btn" className="btn btn-secondary" type="button">돌아가기</button>
      </div>
    </>
  );
}
