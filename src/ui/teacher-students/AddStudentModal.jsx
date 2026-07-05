import React, { useState, useRef } from 'react';

// teacher/t-students-main.js의 showBulkUploadModal()/setupIndividualRegistration()/
// setupBulkUploadEvents() React 이전 — 개별 등록 + 일괄 등록(Excel) 탭.
export function AddStudentModal({ open, activeTab, onSwitchTab, onClose, onSubmitIndividual, onSubmitBulkFile, bulkProgress, onDownloadTemplate, onGeneratePassword }) {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  if (!open) return null;

  function handleIndividualSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    onSubmitIndividual({
      number: fd.get('number'),
      name: fd.get('name'),
      gender: fd.get('gender'),
      password: fd.get('password'),
    });
  }

  function handleFileChange(e) {
    const file = e.target.files[0];
    if (file) onSubmitBulkFile(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) onSubmitBulkFile(file);
  }

  return (
    <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.2)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 10000 }}>
      <div className="modal-container" style={{ background: 'white', borderRadius: 12, boxShadow: '0 10px 30px rgba(0,0,0,0.3)', width: 500, maxWidth: 500, minWidth: 400, margin: 20, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ background: 'linear-gradient(135deg, #4caf50 0%, #388e3c 100%)', color: 'white', borderRadius: '12px 12px 0 0', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600 }}>📤 학생 등록</h3>
          <button type="button" onClick={onClose} style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', width: 28, height: 28, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="bx bx-x" style={{ fontSize: '1.2rem' }} />
          </button>
        </div>

        <div style={{ display: 'flex', borderBottom: '1px solid #e9ecef' }}>
          <button
            type="button" onClick={() => onSwitchTab('individual')}
            style={{ flex: 1, padding: 15, border: 'none', background: activeTab === 'individual' ? '#f8f9fa' : 'white', color: activeTab === 'individual' ? '#333' : '#666', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 500, borderBottom: activeTab === 'individual' ? '3px solid #4caf50' : '3px solid transparent' }}
          >개별 등록</button>
          <button
            type="button" onClick={() => onSwitchTab('bulk')}
            style={{ flex: 1, padding: 15, border: 'none', background: activeTab === 'bulk' ? '#f8f9fa' : 'white', color: activeTab === 'bulk' ? '#333' : '#666', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 500, borderBottom: activeTab === 'bulk' ? '3px solid #4caf50' : '3px solid transparent' }}
          >일괄 등록</button>
        </div>

        <div style={{ padding: 20 }}>
          {activeTab === 'individual' && (
            <div>
              <h4>개별 학생 등록</h4>
              <form onSubmit={handleIndividualSubmit}>
                <div style={{ marginBottom: 15 }}>
                  <label>학생 번호:</label>
                  <input type="number" name="number" placeholder="학생 번호" required style={fieldStyle} />
                </div>
                <div style={{ marginBottom: 15 }}>
                  <label>학생 이름:</label>
                  <input type="text" name="name" placeholder="학생 이름" required style={fieldStyle} />
                </div>
                <div style={{ marginBottom: 15 }}>
                  <label>성별:</label>
                  <select name="gender" required style={fieldStyle}>
                    <option value="">성별 선택</option>
                    <option value="남">남</option>
                    <option value="여">여</option>
                  </select>
                </div>
                <div style={{ marginBottom: 15 }}>
                  <label>초기 비밀번호:</label>
                  <input type="password" name="password" placeholder="초기 비밀번호" required style={fieldStyle} />
                </div>
                <div style={{ textAlign: 'right', marginTop: 20 }}>
                  <button type="button" onClick={onClose} style={{ background: '#6c757d', color: 'white', border: 'none', padding: '10px 15px', marginRight: 10, cursor: 'pointer', borderRadius: 4 }}>취소</button>
                  <button type="submit" style={{ background: '#4caf50', color: 'white', border: 'none', padding: '10px 15px', cursor: 'pointer', borderRadius: 4 }}>등록</button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'bulk' && (
            <div>
              <div style={{ background: '#f8f9fa', border: '1px solid #e9ecef', borderRadius: 8, padding: 15, marginBottom: 20 }}>
                <h4 style={{ margin: '0 0 10px 0', color: '#333', fontSize: '0.95rem' }}>📋 업로드 형식 안내</h4>
                <p style={{ margin: '0 0 10px 0', color: '#666', fontSize: '0.85rem', lineHeight: 1.4 }}>
                  <strong>Excel 파일(.xlsx)</strong>로 학생 정보를 일괄 등록할 수 있습니다.
                </p>
                <div style={{ background: 'white', border: '1px solid #ddd', borderRadius: 4, padding: 10, fontFamily: 'monospace', fontSize: '0.8rem', color: '#333' }}>
                  <strong>형식:</strong> 번호, 이름, 성별, 비밀번호<br />
                  <strong>예:</strong> 1, 김철수, 남, 1234<br />
                  <strong>예:</strong> 2, 이영희, 여, 5678
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
                  onDrop={handleDrop}
                  onClick={(e) => { if (!e.target.closest('button')) fileInputRef.current?.click(); }}
                  className={dragOver ? 'drag-over' : ''}
                  style={{ border: '2px dashed #ccc', borderRadius: 8, padding: '30px 15px', textAlign: 'center', background: '#fafafa', cursor: 'pointer' }}
                >
                  <i className="bx bx-cloud-upload" style={{ fontSize: '2.5rem', color: '#4caf50', display: 'block', marginBottom: 10 }} />
                  <p style={{ margin: '0 0 15px 0', color: '#666', fontSize: '0.9rem' }}>파일을 여기에 드래그하거나 클릭하여 선택하세요</p>
                  <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }} onChange={handleFileChange} />
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); fileInputRef.current?.click(); }}
                    style={{ background: '#4caf50', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.9rem' }}
                  >
                    <i className="bx bx-upload" /> 파일 선택
                  </button>
                </div>

                {bulkProgress && (
                  <div style={{ marginTop: 15, padding: 15, background: '#f8f9fa', borderRadius: 6 }}>
                    <div style={{ width: '100%', height: 6, background: '#e0e0e0', borderRadius: 3, overflow: 'hidden', marginBottom: 8 }}>
                      <div style={{ height: '100%', background: '#4caf50', borderRadius: 3, width: `${bulkProgress.percent}%`, transition: 'width 0.3s ease' }} />
                    </div>
                    <p style={{ margin: 0, textAlign: 'center', color: '#666', fontSize: '0.85rem' }}>{bulkProgress.text}</p>
                  </div>
                )}
              </div>

              <div style={{ background: '#e3f2fd', border: '1px solid #bbdefb', borderRadius: 8, padding: 15, marginBottom: 15 }}>
                <h4 style={{ margin: '0 0 8px 0', color: '#1976d2', fontSize: '0.95rem' }}>📝 템플릿 다운로드</h4>
                <p style={{ margin: '0 0 10px 0', color: '#666', fontSize: '0.85rem' }}>아래 템플릿을 다운로드하여 학생 정보를 입력하세요.</p>
                <button
                  type="button" onClick={onDownloadTemplate}
                  style={{ background: '#1976d2', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.9rem' }}
                >
                  <i className="bx bx-download" /> 템플릿 다운로드
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 15, borderTop: '1px solid #f0f0f0' }}>
                <button
                  type="button" onClick={onClose}
                  style={{ background: '#6c757d', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.9rem' }}
                >
                  <i className="bx bx-x" /> 닫기
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const fieldStyle = { width: '100%', padding: 10, marginTop: 5, boxSizing: 'border-box' };
