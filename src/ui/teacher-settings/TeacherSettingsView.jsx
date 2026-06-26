import React from 'react';
import { useSystemStatsData } from './useSystemStatsData.js';

function StatValue({ value }) {
  if (value == null) return <span style={{ fontSize: '0.9rem', color: '#999' }}>로딩중</span>;
  if (typeof value === 'string' && value.includes('실패')) return <span style={{ fontSize: '0.9rem', color: '#f44336' }}>{value}</span>;
  return <>{value}</>;
}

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
  return (
    <>
      <div className="analysis-header teacher-header-unified app-shell__teacher-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title">
              <i className="bx bx-shield-check" /> 시스템 관리
            </h2>
            <p className="page-subtitle">시스템 전체 설정 및 관리자 도구를 제공합니다</p>
          </div>
        </div>
        <div className="header-actions" />
      </div>

      <div className="tab-main-content">
        <div className="settings-grid">
          {/* 시스템 통계 */}
          <div className="settings-card system-stats-card">
            <div className="card-header">
              <div className="header-icon stats-icon"><i className="bx bx-bar-chart-alt-2" /></div>
              <div className="header-content"><h3>시스템 통계</h3><p>전체 시스템 사용 현황</p></div>
            </div>
            <div className="card-body">
              <div className="stats-grid" id="system-stats">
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
              <div className="card-actions">
                <button className="btn btn-primary" type="button" onClick={onRefreshStats}>
                  <i className="bx bx-refresh" /> 새로고침
                </button>
              </div>
            </div>
          </div>

          {/* API 키 관리 */}
          <div className="settings-card api-management-card">
            <div className="card-header">
              <div className="header-icon api-management-icon"><i className="bx bx-key" /></div>
              <div className="header-content"><h3>API 키 관리</h3><p>시스템 전체 API 키 설정</p></div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label htmlFor="system-api-key">시스템 기본 API 키(제미나이)</label>
                <input type="password" id="system-api-key" defaultValue={systemApiKey} placeholder="Google Gemini API 키" />
                <small className="form-hint">교사 개인 API 키가 없을 때 사용되는 시스템 기본 API 키입니다. 변경 시 모든 모듈에 즉시 반영됩니다.</small>
              </div>
              <div className="api-status" id="api-status">
                <i className="bx bx-time" /> API 상태 확인 중...
              </div>
              <div className="card-actions">
                <button className="btn btn-primary" type="button" onClick={onUpdateSystemApiKey}>
                  <i className="bx bx-save" /> 저장
                </button>
                <button className="btn btn-secondary" type="button" onClick={onTestApiKey}>
                  <i className="bx bx-test-tube" /> 테스트
                </button>
              </div>
            </div>
          </div>

          {/* 데이터 정리 도구 */}
          <div className="settings-card data-cleanup-card">
            <div className="card-header">
              <div className="header-icon data-cleanup-icon"><i className="bx bx-data" /></div>
              <div className="header-content"><h3>데이터 정리 도구</h3><p>데이터 타입 일관성 및 연결 문제 해결</p></div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label>🔗 학생 데이터 재연결</label>
                <p className="form-hint">이름 변경 등으로 연결이 끊어진 학생의 감정기록, 검사결과를 다시 연결합니다.</p>
                <div className="warning-box" style={{ background: '#fff3cd', border: '1px solid #ffeaa7', padding: 10, borderRadius: 5, margin: '10px 0', fontSize: 13 }}>
                  <strong>⚠️ 고민게시판 안전 모드:</strong> 고민게시판 글은 authorId가 일치하는 경우에만 재연결됩니다.
                  다른 학생의 글이 잘못 연결되는 것을 방지합니다.
                </div>
                <div style={{ display: 'flex', gap: 10, marginBottom: 15 }}>
                  <button className="btn btn-primary" type="button" onClick={onOpenDataReconnection} style={{ flex: 1 }}>
                    <i className="bx bx-link" /> 학생 데이터 재연결
                  </button>
                  <button className="btn btn-secondary" type="button" onClick={onScanOrphaned} style={{ flex: 1 }}>
                    <i className="bx bx-search-alt" /> 연결 끊어진 데이터 찾기
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label>상담기록 학생 이름 업데이트</label>
                <p className="form-hint">학생 이름이 변경된 경우, 기존 상담기록의 이름을 현재 학생 정보로 일괄 업데이트합니다.</p>
              </div>
              <div className="card-actions">
                <button className="btn btn-primary" type="button" onClick={onUpdateCounselingNames} style={{ marginBottom: 10, width: '100%' }}>
                  <i className="bx bx-refresh" /> 상담기록 이름 일괄 업데이트
                </button>
              </div>
              <div className="form-group" style={{ marginTop: 20 }}>
                <label>교사-학생 연결 문제 해결</label>
                <p className="form-hint">교사와 학생의 학년/반 데이터 타입 불일치를 수정합니다. (문자열 ↔ 숫자 타입 통일)</p>
              </div>
              <div className="card-actions">
                <button className="btn btn-success" type="button" onClick={onFixAllDataTypes} style={{ marginBottom: 10, width: '100%' }}>
                  <i className="bx bx-text" /> 🔥 전체 데이터 문자열 통일 (권장)
                </button>
                <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                  <button className="btn btn-warning" type="button" onClick={onFixDataType}>
                    <i className="bx bx-wrench" /> 숫자 통일 (구버전)
                  </button>
                  <button className="btn btn-secondary" type="button" onClick={onFixGradeToString}>
                    <i className="bx bx-check-circle" /> 학년만 문자열
                  </button>
                </div>
                <button className="btn btn-info" type="button" onClick={onCheckDataType} style={{ width: '100%' }}>
                  <i className="bx bx-search" /> 현재 상태 확인
                </button>
              </div>
              <div id="data-cleanup-result" style={{ marginTop: 15 }} />
            </div>
          </div>

          {/* 관리자 계정 */}
          <div className="settings-card admin-account-card">
            <div className="card-header">
              <div className="header-icon admin-account-icon"><i className="bx bx-user-circle" /></div>
              <div className="header-content"><h3>관리자 계정</h3><p>관리자 개인 정보 관리</p></div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label htmlFor="admin-name">관리자 이름</label>
                <input type="text" id="admin-name" defaultValue="" placeholder="관리자 이름" />
              </div>
              <div className="form-group">
                <label htmlFor="admin-current-password">현재 비밀번호</label>
                <input type="password" id="admin-current-password" placeholder="현재 비밀번호" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="admin-new-password">새 비밀번호</label>
                  <input type="password" id="admin-new-password" placeholder="새 비밀번호" />
                </div>
                <div className="form-group">
                  <label htmlFor="admin-confirm-password">비밀번호 확인</label>
                  <input type="password" id="admin-confirm-password" placeholder="비밀번호 확인" />
                </div>
              </div>
              <div className="card-actions">
                <button className="btn btn-primary" type="button" onClick={onUpdateAdminAccount}>
                  <i className="bx bx-save" /> 저장
                </button>
              </div>
            </div>
          </div>

          {/* 안내 팝업 관리 */}
          <div className="settings-card" style={{ gridColumn: '1 / -1' }}>
            <div className="card-header">
              <div className="header-icon" style={{ background: 'linear-gradient(135deg,#667eea,#764ba2)' }}><i className="bx bx-bell" /></div>
              <div className="header-content"><h3>안내 팝업 관리</h3><p>로그인 시 학생·교사에게 일괄 표시되는 공지 팝업 설정</p></div>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 3fr', gap: 32, alignItems: 'start' }}>
                <div>
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f7f8ff', padding: '14px 18px', borderRadius: 10, border: '1px solid #e8ecff' }}>
                    <div>
                      <label style={{ margin: 0, fontWeight: 700, color: '#333' }}>팝업 활성화</label>
                      <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#888' }}>비활성화 시 로그인해도 팝업이 표시되지 않습니다.</p>
                    </div>
                    <label style={{ position: 'relative', display: 'inline-block', width: 52, height: 28, cursor: 'pointer' }}>
                      <input type="checkbox" id="notice-active-toggle" style={{ opacity: 0, width: 0, height: 0 }} />
                      <span id="notice-toggle-track" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: '#ccc', borderRadius: 28, transition: '0.3s' }} />
                      <span id="notice-toggle-thumb" style={{ position: 'absolute', top: 3, left: 3, width: 22, height: 22, background: 'white', borderRadius: '50%', transition: '0.3s', boxShadow: '0 1px 4px rgba(0,0,0,0.25)' }} />
                    </label>
                  </div>
                  <div className="form-group" style={{ marginTop: 18 }}>
                    <label htmlFor="notice-target">공지 대상</label>
                    <select id="notice-target" style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #dde1f0', borderRadius: 8, fontSize: '0.9rem' }}>
                      <option value="all">전체 (학생 + 교사)</option>
                      <option value="student">학생만</option>
                      <option value="teacher">교사만</option>
                    </select>
                  </div>
                  <div className="form-row" style={{ marginTop: 4 }}>
                    <div className="form-group">
                      <label htmlFor="notice-start-date">시작일</label>
                      <input type="date" id="notice-start-date" style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #dde1f0', borderRadius: 8, fontSize: '0.9rem' }} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="notice-end-date">종료일</label>
                      <input type="date" id="notice-end-date" style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #dde1f0', borderRadius: 8, fontSize: '0.9rem' }} />
                      <small className="form-hint">기간을 비워두면 항상 표시됩니다.</small>
                    </div>
                  </div>
                  <div className="form-group" style={{ marginTop: 4 }}>
                    <label htmlFor="notice-title">팝업 제목</label>
                    <input type="text" id="notice-title" placeholder="예: 마음탐험대 이용 안내" style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #dde1f0', borderRadius: 8, fontSize: '0.9rem', boxSizing: 'border-box' }} />
                  </div>
                  <div className="form-group" style={{ marginTop: 4 }}>
                    <label htmlFor="notice-content">팝업 내용</label>
                    <textarea id="notice-content" rows={6} placeholder="학생과 교사에게 전달할 내용을 입력하세요." style={{ width: '100%', padding: '12px 14px', border: '1.5px solid #dde1f0', borderRadius: 8, fontSize: '0.9rem', resize: 'vertical', fontFamily: "'Noto Sans KR',sans-serif", lineHeight: 1.7, boxSizing: 'border-box' }} />
                  </div>
                  <div className="card-actions" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button className="btn btn-secondary" type="button" onClick={onPreviewNotice} style={{ flex: 1, minWidth: 120 }}>
                      <i className="bx bx-show" /> 미리보기
                    </button>
                    <button className="btn btn-danger" type="button" onClick={onDeleteNotice} style={{ flex: 1, minWidth: 120, background: '#dc3545', color: 'white', border: 'none' }}>
                      <i className="bx bx-trash" /> 공지 삭제
                    </button>
                    <button className="btn btn-primary" type="button" onClick={onSaveNotice} style={{ flex: 2, minWidth: 160 }}>
                      <i className="bx bx-save" /> 저장 및 적용
                    </button>
                  </div>
                  <div id="notice-save-result" style={{ marginTop: 12 }} />
                </div>

                <div style={{ borderLeft: '1.5px solid #e8ecff', paddingLeft: 32 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <i className="bx bx-history" style={{ color: '#667eea', fontSize: '1.1rem' }} />
                      <span style={{ fontWeight: 700, color: '#333', fontSize: '0.95rem' }}>발송 이력</span>
                      <span id="notice-history-count" style={{ background: '#667eea', color: 'white', fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>0</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" onClick={onStopNotice} id="notice-stop-btn" style={{ background: 'none', border: '1.5px solid #ffcdd2', color: '#e53935', borderRadius: 8, padding: '5px 12px', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontFamily: "'Noto Sans KR',sans-serif" }}>
                        <i className="bx bx-stop-circle" /> 공지 중지
                      </button>
                      <button type="button" onClick={onLoadNoticeHistory} style={{ background: 'none', border: '1.5px solid #dde1f0', color: '#888', borderRadius: 8, padding: '5px 12px', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontFamily: "'Noto Sans KR',sans-serif" }}>
                        <i className="bx bx-refresh" /> 새로고침
                      </button>
                    </div>
                  </div>
                  <div id="notice-history-list" style={{ maxHeight: 520, overflowY: 'auto' }}>
                    <div style={{ textAlign: 'center', color: '#bbb', padding: '30px 0', fontSize: '0.875rem' }}>이력을 불러오는 중...</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const GRADE_OPTIONS = ['3', '4', '5', '6'];
const SECURITY_QUESTIONS = [
  { value: 'pet', label: '어린 시절 기르던 애완동물의 이름은?' },
  { value: 'school', label: '출신 초등학교의 이름은?' },
  { value: 'teacher', label: '가장 기억에 남는 선생님의 성함은?' },
  { value: 'friend', label: '가장 친한 친구의 이름은?' },
  { value: 'food', label: '가장 좋아하는 음식은?' },
  { value: 'place', label: '가장 기억에 남는 여행지는?' },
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
  return (
    <>
      <div className="analysis-header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title"><i className="bx bx-cog" /> 개인 설정</h2>
            <p className="page-subtitle">개인정보 수정, 보안 설정, 계정 관리를 할 수 있습니다</p>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn btn-danger" type="button" onClick={onDeleteAccount} style={{ backgroundColor: '#dc3545' }}>
            <i className="bx bx-trash" /> 계정 탈퇴
          </button>
        </div>
      </div>

      <div className="tab-main-content">
        <div className="settings-grid">
          {/* 기본 정보 */}
          <div className="settings-card basic-info-card">
            <div className="card-header">
              <div className="header-icon basic-info-icon"><i className="bx bx-user" /></div>
              <div className="header-content"><h3>기본 정보</h3><p>이름, 학교, 담당 학급 정보</p></div>
            </div>
            <div className="card-body">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="settings-name">이름</label>
                  <input type="text" id="settings-name" defaultValue={user.name || ''} placeholder="이름을 입력하세요" />
                </div>
                <div className="form-group">
                  <label htmlFor="settings-school">학교 {readonly && <span className="readonly-notice">(관리자만 수정 가능)</span>}</label>
                  <input type="text" id="settings-school" defaultValue={user.school || ''} placeholder="학교명을 입력하세요" readOnly={readonly} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="settings-grade">담당 학년 {readonly && <span className="readonly-notice">(관리자만 수정 가능)</span>}</label>
                  <select id="settings-grade" defaultValue={user.grade || ''} disabled={readonly}>
                    <option value="">학년 선택</option>
                    {GRADE_OPTIONS.map(g => (
                      <option key={g} value={g}>{g}학년</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="settings-class">담당 반 {readonly && <span className="readonly-notice">(관리자만 수정 가능)</span>}</label>
                  <input type="number" id="settings-class" defaultValue={user.class || ''} min="1" max="20" placeholder="반" readOnly={readonly} />
                </div>
              </div>
              <div className="card-actions">
                <button className="btn btn-primary" type="button" onClick={onUpdateBasicInfo}>
                  <i className="bx bx-save" /> 저장
                </button>
              </div>
            </div>
          </div>

          {/* 학급 활동 설정 */}
          <div className="settings-card">
            <div className="card-header">
              <div className="header-icon" style={{ background: 'linear-gradient(135deg,#f59e0b,#d97706)' }}><i className="bx bx-edit-alt" /></div>
              <div className="header-content"><h3>학급 활동 설정</h3><p>감정나침반 이유 입력 최소 글자 수 설정</p></div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label htmlFor="settings-min-reason-length">감정 이유 최소 글자 수</label>
                <input type="number" id="settings-min-reason-length" defaultValue={user.minReasonLength ?? 30} min="0" max="200" placeholder="30" style={{ width: 120 }} />
                <small className="form-hint">학생이 감정 이유를 이 글자 수 이상 입력해야 다음으로 넘어갈 수 있습니다. (0 = 제한 없음)</small>
              </div>
              <div className="card-actions">
                <button className="btn btn-primary" type="button" onClick={onSaveClassSettings}>
                  <i className="bx bx-save" /> 저장
                </button>
              </div>
            </div>
          </div>

          {/* 보안 설정 */}
          <div className="settings-card security-card">
            <div className="card-header">
              <div className="header-icon security-icon"><i className="bx bx-shield" /></div>
              <div className="header-content"><h3>보안 설정</h3><p>보안질문 및 답변 관리</p></div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label htmlFor="settings-security-question">보안질문</label>
                <select id="settings-security-question" defaultValue={user.securityQuestion || ''}>
                  <option value="">보안질문을 선택하세요</option>
                  {SECURITY_QUESTIONS.map(q => (
                    <option key={q.value} value={q.value}>{q.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="settings-security-answer">보안질문 답변</label>
                <input type="text" id="settings-security-answer" defaultValue={user.securityAnswer || ''} placeholder="보안질문의 답변을 입력하세요" />
              </div>
              <div className="card-actions">
                <button className="btn btn-primary" type="button" onClick={onUpdateSecurity}>
                  <i className="bx bx-shield-check" /> 저장
                </button>
              </div>
            </div>
          </div>

          {/* 비밀번호 변경 */}
          <div className="settings-card password-card">
            <div className="card-header">
              <div className="header-icon password-icon"><i className="bx bx-key" /></div>
              <div className="header-content"><h3>비밀번호 변경</h3><p>계정 비밀번호 업데이트</p></div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label htmlFor="current-password">현재 비밀번호</label>
                <input type="password" id="current-password" placeholder="현재 비밀번호를 입력하세요" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="new-password">새 비밀번호</label>
                  <input type="password" id="new-password" placeholder="새 비밀번호를 입력하세요" />
                </div>
                <div className="form-group">
                  <label htmlFor="confirm-new-password">새 비밀번호 확인</label>
                  <input type="password" id="confirm-new-password" placeholder="새 비밀번호를 다시 입력하세요" />
                </div>
              </div>
              <div className="card-actions">
                <button className="btn btn-primary" type="button" onClick={onChangePassword}>
                  <i className="bx bx-lock-alt" /> 변경
                </button>
              </div>
            </div>
          </div>

          {/* API 키 설정 */}
          <div className="settings-card api-card">
            <div className="card-header">
              <div className="header-icon api-icon"><i className="bx bx-code-alt" /></div>
              <div className="header-content"><h3>API 키 설정</h3><p>개인 AI 분석 키 (선택사항)</p></div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label htmlFor="settings-api-key">Google Gemini API 키</label>
                <input type="password" id="settings-api-key" defaultValue={user.apiKey || ''} placeholder="API 키를 입력하세요" />
                <small className="form-hint">API 키가 없으면 아래 AI 기능을 이용할 수 없습니다.</small>
                <div style={{ marginTop: '0.6rem', padding: '0.75rem', background: '#fff3e0', borderRadius: '0.5rem', borderLeft: '4px solid #ff9800' }}>
                  <div style={{ fontSize: '0.82rem', color: '#e65100', lineHeight: 1.5 }}>
                    <strong>💡 API 키가 없으면 다음 기능을 이용할 수 없습니다.</strong>
                    <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
                      <li>SCT 문장완성검사 AI 분석</li>
                      <li>HTP 그림검사 AI 분석</li>
                      <li>성격검사(Big Five) AI 해석</li>
                      <li>교우관계 분석 보고서</li>
                      <li>성장 추이 AI 총평</li>
                      <li>학생 종합 분석 및 추천 활동</li>
                    </ul>
                  </div>
                </div>
              </div>
              <div id="api-test-result" className="api-test-result" style={{ marginBottom: 15, display: 'none' }} />
              <div className="card-actions" style={{ display: 'flex', flexDirection: 'row', gap: 12, justifyContent: 'flex-end', alignItems: 'center' }}>
                <button className="btn btn-secondary" type="button" onClick={onTestTeacherApiKey} id="test-api-btn" style={{ marginRight: 0 }}>
                  <i className="bx bx-test-tube" /> 테스트
                </button>
                <button className="btn btn-primary" type="button" onClick={onUpdateApiKey} style={{ marginLeft: 0 }}>
                  <i className="bx bx-key" /> 저장
                </button>
              </div>
            </div>
          </div>

          {/* 감정 단계 관리 + 학생 화면 구성 (비관리자 교사만) */}
          {!isAdminMode && (
            <>
              <div className="settings-card">
                <div className="card-header">
                  <div className="header-icon"><i className="bx bx-list-ol" /></div>
                  <div className="header-content"><h3>감정 단계 관리</h3><p>우리 반이 감정 나침반·감정 학습하기에서 다루는 감정 수를 조절합니다</p></div>
                </div>
                <div className="card-body">
                  <div id="emotion-level-control"><div className="form-hint">불러오는 중...</div></div>
                </div>
              </div>
              <div className="settings-card">
                <div className="card-header">
                  <div className="header-icon"><i className="bx bx-grid-alt" /></div>
                  <div className="header-content"><h3>학생 화면 구성</h3><p>학생 대시보드에 보일 활동(모듈)을 선택합니다</p></div>
                </div>
                <div className="card-body">
                  <div id="student-module-visibility"><div className="form-hint">불러오는 중...</div></div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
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
