import React, { useState } from 'react';
import { useWorryBoardList } from './useWorryBoardList.js';
import { WorryBoardList } from './WorryBoardList.jsx';
import { WorryPostForm } from './WorryPostForm.jsx';
import { WorryPostDetail } from './WorryPostDetail.jsx';
import { submitWorryPost } from '../../data/worry-post-actions.js';

/**
 * Self-contained worry board (고민 망원경): list -> write -> view, with
 * search/emotion-filter/pagination and full comment/reaction/solve/edit/
 * delete behavior. Used by both the student flow (mounted into
 * #worry-module) and the teacher/admin dashboard tab (rendered directly as
 * a React child — see TeacherWorryBoardView.jsx).
 */
export function WorryBoardApp({ userData, showFooterBack = false, onBack, hideHeader = false }) {
  const [view, setView] = useState('list'); // 'list' | 'write' | 'view'
  const [selectedPostId, setSelectedPostId] = useState(null);
  const list = useWorryBoardList({ userData });

  const openPost = (postId) => {
    setSelectedPostId(postId);
    setView('view');
  };

  const backToList = (opts = {}) => {
    setView('list');
    setSelectedPostId(null);
    if (opts.refresh) list.reload();
  };

  const handleSubmitPost = async (data) => {
    try {
      await submitWorryPost({ ...data, activeUser: userData });
      alert('게시글이 성공적으로 등록되었습니다.');
      backToList({ refresh: true });
    } catch (err) {
      alert('게시글 등록 중 오류가 발생했습니다: ' + err.message);
    }
  };

  return (
    <>
      {view === 'list' && (
        <WorryBoardList
          userData={userData}
          role={list.role}
          list={list}
          onOpenPost={openPost}
          onWrite={() => setView('write')}
          hideHeader={hideHeader}
        />
      )}
      {view === 'write' && (
        <WorryPostForm mode="write" onSubmit={handleSubmitPost} onCancel={() => setView('list')} />
      )}
      {view === 'view' && selectedPostId && (
        <WorryPostDetail postId={selectedPostId} activeUser={userData} onBack={backToList} />
      )}

      {showFooterBack && view === 'list' && (
        <div className="module-footer" id="worry-module-footer">
          <button type="button" className="btn btn-secondary" onClick={onBack}>돌아가기</button>
        </div>
      )}
    </>
  );
}
