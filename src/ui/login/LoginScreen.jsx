import React, { useState } from 'react';
import { showFindIdModal, showFindPasswordModal } from '../../app/find-account-modals.js';
import './login.css';

export function LoginScreen({
  onShowFindId = showFindIdModal,
  onShowFindPassword = showFindPasswordModal,
} = {}) {
  const [activeTab, setActiveTab] = useState('student-login');
  const isTeacher = activeTab === 'teacher-login';

  function switchTab(tabId) {
    setActiveTab(tabId);
  }

  return (
    <div className={`mte-login mte-login--${isTeacher ? 'teacher' : 'student'}`}>
      <div className="mte-login__field-deco" aria-hidden="true" />

      <header className="app-shell__login-bar mte-login__bar">
        <div className="mte-login__bar-inner">
          <div className="mte-login__bar-logo">
            <i className="bx bx-compass" />
            <span>마음탐험대</span>
          </div>
          <div className="mte-login__bar-actions">
            <div className="mte-login__bar-lang">
              <i className="bx bx-globe" />
              <select id="language-selector">
                <option value="ko">한국어</option>
                <option value="en">English</option>
                <option value="th">ไทย</option>
              </select>
            </div>
            <button type="button" className="mte-login__bar-link" data-action="download-student-manual">
              <i className="bx bx-help-circle" />
              <span data-i18n="login.downloadManual">학생용 설명서</span>
            </button>
            <button type="button" className="mte-login__bar-link" data-action="download-teacher-manual">
              <i className="bx bx-help-circle" />
              <span>교사용 설명서</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mte-login__main">
        <div className="mte-login__stage">

          <div className="mte-login__hero">
            <div className="mte-login__badge">
              <i className="bx bx-compass mte-login__badge-needle" />
            </div>
            <div className="mte-login__wordmark">
              <h1 data-i18n="app.title">마음탐험대</h1>
              <p className="mte-login__tagline" data-i18n="app.subtitle">AI 디지털 마음성장지도</p>
            </div>
          </div>

          <div className="mte-login__layout">
            <img src="images/explorer2.png" alt="탐험대 캐릭터" className="mte-login__mascot mte-login__mascot--left" />

            <div className="mte-login__card">
              <div className="mte-login__toggle" role="tablist">
                <button
                  className={`mte-login__toggle-btn${!isTeacher ? ' active' : ''}`}
                  data-tab="student-login"
                  type="button"
                  role="tab"
                  aria-selected={!isTeacher}
                  onClick={() => switchTab('student-login')}
                >
                  <i className="bx bxs-map" />
                  <span data-i18n="login.student">학생</span>
                </button>
                <button
                  className={`mte-login__toggle-btn${isTeacher ? ' active' : ''}`}
                  data-tab="teacher-login"
                  type="button"
                  role="tab"
                  aria-selected={isTeacher}
                  onClick={() => switchTab('teacher-login')}
                >
                  <i className="bx bxs-briefcase-alt-2" />
                  <span data-i18n="login.teacher">선생님</span>
                </button>
              </div>

              <div
                className={`mte-login__panel${!isTeacher ? ' active' : ''}`}
                id="student-login"
                style={{ display: !isTeacher ? 'block' : 'none' }}
              >
                <div className="mte-login__panel-head">
                  <span className="mte-login__panel-eyebrow">EXPEDITION LOG-IN</span>
                  <h2 data-i18n="login.studentLogin">학생 로그인</h2>
                  <button type="button" className="mte-login__manual-hint hidden" data-action="download-teacher-manual">
                    <i className="bx bx-download" /> 교사용 설명서
                  </button>
                </div>
                <form id="student-login-form">
                  <div className="mte-login__field">
                    <i className="bx bx-building-house" />
                    <input
                      type="text"
                      id="studentSchool"
                      data-i18n-placeholder="login.schoolPlaceholder"
                      placeholder="학교 이름을 써주세요 (예: 탐험초)"
                      autoComplete="off"
                      required
                      className="mte-login__input"
                    />
                  </div>
                  <div className="mte-login__row3">
                    <div className="mte-login__row3-item">
                      <label>학년</label>
                      <select id="studentGrade" required className="mte-login__select">
                        <option value="" data-i18n="login.selectGrade">선택</option>
                        <option value="3" data-i18n="login.grade3">3학년</option>
                        <option value="4" data-i18n="login.grade4">4학년</option>
                        <option value="5" data-i18n="login.grade5">5학년</option>
                        <option value="6" data-i18n="login.grade6">6학년</option>
                      </select>
                    </div>
                    <div className="mte-login__row3-item">
                      <label>반</label>
                      <select id="studentClass" required className="mte-login__select">
                        <option value="">선택</option>
                      </select>
                    </div>
                    <div className="mte-login__row3-item">
                      <label>번호</label>
                      <select id="studentNumber" required className="mte-login__select">
                        <option value="" data-i18n="login.selectNumber">선택</option>
                      </select>
                    </div>
                  </div>
                  <div className="mte-login__field">
                    <i className="bx bx-lock-alt" />
                    <input type="password" id="studentPassword" placeholder="비밀번호" required className="mte-login__input" />
                  </div>
                  <button type="submit" className="mte-login__submit" data-i18n="login.login">
                    <span>로그인</span>
                    <i className="bx bx-right-arrow-alt" />
                  </button>
                </form>
              </div>

              <div
                className={`mte-login__panel${isTeacher ? ' active' : ''}`}
                id="teacher-login"
                style={{ display: isTeacher ? 'block' : 'none' }}
              >
                <div className="mte-login__panel-head">
                  <span className="mte-login__panel-eyebrow">EDUCATOR CONSOLE</span>
                  <h2>선생님 로그인</h2>
                </div>
                <form id="teacher-login-form">
                  <div className="mte-login__field mte-login__field--line">
                    <i className="bx bx-user" />
                    <input type="text" id="teacherId" placeholder="아이디를 입력하세요" required className="mte-login__input mte-login__input--line" />
                  </div>
                  <div className="mte-login__field mte-login__field--line">
                    <i className="bx bx-lock-alt" />
                    <input type="password" id="teacherPassword" placeholder="비밀번호" required className="mte-login__input mte-login__input--line" />
                  </div>
                  <div className="mte-login__teacher-actions">
                    <button type="submit" className="mte-login__submit mte-login__submit--teacher">
                      <span>로그인</span>
                    </button>
                    <button type="button" id="register-teacher-btn" className="mte-login__secondary" data-action="show-teacher-register">회원가입</button>
                  </div>
                  <div className="mte-login__links">
                    <button type="button" onClick={onShowFindId}>아이디 찾기</button>
                    <span className="mte-login__links-sep" />
                    <button type="button" onClick={onShowFindPassword}>비밀번호 찾기</button>
                  </div>
                </form>
              </div>
            </div>

            <img src="images/hero-explorer.png" alt="탐험 지도" className="mte-login__mascot mte-login__mascot--right" />
          </div>
        </div>
      </main>

      <footer className="mte-login__footer">
        <a href="mailto:endeavor1006@naver.com">
          <i className="bx bx-envelope" /> endeavor1006@naver.com
        </a>
        <p>Developed by PBS &middot; &copy; 2025 마음탐험대. All rights reserved.</p>
      </footer>
    </div>
  );
}
