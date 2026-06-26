import React, { useEffect, useRef } from 'react';
import { useTeacherWorryBoardData } from './useTeacherWorryBoardData.js';

const BOARD_MODULE_HTML = `
<div id="worry-module" class="module-screen teacher-worry-module">
  <div id="worry-list" class="module-content worry-list-container">
    <div class="loading-container"><div class="loading-spinner"></div><p>게시글을 불러오는 중...</p></div>
  </div>
  <div id="worry-view" class="module-content hidden"></div>
  <div id="worry-write" class="module-content hidden"></div>
  <div class="module-footer" id="worry-module-footer" style="display:none;">
    <button id="worry-back-btn" class="btn btn-secondary">돌아가기</button>
  </div>
</div>`;

export function TeacherWorryBoardViewManaged({ teacherInfo, isAdminMode = false }) {
  const { loading, stats } = useTeacherWorryBoardData(teacherInfo);
  const boardRef = useRef(null);

  useEffect(() => {
    if (!boardRef.current || !teacherInfo) return;
    boardRef.current.innerHTML = BOARD_MODULE_HTML;
    window.fromTeacherDashboard = true;
    if (typeof window.initWorryModule === 'function') {
      window.initWorryModule(window.db, window.auth, teacherInfo, true);
    }
    const run = async () => {
      if (typeof window.showWorryBoard === 'function') {
        await window.showWorryBoard(teacherInfo.isAdmin, teacherInfo);
      }
    };
    run();
  }, [teacherInfo]);

  const val = (n) => loading ? '-' : n;

  return (
    <div className="worry-board-teacher-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <div className="worry-board-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="header-text">
            <h2><i className="bx bxs-binoculars" /> 고민 망원경 - {isAdminMode ? '관리자용' : '교사용'}</h2>
            <p className="module-description">
              {isAdminMode
                ? '전체 학교의 고민을 통합 관리할 수 있습니다.'
                : '학생들의 고민을 확인하고 답변할 수 있습니다.'
              } 모든 학생 이름이 실명으로 표시됩니다.
            </p>
          </div>
          {isAdminMode && (
            <div className="header-filter-display">
              <div className="admin-observation-badge" id="dashboard-filter-display-text">
                <span style={{ color: '#1976d2', fontSize: 14, marginRight: 6 }}>🗺️</span>
                <span style={{ color: '#1976d2' }}>관측 중: 전체 학교 고민 구역</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="worry-stats-cards" id="worry-stats-container">
        <div className="stat-card">
          <div className="card-icon">📝</div>
          <div className="card-content">
            <div className="card-value">{val(stats.total)}</div>
            <div className="card-label">전체 고민글</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="card-icon">❓</div>
          <div className="card-content">
            <div className="card-value">{val(stats.unanswered)}</div>
            <div className="card-label">답변 대기</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="card-icon">✅</div>
          <div className="card-content">
            <div className="card-value">{val(stats.solved)}</div>
            <div className="card-label">해결 완료</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="card-icon">💬</div>
          <div className="card-content">
            <div className="card-value">{val(stats.comments)}</div>
            <div className="card-label">총 댓글수</div>
          </div>
        </div>
      </div>

      <div className="worry-board-content" id="teacher-worry-board" ref={boardRef}>
        <div className="loading-container">
          <div className="loading-spinner" />
          <p>고민게시판을 불러오는 중...</p>
        </div>
      </div>
    </div>
  );
}

export function TeacherWorryBoardView({ isAdminMode = false, needsFilter = false }) {
  if (needsFilter) {
    return (
      <div className="worry-board-teacher-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
        <div className="worry-board-header teacher-header-unified app-shell__teacher-header">
          <div className="header-content">
            <div className="header-text">
              <h2><i className="bx bxs-binoculars" /> 고민 망원경 - 관리자용</h2>
              <p className="module-description">학교, 학년, 반을 선택하면 해당 반의 고민을 확인할 수 있습니다.</p>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
          <div style={{ textAlign: 'center', background: '#f8f9fa', padding: '40px 60px', borderRadius: 12, border: '2px solid #e9ecef' }}>
            <div style={{ color: '#495057', fontSize: '1.4rem', fontWeight: 600, marginBottom: 8 }}>
              학교, 학년, 반을 선택해주세요
            </div>
            <div style={{ color: '#6c757d', fontSize: '1rem' }}>
              상단 필터에서 조건을 선택하시면 학생 목록이 표시됩니다
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="worry-board-teacher-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <div className="worry-board-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="header-text">
            <h2><i className="bx bxs-binoculars" /> 고민 망원경 - {isAdminMode ? '관리자용' : '교사용'}</h2>
            <p className="module-description">
              {isAdminMode
                ? '전체 학교의 고민을 통합 관리할 수 있습니다.'
                : '학생들의 고민을 확인하고 답변할 수 있습니다.'
              } 모든 학생 이름이 실명으로 표시됩니다.
            </p>
          </div>
          {isAdminMode && (
            <div className="header-filter-display">
              <div className="admin-observation-badge" id="dashboard-filter-display-text">
                <span style={{ color: '#1976d2', fontSize: 14, marginRight: 6 }}>🗺️</span>
                <span style={{ color: '#1976d2' }}>관측 중: 전체 학교 고민 구역</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="worry-stats-cards" id="worry-stats-container">
        <div className="stat-card">
          <div className="card-icon">📝</div>
          <div className="card-content">
            <div className="card-value" id="total-posts">-</div>
            <div className="card-label">전체 고민글</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="card-icon">❓</div>
          <div className="card-content">
            <div className="card-value" id="unanswered-posts">-</div>
            <div className="card-label">답변 대기</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="card-icon">✅</div>
          <div className="card-content">
            <div className="card-value" id="solved-posts">-</div>
            <div className="card-label">해결 완료</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="card-icon">💬</div>
          <div className="card-content">
            <div className="card-value" id="total-comments">-</div>
            <div className="card-label">총 댓글수</div>
          </div>
        </div>
      </div>

      <div className="worry-board-content" id="teacher-worry-board">
        <div className="loading-container">
          <div className="loading-spinner" />
          <p>고민게시판을 불러오는 중...</p>
        </div>
      </div>
    </div>
  );
}
