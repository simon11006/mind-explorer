import React, { useState } from 'react';
import { ClassMissionsPanel } from '../teacher-today/ClassMissionsPanel.jsx';
import { StudentHomeComposer } from './StudentHomeComposer.jsx';
import { useSystemStatsData } from './useSystemStatsData.js';
import './teacher-settings.css';

/*
 * 교사/관리자 설정 화면 (2026-07-11 재설계).
 * 레이아웃: 공통 탭 헤더(teacher-header-unified) + 상단 가로 탭 + 섹션 카드.
 * 탭 전환은 표시/숨김만 — 모든 섹션이 DOM에 남아 classic 마운트 계약이 유지된다.
 * 계약(불변): 모든 폼 요소 id, classic 마운트 지점(#emotion-level-control,
 * #student-module-visibility), 알림 팝업의 #notice-* id(track/thumb 포함 —
 * classic이 인라인 스타일을 직접 조작), 콜백 prop과 window 폴백.
 */

function StatValue({ value }) {
  if (value == null) return <span className="stx-stat-loading">로딩중</span>;
  if (typeof value === 'string' && value.includes('실패')) return <span className="stx-stat-error">{value}</span>;
  return <>{value}</>;
}

function SettingsHeader({ icon, title, subtitle }) {
  // 다른 탭들과 동일한 공통 헤더(css/33 teacher-header-unified 규칙 적용 대상)
  return (
    <div className="settings-header teacher-header-unified app-shell__teacher-header">
      <div className="header-content">
        <div className="title-section">
          <h2 className="page-title">
            <i className={`bx ${icon}`} /> {title}
          </h2>
          <p className="page-subtitle">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

function SettingsNav({ items, activeId, onSelect }) {
  return (
    <nav className="stx-nav" role="tablist" aria-label="설정 탭">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={activeId === item.id}
          className={`stx-nav-item${item.danger ? ' is-danger' : ''}${activeId === item.id ? ' is-active' : ''}`}
          onClick={() => onSelect(item.id)}
        >
          <i className={`bx ${item.icon}`} /> {item.label}
        </button>
      ))}
    </nav>
  );
}

function Section({ id, icon, title, description, danger = false, active = false, children }) {
  return (
    <section id={id} className={`stx-section${danger ? ' stx-section-danger' : ''}${active ? ' is-active' : ''}`}>
      <div className="stx-section-head">
        <div className="stx-section-icon"><i className={`bx ${icon}`} /></div>
        <div>
          <h3>{title}</h3>
          {description ? <p>{description}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({ id, label, hint, readonlyNote = false, narrow = false, children }) {
  return (
    <div className="stx-field">
      <label htmlFor={id}>
        {label}
        {readonlyNote ? <span className="stx-readonly">관리자만 수정</span> : null}
      </label>
      <div className={`stx-field-control${narrow ? ' stx-control-narrow' : ''}`}>{children}</div>
      {hint ? <p className="stx-field-hint">{hint}</p> : null}
    </div>
  );
}

/* ============================== 관리자 모드 ============================== */

const ADMIN_NAV = [
  { id: 'stx-admin-stats', icon: 'bx-bar-chart-alt-2', label: '시스템 현황' },
  { id: 'stx-admin-api', icon: 'bx-key', label: 'AI 연동 (API 키)' },
  { id: 'stx-admin-notice', icon: 'bx-bell', label: '안내 팝업' },
  { id: 'stx-admin-data', icon: 'bx-data', label: '데이터 정리 도구' },
  { id: 'stx-admin-account', icon: 'bx-user-circle', label: '관리자 계정' },
];

function AdminSettings({
  systemApiKey = '',
  systemStats = null,
  onRefreshStats = () => window.refreshSystemStats?.(),
  onUpdateSystemApiKey = () => window.updateSystemApiKey?.(),
  onTestApiKey = () => window.testApiKey?.(),
  onOpenDataReconnection = () => window.openStudentDataReconnectionModal?.(),
  onScanOrphaned = () => window.scanOrphanedData?.(),
  onUpdateCounselingNames = () => window.updateAllCounselingRecordNames?.(),
  onFixAllDataTypes = () => window.fixAllDataToStringConsistency?.(),
  onFixDataType = () => window.fixDataTypeConsistency?.(),
  onFixGradeToString = () => window.fixGradeToStringConsistency?.(),
  onCheckDataType = () => window.checkDataTypeStatus?.(),
  onUpdateAdminAccount = () => window.updateAdminAccount?.(),
  onPreviewNotice = () => window.previewNoticePopup?.(),
  onDeleteNotice = () => window.deleteNoticeSettings?.(),
  onSaveNotice = () => window.saveNoticeSettings?.(),
  onStopNotice = () => window.stopCurrentNotice?.(),
  onLoadNoticeHistory = () => window.loadNoticeHistory?.(),
}) {
  const [activeTab, setActiveTab] = useState(ADMIN_NAV[0].id);

  return (
    <div className="stx">
      <SettingsHeader icon="bx-shield-check" title="시스템 관리" subtitle="시스템 전체 설정과 관리자 도구를 한 곳에서 관리합니다" />

      <SettingsNav items={ADMIN_NAV} activeId={activeTab} onSelect={setActiveTab} />

      <div className="stx-sections">
        <Section id="stx-admin-stats" icon="bx-bar-chart-alt-2" title="시스템 현황" description="전체 시스템 사용 통계" active={activeTab === 'stx-admin-stats'}>
          <div className="stx-stats stats-grid" id="system-stats">
            <div className="stat-item">
              <div className="stat-value" id="total-teachers"><StatValue value={systemStats?.teachers} /></div>
              <div className="stat-label">등록된 교사</div>
            </div>
            <div className="stat-item">
              <div className="stat-value" id="total-students"><StatValue value={systemStats?.students} /></div>
              <div className="stat-label">등록된 학생</div>
            </div>
            <div className="stat-item">
              <div className="stat-value" id="total-schools"><StatValue value={systemStats?.schools} /></div>
              <div className="stat-label">참여 학교</div>
            </div>
            <div className="stat-item">
              <div className="stat-value" id="total-emotions"><StatValue value={systemStats?.emotions} /></div>
              <div className="stat-label">감정 기록</div>
            </div>
          </div>
          <div className="stx-actions">
            <button className="btn btn-primary" type="button" onClick={onRefreshStats}>
              <i className="bx bx-refresh" /> 새로고침
            </button>
          </div>
        </Section>

        <Section id="stx-admin-api" icon="bx-key" title="AI 연동 (API 키)" description="시스템 기본 Gemini API 키" active={activeTab === 'stx-admin-api'}>
          <Field
            id="system-api-key"
            label="시스템 기본 API 키"
            hint="교사 개인 API 키가 없을 때 사용됩니다. 변경 시 모든 모듈에 즉시 반영됩니다."
          >
            <input type="password" id="system-api-key" defaultValue={systemApiKey} placeholder="Google Gemini API 키" />
          </Field>
          <div className="api-status" id="api-status">
            <i className="bx bx-time" /> API 상태 확인 중...
          </div>
          <div className="stx-actions">
            <button className="btn btn-secondary" type="button" onClick={onTestApiKey}>
              <i className="bx bx-test-tube" /> 테스트
            </button>
            <button className="btn btn-primary" type="button" onClick={onUpdateSystemApiKey}>
              <i className="bx bx-save" /> 저장
            </button>
          </div>
        </Section>

        <Section id="stx-admin-notice" icon="bx-bell" title="안내 팝업 관리" description="로그인 시 학생·교사에게 표시되는 공지 팝업" active={activeTab === 'stx-admin-notice'}>
          <div className="stx-notice-grid">
            <div>
              <div className="stx-toggle-row">
                <div className="stx-toggle-row-label">
                  <strong>팝업 활성화</strong>
                  <span>비활성화 시 로그인해도 팝업이 표시되지 않습니다.</span>
                </div>
                <label className="stx-toggle">
                  <input type="checkbox" id="notice-active-toggle" />
                  <span id="notice-toggle-track" className="stx-toggle-track" />
                  <span id="notice-toggle-thumb" className="stx-toggle-thumb" />
                </label>
              </div>
              <Field id="notice-target" label="공지 대상">
                <select id="notice-target">
                  <option value="all">전체 (학생 + 교사)</option>
                  <option value="student">학생만</option>
                  <option value="teacher">교사만</option>
                </select>
              </Field>
              <Field id="notice-start-date" label="시작일">
                <input type="date" id="notice-start-date" />
              </Field>
              <Field id="notice-end-date" label="종료일" hint="기간을 비워두면 항상 표시됩니다.">
                <input type="date" id="notice-end-date" />
              </Field>
              <Field id="notice-title" label="팝업 제목">
                <input type="text" id="notice-title" placeholder="예: 마음탐험대 이용 안내" />
              </Field>
              <Field id="notice-content" label="팝업 내용">
                <textarea id="notice-content" rows={6} placeholder="학생과 교사에게 전달할 내용을 입력하세요." />
              </Field>
              <div className="stx-actions">
                <button className="btn btn-secondary" type="button" onClick={onPreviewNotice}>
                  <i className="bx bx-show" /> 미리보기
                </button>
                <button className="btn btn-danger" type="button" onClick={onDeleteNotice}>
                  <i className="bx bx-trash" /> 공지 삭제
                </button>
                <button className="btn btn-primary" type="button" onClick={onSaveNotice}>
                  <i className="bx bx-save" /> 저장 및 적용
                </button>
              </div>
              <div id="notice-save-result" className="stx-result-slot" />
            </div>

            <div className="stx-history">
              <div className="stx-history-head">
                <div className="stx-history-title">
                  <i className="bx bx-history" /> 발송 이력
                  <span id="notice-history-count" className="stx-history-count">0</span>
                </div>
                <div className="stx-history-actions">
                  <button type="button" id="notice-stop-btn" className="stx-chip-btn is-danger" onClick={onStopNotice}>
                    <i className="bx bx-stop-circle" /> 공지 중지
                  </button>
                  <button type="button" className="stx-chip-btn" onClick={onLoadNoticeHistory}>
                    <i className="bx bx-refresh" /> 새로고침
                  </button>
                </div>
              </div>
              <div id="notice-history-list" className="stx-history-list">
                <div className="stx-history-empty">이력을 불러오는 중...</div>
              </div>
            </div>
          </div>
        </Section>

        <Section id="stx-admin-data" icon="bx-data" title="데이터 정리 도구" description="데이터 타입 일관성 및 연결 문제 해결" active={activeTab === 'stx-admin-data'}>
          <div className="stx-sub">
            <p className="stx-sub-title">학생 데이터 재연결</p>
            <p className="stx-field-hint">이름 변경 등으로 연결이 끊어진 학생의 감정기록·검사결과를 다시 연결합니다.</p>
            <div className="stx-note stx-note-warn">
              <strong>고민게시판 안전 모드:</strong> 고민게시판 글은 authorId가 일치하는 경우에만 재연결됩니다.
              다른 학생의 글이 잘못 연결되는 것을 방지합니다.
            </div>
            <div className="stx-btn-row">
              <button className="btn btn-primary" type="button" onClick={onOpenDataReconnection}>
                <i className="bx bx-link" /> 학생 데이터 재연결
              </button>
              <button className="btn btn-secondary" type="button" onClick={onScanOrphaned}>
                <i className="bx bx-search-alt" /> 연결 끊어진 데이터 찾기
              </button>
            </div>
          </div>

          <div className="stx-sub">
            <p className="stx-sub-title">상담기록 학생 이름 업데이트</p>
            <p className="stx-field-hint">학생 이름이 변경된 경우, 기존 상담기록의 이름을 현재 학생 정보로 일괄 업데이트합니다.</p>
            <div className="stx-btn-row">
              <button className="btn btn-primary" type="button" onClick={onUpdateCounselingNames}>
                <i className="bx bx-refresh" /> 상담기록 이름 일괄 업데이트
              </button>
            </div>
          </div>

          <div className="stx-sub">
            <p className="stx-sub-title">교사-학생 연결 문제 해결</p>
            <p className="stx-field-hint">교사와 학생의 학년/반 데이터 타입 불일치(문자열 ↔ 숫자)를 수정합니다.</p>
            <div className="stx-btn-row">
              <button className="btn btn-success" type="button" onClick={onFixAllDataTypes}>
                <i className="bx bx-text" /> 전체 데이터 문자열 통일 (권장)
              </button>
            </div>
            <div className="stx-btn-row" style={{ marginTop: 8 }}>
              <button className="btn btn-warning" type="button" onClick={onFixDataType}>
                <i className="bx bx-wrench" /> 숫자 통일 (구버전)
              </button>
              <button className="btn btn-secondary" type="button" onClick={onFixGradeToString}>
                <i className="bx bx-check-circle" /> 학년만 문자열
              </button>
              <button className="btn btn-info" type="button" onClick={onCheckDataType}>
                <i className="bx bx-search" /> 현재 상태 확인
              </button>
            </div>
          </div>
          <div id="data-cleanup-result" className="stx-result-slot" />
        </Section>

        <Section id="stx-admin-account" icon="bx-user-circle" title="관리자 계정" description="관리자 이름과 비밀번호 변경" active={activeTab === 'stx-admin-account'}>
          <Field id="admin-name" label="관리자 이름">
            <input type="text" id="admin-name" defaultValue="" placeholder="관리자 이름" />
          </Field>
          <Field id="admin-current-password" label="현재 비밀번호">
            <input type="password" id="admin-current-password" placeholder="현재 비밀번호" />
          </Field>
          <Field id="admin-new-password" label="새 비밀번호">
            <input type="password" id="admin-new-password" placeholder="새 비밀번호" />
          </Field>
          <Field id="admin-confirm-password" label="새 비밀번호 확인">
            <input type="password" id="admin-confirm-password" placeholder="비밀번호 확인" />
          </Field>
          <div className="stx-actions">
            <button className="btn btn-primary" type="button" onClick={onUpdateAdminAccount}>
              <i className="bx bx-save" /> 저장
            </button>
          </div>
        </Section>
      </div>
    </div>
  );
}

/* ============================== 교사 모드 ============================== */

const GRADE_OPTIONS = ['3', '4', '5', '6'];
const SECURITY_QUESTIONS = [
  { value: 'pet', label: '어린 시절 기르던 애완동물의 이름은?' },
  { value: 'school', label: '출신 초등학교의 이름은?' },
  { value: 'teacher', label: '가장 기억에 남는 선생님의 성함은?' },
  { value: 'friend', label: '가장 친한 친구의 이름은?' },
  { value: 'food', label: '가장 좋아하는 음식은?' },
  { value: 'place', label: '가장 기억에 남는 여행지는?' },
];

const TEACHER_NAV = [
  { id: 'stx-basic', icon: 'bx-user', label: '기본 정보' },
  { id: 'stx-class', icon: 'bx-edit-alt', label: '학급 활동 설정' },
  { id: 'stx-emotion-level', icon: 'bx-list-ol', label: '감정 단계 관리' },
  { id: 'stx-modules', icon: 'bx-grid-alt', label: '학생 화면 구성' },
  { id: 'stx-security', icon: 'bx-shield', label: '계정 보안' },
  { id: 'stx-api', icon: 'bx-code-alt', label: 'AI 연동 (API 키)' },
  { id: 'stx-danger', icon: 'bx-error-circle', label: '계정 탈퇴', danger: true },
];

function TeacherSettings({
  isAdminMode = false,
  user = {},
  onDeleteAccount = () => window.deleteTeacherAccount?.(),
  onUpdateBasicInfo = () => window.updateBasicInfo?.(),
  onSaveClassSettings = () => window.saveClassSettings?.(),
  onUpdateSecurity = () => window.updateSecuritySettings?.(),
  onChangePassword = () => window.changePassword?.(),
  onTestTeacherApiKey = () => window.testTeacherApiKey?.(),
  onUpdateApiKey = () => window.updateApiKey?.(),
}) {
  const readonly = !isAdminMode;
  const navItems = isAdminMode
    ? TEACHER_NAV.filter((item) => !['stx-emotion-level', 'stx-modules'].includes(item.id))
    : TEACHER_NAV;
  const [activeTab, setActiveTab] = useState(navItems[0].id);

  return (
    <div className="stx">
      <SettingsHeader icon="bx-cog" title="개인 설정" subtitle="개인정보 수정, 학급 운영, 보안 설정을 한 곳에서 관리합니다" />

      <SettingsNav items={navItems} activeId={activeTab} onSelect={setActiveTab} />

      <div className="stx-sections">
        <Section id="stx-basic" icon="bx-user" title="기본 정보" description="이름, 학교, 담당 학급 정보" active={activeTab === 'stx-basic'}>
          <Field id="settings-name" label="이름">
            <input type="text" id="settings-name" defaultValue={user.name || ''} placeholder="이름을 입력하세요" />
          </Field>
          <Field id="settings-school" label="학교" readonlyNote={readonly}>
            <input type="text" id="settings-school" defaultValue={user.school || ''} placeholder="학교명을 입력하세요" readOnly={readonly} />
          </Field>
          <Field id="settings-grade" label="담당 학년" readonlyNote={readonly}>
            <select id="settings-grade" defaultValue={user.grade || ''} disabled={readonly}>
              <option value="">학년 선택</option>
              {GRADE_OPTIONS.map(g => (
                <option key={g} value={g}>{g}학년</option>
              ))}
            </select>
          </Field>
          <Field id="settings-class" label="담당 반" readonlyNote={readonly} narrow>
            <input type="number" id="settings-class" defaultValue={user.class || ''} min="1" max="20" placeholder="반" readOnly={readonly} />
          </Field>
          <div className="stx-actions">
            <button className="btn btn-primary" type="button" onClick={onUpdateBasicInfo}>
              <i className="bx bx-save" /> 저장
            </button>
          </div>
        </Section>

        <Section id="stx-class" icon="bx-edit-alt" title="학급 활동 설정" description="감정나침반 기록 규칙" active={activeTab === 'stx-class'}>
          <Field
            id="settings-min-reason-length"
            label="감정 이유 최소 글자 수"
            hint="학생이 감정 이유를 이 글자 수 이상 입력해야 다음으로 넘어갈 수 있습니다. (0 = 제한 없음)"
            narrow
          >
            <input type="number" id="settings-min-reason-length" defaultValue={user.minReasonLength ?? 30} min="0" max="200" placeholder="30" />
          </Field>
          <div className="stx-actions">
            <button className="btn btn-primary" type="button" onClick={onSaveClassSettings}>
              <i className="bx bx-save" /> 저장
            </button>
          </div>
        </Section>

        {!isAdminMode && (
          <>
            <Section id="stx-emotion-level" icon="bx-list-ol" title="감정 단계 관리" description="우리 반이 감정 나침반·감정 학습하기에서 다루는 감정 수를 조절합니다" active={activeTab === 'stx-emotion-level'}>
              <div id="emotion-level-control"><div className="stx-field-hint">불러오는 중...</div></div>
            </Section>
            <Section id="stx-modules" icon="bx-grid-alt" title="학생 화면 및 활동" description="학생 첫 화면의 기본 활동과 선생님이 보낼 활동을 관리합니다" active={activeTab === 'stx-modules'}>
              <div id="student-module-visibility" className="stx-composition-block">
                <StudentHomeComposer classInfo={user} />
              </div>
              <div className="stx-composition-block">
                <details className="stx-timed-activities">
                  <summary>마감일이 있는 활동 보내기</summary>
                  <p>특정 날짜까지 완료해야 하는 검사나 사이트는 별도로 보낼 수 있습니다.</p>
                  <ClassMissionsPanel classInfo={user} />
                </details>
              </div>
            </Section>
          </>
        )}

        <Section id="stx-security" icon="bx-shield" title="계정 보안" description="보안질문과 비밀번호 관리" active={activeTab === 'stx-security'}>
          <div className="stx-sub">
            <p className="stx-sub-title">보안질문</p>
            <Field id="settings-security-question" label="보안질문">
              <select id="settings-security-question" defaultValue={user.securityQuestion || ''}>
                <option value="">보안질문을 선택하세요</option>
                {SECURITY_QUESTIONS.map(q => (
                  <option key={q.value} value={q.value}>{q.label}</option>
                ))}
              </select>
            </Field>
            <Field id="settings-security-answer" label="보안질문 답변">
              <input type="text" id="settings-security-answer" defaultValue={user.securityAnswer || ''} placeholder="보안질문의 답변을 입력하세요" />
            </Field>
            <div className="stx-actions">
              <button className="btn btn-primary" type="button" onClick={onUpdateSecurity}>
                <i className="bx bx-shield-check" /> 보안질문 저장
              </button>
            </div>
          </div>

          <div className="stx-sub">
            <p className="stx-sub-title">비밀번호 변경</p>
            <Field id="current-password" label="현재 비밀번호">
              <input type="password" id="current-password" placeholder="현재 비밀번호를 입력하세요" />
            </Field>
            <Field id="new-password" label="새 비밀번호">
              <input type="password" id="new-password" placeholder="새 비밀번호를 입력하세요" />
            </Field>
            <Field id="confirm-new-password" label="새 비밀번호 확인">
              <input type="password" id="confirm-new-password" placeholder="새 비밀번호를 다시 입력하세요" />
            </Field>
            <div className="stx-actions">
              <button className="btn btn-primary" type="button" onClick={onChangePassword}>
                <i className="bx bx-lock-alt" /> 비밀번호 변경
              </button>
            </div>
          </div>
        </Section>

        <Section id="stx-api" icon="bx-code-alt" title="AI 연동 (API 키)" description="AI 분석에 사용할 Gemini API 키를 관리합니다" active={activeTab === 'stx-api'}>
          <Field id="settings-api-key" label="Gemini API 키">
            <input type="password" id="settings-api-key" defaultValue={user.apiKey || ''} placeholder="API 키를 입력하세요" />
          </Field>
          <div className="stx-note">
            <strong>Google AI Studio에서 발급한 Gemini API 키를 등록하면, 아래 AI 분석 요청에 교사 개인 키가 사용됩니다.</strong>
            <ul>
              <li><strong>감정 나침반</strong> — 학생 맞춤 감정 피드백, 학급 감정 분석, 활동 추천</li>
              <li><strong>생각 탐험수첩(SCT)</strong> — 문장완성 응답의 AI 해석과 교사용 분석</li>
              <li><strong>마음 그림여행(HTP)</strong> — 그림과 응답을 바탕으로 한 종합 해석</li>
              <li><strong>빗속의 사람(PITR)</strong> · <strong>우리 가족 그림탐험(KFD)</strong> — 그림 맞춤 추가 질문과 결과 해석</li>
              <li><strong>성격돋보기</strong> — 성격 5요인·하위요인 해석과 교사용 결과보고서</li>
              <li><strong>교우관계지도</strong> · <strong>성장 추이 분석</strong> — 관계망 종합 분석과 변화 보고서 문안</li>
              <li><strong>고민 망원경</strong> — 고민 작성·댓글·공감 기능은 API 키 없이 이용합니다.</li>
            </ul>
            <span>키를 저장한 뒤 <strong>테스트</strong>를 눌러 연결 상태를 확인하세요.</span>
          </div>
          <div id="api-test-result" className="api-test-result stx-result-slot" style={{ display: 'none' }} />
          <div className="stx-actions">
            <button className="btn btn-secondary" type="button" onClick={onTestTeacherApiKey} id="test-api-btn">
              <i className="bx bx-test-tube" /> 테스트
            </button>
            <button className="btn btn-primary" type="button" onClick={onUpdateApiKey}>
              <i className="bx bx-key" /> 저장
            </button>
          </div>
        </Section>

        <Section id="stx-danger" icon="bx-error-circle" title="계정 탈퇴" description="되돌릴 수 없는 작업" danger active={activeTab === 'stx-danger'}>
          <div className="stx-danger-row">
            <p>계정을 탈퇴하면 교사 계정 정보가 삭제되며 되돌릴 수 없습니다. 신중하게 진행해주세요.</p>
            <button className="btn btn-danger" type="button" onClick={onDeleteAccount}>
              <i className="bx bx-trash" /> 계정 탈퇴
            </button>
          </div>
        </Section>
      </div>
    </div>
  );
}

export function TeacherSettingsView({
  isAdminMode = false,
  user = {},
  systemApiKey = '',
  systemStats = null,
  // admin callbacks
  onRefreshStats = () => window.refreshSystemStats?.(),
  onUpdateSystemApiKey = () => window.updateSystemApiKey?.(),
  onTestApiKey = () => window.testApiKey?.(),
  onOpenDataReconnection = () => window.openStudentDataReconnectionModal?.(),
  onScanOrphaned = () => window.scanOrphanedData?.(),
  onUpdateCounselingNames = () => window.updateAllCounselingRecordNames?.(),
  onFixAllDataTypes = () => window.fixAllDataToStringConsistency?.(),
  onFixDataType = () => window.fixDataTypeConsistency?.(),
  onFixGradeToString = () => window.fixGradeToStringConsistency?.(),
  onCheckDataType = () => window.checkDataTypeStatus?.(),
  onUpdateAdminAccount = () => window.updateAdminAccount?.(),
  onPreviewNotice = () => window.previewNoticePopup?.(),
  onDeleteNotice = () => window.deleteNoticeSettings?.(),
  onSaveNotice = () => window.saveNoticeSettings?.(),
  onStopNotice = () => window.stopCurrentNotice?.(),
  onLoadNoticeHistory = () => window.loadNoticeHistory?.(),
  // teacher callbacks
  onDeleteAccount = () => window.deleteTeacherAccount?.(),
  onUpdateBasicInfo = () => window.updateBasicInfo?.(),
  onSaveClassSettings = () => window.saveClassSettings?.(),
  onUpdateSecurity = () => window.updateSecuritySettings?.(),
  onChangePassword = () => window.changePassword?.(),
  onTestTeacherApiKey = () => window.testTeacherApiKey?.(),
  onUpdateApiKey = () => window.updateApiKey?.(),
}) {
  if (isAdminMode) {
    return (
      <AdminSettings
        systemApiKey={systemApiKey}
        systemStats={systemStats}
        onRefreshStats={onRefreshStats}
        onUpdateSystemApiKey={onUpdateSystemApiKey}
        onTestApiKey={onTestApiKey}
        onOpenDataReconnection={onOpenDataReconnection}
        onScanOrphaned={onScanOrphaned}
        onUpdateCounselingNames={onUpdateCounselingNames}
        onFixAllDataTypes={onFixAllDataTypes}
        onFixDataType={onFixDataType}
        onFixGradeToString={onFixGradeToString}
        onCheckDataType={onCheckDataType}
        onUpdateAdminAccount={onUpdateAdminAccount}
        onPreviewNotice={onPreviewNotice}
        onDeleteNotice={onDeleteNotice}
        onSaveNotice={onSaveNotice}
        onStopNotice={onStopNotice}
        onLoadNoticeHistory={onLoadNoticeHistory}
      />
    );
  }
  return (
    <TeacherSettings
      isAdminMode={isAdminMode}
      user={user}
      onDeleteAccount={onDeleteAccount}
      onUpdateBasicInfo={onUpdateBasicInfo}
      onSaveClassSettings={onSaveClassSettings}
      onUpdateSecurity={onUpdateSecurity}
      onChangePassword={onChangePassword}
      onTestTeacherApiKey={onTestTeacherApiKey}
      onUpdateApiKey={onUpdateApiKey}
    />
  );
}

export function TeacherSettingsViewManaged(props) {
  const { loading, stats, refetch } = useSystemStatsData();

  function handleRefreshStats() {
    if (typeof window.showNotification === 'function') {
      window.showNotification('시스템 통계를 새로고침하고 있습니다...', 'info');
    }
    refetch().then(() => {
      if (typeof window.showNotification === 'function') {
        window.showNotification('시스템 통계가 업데이트되었습니다.', 'success');
      }
    }).catch(() => {
      if (typeof window.showNotification === 'function') {
        window.showNotification('통계 새로고침 중 오류가 발생했습니다.', 'error');
      }
    });
  }

  return (
    <TeacherSettingsView
      {...props}
      systemStats={loading ? null : stats}
      onRefreshStats={handleRefreshStats}
    />
  );
}
