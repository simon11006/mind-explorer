import React, { useState } from 'react';
import { showFindIdModal, showFindPasswordModal } from '../../app/find-account-modals.js';
import './login.css';

export function LoginScreen({
  onShowFindId = showFindIdModal,
  onShowFindPassword = showFindPasswordModal,
} = {}) {
  const [activeTab, setActiveTab] = useState('student-login');

  function switchTab(tabId) {
    setActiveTab(tabId);
  }

  return (
    <>
      <header className="mte-login-bar app-shell__login-bar">
        <div className="mte-login-bar__logo">
          <i className="bx bx-compass" />
          <span>마음탐험대</span>
        </div>
        <div className="mte-login-bar__actions">
          <div className="mte-login-bar__lang">
            <i className="bx bx-globe" />
            <select id="language-selector">
              <option value="ko">한국어</option>
              <option value="en">English</option>
              <option value="th">ไทย</option>
            </select>
          </div>
          <button type="button" className="mte-login-bar__link" data-action="download-student-manual">
            <i className="bx bx-help-circle" />
            <span data-i18n="login.downloadManual">학생용 설명서</span>
          </button>
          <button type="button" className="mte-login-bar__link" data-action="download-teacher-manual">
            <i className="bx bx-help-circle" />
            <span>교사용 설명서</span>
          </button>
        </div>
      </header>

      <main className="mte-login-main">
        <div>
          <div className="mte-login-hero">
            <div className="mte-login-hero__emblem">
              <span className="mte-login-hero__deco">✦</span>
              <i className="bx bx-compass" />
              <h2 data-i18n="app.title">마음탐험대</h2>
              <i className="bx bxs-heart" />
              <span className="mte-login-hero__deco">✦</span>
            </div>
            <span className="mte-login-hero__badge" data-i18n="app.subtitle">AI 디지털 마음성장지도</span>
          </div>

          <div className="mte-login-layout">
            <img src="images/explorer2.png" alt="탐험대 캐릭터" className="mte-login-char" />
            <div className="mte-login-card">
              <div className="mte-login-toggle">
                <button
                  className={`mte-login-toggle__btn${activeTab === 'student-login' ? ' active' : ''}`}
                  data-tab="student-login"
                  type="button"
                  onClick={() => switchTab('student-login')}
                >
                  <span data-i18n="login.student">학생</span>
                </button>
                <button
                  className={`mte-login-toggle__btn${activeTab === 'teacher-login' ? ' active' : ''}`}
                  data-tab="teacher-login"
                  type="button"
                  onClick={() => switchTab('teacher-login')}
                >
                  <span data-i18n="login.teacher">선생님</span>
                </button>
              </div>

              <div
                className={`mte-login-panel${activeTab === 'student-login' ? ' active' : ''}`}
                id="student-login"
                style={{ display: activeTab === 'student-login' ? 'block' : 'none' }}
              >
                <div className="mte-login-panel__header">
                  <h3 data-i18n="login.studentLogin">학생 로그인</h3>
                  <button type="button" className="mte-login-manual-hint hidden" data-action="download-teacher-manual">
                    <i className="bx bx-download" /> 교사용 설명서
                  </button>
                </div>
                <form id="student-login-form">
                  <div className="mte-login-field">
                    <i className="bx bx-building-house" />
                    <input
                      type="text"
                      id="studentSchool"
                      data-i18n-placeholder="login.schoolPlaceholder"
                      placeholder="학교 이름을 써주세요 (예: 탐험초)"
                      autoComplete="off"
                      required
                      className="mte-login-input"
                    />
                  </div>
                  <div className="mte-login-row3">
                    <div className="mte-login-row3__item">
                      <label>학년</label>
                      <select id="studentGrade" required className="mte-login-select">
                        <option value="" data-i18n="login.selectGrade">선택</option>
                        <option value="3" data-i18n="login.grade3">3학년</option>
                        <option value="4" data-i18n="login.grade4">4학년</option>
                        <option value="5" data-i18n="login.grade5">5학년</option>
                        <option value="6" data-i18n="login.grade6">6학년</option>
                      </select>
                    </div>
                    <div className="mte-login-row3__item">
                      <label>반</label>
                      <select id="studentClass" required className="mte-login-select">
                        <option value="">선택</option>
                      </select>
                    </div>
                    <div className="mte-login-row3__item">
                      <label>번호</label>
                      <select id="studentNumber" required className="mte-login-select">
                        <option value="" data-i18n="login.selectNumber">선택</option>
                      </select>
                    </div>
                  </div>
                  <div className="mte-login-field">
                    <i className="bx bx-lock-alt" />
                    <input type="password" id="studentPassword" placeholder="비밀번호" required className="mte-login-input" />
                  </div>
                  <button type="submit" className="mte-login-submit" data-i18n="login.login">로그인</button>
                </form>
              </div>

              <div
                className={`mte-login-panel${activeTab === 'teacher-login' ? ' active' : ''}`}
                id="teacher-login"
                style={{ display: activeTab === 'teacher-login' ? 'block' : 'none' }}
              >
                <div className="mte-login-panel__header">
                  <h3>선생님 로그인</h3>
                </div>
                <form id="teacher-login-form">
                  <div className="mte-login-field">
                    <i className="bx bx-user" />
                    <input type="text" id="teacherId" placeholder="아이디를 입력하세요" required className="mte-login-input" />
                  </div>
                  <div className="mte-login-field">
                    <i className="bx bx-lock-alt" />
                    <input type="password" id="teacherPassword" placeholder="비밀번호" required className="mte-login-input" />
                  </div>
                  <div className="mte-login-teacher-btns">
                    <button type="submit" className="mte-login-submit">로그인</button>
                    <button type="button" id="register-teacher-btn" className="mte-login-secondary" data-action="show-teacher-register">회원가입</button>
                  </div>
                  <div className="mte-login-links">
                    <button type="button" onClick={onShowFindId}>아이디 찾기</button>
                    <span className="mte-login-links__sep">|</span>
                    <button type="button" onClick={onShowFindPassword}>비밀번호 찾기</button>
                  </div>
                </form>
              </div>
            </div>
            <img src="images/hero-explorer.png" alt="탐험 지도" className="mte-login-char" />
          </div>
        </div>
      </main>

      <footer className="mte-login-footer">
        <a href="mailto:endeavor1006@naver.com">
          <i className="bx bx-envelope" /> endeavor1006@naver.com
        </a>
        <p>Developed by PBS &middot; &copy; 2025 마음탐험대. All rights reserved.</p>
      </footer>
    </>
  );
}
