// teacher/t-teacher-management.js
// 관리자 전용 교사 관리 기능

// 교사 생성/업데이트 리포지토리 경계.
// window.MaumData(src/data/teacher-settings-repository.js)가 있으면 우선 쓰고, 없으면 직접 호출로 폴백.
function teacherMgmtRepoDeps() {
    return {
        db: window.db,
        doc: window.doc,
        collection: window.collection,
        addDoc: window.addDoc,
        updateDoc: window.updateDoc,
    };
}

async function createTeacherPreferRepo(payload) {
    if (window.MaumData?.createTeacher) {
        return window.MaumData.createTeacher(payload, teacherMgmtRepoDeps());
    }
    const ref = window.collection(window.db, 'teachers');
    return window.addDoc(ref, payload);
}

async function updateTeacherByIdPreferRepo(docId, payload) {
    if (window.MaumData?.updateTeacherById) {
        return window.MaumData.updateTeacherById(docId, payload, teacherMgmtRepoDeps());
    }
    const ref = window.doc(window.db, 'teachers', docId);
    await window.updateDoc(ref, { ...payload, updatedAt: new Date() });
    return null;
}

// 교사 관리 관련 변수
let teachersData = [];
let filteredTeachers = [];
let currentEditingTeacher = null;
let currentSortKey = '';
let currentSortDir = 'asc'; // 'asc' or 'desc'

// 교사 관리 탭 초기화 (전역 함수로 노출)
window.initTeacherManagement = function initTeacherManagement() {
    console.log('교사 관리 탭 초기화 시작');
    
    // 교사 관리 탭 HTML 생성
    createTeacherManagementHTML();
    
    // 이벤트 리스너 등록
    setupTeacherManagementEvents();
    
    // 교사 데이터 로드
    loadTeachersData();
};

// 교사 관리 탭 HTML 생성
function createTeacherManagementHTML() {
    const contentArea = document.getElementById('t-management');
    if (!contentArea) {
        console.error('t-management 요소를 찾을 수 없습니다.');
        return;
    }
    contentArea.innerHTML = `
        <div class="teacher-management-container" id="teacher-management-container">
            <!-- 📋 통일된 헤더 디자인 적용 -->
            <div class="analysis-header">
                <div class="header-content">
                    <div class="title-section">
                        <h2 class="page-title">
                            <i class='bx bx-user-check'></i> 교사 관리
                        </h2>
                        <p class="page-subtitle">전체 교사 계정 현황을 관리하고 신규 교사를 등록해보세요</p>
                    </div>
                    <div class="header-actions">
                        <div class="search-container">
                            <input type="text" id="teacher-search" placeholder="교사명 또는 학교명 검색">
                            <button class="search-btn" type="button">🔍</button>
                        </div>
                        <div class="filter-container">
                            <select id="school-filter">
                                <option value="all">전체 학교</option>
                            </select>
                        </div>
                        <button class="btn btn-primary" id="add-teacher-btn">
                            <i class='bx bx-plus'></i> 교사 추가
                        </button>
                    </div>
                </div>
            </div>

            <!-- 📏 다른 탭과 동일한 여백 적용 -->
            <div class="tab-main-content">

            <!-- Stats Cards -->
            <div class="teacher-stats-cards">
                <div class="stat-card">
                    <div class="stat-icon"><i class='bx bxs-school'></i></div>
                    <div class="stat-info">
                        <p class="stat-label">총 학교 수</p>
                        <h4 class="stat-number" id="school-count">0</h4>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class='bx bxs-time'></i></div>
                    <div class="stat-info">
                        <p class="stat-label">최근 7일 활동</p>
                        <h4 class="stat-number" id="recent-active-count">0</h4>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class='bx bxs-calendar-plus'></i></div>
                    <div class="stat-info">
                        <p class="stat-label">이번 달 신규</p>
                        <h4 class="stat-number" id="new-teacher-count">0</h4>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon"><i class='bx bxs-user-minus'></i></div>
                    <div class="stat-info">
                        <p class="stat-label">30일 이상 미접속</p>
                        <h4 class="stat-number" id="inactive-teacher-count">0</h4>
                    </div>
                </div>
            </div>

            <!-- Teacher Table -->
            <div class="teacher-table-container">
                <div class="table-header">
                    <p>총 <strong id="teacher-total-count">0</strong>명의 교사</p>
                </div>
                <table class="teacher-table">
                    <thead>
                        <tr>
                            <th>순번</th>
                            <th class="sortable-th" onclick="sortTeacherTable('name')">교사명 <i class='bx bx-sort-alt-2 sort-icon'></i></th>
                            <th class="sortable-th" onclick="sortTeacherTable('school')">소속 학교 <i class='bx bx-sort-alt-2 sort-icon'></i></th>
                            <th class="sortable-th" onclick="sortTeacherTable('grade')">담당 학년 <i class='bx bx-sort-alt-2 sort-icon'></i></th>
                            <th class="sortable-th" onclick="sortTeacherTable('class')">담당 학급 <i class='bx bx-sort-alt-2 sort-icon'></i></th>
                            <th class="sortable-th" onclick="sortTeacherTable('studentCount')">학생 수 <i class='bx bx-sort-alt-2 sort-icon'></i></th>
                            <th>이메일</th>
                            <th>보안질문</th>
                            <th class="sortable-th" onclick="sortTeacherTable('createdAt')">가입일 <i class='bx bx-sort-alt-2 sort-icon'></i></th>
                            <th class="sortable-th" onclick="sortTeacherTable('lastLogin')">최근 로그인 <i class='bx bx-sort-alt-2 sort-icon'></i></th>
                            <th>관리</th>
                        </tr>
                    </thead>
                    <tbody id="teacher-table-body">
                        <!-- 교사 목록이 여기에 동적으로 추가됩니다. -->
                    </tbody>
                </table>
            </div>
        </div>

        <!-- 교사 추가 모달 -->
        <div id="teacher-add-modal" class="modal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>교사 추가</h3>
                    <span class="close" onclick="closeAddTeacherModal()">&times;</span>
                </div>
                <div class="modal-body">
                    <form id="teacher-add-form">
                        <div class="form-group">
                            <label for="add-teacher-name">이름</label>
                            <input type="text" id="add-teacher-name" required>
                        </div>
                        <div class="form-group">
                            <label for="add-teacher-id">아이디</label>
                            <input type="text" id="add-teacher-id" required>
                        </div>
                        <div class="form-group">
                            <label for="add-teacher-email">이메일</label>
                            <input type="email" id="add-teacher-email" placeholder="example@school.kr">
                        </div>
                        <div class="form-group">
                            <label for="add-teacher-password">비밀번호</label>
                            <input type="password" id="add-teacher-password" required>
                        </div>
                        <div class="form-group">
                            <label for="add-teacher-school">소속 학교</label>
                            <input type="text" id="add-teacher-school" required placeholder="직접 입력 또는 아래 NEIS 검색">
                            <div id="add-teacher-neis-container" style="margin-top:6px;"></div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="add-teacher-grade">담당 학년</label>
                                <input type="number" id="add-teacher-grade" min="3" max="6">
                            </div>
                            <div class="form-group">
                                <label for="add-teacher-class">담당 학급</label>
                                <input type="number" id="add-teacher-class" min="1" max="20">
                            </div>
                        </div>
                        <div class="form-group security-question-group">
                            <label for="add-teacher-security-question">보안질문</label>
                            <select id="add-teacher-security-question">
                                <option value="">보안질문을 선택하세요</option>
                                <option value="pet">어린 시절 기르던 애완동물의 이름은?</option>
                                <option value="school">출신 초등학교의 이름은?</option>
                                <option value="teacher">가장 기억에 남는 선생님의 성함은?</option>
                                <option value="friend">가장 친한 친구의 이름은?</option>
                                <option value="food">가장 좋아하는 음식은?</option>
                                <option value="place">가장 기억에 남는 여행지는?</option>
                            </select>
                            <label for="add-teacher-security-answer" style="margin-top: 1rem;">보안질문 답변</label>
                            <input type="text" id="add-teacher-security-answer">
                            <p class="form-hint">아이디/비밀번호 찾기 시 사용됩니다.</p>
                        </div>
                        <div class="form-group">
                            <label for="add-teacher-notes">메모</label>
                            <textarea id="add-teacher-notes" rows="2"></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="closeAddTeacherModal()">취소</button>
                    <button type="submit" class="btn-primary" form="teacher-add-form">저장</button>
                </div>
            </div>
        </div>

        <!-- 교사 수정 모달 -->
        <div id="teacher-edit-modal" class="modal">
            <div class="modal-content edit-modal">
                <div class="modal-header">
                    <h3>교사 정보 수정</h3>
                    <span class="close" onclick="closeEditTeacherModal()">&times;</span>
                </div>
                <div class="modal-body">
                    <div class="edit-tabs">
                        <button class="edit-tab-btn active" data-tab="basic-info">기본 정보</button>
                        <button class="edit-tab-btn" data-tab="password-manage">비밀번호 관리</button>
                    </div>
                    
                    <!-- 기본 정보 탭 -->
                    <div class="edit-tab-content active" id="basic-info">
                        <form id="teacher-edit-form">
                            <div class="form-row three-columns">
                                <div class="form-group">
                                    <label for="edit-teacher-name">이름</label>
                                    <input type="text" id="edit-teacher-name" required>
                                </div>
                                <div class="form-group">
                                    <label for="edit-teacher-id">아이디</label>
                                    <input type="text" id="edit-teacher-id" required>
                                    <p class="form-hint" style="color: #e74c3c; font-size: 0.8em;">
                                        ⚠️ 아이디 변경 시 학생 데이터 연결이 자동으로 업데이트됩니다.
                                    </p>
                                </div>
                                <div class="form-group">
                                    <label for="edit-teacher-email">이메일</label>
                                    <input type="email" id="edit-teacher-email" placeholder="example@school.kr">
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="edit-teacher-school">소속 학교</label>
                                <input type="text" id="edit-teacher-school" required placeholder="직접 입력 또는 아래 NEIS 검색">
                                <div id="edit-teacher-neis-container" style="margin-top:6px;"></div>
                            </div>
                            <div class="form-row three-columns">
                                <div class="form-group">
                                    <label for="edit-teacher-grade">담당 학년</label>
                                    <input type="number" id="edit-teacher-grade" min="3" max="6">
                                </div>
                                <div class="form-group">
                                    <label for="edit-teacher-class">담당 학급</label>
                                    <input type="number" id="edit-teacher-class" min="1" max="20">
                                </div>
                                <div class="form-group">
                                    <label for="edit-teacher-login-info">최근 로그인</label>
                                    <div id="edit-teacher-login-info" class="login-info-display compact">
                                        <span class="login-status-text">로딩 중...</span>
                                    </div>
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="edit-teacher-security-question">보안질문</label>
                                <select id="edit-teacher-security-question">
                                    <option value="">보안질문을 선택하세요</option>
                                    <option value="pet">어린 시절 기르던 애완동물의 이름은?</option>
                                    <option value="school">출신 초등학교의 이름은?</option>
                                    <option value="teacher">가장 기억에 남는 선생님의 성함은?</option>
                                    <option value="friend">가장 친한 친구의 이름은?</option>
                                    <option value="food">가장 좋아하는 음식은?</option>
                                    <option value="place">가장 기억에 남는 여행지는?</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="edit-teacher-security-answer">보안질문 답변</label>
                                <input type="text" id="edit-teacher-security-answer" placeholder="답변을 입력하세요">
                            </div>
                            <div class="form-group">
                                <label for="edit-teacher-notes">메모</label>
                                <textarea id="edit-teacher-notes" rows="1" placeholder="필요시 메모를 입력하세요"></textarea>
                            </div>
                        </form>
                    </div>
                    
                    <!-- 비밀번호 관리 탭 -->
                    <div class="edit-tab-content" id="password-manage">
                        <div class="password-section">
                            <h4><i class='bx bx-lock-alt'></i> 비밀번호 변경</h4>
                            <form id="password-change-form">
                                <div class="form-row three-columns">
                                    <div class="form-group">
                                        <label for="new-password">새 비밀번호</label>
                                        <input type="password" id="new-password" placeholder="새로운 비밀번호를 입력하세요">
                                    </div>
                                    <div class="form-group">
                                        <label for="confirm-password">비밀번호 확인</label>
                                        <input type="password" id="confirm-password" placeholder="새 비밀번호를 한번 더 입력하세요">
                                    </div>
                                    <div class="form-group">
                                        <label>&nbsp;</label>
                                        <button type="button" class="btn-primary password-btn compact" onclick="changeTeacherPassword()">
                                            <i class='bx bx-save'></i> 비밀번호 변경
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                        
                        <div class="password-divider"></div>
                        
                        <div class="password-section">
                            <h4><i class='bx bx-refresh'></i> 비밀번호 초기화</h4>
                            <div class="reset-info">
                                <p class="reset-description">비밀번호를 기본값(1234)으로 초기화합니다.</p>
                                <p class="reset-warning">교사에게 새 비밀번호를 안내하고, 로그인 후 즉시 변경하도록 안내해주세요.</p>
                            </div>
                            <button type="button" class="btn-warning password-btn" onclick="resetTeacherPassword()">
                                <i class='bx bx-key'></i> 비밀번호 초기화 (1234)
                            </button>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <div class="footer-left">
                        <button type="button" class="btn-danger" onclick="deleteCurrentTeacher()">
                            <i class='bx bx-trash'></i> 교사 삭제
                        </button>
                    </div>
                    <div class="footer-right">
                        <button type="button" class="btn-secondary" onclick="closeEditTeacherModal()">취소</button>
                        <button type="submit" class="btn-primary" form="teacher-edit-form">정보 저장</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- 교사 삭제 확인 모달 -->
        <div id="delete-teacher-modal" class="modal">
            <div class="modal-content small">
                <div class="modal-header">
                    <h3 class="modal-title-delete"><i class='bx bxs-trash'></i> 교사 계정 삭제</h3>
                    <span class="close" onclick="closeDeleteModal()">&times;</span>
                </div>
                <div class="modal-body">
                    <div class="delete-warning">
                        <div class="warning-icon">⚠️</div>
                        <p>정말로 <strong id="delete-teacher-name"></strong> 교사 계정을 삭제하시겠습니까?</p>
                        <p class="warning-text">이 작업은 되돌릴 수 없습니다.</p>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="closeDeleteModal()">취소</button>
                    <button type="button" class="btn-danger" onclick="confirmDeleteTeacher()">삭제</button>
                </div>
            </div>
        </div>
        </div> <!-- tab-main-content 닫기 -->
    `;
}

// 이벤트 리스너 설정
function setupTeacherManagementEvents() {
    document.getElementById('teacher-search').addEventListener('input', filterTeachers);
    document.getElementById('school-filter').addEventListener('change', filterTeachers);
    document.getElementById('add-teacher-btn').addEventListener('click', openAddTeacherModal);
    document.getElementById('teacher-add-form').addEventListener('submit', saveNewTeacher);
    document.getElementById('teacher-edit-form').addEventListener('submit', saveTeacherEdit);
    
    // 탭 전환 이벤트
    document.querySelectorAll('.edit-tab-btn').forEach(btn => {
        btn.addEventListener('click', switchEditTab);
    });
}

// 교사 데이터 로드
async function loadTeachersData() {
    try {
        // Firebase 확인
        if (!window.db || !window.collection || !window.getDocs) {
            console.error("Firebase가 초기화되지 않았습니다.");
            window.showNotification("데이터베이스 연결에 실패했습니다.", "error");
            return;
        }

        // teachers 컬렉션에서 모든 교사 데이터 가져오기
        const teachersRef = window.collection(window.db, "teachers");
        const querySnapshot = await window.getDocs(teachersRef);
        
        teachersData = [];
        querySnapshot.forEach(doc => {
            const teacher = {
                docId: doc.id,  // 문서 ID 저장
                ...doc.data()
            };
            // 관리자 계정 제외
            if (teacher.id !== 'admin') {
                teachersData.push(teacher);
            }
        });
        
        teachersData.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

        // 학생 수 조회: students 컬렉션 전체 로드 후 school+grade+class 별 카운트
        try {
            const studentsSnap = await window.getDocs(window.collection(window.db, "students"));
            const countMap = {};
            studentsSnap.forEach(doc => {
                const d = doc.data();
                if (d.school && d.grade && d.class) {
                    const key = `${d.school}__${d.grade}__${d.class}`;
                    countMap[key] = (countMap[key] || 0) + 1;
                }
            });
            teachersData.forEach(t => {
                if (t.school && t.grade && t.class) {
                    const key = `${t.school}__${t.grade}__${t.class}`;
                    t.studentCount = countMap[key] || 0;
                } else {
                    t.studentCount = null;
                }
            });
        } catch (e) {
            console.warn('학생 수 조회 실패:', e);
        }

        filteredTeachers = [...teachersData];

        updateTeacherTable();
        updateTeacherStats();
        updateSchoolFilter();
        
        console.log('교사 데이터 로딩 완료:', teachersData.length, '명');
        
    } catch (error) {
        console.error("교사 데이터 로딩 실패:", error);
        window.showNotification("교사 데이터를 불러오는데 실패했습니다.", "error");
    }
}

// 교사 테이블 업데이트
function updateTeacherTable() {
    const tableBody = document.getElementById('teacher-table-body');
    const totalCount = document.getElementById('teacher-total-count');
    
    if (totalCount) {
        totalCount.textContent = filteredTeachers.length;
    }
    
    if (!tableBody) return;
    
    if (filteredTeachers.length === 0) {
        tableBody.innerHTML = `
            <tr class="no-data-row">
                <td colspan="11">등록된 교사가 없습니다.</td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = filteredTeachers.map((teacher, index) => `
        <tr class="teacher-row" data-teacher-id="${teacher.id}">
            <td>${index + 1}</td>
            <td>
                <div class="teacher-info">
                    <span class="teacher-name">${teacher.name || '이름없음'}</span>
                    <small class="teacher-id">${teacher.id}</small>
                </div>
            </td>
            <td>${teacher.school || '미지정'}</td>
            <td>${teacher.grade ? teacher.grade + '학년' : '-'}</td>
            <td>${teacher.class ? teacher.class + '반' : '-'}</td>
            <td>${teacher.studentCount !== null && teacher.studentCount !== undefined
                ? `<span class="student-count-badge">${teacher.studentCount}명</span>`
                : '<span style="color:#bbb">-</span>'}</td>
            <td>${teacher.email ? `<span style="font-size:0.85em;">${teacher.email}</span>` : '<span style="color:#bbb">-</span>'}</td>
            <td>
                <div class="security-info">
                    ${teacher.securityQuestion ? 
                        `<span class="security-icon">🔒</span><span>${getSecurityQuestionText(teacher.securityQuestion)}</span>` 
                        : '<span style="color: #ef4444;">미설정</span>'
                    }
                </div>
            </td>
            <td>${window.formatDate(teacher.createdAt)}</td>
            <td>
                <div class="last-login-info">
                    <span class="login-badge ${getLoginStatus(teacher.lastLogin)}" 
                          title="${getLoginTooltip(teacher.lastLogin)}">
                        ${formatLastLogin(teacher.lastLogin)}
                    </span>
                </div>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-edit" onclick="openEditTeacherModal('${teacher.docId}')" title="수정">
                        ✏️
                    </button>
                    <button class="btn-delete" onclick="openDeleteTeacherModal('${teacher.docId}')" title="삭제">
                        🗑️
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// 교사 통계 업데이트
function updateTeacherStats() {
    const schools = [...new Set(teachersData.map(t => t.school).filter(Boolean))];
    
    // 최근 7일 내 로그인한 교사
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentActiveTeachers = teachersData.filter(t => {
        if (!t.lastLogin) return false;
        const loginDate = t.lastLogin.toDate ? t.lastLogin.toDate() : new Date(t.lastLogin);
        return loginDate >= sevenDaysAgo;
    });
    
    // 이번 달 신규 가입
    const thisMonth = new Date();
    thisMonth.setDate(1);
    const newTeachers = teachersData.filter(t => {
        if (!t.createdAt) return false;
        const createdAt = t.createdAt.toDate ? t.createdAt.toDate() : new Date(t.createdAt);
        return createdAt >= thisMonth;
    });
    
    // 30일 이상 미접속 교사
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const inactiveTeachers = teachersData.filter(t => {
        if (!t.lastLogin) return true; // 한 번도 로그인 안 한 경우
        const loginDate = t.lastLogin.toDate ? t.lastLogin.toDate() : new Date(t.lastLogin);
        return loginDate < thirtyDaysAgo;
    });
    
    const schoolCountEl = document.getElementById('school-count');
    const recentActiveCountEl = document.getElementById('recent-active-count');
    const newCountEl = document.getElementById('new-teacher-count');
    const inactiveCountEl = document.getElementById('inactive-teacher-count');
    
    if (schoolCountEl) schoolCountEl.textContent = schools.length;
    if (recentActiveCountEl) recentActiveCountEl.textContent = recentActiveTeachers.length;
    if (newCountEl) newCountEl.textContent = newTeachers.length;
    if (inactiveCountEl) inactiveCountEl.textContent = inactiveTeachers.length;
}

// 학교 필터 업데이트
function updateSchoolFilter() {
    const schoolFilter = document.getElementById('school-filter');
    if (!schoolFilter) return;

    const schools = [...new Set(teachersData.map(t => t.school).filter(Boolean))].sort();

    // 관리자 대시보드에서 선택한 학교 확인
    const adminSchool = (window.TeacherDashboard && window.TeacherDashboard.isAdminMode &&
        window.TeacherDashboard.filters && window.TeacherDashboard.filters.school)
        ? window.TeacherDashboard.filters.school : '';

    schoolFilter.innerHTML = '<option value="all">전체 학교</option>';
    schools.forEach(school => {
        const selected = (adminSchool && school === adminSchool) ? 'selected' : '';
        schoolFilter.innerHTML += `<option value="${school}" ${selected}>${school}</option>`;
    });

    // 관리자 선택 학교가 있으면 자동 필터 적용
    if (adminSchool && schools.includes(adminSchool)) {
        filterTeachers();
    }
}

// 전역으로 노출
window.updateSchoolFilter = updateSchoolFilter;

// 교사 필터링
function filterTeachers() {
    const searchTerm = document.getElementById('teacher-search').value.toLowerCase();
    const schoolFilter = document.getElementById('school-filter').value;
    
    filteredTeachers = teachersData.filter(teacher => {
        const matchesSearch = !searchTerm || 
            (teacher.name && teacher.name.toLowerCase().includes(searchTerm)) ||
            (teacher.school && teacher.school.toLowerCase().includes(searchTerm)) ||
            (teacher.id && teacher.id.toLowerCase().includes(searchTerm));
        
        const matchesSchool = schoolFilter === 'all' || teacher.school === schoolFilter;
        
        return matchesSearch && matchesSchool;
    });
    
    updateTeacherTable();
}

// 교사 테이블 정렬
function sortTeacherTable(key) {
    // 같은 컬럼 클릭 시 방향 토글, 다른 컬럼이면 asc
    if (currentSortKey === key) {
        currentSortDir = currentSortDir === 'asc' ? 'desc' : 'asc';
    } else {
        currentSortKey = key;
        currentSortDir = 'asc';
    }

    filteredTeachers.sort((a, b) => {
        let va, vb;
        switch (key) {
            case 'name':
                va = a.name || ''; vb = b.name || '';
                break;
            case 'school':
                va = a.school || ''; vb = b.school || '';
                break;
            case 'grade':
                va = parseInt(a.grade) || 0; vb = parseInt(b.grade) || 0;
                return currentSortDir === 'asc' ? va - vb : vb - va;
            case 'class':
                va = parseInt(a.class) || 0; vb = parseInt(b.class) || 0;
                return currentSortDir === 'asc' ? va - vb : vb - va;
            case 'studentCount':
                va = a.studentCount || 0; vb = b.studentCount || 0;
                return currentSortDir === 'asc' ? va - vb : vb - va;
            case 'createdAt':
                va = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate() : new Date(a.createdAt)) : new Date(0);
                vb = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate() : new Date(b.createdAt)) : new Date(0);
                return currentSortDir === 'asc' ? va - vb : vb - va;
            case 'lastLogin':
                va = a.lastLogin ? (a.lastLogin.toDate ? a.lastLogin.toDate() : new Date(a.lastLogin)) : new Date(0);
                vb = b.lastLogin ? (b.lastLogin.toDate ? b.lastLogin.toDate() : new Date(b.lastLogin)) : new Date(0);
                return currentSortDir === 'asc' ? va - vb : vb - va;
            default:
                va = ''; vb = '';
        }
        // 문자열 정렬 (가나다순)
        const cmp = va.localeCompare(vb, 'ko');
        return currentSortDir === 'asc' ? cmp : -cmp;
    });

    updateTeacherTable();
    updateSortIcons();
}
window.sortTeacherTable = sortTeacherTable;

function updateSortIcons() {
    document.querySelectorAll('.sortable-th').forEach(th => {
        const icon = th.querySelector('.sort-icon');
        if (!icon) return;
        const thKey = th.getAttribute('onclick')?.match(/'(\w+)'/)?.[1];
        if (thKey === currentSortKey) {
            icon.className = currentSortDir === 'asc' ? 'bx bx-sort-up sort-icon sort-active' : 'bx bx-sort-down sort-icon sort-active';
        } else {
            icon.className = 'bx bx-sort-alt-2 sort-icon';
        }
    });
}

// 교사 추가 모달 열기
function openAddTeacherModal() {
    document.getElementById('teacher-add-form').reset();
    // NEIS 검색 UI 초기화
    window['_neisData_add-teacher'] = null;
    const neisContainer = document.getElementById('add-teacher-neis-container');
    if (neisContainer && window._buildNeisSearchUI) {
        neisContainer.innerHTML = window._buildNeisSearchUI('add-teacher');
    }
    document.getElementById('teacher-add-modal').style.display = 'block';
}

// 교사 추가 모달 닫기
function closeAddTeacherModal() {
    document.getElementById('teacher-add-modal').style.display = 'none';
}

// 교사 수정 모달 열기
function openEditTeacherModal(docId) {
    const teacher = teachersData.find(t => t.docId === docId);
    if (!teacher) return;
    
    currentEditingTeacher = teacher;
    
    // 기본 정보 탭에 데이터 로드
    document.getElementById('edit-teacher-name').value = teacher.name || '';
    document.getElementById('edit-teacher-id').value = teacher.id || '';
    document.getElementById('edit-teacher-email').value = teacher.email || '';
    document.getElementById('edit-teacher-school').value = teacher.school || '';
    document.getElementById('edit-teacher-grade').value = teacher.grade || '';
    document.getElementById('edit-teacher-class').value = teacher.class || '';
    
    // 🔒 관리자만 학교/학년/반 정보 수정 가능하도록 설정
    const isCurrentUserAdmin = window.TeacherDashboard && window.TeacherDashboard.isAdminMode;
    document.getElementById('edit-teacher-school').readOnly = !isCurrentUserAdmin;
    document.getElementById('edit-teacher-grade').disabled = !isCurrentUserAdmin;
    document.getElementById('edit-teacher-class').readOnly = !isCurrentUserAdmin;
    
    // 로그인 정보 표시
    const loginInfoEl = document.getElementById('edit-teacher-login-info');
    if (loginInfoEl) {
        const loginStatus = getLoginStatus(teacher.lastLogin);
        const loginText = formatLastLogin(teacher.lastLogin);
        const tooltip = getLoginTooltip(teacher.lastLogin);
        
        loginInfoEl.innerHTML = `
            <span class="login-badge ${loginStatus}" title="${tooltip}">
                ${loginText}
            </span>
        `;
    }
    
    document.getElementById('edit-teacher-security-question').value = teacher.securityQuestion || '';
    document.getElementById('edit-teacher-security-answer').value = teacher.securityAnswer || '';
    document.getElementById('edit-teacher-notes').value = teacher.notes || '';
    
    // 탭 초기화 (기본 정보 탭 활성화)
    document.querySelectorAll('.edit-tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.edit-tab-content').forEach(content => content.classList.remove('active'));
    document.querySelector('.edit-tab-btn[data-tab="basic-info"]').classList.add('active');
    document.getElementById('basic-info').classList.add('active');
    
    // 비밀번호 관리 탭 초기화
    document.getElementById('new-password').value = '';
    document.getElementById('confirm-password').value = '';
    
    // NEIS 검색 UI 초기화 (관리자만 학교 변경 가능)
    window['_neisData_edit-teacher'] = null;
    const editNeisContainer = document.getElementById('edit-teacher-neis-container');
    if (editNeisContainer && window._buildNeisSearchUI) {
        if (isCurrentUserAdmin) {
            editNeisContainer.innerHTML = window._buildNeisSearchUI('edit-teacher', teacher.school || '');
        } else {
            editNeisContainer.innerHTML = '';
        }
    }

    document.getElementById('teacher-edit-modal').style.display = 'block';
}

// 교사 수정 모달 닫기
function closeEditTeacherModal() {
    document.getElementById('teacher-edit-modal').style.display = 'none';
    currentEditingTeacher = null;
}

// 수정 탭 전환
function switchEditTab(event) {
    const targetTab = event.target.dataset.tab;
    
    // 모든 탭 버튼 비활성화
    document.querySelectorAll('.edit-tab-btn').forEach(btn => btn.classList.remove('active'));
    // 클릭한 탭 버튼 활성화
    event.target.classList.add('active');
    
    // 모든 탭 콘텐츠 숨기기
    document.querySelectorAll('.edit-tab-content').forEach(content => content.classList.remove('active'));
    // 선택한 탭 콘텐츠 표시
    document.getElementById(targetTab).classList.add('active');
}

// 새 교사 저장
async function saveNewTeacher(event) {
    event.preventDefault();

    if (!window.db || !window.doc || !window.addDoc || !window.collection || !window.query || !window.where || !window.getDocs) {
        console.error("Firebase가 초기화되지 않았습니다.");
        window.showNotification("데이터베이스 연결에 실패했습니다.", "error");
        return;
    }

    // 📝 데이터 타입 일관성 유지 - 학년/반을 문자열로 일관되게 저장
    const formData = {
        name: document.getElementById('add-teacher-name').value.trim(),
        id: document.getElementById('add-teacher-id').value.trim(),
        email: document.getElementById('add-teacher-email').value.trim(),
        password: document.getElementById('add-teacher-password').value.trim(),
        school: document.getElementById('add-teacher-school').value.trim(),
        grade: document.getElementById('add-teacher-grade').value.trim() || null,  // 문자열로 저장
        class: document.getElementById('add-teacher-class').value.trim() || null,  // 문자열로 저장
        status: 'active',
        securityQuestion: document.getElementById('add-teacher-security-question').value,
        securityAnswer: document.getElementById('add-teacher-security-answer').value.trim(),
        notes: document.getElementById('add-teacher-notes').value.trim(),
        isTeacher: true,
        createdAt: new Date().toISOString()
    };
    
    if (!formData.name || !formData.id || !formData.password || !formData.school) {
        window.showNotification('필수 항목을 모두 입력해주세요.', 'error');
        return;
    }
    
    try {
        // 중복 ID 확인
        const teachersRef = window.collection(window.db, "teachers");
        const q = window.query(teachersRef, window.where("id", "==", formData.id));
        const querySnapshot = await window.getDocs(q);
        
        if (!querySnapshot.empty) {
            throw new Error("이미 존재하는 아이디입니다.");
        }
        
        // NEIS 코드 저장 (선택된 경우)
        const neisDataAdd = window['_neisData_add-teacher'];
        if (neisDataAdd) {
            formData.neisAtptCode = neisDataAdd.atptCode;
            formData.neisSchulCode = neisDataAdd.schulCode;
            // 급식 캐시 사전 저장
            if (window._saveSchoolSettingsCache) {
                await window._saveSchoolSettingsCache(formData.school, formData.grade, formData.class, neisDataAdd.atptCode, neisDataAdd.schulCode);
            }
        }

        await createTeacherPreferRepo(formData);
        window.showNotification('새 교사가 추가되었습니다.', 'success');

        closeAddTeacherModal();
        loadTeachersData();
        
        // 📊 관리자 필터의 학교 목록 업데이트
        if (window.loadAdminSchoolOptions && typeof window.loadAdminSchoolOptions === 'function') {
            try {
                await window.loadAdminSchoolOptions();
            } catch (error) {
                console.log('관리자 필터 업데이트 건너뜀:', error);
            }
        }
        
    } catch (error) {
        console.error('교사 추가 실패:', error);
        window.showNotification(error.message || '교사 추가에 실패했습니다.', 'error');
    }
}

// 교사 정보 수정 저장
async function saveTeacherEdit(event) {
    event.preventDefault();

    if (!currentEditingTeacher) return;

    if (!window.db || !window.doc || !window.updateDoc) {
        console.error("Firebase가 초기화되지 않았습니다.");
        window.showNotification("데이터베이스 연결에 실패했습니다.", "error");
        return;
    }

    // 📝 데이터 타입 일관성 유지 - 학년/반을 문자열로 일관되게 저장
    const formData = {
        name: document.getElementById('edit-teacher-name').value.trim(),
        id: document.getElementById('edit-teacher-id').value.trim(), // 아이디도 포함
        email: document.getElementById('edit-teacher-email').value.trim(),
        school: document.getElementById('edit-teacher-school').value.trim(),
        grade: document.getElementById('edit-teacher-grade').value.trim() || null,  // 문자열로 저장
        class: document.getElementById('edit-teacher-class').value.trim() || null,  // 문자열로 저장
        securityQuestion: document.getElementById('edit-teacher-security-question').value,
        securityAnswer: document.getElementById('edit-teacher-security-answer').value.trim(),
        notes: document.getElementById('edit-teacher-notes').value.trim()
    };
    
    if (!formData.name || !formData.school || !formData.id) {
        window.showNotification('필수 항목을 모두 입력해주세요.', 'error');
        return;
    }
    
    // 🔍 아이디 중복 검사 (변경된 경우에만)
    const oldId = currentEditingTeacher.id;
    const newId = formData.id;
    const idChanged = oldId !== newId;
    
    if (idChanged) {
        // 새로운 아이디가 이미 사용 중인지 확인
        const existingTeacher = teachersData.find(t => t.id === newId && t.docId !== currentEditingTeacher.docId);
        if (existingTeacher) {
            window.showNotification(`아이디 '${newId}'는 이미 사용 중입니다. 다른 아이디를 입력해주세요.`, 'error');
            return;
        }
        
        // 아이디 변경 확인
        if (!confirm(`⚠️ 교사 아이디를 '${oldId}'에서 '${newId}'로 변경하시겠습니까?\n\n이 작업은 다음과 같은 영향을 미칩니다:\n- 학생 데이터의 teacherId가 자동으로 업데이트됩니다\n- 기존 로그인 정보는 새 아이디로 변경됩니다\n\n변경하시겠습니까?`)) {
            return;
        }
    }
    
    // 변경 사항 확인 - 문자열로 일관되게 비교
    const oldSchool = currentEditingTeacher.school;
    const oldGrade = String(currentEditingTeacher.grade || '');
    const oldClass = String(currentEditingTeacher.class || '');
    const newSchool = formData.school;
    const newGrade = String(formData.grade || '');
    const newClass = String(formData.class || '');
    
    const schoolChanged = oldSchool !== newSchool;
    const gradeChanged = oldGrade !== newGrade;
    const classChanged = oldClass !== newClass;
    
    try {
        // 🔄 아이디가 변경된 경우 학생 데이터의 teacherId도 업데이트
        if (idChanged) {
            console.log(`🔄 교사 아이디 변경으로 인한 학생 데이터 업데이트 시작: ${oldId} → ${newId}`);
            
            try {
                // students 컬렉션에서 기존 teacherId를 가진 모든 학생 찾기
                const studentsRef = window.collection(window.db, "students");
                const studentQuery = window.query(studentsRef, window.where("teacherId", "==", oldId));
                const studentSnapshot = await window.getDocs(studentQuery);
                
                console.log(`📚 업데이트할 학생 수: ${studentSnapshot.size}명`);
                
                // 배치 업데이트 준비
                const batch = window.writeBatch(window.db);
                
                studentSnapshot.docs.forEach(doc => {
                    const studentRef = window.doc(window.db, "students", doc.id);
                    batch.update(studentRef, { teacherId: newId });
                });
                
                // 배치 실행
                if (studentSnapshot.size > 0) {
                    await batch.commit();
                    console.log(`✅ ${studentSnapshot.size}명의 학생 데이터 teacherId 업데이트 완료`);
                }
                
                // emotions 컬렉션에서도 teacherId 업데이트 (있다면)
                try {
                    const emotionsRef = window.collection(window.db, "emotions");
                    const emotionQuery = window.query(emotionsRef, window.where("teacherId", "==", oldId));
                    const emotionSnapshot = await window.getDocs(emotionQuery);
                    
                    if (emotionSnapshot.size > 0) {
                        const emotionBatch = window.writeBatch(window.db);
                        emotionSnapshot.docs.forEach(doc => {
                            const emotionRef = window.doc(window.db, "emotions", doc.id);
                            emotionBatch.update(emotionRef, { teacherId: newId });
                        });
                        await emotionBatch.commit();
                        console.log(`✅ ${emotionSnapshot.size}개의 감정 데이터 teacherId 업데이트 완료`);
                    }
                } catch (emotionError) {
                    console.warn('감정 데이터 업데이트 중 오류 (무시 가능):', emotionError);
                }
                
            } catch (studentUpdateError) {
                console.error('학생 데이터 업데이트 실패:', studentUpdateError);
                throw new Error(`학생 데이터 연결 업데이트에 실패했습니다: ${studentUpdateError.message}`);
            }
        }
        
        // NEIS 코드 저장 (선택된 경우)
        const neisDataEdit = window['_neisData_edit-teacher'];
        if (neisDataEdit) {
            formData.neisAtptCode = neisDataEdit.atptCode;
            formData.neisSchulCode = neisDataEdit.schulCode;
            // 급식 캐시 사전 저장 (학교명 변경 여부와 관계없이 저장)
            if (window._saveSchoolSettingsCache) {
                const finalSchool = formData.school || currentEditingTeacher.school;
                const finalGrade = formData.grade || currentEditingTeacher.grade;
                const finalClass = formData.class || currentEditingTeacher.class;
                await window._saveSchoolSettingsCache(finalSchool, finalGrade, finalClass, neisDataEdit.atptCode, neisDataEdit.schulCode);
            }
        }

        // 교사 정보 업데이트
        await updateTeacherByIdPreferRepo(currentEditingTeacher.docId, formData);
        
        // 🆕 수정된 교사가 현재 로그인되어 있다면 로컬스토리지도 업데이트
        try {
            const currentUserStr = localStorage.getItem('currentUser');
            if (currentUserStr) {
                const currentUser = JSON.parse(currentUserStr);
                
                // 현재 로그인된 사용자가 수정된 교사인지 확인 (아이디 변경 고려)
                if (currentUser.userType === 'teacher' && (currentUser.id === currentEditingTeacher.id || currentUser.id === oldId)) {
                    console.log('🔄 현재 로그인된 교사 정보 업데이트');
                    
                    // 최신 정보로 로컬스토리지 업데이트 (타입 일관성 유지)
                    const updatedUser = {
                        ...currentUser,
                        ...formData
                        // grade와 class는 이미 숫자로 변환되어 formData에 포함됨
                    };
                    
                    localStorage.setItem('currentUser', JSON.stringify(updatedUser));
                    
                    // AppState도 업데이트 (만약 접근 가능하다면)
                    if (window.AppState && window.AppState.currentUser) {
                        window.AppState.currentUser = updatedUser;
                    }
                    
                    console.log('✅ 로그인된 교사의 정보가 실시간으로 업데이트되었습니다');
                }
            }
        } catch (localStorageError) {
            console.warn('로컬스토리지 업데이트 실패:', localStorageError);
        }
        
        // 🆕 학교/학년/반 정보가 변경된 경우 해당 학급 학생들도 함께 업데이트
        if (schoolChanged || gradeChanged || classChanged) {
            try {
                console.log('학급 정보 변경 감지, 학생 정보 업데이트 시작:', {
                    old: `${oldSchool} ${oldGrade}학년 ${oldClass}반`,
                    new: `${newSchool} ${newGrade}학년 ${newClass}반`
                });
                
                // 기존 학급의 학생들 찾기 (문자열과 숫자 모두 시도)
                const studentsRef = window.collection(window.db, "students");
                
                // 먼저 기존 교사 정보의 실제 타입으로 검색
                console.log('🔍 기존 교사 정보 타입 확인:', {
                    oldGrade: oldGrade, oldGradeType: typeof oldGrade,
                    oldClass: oldClass, oldClassType: typeof oldClass
                });
                
                let studentsQuery = window.query(studentsRef,
                    window.where("school", "==", oldSchool),
                    window.where("grade", "==", oldGrade),  // 숫자로 먼저 시도 (실제 데이터가 숫자)
                    window.where("class", "==", oldClass)
                );
                
                let studentsSnapshot = await window.getDocs(studentsQuery);
                
                // 숫자로 못 찾았으면 문자열로 다시 시도
                if (studentsSnapshot.empty) {
                    console.log('🔍 숫자 검색 실패, 문자열 타입으로 재시도');
                    studentsQuery = window.query(studentsRef,
                        window.where("school", "==", oldSchool),
                        window.where("grade", "==", String(oldGrade)),    // 문자열로 시도
                        window.where("class", "==", String(oldClass))
                    );
                    studentsSnapshot = await window.getDocs(studentsQuery);
                }
                
                console.log(`🔍 찾은 학생 수: ${studentsSnapshot.size}명`);
                
                if (!studentsSnapshot.empty) {
                    // 일괄 업데이트
                    const batch = window.writeBatch(window.db);
                    let updateCount = 0;
                    
                    studentsSnapshot.forEach((doc) => {
                        const updateData = {};
                        
                        if (schoolChanged) updateData.school = newSchool;
                        if (gradeChanged && newGrade) updateData.grade = newGrade;    // 숫자로 저장 (기존 데이터와 통일)
                        if (classChanged && newClass) updateData.class = newClass;    // 숫자로 저장 (기존 데이터와 통일)
                        updateData.updatedAt = new Date();
                        
                        batch.update(doc.ref, updateData);
                        updateCount++;
                    });
                    
                    await batch.commit();
                    console.log(`${updateCount}명의 학생 정보 업데이트 완료`);
                    window.showNotification(`교사 정보와 함께 ${updateCount}명 학생의 학급 정보가 업데이트되었습니다!`, 'success');
                } else {
                    window.showNotification('교사 정보가 수정되었습니다.', 'success');
                }
            } catch (studentUpdateError) {
                console.error('학생 정보 업데이트 오류:', studentUpdateError);
                window.showNotification('교사 정보는 수정되었지만, 학생 정보 업데이트 중 오류가 발생했습니다.', 'warning');
            }
        } else {
            let successMessage = '교사 정보가 수정되었습니다.';
            if (idChanged) {
                successMessage += `\n아이디가 '${oldId}'에서 '${newId}'로 변경되었습니다.`;
            }
            window.showNotification(successMessage, 'success');
        }
        
        closeEditTeacherModal();
        loadTeachersData();
        
        // 📊 관리자 필터의 학교 목록 업데이트 (학교가 변경된 경우)
        if (window.loadAdminSchoolOptions && typeof window.loadAdminSchoolOptions === 'function' && schoolChanged) {
            try {
                await window.loadAdminSchoolOptions();
            } catch (error) {
                console.log('관리자 필터 업데이트 건너뜀:', error);
            }
        }
        
    } catch (error) {
        console.error('교사 정보 수정 실패:', error);
        window.showNotification(error.message || '교사 정보 수정에 실패했습니다.', 'error');
    }
}

// 비밀번호 변경
async function changeTeacherPassword() {
    if (!currentEditingTeacher) return;

    const newPassword = document.getElementById('new-password').value.trim();
    const confirmPassword = document.getElementById('confirm-password').value.trim();

    if (!newPassword || !confirmPassword) {
        window.showNotification('새 비밀번호를 입력해주세요.', 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        window.showNotification('비밀번호가 일치하지 않습니다.', 'error');
        return;
    }

    if (newPassword.length < 4) {
        window.showNotification('비밀번호는 최소 4자 이상이어야 합니다.', 'error');
        return;
    }

    try {
        await updateTeacherByIdPreferRepo(currentEditingTeacher.docId, { password: newPassword });

        window.showNotification(`${currentEditingTeacher.name} 교사의 비밀번호가 변경되었습니다.`, 'success');
        
        // 입력 필드 초기화
        document.getElementById('new-password').value = '';
        document.getElementById('confirm-password').value = '';
        
    } catch (error) {
        console.error('비밀번호 변경 실패:', error);
        window.showNotification('비밀번호 변경에 실패했습니다.', 'error');
    }
}

// 관리자가 선택한 교사의 비밀번호 초기화
async function resetSelectedTeacherPassword() {
    if (!currentEditingTeacher) return;

    if (!confirm(`${currentEditingTeacher.name} 교사의 비밀번호를 '1234'로 초기화하시겠습니까?`)) {
        return;
    }

    try {
        await updateTeacherByIdPreferRepo(currentEditingTeacher.docId, { password: '1234' });

        window.showNotification(`${currentEditingTeacher.name} 교사의 비밀번호가 '1234'로 초기화되었습니다.`, 'success');
        
    } catch (error) {
        console.error('비밀번호 초기화 실패:', error);
        window.showNotification('비밀번호 초기화에 실패했습니다.', 'error');
    }
}

// 삭제 모달을 현재 뷰포트 중앙에 띄운다.
// 이 모달은 탭 패널(#t-management) 안에 하드코딩돼 있는데, 조상 요소의 transform 등으로
// position:fixed 기준이 뷰포트가 아니라 조상 박스로 바뀌어 화면 최상단에 뜨는 문제가 있다.
// body 직속으로 옮기면 항상 뷰포트 기준으로 중앙 정렬된다. (--admin-* 변수는 :root라 영향 없음)
function showDeleteTeacherModalEl() {
    const modal = document.getElementById('delete-teacher-modal');
    if (!modal) return;
    // 탭 재렌더 시 예전에 body로 옮긴 모달이 남아 id가 중복될 수 있어 정리한다.
    document.querySelectorAll('body > #delete-teacher-modal').forEach(el => { if (el !== modal) el.remove(); });
    if (modal.parentElement !== document.body) {
        document.body.appendChild(modal);
    }
    modal.style.display = 'block';
}

// 현재 교사 삭제
function deleteCurrentTeacher() {
    if (!currentEditingTeacher) return;
    
    document.getElementById('delete-teacher-name').textContent = currentEditingTeacher.name || currentEditingTeacher.id;
    showDeleteTeacherModalEl();
}

// 교사 삭제 모달 열기
function openDeleteTeacherModal(docId) {
    const teacher = teachersData.find(t => t.docId === docId);
    if (!teacher) return;
    
    currentEditingTeacher = teacher;
    document.getElementById('delete-teacher-name').textContent = teacher.name || teacher.id;
    showDeleteTeacherModalEl();
}

// 교사 삭제 모달 닫기
function closeDeleteModal() {
    document.getElementById('delete-teacher-modal').style.display = 'none';
    currentEditingTeacher = null;
}

// 교사 삭제 확인 (교사 + 그 학급 학생들의 모든 자료를 Firebase에서 삭제)
//
// ⚠️ 컬렉션마다 학생 식별 구조가 다르다(최상위 / student.* / studentInfo.* 중첩,
//    number vs studentNumber, worryPosts=authorId, aiChatSessions=studentId 문자열,
//    comprehensive_reports=결정적 docId). Firestore where의 타입/경로 함정을 피하려고
//    학교 단위로 가져온 뒤 클라이언트에서 정규화 키로 매칭·삭제한다.
//    삭제 전 실제 영향 범위(학생 수)를 보여주고 한 번 더 확인받는다(되돌릴 수 없음).
async function confirmDeleteTeacher() {
    if (!currentEditingTeacher) return;

    if (!window.db || !window.doc || !window.deleteDoc || !window.writeBatch ||
        !window.collection || !window.query || !window.where || !window.getDocs) {
        console.error("Firebase가 초기화되지 않았습니다.");
        window.showNotification("데이터베이스 연결에 실패했습니다.", "error");
        return;
    }

    const teacherToDelete = currentEditingTeacher;
    const school = teacherToDelete.school;
    const grade = parseInt(teacherToDelete.grade);
    const cls = parseInt(teacherToDelete.class);

    // 학생 식별 키(학년-반-번호) 정규화 — 문자열/정수 혼재 대응
    const idKey = (g, c, n) => `${parseInt(g)}-${parseInt(c)}-${parseInt(n)}`;

    try {
        // 1단계: 교사 학급(school+grade+class) 학생 찾기 — 학생 문서엔 teacherId가 없으므로
        //         대시보드와 동일하게 학교로 조회 후 학년/반으로 필터.
        const studentsSnapshot = await window.getDocs(window.query(
            window.collection(window.db, "students"),
            window.where("school", "==", school)
        ));
        const targetStudents = [];
        studentsSnapshot.forEach(d => {
            const s = d.data();
            if (parseInt(s.grade) === grade && parseInt(s.class) === cls) {
                targetStudents.push({ docId: d.id, ref: d.ref, ...s });
            }
        });

        // 2단계: 삭제 전 최종 확인 — 되돌릴 수 없으므로 실제 영향 범위를 숫자로 보여준다.
        const names = targetStudents
            .sort((a, b) => (parseInt(a.number) || 0) - (parseInt(b.number) || 0))
            .map(s => `${s.number}번 ${s.name || ''}`.trim());
        const preview = names.length
            ? names.slice(0, 10).join(', ') + (names.length > 10 ? ` 외 ${names.length - 10}명` : '')
            : '(이 학급에서 찾은 학생 없음)';
        const confirmMsg =
            `[되돌릴 수 없는 삭제]\n\n` +
            `교사: ${teacherToDelete.name || teacherToDelete.id}\n` +
            `학급: ${school} ${isNaN(grade) ? '?' : grade}학년 ${isNaN(cls) ? '?' : cls}반\n` +
            `삭제 대상 학생: ${targetStudents.length}명\n${preview}\n\n` +
            `이 학생들의 모든 기록(감정·검사·그림·고민·성격·교우관계·상담·AI상담·배지·보고서)과 ` +
            `교사 계정이 데이터베이스에서 영구 삭제됩니다.\n\n정말 삭제하시겠습니까?`;
        if (!window.confirm(confirmMsg)) return;

        window.showNotification('교사 계정과 관련 데이터를 삭제하고 있습니다...', 'info');

        const studentKeys = new Set(targetStudents.map(s => idKey(s.grade, s.class, s.number)));
        const studentDocIds = new Set(targetStudents.map(s => String(s.docId)));

        // 배치 헬퍼 (Firestore 배치 한도 500 → 450마다 분할 커밋)
        let batch = window.writeBatch(window.db);
        let ops = 0;
        const del = async (ref) => {
            batch.delete(ref);
            ops++;
            if (ops >= 450) { await batch.commit(); batch = window.writeBatch(window.db); ops = 0; }
        };

        // 레코드 → 학생키. 최상위 / student.* / studentInfo.* 중첩과 number/studentNumber를 모두 대응.
        const recordKey = (x) => {
            const s = x.student || x.studentInfo || x;
            const num = (s.number != null) ? s.number
                : (s.studentNumber != null) ? s.studentNumber
                : (x.number != null) ? x.number : x.studentNumber;
            const g = (s.grade != null) ? s.grade : x.grade;
            const c = (s.class != null) ? s.class : x.class;
            return idKey(g, c, num);
        };

        const counts = {};
        const inc = (k) => { counts[k] = (counts[k] || 0) + 1; };

        // 학생 문서 삭제
        for (const s of targetStudents) { await del(s.ref); inc('students'); }

        // 학교 필드로 조회 가능한 학생 데이터 컬렉션 (필드 경로만 다름)
        const studentCollections = [
            { name: 'emotions',                  schoolField: 'school' },
            { name: 'sct_tests',                 schoolField: 'student.school' },
            { name: 'htp_tests',                 schoolField: 'student.school' },
            { name: 'pitr_tests',                schoolField: 'student.school' },
            { name: 'kfd_tests',                 schoolField: 'student.school' },
            { name: 'personalityResults',        schoolField: 'school' },
            { name: 'personalityTeacherReports', schoolField: 'studentInfo.school' },
            { name: 'relationshipResults',       schoolField: 'school' },
            { name: 'counselingRecords',         schoolField: 'school' },
            { name: 'counselingRequests',        schoolField: 'school' },
            { name: 'student_badges',            schoolField: 'school' },
        ];
        for (const c of studentCollections) {
            try {
                const snap = await window.getDocs(window.query(
                    window.collection(window.db, c.name), window.where(c.schoolField, '==', school)));
                for (const d of snap.docs) {
                    const x = d.data();
                    const match = studentKeys.has(recordKey(x))
                        || (c.name === 'counselingRecords' && String(x.teacherId) === String(teacherToDelete.id));
                    if (match) { await del(d.ref); inc(c.name); }
                }
            } catch (e) {
                console.warn(`'${c.name}' 삭제 중 오류(건너뜀):`, e);
            }
        }

        // 고민(고민 망원경) — worryPosts, 작성자는 authorId(=학생 문서 id). 교사 본인 글도 함께 삭제.
        try {
            const snap = await window.getDocs(window.query(
                window.collection(window.db, 'worryPosts'), window.where('school', '==', school)));
            for (const d of snap.docs) {
                const aid = String(d.data().authorId);
                if (studentDocIds.has(aid) || aid === String(teacherToDelete.id)) { await del(d.ref); inc('worryPosts'); }
            }
        } catch (e) { console.warn("'worryPosts' 삭제 중 오류(건너뜀):", e); }

        // AI 상담 세션 — studentId = `${school}_${grade}_${class}_${number}` (학생별 조회)
        for (const s of targetStudents) {
            try {
                const sid = `${s.school}_${s.grade}_${s.class}_${s.number}`;
                const snap = await window.getDocs(window.query(
                    window.collection(window.db, 'aiChatSessions'), window.where('studentId', '==', sid)));
                for (const d of snap.docs) { await del(d.ref); inc('aiChatSessions'); }
            } catch (e) { console.warn("'aiChatSessions' 삭제 중 오류(건너뜀):", e); }
        }

        // 종합 보고서 — comprehensive_reports (학생별 결정적 docId, 신·구 형식 모두 시도. 없으면 무시됨)
        for (const s of targetStudents) {
            const san = String(s.school || '').replace(/[^a-zA-Z0-9가-힣]/g, '');
            for (const id of [`comprehensive_${san}_${s.grade}_${s.class}_${s.number}`, `comprehensive_${s.number}`]) {
                await del(window.doc(window.db, 'comprehensive_reports', id));
            }
        }

        // 교사 문서 삭제
        await del(window.doc(window.db, "teachers", teacherToDelete.docId));

        // 남은 배치 커밋
        if (ops > 0) await batch.commit();

        console.log('교사 삭제 완료:', counts);
        const c = counts;
        const testTotal = (c.sct_tests || 0) + (c.htp_tests || 0) + (c.pitr_tests || 0) + (c.kfd_tests || 0);
        const personalityTotal = (c.personalityResults || 0) + (c.personalityTeacherReports || 0);
        const counselingTotal = (c.counselingRecords || 0) + (c.counselingRequests || 0);
        window.showNotification(
            `${teacherToDelete.name || teacherToDelete.id} 교사 계정과 관련 데이터가 삭제되었습니다. ` +
            `(학생 ${c.students || 0}명 · 감정 ${c.emotions || 0} · 검사 ${testTotal} · 고민 ${c.worryPosts || 0} · ` +
            `성격 ${personalityTotal} · 교우관계 ${c.relationshipResults || 0} · 상담 ${counselingTotal} · ` +
            `AI상담 ${c.aiChatSessions || 0} · 배지 ${c.student_badges || 0})`,
            'success'
        );

        closeDeleteModal();
        closeEditTeacherModal();
        loadTeachersData();

        // 📊 관리자 필터의 학교 목록 업데이트
        if (window.loadAdminSchoolOptions && typeof window.loadAdminSchoolOptions === 'function') {
            try {
                await window.loadAdminSchoolOptions();
            } catch (error) {
                console.log('관리자 필터 업데이트 건너뜀:', error);
            }
        }

    } catch (error) {
        console.error('교사 삭제 실패:', error);
        window.showNotification('교사 계정 삭제에 실패했습니다.', 'error');
    }
}

// 보안질문 텍스트 변환 함수
function getSecurityQuestionText(questionKey) {
    const questions = {
        'pet': '애완동물 이름',
        'school': '출신 초등학교',
        'teacher': '기억에 남는 선생님',
        'friend': '가장 친한 친구',
        'food': '좋아하는 음식',
        'place': '기억에 남는 여행지'
    };
    return questions[questionKey] || '알 수 없음';
}


// 최근 로그인 상태 판단
function getLoginStatus(lastLogin) {
    if (!lastLogin) return 'never';
    
    const now = new Date();
    const loginDate = lastLogin.toDate ? lastLogin.toDate() : new Date(lastLogin);
    const daysDiff = Math.floor((now - loginDate) / (1000 * 60 * 60 * 24));
    
    if (daysDiff === 0) return 'today';
    if (daysDiff <= 7) return 'recent';
    if (daysDiff <= 30) return 'month';
    return 'old';
}

// 최근 로그인 시간 포맷
function formatLastLogin(lastLogin) {
    if (!lastLogin) return '로그인 기록 없음';
    
    const now = new Date();
    const loginDate = lastLogin.toDate ? lastLogin.toDate() : new Date(lastLogin);
    const daysDiff = Math.floor((now - loginDate) / (1000 * 60 * 60 * 24));
    
    if (daysDiff === 0) {
        const hoursDiff = Math.floor((now - loginDate) / (1000 * 60 * 60));
        if (hoursDiff === 0) {
            const minutesDiff = Math.floor((now - loginDate) / (1000 * 60));
            return minutesDiff <= 1 ? '방금 전' : `${minutesDiff}분 전`;
        }
        return `${hoursDiff}시간 전`;
    } else if (daysDiff === 1) {
        return '어제';
    } else if (daysDiff <= 7) {
        return `${daysDiff}일 전`;
    } else if (daysDiff <= 30) {
        const weeksDiff = Math.floor(daysDiff / 7);
        return `${weeksDiff}주 전`;
    } else if (daysDiff <= 365) {
        const monthsDiff = Math.floor(daysDiff / 30);
        return `${monthsDiff}개월 전`;
    } else {
        return window.formatDate(lastLogin);
    }
}

// 로그인 툴팁 메시지
function getLoginTooltip(lastLogin) {
    if (!lastLogin) return '아직 한 번도 로그인하지 않은 계정입니다.';
    
    const loginDate = lastLogin.toDate ? lastLogin.toDate() : new Date(lastLogin);
    const formatted = window.formatDate(lastLogin);
    const daysDiff = Math.floor((new Date() - loginDate) / (1000 * 60 * 60 * 24));
    
    if (daysDiff === 0) return `오늘 로그인: ${formatted}`;
    if (daysDiff <= 7) return `최근 활동: ${formatted}`;
    if (daysDiff <= 30) return `이번 달 로그인: ${formatted}`;
    return `마지막 로그인: ${formatted}`;
}


// 전역 함수로 등록 (HTML에서 onclick으로 호출하기 위해)
window.openEditTeacherModal = openEditTeacherModal;
window.openDeleteTeacherModal = openDeleteTeacherModal;
window.closeAddTeacherModal = closeAddTeacherModal;
window.closeEditTeacherModal = closeEditTeacherModal;
window.closeDeleteModal = closeDeleteModal;
window.confirmDeleteTeacher = confirmDeleteTeacher;
window.changeTeacherPassword = changeTeacherPassword;
window.resetSelectedTeacherPassword = resetSelectedTeacherPassword;
window.deleteCurrentTeacher = deleteCurrentTeacher;
window.getSecurityQuestionText = getSecurityQuestionText;