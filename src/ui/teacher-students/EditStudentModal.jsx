import React, { useState } from 'react';

// teacher/t-students-main.js의 editStudent()/handleEditStudent() React 이전.
// 원본은 스크롤 위치를 추적하는 JS 계산으로 모달을 배치했으나, position: fixed 오버레이는
// 뷰포트 기준이라 그 계산이 애초에 불필요했다(React 전환 시 자연히 사라짐, 시각적 동일).
export function EditStudentModal({ student, isAdminMode, onClose, onSave }) {
  const [newPassword, setNewPassword] = useState('');

  if (!student) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    onSave({
      name: fd.get('name'),
      number: fd.get('number'),
      gender: fd.get('gender'),
      school: fd.get('school'),
      grade: fd.get('grade'),
      class: fd.get('class'),
      newPassword,
    });
  }

  function generatePassword() {
    const chars = '0123456789';
    let password = '';
    for (let i = 0; i < 6; i++) password += chars.charAt(Math.floor(Math.random() * chars.length));
    setNewPassword(password);
    navigator.clipboard.writeText(password)
      .then(() => alert(`새 비밀번호가 생성되고 클립보드에 복사되었습니다.\n비밀번호: ${password}`))
      .catch(() => alert(`새 비밀번호가 생성되었습니다.\n비밀번호: ${password}\n\n이 비밀번호를 복사하여 학생에게 전달해주세요.`));
  }

  return (
    <div
      style={{
        position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
        background: 'rgba(0, 0, 0, 0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center',
        zIndex: 9999999, padding: 20, boxSizing: 'border-box',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ background: 'white', borderRadius: 8, boxShadow: '0 4px 20px rgba(0,0,0,0.3)', maxWidth: 500, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ padding: '15px 20px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>학생 정보 수정</h3>
          <button type="button" onClick={onClose} style={{ background: '#f5f5f5', border: 'none', width: 30, height: 30, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="bx bx-x" style={{ fontSize: '1.2rem' }} />
          </button>
        </div>
        <div style={{ padding: 20 }}>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 15 }}>
              <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>
                학교 {!isAdminMode && <span style={{ color: '#999', fontSize: '0.9rem' }}>(관리자만 수정 가능)</span>}
              </label>
              <input type="text" name="school" defaultValue={student.school} readOnly={!isAdminMode} style={inputStyle} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15, marginBottom: 15 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>
                  학년 {!isAdminMode && <span style={{ color: '#999', fontSize: '0.9rem' }}>(관리자만 수정 가능)</span>}
                </label>
                <select name="grade" disabled={!isAdminMode} defaultValue={String(student.grade)} style={inputStyle}>
                  <option value="3">3학년</option>
                  <option value="4">4학년</option>
                  <option value="5">5학년</option>
                  <option value="6">6학년</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>
                  반 {!isAdminMode && <span style={{ color: '#999', fontSize: '0.9rem' }}>(관리자만 수정 가능)</span>}
                </label>
                <input type="number" name="class" defaultValue={student.class} min="1" max="20" readOnly={!isAdminMode} style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '70px 70px 1fr', gap: 15, marginBottom: 15 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>번호 <span style={{ color: 'red' }}>*</span></label>
                <input type="number" name="number" defaultValue={student.number} min="1" max="50" required style={inputStyle} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>성별 <span style={{ color: 'red' }}>*</span></label>
                <select name="gender" defaultValue={student.gender} required style={{ ...inputStyle, background: 'white' }}>
                  <option value="">선택</option>
                  <option value="남">남</option>
                  <option value="여">여</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>이름 <span style={{ color: 'red' }}>*</span></label>
                <input type="text" name="name" defaultValue={student.name} required style={inputStyle} />
              </div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>비밀번호 초기화</label>
              <div style={{ display: 'flex', gap: 8, marginBottom: 5 }}>
                <input
                  type="password" placeholder="새 비밀번호 (변경하지 않으려면 비워두세요)"
                  value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                  style={{ ...inputStyle, flex: 1 }}
                />
                <button type="button" onClick={generatePassword} style={{ background: '#4caf50', color: 'white', border: 'none', padding: '8px 12px', borderRadius: 4, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  자동 생성 &amp; 복사
                </button>
              </div>
              <small style={{ color: '#666', fontSize: '0.9rem' }}>비밀번호를 변경하려면 새 비밀번호를 입력하세요.</small>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="submit" style={{ background: '#2196f3', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 4, cursor: 'pointer' }}>수정</button>
              <button type="button" onClick={onClose} style={{ background: '#6c757d', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 4, cursor: 'pointer' }}>취소</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 4, boxSizing: 'border-box',
};
