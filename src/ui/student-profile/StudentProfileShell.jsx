import React from 'react';
import { useAppState } from '../../app/AppStateContext.jsx';
import { useActivityStats } from './useActivityStats.js';
import { HeaderBackgroundPicker } from './HeaderBackgroundPicker.jsx';
import './student-profile-backgrounds.css';

const COLORS = [
  { value: 'mint', title: '민트색', i18n: 'profile.settings.theme.colors.mint', defaultActive: true },
  { value: 'blue', title: '파란색', i18n: 'profile.settings.theme.colors.blue' },
  { value: 'purple', title: '보라색', i18n: 'profile.settings.theme.colors.purple' },
  { value: 'orange', title: '주황색', i18n: 'profile.settings.theme.colors.orange' },
  { value: 'pink', title: '핑크색', i18n: 'profile.settings.theme.colors.pink' },
  { value: 'green', title: '초록색', i18n: 'profile.settings.theme.colors.green' },
  { value: 'red', title: '빨간색', i18n: 'profile.settings.theme.colors.red' },
];

const AVATARS = [
  { value: 'explorer', icon: '🧭' },
  { value: 'scientist', icon: '🔬' },
  { value: 'artist', icon: '🎨' },
  { value: 'astronaut', icon: '🚀', defaultActive: true },
  { value: 'doctor', icon: '👩‍⚕️' },
  { value: 'chef', icon: '👨‍🍳' },
  { value: 'teacher', icon: '👨‍🏫' },
  { value: 'police', icon: '👮‍♂️' },
  { value: 'musician', icon: '🎵' },
  { value: 'athlete', icon: '🏃‍♂️' },
  { value: 'bear', icon: '🐻' },
  { value: 'gamer', icon: '🎮' },
  { value: 'wizard', icon: '🧙‍♂️' },
  { value: 'ninja', icon: '🥷' },
  { value: 'cat', icon: '🐱' },
  { value: 'dog', icon: '🐶' },
];

export function StudentProfileShell() {
  const { currentUser, userType } = useAppState();
  // AppStateContext가 이제 실제 AppState를 반영하므로(Phase 13c), 교사/관리자로 로그인한
  // 세션에서도 이 컴포넌트가 마운트돼 있으면 currentUser가 채워진다 — 학생이 아닐 때는
  // 학생 전용 활동 통계 조회(useActivityStats)를 건너뛴다(잘못된 필드로 Firestore 쿼리 방지).
  const { counts } = useActivityStats(userType === 'student' ? currentUser : null);

  const grade = currentUser?.grade || '';
  const cls = currentUser?.class || '';
  const number = currentUser?.number || '';
  const school = currentUser?.school || '';
  const name = currentUser?.name || '';
  const studentInfoText = grade ? `${grade}학년 ${cls}반 ${number}번 학생` : '';

  return (
    <div className="profile-container app-shell__profile-container">
      <div className="profile-header app-shell__profile-header">
        <div className="profile-left-section app-shell__profile-left-section">
          <h2 data-i18n="profile.title">나의 마음탐험 기록</h2>
          <div className="profile-student-container app-shell__profile-student-container">
            <p id="profile-student-info" className="profile-student-detail app-shell__profile-student-detail">
              {studentInfoText}
            </p>
            <button id="student-profile-logout-btn" className="logout-btn">
              <i className="bx bx-log-out" /> <span data-i18n="dashboard.logout">로그아웃</span>
            </button>
          </div>
        </div>
        <div className="profile-character app-shell__profile-character">
          <span>📝</span>
        </div>
      </div>

      <div className="tabs">
        <button className="tab-btn active" data-tab="emotion-history" data-i18n="profile.tabs.emotionHistory">
          감정 기록
        </button>
        <button className="tab-btn" data-tab="test-history" data-i18n="profile.tabs.testHistory">검사 기록</button>
        <button className="tab-btn" data-tab="badges-collection" data-i18n="profile.tabs.badges">나의 배지</button>
        <button className="tab-btn" data-tab="settings" data-i18n="profile.tabs.settings">설정</button>
      </div>

      <div className="tab-content active" id="emotion-history">
        <div id="emotion-map-container" className="journey-map-container" />
        <div id="emotion-chart-container" className="chart-container">
          <canvas id="emotion-chart" />
        </div>
        <div id="emotion-insights" className="insights-container">
          <div id="emotion-insights-content" className="insights-content" />
        </div>
        <div id="emotion-history-list" className="history-list" />
      </div>

      <div className="tab-content" id="test-history">
        <h3 data-i18n="profile.testHistory.title">검사 기록</h3>
        <div className="test-records">
          <div className="test-section">
            <h4 data-i18n="profile.testHistory.sct.title">SCT 검사 기록</h4>
            <div id="sct-history" className="history-list" />
          </div>
          <div className="test-section">
            <h4 data-i18n="profile.testHistory.htp.title">HTP 검사 기록</h4>
            <div id="htp-history" className="history-list" />
          </div>
          <div className="test-section-row">
            <div className="test-section">
              <h4 data-i18n="profile.testHistory.personality.title">성격돋보기 검사</h4>
              <div id="personality-history" className="history-list" />
            </div>
            <div className="test-section">
              <h4 data-i18n="profile.testHistory.relationship.title">교우관계지도 검사</h4>
              <div id="relationship-history" className="history-list" />
            </div>
          </div>
        </div>
      </div>

      <div className="tab-content" id="badges-collection">
        <div className="badges-container">
          <div id="badges-list" className="badges-list">
            <p className="loading-text">
              <i className="bx bx-loader bx-spin" /> <span data-i18n="profile.badges.loading">배지 정보를 불러오는 중...</span>
            </p>
          </div>
        </div>
      </div>

      <div className="tab-content" id="settings">
        <div className="settings-container">
          <div id="student-records-mount" className="settings-records-corner" />

          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-icon">🎨</div>
              <h3 data-i18n="profile.settings.theme.title">내 화면 꾸미기</h3>
            </div>
            <div className="settings-options">
              <div className="theme-selector">
                <label data-i18n="profile.settings.theme.colorLabel">색상 테마 선택</label>
                <div className="color-options">
                  {COLORS.map((c) => (
                    <button
                      key={c.value}
                      className={`color-btn ${c.value}${c.defaultActive ? ' active' : ''}`}
                      data-theme={c.value}
                      data-i18n-title={c.i18n}
                      title={c.title}
                    />
                  ))}
                </div>
              </div>
              <div className="avatar-selector">
                <label data-i18n="profile.settings.theme.avatarLabel">내 캐릭터 선택</label>
                <div className="avatar-options">
                  {AVATARS.map((a) => (
                    <button
                      key={a.value}
                      className={`avatar-btn${a.defaultActive ? ' active' : ''}`}
                      data-avatar={a.value}
                    >
                      {a.icon}
                    </button>
                  ))}
                </div>
              </div>
              <HeaderBackgroundPicker student={currentUser} />
              <button className="btn save-theme-btn" data-i18n="profile.settings.theme.saveButton">
                내 테마 저장하기
              </button>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-icon">🔑</div>
              <h3 data-i18n="profile.settings.password.title">비밀번호 변경</h3>
            </div>
            <div className="settings-options">
              <div className="form-group">
                <label htmlFor="current-password" data-i18n="profile.settings.password.currentPassword">현재 비밀번호</label>
                <input
                  type="password"
                  id="current-password"
                  data-i18n-placeholder="profile.settings.password.currentPasswordPlaceholder"
                  placeholder="현재 사용 중인 비밀번호"
                />
              </div>
              <div className="form-group">
                <label htmlFor="new-password" data-i18n="profile.settings.password.newPassword">새 비밀번호</label>
                <input
                  type="password"
                  id="new-password"
                  data-i18n-placeholder="profile.settings.password.newPasswordPlaceholder"
                  placeholder="새로운 비밀번호"
                />
              </div>
              <div className="form-group">
                <label htmlFor="confirm-password" data-i18n="profile.settings.password.confirmPassword">새 비밀번호 확인</label>
                <input
                  type="password"
                  id="confirm-password"
                  data-i18n-placeholder="profile.settings.password.confirmPasswordPlaceholder"
                  placeholder="새 비밀번호 한번 더 입력"
                />
              </div>
              <button id="change-password-btn" className="btn" data-i18n="profile.settings.password.changeButton">
                비밀번호 변경하기
              </button>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-icon">📋</div>
              <h3 data-i18n="profile.settings.userInfo.title">내 정보 보기</h3>
            </div>
            <div className="settings-options">
              <div className="user-info">
                <p><strong data-i18n="profile.settings.userInfo.school">학교:</strong> <span id="user-school">{school}</span></p>
                <p><strong data-i18n="profile.settings.userInfo.gradeClass">학년/반:</strong> <span id="user-grade-class">{grade ? `${grade}학년 ${cls}반` : ''}</span></p>
                <p>
                  <strong data-i18n="profile.settings.userInfo.name">이름:</strong>
                  <span id="user-name-display">{name}</span>
                  <input type="text" id="user-name-input" className="name-edit-input hidden" placeholder="이름을 입력하세요" maxLength={10} />
                  <button id="edit-name-btn" className="edit-btn" data-action="edit-user-name" data-i18n="profile.settings.userInfo.editButton">수정</button>
                  <button id="save-name-btn" className="save-btn hidden" data-action="save-user-name" data-i18n="profile.settings.userInfo.saveButton">저장</button>
                  <button id="cancel-name-btn" className="cancel-btn hidden" data-action="cancel-edit-name" data-i18n="profile.settings.userInfo.cancelButton">취소</button>
                </p>
              </div>
              <div className="activity-stats">
                <h4 data-i18n="profile.settings.userInfo.activityTitle">내 마음탐험 현황</h4>
                <div className="stats-grid">
                  <div className="stats-item">
                    <div className="stats-icon">😊</div>
                    <div className="stats-info">
                      <span className="stats-count" id="emotion-count">{counts.emotionCount}</span>
                      <span className="stats-label" data-i18n="profile.settings.userInfo.emotionCount">감정 기록</span>
                    </div>
                  </div>
                  <div className="stats-item">
                    <div className="stats-icon">📝</div>
                    <div className="stats-info">
                      <span className="stats-count" id="sct-count">{counts.sctCount}</span>
                      <span className="stats-label" data-i18n="profile.settings.userInfo.sctTitle">생각 탐험수첩</span>
                    </div>
                  </div>
                  <div className="stats-item">
                    <div className="stats-icon">🎨</div>
                    <div className="stats-info">
                      <span className="stats-count" id="htp-count">{counts.htpCount}</span>
                      <span className="stats-label" data-i18n="profile.settings.userInfo.htpTitle">마음 그림여행</span>
                    </div>
                  </div>
                  <div className="stats-item">
                    <div className="stats-icon">☔</div>
                    <div className="stats-info">
                      <span className="stats-count" id="pitr-count">{counts.pitrCount}</span>
                      <span className="stats-label">비 내리는 날 내 마음 탐험</span>
                    </div>
                  </div>
                  <div className="stats-item">
                    <div className="stats-icon">💭</div>
                    <div className="stats-info">
                      <span className="stats-count" id="post-count">{counts.postCount}</span>
                      <span className="stats-label" data-i18n="profile.settings.userInfo.postCount">고민 나누기</span>
                    </div>
                  </div>
                  <div className="stats-item">
                    <div className="stats-icon">🔍</div>
                    <div className="stats-info">
                      <span className="stats-count" id="personality-count">{counts.personalityCount}</span>
                      <span className="stats-label" data-i18n="profile.settings.userInfo.personalityTitle">성격돋보기</span>
                    </div>
                  </div>
                  <div className="stats-item">
                    <div className="stats-icon">🤝</div>
                    <div className="stats-info">
                      <span className="stats-count" id="friendship-count">{counts.friendshipCount}</span>
                      <span className="stats-label" data-i18n="profile.settings.userInfo.friendshipTitle">교우관계지도</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-card-header">
              <div className="settings-icon">ℹ️</div>
              <h3 data-i18n="profile.settings.appInfo.title">앱 정보</h3>
            </div>
            <div className="settings-options">
              <div className="app-info">
                <p><strong data-i18n="profile.settings.appInfo.appName">앱 이름:</strong> <span data-i18n="profile.settings.appInfo.appNameValue">마음탐험대</span></p>
                <p><strong data-i18n="profile.settings.appInfo.version">버전:</strong> <span data-i18n="profile.settings.appInfo.versionValue">1.0.0</span></p>
                <p><strong data-i18n="profile.settings.appInfo.developer">개발:</strong> <span data-i18n="profile.settings.appInfo.developerValue">마음탐험대 개발팀</span></p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="profile-footer app-shell__profile-footer">
        <button id="profile-back-btn" className="btn btn-secondary" data-i18n="profile.backButton">돌아가기</button>
      </div>
    </div>
  );
}
