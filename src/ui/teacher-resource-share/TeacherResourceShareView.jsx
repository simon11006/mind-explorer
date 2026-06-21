import React from 'react';

const grades = ['3학년', '4학년', '5학년', '6학년', '3-6학년'];
const subjects = ['국어', '수학', '사회', '과학', '도덕', '체육', '음악', '미술', '실과', '영어', '창체'];
const modules = [
  '감정나침반',
  '마음그림여행',
  '생각탐험수첩',
  '고민망원경',
  '성격돋보기',
  '교우관계검사',
  '종합활용',
];

function SelectFilter({ id, label, options }) {
  return (
    <div className="filter-group">
      <select id={id} defaultValue="">
        <option value="">{label} (전체)</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}

export function TeacherResourceShareView({
  onSearchKeypress = (event) => window.handleSearchKeypress?.(event),
  onApplySearch = () => window.applyResourceSearch?.(),
  onResetFilters = () => window.resetResourceFilters?.(),
  onShowResourceWrite = () => window.showResourceWrite?.(),
} = {}) {
  return (
    <div className="resource-share-container" style={{ minHeight: 'calc(100vh - 250px)' }}>
      <div className="resource-share-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title">
              <i className="bx bx-book-open" /> 수업 아이디어 공유터
            </h2>
            <p className="page-subtitle">
              마음탐험대를 활용한 교수학습 자료와 수업 아이디어를 다른 선생님들과 공유해보세요!
            </p>
          </div>
          <div className="header-actions" />
        </div>
      </div>

      <div className="resource-filters">
        <div className="filter-row">
          <SelectFilter id="grade-filter" label="학년" options={grades} />
          <SelectFilter id="subject-filter" label="교과" options={subjects} />
          <SelectFilter id="module-filter" label="사용모듈" options={modules} />
          <div className="filter-group search-group">
            <div className="search-input-container">
              <input
                type="text"
                id="search-filter"
                placeholder="제목이나 내용으로 검색하세요"
                onKeyPress={onSearchKeypress}
              />
            </div>
          </div>
          <div className="action-group">
            <button className="btn btn-primary" type="button" onClick={onApplySearch}>
              <i className="bx bx-search" /> 검색
            </button>
            <button className="btn btn-secondary" type="button" onClick={onResetFilters}>
              <i className="bx bx-refresh" /> 필터 초기화
            </button>
            <button className="btn btn-success" type="button" onClick={onShowResourceWrite}>
              <i className="bx bx-edit" /> 글쓰기
            </button>
          </div>
        </div>
      </div>

      <div id="resource-content" className="resource-content">
        <div className="loading-container">
          <div className="loading-spinner" />
          <p>수업 아이디어를 불러오는 중...</p>
        </div>
      </div>
    </div>
  );
}
