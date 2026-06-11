// worry-module.js - 고민망원경 모듈 (게시판 기능)
// 권한 강화 버전 - 학생/교사는 본인 반만, 학생은 익명 표시, 관리자만 필터

// ================================
// 전역 변수 선언
// ================================
let db; // Firestore 참조
let auth; // Firebase 인증 참조
let currentUser = null; // 현재 로그인한 사용자 정보
let isTeacherGlobal = false; // 교사 계정 여부
let currentPage = 1; // 현재 페이지 번호
let isInitialized = false; // 모듈 초기화 여부 확인용

// 페이지네이션을 위한 필터 상태 관리
let currentSearchParams = null; // 현재 검색 조건
let currentEmotionTag = null; // 현재 선택된 감정 태그
let totalPages = 1; // 전체 페이지 수
let currentUserData = null; // 현재 사용자 데이터
let currentIsTeacher = false; // 현재 교사 여부

// 교사 대시보드에서의 접근 여부를 확인하기 위한 플래그
window.fromTeacherDashboard = false;

// ================================
// 상수 정의
// ================================

// 감정 태그 정의 - 고민상황에 맞는 핵심 감정들
const emotionTags = [
    { id: 'worried', name: '걱정', icon: '😰', color: '#708090' },
    { id: 'anxious', name: '불안', icon: '😟', color: '#9370DB' },
    { id: 'angry', name: '화남', icon: '😠', color: '#FF6347' },
    { id: 'frustrated', name: '답답함', icon: '😤', color: '#8B0000' },
    { id: 'lonely', name: '외로움', icon: '😔', color: '#696969' },
    { id: 'scared', name: '두려움', icon: '😨', color: '#9932CC' },
    { id: 'sad', name: '슬픔', icon: '😢', color: '#4169E1' },
    { id: 'disappointed', name: '실망', icon: '😞', color: '#4682B4' },
    { id: 'other', name: '기타', icon: '🤷', color: '#A0A0A0' }
];

// 감정 반응 정의
const emotionReactions = [
    { id: 'like', name: '공감해요', icon: '💙' },
    { id: 'cheer', name: '응원해요', icon: '👍' },
    { id: 'hug', name: '안아줄게요', icon: '🤗' },
    { id: 'idea', name: '좋은 생각이에요', icon: '💡' }
];

// 전역에서 접근 가능하도록 설정
window.emotionTags = emotionTags;

// ================================
// 초기화 및 메인 함수들
// ================================

/**
 * 모듈 초기화 함수
 */
function initWorryModule(_db, _auth, _user, _isTeacher) {
    // 🔧 수정: 중복 초기화 방지 로직 완화 - 사용자 정보가 다르면 재초기화 허용
    if (isInitialized && currentUser && _user && currentUser.id === _user.id) {
        console.log('🔧 동일한 사용자로 이미 초기화됨, 건너뜀');
        return;
    }

    // Firebase 관련 변수 초기화
    db = _db || window.db;
    auth = _auth || window.auth;

    // 🔧 수정: 사용자 정보 초기화 시 실제 사용자 정보 우선
    if (_user && typeof _user === 'object' && _user.id) {
        currentUser = _user;
        // 실제 사용자 정보의 isTeacher 값을 우선 적용
        isTeacherGlobal = _user.isTeacher || false;
        console.log('🔧 파라미터로 받은 사용자 정보 사용:', {
            userId: _user.id,
            isTeacher: _user.isTeacher
        });
    } else if (window.AppState && window.AppState.currentUser) {
        currentUser = window.AppState.currentUser;
        // 실제 사용자 정보의 isTeacher 값을 우선 적용
        isTeacherGlobal = window.AppState.currentUser.isTeacher || false;
        console.log('🔧 AppState에서 사용자 정보 사용:', {
            userId: window.AppState.currentUser.id,
            isTeacher: window.AppState.currentUser.isTeacher
        });
    } else {
        try {
            const savedUser = localStorage.getItem('currentUser');
            if (savedUser) {
                currentUser = JSON.parse(savedUser);
                // 실제 사용자 정보의 isTeacher 값을 우선 적용
                isTeacherGlobal = currentUser.isTeacher || false;
                console.log('🔧 localStorage에서 사용자 정보 사용:', {
                    userId: currentUser.id,
                    isTeacher: currentUser.isTeacher
                });
            }
        } catch (err) {
            console.error('🔧 localStorage 접근 오류:', err);
        }
    }

    // 🔧 추가: 사용자 정보가 학생인 경우 확실하게 설정
    if (currentUser) {
        const hasStudentInfo = currentUser.school && currentUser.grade && currentUser.class && currentUser.number;
        const isNotTeacher = currentUser.isTeacher !== true;
        const isNotAdmin = currentUser.isAdmin !== true;
        
        if (hasStudentInfo && isNotTeacher && isNotAdmin) {
            isTeacherGlobal = false;
            console.log('🔧 학생 사용자 확인됨, isTeacherGlobal을 false로 설정');
        }
    }

    // 글로벌 변수로 사용자 정보 동기화
    if (window.AppState) {
        if (!window.AppState.currentUser || window.AppState.currentUser.id !== currentUser?.id) {
            window.AppState.currentUser = currentUser;
        }
        window.AppState.isTeacher = isTeacherGlobal;
    }

    // 현재 사용자 정보를 글로벌 변수에 저장 (목록 새로고침용)
    currentUserData = currentUser;
    currentIsTeacher = isTeacherGlobal;
    
    console.log('🔧 initWorryModule 완료:', {
        userId: currentUser?.id,
        userName: currentUser?.name,
        isTeacherGlobal: isTeacherGlobal,
        userType: currentUser?.isTeacher ? 'teacher' : 'student'
    });
    
    isInitialized = true;
}

/**
 * 고민게시판 표시 - 권한별 엄격 제어 + 관리자 탭 연동
 */
async function showWorryBoard(isAdmin, userData) {
    // 사용자 정보 확인 및 업데이트
    if (!userData) {
        if (currentUser) {
            userData = currentUser;
        } else if (window.AppState && window.AppState.currentUser) {
            userData = window.AppState.currentUser;
            currentUser = userData;
        } else {
            alert("로그인이 필요합니다. 로그인 화면으로 이동합니다.");
            window.showScreen('login-screen');
            return;
        }
    }

    const appDiv = document.getElementById('worry-list');
    if (!appDiv) {
        return;
    }

    // 🔥 권한 엄격 체크 (관리자 ID 조건 완화)
    const isRealAdmin = userData && 
                       (userData.role === 'admin' || userData.isAdmin === true) &&
                       !userData.isTeacher;
    
    const isRealTeacher = userData && 
                         userData.isTeacher === true && 
                         !userData.isAdmin && 
                         userData.school && 
                         userData.grade && 
                         userData.class;
    
    const isStudent = userData && 
                     !userData.isAdmin && 
                     !userData.isTeacher && 
                     userData.school && 
                     userData.grade && 
                     userData.class;

    // 교사 대시보드에서 접근하는지 확인
    const fromDashboard = window.fromTeacherDashboard || (isRealAdmin || isRealTeacher);

    // 권한 체크
    if (!isRealAdmin && !isRealTeacher && !isStudent) {
        alert("접근 권한이 없습니다.");
        window.showScreen('login-screen');
        return;
    }

    // 고민망원경 UI 구성
    appDiv.innerHTML = `
        <div class="worry-module-header">
            <div class="header-content">
                <div class="header-icon-container">
                    <span class="header-icon">🔭</span>
                </div>
                <div class="header-text">
                    <h2>고민 망원경</h2>
                    <p class="module-description">친구들과 고민을 나누고 함께 해결해요! 마음이 무거운 고민은 나눌수록 가벼워져요.</p>
                </div>
                ${(isRealAdmin) ? `
                    <div class="header-filter-display">
                        <div class="admin-observation-badge" id="${fromDashboard ? 'filter-display-text' : 'admin-direct-filter-text'}">
                            <span style="color: #1976d2; font-size: 14px; margin-right: 6px;">🗺️</span>
                            <span style="color: #1976d2;">관측 중: ${fromDashboard ? '전체 학교' : '전체 학교'} 고민 구역</span>
                        </div>
                    </div>
                ` : ''}
            </div>
            <div class="header-decoration">
                <div class="stars">
                    <span class="star">⭐</span>
                    <span class="star">✨</span>
                    <span class="star">💫</span>
                    <span class="star">⭐</span>
                    <span class="star">✨</span>
                </div>
            </div>
        </div>

        ${isRealAdmin && !fromDashboard ? `
            <div class="admin-controls-container">
                <div class="admin-selectors" style="display: flex; gap: 12px; flex-wrap: wrap;">
                    <select id="schoolSelector" style="flex: 1; min-width: 150px;">
                        <option value="">학교 선택</option>
                    </select>
                    <select id="gradeSelector" style="flex: 1; min-width: 120px;">
                        <option value="">학년 선택</option>
                    </select>
                    <select id="classSelector" style="flex: 1; min-width: 120px;">
                        <option value="">반 선택</option>
                    </select>
                </div>
            </div>
        ` : ''}

        <div class="board-top-controls">
            <div class="search-container">
                <div class="search-input-group">
                    <select id="search-type">
                        <option value="title">제목</option>
                        <option value="content">내용</option>
                        ${(isRealTeacher || isRealAdmin) ? '<option value="author">작성자</option>' : ''}
                    </select>
                    <input type="text" id="search-input" placeholder="검색어를 입력하세요">
                    <button id="search-btn" class="btn">
                        <i class='bx bx-search'></i> 검색
                    </button>
                    <button id="reset-search-btn" class="btn btn-secondary">
                        <i class='bx bx-refresh'></i> 초기화
                    </button>
                </div>
            </div>
            <button id="write-post-btn" class="btn btn-primary">
                <i class='bx bx-pencil'></i> 고민 글쓰기
            </button>
        </div>

        <div class="emotion-tag-filter-container">
            <span class="filter-label"><i class='bx bx-filter' style="color: #4DB6AC;"></i> 어떤 감정의 고민을 찾고 있나요?</span>
            <div class="emotion-tag-buttons">
                ${emotionTags.map(tag => `
                    <button class="emotion-tag-btn" data-tag="${tag.id}" title="${tag.name}">
                        <div class="tag-icon-container">
                            <span class="tag-icon-circle">${tag.icon}</span>
                            <span class="tag-name-text">${tag.name}</span>
                        </div>
                    </button>
                `).join('')}
                <button class="emotion-tag-btn active" data-tag="all" title="전체">
                    <div class="tag-icon-container">
                        <span class="tag-icon-circle">🔍</span>
                        <span class="tag-name-text">모두 보기</span>
                    </div>
                </button>
            </div>
        </div>

        <div class="board-table-container">
            <table class="board-table">
                <thead>
                    <tr>
                        <th width="8%" class="text-center">번호</th>
                        <th width="12%" class="text-center">감정</th>
                        <th width="${(isRealTeacher || isRealAdmin) ? '35%' : '50%'}">제목</th>
                        ${(isRealTeacher || isRealAdmin) ? '<th width="15%" class="text-center">작성자</th>' : ''}
                        <th width="15%" class="text-center">작성일</th>
                        <th width="10%" class="text-center">반응</th>
                    </tr>
                </thead>
                <tbody id="posts-container">
                    <!-- 게시글 목록 동적 생성 -->
                </tbody>
            </table>
        </div>

        <div id="pagination" class="pagination">
            <!-- 페이지 네비게이션 동적 생성 -->
        </div>
    `;

    // 이벤트 리스너 설정
    setupWorryEventListeners();

    // 감정 태그 필터 이벤트 리스너
    document.querySelectorAll('.emotion-tag-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.emotion-tag-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            

            filterByEmotionTag(this.dataset.tag);
        });
    });

    // 🔥 관리자 모드별 초기화
    if (isRealAdmin && fromDashboard) {
        // 관리자 대시보드에서 접근: 상단 필터 표시 업데이트

        setTimeout(() => {
            updateAdminFilterDisplay();
        }, 100);
        
        // 🔄 관리자 필터 변경 이벤트 리스너 등록
        window.addEventListener('adminFiltersChanged', async (event) => {
            updateAdminFilterDisplay();
            
            // 게시글 목록 즉시 새로고침
            await loadPosts(true, userData, 1, null, null);
        });
    } else if (isRealAdmin && !fromDashboard) {
        // 관리자가 직접 모듈 접근: 학교 선택기 초기화
        setTimeout(() => {
            updateAdminDirectFilterDisplay();
        }, 100);
        
        await populateSchoolSelector();
        
        // 관리자용 선택기 이벤트 리스너 추가
        const schoolSelector = document.getElementById('schoolSelector');
        const gradeSelector = document.getElementById('gradeSelector');
        const classSelector = document.getElementById('classSelector');
        
        if (schoolSelector && gradeSelector && classSelector) {
            schoolSelector.addEventListener('change', async () => {
                const selectedSchool = schoolSelector.value;
                
                // 학년, 반 선택 초기화
                gradeSelector.innerHTML = '<option value="">학년 선택</option>';
                classSelector.innerHTML = '<option value="">반 선택</option>';
                
                // 선택된 학교의 학년 목록 불러오기
                if (selectedSchool) {
                    try {
                        const gradesSnapshot = await getDocs(
                            query(collection(window.db, "students"), 
                            where("school", "==", selectedSchool))
                        );
                        const grades = new Set(gradesSnapshot.docs.map(doc => doc.data().grade));
                        [...grades].sort().forEach(grade => {
                            gradeSelector.innerHTML += `<option value="${grade}">${grade}학년</option>`;
                        });
                    } catch (error) {
                        // 학년 목록 로드 실패는 조용히 처리
                    }
                }
                
                // 관측 중 표시 업데이트
                updateAdminDirectFilterDisplay();
                
                await loadPosts(false, userData, 1);
            });
            
            gradeSelector.addEventListener('change', async () => {
                const selectedSchool = schoolSelector.value;
                const selectedGrade = gradeSelector.value;
                
                // 반 선택 초기화
                classSelector.innerHTML = '<option value="">반 선택</option>';
                
                // 선택된 학교, 학년의 반 목록 불러오기
                if (selectedSchool && selectedGrade) {
                    try {
                        const classesSnapshot = await getDocs(
                            query(collection(window.db, "students"), 
                            where("school", "==", selectedSchool),
                            where("grade", "==", selectedGrade))
                        );
                        const classes = new Set(classesSnapshot.docs.map(doc => doc.data().class));
                        [...classes].sort().forEach(className => {
                            classSelector.innerHTML += `<option value="${className}">${className}반</option>`;
                        });
                    } catch (error) {
                        // 반 목록 로드 실패는 조용히 처리
                    }
                }
                
                // 관측 중 표시 업데이트
                updateAdminDirectFilterDisplay();
                
                await loadPosts(false, userData, 1);
            });
            
            classSelector.addEventListener('change', async () => {
                const selectedClass = classSelector.value;
                
                // 관측 중 표시 업데이트
                updateAdminDirectFilterDisplay();
                
                await loadPosts(false, userData, 1);
            });
        }
    }

    // 모듈 화면 표시
    document.getElementById('worry-module').classList.remove('hidden');
    document.getElementById('worry-list').classList.remove('hidden');
    document.getElementById('worry-write').classList.add('hidden');
    document.getElementById('worry-view').classList.add('hidden');

    // DOM 렌더링 후 게시글 로드
    setTimeout(async () => {
        // 🔥 권한별 다르게 게시글 로드
        const isTeacherMode = isRealTeacher || isRealAdmin;
        await loadPosts(isTeacherMode, userData, 1, null, null);
    }, 100);
}

/**
 * 관리자 필터 표시 업데이트
 */
function updateAdminFilterDisplay() {
    const filterDisplayText = document.getElementById('filter-display-text');
    
    if (!filterDisplayText) {
        return;
    }

    let displayText = '';
    
    if (window.TeacherDashboard && window.TeacherDashboard.filters) {
        const filters = window.TeacherDashboard.filters;
        
        if (filters.school) {
            displayText += filters.school;
            if (filters.grade) {
                displayText += ` ${filters.grade}학년`;
                if (filters.class) {
                    displayText += ` ${filters.class}반`;
                }
            }
            displayText += ' 고민 구역';
        }
    }
    
    // 빈 필터인 경우 기본 텍스트
    if (!displayText) {
        displayText = '전체 학교 고민 구역';
    }
    
    // 관측 중 표시 업데이트 (헤더에 있는 요소)
    filterDisplayText.innerHTML = `<span style="color: #1976d2; font-size: 14px; margin-right: 6px;">🗺️</span><span style="color: #1976d2;">관측 중: ${displayText}</span>`;
}

/**
 * 관리자 직접 접근 모드에서 필터 표시 업데이트
 */
function updateAdminDirectFilterDisplay() {
    const filterDisplayText = document.getElementById('admin-direct-filter-text');
    
    if (!filterDisplayText) {
        return;
    }

    const schoolSelector = document.getElementById('schoolSelector');
    const gradeSelector = document.getElementById('gradeSelector');
    const classSelector = document.getElementById('classSelector');

    let displayText = '';
    
    if (schoolSelector && schoolSelector.value) {
        displayText += schoolSelector.value;
        
        if (gradeSelector && gradeSelector.value) {
            displayText += ` ${gradeSelector.value}학년`;
            
            if (classSelector && classSelector.value) {
                displayText += ` ${classSelector.value}반`;
            }
        }
        displayText += ' 고민 구역';
    } else {
        displayText = '전체 학교 고민 구역';
    }
    
    filterDisplayText.innerHTML = `<span style="color: #1976d2; font-size: 14px; margin-right: 6px;">🗺️</span><span style="color: #1976d2;">관측 중: ${displayText}</span>`;
}

/**
 * 학생용 고민게시판 뷰 초기화
 */
async function initWorryView() {
    console.log('🔧 initWorryView 시작');
    
    window.fromTeacherDashboard = false;

    // 🔧 무한 루프 방지: 이미 초기화 중이면 리턴
    if (window.worryInitializing) {
        console.log('🔧 고민망원경 이미 초기화 중, 대기');
        return;
    }
    
    window.worryInitializing = true;

    try {
        // 🔧 추가: 모듈이 올바르게 초기화되었는지 확인하고 필요시 재초기화
        if (!isInitialized) {
            console.log('🔧 worry 모듈 기본 초기화');
            // 기본 초기화만 수행 (showWorryBoard 호출 없이)
            isInitialized = true;
            db = window.db;
            auth = window.auth;
        }

        let userData = null;

        // 🔧 수정: 사용자 정보 가져오기 순서 개선
        if (window.AppState && window.AppState.currentUser) {
            userData = window.AppState.currentUser;
            currentUser = userData;
            console.log('🔍 AppState에서 사용자 정보 가져옴:', userData);
        } else if (currentUser) {
            userData = currentUser;
            console.log('🔍 기존 currentUser 사용:', userData);
        } else {
            // localStorage에서 시도
            try {
                const savedUser = localStorage.getItem('currentUser');
                if (savedUser) {
                    userData = JSON.parse(savedUser);
                    currentUser = userData;
                    console.log('🔍 localStorage에서 사용자 정보 복원:', userData);
                }
            } catch (error) {
                console.error('🔍 localStorage 접근 오류:', error);
            }
        }

        if (!userData) {
            alert("사용자 정보를 찾을 수 없습니다. 다시 로그인해주세요.");
            window.showScreen('login-screen');
            return;
        }

        // 🔧 수정: 학생 권한 체크 로직 개선 - 더 엄격하고 명확한 조건
        const hasStudentInfo = userData.school && userData.grade && userData.class && userData.number;
        const isNotTeacher = userData.isTeacher !== true; // undefined 또는 false
        const isNotAdmin = userData.isAdmin !== true; // undefined 또는 false
        const isStudent = hasStudentInfo && isNotTeacher && isNotAdmin;

        console.log('🔍 학생 권한 체크 (개선된 로직):', {
            userData: userData,
            hasStudentInfo: hasStudentInfo,
            isNotTeacher: isNotTeacher,
            isNotAdmin: isNotAdmin,
            isStudent: isStudent,
            '실제 isAdmin 값': userData?.isAdmin,
            '실제 isTeacher 값': userData?.isTeacher,
            'school': userData?.school,
            'grade': userData?.grade,
            'class': userData?.class,
            'number': userData?.number
        });

        // 🔄 학생이 아닌 경우에만 최신 정보 확인 (한 번만)
        if (!isStudent) {
            console.log('🔄 학생이 아닌 것으로 판단됨, 최신 정보 확인 중...');
            
            try {
                // 최신 사용자 정보 가져오기 시도
                const refreshedUserData = await refreshUserInfo(userData);
                if (refreshedUserData) {
                    console.log('🔄 최신 사용자 정보 가져옴:', refreshedUserData);
                    
                    // 재검증 - 더 엄격한 조건
                    const refreshedHasStudentInfo = refreshedUserData.school && refreshedUserData.grade && refreshedUserData.class && refreshedUserData.number;
                    const refreshedIsNotTeacher = refreshedUserData.isTeacher !== true;
                    const refreshedIsNotAdmin = refreshedUserData.isAdmin !== true;
                    const isStudentAfterRefresh = refreshedHasStudentInfo && refreshedIsNotTeacher && refreshedIsNotAdmin;
                    
                    console.log('🔍 최신 정보로 학생 권한 재체크:', {
                        isStudentAfterRefresh: isStudentAfterRefresh,
                        hasStudentInfo: refreshedHasStudentInfo,
                        isNotTeacher: refreshedIsNotTeacher,
                        isNotAdmin: refreshedIsNotAdmin,
                        '실제 isAdmin 값': refreshedUserData?.isAdmin,
                        '실제 isTeacher 값': refreshedUserData?.isTeacher
                    });
                    
                    if (isStudentAfterRefresh) {
                        console.log('✅ 최신 정보로 학생 권한 확인됨');
                        userData = refreshedUserData;
                        currentUser = refreshedUserData;
                        currentUserData = refreshedUserData;
                        
                        // 전역 상태도 업데이트
                        if (window.AppState) {
                            window.AppState.currentUser = refreshedUserData;
                            window.AppState.isTeacher = false;
                            window.AppState.isAdmin = false;
                            window.AppState.userType = 'student';
                        }
                        
                        // 학생 모드로 고민게시판 초기화
                        await showWorryBoard(false, refreshedUserData);
                        console.log('🔧 고민게시판 초기화 완료 (최신 정보)');
                        return;
                    } else {
                        console.log('❌ 최신 정보로도 학생 권한 확인 실패');
                    }
                }
            } catch (error) {
                console.error('🔄 최신 정보 조회 오류:', error);
            }
            
            console.log('❌ 학생 권한 없음 - 로그인 화면으로 이동');
            alert("학생만 이용할 수 있습니다. 다시 로그인해주세요.");
            window.showScreen('login-screen');
            return;
        }

        console.log('✅ 학생 권한 확인됨 - 고민게시판 초기화');

        // 🔧 추가: 전역 상태 확실하게 설정
        if (window.AppState) {
            window.AppState.currentUser = userData;
            window.AppState.isTeacher = false;
            window.AppState.isAdmin = false;
            window.AppState.userType = 'student';
        }

        // 학생 모드로 고민게시판 초기화
        await showWorryBoard(false, userData);
        console.log('🔧 고민게시판 초기화 완료');
        
    } catch (error) {
        console.error('🔧 고민게시판 초기화 오류:', error);
        alert('고민게시판을 불러오는 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        // 🔧 초기화 완료 표시 (항상 실행)
        window.worryInitializing = false;
        console.log('🔧 initWorryView 완료, 플래그 해제');
    }
}

// 이벤트 리스너 설정
function setupWorryEventListeners() {
    // 검색 버튼
    const searchBtn = document.getElementById('search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', searchPosts);
    }

    // 검색 초기화 버튼
    const resetSearchBtn = document.getElementById('reset-search-btn');
    if (resetSearchBtn) {
        resetSearchBtn.addEventListener('click', resetSearch);
    }

    // 글쓰기 버튼
    const writePostBtn = document.getElementById('write-post-btn');
    if (writePostBtn) {
        writePostBtn.addEventListener('click', openWriteModal);
    }

    // 돌아가기 버튼
    const worryBackBtn = document.getElementById('worry-back-btn');
    if (worryBackBtn) {
        // 기존 이벤트 리스너 제거하고 새 요소로 대체
        const newBackBtn = worryBackBtn.cloneNode(true);
        worryBackBtn.parentNode.replaceChild(newBackBtn, worryBackBtn);

        newBackBtn.addEventListener('click', function() {
            console.log('🔙 고민망원경 백 버튼 클릭');
            
            // 중복 호출 방지 플래그 설정
            window.isScreenTransitioning = true;
            
            // 부드러운 화면 전환을 위해 즉시 화면만 변경
            const allScreens = document.querySelectorAll('.screen, .module-screen');
            allScreens.forEach(screen => {
                screen.classList.add('hidden');
                screen.style.display = 'none';
            });

            const dashboardScreen = document.getElementById('student-dashboard');
            if (dashboardScreen) {
                dashboardScreen.classList.remove('hidden');
                dashboardScreen.style.display = 'block';
            }

            // AppState 업데이트
            AppState.previousScreen = AppState.currentScreen;
            AppState.currentScreen = 'student-dashboard';
            
            // 스크롤 위치 초기화
            window.scrollTo({ top: 0, behavior: 'auto' });
            
            // 태블릿 최적화 클래스 추가
            document.body.classList.add('student-dashboard-active');
            
            console.log('🔙 고민망원경에서 학생 대시보드로 화면 전환 완료');
            
            // 화면 전환 완료 후 플래그 해제
            setTimeout(() => {
                window.isScreenTransitioning = false;
            }, 100);
        });
    }
}

// 감정 태그로 게시글 필터링
async function filterByEmotionTag(tagId) {
    const activeUser = getCurrentActiveUser();
    if (!activeUser) {
        return;
    }
    
    // 🔥 권한별 처리
    const isRealAdmin = activeUser.isAdmin === true && activeUser.id === 'admin';
    const isRealTeacher = activeUser.isTeacher === true && !activeUser.isAdmin;
    const isStudent = !activeUser.isAdmin && !activeUser.isTeacher;
    
    const isTeacherMode = isRealTeacher || isRealAdmin;
    const customContainer = isTeacherMode ? document.querySelector('#teacher-posts-container') : null;

    if (tagId === 'all') {
        currentEmotionTag = null;
        await loadPosts(isTeacherMode, activeUser, 1, currentSearchParams, null, customContainer);
    } else {
        currentEmotionTag = tagId;
        await loadPosts(isTeacherMode, activeUser, 1, currentSearchParams, tagId, customContainer);
    }
    

}

/**
 * 검색 실행
 */
async function searchPosts() {
    const searchTypeEl = document.getElementById('search-type');
    const searchInputEl = document.getElementById('search-input');
    
    if (!searchTypeEl || !searchInputEl) {
        return;
    }
    
    const searchType = searchTypeEl.value;
    const searchText = searchInputEl.value.trim();

    if (!searchText) {
        alert('검색어를 입력해주세요.');
        return;
    }

    const activeUser = getCurrentActiveUser();
    if (!activeUser) {
        return;
    }

    // 🔥 권한별 처리
    const isRealAdmin = activeUser.isAdmin === true && activeUser.id === 'admin';
    const isRealTeacher = activeUser.isTeacher === true && !activeUser.isAdmin;
    const isTeacherMode = isRealTeacher || isRealAdmin;
    const customContainer = isTeacherMode ? document.querySelector('#teacher-posts-container') : null;

    await loadPosts(isTeacherMode, activeUser, 1, {
        searchType,
        searchText
    }, null, customContainer);
    

}

/**
 * 검색 초기화
 */
async function resetSearch() {
    const searchInputEl = document.getElementById('search-input');
    if (searchInputEl) {
        searchInputEl.value = '';
    }

    // 감정 태그 버튼 초기화
    document.querySelectorAll('.emotion-tag-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tag === 'all') {
            btn.classList.add('active');
        }
    });

    currentSearchParams = null;
    currentEmotionTag = null;

    const activeUser = getCurrentActiveUser();
    if (!activeUser) {
        return;
    }

    // 🔥 권한별 처리
    const isRealAdmin = activeUser.isAdmin === true && activeUser.id === 'admin';
    const isRealTeacher = activeUser.isTeacher === true && !activeUser.isAdmin;
    const isTeacherMode = isRealTeacher || isRealAdmin;
    const customContainer = isTeacherMode ? document.querySelector('#teacher-posts-container') : null;

    await loadPosts(isTeacherMode, activeUser, 1, null, null, customContainer);
    

}

/**
 * 게시판 재로드
 */
async function reloadWorryBoard(isTeacher, userData) {
    if (!userData) {
        userData = getCurrentActiveUser();
    }
    
    if (!userData) {
        return;
    }
    
    await loadPosts(isTeacher, userData, 1);
}

// 🔥 게시글 목록 로드 - 권한별 엄격 제어 + 관리자 필터 연동 (수정됨)
async function loadPosts(isTeacher, userData, page = 1, searchParams = null, emotionTagId = null, customContainer = null) {

    
    let boardBody, paginationDiv;

    if (customContainer) {
        // 교사용
        boardBody = customContainer;
        paginationDiv = document.getElementById('teacher-pagination');
    } else {
        // 학생용
        boardBody = document.getElementById('posts-container');
        paginationDiv = document.getElementById('pagination');
    }

    if (!boardBody) {
        console.error('게시글 컨테이너를 찾을 수 없습니다.');
        return;
    }

    // 사용자 정보 확인 및 최신화
    if (!userData) {
        if (!ensureUserInfo()) {
            return;
        }
        userData = currentUser;
    }
    
    // 🔥 권한별 사용자 정보 검증 강화 (관리자 ID 조건 완화)
    const isRealAdmin = userData && 
                       (userData.role === 'admin' || userData.isAdmin === true);
    
    const isRealTeacher = userData && 
                         userData.isTeacher === true && 
                         !userData.isAdmin &&
                         userData.school && 
                         userData.grade && 
                         userData.class;
    
    const isStudent = userData && 
                     !userData.isAdmin && 
                     !userData.isTeacher && 
                     userData.school && 
                     userData.grade && 
                     userData.class;



    // 🔄 학생인 경우 최신 사용자 정보 가져오기 (학교명 변경 대응)
    if (isStudent && userData) {
        userData = await refreshUserInfo(userData);
        
        // 업데이트된 정보로 전역 변수도 갱신
        currentUserData = userData;
        currentUser = userData;
    }

    // 🔥 권한별 접근 제어
    if (!isRealAdmin && !isRealTeacher && !isStudent) {
        const colSpan = customContainer ? 6 : 5;
        boardBody.innerHTML = `<tr><td colspan="${colSpan}" class="text-center">사용자 권한을 확인할 수 없습니다.</td></tr>`;
        return;
    }

    // 🔥 학생/교사는 본인 반 정보 필수
    if ((isStudent || isRealTeacher) && (!userData.school || !userData.grade || !userData.class)) {
        const colSpan = customContainer ? 6 : 5;
        boardBody.innerHTML = `<tr><td colspan="${colSpan}" class="text-center">반 정보가 불완전하여 게시글을 불러올 수 없습니다.</td></tr>`;
        return;
    }

    // 전역 변수에 상태 저장
    currentUserData = userData;
    currentIsTeacher = isTeacher;
    currentPage = page;
    currentSearchParams = searchParams;
    currentEmotionTag = emotionTagId;

    const colSpan = (isRealTeacher || isRealAdmin) ? 6 : 5;
    const postsPerPage = 10;
    const postsRef = collection(window.db, "worryPosts");

    try {
        let q = postsRef;
        let constraints = [];

        // 🔥 필터링 조건 설정 - 권한별 엄격 구분 + 관리자 필터 연동 (수정됨)
        if (isRealAdmin) {
            // 관리자 모드 필터 처리
            let adminFilters = null;
            
            // 1순위: TeacherDashboard.filters (대시보드에서 설정한 필터)
            if (window.TeacherDashboard && window.TeacherDashboard.filters) {
                adminFilters = window.TeacherDashboard.filters;
                
                // 빈 문자열을 null로 변환
                if (adminFilters.school === '') adminFilters.school = null;
                if (adminFilters.grade === '') adminFilters.grade = null;
                if (adminFilters.class === '') adminFilters.class = null;
            }
            // 2순위: 직접 모듈 접근 시 선택기 값
            else if (!customContainer) {
                const selectedSchool = document.getElementById('schoolSelector')?.value;
                const selectedGrade = document.getElementById('gradeSelector')?.value;
                const selectedClass = document.getElementById('classSelector')?.value;
                
                adminFilters = {
                    school: selectedSchool || null,
                    grade: selectedGrade || null,
                    class: selectedClass || null
                };
            }
            
            // 필터 적용 (문자열로 변환)
            if (adminFilters) {
                if (adminFilters.school) {
                    constraints.push(where("school", "==", adminFilters.school));
                }
                if (adminFilters.grade) {
                    constraints.push(where("grade", "==", String(adminFilters.grade)));
                }
                if (adminFilters.class) {
                    constraints.push(where("class", "==", String(adminFilters.class)));
                }
                
                // 필터 표시 업데이트
                setTimeout(() => updateAdminFilterDisplay(), 100);
            }
        } else if (isRealTeacher) {
            // 담당교사: 무조건 자신의 담당 반으로만 제한 (문자열로 변환)
            constraints.push(where("school", "==", userData.school));
            constraints.push(where("grade", "==", String(userData.grade)));
            constraints.push(where("class", "==", String(userData.class)));
        } else if (isStudent) {
            // 🔥 학생: 무조건 자신의 반으로만 제한 (절대 변경 불가, 문자열로 변환)
            constraints.push(where("school", "==", userData.school));
            constraints.push(where("grade", "==", String(userData.grade)));
            constraints.push(where("class", "==", String(userData.class)));
        } else {
            // 🔥 잘못된 권한 조합: 접근 차단
            constraints.push(where("school", "==", "INVALID_ACCESS_BLOCKED"));
        }

        // 쿼리 적용
        if (constraints.length > 0) {
            q = query(postsRef, ...constraints);
        }

        // Firestore 쿼리 실행
        const querySnapshot = await getDocs(q);
        
        let posts = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // 검색 필터링
        if (searchParams && searchParams.searchText) {
            const searchText = searchParams.searchText.toLowerCase();
            const beforeSearchCount = posts.length;
            posts = posts.filter(post => {
                switch(searchParams.searchType) {
                    case 'title':
                        return post.title && post.title.toLowerCase().includes(searchText);
                    case 'content':
                        return post.content && post.content.toLowerCase().includes(searchText);
                    case 'author':
                        return (isRealTeacher || isRealAdmin) && post.authorName && post.authorName.toLowerCase().includes(searchText);
                    default:
                        return false;
                }
            });

        }

        // 감정 태그 필터링
        if (emotionTagId && emotionTagId !== 'all') {
            const beforeEmotionCount = posts.length;
            posts = posts.filter(post => post.emotionTagId === emotionTagId);

        }

        // 정렬: 해결된 글은 아래로, 날짜순 최신이 위로
        posts.sort((a, b) => {
            if (a.solved !== b.solved) {
                return a.solved ? 1 : -1;
            }
            const dateA = new Date(a.dateTime || a.date);
            const dateB = new Date(b.dateTime || b.date);
            return dateB - dateA;
        });

        const totalPosts = posts.length;
        const calculatedTotalPages = Math.ceil(totalPosts / postsPerPage);
        totalPages = calculatedTotalPages;
        const start = (page - 1) * postsPerPage;
        const paginatedPosts = posts.slice(start, start + postsPerPage);



        // 결과 표시
        displayPosts(paginatedPosts, totalPosts, start, userData, colSpan, boardBody);

        // 페이지네이션 표시
        const paginationId = customContainer ? 'teacher-pagination' : 'pagination';
        displayPagination(page, calculatedTotalPages, paginationId, customContainer);

    } catch (error) {

        boardBody.innerHTML = `<tr><td colspan="${colSpan}" class="text-center">게시글을 불러오는 중 오류가 발생했습니다.<br>오류: ${error.message}</td></tr>`;
    }
}

// 🔥 게시글 목록 표시 함수 - 권한별 작성자 표시 강화
function displayPosts(posts, totalPosts, start, userData, colSpan, customBoardBody = null) {
    const boardBody = customBoardBody || document.getElementById('posts-container');

    if (!boardBody) {
        console.error('게시글 컨테이너를 찾을 수 없습니다.');
        return;
    }

    if (posts.length === 0) {
        boardBody.innerHTML = `
            <tr>
                <td colspan="${colSpan}" class="no-posts">
                    <div class="no-posts-message">
                        <div class="no-posts-icon">📭</div>
                        <p>해당하는 고민 글이 없어요!</p>
                        <p>첫 번째 고민을 작성해보는 건 어떨까요?</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    boardBody.innerHTML = '';

    // 🔥 권한 확인 (관리자 ID 조건 완화)
    const isRealAdmin = userData && (userData.role === 'admin' || userData.isAdmin === true);
    const isRealTeacher = userData && userData.isTeacher === true && !userData.isAdmin;
    const isStudent = userData && !userData.isAdmin && !userData.isTeacher;

    posts.forEach((post, index) => {
        const commentCount = post.comments ? post.comments.length : 0;
        const postNumber = totalPosts - (start + index);
        const solvedBadge = post.solved ? '<span class="solved-badge">해결완료</span>' : '';
        
        // 🔥 글 소유권 판별 로직 - userData를 우선 사용하여 안정적인 비교
        const activeUser = getCurrentActiveUser() || userData;
        const isMyPost = userData && userData.id && post.authorId &&
                         (userData.id.toString() === post.authorId.toString() ||
                          userData.id == post.authorId);
        

        
        // 🔥 작성자 표시 로직 - 권한별 엄격 구분
        let authorDisplay;
        if (post.isTeacherPost) {
            // 교사가 쓴 글은 모든 권한에서 "담임선생님"
            authorDisplay = '담임선생님';
        } else if (isRealAdmin || isRealTeacher) {
            // 🔥 관리자/교사: 학생 실명 표시 가능
            authorDisplay = post.authorName || '익명';
        } else if (isStudent) {
            // 🔥 학생: 본인 글만 "내 글", 나머지는 모두 "익명"
            if (isMyPost) {
                authorDisplay = '<span class="my-post-badge">내 글</span>';
            } else {
                authorDisplay = '익명';
            }
        } else {
            authorDisplay = '익명';
        }

        const emotionTag = getEmotionTagById(post.emotionTagId || 'worried');
        
        // "기타" 감정일 때 사용자 입력 감정 표시
        let emotionDisplayName = emotionTag.name;
        if (post.emotionTagId === 'other' && post.customEmotion) {
            emotionDisplayName = post.customEmotion;
        }
        
        const emotionTagHtml = `<span class="emotion-tag" style="background-color: ${emotionTag.color};">
            <span class="emotion-tag-icon">${emotionTag.icon}</span>
            <span class="emotion-tag-text">${emotionDisplayName}</span>
        </span>`;

        const totalReactions = (post.reactions ? 
            Object.values(post.reactions).reduce((sum, count) => sum + count, 0) : 0) + (post.likes || 0);

        const formattedDate = formatDateFriendly(post.date);

        const row = document.createElement('tr');
        row.className = post.solved ? 'solved-post' : '';

        if (isMyPost) {
            row.classList.add('my-post');
        }

        row.classList.add('post-row');
        row.dataset.postId = post.id;
        row.addEventListener('click', () => viewPost(post.id));

        // 🔥 컬럼 구성 - 권한별 다르게
        if (isRealAdmin || isRealTeacher) {
            // 관리자/교사: 작성자 컬럼 포함
            row.innerHTML = `
                <td class="text-center post-number">${postNumber}</td>
                <td class="text-center post-emotion">${emotionTagHtml}</td>
                <td class="post-title">
                    <div class="title-container">
                        <span class="post-title-text" title="${post.title}">${post.title}</span>
                        ${solvedBadge}
                        <span class="comment-count">${commentCount > 0 ? `💬 ${commentCount}` : ''}</span>
                    </div>
                </td>
                <td class="text-center post-author">${authorDisplay}</td>
                <td class="text-center post-date">${formattedDate}</td>
                <td class="text-center post-reactions">${totalReactions > 0 ? `❤️ ${totalReactions}` : '-'}</td>
            `;
        } else {
            // 학생: 작성자 컬럼 없음
            row.innerHTML = `
                <td class="text-center post-number">${postNumber}</td>
                <td class="text-center post-emotion">${emotionTagHtml}</td>
                <td class="post-title">
                    <div class="title-container">
                        <span class="post-title-text" title="${post.title}">${post.title}</span>
                        ${solvedBadge}
                        ${isMyPost ? '<span class="my-post-badge">내 글</span>' : ''}
                        <span class="comment-count">${commentCount > 0 ? `💬 ${commentCount}` : ''}</span>
                    </div>
                </td>
                <td class="text-center post-date">${formattedDate}</td>
                <td class="text-center post-reactions">${totalReactions > 0 ? `❤️ ${totalReactions}` : '-'}</td>
            `;
        }

        boardBody.appendChild(row);
    });
}

/**
 * 현재 활성화된 사용자 정보 가져오기 함수
 * 여러 소스에서 사용자 정보를 확인하여 가장 정확한 정보 반환
 */
function getCurrentActiveUser() {
    // 1순위: window.AppState.currentUser
    if (window.AppState && window.AppState.currentUser && window.AppState.currentUser.id) {
        return window.AppState.currentUser;
    }
    
    // 2순위: 모듈 전역 변수 currentUser
    if (currentUser && currentUser.id) {
        return currentUser;
    }
    
    // 3순위: localStorage
    try {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            const parsedUser = JSON.parse(savedUser);
            if (parsedUser && parsedUser.id) {
                return parsedUser;
            }
        }
    } catch (err) {
        // localStorage 접근 오류는 조용히 처리
    }
    
    return null;
}

// 감정 태그 ID로 태그 정보 가져오기 (기존 태그 호환성 포함)
function getEmotionTagById(tagId) {
    // 현재 감정 태그에서 찾기
    let tag = emotionTags.find(t => t.id === tagId);
    
    // 기존 감정 태그 호환성 처리
    if (!tag) {
        const legacyTags = {
            'happy': { id: 'happy', name: '기쁨', icon: '😊', color: '#FFD700' },
            'excited': { id: 'excited', name: '설렘', icon: '😃', color: '#00CED1' },
            'annoyed': { id: 'annoyed', name: '짜증', icon: '😤', color: '#8B0000' },
            'embarrassed': { id: 'embarrassed', name: '당황', icon: '😳', color: '#FF69B4' },
            'stressed': { id: 'stressed', name: '스트레스', icon: '😩', color: '#B22222' },
            'confused': { id: 'confused', name: '혼란', icon: '😕', color: '#CD853F' }
        };
        tag = legacyTags[tagId];
    }
    
    // 그래도 없으면 기본값 반환 (걱정)
    return tag || emotionTags[0];
}

// 페이지네이션 표시 함수
function displayPagination(currentPageNum, totalPagesNum, paginationId = 'pagination', isTeacherMode = false) {
    const paginationDiv = document.getElementById(paginationId);
    if (!paginationDiv) {
        return;
    }

    paginationDiv.innerHTML = '';
    paginationDiv.className = 'pagination';

    if (totalPagesNum <= 1) {
        return;
    }

    // 이전 페이지 버튼
    if (currentPageNum > 1) {
        const prevLink = document.createElement('button');
        prevLink.className = 'pagination-btn prev-btn';
        prevLink.innerHTML = '<i class="bx bx-chevron-left"></i> 이전';
        prevLink.onclick = () => {
            if (isTeacherMode) {
                loadPosts(currentIsTeacher, currentUserData, currentPageNum - 1, currentSearchParams, currentEmotionTag, document.getElementById('teacher-posts-container'));
            } else {
                loadPosts(currentIsTeacher, currentUserData, currentPageNum - 1, currentSearchParams, currentEmotionTag);
            }
        };
        paginationDiv.appendChild(prevLink);
    }

    // 페이지 번호 버튼들
    const startPage = Math.max(1, currentPageNum - 2);
    const endPage = Math.min(totalPagesNum, startPage + 4);

    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `pagination-btn page-number-btn ${i === currentPageNum ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.onclick = () => {
            if (i !== currentPageNum) {
                if (isTeacherMode) {
                    loadPosts(currentIsTeacher, currentUserData, i, currentSearchParams, currentEmotionTag, document.getElementById('teacher-posts-container'));
                } else {
                    loadPosts(currentIsTeacher, currentUserData, i, currentSearchParams, currentEmotionTag);
                }
            }
        };
        paginationDiv.appendChild(pageBtn);
    }

    // 페이지 정보
    const pageInfo = document.createElement('div');
    pageInfo.className = 'page-info';
    pageInfo.textContent = `${currentPageNum} / ${totalPagesNum} 페이지`;
    paginationDiv.appendChild(pageInfo);

    // 다음 페이지 버튼
    if (currentPageNum < totalPagesNum) {
        const nextLink = document.createElement('button');
        nextLink.className = 'pagination-btn next-btn';
        nextLink.innerHTML = '다음 <i class="bx bx-chevron-right"></i>';
        nextLink.onclick = () => {
            if (isTeacherMode) {
                loadPosts(currentIsTeacher, currentUserData, currentPageNum + 1, currentSearchParams, currentEmotionTag, document.getElementById('teacher-posts-container'));
            } else {
                loadPosts(currentIsTeacher, currentUserData, currentPageNum + 1, currentSearchParams, currentEmotionTag);
            }
        };
        paginationDiv.appendChild(nextLink);
    }
}

// 글쓰기 모달 창 열기
function openWriteModal() {
    if (!ensureUserInfo()) {
        return;
    }

    hideAllWorryScreens();
    document.getElementById('worry-write').classList.remove('hidden');
    
    // 고민글쓰기 화면에서는 하단의 돌아가기 버튼 숨기기
    const moduleFooter = document.getElementById('worry-module-footer');
    if (moduleFooter) {
        moduleFooter.style.display = 'none';
    }
    
    const writeDiv = document.getElementById('worry-write');
    writeDiv.innerHTML = `
        <div class="write-post-container">
            <h2><i class='bx bx-pencil'></i> 고민 나누기</h2>
            <p class="write-description">마음이 무거운 고민을 친구들과 나누어보세요. 혼자 끙끙 앓지 말고 함께 해결해요!</p>
            
            <form id="worry-form" class="worry-form">
                <div class="form-group">
                    <label for="post-title">제목 <span class="required">*</span></label>
                    <input type="text" id="post-title" placeholder="고민의 제목을 간단히 적어주세요" maxlength="100" required>
                </div>

                <div class="form-group">
                    <label for="emotion-tag">지금 기분은 어떤가요? <span class="required">*</span></label>
                    <div class="emotion-tag-selector">
                        ${emotionTags.map(tag => `
                            <button type="button" class="emotion-select-btn" data-tag="${tag.id}" style="--tag-color: ${tag.color}">
                                <span class="emotion-icon">${tag.icon}</span>
                                <span class="emotion-name">${tag.name}</span>
                            </button>
                        `).join('')}
                    </div>
                    <div id="custom-emotion-container" class="custom-emotion-container hidden">
                        <input type="text" id="custom-emotion" placeholder="어떤 기분인지 직접 적어주세요" maxlength="20">
                    </div>
                </div>

                <div class="form-group">
                    <label for="post-content">고민 내용 <span class="required">*</span></label>
                    <textarea id="post-content" placeholder="어떤 고민이 있나요? 친구들이 도움을 줄 수 있도록 자세히 적어주세요." rows="8" required></textarea>
                </div>

                <div class="form-actions">
                    <button type="button" id="cancel-write" class="btn btn-secondary">
                        <i class='bx bx-x'></i> 취소
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class='bx bx-send'></i> 게시하기
                    </button>
                </div>
            </form>
        </div>
    `;

    // 감정 태그 선택 이벤트
    document.querySelectorAll('.emotion-select-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.emotion-select-btn').forEach(b => b.classList.remove('selected'));
            this.classList.add('selected');
            
            const customContainer = document.getElementById('custom-emotion-container');
            if (this.dataset.tag === 'other') {
                customContainer.classList.remove('hidden');
            } else {
                customContainer.classList.add('hidden');
            }
        });
    });

    // 폼 제출 이벤트
    document.getElementById('worry-form').addEventListener('submit', function(e) {
        e.preventDefault();
        submitPost();
    });

    // 취소 버튼 이벤트
    document.getElementById('cancel-write').addEventListener('click', closeWriteModal);
}

/**
 * 글쓰기 모달 닫기
 */
function closeWriteModal() {
    hideAllWorryScreens();
    document.getElementById('worry-list').classList.remove('hidden');
    
    // 고민글쓰기 화면을 닫을 때 하단의 돌아가기 버튼 다시 표시
    const moduleFooter = document.getElementById('worry-module-footer');
    if (moduleFooter) {
        moduleFooter.style.display = 'block';
    }
}

/**
 * 게시글 제출
 */
async function submitPost() {
    if (!ensureUserInfo()) {
        return;
    }

    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();
    const selectedEmotion = document.querySelector('.emotion-select-btn.selected');
    
    if (!title || !content || !selectedEmotion) {
        alert('모든 필수 항목을 입력해주세요.');
        return;
    }

    const emotionTagId = selectedEmotion.dataset.tag;
    const customEmotion = emotionTagId === 'other' ? 
        document.getElementById('custom-emotion').value.trim() : '';

    if (emotionTagId === 'other' && !customEmotion) {
        alert('기타 감정을 선택하셨습니다. 감정을 직접 입력해주세요.');
        return;
    }

    try {
        const currentDateTime = getCurrentDateTime();
        
        // 현재 활성 사용자 정보 가져오기
        const activeUser = getCurrentActiveUser();
        if (!activeUser) {
            alert('사용자 정보를 확인할 수 없습니다. 다시 로그인해주세요.');
            return;
        }

        const postData = {
            title: title,
            content: content,
            emotionTagId: emotionTagId,
            customEmotion: customEmotion,
            authorName: activeUser.name || '익명',
            studentName: activeUser.name || '익명',
            authorId: String(activeUser.id), // 문자열로 명시적 변환
            date: getCurrentDate(),
            dateTime: currentDateTime,
            likes: 0,
            reactions: {},
            comments: [],
            school: activeUser.school || '',
            grade: activeUser.grade || '',
            class: activeUser.class || '',
            isTeacherPost: activeUser.isTeacher || false,
            solved: false
        };

        console.log('게시글 등록 데이터:', postData);

        const docRef = await addDoc(collection(window.db, "worryPosts"), postData);
        console.log('게시글 등록 완료:', docRef.id);

        closeWriteModal();
        alert('게시글이 성공적으로 등록되었습니다.');
        await loadPosts(activeUser.isTeacher || false, activeUser, 1);

    } catch (error) {
        console.error("게시글 등록 오류:", error);
        alert('게시글 등록 중 오류가 발생했습니다: ' + error.message);
    }
}

/**
 * 게시글 상세보기
 */
async function viewPost(postId) {
    if (!ensureUserInfo()) {
        return;
    }

    const postRef = doc(window.db, "worryPosts", postId);
    const postSnap = await getDoc(postRef);

    if (postSnap.exists()) {
        // 게시글 상세보기 시작 전에 스크롤을 맨 위로 이동
        window.scrollTo({ top: 0, behavior: 'auto' });
        
        hideAllWorryScreens();

        const post = postSnap.data();
        
        // 현재 활성 사용자 정보 가져오기 - currentUser 폴백으로 안정성 강화
        const activeUser = getCurrentActiveUser() || currentUser;
        const isAuthor = activeUser && activeUser.id && post.authorId &&
                        (activeUser.id.toString() === post.authorId.toString() ||
                         activeUser.id == post.authorId);
        
        console.log('게시글 상세보기 권한 체크:', {
            postId,
            activeUserId: activeUser?.id,
            postAuthorId: post.authorId,
            isAuthor
        });
        
        // 🔥 권한 확인 로직 강화
        const isRealAdmin = activeUser && activeUser.isAdmin === true && activeUser.id === 'admin';
        const isRealTeacher = activeUser && activeUser.isTeacher === true && !activeUser.isAdmin;
        const isStudent = activeUser && !activeUser.isAdmin && !activeUser.isTeacher;
        
        // 담당 교사인지 확인: 같은 학교, 학년, 반의 교사
        const isTeacherOfClass = isRealTeacher && 
                                activeUser.school === post.school && 
                                activeUser.grade === post.grade && 
                                activeUser.class === post.class;

        // 수정/삭제 권한 확인: 본인 글이거나 담당 교사이거나 관리자인 경우
        const canEditDelete = isAuthor || isTeacherOfClass || isRealAdmin;
        


        // 감정 태그 가져오기
        const emotionTag = getEmotionTagById(post.emotionTagId || 'worried');
        
        // "기타" 감정일 때 사용자 입력 감정을 표시
        let emotionDisplayName = emotionTag.name;
        if (post.emotionTagId === 'other' && post.customEmotion) {
            emotionDisplayName = post.customEmotion;
        }

        // 🔥 작성자 표시 방식 - 권한별 엄격 구분
        let authorDisplay;
        if (post.isTeacherPost) {
            authorDisplay = '담임선생님';
        } else if (isRealTeacher || isRealAdmin) {
            // 교사/관리자는 학생 실명 볼 수 있음
            authorDisplay = post.authorName;
        } else if (isStudent) {
            // 🔥 학생: 본인 글만 "내 글", 나머지는 모두 "익명"
            if (isAuthor) {
                authorDisplay = '내 글';
            } else {
                authorDisplay = '익명';
            }
        } else {
            authorDisplay = '익명';
        }

        // 감정 반응 HTML 생성
        let reactionsHtml = '';
        emotionReactions.forEach(reaction => {
            const count = post.reactions?.[reaction.id] || 0;
            reactionsHtml += `
                <button onclick="addReaction('${postId}', '${reaction.id}')" 
                    class="reaction-btn ${post.userReactions?.[activeUser?.id]?.includes(reaction.id) ? 'active' : ''}">
                    ${reaction.icon} ${reaction.name} <span class="reaction-count">${count}</span>
                </button>
            `;
        });

        const viewDiv = document.getElementById('worry-view');
        viewDiv.innerHTML = `
            <div class="post-view-container">
                <div class="post-info-container">
                    <div class="post-title-area">
                        <span class="emotion-tag large" style="background-color: ${emotionTag.color};">
                            ${emotionTag.icon} ${emotionDisplayName}
                        </span>
                        <h2 class="post-title">${post.title} ${post.solved ? '<span class="solved-badge">해결완료</span>' : ''}</h2>
                    </div>
                    <div class="post-meta">
                        <span class="post-author">${authorDisplay}</span>
                        <span class="post-date">${formatDateFriendly(post.date)}</span>
                    </div>
                </div>

                <div class="post-content-box">
                    <div class="post-content">${post.content.replace(/\n/g, '<br>')}</div>
                </div>

                <div class="reactions-container">
                    ${reactionsHtml}
                </div>

                <div class="post-actions">
                    ${canEditDelete ? `<button id="edit-post" class="action-btn edit-btn"><i class='bx bx-edit'></i> 수정하기</button>` : ''}
                    ${canEditDelete ? `<button id="delete-post" class="action-btn delete-btn"><i class='bx bx-trash'></i> 삭제하기</button>` : ''}
                    ${isAuthor && !post.solved ? 
                        `<button id="solve-post" class="action-btn solve-btn"><i class='bx bx-check-circle'></i> 고민해결!</button>` : ''}
                </div>

                <div class="comments-section">
                    <h3><i class='bx bx-message-dots'></i> 친구들의 도움말</h3>
                    <div id="comments" class="comments-list"></div>
                    <div class="comment-input-wrapper">
                        <textarea id="commentInput" placeholder="친구에게 도움이 될 이야기나 해결 방법을 알려주세요."></textarea>
                        <button id="submit-comment" class="comment-btn"><i class='bx bx-send'></i> 댓글 등록</button>
                    </div>
                </div>

                <div class="post-navigation">
                    <button id="back-to-list" class="action-btn list-btn">
                        <i class='bx bx-arrow-back'></i> 목록으로 돌아가기
                    </button>
                </div>
            </div>
        `;

        // 게시글 조회 화면 표시
        viewDiv.classList.remove('hidden');

        // 화면 표시 후 한 번 더 스크롤 위치 확인 (DOM 렌더링 완료 후)
        requestAnimationFrame(() => {
            window.scrollTo({ top: 0, behavior: 'auto' });
        });

        // 게시글 상세 보기 화면에서는 하단의 돌아가기 버튼 숨기기
        const moduleFooter = document.getElementById('worry-module-footer');
        if (moduleFooter) {
            moduleFooter.style.display = 'none';
        }

        // 버튼 이벤트 리스너 추가
        const editPostBtn = document.getElementById('edit-post');
        if (editPostBtn) {
            editPostBtn.addEventListener('click', () => editPost(postId));
        }

        const deletePostBtn = document.getElementById('delete-post');
        if (deletePostBtn) {
            deletePostBtn.addEventListener('click', () => deletePost(postId));
        }

        const solvePostBtn = document.getElementById('solve-post');
        if (solvePostBtn) {
            solvePostBtn.addEventListener('click', () => markAsSolved(postId));
        }

        const backToListBtn = document.getElementById('back-to-list');
        if (backToListBtn) {
            backToListBtn.addEventListener('click', goBackToBoard);
        }

        const submitCommentBtn = document.getElementById('submit-comment');
        if (submitCommentBtn) {
            submitCommentBtn.addEventListener('click', () => addComment(postId));
        }

        // 댓글 입력 엔터키 이벤트 추가
        const commentInput = document.getElementById('commentInput');
        if (commentInput) {
            commentInput.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    addComment(postId);
                }
            });
        }

        await loadComments(postId);
    } else {
        alert("게시글을 찾을 수 없습니다.");
    }
}

// 게시글에 감정 반응 추가
async function addReaction(postId, reactionId) {
    // 사용자 정보 확인
    if (!ensureUserInfo()) {
        return;
    }

    try {
        const postRef = doc(window.db, "worryPosts", postId);
        const postSnap = await getDoc(postRef);

        if (!postSnap.exists()) {
            alert('게시글을 찾을 수 없습니다.');
            return;
        }

        const post = postSnap.data();
        const userReactions = post.userReactions || {};
        
        const activeUser = getCurrentActiveUser();
        if (!activeUser) {
            alert('사용자 정보를 확인할 수 없습니다.');
            return;
        }
        
        const userId = activeUser.id;

        // 현재 사용자가 이미 선택한 반응이 있는지 확인
        const currentUserReactions = userReactions[userId] || [];
        const alreadySelectedReaction = currentUserReactions.find(r => r === reactionId);

        let updatedUserReactions = { ...userReactions };
        let updatedReactions = { ...post.reactions } || {};

        if (alreadySelectedReaction) {
            // 이미 같은 반응을 선택했으면 해당 반응을 취소
            updatedUserReactions[userId] = [];
            updatedReactions[reactionId] = (updatedReactions[reactionId] || 1) - 1;
            if (updatedReactions[reactionId] <= 0) {
                delete updatedReactions[reactionId];
            }
        } else {
            // 기존에 다른 반응이 있었다면 제거
            if (currentUserReactions.length > 0) {
                currentUserReactions.forEach(oldReactionId => {
                    updatedReactions[oldReactionId] = (updatedReactions[oldReactionId] || 1) - 1;
                    if (updatedReactions[oldReactionId] <= 0) {
                        delete updatedReactions[oldReactionId];
                    }
                });
            }

            // 새로운 반응 추가
            updatedUserReactions[userId] = [reactionId];
            updatedReactions[reactionId] = (updatedReactions[reactionId] || 0) + 1;
        }

        // 업데이트
        await updateDoc(postRef, {
            reactions: updatedReactions,
            userReactions: updatedUserReactions
        });

        // 화면 새로고침
        viewPost(postId);

    } catch (error) {
        console.error("Error adding reaction:", error);
        alert('반응 추가 중 오류가 발생했습니다.');
    }
}

// 게시글 삭제 함수
async function deletePost(postId) {
    if (confirm('정말로 이 게시글을 삭제하시겠습니까?')) {
        try {
            await deleteDoc(doc(window.db, "worryPosts", postId));
            alert('게시글이 삭제되었습니다.');

            // 현재 사용자가 교사이고 교사 대시보드에서 온 경우
            const activeUser = getCurrentActiveUser();
            const isFromTeacherDashboard = window.fromTeacherDashboard || 
                                         (activeUser && activeUser.isTeacher && 
                                          document.getElementById('teacher-dashboard') && 
                                          !document.getElementById('teacher-dashboard').classList.contains('hidden'));

            if (isFromTeacherDashboard) {
                // 교사 대시보드로 돌아가기
                window.fromTeacherDashboard = false;
                if (typeof window.showScreen === 'function') {
                    window.showScreen('teacher-dashboard');

                    // 고민 게시판 탭 활성화 및 새로고침
                    setTimeout(() => {
                        const tabButton = document.querySelector('#teacher-dashboard .tab-btn[data-tab="worry-board"]');
                        if (tabButton) {
                            tabButton.click();
                        } else if (typeof window.showTeacherTab === 'function') {
                            window.showTeacherTab('worry-board');
                        }
                    }, 100);
                }
            } else {
                // 일반 학생 케이스 - 게시판 목록으로 돌아가고 새로고침
                document.getElementById('worry-view').classList.add('hidden');
                document.getElementById('worry-list').classList.remove('hidden');

                // 하단의 돌아가기 버튼 다시 표시
                const moduleFooter = document.getElementById('worry-module-footer');
                if (moduleFooter) {
                    moduleFooter.style.display = '';
                }

                // 게시글 목록 새로고침 - 명시적으로 호출
                await loadPosts(activeUser?.isTeacher || false, activeUser, 1);
            }

        } catch (error) {
            console.error("Error deleting post:", error);
            alert('게시글 삭제에 실패했습니다.');
        }
    }
}

// 🔥 게시글 수정 함수 - 제목, 감정, 내용 모두 수정 가능
async function editPost(postId) {
    const postRef = doc(window.db, "worryPosts", postId);
    const postSnap = await getDoc(postRef);
    const post = postSnap.data();

    // 기존 내용 가져오기
    const title = post.title;
    const content = post.content;
    const emotionTagId = post.emotionTagId || 'worried';
    const customEmotion = post.customEmotion || '';

    // 수정 폼을 전체 게시글 영역에 표시
    const postViewContainer = document.querySelector('.post-view-container');
    if (postViewContainer) {
        postViewContainer.innerHTML = `
            <div class="edit-post-full-container">
                <h2><i class='bx bx-edit'></i> 고민 글 수정하기</h2>
                <p class="edit-description">제목, 감정, 내용을 모두 수정할 수 있어요!</p>
                
                <form id="edit-worry-form" class="worry-form">
                    <div class="form-group">
                        <label for="edit-post-title">제목 <span class="required">*</span></label>
                        <input type="text" id="edit-post-title" value="${title}" placeholder="고민의 제목을 간단히 적어주세요" maxlength="100" required>
                    </div>

                    <div class="form-group">
                        <label for="edit-emotion-tag">지금 기분은 어떤가요? <span class="required">*</span></label>
                        <div class="emotion-tag-selector">
                            ${emotionTags.map(tag => `
                                <button type="button" class="emotion-select-btn ${tag.id === emotionTagId ? 'selected' : ''}" data-tag="${tag.id}" style="--tag-color: ${tag.color}">
                                    <span class="emotion-icon">${tag.icon}</span>
                                    <span class="emotion-name">${tag.name}</span>
                                </button>
                            `).join('')}
                        </div>
                        <div id="edit-custom-emotion-container" class="custom-emotion-container ${emotionTagId === 'other' ? '' : 'hidden'}">
                            <input type="text" id="edit-custom-emotion" value="${customEmotion}" placeholder="어떤 기분인지 직접 적어주세요" maxlength="20">
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="edit-post-content">고민 내용 <span class="required">*</span></label>
                        <textarea id="edit-post-content" placeholder="어떤 고민이 있나요? 친구들이 도움을 줄 수 있도록 자세히 적어주세요." rows="8" required>${content}</textarea>
                    </div>

                    <div class="form-actions">
                        <button type="button" onclick="cancelEdit('${postId}')" class="btn btn-secondary">
                            <i class='bx bx-x'></i> 취소
                        </button>
                        <button type="submit" class="btn btn-primary">
                            <i class='bx bx-save'></i> 수정 완료
                        </button>
                    </div>
                </form>
            </div>
        `;

        // 감정 태그 선택 이벤트 추가
        document.querySelectorAll('.emotion-select-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                document.querySelectorAll('.emotion-select-btn').forEach(b => b.classList.remove('selected'));
                this.classList.add('selected');
                
                const customContainer = document.getElementById('edit-custom-emotion-container');
                if (this.dataset.tag === 'other') {
                    customContainer.classList.remove('hidden');
                } else {
                    customContainer.classList.add('hidden');
                }
            });
        });

        // 폼 제출 이벤트 추가
        document.getElementById('edit-worry-form').addEventListener('submit', function(e) {
            e.preventDefault();
            saveEdit(postId);
        });
    }
}

// 🔥 수정내용 저장 함수 - 제목, 감정, 내용 모두 저장
async function saveEdit(postId) {
    const newTitle = document.getElementById('edit-post-title').value.trim();
    const newContent = document.getElementById('edit-post-content').value.trim();
    const selectedEmotion = document.querySelector('.emotion-select-btn.selected');
    
    if (!newTitle || !newContent || !selectedEmotion) {
        alert('제목, 감정, 내용을 모두 입력해주세요.');
        return;
    }

    const emotionTagId = selectedEmotion.dataset.tag;
    const customEmotion = emotionTagId === 'other' ? 
        document.getElementById('edit-custom-emotion').value.trim() : '';

    if (emotionTagId === 'other' && !customEmotion) {
        alert('기타 감정을 선택하셨습니다. 감정을 직접 입력해주세요.');
        return;
    }

    try {
        // 수정할 데이터 준비
        const updateData = {
            title: newTitle,
            content: newContent,
            emotionTagId: emotionTagId,
            customEmotion: customEmotion,
            editedDate: getCurrentDateTime() // 수정 날짜 추가
        };

        await updateDoc(doc(window.db, "worryPosts", postId), updateData);
        
        // 수정 완료 메시지와 함께 사용자에게 선택권 제공
        const userChoice = confirm('게시글이 성공적으로 수정되었습니다! 🎉\n\n확인을 누르면 게시판 목록으로 돌아갑니다.\n취소를 누르면 수정된 게시글을 확인할 수 있습니다.');
        
        if (userChoice) {
            // 게시판 목록으로 돌아가기 (자동 새로고침 포함)
            goBackToBoard();
        } else {
            // 수정된 게시글 상세보기로 이동
            viewPost(postId);
        }
    } catch (error) {
        console.error("Error updating post:", error);
        alert('게시글 수정에 실패했습니다: ' + error.message);
    }
}

// 수정 취소 함수
function cancelEdit(postId) {
    viewPost(postId);
}

// 게시글에 공감 표시 함수
async function likePost(postId) {
    // 사용자 정보 확인
    if (!ensureUserInfo()) {
        return;
    }

    const activeUser = getCurrentActiveUser();
    if (!activeUser) {
        alert('사용자 정보를 확인할 수 없습니다.');
        return;
    }

    const likeId = `${activeUser.id}_${postId}`;
    const likeRef = doc(window.db, "postLikes", likeId);
    const likeDoc = await getDoc(likeRef);

    if (likeDoc.exists()) {
        alert('이미 공감한 게시글입니다.');
        return;
    }

    try {
        const batch = writeBatch(window.db);

        // 공감 기록 저장
        batch.set(likeRef, {
            userId: activeUser.id,
            postId: postId,
            timestamp: getCurrentDateTime()
        });

        // 게시글 공감 수 증가
        const postRef = doc(window.db, "worryPosts", postId);
        batch.update(postRef, {
            likes: increment(1)
        });

        await batch.commit();

        // UI 업데이트
        const updatedPostSnap = await getDoc(postRef);
        const updatedPost = updatedPostSnap.data();
        const likeCountElement = document.getElementById('likeCount');
        if (likeCountElement) {
            likeCountElement.textContent = updatedPost.likes;
        }

        alert('공감을 표시했습니다.');

    } catch (error) {
        console.error("Error liking post:", error);
        alert('공감 처리 중 오류가 발생했습니다.');
    }
}

// 댓글 추가 함수
async function addComment(postId) {
    // 사용자 정보 확인
    if (!ensureUserInfo()) {
        return;
    }

    const commentContent = document.getElementById('commentInput').value.trim();
    if (!commentContent) {
        alert('댓글 내용을 입력해주세요.');
        return;
    }

    try {
        const postRef = doc(window.db, "worryPosts", postId);
        
        const activeUser = getCurrentActiveUser();
        if (!activeUser) {
            alert('사용자 정보를 확인할 수 없습니다.');
            return;
        }
        
        // 교사인지 확인 (교사 대시보드에서 온 경우 포함)
        const isRealTeacher = activeUser && activeUser.isTeacher;
        
        const newComment = {
            content: commentContent,
            authorName: isRealTeacher ? '담임선생님' : (activeUser.name || '익명'),
            authorId: String(activeUser.id || ''), // 문자열로 명시적 변환
            isTeacher: !!isRealTeacher,
            date: getCurrentDate(),
            liked: false,
            commentId: Date.now().toString()
        };

        await updateDoc(postRef, {
            comments: arrayUnion(newComment)
        });

        document.getElementById('commentInput').value = '';
        await loadComments(postId);
        await updateCommentCount(postId);
        alert('댓글이 성공적으로 등록되었습니다.');
    } catch (error) {
        console.error("Error adding comment:", error);
        alert('댓글 등록에 실패했습니다. 오류: ' + error.message);
    }
}

// 댓글 수 업데이트 함수
async function updateCommentCount(postId) {
    const postRef = doc(window.db, "worryPosts", postId);
    const postSnap = await getDoc(postRef);
    const post = postSnap.data();
    const commentCount = post.comments ? post.comments.length : 0;

    // 게시판 목록의 해당 게시글 제목 업데이트
    const titleLink = document.querySelector(`a[onclick="viewPost('${postId}')"]`);
    if (titleLink) {
        // 제목 텍스트와 해결 완료 배지 및 댓글 수 업데이트
        const titleText = post.title;
        const solvedBadge = post.solved ? '<span class="solved-badge">해결완료</span>' : '';
        titleLink.innerHTML = `${titleText} ${solvedBadge} (${commentCount})`;
    }
}

// 댓글 불러오기 함수
async function loadComments(postId) {
    const postRef = doc(window.db, "worryPosts", postId);
    const postSnap = await getDoc(postRef);
    const post = postSnap.data();
    const comments = post.comments || [];

    // 좋아요된 댓글을 상단으로 정렬
    comments.sort((a, b) => {
        if (a.liked && !b.liked) return -1;
        if (!a.liked && b.liked) return 1;
        return new Date(b.date) - new Date(a.date);
    });

    const commentsDiv = document.getElementById('comments');
    if (!commentsDiv) return;

    // 댓글이 없는 경우 메시지 표시
    if (comments.length === 0) {
        commentsDiv.innerHTML = `
            <div class="no-comments">
                <div class="no-comments-icon">💭</div>
                <p>아직 댓글이 없어요!</p>
                <p>첫 번째 도움말을 남겨보세요.</p>
            </div>
        `;
        return;
    }

    commentsDiv.innerHTML = '';

    const activeUser = getCurrentActiveUser();
    // 더 안전한 authorId 비교 (다양한 타입 대응)
    const isPostAuthor = activeUser && post.authorId && 
                         (String(activeUser.id) === String(post.authorId) || 
                          activeUser.id == post.authorId);
    
    // 🔥 권한 확인
    const isRealAdmin = activeUser && activeUser.isAdmin === true && activeUser.id === 'admin';
    const isRealTeacher = activeUser && activeUser.isTeacher === true && !activeUser.isAdmin;
    const isStudent = activeUser && !activeUser.isAdmin && !activeUser.isTeacher;
    
    // 교사/관리자 권한 확인 (교사 대시보드에서 온 경우 포함)
    const isRealTeacherOrAdmin = (isRealTeacher || isRealAdmin) &&
                                activeUser.school === post.school &&
                                activeUser.grade === post.grade &&
                                activeUser.class === post.class;

    comments.forEach(comment => {
        // 더 안전한 authorId 비교 (다양한 타입 대응)
        const isCommentAuthor = activeUser && comment.authorId && 
                               (String(activeUser.id) === String(comment.authorId) || 
                                activeUser.id == comment.authorId);
        
        console.log('🔧 댓글 권한 체크:', {
            commentId: comment.commentId,
            activeUserId: activeUser?.id,
            commentAuthorId: comment.authorId,
            isCommentAuthor,
            isRealTeacherOrAdmin,
            canEditDelete: isCommentAuthor || isRealTeacherOrAdmin
        });

        const commentElement = document.createElement('div');
        
        commentElement.className = `comment${comment.liked ? ' liked-comment' : ''}`;

        // 🔥 댓글 작성자 표시 로직 - 권한별 엄격 구분
        let displayName;
        if (isRealTeacherOrAdmin) {
            // 교사/관리자는 모든 작성자 실명 볼 수 있음
            displayName = comment.authorName;
        } else if (isStudent) {
            // 🔥 학생: 본인 댓글만 "나", 교사는 "담임선생님", 다른 학생은 "친구"
            if (isCommentAuthor) {
                displayName = '나';
            } else if (comment.isTeacher) {
                displayName = '담임선생님';
            } else {
                displayName = '친구';
            }
        } else {
            displayName = comment.authorName;
        }

        const commentClass = comment.liked ? 'highlighted-comment' : '';
        const commentIconClass = comment.isTeacher ? 'teacher-icon' : 'student-icon';
        const commentIcon = comment.isTeacher ? '👨‍🏫' : '👦';

        commentElement.innerHTML = `
            <div class="comment-container ${commentClass}">
                <div class="comment-header">
                    <div class="comment-author">
                        <span class="author-icon ${commentIconClass}">${commentIcon}</span>
                        <span class="author-name">${displayName}</span>
                        ${comment.liked ? '<span class="helped-indicator">✨ 도움이 된 댓글</span>' : ''}
                    </div>
                    <div class="comment-date">${formatDateFriendly(comment.date)}</div>
                </div>

                <div class="comment-body" id="comment-text-${comment.commentId}">
                    <p>${comment.content.replace(/\n/g, '<br>')}</p>
                </div>

                <div class="comment-actions">
                    ${isPostAuthor ? `
                        <button 
                            onclick="window.toggleCommentLike('${postId}', '${comment.commentId}')"
                            class="like-comment-btn ${comment.liked ? 'active' : ''}"
                        >
                            ${comment.liked ? '❤️ 도움됨' : '🤍 도움됐어요!'}
                        </button>
                    ` : comment.liked ? '<span class="helped-badge">❤️ 도움됨</span>' : ''}

                    ${(isCommentAuthor || isRealTeacherOrAdmin) ? `
                        <div class="manage-buttons">
                            <button class="edit-comment-btn" onclick="window.editWorryComment('${postId}', '${comment.commentId}')">
                                <i class='bx bx-edit'></i> 수정
                            </button>
                            <button class="delete-comment-btn" data-post-id="${postId}" data-comment-id="${comment.commentId}">
                                <i class='bx bx-trash'></i> 삭제
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
        commentsDiv.appendChild(commentElement);
    });
    
    // 댓글 삭제 버튼에 이벤트 리스너 추가
    const deleteButtons = commentsDiv.querySelectorAll('.delete-comment-btn');
    deleteButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const postId = this.getAttribute('data-post-id');
            const commentId = this.getAttribute('data-comment-id');
            
            // deleteWorryComment 함수 호출
            if (typeof deleteWorryComment === 'function') {
                deleteWorryComment(postId, commentId);
            } else if (typeof window.deleteWorryComment === 'function') {
                window.deleteWorryComment(postId, commentId);
            } else {
                console.error('❌ deleteWorryComment 함수를 찾을 수 없음');
                alert('댓글 삭제 기능을 찾을 수 없습니다. 페이지를 새로고침 후 다시 시도해주세요.');
            }
        });
    });
}

// 댓글 좋아요 토글 함수
async function toggleCommentLike(postId, commentId) {
    if (!ensureUserInfo()) {
        return;
    }

    try {
        const postRef = doc(window.db, "worryPosts", postId);
        const postSnap = await getDoc(postRef);
        const post = postSnap.data();

        const activeUser = getCurrentActiveUser();
        if (!post || !activeUser || !post.authorId || 
            (String(activeUser.id) !== String(post.authorId) && activeUser.id != post.authorId)) {
            alert('게시글 작성자만 도움됨 표시를 할 수 있습니다.');
            return;
        }

        const updatedComments = post.comments.map(comment => {
            if (comment.commentId === commentId) {
                return { ...comment, liked: !comment.liked };
            }
            return comment;
        });

        await updateDoc(postRef, { comments: updatedComments });
        await loadComments(postId);

        const likedComment = updatedComments.find(c => c.commentId === commentId);
        if (likedComment && likedComment.liked) {
            alert('이 댓글이 도움이 되었군요! 표시해 주셔서 감사합니다.');
        }

    } catch (error) {
        console.error("댓글 좋아요 오류:", error);
        alert('도움됨 표시 처리 중 오류가 발생했습니다.');
    }
}

/**
 * 댓글 수정 (고민망원경용 - 전역 함수)
 */
window.editWorryComment = async function(postId, commentId) {
    console.log('🔧 editWorryComment 전역 함수 호출됨:', { postId, commentId });
    
    const commentTextElement = document.getElementById(`comment-text-${commentId}`);
    console.log('🔧 댓글 텍스트 요소 찾기:', commentTextElement);
    
    if (!commentTextElement) {
        console.error('🔧 댓글 텍스트 요소를 찾을 수 없음:', `comment-text-${commentId}`);
        alert('댓글을 찾을 수 없습니다. 페이지를 새로고침 후 다시 시도해주세요.');
        return;
    }

    const originalText = commentTextElement.querySelector('p').innerHTML.replace(/<br>/g, '\n').replace(/<[^>]*>/g, '');

    const editForm = document.createElement('div');
    editForm.className = 'edit-comment-form';
    editForm.innerHTML = `
        <textarea class="edit-comment-textarea">${originalText}</textarea>
        <div class="edit-buttons">
            <button class="btn btn-sm btn-primary save-edit-btn" onclick="window.saveWorryCommentEdit('${postId}', '${commentId}')">
                <i class='bx bx-save'></i> 저장
            </button>
            <button class="btn btn-sm btn-secondary cancel-edit-btn" onclick="window.cancelWorryCommentEdit('${postId}')">
                <i class='bx bx-x'></i> 취소
            </button>
        </div>
    `;

    commentTextElement.innerHTML = '';
    commentTextElement.appendChild(editForm);

    const textarea = commentTextElement.querySelector('textarea');
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
};

/**
 * 댓글 수정 저장 (고민망원경용 - 전역 함수)
 */
window.saveWorryCommentEdit = async function(postId, commentId) {
    console.log('🔧 saveWorryCommentEdit 호출됨:', { postId, commentId });
    
    const textarea = document.querySelector('.edit-comment-textarea');
    const newContent = textarea?.value.trim();

    if (!newContent) {
        alert('댓글 내용을 입력해주세요.');
        return;
    }

    try {
        const postRef = doc(window.db, "worryPosts", postId);
        const postSnap = await getDoc(postRef);
        const post = postSnap.data();

        const updatedComments = post.comments.map(comment => {
            if (comment.commentId === commentId) {
                return { ...comment, content: newContent };
            }
            return comment;
        });

        await updateDoc(postRef, { comments: updatedComments });
        alert('댓글이 수정되었습니다.');
        await loadComments(postId);
    } catch (error) {
        console.error("댓글 수정 오류:", error);
        alert('댓글 수정에 실패했습니다: ' + error.message);
    }
};

/**
 * 댓글 수정 취소 (고민망원경용 - 전역 함수)
 */
window.cancelWorryCommentEdit = async function(postId) {
    console.log('🔧 cancelWorryCommentEdit 호출됨:', { postId });
    await loadComments(postId);
};

/**
 * 댓글 수정
 */
async function editComment(postId, commentId) {
    // 전역 함수로 리다이렉트
    return window.editWorryComment(postId, commentId);
}

/**
 * 댓글 수정 저장
 */
async function saveCommentEdit(postId, commentId) {
    // 전역 함수로 리다이렉트
    return window.saveWorryCommentEdit(postId, commentId);
}

/**
 * 댓글 수정 취소
 */
async function cancelCommentEdit(postId) {
    // 전역 함수로 리다이렉트
    return window.cancelWorryCommentEdit(postId);
}

/**
 * 댓글 삭제 (고민망원경용)
 */
async function deleteWorryComment(postId, commentId) {
    if (!confirm('정말로 이 댓글을 삭제하시겠습니까?')) {
        return;
    }

    try {
        const postRef = doc(window.db, "worryPosts", postId);
        const postSnap = await getDoc(postRef);
        const post = postSnap.data();

        const updatedComments = post.comments.filter(comment => comment.commentId !== commentId);
        
        if (post.comments.length === updatedComments.length) {
            alert('댓글을 찾을 수 없습니다. 페이지를 새로고침 후 다시 시도해주세요.');
            return;
        }
        
        await updateDoc(postRef, { comments: updatedComments });
        await loadComments(postId);
        alert('댓글이 삭제되었습니다.');
    } catch (error) {
        console.error("댓글 삭제 오류:", error);
        alert('댓글 삭제에 실패했습니다: ' + error.message);
    }
}

// 고민 해결 표시 함수
async function markAsSolved(postId) {
    try {
        const postRef = doc(window.db, "worryPosts", postId);
        const postSnap = await getDoc(postRef);
        const post = postSnap.data();

        const activeUser = getCurrentActiveUser();
        if (!activeUser || !post.authorId || 
            (String(activeUser.id) !== String(post.authorId) && activeUser.id != post.authorId)) {
            alert('게시글 작성자만 해결 표시를 할 수 있습니다.');
            return;
        }

        await updateDoc(postRef, { 
            solved: true,
            solvedDate: getCurrentDate() 
        });

        // 고민 해결 완료 메시지와 함께 사용자에게 선택권 제공
        const userChoice = confirm('고민이 해결되었습니다! 축하해요! 👏\n\n확인을 누르면 게시판 목록으로 돌아갑니다.\n취소를 누르면 해결된 게시글을 다시 확인할 수 있습니다.');
        
        if (userChoice) {
            // 게시판 목록으로 돌아가기 (자동 새로고침 포함)
            goBackToBoard();
        } else {
            // 해결된 게시글 상세보기로 이동
            viewPost(postId);
        }
    } catch (error) {
        console.error("Error marking post as solved:", error);
        alert('고민 해결 처리에 실패했습니다.');
    }
}

// 🔥 학교 선택 처리 함수 (관리자 전용)
async function populateSchoolSelector() {
    // 관리자 권한 확인
    const activeUser = getCurrentActiveUser();
    if (!activeUser || !activeUser.isAdmin || activeUser.id !== 'admin') {
        console.log('populateSchoolSelector: 관리자가 아니므로 실행하지 않음');
        return;
    }

    const schoolSelector = document.getElementById('schoolSelector');
    const gradeSelector = document.getElementById('gradeSelector');
    const classSelector = document.getElementById('classSelector');

    // 요소들이 존재하지 않으면 함수 종료 (학생용 고민게시판에서는 이 요소들이 없음)
    if (!schoolSelector || !gradeSelector || !classSelector) {
        console.log('School selector elements not found - skipping population (student/teacher mode)');
        return;
    }

    try {
        // 기존 학교 목록 불러오기
        const schoolsSnapshot = await getDocs(collection(window.db, "students"));
        const schools = new Set(schoolsSnapshot.docs.map(doc => doc.data().school).filter(school => school && school !== '전체관리'));

        schoolSelector.innerHTML = '<option value="">학교 선택</option>';
        schools.forEach(school => {
            schoolSelector.innerHTML += `<option value="${school}">${school}</option>`;
        });

        console.log('관리자용 학교 선택기 초기화 완료');
    } catch (error) {
        console.error("Error populating selectors:", error);
    }
}

// 전역으로 노출
window.populateSchoolSelector = populateSchoolSelector;

// 게시판으로 돌아가기 함수
function goBackToBoard() {
    if (window.fromTeacherDashboard) {
        const worryView = document.getElementById('worry-view');
        const worryList = document.getElementById('worry-list');

        if (worryView && worryList) {
            worryView.classList.add('hidden');
            worryList.classList.remove('hidden');
        }
        
        // 교사 대시보드에서 목록 새로고침
        if (currentUserData) {
            reloadWorryBoard(currentIsTeacher, currentUserData);
        }
    } else {
        // 학생용: 상세보기에서 목록으로 돌아가기
        hideAllWorryScreens();
        document.getElementById('worry-list').classList.remove('hidden');
        
        // 하단의 돌아가기 버튼 다시 표시
        const moduleFooter = document.getElementById('worry-module-footer');
        if (moduleFooter) {
            moduleFooter.style.display = '';
        }
        
        // 학생용 목록 새로고침
        const activeUser = getCurrentActiveUser();
        if (activeUser) {
            loadPosts(false, activeUser, currentPage, currentSearchParams, currentEmotionTag);
        }
    }
}

// 메인 화면으로 돌아가기 함수
function goBack() {
    // 단순히 학생 대시보드로 이동
    window.showScreen('student-dashboard');
}

// 고민망원경 모듈에서 돌아가기 기능 - 깜빡임 방지를 위한 최적화된 처리
function goBackFromWorry() {
    console.log('🔙 고민망원경 모듈에서 돌아가기');

    // 중복 호출 방지 플래그 설정
    window.isScreenTransitioning = true;

    // 이전 화면이 학생 프로필인 경우
    if (window.AppState && window.AppState.previousScreen === 'student-profile') {
        // 부드러운 화면 전환을 위해 즉시 화면만 변경
        const allScreens = document.querySelectorAll('.screen, .module-screen');
        allScreens.forEach(screen => {
            screen.classList.add('hidden');
            screen.style.display = 'none';
        });

        const profileScreen = document.getElementById('student-profile');
        if (profileScreen) {
            profileScreen.classList.remove('hidden');
            profileScreen.style.display = 'block';
        }

        // AppState 업데이트
        AppState.previousScreen = AppState.currentScreen;
        AppState.currentScreen = 'student-profile';
        
        // 스크롤 위치 초기화
        window.scrollTo({ top: 0, behavior: 'auto' });

        // 탭 상태 설정
        setTimeout(() => {
            const profileTabButtons = document.querySelectorAll('#student-profile .tab-btn');
            profileTabButtons.forEach(btn => {
                btn.classList.remove('active');
                // 고민게시판은 기록이 남지 않으므로 감정 기록 탭으로
                if (btn.dataset.tab === 'emotion-history') {
                    btn.classList.add('active');
                }
            });

            // 탭 내용 표시
            const profileTabContents = document.querySelectorAll('#student-profile .tab-content');
            profileTabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === 'emotion-history') {
                    content.classList.add('active');
                }
            });
        }, 100);
    } else {
        // 기본적으로는 학생 대시보드로 돌아가기
        const allScreens = document.querySelectorAll('.screen, .module-screen');
        allScreens.forEach(screen => {
            screen.classList.add('hidden');
            screen.style.display = 'none';
        });

        const dashboardScreen = document.getElementById('student-dashboard');
        if (dashboardScreen) {
            dashboardScreen.classList.remove('hidden');
            dashboardScreen.style.display = 'block';
        }

        // AppState 업데이트
        AppState.previousScreen = AppState.currentScreen;
        AppState.currentScreen = 'student-dashboard';
        
        // 스크롤 위치 초기화
        window.scrollTo({ top: 0, behavior: 'auto' });
        
        // 태블릿 최적화 클래스 추가
        document.body.classList.add('student-dashboard-active');
    }

    console.log('🔙 고민망원경에서 화면 전환 완료');
    
    // 화면 전환 완료 후 플래그 해제
    setTimeout(() => {
        window.isScreenTransitioning = false;
    }, 100);
}

// 교사용 고민 게시판을 특정 컨테이너에 로드하는 함수
async function loadTeacherWorryBoard(isAdmin, userData, containerElement) {
    console.log("교사용 고민 망원경 로드 함수 호출됨", {isAdmin, userData: userData?.name});

    if (!containerElement) {
        console.error("containerElement가 제공되지 않았습니다.");
        return;
    }

    // 🔥 권한별 필터 UI 생성 - 관리자 권한 체크 완화
    let filterControlsHTML = '';
    if (userData && (userData.role === 'admin' || userData.isAdmin === true)) {
        // 🔥 관리자만: 학교/학년/반 선택 가능
        filterControlsHTML = `
            <div class="admin-controls">
                <div class="admin-notice">
                    <i class='bx bx-shield-check' style="color: #ff6b6b;"></i>
                    <span>관리자 모드: 전체 학교 모니터링</span>
                </div>
                <div class="filter-selectors">
                    <select id="teacher-school-selector">
                        <option value="">학교 선택</option>
                    </select>
                    <select id="teacher-grade-selector">
                        <option value="">학년 선택</option>
                    </select>
                    <select id="teacher-class-selector">
                        <option value="">반 선택</option>
                    </select>
                </div>
            </div>
        `;
    } else if (userData && userData.isTeacher === true && !userData.isAdmin) {
        // 🔥 일반 교사: 관리자 모드에서만 표시하므로 빈 필터
        filterControlsHTML = '';
    } else {
        // 🔥 잘못된 권한: 접근 차단
        console.error('교사용 고민게시판 접근 권한 없음:', userData);
        containerElement.innerHTML = `
            <div class="access-denied">
                <h3>접근 권한이 없습니다</h3>
                <p>교사 또는 관리자만 이용하실 수 있습니다.</p>
            </div>
        `;
        return;
    }

    // 컨테이너에 고민게시판 UI 로드
    containerElement.innerHTML = `
        ${filterControlsHTML}
        
        <div class="board-top-controls">
            <div class="search-container">
                <div class="search-input-group">
                    <select id="search-type">
                        <option value="title">제목</option>
                        <option value="content">내용</option>
                        <option value="author">작성자</option>
                    </select>
                    <input type="text" id="search-input" placeholder="검색어를 입력하세요">
                    <button id="search-btn" class="btn">
                        <i class='bx bx-search'></i> 검색
                    </button>
                    <button id="reset-search-btn" class="btn btn-secondary">
                        <i class='bx bx-refresh'></i> 초기화
                    </button>
                </div>
            </div>
        </div>

        <div class="emotion-tag-filter-container">
            <span class="filter-label"><i class='bx bx-filter' style="color: #4DB6AC;"></i> 어떤 감정의 고민을 찾고 있나요?</span>
            <div class="emotion-tag-buttons">
                ${emotionTags.map(tag => `
                    <button class="emotion-tag-btn" data-tag="${tag.id}" title="${tag.name}">
                        <div class="tag-icon-container">
                            <span class="tag-icon-circle">${tag.icon}</span>
                            <span class="tag-name-text">${tag.name}</span>
                        </div>
                    </button>
                `).join('')}
                <button class="emotion-tag-btn active" data-tag="all" title="전체">
                    <div class="tag-icon-container">
                        <span class="tag-icon-circle">🔍</span>
                        <span class="tag-name-text">모두 보기</span>
                    </div>
                </button>
            </div>
        </div>

        <div class="board-table-container">
            <table class="board-table">
                <thead>
                    <tr>
                        <th width="8%">번호</th>
                        <th width="12%">감정</th>
                        <th width="35%">제목</th>
                        <th width="15%">작성자</th>
                        <th width="15%">작성일</th>
                        <th width="15%">반응</th>
                    </tr>
                </thead>
                <tbody id="teacher-posts-container">
                    <!-- 게시글 목록 동적 생성 -->
                    <tr><td colspan="6" class="text-center">게시글을 불러오는 중...</td></tr>
                </tbody>
            </table>
        </div>

        <div id="teacher-pagination" class="pagination">
            <!-- 페이지 네비게이션 동적 생성 -->
        </div>
    `;

    // 🔥 관리자용 선택기 이벤트 리스너 (관리자만)
    if (userData && (userData.role === 'admin' || userData.isAdmin === true)) {
        const schoolSelector = containerElement.querySelector('#teacher-school-selector');
        const gradeSelector = containerElement.querySelector('#teacher-grade-selector');
        const classSelector = containerElement.querySelector('#teacher-class-selector');

        if (schoolSelector && gradeSelector && classSelector) {
            // 학교 목록 로드
            try {
                const schoolsSnapshot = await getDocs(collection(window.db, "students"));
                const schools = new Set(schoolsSnapshot.docs.map(doc => doc.data().school).filter(school => school && school !== '전체관리'));
                schools.forEach(school => {
                    schoolSelector.innerHTML += `<option value="${school}">${school}</option>`;
                });
            } catch (error) {
                console.error('학교 목록 로드 실패:', error);
            }

            // 선택기 이벤트 리스너
            schoolSelector.addEventListener('change', async () => {
                gradeSelector.innerHTML = '<option value="">학년 선택</option>';
                classSelector.innerHTML = '<option value="">반 선택</option>';
                
                if (schoolSelector.value) {
                    const gradesSnapshot = await getDocs(
                        query(collection(window.db, "students"), 
                        where("school", "==", schoolSelector.value))
                    );
                    const grades = new Set(gradesSnapshot.docs.map(doc => doc.data().grade));
                    [...grades].sort().forEach(grade => {
                        gradeSelector.innerHTML += `<option value="${grade}">${grade}학년</option>`;
                    });
                }
                
                // 관측 중 표시 업데이트
                updateAdminDirectFilterDisplay();
                
                console.log('관리자 학교 선택 변경:', schoolSelector.value);
                await loadPosts(true, userData, 1, null, null, postsContainer);
            });

            gradeSelector.addEventListener('change', async () => {
                classSelector.innerHTML = '<option value="">반 선택</option>';
                
                if (schoolSelector.value && gradeSelector.value) {
                    const classesSnapshot = await getDocs(
                        query(collection(window.db, "students"), 
                        where("school", "==", schoolSelector.value),
                        where("grade", "==", gradeSelector.value))
                    );
                    const classes = new Set(classesSnapshot.docs.map(doc => doc.data().class));
                    [...classes].sort().forEach(className => {
                        classSelector.innerHTML += `<option value="${className}">${className}반</option>`;
                    });
                }
                
                // 관측 중 표시 업데이트
                updateAdminDirectFilterDisplay();
                
                console.log('관리자 학년 선택 변경:', gradeSelector.value);
                await loadPosts(true, userData, 1, null, null, postsContainer);
            });

            classSelector.addEventListener('change', async () => {
                await loadPosts(true, userData, 1, null, null, postsContainer);
            });
        }
    }

    // 감정 태그 필터 이벤트 리스너 추가
    const emotionTagBtns = containerElement.querySelectorAll('.emotion-tag-btn');
    emotionTagBtns.forEach(btn => {
        btn.addEventListener('click', async function() {
            console.log('교사용 고민게시판 감정 태그 버튼 클릭:', this.dataset.tag);
            
            // 기존 선택 해제
            emotionTagBtns.forEach(b => b.classList.remove('active'));
            // 현재 버튼 선택
            this.classList.add('active');
            
            // 태그로 필터링
            const tagId = this.dataset.tag;
            const postsContainer = containerElement.querySelector('#teacher-posts-container');
            
            if (tagId === 'all') {
                await loadPosts(true, userData, 1, null, null, postsContainer);
            } else {
                await loadPosts(true, userData, 1, null, tagId, postsContainer);
            }
        });
    });

    // 🔥 게시글 초기 로드 (권한에 따른 필터링 적용)
    const postsContainer = containerElement.querySelector('#teacher-posts-container');
    if (postsContainer && typeof loadPosts === 'function') {
        // 🔥 교사 모드로 전달하되, 실제 권한은 loadPosts에서 처리
        await loadPosts(true, userData, 1, null, null, postsContainer);
    } else {
        console.error('loadPosts 함수를 찾을 수 없습니다.');
        if (postsContainer) {
            postsContainer.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        게시글을 불러올 수 없습니다. 페이지를 새로고침해주세요.
                    </td>
                </tr>
            `;
        }
    }
}

/**
 * 사용자 정보 확인 함수 - 여러 곳에서 사용
 */
function ensureUserInfo() {
    // 사용자 정보 동기화 - AppState를 우선적으로 사용
    if (window.AppState && window.AppState.currentUser) {
        currentUser = window.AppState.currentUser;
        isTeacherGlobal = window.AppState.isTeacher || currentUser.isTeacher || false;
        
        console.log('ensureUserInfo - AppState에서 사용자 정보 확인:', {
            userId: currentUser.id,
            userName: currentUser.name,
            isTeacher: isTeacherGlobal
        });
        
    } else if (!currentUser) {
        // localStorage에서 사용자 정보 확인
        try {
            const savedUser = localStorage.getItem('currentUser');
            if (savedUser) {
                currentUser = JSON.parse(savedUser);
                isTeacherGlobal = currentUser.isTeacher || false;
                
                console.log('ensureUserInfo - localStorage에서 사용자 정보 복원:', {
                    userId: currentUser.id,
                    userName: currentUser.name,
                    isTeacher: isTeacherGlobal
                });
            }
        } catch (err) {
            console.error("localStorage 접근 오류:", err);
        }
    }

    // 사용자 정보가 여전히 없으면 로그인 화면으로 이동
    if (!currentUser || !currentUser.id) {
        console.error("사용자 정보를 찾을 수 없습니다.");
        alert("로그인이 필요합니다. 로그인 화면으로 이동합니다.");
        window.showScreen('login-screen');
        return false;
    }

    // AppState에 사용자 정보 동기화
    if (window.AppState && !window.AppState.currentUser) {
        window.AppState.currentUser = currentUser;
        window.AppState.isTeacher = isTeacherGlobal;
    }

    console.log('ensureUserInfo - 사용자 정보 확인 완료:', {
        userId: currentUser.id,
        userName: currentUser.name,
        isTeacher: isTeacherGlobal
    });

    return true;
}

/**
 * 모든 고민게시판 화면 숨기기
 */
function hideAllWorryScreens() {
    const screens = ['worry-list', 'worry-write', 'worry-view'];
    screens.forEach(screenId => {
        const element = document.getElementById(screenId);
        if (element) {
            element.classList.add('hidden');
        }
    });
}

// 유틸리티 함수들
function formatDate(dateString) {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getCurrentDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getCurrentDateTime() {
    const now = new Date();
    return now.toISOString(); // ISO 형식으로 저장 (정확한 정렬을 위해)
}

// 사용자 친화적인 날짜 포맷 (오늘, 어제, 또는 날짜)
function formatDateFriendly(dateString) {
    if (!dateString) return '';

    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.getTime() === today.getTime()) {
        return '오늘';
    } else if (date.getTime() === yesterday.getTime()) {
        return '어제';
    } else {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
}

// 전역 함수 내보내기 (최종)
window.initWorryView = initWorryView;
window.showWorryBoard = showWorryBoard;
window.loadTeacherWorryBoard = loadTeacherWorryBoard;
window.initWorryModule = initWorryModule;
window.searchPosts = searchPosts;
window.resetSearch = resetSearch;
window.reloadWorryBoard = reloadWorryBoard;
window.openWriteModal = openWriteModal;
window.closeWriteModal = closeWriteModal;
window.viewPost = viewPost;
window.deletePost = deletePost;
window.editPost = editPost;
window.saveEdit = saveEdit;
window.cancelEdit = cancelEdit;
window.likePost = likePost;
window.addComment = addComment;
window.toggleCommentLike = toggleCommentLike;
window.editComment = editComment;
window.saveCommentEdit = saveCommentEdit;
window.cancelCommentEdit = cancelCommentEdit;
window.deleteWorryComment = deleteWorryComment;
window.markAsSolved = markAsSolved;
window.goBackToBoard = goBackToBoard;
window.filterByEmotionTag = filterByEmotionTag;
window.addReaction = addReaction;
window.goBackFromWorry = goBackFromWorry;
window.getCurrentActiveUser = getCurrentActiveUser;
window.ensureUserInfo = ensureUserInfo;
window.hideAllWorryScreens = hideAllWorryScreens;

/**
 * 🔄 최신 사용자 정보 가져오기 (학교명 변경 대응)
 * 학교명이나 학급 정보가 변경된 경우를 대비해 데이터베이스에서 최신 정보를 가져옴
 */
async function refreshUserInfo(userData) {
    // 관리자나 교사는 업데이트 불필요 (자체적으로 관리)
    if (userData && (userData.isAdmin || userData.isTeacher)) {
        return userData;
    }
    
    // 학생만 업데이트 처리
    if (!userData || !userData.school || !userData.grade || !userData.class || !userData.number) {
        console.log('🔄 사용자 정보 업데이트: 필요한 정보가 부족함');
        return userData;
    }
    
    try {
        console.log('🔄 학생 최신 정보 조회 시작:', {
            school: userData.school,
            grade: userData.grade,
            class: userData.class,
            number: userData.number
        });
        
        // 기존 사용자 정보로 학생 문서 찾기
        const studentsRef = collection(window.db, "students");
        const studentQuery = query(studentsRef,
            where("school", "==", userData.school),
            where("grade", "==", userData.grade),
            where("class", "==", userData.class),
            where("number", "==", userData.number)
        );
        const studentSnapshot = await getDocs(studentQuery);
        
        if (!studentSnapshot.empty) {
            const latestStudentData = studentSnapshot.docs[0].data();
            console.log('🔄 기존 정보로 학생 찾음:', latestStudentData);
            
            // 정보가 변경되었는지 확인
            const hasChanges = 
                userData.school !== latestStudentData.school ||
                userData.grade !== latestStudentData.grade ||
                userData.class !== latestStudentData.class ||
                userData.name !== latestStudentData.name;
            
            if (hasChanges) {
                console.log('🔄 학생 정보 변경 감지됨, 업데이트 적용');
                
                // 업데이트된 사용자 정보 생성 (학생임을 명시적으로 설정)
                const updatedUserData = {
                    ...userData,
                    school: latestStudentData.school,
                    grade: latestStudentData.grade,
                    class: latestStudentData.class,
                    name: latestStudentData.name,
                    number: latestStudentData.number || latestStudentData.studentNumber, // 필드명 호환성
                    isTeacher: false, // 학생이므로 교사 아님
                    isAdmin: false    // 학생이므로 관리자 아님
                };
                
                // 전역 상태 업데이트
                if (window.AppState) {
                    window.AppState.currentUser = updatedUserData;
                }
                currentUser = updatedUserData;
                
                // 로컬스토리지 업데이트
                localStorage.setItem('currentUser', JSON.stringify(updatedUserData));
                
                console.log('🔄 학생 정보 업데이트 완료:', updatedUserData);
                return updatedUserData;
            } else {
                console.log('🔄 학생 정보 변경사항 없음');
                return userData;
            }
        } else {
            // 기존 정보로 찾을 수 없는 경우, 이름과 번호로 다시 검색 (학교/학급이 변경된 경우)
            console.log('🔄 기존 정보로 학생을 찾을 수 없음, 이름으로 재검색');
            
            const nameQuery = query(studentsRef,
                where("name", "==", userData.name),
                where("number", "==", userData.number)
            );
            const nameSnapshot = await getDocs(nameQuery);
            
            if (!nameSnapshot.empty) {
                const latestStudentData = nameSnapshot.docs[0].data();
                console.log('🔄 이름으로 학생 찾음 (학교/학급 변경됨):', latestStudentData);
                
                // 업데이트된 사용자 정보 생성 (학생임을 명시적으로 설정)
                const updatedUserData = {
                    ...userData,
                    school: latestStudentData.school,
                    grade: latestStudentData.grade,
                    class: latestStudentData.class,
                    name: latestStudentData.name,
                    number: latestStudentData.number || latestStudentData.studentNumber,
                    isTeacher: false, // 학생이므로 교사 아님
                    isAdmin: false    // 학생이므로 관리자 아님
                };
                
                // 전역 상태 업데이트
                if (window.AppState) {
                    window.AppState.currentUser = updatedUserData;
                }
                currentUser = updatedUserData;
                
                // 로컬스토리지 업데이트
                localStorage.setItem('currentUser', JSON.stringify(updatedUserData));
                
                console.log('🔄 학생 정보 업데이트 완료 (학교/학급 변경):', updatedUserData);
                return updatedUserData;
            } else {
                console.log('🔄 학생 정보를 찾을 수 없음');
                return userData;
            }
        }
        
    } catch (error) {
        console.error('🔄 사용자 정보 업데이트 오류:', error);
        return userData; // 오류 시 기존 정보 반환
    }
}

