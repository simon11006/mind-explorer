import React, { useState } from 'react';
import { showFindIdModal, showFindPasswordModal } from '../../app/find-account-modals.js';
import { startDemo } from '../../app/demo/demo-mode.js';
import './login.css';

// 로그인 없이 앱을 둘러보는 체험 입구. 처인초등학교를 배경으로 만든 가상 학급으로 들어가며
// 실제 학교 데이터와는 연결되지 않는다(src/app/demo 참고).
function DemoEntry({ onStart = startDemo }) {
  return (
    <section className="login-demo" aria-labelledby="login-demo-title">
      <h3 id="login-demo-title" className="login-demo-title">로그인 없이 둘러보기</h3>
      <div className="login-demo-options">
        <button
          type="button"
          className="login-demo-option"
          data-demo-role="teacher"
          title="학생 20명의 5주치 가상 기록이 담긴 교사 대시보드를 살펴봐요"
          onClick={() => onStart('teacher')}
        >
          <span aria-hidden="true">🧑‍🏫</span> 선생님으로 체험
        </button>
        <button
          type="button"
          className="login-demo-option"
          data-demo-role="student"
          title="감정 기록, 마음 검사, 성장 레벨을 직접 해봐요"
          onClick={() => onStart('student')}
        >
          <span aria-hidden="true">🧒</span> 학생으로 체험
        </button>
      </div>
      <p className="login-demo-note">처인초등학교 가상 학급 · 모든 이름과 기록은 가상이며 실제 학교 데이터와 연결되지 않아요</p>
    </section>
  );
}

export function LoginScreen({
  onShowFindId = showFindIdModal,
  onShowFindPassword = showFindPasswordModal,
  onStartDemo = startDemo,
} = {}) {
  const [activeTab, setActiveTab] = useState('student-login');

  function switchTab(tabId) {
    setActiveTab(tabId);
  }

  return (
    <>
      <header className="login-top-bar app-shell__login-bar">
        <div className="login-top-bar-inner">
          <div className="login-top-logo">
            <i className="bx bx-compass login-top-icon" />
            <span>마음탐험대</span>
          </div>
          <div className="login-top-actions">
            <div className="login-lang-wrap">
              <i className="bx bx-globe" />
              <select id="language-selector" className="login-lang-select">
                <option value="ko">한국어</option>
                <option value="en">English</option>
                <option value="th">ไทย</option>
              </select>
            </div>
            <button type="button" className="login-top-btn" data-action="download-student-manual">
              <i className="bx bx-help-circle" />
              <span data-i18n="login.downloadManual">학생용 설명서</span>
            </button>
            <button type="button" className="login-top-btn" data-action="download-teacher-manual">
              <i className="bx bx-help-circle" />
              <span>교사용 설명서</span>
            </button>
          </div>
        </div>
      </header>

      <main className="login-main">
        <div className="login-center-wrap">
          <div className="login-hero">
            <div className="login-hero-emblem">
              <span className="login-hero-deco">✦</span>
              <i className="bx bx-compass login-hero-compass" />
              <h2 className="login-hero-title" data-i18n="app.title">마음탐험대</h2>
              <i className="bx bxs-heart login-hero-heart" />
              <span className="login-hero-deco">✦</span>
            </div>
            <div className="login-hero-badge">
              <p className="login-hero-sub" data-i18n="app.subtitle">AI 디지털 마음성장지도</p>
            </div>
          </div>

          <div className="login-card-wrap">
            <img src="images/explorer2.png" alt="탐험대 캐릭터" className="login-char-left" />
            <div className="login-card">
              <div className="login-toggle-wrap">
                <button
                  className={`login-toggle-btn${activeTab === 'student-login' ? ' active' : ''}`}
                  data-tab="student-login"
                  type="button"
                  onClick={() => switchTab('student-login')}
                >
                  <span data-i18n="login.student">학생</span>
                </button>
                <button
                  className={`login-toggle-btn${activeTab === 'teacher-login' ? ' active' : ''}`}
                  data-tab="teacher-login"
                  type="button"
                  onClick={() => switchTab('teacher-login')}
                >
                  <span data-i18n="login.teacher">선생님</span>
                </button>
              </div>

              <div
                className={`login-tab-content${activeTab === 'student-login' ? ' active' : ''}`}
                id="student-login"
                style={{ display: activeTab === 'student-login' ? 'block' : 'none' }}
              >
                <div className="login-form-header">
                  <h3 data-i18n="login.studentLogin">학생 로그인</h3>
                  <button type="button" className="login-manual-btn login-manual-btn-teacher hidden" data-action="download-teacher-manual">
                    <i className="bx bx-download" /> 교사용 설명서
                  </button>
                </div>
                <form id="student-login-form">
                  <div className="login-field-icon-wrap">
                    <i className="bx bx-building-house login-field-icon" />
                    <input
                      type="text"
                      id="studentSchool"
                      data-i18n-placeholder="login.schoolPlaceholder"
                      placeholder="학교 이름을 써주세요 (예: 탐험초)"
                      autoComplete="off"
                      required
                      className="login-input login-input-icon"
                    />
                  </div>
                  <div className="login-row3">
                    <div className="login-row3-item">
                      <label className="login-row3-label">학년</label>
                      <div className="login-select-wrap">
                        <select id="studentGrade" required className="login-input login-select">
                          <option value="" data-i18n="login.selectGrade">선택</option>
                          <option value="3" data-i18n="login.grade3">3학년</option>
                          <option value="4" data-i18n="login.grade4">4학년</option>
                          <option value="5" data-i18n="login.grade5">5학년</option>
                          <option value="6" data-i18n="login.grade6">6학년</option>
                        </select>
                      </div>
                    </div>
                    <div className="login-row3-item">
                      <label className="login-row3-label">반</label>
                      <div className="login-select-wrap">
                        <select id="studentClass" required className="login-input login-select">
                          <option value="">선택</option>
                        </select>
                      </div>
                    </div>
                    <div className="login-row3-item">
                      <label className="login-row3-label">번호</label>
                      <div className="login-select-wrap">
                        <select id="studentNumber" required className="login-input login-select">
                          <option value="" data-i18n="login.selectNumber">선택</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="login-field-icon-wrap">
                    <i className="bx bx-lock-alt login-field-icon" />
                    <input type="password" id="studentPassword" placeholder="비밀번호" required className="login-input login-input-icon" />
                  </div>
                  <button type="submit" className="login-submit-btn" data-i18n="login.login">로그인</button>
                </form>
              </div>

              <div
                className={`login-tab-content${activeTab === 'teacher-login' ? ' active' : ''}`}
                id="teacher-login"
                style={{ display: activeTab === 'teacher-login' ? 'block' : 'none' }}
              >
                <div className="login-form-header">
                  <h3>선생님 로그인</h3>
                </div>
                <form id="teacher-login-form">
                  <div className="login-field-icon-wrap">
                    <i className="bx bx-user login-field-icon" />
                    <input type="text" id="teacherId" placeholder="아이디를 입력하세요" required className="login-input login-input-icon" />
                  </div>
                  <div className="login-field-icon-wrap">
                    <i className="bx bx-lock-alt login-field-icon" />
                    <input type="password" id="teacherPassword" placeholder="비밀번호" required className="login-input login-input-icon" />
                  </div>
                  <div className="login-teacher-btns">
                    <button type="submit" className="login-submit-btn">로그인</button>
                    <button type="button" id="register-teacher-btn" className="login-secondary-btn" data-action="show-teacher-register">회원가입</button>
                  </div>
                  <div className="find-account-links">
                    <button type="button" className="find-link-btn" onClick={onShowFindId}>아이디 찾기</button>
                    <span className="separator">|</span>
                    <button type="button" className="find-link-btn" onClick={onShowFindPassword}>비밀번호 찾기</button>
                  </div>
                </form>
              </div>
            </div>
            <img src="images/hero-explorer.png" alt="탐험 지도" className="login-char-right" />
          </div>
          <DemoEntry onStart={onStartDemo} />
        </div>
      </main>

      <footer className="login-footer">
        <div className="login-footer-inner">
          <a href="mailto:endeavor1006@naver.com" className="login-footer-mail">
            <i className="bx bx-envelope" /> endeavor1006@naver.com
          </a>
          <p className="login-footer-copy">Developed by PBS &middot; &copy; 2025 마음탐험대. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
}
