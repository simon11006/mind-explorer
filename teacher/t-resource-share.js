/**
 * 마음탐험대 - 교사 수업 아이디어 공유터 탭
 * 파일: teacher/t-resource-share.js
 * 
 * 주요 기능:
 * - 교사 간 교수학습 자료 공유 게시판
 * - 학년별, 교과별, 모듈별 분류
 * - 파일 첨부, 댓글, 좋아요 기능
 * - 게시글 수정/삭제 기능
 */

// 수업 아이디어 공유터 전역 상태 관리
window.ResourceShareState = {
    currentView: 'list', // list, write, view, edit
    currentPost: null,
    filters: {
        grade: '',
        subject: '',
        module: '',
        search: ''
    },
    posts: [],
    currentPage: 1,
    postsPerPage: 10,
    totalPosts: 0,
    uploadedFiles: [] // 업로드된 파일 목록
};

function mountTeacherResourceShareViewIfAvailable(container, opts = {}) {
    if (typeof window.mountTeacherResourceShareView !== 'function') {
        return false;
    }
    try {
        return !!window.mountTeacherResourceShareView(container, opts);
    } catch (error) {
        console.error('React 수업 아이디어 공유터 탭 마운트 실패, 기존 렌더러로 전환:', error);
        return false;
    }
}

/**
 * 수업 아이디어 공유터 탭 렌더링 메인 함수
 */
async function renderResourceShareTab() {
    console.log('🔧 수업 아이디어 공유터 탭 렌더링 시작');
    
    const contentArea = document.getElementById('tab-content');
    if (!contentArea) {
        console.error('❌ tab-content 요소를 찾을 수 없습니다');
        return;
    }

    // 콘텐츠 영역 최소 높이 설정
    contentArea.style.minHeight = 'calc(100vh - 200px)';

    try {
        console.log('🔧 renderResourceShareMain 호출');
        // 메인 레이아웃 생성
        await renderResourceShareMain();
        console.log('✅ renderResourceShareMain 완료');
    } catch (error) {
        console.error('❌ 수업 아이디어 공유터 탭 렌더링 오류:', error);
        contentArea.innerHTML = `
            <div class="error-container">
                <i class='bx bx-error-circle'></i>
                <p>수업 아이디어 공유터를 불러오는 중 오류가 발생했습니다.</p>
                <p style="color: red; font-size: 0.9rem;">오류: ${error.message}</p>
                <button class="btn btn-primary" onclick="renderResourceShareTab()">다시 시도</button>
            </div>
        `;
    }
}

/**
 * 수업 아이디어 공유터 메인 UI 렌더링 - 완전한 구조
 */
async function renderResourceShareMain() {
    const contentArea = document.getElementById('tab-content');
    
    // 기본 레이아웃 생성
    if (!mountTeacherResourceShareViewIfAvailable(contentArea, {
        onSearchKeypress: (event) => handleSearchKeypress(event),
        onApplySearch: () => applyResourceSearch(),
        onResetFilters: () => resetResourceFilters(),
        onShowResourceWrite: () => showResourceWrite(),
    })) {
        contentArea.innerHTML = `
        <div class="resource-share-container" style="min-height: calc(100vh - 250px);">
            <!-- 헤더 영역 -->
            <div class="resource-share-header teacher-header-unified app-shell__teacher-header">
                <div class="header-content">
                    <div class="title-section">
                        <h2 class="page-title">
                            <i class='bx bx-book-open'></i> 수업 아이디어 공유터
                        </h2>
                        <p class="page-subtitle">
                            마음탐험대를 활용한 교수학습 자료와 수업 아이디어를 다른 선생님들과 공유해보세요!
                        </p>
                    </div>
                    <div class="header-actions">
                        <!-- 헤더 글쓰기 버튼 제거 -->
                    </div>
                </div>
            </div>

            <!-- 필터 영역 -->
            <div class="resource-filters">
                <div class="filter-row">
                    <div class="filter-group">
                        <select id="grade-filter">
                            <option value="">학년 (전체)</option>
                            <option value="3학년">3학년</option>
                            <option value="4학년">4학년</option>
                            <option value="5학년">5학년</option>
                            <option value="6학년">6학년</option>
                            <option value="3-6학년">3-6학년</option>
                        </select>
                    </div>
                    <div class="filter-group">
                        <select id="subject-filter">
                            <option value="">교과 (전체)</option>
                            <option value="국어">국어</option>
                            <option value="수학">수학</option>
                            <option value="사회">사회</option>
                            <option value="과학">과학</option>
                            <option value="도덕">도덕</option>
                            <option value="체육">체육</option>
                            <option value="음악">음악</option>
                            <option value="미술">미술</option>
                            <option value="실과">실과</option>
                            <option value="영어">영어</option>
                            <option value="창체">창체</option>
                        </select>
                    </div>
                    <div class="filter-group">
                        <select id="module-filter">
                            <option value="">활용모듈 (전체)</option>
                            <option value="감정나침반">감정나침반</option>
                            <option value="마음그림여행">마음그림여행</option>
                            <option value="생각탐험수첩">생각탐험수첩</option>
                            <option value="고민망원경">고민망원경</option>
                            <option value="성격돋보기">성격돋보기</option>
                            <option value="교우관계지도">교우관계지도</option>
                            <option value="종합활용">종합활용</option>
                        </select>
                    </div>
                    <div class="filter-group search-group">
                        <div class="search-input-container">
                            <input type="text" id="search-filter" placeholder="제목이나 내용으로 검색하세요" onkeypress="handleSearchKeypress(event)">
                        </div>
                    </div>
                    <div class="action-group">
                        <button class="btn btn-primary" onclick="applyResourceSearch()">
                            <i class='bx bx-search'></i> 검색
                        </button>
                        <button class="btn btn-secondary" onclick="resetResourceFilters()">
                            <i class='bx bx-refresh'></i> 필터 초기화
                        </button>
                        <button class="btn btn-success" onclick="showResourceWrite()">
                            <i class='bx bx-edit'></i> 글쓰기
                        </button>
                    </div>
                </div>
            </div>

            <!-- 컨텐츠 영역 -->
            <div id="resource-content" class="resource-content">
                <div class="loading-container">
                    <div class="loading-spinner"></div>
                    <p>수업 아이디어를 불러오는 중...</p>
                </div>
            </div>
        </div>
    `;

    }

    // 초기 게시글 로드
    console.log('🔧 loadResourcePosts 호출');
    await loadResourcePosts();
    console.log('✅ loadResourcePosts 완료');
}

/**
 * 게시글 목록 로드
 */
async function loadResourcePosts() {
    try {
        console.log('🔧 getResourcePosts 호출');
        // Firestore에서 게시글 데이터 로드
        const posts = await getResourcePosts();
        console.log('✅ getResourcePosts 완료, 게시글 수:', posts.length);
        
        ResourceShareState.posts = posts;
        ResourceShareState.totalPosts = posts.length;

        console.log('🔧 renderResourcePostList 호출');
        // 게시글 목록 UI 렌더링
        renderResourcePostList(posts);
        console.log('✅ renderResourcePostList 완료');
        
        // 필터 드롭다운 이벤트 리스너 설정
        setupFilterListeners();
        console.log('✅ 필터 리스너 설정 완료');
        
    } catch (error) {
        console.error('❌ 게시글 로드 오류:', error);
        const contentArea = document.getElementById('resource-content');
        if (contentArea) {
            if (typeof window.unmountTeacherResourcePostList === 'function') {
                window.unmountTeacherResourcePostList(contentArea);
            }
            contentArea.innerHTML = `
                <div class="error-container">
                    <i class='bx bx-error-circle'></i>
                    <p>게시글을 불러오는 중 오류가 발생했습니다.</p>
                    <p style="color: red; font-size: 0.9rem;">오류: ${error.message}</p>
                    <button class="btn btn-primary" onclick="loadResourcePosts()">다시 시도</button>
                </div>
            `;
        }
    }
}

/**
 * Firestore에서 게시글 데이터 가져오기
 */
async function getResourcePosts() {
    try {
        // Firebase가 초기화될 때까지 대기
        let retryCount = 0;
        while (!window.db && retryCount < 10) {
            await new Promise(resolve => setTimeout(resolve, 500));
            retryCount++;
        }

        if (!window.db) {
            throw new Error('Firebase 데이터베이스가 초기화되지 않았습니다');
        }

        let rawPosts;
        if (window.MaumData && typeof window.MaumData.queryResourcePosts === 'function') {
            rawPosts = await window.MaumData.queryResourcePosts([], {
                db: window.db, collection: window.collection, query: window.query,
                where: window.where, orderBy: window.orderBy, getDocs: window.getDocs,
            }, ['createdAt', 'desc']);
        } else {
            const resourceCollection = window.collection(window.db, 'resourceShare');
            const q = window.query(resourceCollection, window.orderBy('createdAt', 'desc'));
            const querySnapshot = await window.getDocs(q);
            rawPosts = [];
            querySnapshot.forEach((doc) => rawPosts.push({ id: doc.id, ...doc.data() }));
        }

        const posts = rawPosts.map((data) => ({
            ...data,
            createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt)
        }));

        return posts;

    } catch (error) {
        console.error('Firestore 게시글 조회 오류:', error);
        
        // 오프라인 모드나 개발 환경용 샘플 데이터
        return [
            {
                id: 'sample1',
                title: '감정나침반을 활용한 아침활동 아이디어',
                content: '매일 아침 감정나침반으로 하루를 시작하는 활동입니다.',
                grade: '3학년',
                subject: '도덕',
                module: '감정나침반',
                authorName: '김선생',
                authorSchool: '예시초등학교',
                authorId: 'sample-teacher',
                createdAt: new Date('2024-12-20'),
                views: 25,
                likes: ['user1', 'user2'],
                comments: 3,
                files: []
            },
            {
                id: 'sample2',
                title: 'HTP 검사를 활용한 미술수업 계획',
                content: '그림을 통한 마음읽기 수업 진행 방법을 공유합니다.',
                grade: '4학년',
                subject: '미술',
                module: 'HTP 마음그림여행',
                authorName: '박선생',
                authorSchool: '샘플초등학교',
                authorId: 'sample-teacher2',
                createdAt: new Date('2024-12-19'),
                views: 18,
                likes: ['user3'],
                comments: 1,
                files: [{
                    name: '수업계획서.pdf',
                    size: 245760,
                    type: 'application/pdf'
                }]
            }
        ];
    }
}

/**
 * 학년별 태그 생성 함수
 */
function createGradeTag(grade) {
    if (!grade || grade === '-') return '<span class="tag-none">-</span>';
    
    const gradeNum = grade.replace('학년', '');
    const gradeClass = `grade-${gradeNum}`;
    
    return `<span class="grade-tag ${gradeClass}">${grade}</span>`;
}

/**
 * 교과별 태그 생성 함수
 */
function createSubjectTag(subject) {
    if (!subject || subject === '-') return '<span class="tag-none">-</span>';
    
    const subjectClassMap = {
        '국어': 'subject-korean',
        '수학': 'subject-math', 
        '사회': 'subject-social',
        '과학': 'subject-science',
        '도덕': 'subject-moral',
        '체육': 'subject-pe',
        '음악': 'subject-music',
        '미술': 'subject-art',
        '실과': 'subject-practical',
        '영어': 'subject-english',
        '창체': 'subject-creative'
    };
    
    const subjectClass = subjectClassMap[subject] || 'subject-creative';
    return `<span class="subject-tag ${subjectClass}">${subject}</span>`;
}

/**
 * 모듈별 태그 생성 함수
 */
function createModuleTag(module) {
    if (!module || module === '-') return '<span class="tag-none">-</span>';

    const moduleClassMap = {
        '감정나침반': 'module-emotion',
        '마음그림여행': 'module-drawing',
        '생각탐험수첩': 'module-thinking',
        '고민망원경': 'module-worry',
        '종합활용': 'module-comprehensive'
    };

    const cleanModule = module.replace('HTP ', '').replace('SCT ', '');
    const moduleClass = moduleClassMap[cleanModule] || 'module-comprehensive';

    return `<span class="module-tag ${moduleClass}">${cleanModule}</span>`;
}

// createGradeTag/createSubjectTag/createModuleTag와 동일 규칙을 React용 {label, className} 객체로.
function gradeTagInfo(grade) {
    if (!grade || grade === '-') return null;
    const gradeNum = grade.replace('학년', '');
    return { label: grade, className: `grade-tag grade-${gradeNum}` };
}
function subjectTagInfo(subject) {
    if (!subject || subject === '-') return null;
    const subjectClassMap = {
        '국어': 'subject-korean', '수학': 'subject-math', '사회': 'subject-social',
        '과학': 'subject-science', '도덕': 'subject-moral', '체육': 'subject-pe',
        '음악': 'subject-music', '미술': 'subject-art', '실과': 'subject-practical',
        '영어': 'subject-english', '창체': 'subject-creative'
    };
    return { label: subject, className: `subject-tag ${subjectClassMap[subject] || 'subject-creative'}` };
}
function moduleTagInfo(module) {
    if (!module || module === '-') return null;
    const moduleClassMap = {
        '감정나침반': 'module-emotion', '마음그림여행': 'module-drawing', '생각탐험수첩': 'module-thinking',
        '고민망원경': 'module-worry', '종합활용': 'module-comprehensive'
    };
    const cleanModule = module.replace('HTP ', '').replace('SCT ', '');
    return { label: cleanModule, className: `module-tag ${moduleClassMap[cleanModule] || 'module-comprehensive'}` };
}

// renderResourcePostList(문자열 렌더)와 동일한 계산을 React용 평범한 객체로 만든다.
function buildResourcePostRowViewModel(post, postNumber) {
    let grades = [];
    if (post.grades && Array.isArray(post.grades) && post.grades.length > 0) {
        grades = post.grades.map(gradeTagInfo).filter(Boolean);
    } else if (post.grade) {
        const formattedGrade = post.grade.includes('학년') || post.grade === '공통' ? post.grade : post.grade + '학년';
        grades = [gradeTagInfo(formattedGrade)].filter(Boolean);
    }

    let subjects = [];
    if (post.subjects && Array.isArray(post.subjects) && post.subjects.length > 0) {
        subjects = post.subjects.map(subjectTagInfo).filter(Boolean);
    } else if (post.subject) {
        subjects = [subjectTagInfo(post.subject)].filter(Boolean);
    }

    return {
        id: post.id,
        postNumber,
        hasFiles: !!(post.files && post.files.length > 0),
        likeCount: post.likes ? post.likes.length : 0,
        commentCount: (post.comments && Array.isArray(post.comments)) ? post.comments.length : 0,
        grades,
        subjects,
        moduleTag: moduleTagInfo(post.module),
        title: post.title,
        authorName: post.authorName,
        authorSchool: post.authorSchool,
        dateLabel: formatDate(post.createdAt),
        views: post.views || 0,
    };
}

/**
 * 게시글 목록 UI 렌더링 - 게시판 형식.
 * React 마운트를 우선 시도하고(mountTeacherResourcePostList), 미사용 환경에서만
 * 기존 문자열 렌더로 폴백한다.
 */
function renderResourcePostList(posts) {
    const contentArea = document.getElementById('resource-content');

    if (typeof window.mountTeacherResourcePostList === 'function') {
        const startIndex = (ResourceShareState.currentPage - 1) * ResourceShareState.postsPerPage;
        const currentPagePosts = posts.slice(startIndex, startIndex + ResourceShareState.postsPerPage);
        const rows = currentPagePosts.map((post, index) =>
            buildResourcePostRowViewModel(post, posts.length - startIndex - index)
        );
        window.mountTeacherResourcePostList(contentArea, {
            posts: rows,
            totalCount: posts.length,
            currentPage: ResourceShareState.currentPage,
            postsPerPage: ResourceShareState.postsPerPage,
            onChangePage: (page) => changeResourcePage(page),
            onSortChange: (value) => sortResourcePosts(value),
            onShowResourceWrite: () => showResourceWrite(),
        });
        return;
    }

    if (posts.length === 0) {
        contentArea.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📝</div>
                <h3>아직 공유된 자료가 없습니다</h3>
                <p>첫 번째 자료를 공유해보세요!</p>
                <button class="btn btn-primary" onclick="showResourceWrite()">
                    <i class='bx bx-edit'></i> 글쓰기
                </button>
            </div>
        `;
        return;
    }

    // 페이지네이션 계산
    const startIndex = (ResourceShareState.currentPage - 1) * ResourceShareState.postsPerPage;
    const endIndex = startIndex + ResourceShareState.postsPerPage;
    const currentPagePosts = posts.slice(startIndex, endIndex);

    let listHTML = `
        <div class="board-header">
            <div class="board-stats">
                총 <strong>${posts.length}</strong>개의 자료가 공유되고 있습니다
            </div>
            <div class="sort-options">
                <select id="sort-select" onchange="sortResourcePosts(this.value)">
                    <option value="latest">최신순</option>
                    <option value="popular">인기순</option>
                    <option value="views">조회순</option>
                </select>
            </div>
        </div>

        <div class="board-table-container">
            <table class="board-table">
                <thead>
                    <tr>
                        <th style="width: 50px;">번호</th>
                        <th style="width: 120px;">학년</th>
                        <th style="width: 120px;">교과</th>
                        <th style="width: 80px;">모듈</th>
                        <th style="width: 380px;">제목</th>
                        <th style="width: 90px;">작성자</th>
                        <th style="width: 110px;">작성일</th>
                        <th style="width: 60px;">조회</th>
                        <th style="width: 65px;">좋아요</th>
                        <th style="width: 55px;">댓글</th>
                    </tr>
                </thead>
                <tbody>
    `;

    currentPagePosts.forEach((post, index) => {
        const postNumber = posts.length - startIndex - index; // 역순 번호
        const hasFiles = post.files && post.files.length > 0;
        const likeCount = post.likes ? post.likes.length : 0;
        // 댓글수를 댓글 배열의 실제 길이로 계산
        const commentCount = (post.comments && Array.isArray(post.comments)) ? post.comments.length : 0;
        
        // 학년 처리 - 다중 선택 지원
        let gradeDisplay = '';
        if (post.grades && Array.isArray(post.grades) && post.grades.length > 0) {
            // 새로운 다중 선택 방식
            gradeDisplay = post.grades.map(grade => createGradeTag(grade)).join(' ');
        } else if (post.grade) {
            // 기존 단일 선택 방식 (호환성)
            const formattedGrade = post.grade.includes('학년') || post.grade === '공통' ? post.grade : post.grade + '학년';
            gradeDisplay = createGradeTag(formattedGrade);
        } else {
            gradeDisplay = createGradeTag('-');
        }
        
        // 교과 처리 - 다중 선택 지원
        let subjectDisplay = '';
        if (post.subjects && Array.isArray(post.subjects) && post.subjects.length > 0) {
            // 새로운 다중 선택 방식
            subjectDisplay = post.subjects.map(subject => createSubjectTag(subject)).join(' ');
        } else if (post.subject) {
            // 기존 단일 선택 방식 (호환성)
            subjectDisplay = createSubjectTag(post.subject);
        } else {
            subjectDisplay = createSubjectTag('-');
        }
        
        listHTML += `
            <tr class="board-row" onclick="viewResourcePost('${post.id}')">
                <td class="post-number" data-label="번호">${postNumber}</td>
                <td class="post-grade" data-label="학년">
                    ${gradeDisplay}
                </td>
                <td class="post-category" data-label="교과">
                    ${subjectDisplay}
                </td>
                <td class="post-module" data-label="모듈">
                    ${createModuleTag(post.module)}
                </td>
                <td class="post-title" data-label="제목">
                    <div class="title-content">
                        <span class="title-text">
                            ${post.title}${hasFiles ? ' <i class="bx bx-paperclip file-icon" title="첨부파일"></i>' : ''}
                        </span>
                    </div>
                </td>
                <td class="post-author" data-label="작성자">
                    <div class="author-compact">
                        <div class="author-name">${post.authorName}</div>
                        <div class="author-school">${post.authorSchool}</div>
                    </div>
                </td>
                <td class="post-date" data-label="작성일">${formatDate(post.createdAt)}</td>
                <td class="post-views" data-label="조회">${post.views || 0}</td>
                <td class="post-likes" data-label="좋아요">${likeCount}</td>
                <td class="post-comments" data-label="댓글">${commentCount}</td>
            </tr>
        `;
    });

    listHTML += `
                </tbody>
            </table>
        </div>
    `;

    // 페이지네이션 추가
    if (posts.length > ResourceShareState.postsPerPage) {
        const totalPages = Math.ceil(posts.length / ResourceShareState.postsPerPage);
        listHTML += renderPagination(totalPages, ResourceShareState.currentPage);
    }

    contentArea.innerHTML = listHTML;
}

/**
 * 페이지네이션 렌더링
 */
function renderPagination(totalPages, currentPage) {
    let paginationHTML = `<div class="pagination">`;
    
    // 이전 페이지
    if (currentPage > 1) {
        paginationHTML += `<button class="page-btn" onclick="changeResourcePage(${currentPage - 1})">‹ 이전</button>`;
    }
    
    // 페이지 번호
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    if (startPage > 1) {
        paginationHTML += `<button class="page-btn" onclick="changeResourcePage(1)">1</button>`;
        if (startPage > 2) {
            paginationHTML += `<span class="page-dots">...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `
            <button class="page-btn ${i === currentPage ? 'active' : ''}" 
                    onclick="changeResourcePage(${i})">${i}</button>
        `;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += `<span class="page-dots">...</span>`;
        }
        paginationHTML += `<button class="page-btn" onclick="changeResourcePage(${totalPages})">${totalPages}</button>`;
    }
    
    // 다음 페이지
    if (currentPage < totalPages) {
        paginationHTML += `<button class="page-btn" onclick="changeResourcePage(${currentPage + 1})">다음 ›</button>`;
    }
    
    paginationHTML += `</div>`;
    return paginationHTML;
}

/**
 * 페이지 변경
 */
function changeResourcePage(page) {
    ResourceShareState.currentPage = page;
    renderResourcePostList(ResourceShareState.posts);
    window.scrollTo(0, 0);
}

/**
 * 글쓰기 화면 표시 - 상단 취소 버튼 제거, 가로 배치 개선
 */
function showResourceWrite() {
    ResourceShareState.currentView = 'write';
    ResourceShareState.uploadedFiles = []; // 파일 목록 초기화

    const contentArea = document.getElementById('resource-content');
    if (typeof window.unmountTeacherResourcePostList === 'function') {
        window.unmountTeacherResourcePostList(contentArea);
    }
    contentArea.innerHTML = `
        <div class="resource-write">
            <div class="write-header-container">
                <div class="write-header-box">
                    <div class="write-header-content">
                        <i class='bx bx-edit write-icon'></i>
                        <h3 class="write-title">자료 공유하기</h3>
                    </div>
                    <p class="write-subtitle">다른 선생님들과 유용한 교수학습 자료를 공유해주세요</p>
                </div>
            </div>
            
            <form id="resource-write-form" class="write-form">
                <!-- 학년, 교과, 활용모듈을 가로 한줄로 배치 -->
                <div class="form-row horizontal-fields">
                    <div class="form-group">
                        <label for="write-grade">학년 * <span class="help-text">(최대 3개까지 선택 가능)</span></label>
                        <select id="write-grade" class="multi-select-dropdown">
                            <option value="">학년을 선택하세요</option>
                            <option value="3학년">3학년</option>
                            <option value="4학년">4학년</option>
                            <option value="5학년">5학년</option>
                            <option value="6학년">6학년</option>
                             <option value="3-6학년">3-6학년</option>                           
                        </select>
                        <div class="selected-subjects" id="selected-grades">
                            <span class="no-selection">학년을 선택해주세요 (최대 3개)</span>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="write-subject">교과 * <span class="help-text">(최대 5개까지 선택 가능)</span></label>
                        <select id="write-subject" class="multi-select-dropdown">
                            <option value="">교과를 선택하세요</option>
                            <option value="국어">국어</option>
                            <option value="수학">수학</option>
                            <option value="사회">사회</option>
                            <option value="과학">과학</option>
                            <option value="도덕">도덕</option>
                            <option value="체육">체육</option>
                            <option value="음악">음악</option>
                            <option value="미술">미술</option>
                            <option value="실과">실과</option>
                            <option value="영어">영어</option>
                            <option value="창체">창체</option>
                        </select>
                        <div class="selected-subjects" id="selected-subjects">
                            <span class="no-selection">교과를 선택해주세요 (최대 5개)</span>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="write-module">활용 모듈</label>
                        <select id="write-module">
                            <option value="">선택하세요</option>
                            <option value="감정나침반">감정나침반</option>
                            <option value="HTP 마음그림여행">HTP 마음그림여행</option>
                            <option value="SCT 생각탐험수첩">SCT 생각탐험수첩</option>
                            <option value="고민망원경">고민망원경</option>
                            <option value="성격돋보기">성격돋보기</option>
                            <option value="교우관계지도">교우관계지도</option>
                            <option value="종합활용">종합활용</option>
                        </select>
                    </div>
                </div>
                
                <!-- 📌 태그 미리보기 영역 추가 -->
                <div class="form-group">
                    <label>선택된 태그 미리보기</label>
                    <div id="tag-preview" class="tag-preview-container">
                        <span class="preview-placeholder">학년, 교과, 모듈을 선택하면 태그가 여기에 표시됩니다</span>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="write-title">제목 *</label>
                    <input type="text" id="write-title" required maxlength="100" placeholder="자료의 제목을 입력하세요">
                </div>
                
                <div class="form-group">
                    <label for="write-content">내용 *</label>
                    <div class="rich-editor-container">
                        <div class="editor-toolbar">
                                                        <!-- 툴바 행: 순서 재배치 -->
                            <div class="toolbar-row">
                                <!-- 왼쪽 그룹: 폰트 → 서식 → 색상/목록 순서 -->
                                <div class="toolbar-left-group">
                                    <!-- 1. 폰트/크기 선택 -->
                                    <select class="font-family-select" onchange="formatText('fontName', this.value)" title="글꼴">
                                        <option value="맑은 고딕" selected>맑은 고딕</option>
                                        <option value="나눔고딕">나눔고딕</option>
                                        <option value="돋움">돋움</option>
                                        <option value="굴림">굴림</option>
                                        <option value="바탕">바탕</option>
                                        <option value="궁서">궁서</option>
                                    </select>
                                    <select class="font-size-select" onchange="formatText('fontSize', this.value)" title="글자 크기">
                                        <option value="8pt">8pt</option>
                                        <option value="9pt">9pt</option>
                                        <option value="10pt">10pt</option>
                                        <option value="11pt" selected>11pt</option>
                                        <option value="12pt">12pt</option>
                                        <option value="14pt">14pt</option>
                                        <option value="16pt">16pt</option>
                                        <option value="18pt">18pt</option>
                                        <option value="20pt">20pt</option>
                                        <option value="24pt">24pt</option>
                                    </select>
                                    
                                    <!-- 2. 기본 서식 -->
                                    <div class="toolbar-group">
                                        <button type="button" class="toolbar-btn" onclick="formatText('bold')" title="굵게">
                                            <i class='bx bx-bold'></i>
                                        </button>
                                        <button type="button" class="toolbar-btn" onclick="formatText('italic')" title="기울임">
                                            <i class='bx bx-italic'></i>
                                        </button>
                                        <button type="button" class="toolbar-btn" onclick="formatText('underline')" title="밑줄">
                                            <i class='bx bx-underline'></i>
                                        </button>
                                    </div>
                                    
                                                                         <!-- 3. 색상 -->
                                     <div class="toolbar-group">
                                         <span class="color-label" style="font-size: 10px; color: #6b7280; margin-right: 2px;">색상</span>
                                         <div class="color-palette">
                                             <button type="button" class="color-btn active" data-color="#000000" onclick="selectColor(this, 'formatText')" title="검은색" style="background-color: #000000;"></button>
                                             <button type="button" class="color-btn" data-color="#dc2626" onclick="selectColor(this, 'formatText')" title="빨간색" style="background-color: #dc2626;"></button>
                                             <button type="button" class="color-btn" data-color="#ea580c" onclick="selectColor(this, 'formatText')" title="주황색" style="background-color: #ea580c;"></button>
                                             <button type="button" class="color-btn" data-color="#ca8a04" onclick="selectColor(this, 'formatText')" title="노란색" style="background-color: #ca8a04;"></button>
                                             <button type="button" class="color-btn" data-color="#16a34a" onclick="selectColor(this, 'formatText')" title="초록색" style="background-color: #16a34a;"></button>
                                             <button type="button" class="color-btn" data-color="#2563eb" onclick="selectColor(this, 'formatText')" title="파란색" style="background-color: #2563eb;"></button>
                                             <button type="button" class="color-btn" data-color="#7c3aed" onclick="selectColor(this, 'formatText')" title="보라색" style="background-color: #7c3aed;"></button>
                                             <button type="button" class="color-btn" data-color="#64748b" onclick="selectColor(this, 'formatText')" title="회색" style="background-color: #64748b;"></button>
                                         </div>
                                     </div>
                                    
                                    <!-- 4. 목록 -->
                                    <div class="toolbar-group">
                                        <button type="button" class="toolbar-btn" onclick="formatText('insertUnorderedList')" title="불릿 목록">
                                            <i class='bx bx-list-ul'></i>
                                        </button>
                                        <button type="button" class="toolbar-btn" onclick="formatText('insertOrderedList')" title="번호 목록">
                                            <i class='bx bx-list-ol'></i>
                                        </button>
                                    </div>
                                </div>
                                
                                <!-- 오른쪽은 비워둠 -->
                                <div class="toolbar-right-group">
                                </div>
                            </div>
                        </div>
                        <div id="write-content" class="rich-editor" contenteditable="true" data-placeholder="자료에 대한 설명을 상세히 작성해주세요."></div>
                        <div class="char-counter">
                            <span id="char-count">0</span> / 10,000자
                        </div>
                        <input type="hidden" id="write-content-hidden" required>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="write-files">첨부파일</label>
                    <div class="file-upload-area">
                        <input type="file" id="write-files" multiple accept=".hwpx,.hwp,.pdf,.ppt,.pptx,.jpg,.jpeg,.png,image/png,image/jpeg,application/pdf" onchange="handleFileSelect(this)">
                        <div class="file-upload-text">
                            <i class='bx bx-cloud-upload'></i>
                            <p>파일을 선택하거나 여기에 드래그하세요</p>
                            <small>📎 지원 형식: HWP, HWPX, PDF, PPT, PPTX, JPG, JPEG, PNG (최대 8MB, 3개까지)</small>
                        </div>
                    </div>
                    <div id="file-list" class="file-list"></div>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="cancelResourceWrite()">취소</button>
                    <button type="submit" class="btn btn-primary">
                        <i class='bx bx-check'></i> 공유하기
                    </button>
                </div>
            </form>
        </div>
    `;

    // 폼 제출 이벤트
    document.getElementById('resource-write-form').addEventListener('submit', submitResourcePost);
    
    // 리치 에디터 설정
    setupRichEditor();
    
    // 파일 드래그 앤 드롭 기능
    setupFileDragAndDrop();
    
    // 📌 태그 미리보기 이벤트 리스너 설정
    setupTagPreview();
    
    // 페이지 맨 위로 스크롤
    window.scrollTo(0, 0);
}

/**
 * 태그 미리보기 기능 설정
 */
function setupTagPreview() {
    const gradeSelect = document.getElementById('write-grade');
    const subjectSelect = document.getElementById('write-subject');
    const moduleSelect = document.getElementById('write-module');
    const previewContainer = document.getElementById('tag-preview');
    
    if (!gradeSelect || !subjectSelect || !moduleSelect || !previewContainer) {
        console.warn('태그 미리보기 요소들을 찾을 수 없습니다.');
        return;
    }
    
    // 선택된 학년들과 교과들을 저장할 배열
    let selectedGrades = [];
    let selectedSubjects = [];
    
    // 태그 업데이트 함수
    function updateTagPreview() {
        const module = moduleSelect.value;
        
        let tagsHTML = '';
        let hasAnyTag = false;
        
        // 학년 태그들 (다중 선택)
        selectedGrades.forEach(grade => {
            tagsHTML += createGradeTag(grade) + ' ';
            hasAnyTag = true;
        });
        
        // 교과 태그들 (다중 선택)
        selectedSubjects.forEach(subject => {
            tagsHTML += createSubjectTag(subject) + ' ';
            hasAnyTag = true;
        });
        
        // 모듈 태그
        if (module) {
            tagsHTML += createModuleTag(module) + ' ';
            hasAnyTag = true;
        }
        
        // 태그가 하나도 없으면 안내 메시지 표시
        if (!hasAnyTag) {
            previewContainer.innerHTML = '<span class="preview-placeholder">학년, 교과, 모듈을 선택하면 태그가 여기에 표시됩니다</span>';
        } else {
            previewContainer.innerHTML = tagsHTML.trim();
        }
    }
    
    // 학년 선택 관리 함수
    function setupGradeSelection() {
        const selectedGradesContainer = document.getElementById('selected-grades');
        
        // 드롭다운 변경 이벤트
        gradeSelect.addEventListener('change', function() {
            const selectedValue = this.value;
            
            if (selectedValue && !selectedGrades.includes(selectedValue)) {
                // 3개 초과 선택 방지
                if (selectedGrades.length >= 3) {
                    alert('학년은 최대 3개까지만 선택할 수 있습니다.');
                    this.value = ''; // 드롭다운 초기화
                    return;
                }
                
                // 선택된 학년 추가
                selectedGrades.push(selectedValue);
                updateSelectedGradesDisplay();
                updateTagPreview();
            }
            
            // 드롭다운 초기화
            this.value = '';
        });
        
        function updateSelectedGradesDisplay() {
            if (selectedGrades.length === 0) {
                selectedGradesContainer.innerHTML = '<span class="no-selection">학년을 선택해주세요 (최대 3개)</span>';
            } else {
                        const gradeTags = selectedGrades.map(grade => {
            const gradeNum = grade.replace('학년', '');
            const gradeClass = `grade-${gradeNum}`;
            return `<span class="selected-subject-tag selected-grade-tag ${gradeClass}" onclick="removeGrade('${grade}')">${grade} <i class="bx bx-x"></i></span>`;
        }).join('');
                selectedGradesContainer.innerHTML = gradeTags;
            }
        }
        
        // 학년 제거 함수를 전역으로 등록
        window.removeGrade = function(grade) {
            selectedGrades = selectedGrades.filter(g => g !== grade);
            updateSelectedGradesDisplay();
            updateTagPreview();
        };
        
        // 초기 표시 설정
        updateSelectedGradesDisplay();
    }
    
    // 교과 선택 관리 함수
    function setupSubjectSelection() {
        const selectedSubjectsContainer = document.getElementById('selected-subjects');
        
        // 드롭다운 변경 이벤트
        subjectSelect.addEventListener('change', function() {
            const selectedValue = this.value;
            
            if (selectedValue && !selectedSubjects.includes(selectedValue)) {
                // 5개 초과 선택 방지
                if (selectedSubjects.length >= 5) {
                    alert('교과는 최대 5개까지만 선택할 수 있습니다.');
                    this.value = ''; // 드롭다운 초기화
                    return;
                }
                
                // 선택된 교과 추가
                selectedSubjects.push(selectedValue);
                updateSelectedSubjectsDisplay();
                updateTagPreview();
            }
            
            // 드롭다운 초기화
            this.value = '';
        });
        
        function updateSelectedSubjectsDisplay() {
            if (selectedSubjects.length === 0) {
                selectedSubjectsContainer.innerHTML = '<span class="no-selection">교과를 선택해주세요 (최대 5개)</span>';
            } else {
                const subjectTags = selectedSubjects.map(subject => 
                    `<span class="selected-subject-tag" onclick="removeSubject('${subject}')">${subject} <i class="bx bx-x"></i></span>`
                ).join('');
                selectedSubjectsContainer.innerHTML = subjectTags;
            }
        }
        
        // 교과 제거 함수를 전역으로 등록
        window.removeSubject = function(subject) {
            selectedSubjects = selectedSubjects.filter(s => s !== subject);
            updateSelectedSubjectsDisplay();
            updateTagPreview();
        };
        
        // 초기 표시 설정
        updateSelectedSubjectsDisplay();
    }
    
    // 선택된 배열들을 외부에서 접근할 수 있도록 전역으로 등록
    window.getSelectedGrades = function() {
        return selectedGrades;
    };
    
    window.getSelectedSubjects = function() {
        return selectedSubjects;
    };
    
    // 선택 기능 설정
    setupGradeSelection();
    setupSubjectSelection();
    
    // 초기 상태 설정
    updateTagPreview();
    
    // 모듈 선택 이벤트 리스너 추가
    moduleSelect.addEventListener('change', updateTagPreview);
}

/**
 * 허용된 파일 타입 및 확장자 정의
 */
const ALLOWED_FILE_CONFIG = {
    maxSize: 8 * 1024 * 1024, // 8MB (청크 방식으로 안정 지원)
    maxFiles: 3,
    types: [
        // HWP 관련 파일
        'application/x-hwp', // HWP 파일 (구 버전)
        'application/haansofthwp', // HWP 파일 (한컴오피스)
        'application/vnd.hancom.hwp', // HWP 파일 (표준 MIME)
        'application/vnd.hancom.hwpx', // HWPX 파일 (한컴오피스 2014+)
        'application/hwp', // HWP 파일 (일반적)
        'application/hwpx', // HWPX 파일 (일반적)
        
        // PDF 관련 파일
        'application/pdf', // PDF 파일
        'application/x-pdf', // PDF 파일 (대체 MIME)
        
        // PowerPoint 관련 파일
        'application/vnd.ms-powerpoint', // PPT 파일 (구 버전)
        'application/vnd.openxmlformats-officedocument.presentationml.presentation', // PPTX 파일
        'application/mspowerpoint', // PPT 파일 (대체 MIME)
        'application/powerpoint', // PPT 파일 (대체 MIME)
        'application/x-mspowerpoint', // PPT 파일 (대체 MIME)
        
        // 이미지 파일
        'image/jpeg', // JPEG 파일
        'image/jpg', // JPG 파일 (일부 브라우저)
        'image/pjpeg', // JPEG 파일 (IE 호환)
        'image/png', // PNG 파일 (표준)
        'image/x-png', // PNG 파일 (대체 MIME)
        'image/vnd.microsoft.icon', // PNG 파일 (일부 시스템)
        'application/octet-stream', // 바이너리 파일 (PNG가 이렇게 인식되는 경우)
        '', // MIME 타입이 비어있는 경우도 허용 (확장자로 검증)
    ],
    extensions: ['.hwp', '.hwpx', '.pdf', '.ppt', '.pptx', '.jpg', '.jpeg', '.png'],
    description: '📎 지원 형식:\n• HWP, HWPX (한컴오피스 문서)\n• PDF (문서 파일)\n• PPT, PPTX (파워포인트 프레젠테이션)\n• JPG, JPEG, PNG (이미지 파일)'
};

/**
 * 파일 유효성 검증 함수 - PNG 파일 업로드 문제 해결
 */
function validateFile(file) {
    const fileName = file.name.toLowerCase();
    const fileExtension = '.' + fileName.split('.').pop();
    
    // 🔧 상세한 디버깅 정보 출력
    console.log(`\n===== 📎 파일 검증 상세 정보 =====`);
    console.log(`파일명: ${file.name}`);
    console.log(`파일명 (소문자): ${fileName}`);
    console.log(`파일 크기: ${file.size} bytes (${formatFileSize(file.size)})`);
    console.log(`MIME 타입: "${file.type}"`);
    console.log(`확장자: "${fileExtension}"`);
    console.log(`파일 객체:`, file);
    
    // 크기 검증
    if (file.size > ALLOWED_FILE_CONFIG.maxSize) {
        console.log(`❌ 파일 크기 초과: ${file.size} > ${ALLOWED_FILE_CONFIG.maxSize}`);
        return {
            valid: false,
            message: `파일 "${file.name}"이 너무 큽니다. 8MB 이하의 파일을 선택해주세요.`
        };
    }
    
    // 빈 파일 검사
    if (file.size === 0) {
        console.log(`❌ 빈 파일: ${file.name}`);
        return {
            valid: false,
            message: `파일 "${file.name}"이 비어있습니다. 올바른 파일을 선택해주세요.`
        };
    }
    
    // 타입 검증 (확장자 우선 검증)
    const isExtensionAllowed = ALLOWED_FILE_CONFIG.extensions.includes(fileExtension);
    const isMimeTypeAllowed = ALLOWED_FILE_CONFIG.types.includes(file.type);
    
    console.log(`📁 확장자 허용됨: ${isExtensionAllowed} (검사 대상: "${fileExtension}")`);
    console.log(`🎯 MIME 타입 허용됨: ${isMimeTypeAllowed} (검사 대상: "${file.type}")`);
    console.log(`허용된 확장자 목록:`, ALLOWED_FILE_CONFIG.extensions);
    console.log(`허용된 MIME 타입 목록:`, ALLOWED_FILE_CONFIG.types);
    
    // 확장자가 허용되면 MIME 타입에 관계없이 통과
    if (isExtensionAllowed) {
        console.log(`✅ 확장자 기준으로 파일 허용: ${fileExtension}`);
        console.log(`✅ 파일 검증 통과: ${file.name}`);
        console.log(`===== 파일 검증 완료 =====\n`);
        return { valid: true };
    }
    
    // 확장자가 허용되지 않으면 MIME 타입으로 다시 검증
    if (isMimeTypeAllowed) {
        console.log(`✅ MIME 타입 기준으로 파일 허용: ${file.type}`);
        console.log(`✅ 파일 검증 통과: ${file.name}`);
        console.log(`===== 파일 검증 완료 =====\n`);
        return { valid: true };
    }
    
    // 모든 검증 실패
    console.log(`❌ 파일 형식 거부됨`);
    console.log(`검출된 확장자: "${fileExtension}" (허용됨: ${isExtensionAllowed})`);
    console.log(`검출된 MIME 타입: "${file.type}" (허용됨: ${isMimeTypeAllowed})`);
    console.log(`===== 파일 검증 실패 =====\n`);
    
    return {
        valid: false,
        message: `파일 "${file.name}"은 지원하지 않는 형식입니다.\n\n${ALLOWED_FILE_CONFIG.description}\n\n검출된 정보:\n• MIME 타입: "${file.type}"\n• 확장자: "${fileExtension}"\n\n⚠️ PNG 파일인데 업로드가 안 된다면 브라우저 개발자 도구의 콘솔을 확인해주세요.`
    };
}

/**
 * 파일 선택 처리 - 크기 제한 및 타입 검증 개선
 */
function handleFileSelect(input) {
    const files = Array.from(input.files);
    
    // 파일 개수 제한
    if (ResourceShareState.uploadedFiles.length + files.length > ALLOWED_FILE_CONFIG.maxFiles) {
        alert(`파일은 최대 ${ALLOWED_FILE_CONFIG.maxFiles}개까지 첨부할 수 있습니다.`);
        input.value = '';
        return;
    }
    
    files.forEach(file => {
        // 파일 유효성 검증
        const validation = validateFile(file);
        if (!validation.valid) {
            alert(validation.message);
            return;
        }
        
        // 중복 파일 체크
        const exists = ResourceShareState.uploadedFiles.some(f => f.name === file.name && f.size === file.size);
        if (exists) {
            alert(`파일 "${file.name}"이 이미 추가되었습니다.`);
            return;
        }
        
        console.log(`📎 파일 추가: ${file.name} (${formatFileSize(file.size)}, ${file.type})`);
        ResourceShareState.uploadedFiles.push(file);
    });
    
    // 총 파일 크기 체크 (Base64 인코딩 시 약 1.33배 증가 고려)
    const totalSize = ResourceShareState.uploadedFiles.reduce((sum, file) => sum + file.size, 0);
    const estimatedBase64Size = totalSize * 1.4; // 여유분 포함
    
    if (estimatedBase64Size > ALLOWED_FILE_CONFIG.maxSize) {
        alert('첨부파일 총 크기가 8MB를 초과했습니다. 일부 파일을 제거해주세요.');
        // 마지막 추가된 파일들 제거
        files.forEach(() => {
            if (ResourceShareState.uploadedFiles.length > 0) {
                ResourceShareState.uploadedFiles.pop();
            }
        });
    } else if (files.length > 0) {
        // 성공적으로 파일이 추가되었을 때 사용자 친화적 메시지
        const fileNames = files.map(f => f.name).join(', ');
        console.log(`✅ 파일 첨부 완료: ${fileNames}`);
        
        // 첨부 파일 개수에 따른 안내 메시지
        const remainingSlots = ALLOWED_FILE_CONFIG.maxFiles - ResourceShareState.uploadedFiles.length;
        if (remainingSlots > 0) {
            console.log(`📝 추가 첨부 가능: ${remainingSlots}개 파일`);
        } else {
            console.log(`⚠️ 첨부파일 한도 도달 (최대 ${ALLOWED_FILE_CONFIG.maxFiles}개)`);
        }
    }
    
    // 파일 목록 업데이트
    updateFileList();
    
    // input 초기화
    input.value = '';
}

/**
 * 파일 목록 업데이트
 */
function updateFileList() {
    const fileListContainer = document.getElementById('file-list');
    if (!fileListContainer) return;
    
    if (ResourceShareState.uploadedFiles.length === 0) {
        fileListContainer.innerHTML = '';
        return;
    }
    
    let fileListHTML = '<div class="uploaded-files"><h4>첨부된 파일</h4>';
    
    ResourceShareState.uploadedFiles.forEach((file, index) => {
        fileListHTML += `
            <div class="file-item">
                <div class="file-info">
                    <i class='bx bx-file'></i>
                    <span class="file-name">${file.name}</span>
                    <span class="file-size">(${formatFileSize(file.size)})</span>
                </div>
                <button type="button" class="btn-remove" onclick="removeFile(${index})" title="파일 제거">
                    <i class='bx bx-x'></i>
                </button>
            </div>
        `;
    });
    
    fileListHTML += '</div>';
    fileListContainer.innerHTML = fileListHTML;
}

/**
 * 파일 제거
 */
function removeFile(index) {
    ResourceShareState.uploadedFiles.splice(index, 1);
    updateFileList();
}

/**
 * 파일 크기 포맷팅
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * HTML 이스케이프 함수 (XSS 방지 및 안전한 출력)
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * 색상 선택 함수 (대표 색상 팔레트용)
 */
function selectColor(button, formatFunction) {
    // 선택된 색상 가져오기
    const color = button.dataset.color;
    
    // 이전 활성 버튼 비활성화
    const palette = button.parentElement;
    const activeBtn = palette.querySelector('.color-btn.active');
    if (activeBtn) {
        activeBtn.classList.remove('active');
    }
    
    // 현재 버튼 활성화
    button.classList.add('active');
    
    // 색상 적용
    if (formatFunction === 'formatText') {
        formatText('foreColor', color);
    } else if (formatFunction === 'formatEditText') {
        formatEditText('foreColor', color);
    }
}

/**
 * 파일 드래그 앤 드롭 설정 - 이벤트 충돌 방지
 */
function setupFileDragAndDrop() {
    const uploadArea = document.querySelector('.file-upload-area');
    const fileInput = document.getElementById('write-files');
    
    if (!uploadArea || !fileInput) return;
    
    // 파일 업로드 영역 클릭 이벤트
    uploadArea.addEventListener('click', function(e) {
        // 폼 제출 버튼이나 다른 버튼 클릭 시 파일 선택창이 뜨지 않도록 방지
        if (e.target.closest('.form-actions') || 
            e.target.closest('button') || 
            e.target.type === 'submit' ||
            e.target.classList.contains('btn')) {
            return;
        }
        
        // 파일 업로드 영역을 클릭했을 때만 파일 선택창 열기
        if (e.target.closest('.file-upload-area') && !e.target.closest('.form-actions')) {
            e.stopPropagation();
            fileInput.click();
        }
    });
    
    // 드래그 앤 드롭 이벤트 설정
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    ['dragenter', 'dragover'].forEach(eventName => {
        uploadArea.addEventListener(eventName, highlight, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, unhighlight, false);
    });
    
    function highlight(e) {
        uploadArea.classList.add('dragover');
    }
    
    function unhighlight(e) {
        uploadArea.classList.remove('dragover');
    }
    
    uploadArea.addEventListener('drop', handleDrop, false);
    
    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        
        if (files.length > 0) {
            handleFileSelect({ files: files });
        }
    }
    
    // 폼 제출 버튼 이벤트 별도 처리
    const formActions = document.querySelector('.form-actions');
    if (formActions) {
        formActions.addEventListener('click', function(e) {
            e.stopPropagation();
        });
    }
    
    // 파일 입력창 스타일 조정
    fileInput.style.position = 'absolute';
    fileInput.style.opacity = '0';
    fileInput.style.width = '0';
    fileInput.style.height = '0';
    fileInput.style.zIndex = '-1';
    fileInput.style.pointerEvents = 'none';
}

/**
 * 글쓰기 취소
 */
function cancelResourceWrite() {
    if (confirm('작성 중인 내용이 사라집니다. 정말 취소하시겠습니까?')) {
        ResourceShareState.currentView = 'list';
        ResourceShareState.uploadedFiles = [];
        loadResourcePosts();
    }
}

/**
 * 🔧 파일을 별도 컬렉션에 저장하는 방식 (Firestore 1MB 제한 해결)
 */
async function uploadResourceFiles(files) {
    const uploadedFiles = [];
    
    for (const file of files) {
        try {
            // 파일 크기 제한 (8MB 설정 - 청크 방식으로 큰 파일 지원)
            const maxSize = 8 * 1024 * 1024; // 8MB
            if (file.size > maxSize) {
                alert(`파일 "${file.name}"이 너무 큽니다. 8MB 이하의 파일을 선택해주세요.`);
                continue;
            }
            
            console.log(`🔧 파일 처리 시작: ${file.name}`);
            console.log(`📏 원본 크기: ${file.size} bytes`);
            console.log(`🎯 MIME 타입: "${file.type}"`);
            
            // 🔧 파일을 별도 Firestore 문서로 저장
            const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            
            // Base64 변환
            const base64Data = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = e => {
                    try {
                        const result = e.target.result;
                        
                        if (!result || typeof result !== 'string') {
                            reject(new Error('파일 읽기 실패'));
                            return;
                        }
                        
                        // data: URL에서 Base64 부분만 추출
                        let base64 = result;
                        if (base64.includes(',')) {
                            base64 = base64.split(',')[1];
                        }
                        
                        console.log(`✅ Base64 변환 완료: ${base64.length} 문자`);
                        resolve(base64);
                        
                    } catch (error) {
                        reject(error);
                    }
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            
            // 🔧 파일 데이터를 청크 단위로 나누어 저장 (Firestore 1MB 필드 제한 해결)
            const base64String = String(base64Data || '').trim();
            const chunkSize = 900000; // 900KB (1MB보다 작게)
            const chunks = [];
            
            // Base64 데이터를 청크로 분할
            for (let i = 0; i < base64String.length; i += chunkSize) {
                chunks.push(base64String.slice(i, i + chunkSize));
            }
            
            console.log(`🔧 파일을 ${chunks.length}개 청크로 분할 (각 청크 최대: ${formatFileSize(chunkSize)})`);
            
            // 메인 파일 정보 저장
            const fileMetadata = {
                name: String(file.name || '').trim(),
                size: Number(file.size) || 0,
                type: String(file.type || '').trim(),
                uploadedAt: new Date(),
                id: fileId,
                totalChunks: chunks.length,
                originalBase64Length: base64String.length
            };
            
            try {
                // 1. 메인 파일 메타데이터 저장
                const fileDocRef = window.doc(window.db, 'resourceFiles', fileId);
                await window.setDoc(fileDocRef, fileMetadata);
                console.log(`✅ 파일 메타데이터 저장 완료: ${fileId}`);
                
                // 2. 각 청크를 별도 문서로 저장
                for (let i = 0; i < chunks.length; i++) {
                    const chunkData = {
                        fileId: fileId,
                        chunkIndex: i,
                        data: chunks[i],
                        createdAt: new Date()
                    };
                    
                    const chunkDocRef = window.doc(window.db, 'fileChunks', `${fileId}_chunk_${i}`);
                    await window.setDoc(chunkDocRef, chunkData);
                    console.log(`✅ 청크 ${i + 1}/${chunks.length} 저장 완료`);
                }
                
                console.log(`✅ 전체 파일 저장 완료: ${fileId} (${chunks.length}개 청크)`);
                
            } catch (fileStoreError) {
                console.error('❌ 파일 저장 실패:', fileStoreError);
                
                // 저장 실패 시 생성된 청크들 정리
                try {
                    for (let i = 0; i < chunks.length; i++) {
                        const chunkDocRef = window.doc(window.db, 'fileChunks', `${fileId}_chunk_${i}`);
                        await window.deleteDoc(chunkDocRef);
                    }
                    const fileDocRef = window.doc(window.db, 'resourceFiles', fileId);
                    await window.deleteDoc(fileDocRef);
                } catch (cleanupError) {
                    console.error('❌ 청크 정리 실패:', cleanupError);
                }
                
                throw new Error(`파일 저장 실패: ${fileStoreError.message}`);
            }
            
            // 🔧 게시글에는 파일 참조 정보만 저장 (크기 최소화)
            const fileReference = {
                id: fileId,
                name: String(file.name || '').trim(),
                size: Number(file.size) || 0,
                type: String(file.type || '').trim(),
                uploadedAt: new Date().toISOString()
            };
            
            uploadedFiles.push(fileReference);
            console.log(`✅ 파일 참조 생성 완료: ${file.name}`);
            
        } catch (error) {
            console.error(`❌ 파일 처리 오류: ${file.name}`, error);
            alert(`파일 "${file.name}" 처리 중 오류가 발생했습니다.\n\n오류 내용: ${error.message}\n\n다른 파일을 선택하거나 8MB 이하 파일로 시도해주세요.`);
        }
    }
    
    return uploadedFiles;
}

/**
 * Firestore에 게시글 저장 - 호환성 개선 버전 (크기 제한 증가)
 */
async function saveResourcePost(postData) {
    try {
        if (!window.db) {
            throw new Error('Firebase 데이터베이스가 초기화되지 않았습니다');
        }
        
        // 🔧 파일 참조 정보만 저장 (크기 최소화)
        const cleanFiles = [];
        
        for (let i = 0; i < (postData.files || []).length; i++) {
            const file = postData.files[i];
            try {
                console.log(`🔧 파일 참조 정리 중 [${i}]: ${file.name}`);
                
                // 🔧 파일 참조 정보만 포함 (Base64 데이터 제외)
                const fileReference = {
                    id: String(file.id || '').trim(),
                    name: String(file.name || '').trim(),
                    size: Math.floor(Number(file.size) || 0),
                    type: String(file.type || '').trim(),
                    uploadedAt: String(file.uploadedAt || new Date().toISOString())
                };
                
                // 필수 데이터 검증
                if (!fileReference.id || !fileReference.name) {
                    throw new Error(`파일 [${i}]의 필수 정보가 누락되었습니다.`);
                }
                
                cleanFiles.push(fileReference);
                console.log(`✅ 파일 참조 정리 완료 [${i}]: ${fileReference.name} (ID: ${fileReference.id})`);
                
            } catch (fileError) {
                console.error(`❌ 파일 참조 정리 오류 [${i}]:`, fileError);
                throw new Error(`파일 "${file.name}" 참조 처리 중 오류: ${fileError.message}`);
            }
        }
        
        // 🔧 전체 게시글 데이터도 완전히 평면화
        const cleanPostData = {};
        
        // 기본 문자열 필드들
        cleanPostData.title = String(postData.title || '').trim();
        cleanPostData.content = String(postData.content || '').trim();
        cleanPostData.grades = Array.isArray(postData.grades) ? postData.grades : []; // 배열로 저장
        cleanPostData.subjects = Array.isArray(postData.subjects) ? postData.subjects : []; // 배열로 저장
        cleanPostData.module = String(postData.module || '').trim();
        cleanPostData.authorId = String(postData.authorId || '').trim();
        cleanPostData.authorName = String(postData.authorName || '').trim();
        cleanPostData.authorSchool = String(postData.authorSchool || '').trim();
        
        // 날짜 필드들 (Firestore Timestamp 객체로 변환)
        cleanPostData.createdAt = postData.createdAt || new Date();
        cleanPostData.updatedAt = new Date();
        
        // 숫자 필드
        cleanPostData.views = Math.floor(Number(postData.views) || 0);
        
        // 배열 필드 (likes) - 완전히 새로운 배열 생성
        const safeLikes = [];
        if (Array.isArray(postData.likes)) {
            postData.likes.forEach(like => {
                if (typeof like === 'string' || typeof like === 'number') {
                    safeLikes.push(String(like));
                }
            });
        }
        cleanPostData.likes = safeLikes;
        
        // 파일 배열
        cleanPostData.files = cleanFiles;
        
        // 🔧 최종 게시글 데이터 검증
        Object.keys(cleanPostData).forEach(key => {
            const value = cleanPostData[key];
            
            if (key === 'files' || key === 'likes' || key === 'grades' || key === 'subjects') {
                // 배열 필드는 별도 검증
                if (!Array.isArray(value)) {
                    throw new Error(`${key} 필드가 배열이 아닙니다.`);
                }
            } else if (key === 'createdAt' || key === 'updatedAt') {
                // 날짜 필드는 Date 객체 허용
                if (!(value instanceof Date)) {
                    throw new Error(`${key} 필드가 Date 객체가 아닙니다.`);
                }
            } else if (typeof value === 'object' && value !== null) {
                // 다른 모든 필드는 원시 타입만 허용
                console.error(`❌ 게시글 데이터에 객체 발견: ${key}`, typeof value, value);
                throw new Error(`게시글의 ${key} 필드에 객체가 포함되어 있습니다.`);
            }
        });
        
        console.log('🔧 게시글 데이터 평면화 완료');
        console.log('📊 게시글 필드 타입:', Object.keys(cleanPostData).map(k => `${k}: ${typeof cleanPostData[k]}`).join(', '));
        
        console.log('📤 Firestore 저장 시작, 파일 수:', cleanPostData.files.length);
        
        // 🔧 최종 데이터 검증 및 크기 검사
        if (cleanPostData.files.length > 0) {
            console.log('🔧 최종 파일 데이터 검증 시작...');
            
            // 각 파일의 데이터 무결성 검증
            cleanPostData.files.forEach((file, index) => {
                if (typeof file !== 'object' || file === null) {
                    throw new Error(`파일 [${index}] 데이터가 올바르지 않습니다.`);
                }
                
                // 모든 속성이 원시 타입인지 재검증
                Object.entries(file).forEach(([key, value]) => {
                    if (value !== null && typeof value === 'object') {
                        throw new Error(`파일 [${index}]의 ${key} 속성에 객체가 포함되어 있습니다.`);
                    }
                });
                
                console.log(`✅ 파일 [${index}] 검증 완료: ${file.name}`);
            });
        }
        
        // 🔧 파일 참조만 저장하므로 크기 부담 대폭 감소
        const totalReferenceSize = cleanPostData.files.reduce((sum, file) => {
            // 파일 참조 정보만 계산 (Base64 데이터 제외)
            const referenceSize = JSON.stringify(file).length;
            return sum + referenceSize;
        }, 0);
        
        console.log('📊 파일 참조 총 크기:', formatFileSize(totalReferenceSize));
        console.log('📊 게시글 파일 수:', cleanPostData.files.length);
        
        // 게시글 본문 크기 체크
        const postContentSize = JSON.stringify({
            title: cleanPostData.title,
            content: cleanPostData.content
        }).length;
        
        console.log('📊 게시글 본문 크기:', formatFileSize(postContentSize));
        
        // Firestore 문서 크기는 이제 매우 작아짐 (참조만 저장)
        if (totalReferenceSize > 100 * 1024) { // 100KB 제한 (매우 관대함)
            console.warn('⚠️ 파일 참조 크기가 큽니다:', formatFileSize(totalReferenceSize));
        }
        
        // 🔧 최종 Firestore 호환성 검증
        try {
            console.log('🔧 Firestore 호환성 최종 검증 시작...');
            
            // 1. JSON 직렬화 테스트
            const testSerialization = JSON.stringify(cleanPostData);
            console.log('✅ JSON 직렬화 테스트 통과');
            
            // 2. 크기 검증 (파일 참조만 저장하므로 매우 작음)
            if (testSerialization.length > 1 * 1024 * 1024) { // 1MB 제한 (Firestore 실제 제한)
                throw new Error('게시글 전체 크기가 Firestore 제한을 초과합니다.');
            }
            console.log(`✅ 크기 검증 통과: ${formatFileSize(testSerialization.length)} (매우 작음!)`);
            
            // 3. 역직렬화 테스트
            const testParse = JSON.parse(testSerialization);
            console.log('✅ JSON 역직렬화 테스트 통과');
            
            // 4. 파일 참조 배열 무결성 검증
            if (Array.isArray(testParse.files)) {
                testParse.files.forEach((fileRef, index) => {
                    if (typeof fileRef !== 'object' || fileRef === null) {
                        throw new Error(`파싱된 파일 참조 [${index}]이 객체가 아닙니다.`);
                    }
                    
                    // 필수 필드 검증
                    if (!fileRef.id || !fileRef.name) {
                        throw new Error(`파일 참조 [${index}]에 필수 정보가 없습니다.`);
                    }
                    
                    // 파일 참조에 base64Data가 없는지 확인 (있으면 안됨)
                    if (fileRef.base64Data) {
                        throw new Error(`파일 참조 [${index}]에 Base64 데이터가 포함되어 있습니다. (별도 저장되어야 함)`);
                    }
                });
                console.log(`✅ 파일 참조 배열 무결성 검증 통과: ${testParse.files.length}개 파일 참조`);
            }
            
            // 5. 최종 크기 확인
            const dataSize = new Blob([testSerialization]).size;
            console.log(`✅ 최종 게시글 크기: ${formatFileSize(dataSize)} (파일은 별도 저장)`);
            
            if (dataSize > 1048576) { // 1MB 제한
                throw new Error(`게시글 크기가 너무 큽니다: ${formatFileSize(dataSize)}`);
            }
            
            console.log('✅ 모든 Firestore 호환성 검증 통과');
            
        } catch (validationError) {
            console.error('❌ Firestore 호환성 검증 실패:', validationError);
            
            if (validationError.message.includes('JSON')) {
                throw new Error('데이터 직렬화에 실패했습니다. 파일을 다시 선택해주세요.');
            } else if (validationError.message.includes('크기')) {
                throw new Error('첨부파일이 너무 큽니다. 더 작은 파일을 선택해주세요.');
            } else if (validationError.message.includes('중첩')) {
                throw new Error('파일 데이터에 중첩된 객체가 포함되어 있습니다. 다른 파일을 선택해주세요.');
            } else {
                throw new Error(`데이터 검증 실패: ${validationError.message}`);
            }
        }
        
        const resourceCollection = window.collection(window.db, 'resourceShare');
        
        // 게시글 ID가 있으면 업데이트, 없으면 새로 생성
        if (postData.id) {
            const docRef = window.doc(window.db, 'resourceShare', postData.id);
            await window.updateDoc(docRef, cleanPostData);
            console.log('✅ 게시글 업데이트 완료, ID:', postData.id);
            return postData.id;
        } else {
            const docRef = await window.addDoc(resourceCollection, cleanPostData);
            console.log('✅ 게시글 저장 완료, ID:', docRef.id);
            return docRef.id;
        }
        
    } catch (error) {
        console.error('❌ Firestore 저장 오류:', error);
        
        // 상세한 오류 메시지 제공
        if (error.code === 'invalid-argument' || error.message.includes('nested entity')) {
            throw new Error('파일 데이터 형식에 문제가 있습니다. 다른 파일로 시도해보세요.');
        } else if (error.message.includes('size')) {
            throw new Error('파일 크기가 너무 큽니다. 더 작은 파일을 선택해주세요.');
        } else if (error.code === 'permission-denied') {
            throw new Error('저장 권한이 없습니다. 로그인 상태를 확인해주세요.');
        } else {
            throw new Error(`저장 실패: ${error.message}`);
        }
    }
}

/**
 * 게시글 제출 - 에러 핸들링 개선
 */
async function submitResourcePost(event) {
    event.preventDefault();
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
        // 버튼 비활성화
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 저장 중...';
        
        // 폼 데이터 수집
        const selectedGrades = window.getSelectedGrades ? window.getSelectedGrades() : [];
        const selectedSubjects = window.getSelectedSubjects ? window.getSelectedSubjects() : [];
        
        const formData = {
            title: document.getElementById('write-title').value.trim(),
            content: document.getElementById('write-content-hidden').value.trim() || document.getElementById('write-content').textContent.trim(),
            grades: selectedGrades, // 배열로 변경
            subjects: selectedSubjects, // 배열로 변경
            module: document.getElementById('write-module').value || ''
        };
        
        // 유효성 검사
        if (!formData.title || !formData.content || !formData.grades.length || !formData.subjects.length) {
            alert('필수 정보를 모두 입력해주세요.');
            return;
        }
        
        // 제목/내용 길이 제한
        if (formData.title.length > 100) {
            alert('제목은 100자 이내로 입력해주세요.');
            return;
        }
        
        if (formData.content.length > 10000) {
            alert('내용은 10000자 이내로 입력해주세요.');
            return;
        }
        
        // 현재 사용자 정보
        const currentUser = TeacherDashboard.teacherInfo;
        if (!currentUser) {
            alert('로그인 정보가 없습니다. 다시 로그인해주세요.');
            return;
        }
        
        // 파일 업로드 처리
        let uploadedFiles = [];
        if (ResourceShareState.uploadedFiles.length > 0) {
            submitBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 파일 처리 중...';
            
            try {
                uploadedFiles = await uploadResourceFiles(ResourceShareState.uploadedFiles);
                console.log('✅ 파일 처리 완료, 파일 수:', uploadedFiles.length);
            } catch (fileError) {
                console.error('❌ 파일 처리 오류:', fileError);
                alert('파일 처리 중 오류가 발생했습니다. 파일을 확인하고 다시 시도해주세요.');
                return;
            }
        }
        
        // 게시글 데이터 구성
        const postData = {
            ...formData,
            authorId: currentUser.id,
            authorName: currentUser.name,
            authorSchool: currentUser.school,
            files: uploadedFiles
        };
        
        // Firestore에 저장
        submitBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 저장 중...';
        
        try {
            await saveResourcePost(postData);
            
            alert('자료가 성공적으로 공유되었습니다!');
            
            // 목록으로 돌아가기
            ResourceShareState.currentView = 'list';
            ResourceShareState.uploadedFiles = [];
            await loadResourcePosts();
            
        } catch (saveError) {
            console.error('❌ 저장 오류:', saveError);
            alert(saveError.message || '자료 저장 중 오류가 발생했습니다.');
            return;
        }
        
    } catch (error) {
        console.error('❌ 자료 공유 오류:', error);
        alert('자료 공유 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
        // 제출 버튼 복원
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

/**
 * 게시글 상세보기
 */
async function viewResourcePost(postId) {
    try {
        // 조회수 증가
        await incrementPostViews(postId);
        
        // 게시글 데이터 가져오기
        const post = await getResourcePost(postId);
        if (!post) {
            alert('게시글을 찾을 수 없습니다.');
            return;
        }
        
        ResourceShareState.currentPost = post;
        ResourceShareState.currentView = 'view';
        
        // 상세보기 UI 렌더링
        renderResourcePostView(post);
        
        // 페이지 맨 위로 즉시 이동
        window.scrollTo(0, 0);
        
    } catch (error) {
        console.error('게시글 조회 오류:', error);
        alert('게시글을 불러오는 중 오류가 발생했습니다.');
    }
}

/**
 * 단일 게시글 조회
 */
async function getResourcePost(postId) {
    try {
        if (!window.db) {
            // 오프라인 모드 - 샘플 데이터에서 찾기
            const samplePosts = await getResourcePosts();
            return samplePosts.find(post => post.id === postId);
        }
        
        const docRef = window.doc(window.db, 'resourceShare', postId);
        const docSnap = await window.getDoc(docRef);
        
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt)
            };
        } else {
            return null;
        }
        
    } catch (error) {
        console.error('게시글 조회 오류:', error);
        return null;
    }
}

/**
 * 조회수 증가
 */
async function incrementPostViews(postId) {
    try {
        if (!window.db) return; // 오프라인 모드에서는 스킵
        
        const docRef = window.doc(window.db, 'resourceShare', postId);
        await window.updateDoc(docRef, {
            views: window.increment(1)
        });
        
    } catch (error) {
        console.error('조회수 증가 오류:', error);
    }
}

/**
 * 게시글 상세보기 UI 렌더링
 */
function renderResourcePostView(post) {
    const contentArea = document.getElementById('resource-content');
    if (typeof window.unmountTeacherResourcePostList === 'function') {
        window.unmountTeacherResourcePostList(contentArea);
    }
    const currentUser = TeacherDashboard.teacherInfo;
    const isAuthor = post.authorId === currentUser.id;
    const isAdmin = currentUser.role === 'admin';
    const canEditDelete = isAuthor || isAdmin;
    const hasLiked = post.likes && post.likes.includes(currentUser.id);
    
    let filesHTML = '';
    if (post.files && post.files.length > 0) {
        filesHTML = `
            <div class="post-files">
                <h4><i class='bx bx-paperclip'></i> 첨부파일</h4>
                <div class="file-list">
        `;
        
        post.files.forEach((file, index) => {
            filesHTML += `
                <div class="file-item">
                    <div class="file-info">
                        <i class='bx bx-file'></i>
                        <span class="file-name">${file.name}</span>
                        <span class="file-size">(${formatFileSize(file.size)})</span>
                    </div>
                    <button class="btn btn-sm btn-primary" onclick="downloadResourceFile('${post.id}', ${index}, '${file.name}')" title="다운로드">
                        <i class='bx bx-download'></i> 다운로드
                    </button>
                </div>
            `;
        });
        
        filesHTML += `
                </div>
            </div>
        `;
    }
    
    contentArea.innerHTML = `
        <!-- 🔥 제목 섹션 - 목록으로 버튼 포함 -->
        <div class="resource-post-title-section">
            <div class="title-section-header">
                <h1 class="resource-post-main-title">
                    ${post.title}${post.files && post.files.length > 0 ? ' <i class="bx bx-paperclip file-icon-detail" title="첨부파일"></i>' : ''}
                </h1>
                <button class="btn btn-secondary back-btn" onclick="backToResourceList()">
                    <i class="bx bx-arrow-back"></i> 목록으로
                </button>
            </div>
            <div class="resource-post-meta-info">
                <div class="resource-meta-items">
                    <span class="resource-meta-item">
                        <i class='bx bx-user'></i> ${post.authorName} (${post.authorSchool})
                    </span>
                    <span class="resource-meta-item">
                        <i class='bx bx-time'></i> ${formatDate(post.createdAt)}
                    </span>
                    <span class="resource-meta-item">
                        <i class='bx bx-show'></i> 조회 ${post.views || 0}
                    </span>
                </div>
                <div class="resource-meta-badges">
                    ${post.grades && Array.isArray(post.grades) && post.grades.length > 0 
                        ? post.grades.map(grade => createGradeTag(grade)).join(' ')
                        : post.grade 
                            ? createGradeTag(post.grade.includes('학년') || post.grade === '공통' ? post.grade : post.grade + '학년')
                            : createGradeTag(null)
                    }
                    ${post.subjects && Array.isArray(post.subjects) && post.subjects.length > 0
                        ? post.subjects.map(subject => createSubjectTag(subject)).join(' ')
                        : createSubjectTag(post.subject)
                    }
                    ${createModuleTag(post.module)}
                </div>
            </div>
        </div>

        <!-- 🔥 내용 섹션 - 명확한 구분 -->
        <div class="resource-post-content-section">
            <div class="resource-post-content-title">
                <i class='bx bx-file-blank'></i> 게시글 내용
            </div>
            <div class="resource-post-main-content">
                ${post.content.replace(/^\s+/gm, '').replace(/\n/g, '<br>').trim()}
            </div>
        </div>

        <!-- 첨부파일 -->
        ${filesHTML}

        <!-- 게시글 액션 -->
        <div class="post-actions-bottom">
            <button class="btn ${hasLiked ? 'btn-danger' : 'btn-outline'} like-btn" onclick="toggleResourceLike('${post.id}')">
                <i class='bx ${hasLiked ? 'bxs-heart' : 'bx-heart'}'></i>
                좋아요 <span class="like-count">${post.likes ? post.likes.length : 0}</span>
            </button>
            ${canEditDelete ? `
                <div class="post-manage-actions">
                    <button class="btn btn-secondary" onclick="editResourcePost('${post.id}')">
                        <i class="bx bx-edit"></i> 수정
                    </button>
                    <button class="btn btn-danger" onclick="deleteResourcePost('${post.id}')">
                        <i class="bx bx-trash"></i> 삭제${isAdmin && !isAuthor ? ' (관리자)' : ''}
                    </button>
                </div>
            ` : ''}
        </div>

        <!-- 댓글 섹션 -->
        <div id="comments-section">
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <p>댓글을 불러오는 중...</p>
            </div>
        </div>
    `;
    
    // 댓글 로드
    loadResourceComments(post.id);
}

/**
 * 🔧 파일 다운로드 (별도 컬렉션에서 가져오기)
 */
async function downloadResourceFile(postId, fileIndex, fileName) {
    try {
        const post = ResourceShareState.currentPost;
        if (!post || !post.files || !post.files[fileIndex]) {
            alert('파일을 찾을 수 없습니다.');
            return;
        }
        
        const fileReference = post.files[fileIndex];
        const fileId = fileReference.id;
        
        if (!fileId) {
            alert('파일 ID를 찾을 수 없습니다.');
            return;
        }
        
        console.log(`🔧 파일 다운로드 시작: ${fileName} (ID: ${fileId})`);
        
        // 🔧 청크 방식으로 분할 저장된 파일 데이터 가져오기
        try {
            // 1. 파일 메타데이터 가져오기
            const fileDocRef = window.doc(window.db, 'resourceFiles', fileId);
            const fileDoc = await window.getDoc(fileDocRef);
            
            if (!fileDoc.exists()) {
                throw new Error('파일 데이터를 찾을 수 없습니다.');
            }
            
            const fileMetadata = fileDoc.data();
            const totalChunks = fileMetadata.totalChunks;
            
            if (!totalChunks || totalChunks === 0) {
                throw new Error('파일 청크 정보가 없습니다.');
            }
            
            console.log(`🔧 파일 청크 복원 시작: ${totalChunks}개 청크`);
            
            // 2. 모든 청크 데이터 가져오기
            const chunkPromises = [];
            for (let i = 0; i < totalChunks; i++) {
                const chunkDocRef = window.doc(window.db, 'fileChunks', `${fileId}_chunk_${i}`);
                chunkPromises.push(window.getDoc(chunkDocRef));
            }
            
            const chunkDocs = await Promise.all(chunkPromises);
            
            // 3. 청크들을 순서대로 조합
            let base64Data = '';
            for (let i = 0; i < totalChunks; i++) {
                const chunkDoc = chunkDocs[i];
                if (!chunkDoc.exists()) {
                    throw new Error(`청크 ${i}를 찾을 수 없습니다.`);
                }
                
                const chunkData = chunkDoc.data();
                base64Data += chunkData.data;
                console.log(`✅ 청크 ${i + 1}/${totalChunks} 로드 완료`);
            }
            
            console.log(`✅ 전체 파일 데이터 복원 완료: ${formatFileSize(base64Data.length)}`);
            
            // 4. Base64를 Blob으로 변환
            const binaryString = atob(base64Data);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            
            // 5. MIME 타입 결정 및 다운로드
            let mimeType = fileReference.type || 'application/octet-stream';
            const blob = new Blob([bytes], { type: mimeType });
            
            // 다운로드 링크 생성
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            console.log(`✅ 파일 다운로드 완료: ${fileName}`);
            
        } catch (fileLoadError) {
            console.error('❌ 파일 로드 오류:', fileLoadError);
            alert(`파일을 불러올 수 없습니다: ${fileLoadError.message}`);
        }
        
    } catch (error) {
        console.error('❌ 파일 다운로드 오류:', error);
        alert('파일 다운로드 중 오류가 발생했습니다.');
    }
}

/**
 * 목록으로 돌아가기
 */
function backToResourceList() {
    ResourceShareState.currentView = 'list';
    ResourceShareState.currentPost = null;
    loadResourcePosts();
}

/**
 * 좋아요 토글
 */
async function toggleResourceLike(postId) {
    try {
        if (!window.db) {
            alert('오프라인 모드에서는 좋아요 기능을 사용할 수 없습니다.');
            return;
        }
        
        const currentUser = TeacherDashboard.teacherInfo;
        const docRef = window.doc(window.db, 'resourceShare', postId);
        
        // 현재 좋아요 상태 확인
        const post = ResourceShareState.currentPost;
        const hasLiked = post.likes && post.likes.includes(currentUser.id);
        
        if (hasLiked) {
            // 좋아요 취소
            await window.updateDoc(docRef, {
                likes: window.arrayRemove(currentUser.id)
            });
            post.likes = post.likes.filter(id => id !== currentUser.id);
        } else {
            // 좋아요 추가
            await window.updateDoc(docRef, {
                likes: window.arrayUnion(currentUser.id)
            });
            if (!post.likes) post.likes = [];
            post.likes.push(currentUser.id);
        }
        
        // UI 업데이트
        const likeBtn = document.querySelector('.like-btn');
        const likeCount = document.querySelector('.like-count');
        
        if (likeBtn && likeCount) {
            const newHasLiked = !hasLiked;
            likeBtn.className = `btn ${newHasLiked ? 'btn-danger' : 'btn-outline'} like-btn`;
            likeBtn.innerHTML = `
                <i class='bx ${newHasLiked ? 'bxs-heart' : 'bx-heart'}'></i>
                좋아요 <span class="like-count">${post.likes.length}</span>
            `;
        }
        
    } catch (error) {
        console.error('좋아요 처리 오류:', error);
        alert('좋아요 처리 중 오류가 발생했습니다.');
    }
}

/**
 * 댓글 로드
 */
async function loadResourceComments(postId) {
    try {
        const commentsSection = document.getElementById('comments-section');
        
        // 댓글 섹션 기본 구조
        commentsSection.innerHTML = `
            <div class="comments-section">
                <h4><i class='bx bx-comment'></i> 댓글</h4>
                
                <!-- 댓글 목록 -->
                <div id="comments-list" class="comments-list">
                    <div class="no-comments">
                        <p>첫 번째 댓글을 작성해보세요!</p>
                    </div>
                </div>
                
                <!-- 댓글 작성 폼 -->
                <div class="comment-form">
                    <textarea id="comment-content" placeholder="댓글을 작성해주세요..." rows="3"></textarea>
                    <button class="comment-submit-btn" onclick="submitResourceComment('${postId}')">
                        <i class='bx bx-send'></i> 댓글 등록
                    </button>
                </div>
            </div>
        `;
        
        // 실제 환경에서는 Firestore에서 댓글 로드
        if (window.db) {
            try {
                const post = await getResourcePost(postId);
                if (post && post.comments && Array.isArray(post.comments)) {
                    renderCommentsList(post.comments);
                }
            } catch (error) {
                console.log('댓글 로드 중 오류:', error);
            }
        }
        
    } catch (error) {
        console.error('댓글 로드 오류:', error);
    }
}

/**
 * 댓글 작성
 */
async function submitResourceComment(postId) {
    try {
        const content = document.getElementById('comment-content').value.trim();
        if (!content) {
            alert('댓글 내용을 입력해주세요.');
            return;
        }
        
        const currentUser = TeacherDashboard.teacherInfo;
        
        const comment = {
            id: Date.now().toString(),
            content: content,
            authorName: currentUser.name,
            authorSchool: currentUser.school,
            authorId: String(currentUser.id), // 문자열로 명시적 변환
            createdAt: new Date()
        };

        // 실제 환경에서는 Firestore에 댓글 저장
        if (window.db) {
            try {
                const postRef = window.doc(window.db, 'resourceShare', postId);
                await window.updateDoc(postRef, {
                    comments: window.arrayUnion(comment)
                });
                
                // 게시글 댓글수 업데이트
                const post = ResourceShareState.currentPost;
                if (post) {
                    if (!post.comments) post.comments = [];
                    post.comments.push(comment);
                    renderCommentsList(post.comments);
                }
                
            } catch (error) {
                console.error('댓글 저장 오류:', error);
                alert('댓글 저장 중 오류가 발생했습니다.');
                return;
            }
        }
        
        // UI 업데이트
        document.getElementById('comment-content').value = '';
        
        // 알림 메시지를 더 부드럽게 표시
        const alertDiv = document.createElement('div');
        alertDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #28a745;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 9999;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        `;
        alertDiv.textContent = '댓글이 작성되었습니다!';
        document.body.appendChild(alertDiv);
        
        // 3초 후 알림 제거
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.parentNode.removeChild(alertDiv);
            }
        }, 3000);
        
    } catch (error) {
        console.error('댓글 작성 오류:', error);
        alert('댓글 작성 중 오류가 발생했습니다.');
    }
}

/**
 * 댓글 목록 렌더링
 */
function renderCommentsList(comments) {
    const commentsList = document.getElementById('comments-list');
    
    if (!comments || comments.length === 0) {
        commentsList.innerHTML = `
            <div class="no-comments">
                <p>첫 번째 댓글을 작성해보세요!</p>
            </div>
        `;
        return;
    }
    
    const currentUser = TeacherDashboard.teacherInfo;
    
    let commentsHTML = '';
    comments.forEach((comment, index) => {
        // 댓글 날짜 처리 - 다양한 형태의 날짜 데이터 지원
        let commentDate;
        if (comment.createdAt) {
            if (typeof comment.createdAt.toDate === 'function') {
                // Firestore Timestamp
                commentDate = comment.createdAt.toDate();
            } else if (comment.createdAt instanceof Date) {
                // 이미 Date 객체
                commentDate = comment.createdAt;
            } else {
                // 문자열이나 숫자
                commentDate = new Date(comment.createdAt);
            }
        } else {
            commentDate = new Date(); // 기본값
        }
        
        // 현재 사용자가 댓글 작성자인지 또는 관리자인지 확인 (더 안전한 비교)
        const isCommentAuthor = comment.authorId && 
                               (String(comment.authorId) === String(currentUser.id) || 
                                comment.authorId == currentUser.id);
        const isAdmin = currentUser.role === 'admin';
        const canEditDelete = isCommentAuthor || isAdmin;
        
        commentsHTML += `
            <div class="comment-item" data-comment-id="${comment.id}" data-comment-index="${index}">
                <div class="comment-header">
                    <div class="comment-author-info">
                        <div class="author-line">
                            <span class="comment-author">${comment.authorName}</span>
                            <span class="comment-school">${comment.authorSchool}</span>
                        </div>
                        <span class="comment-date">${formatDate(commentDate)}</span>
                    </div>
                    ${canEditDelete ? `
                        <div class="comment-actions">
                            <button class="btn-icon comment-edit-btn" onclick="editComment('${comment.id}', ${index})" title="댓글 수정">
                                <i class='bx bx-edit'></i>
                            </button>
                            <button class="btn-icon comment-delete-btn" onclick="deleteComment('${comment.id}', ${index})" title="댓글 삭제">
                                <i class='bx bx-trash'></i>
                            </button>
                        </div>
                    ` : ''}
                </div>
                <div class="comment-content" id="comment-content-${comment.id}">${comment.content}</div>
                
                <!-- 댓글 수정 폼 (처음에는 숨김) -->
                <div class="comment-edit-form" id="comment-edit-form-${comment.id}" style="display: none;">
                    <textarea class="comment-edit-textarea" id="comment-edit-textarea-${comment.id}">${comment.content}</textarea>
                    <div class="comment-edit-actions">
                        <button class="btn btn-primary" onclick="saveCommentEdit('${comment.id}', ${index})">
                            <i class='bx bx-check'></i> 저장
                        </button>
                        <button class="btn btn-secondary" onclick="cancelCommentEdit('${comment.id}')">
                            <i class='bx bx-x'></i> 취소
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    commentsList.innerHTML = commentsHTML;
}

/**
 * 댓글 수정 시작
 */
function editComment(commentId, commentIndex) {
    try {
        // 댓글 내용 영역 숨기기
        const contentElement = document.getElementById(`comment-content-${commentId}`);
        const editFormElement = document.getElementById(`comment-edit-form-${commentId}`);
        
        if (contentElement && editFormElement) {
            contentElement.style.display = 'none';
            editFormElement.style.display = 'block';
            
            // 텍스트영역에 포커스
            const textarea = document.getElementById(`comment-edit-textarea-${commentId}`);
            if (textarea) {
                textarea.focus();
                textarea.select();
            }
        }
    } catch (error) {
        console.error('댓글 수정 시작 오류:', error);
        alert('댓글 수정을 시작할 수 없습니다.');
    }
}

/**
 * 댓글 수정 취소
 */
function cancelCommentEdit(commentId) {
    try {
        // 댓글 내용 영역 다시 보이기
        const contentElement = document.getElementById(`comment-content-${commentId}`);
        const editFormElement = document.getElementById(`comment-edit-form-${commentId}`);
        
        if (contentElement && editFormElement) {
            contentElement.style.display = 'block';
            editFormElement.style.display = 'none';
        }
    } catch (error) {
        console.error('댓글 수정 취소 오류:', error);
    }
}

/**
 * 댓글 수정 저장
 */
async function saveCommentEdit(commentId, commentIndex) {
    try {
        const textarea = document.getElementById(`comment-edit-textarea-${commentId}`);
        if (!textarea) {
            alert('수정할 내용을 찾을 수 없습니다.');
            return;
        }
        
        const newContent = textarea.value.trim();
        if (!newContent) {
            alert('댓글 내용을 입력해주세요.');
            return;
        }
        
        // 현재 게시글과 댓글 데이터 가져오기
        const post = ResourceShareState.currentPost;
        if (!post || !post.comments || !post.comments[commentIndex]) {
            alert('댓글 정보를 찾을 수 없습니다.');
            return;
        }
        
        // 댓글 업데이트
        post.comments[commentIndex].content = newContent;
        post.comments[commentIndex].updatedAt = new Date();
        
        // Firestore에 저장
        if (window.db) {
            const postRef = window.doc(window.db, 'resourceShare', post.id);
            await window.updateDoc(postRef, {
                comments: post.comments
            });
        }
        
        // UI 업데이트
        const contentElement = document.getElementById(`comment-content-${commentId}`);
        const editFormElement = document.getElementById(`comment-edit-form-${commentId}`);
        
        if (contentElement && editFormElement) {
            contentElement.innerHTML = newContent;
            contentElement.style.display = 'block';
            editFormElement.style.display = 'none';
        }
        
        // 성공 알림
        const alertDiv = document.createElement('div');
        alertDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #28a745;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 9999;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        `;
        alertDiv.textContent = '댓글이 수정되었습니다!';
        document.body.appendChild(alertDiv);
        
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.parentNode.removeChild(alertDiv);
            }
        }, 3000);
        
    } catch (error) {
        console.error('댓글 수정 저장 오류:', error);
        alert('댓글 수정 중 오류가 발생했습니다.');
    }
}

/**
 * 댓글 삭제
 */
async function deleteComment(commentId, commentIndex) {
    try {
        if (!confirm('정말로 이 댓글을 삭제하시겠습니까?')) {
            return;
        }
        
        // 현재 게시글과 댓글 데이터 가져오기
        const post = ResourceShareState.currentPost;
        if (!post || !post.comments || !post.comments[commentIndex]) {
            alert('댓글 정보를 찾을 수 없습니다.');
            return;
        }
        
        // 댓글 배열에서 제거
        post.comments.splice(commentIndex, 1);
        
        // Firestore에 저장
        if (window.db) {
            const postRef = window.doc(window.db, 'resourceShare', post.id);
            await window.updateDoc(postRef, {
                comments: post.comments
            });
        }
        
        // 댓글 목록 다시 렌더링
        renderCommentsList(post.comments);
        
        // 성공 알림
        const alertDiv = document.createElement('div');
        alertDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #dc3545;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 9999;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        `;
        alertDiv.textContent = '댓글이 삭제되었습니다!';
        document.body.appendChild(alertDiv);
        
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.parentNode.removeChild(alertDiv);
            }
        }, 3000);
        
    } catch (error) {
        console.error('댓글 삭제 오류:', error);
        alert('댓글 삭제 중 오류가 발생했습니다.');
    }
}

/**
 * 게시글 수정 함수
 */
async function editResourcePost(postId) {
    try {
        console.log('📝 게시글 수정 시작:', postId);
        
        // 현재 게시글 데이터 가져오기
        const post = await getResourcePost(postId);
        if (!post) {
            alert('게시글을 찾을 수 없습니다.');
            return;
        }
        
        // 작성자 권한 확인
        const currentUser = TeacherDashboard.teacherInfo;
        const isAuthor = post.authorId === currentUser.id;
        const isAdmin = currentUser.role === 'admin';
        
        if (!isAuthor && !isAdmin) {
            alert('게시글을 수정할 권한이 없습니다.');
            return;
        }
        
        // 수정 화면으로 전환
        showResourceEdit(post);
        
    } catch (error) {
        console.error('게시글 수정 준비 오류:', error);
        alert('게시글 수정을 준비하는 중 오류가 발생했습니다.');
    }
}

/**
 * 게시글 수정 화면 표시
 */
function showResourceEdit(post) {
    ResourceShareState.currentView = 'edit';
    ResourceShareState.currentPost = post;
    ResourceShareState.uploadedFiles = []; // 새로 업로드할 파일 목록

    const contentArea = document.getElementById('resource-content');
    if (typeof window.unmountTeacherResourcePostList === 'function') {
        window.unmountTeacherResourcePostList(contentArea);
    }
    contentArea.innerHTML = `
        <div class="resource-write">
            <div class="write-header-container">
                <div class="write-header-box">
                    <div class="write-header-content">
                        <i class='bx bx-edit-alt write-icon'></i>
                        <h3 class="write-title">자료 수정하기</h3>
                    </div>
                    <p class="write-subtitle">기존 자료의 내용을 수정하거나 파일을 추가/제거할 수 있습니다</p>
                </div>
            </div>
            
            <form id="resource-edit-form" class="write-form">
                <!-- 학년, 교과, 활용모듈을 가로 한줄로 배치 -->
                <div class="form-row horizontal-fields">
                    <div class="form-group">
                        <label for="edit-grade">학년 * <span class="help-text">(최대 3개까지 선택 가능)</span></label>
                        <select id="edit-grade" class="multi-select-dropdown">
                            <option value="">학년을 선택하세요</option>
                            <option value="3학년">3학년</option>
                            <option value="4학년">4학년</option>
                            <option value="5학년">5학년</option>
                            <option value="6학년">6학년</option>
                            <option value="3-6학년">3-6학년</option>
                        </select>
                        <div class="selected-subjects" id="edit-selected-grades">
                            <span class="no-selection">학년을 선택해주세요 (최대 3개)</span>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="edit-subject">교과 * <span class="help-text">(최대 5개까지 선택 가능)</span></label>
                        <select id="edit-subject" class="multi-select-dropdown">
                            <option value="">교과를 선택하세요</option>
                            <option value="국어">국어</option>
                            <option value="수학">수학</option>
                            <option value="사회">사회</option>
                            <option value="과학">과학</option>
                            <option value="도덕">도덕</option>
                            <option value="체육">체육</option>
                            <option value="음악">음악</option>
                            <option value="미술">미술</option>
                            <option value="실과">실과</option>
                            <option value="영어">영어</option>
                            <option value="창체">창체</option>
                        </select>
                        <div class="selected-subjects" id="edit-selected-subjects">
                            <span class="no-selection">교과를 선택해주세요 (최대 5개)</span>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="edit-module">활용 모듈</label>
                        <select id="edit-module">
                            <option value="">선택하세요</option>
                            <option value="감정나침반" ${post.module === '감정나침반' ? 'selected' : ''}>감정나침반</option>
                            <option value="HTP 마음그림여행" ${post.module === 'HTP 마음그림여행' ? 'selected' : ''}>HTP 마음그림여행</option>
                            <option value="SCT 생각탐험수첩" ${post.module === 'SCT 생각탐험수첩' ? 'selected' : ''}>SCT 생각탐험수첩</option>
                            <option value="고민망원경" ${post.module === '고민망원경' ? 'selected' : ''}>고민망원경</option>
                            <option value="성격돋보기" ${post.module === '성격돋보기' ? 'selected' : ''}>성격돋보기</option>
                            <option value="교우관계지도" ${post.module === '교우관계지도' ? 'selected' : ''}>교우관계지도</option>
                            <option value="종합활용" ${post.module === '종합활용' ? 'selected' : ''}>종합활용</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="edit-title">제목 *</label>
                    <input type="text" id="edit-title" required maxlength="100" placeholder="자료의 제목을 입력하세요" value="${escapeHtml(post.title)}">
                </div>
                
                <div class="form-group">
                    <label for="edit-content">내용 *</label>
                    <div class="rich-editor-container">
                                                 <div class="editor-toolbar">
                             <!-- 툴바 행: 순서 재배치 -->
                             <div class="toolbar-row">
                                 <!-- 왼쪽 그룹: 폰트 → 서식 → 색상/목록 순서 -->
                                 <div class="toolbar-left-group">
                                     <!-- 1. 폰트/크기 선택 -->
                                     <select class="font-family-select" onchange="formatEditText('fontName', this.value)" title="글꼴">
                                         <option value="맑은 고딕" selected>맑은 고딕</option>
                                         <option value="나눔고딕">나눔고딕</option>
                                         <option value="돋움">돋움</option>
                                         <option value="굴림">굴림</option>
                                         <option value="바탕">바탕</option>
                                         <option value="궁서">궁서</option>
                                     </select>
                                     <select class="font-size-select" onchange="formatEditText('fontSize', this.value)" title="글자 크기">
                                         <option value="8pt">8pt</option>
                                         <option value="9pt">9pt</option>
                                         <option value="10pt">10pt</option>
                                         <option value="11pt" selected>11pt</option>
                                         <option value="12pt">12pt</option>
                                         <option value="14pt">14pt</option>
                                         <option value="16pt">16pt</option>
                                         <option value="18pt">18pt</option>
                                         <option value="20pt">20pt</option>
                                         <option value="24pt">24pt</option>
                                     </select>
                                     
                                     <!-- 2. 기본 서식 -->
                                     <div class="toolbar-group">
                                         <button type="button" class="toolbar-btn" onclick="formatEditText('bold')" title="굵게">
                                             <i class='bx bx-bold'></i>
                                         </button>
                                         <button type="button" class="toolbar-btn" onclick="formatEditText('italic')" title="기울임">
                                             <i class='bx bx-italic'></i>
                                         </button>
                                         <button type="button" class="toolbar-btn" onclick="formatEditText('underline')" title="밑줄">
                                             <i class='bx bx-underline'></i>
                                         </button>
                                     </div>
                                     
                                     <!-- 3. 색상 -->
                                     <div class="toolbar-group">
                                         <span class="color-label" style="font-size: 10px; color: #6b7280; margin-right: 2px;">색상</span>
                                         <div class="color-palette">
                                             <button type="button" class="color-btn active" data-color="#000000" onclick="selectColor(this, 'formatEditText')" title="검은색" style="background-color: #000000;"></button>
                                             <button type="button" class="color-btn" data-color="#dc2626" onclick="selectColor(this, 'formatEditText')" title="빨간색" style="background-color: #dc2626;"></button>
                                             <button type="button" class="color-btn" data-color="#ea580c" onclick="selectColor(this, 'formatEditText')" title="주황색" style="background-color: #ea580c;"></button>
                                             <button type="button" class="color-btn" data-color="#ca8a04" onclick="selectColor(this, 'formatEditText')" title="노란색" style="background-color: #ca8a04;"></button>
                                             <button type="button" class="color-btn" data-color="#16a34a" onclick="selectColor(this, 'formatEditText')" title="초록색" style="background-color: #16a34a;"></button>
                                             <button type="button" class="color-btn" data-color="#2563eb" onclick="selectColor(this, 'formatEditText')" title="파란색" style="background-color: #2563eb;"></button>
                                             <button type="button" class="color-btn" data-color="#7c3aed" onclick="selectColor(this, 'formatEditText')" title="보라색" style="background-color: #7c3aed;"></button>
                                             <button type="button" class="color-btn" data-color="#64748b" onclick="selectColor(this, 'formatEditText')" title="회색" style="background-color: #64748b;"></button>
                                         </div>
                                     </div>
                                     
                                     <!-- 4. 목록 -->
                                     <div class="toolbar-group">
                                         <button type="button" class="toolbar-btn" onclick="formatEditText('insertUnorderedList')" title="불릿 목록">
                                             <i class='bx bx-list-ul'></i>
                                         </button>
                                         <button type="button" class="toolbar-btn" onclick="formatEditText('insertOrderedList')" title="번호 목록">
                                             <i class='bx bx-list-ol'></i>
                                         </button>
                                     </div>
                                 </div>
                                 
                                 <!-- 오른쪽은 비워둠 -->
                                 <div class="toolbar-right-group">
                                 </div>
                             </div>
                         </div>
                        <div id="edit-content" class="rich-editor" contenteditable="true">${post.content}</div>
                        <input type="hidden" id="edit-content-hidden" required>
                    </div>
                </div>
                
                <!-- 기존 첨부파일 -->
                ${post.files && post.files.length > 0 ? `
                <div class="form-group">
                    <label>기존 첨부파일</label>
                    <div id="existing-files" class="existing-files">
                        ${post.files.map((file, index) => `
                            <div class="file-item existing-file" data-index="${index}">
                                <div class="file-info">
                                    <i class='bx bx-file'></i>
                                    <span class="file-name">${file.name}</span>
                                    <span class="file-size">(${formatFileSize(file.size)})</span>
                                </div>
                                <button type="button" class="btn-remove" onclick="removeExistingFile(${index})" title="파일 제거">
                                    <i class='bx bx-x'></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}
                
                <div class="form-group">
                    <label for="edit-files">새 첨부파일 추가</label>
                    <div class="file-upload-area">
                        <input type="file" id="edit-files" multiple accept=".hwpx,.hwp,.pdf,.ppt,.pptx,.jpg,.jpeg" onchange="handleEditFileSelect(this)">
                        <div class="file-upload-text">
                            <i class='bx bx-cloud-upload'></i>
                            <p>추가할 파일을 선택하거나 여기에 드래그하세요</p>
                            <small>HWPX, HWP, PDF, PPT, JPG (최대 8MB, 3개까지)</small>
                        </div>
                    </div>
                    <div id="new-file-list" class="file-list"></div>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="cancelResourceEdit()">
                        <i class='bx bx-x'></i> 취소
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class='bx bx-check'></i> 수정 완료
                    </button>
                </div>
            </form>
        </div>
    `;

    // 폼 제출 이벤트
    document.getElementById('resource-edit-form').addEventListener('submit', submitResourceEdit);
    
    // 리치 에디터 설정 (편집용) - DOM 생성 후 안정적으로 초기화
    setTimeout(() => {
        setupEditRichEditor();
        
        // 에디터 내용 초기화 확인 (중복 방지)
        const editor = document.getElementById('edit-content');
        const hiddenInput = document.getElementById('edit-content-hidden');
        const titleInput = document.getElementById('edit-title');
        
        if (editor && hiddenInput) {
            // hidden input에 에디터의 현재 내용만 설정
            hiddenInput.value = editor.innerHTML;
            console.log('📝 수정 에디터 초기화 완료 - 내용 길이:', hiddenInput.value.length);
        }
        
        // 제목 필드 값 확인 및 재설정 (혹시 값이 안 들어갔을 경우 대비)
        if (titleInput && !titleInput.value) {
            titleInput.value = post.title || '';
            console.log('📝 제목 필드 재설정:', post.title);
        }
    }, 100);
    
    // 파일 드래그 앤 드롭 기능
    setupEditFileDragAndDrop();
    
    // 다중 선택 기능 설정 (수정용)
    setupEditTagPreview(post);
    
    // 페이지 맨 위로 스크롤
    window.scrollTo(0, 0);
}

/**
 * 수정용 태그 미리보기 및 다중 선택 기능 설정
 */
function setupEditTagPreview(post) {
    const gradeSelect = document.getElementById('edit-grade');
    const subjectSelect = document.getElementById('edit-subject');
    const moduleSelect = document.getElementById('edit-module');
    
    if (!gradeSelect || !subjectSelect || !moduleSelect) {
        console.warn('수정용 태그 미리보기 요소들을 찾을 수 없습니다.');
        return;
    }
    
    // 선택된 학년들과 교과들을 저장할 배열
    let selectedGrades = [];
    let selectedSubjects = [];
    
    // 기존 데이터로 초기화
    if (post.grades && Array.isArray(post.grades)) {
        selectedGrades = [...post.grades];
    } else if (post.grade) {
        selectedGrades = [post.grade];
    }
    
    if (post.subjects && Array.isArray(post.subjects)) {
        selectedSubjects = [...post.subjects];
    } else if (post.subject) {
        selectedSubjects = [post.subject];
    }
    
    // 학년 선택 관리 함수
    function setupEditGradeSelection() {
        const selectedGradesContainer = document.getElementById('edit-selected-grades');
        
        // 드롭다운 변경 이벤트
        gradeSelect.addEventListener('change', function() {
            const selectedValue = this.value;
            
            if (selectedValue && !selectedGrades.includes(selectedValue)) {
                // 3개 초과 선택 방지
                if (selectedGrades.length >= 3) {
                    alert('학년은 최대 3개까지만 선택할 수 있습니다.');
                    this.value = ''; // 드롭다운 초기화
                    return;
                }
                
                // 선택된 학년 추가
                selectedGrades.push(selectedValue);
                updateSelectedGradesDisplay();
            }
            
            // 드롭다운 초기화
            this.value = '';
        });
        
        function updateSelectedGradesDisplay() {
            if (selectedGrades.length === 0) {
                selectedGradesContainer.innerHTML = '<span class="no-selection">학년을 선택해주세요 (최대 3개)</span>';
            } else {
                        const gradeTags = selectedGrades.map(grade => {
            const gradeNum = grade.replace('학년', '');
            const gradeClass = `grade-${gradeNum}`;
            return `<span class="selected-subject-tag selected-grade-tag ${gradeClass}" onclick="removeEditGrade('${grade}')">${grade} <i class="bx bx-x"></i></span>`;
        }).join('');
                selectedGradesContainer.innerHTML = gradeTags;
            }
        }
        
        // 학년 제거 함수를 전역으로 등록
        window.removeEditGrade = function(grade) {
            selectedGrades = selectedGrades.filter(g => g !== grade);
            updateSelectedGradesDisplay();
        };
        
        // 초기 표시 설정
        updateSelectedGradesDisplay();
    }
    
    // 교과 선택 관리 함수
    function setupEditSubjectSelection() {
        const selectedSubjectsContainer = document.getElementById('edit-selected-subjects');
        
        // 드롭다운 변경 이벤트
        subjectSelect.addEventListener('change', function() {
            const selectedValue = this.value;
            
            if (selectedValue && !selectedSubjects.includes(selectedValue)) {
                // 5개 초과 선택 방지
                if (selectedSubjects.length >= 5) {
                    alert('교과는 최대 5개까지만 선택할 수 있습니다.');
                    this.value = ''; // 드롭다운 초기화
                    return;
                }
                
                // 선택된 교과 추가
                selectedSubjects.push(selectedValue);
                updateSelectedSubjectsDisplay();
            }
            
            // 드롭다운 초기화
            this.value = '';
        });
        
        function updateSelectedSubjectsDisplay() {
            if (selectedSubjects.length === 0) {
                selectedSubjectsContainer.innerHTML = '<span class="no-selection">교과를 선택해주세요 (최대 5개)</span>';
            } else {
                const subjectTags = selectedSubjects.map(subject => 
                    `<span class="selected-subject-tag" onclick="removeEditSubject('${subject}')">${subject} <i class="bx bx-x"></i></span>`
                ).join('');
                selectedSubjectsContainer.innerHTML = subjectTags;
            }
        }
        
        // 교과 제거 함수를 전역으로 등록
        window.removeEditSubject = function(subject) {
            selectedSubjects = selectedSubjects.filter(s => s !== subject);
            updateSelectedSubjectsDisplay();
        };
        
        // 초기 표시 설정
        updateSelectedSubjectsDisplay();
    }
    
    // 선택된 배열들을 외부에서 접근할 수 있도록 전역으로 등록
    window.getEditSelectedGrades = function() {
        return selectedGrades;
    };
    
    window.getEditSelectedSubjects = function() {
        return selectedSubjects;
    };
    
    // 선택 기능 설정
    setupEditGradeSelection();
    setupEditSubjectSelection();
}

/**
 * 수정용 파일 선택 처리
 */
function handleEditFileSelect(input) {
    handleFileSelect(input); // 기존 파일 선택 로직 재사용
    updateNewFileList(); // 새 파일 목록 업데이트
}

/**
 * 새 파일 목록 업데이트
 */
function updateNewFileList() {
    const fileListContainer = document.getElementById('new-file-list');
    if (!fileListContainer) return;
    
    if (ResourceShareState.uploadedFiles.length === 0) {
        fileListContainer.innerHTML = '';
        return;
    }
    
    let fileListHTML = '<div class="uploaded-files"><h4>새로 추가될 파일</h4>';
    
    ResourceShareState.uploadedFiles.forEach((file, index) => {
        fileListHTML += `
            <div class="file-item">
                <div class="file-info">
                    <i class='bx bx-file'></i>
                    <span class="file-name">${file.name}</span>
                    <span class="file-size">(${formatFileSize(file.size)})</span>
                </div>
                <button type="button" class="btn-remove" onclick="removeNewFile(${index})" title="파일 제거">
                    <i class='bx bx-x'></i>
                </button>
            </div>
        `;
    });
    
    fileListHTML += '</div>';
    fileListContainer.innerHTML = fileListHTML;
}

/**
 * 기존 파일 제거
 */
function removeExistingFile(index) {
    const post = ResourceShareState.currentPost;
    if (post.files && post.files[index]) {
        post.files.splice(index, 1);
        showResourceEdit(post); // 화면 새로고침
    }
}

/**
 * 새 파일 제거
 */
function removeNewFile(index) {
    ResourceShareState.uploadedFiles.splice(index, 1);
    updateNewFileList();
}

/**
 * 수정용 드래그 앤 드롭 설정
 */
function setupEditFileDragAndDrop() {
    const uploadArea = document.querySelector('.file-upload-area');
    const fileInput = document.getElementById('edit-files');
    
    if (!uploadArea || !fileInput) return;
    
    // 기존 setupFileDragAndDrop 로직과 동일하게 설정
    uploadArea.addEventListener('click', function(e) {
        if (e.target.closest('.form-actions') || 
            e.target.closest('button') || 
            e.target.type === 'submit' ||
            e.target.classList.contains('btn')) {
            return;
        }
        
        if (e.target.closest('.file-upload-area') && !e.target.closest('.form-actions')) {
            e.stopPropagation();
            fileInput.click();
        }
    });
    
    // 드래그 앤 드롭 이벤트
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, function(e) {
            e.preventDefault();
            e.stopPropagation();
        }, false);
    });
    
    uploadArea.addEventListener('drop', function(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        
        if (files.length > 0) {
            handleFileSelect({ files: files });
            updateNewFileList();
        }
    }, false);
}

/**
 * 수정 취소
 */
function cancelResourceEdit() {
    if (confirm('수정 중인 내용이 사라집니다. 정말 취소하시겠습니까?')) {
        ResourceShareState.currentView = 'view';
        ResourceShareState.uploadedFiles = [];
        renderResourcePostView(ResourceShareState.currentPost);
    }
}

/**
 * 게시글 수정 제출
 */
async function submitResourceEdit(event) {
    event.preventDefault();
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
        // 버튼 비활성화
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 수정 중...';
        
        // 폼 데이터 수집
        const selectedGrades = window.getEditSelectedGrades ? window.getEditSelectedGrades() : [];
        const selectedSubjects = window.getEditSelectedSubjects ? window.getEditSelectedSubjects() : [];
        
        const formData = {
            title: document.getElementById('edit-title').value.trim(),
            content: document.getElementById('edit-content-hidden').value.trim() || document.getElementById('edit-content').textContent.trim(),
            grades: selectedGrades, // 배열로 변경
            subjects: selectedSubjects, // 배열로 변경
            module: document.getElementById('edit-module').value || ''
        };
        
        // 유효성 검사
        if (!formData.title || !formData.content || !formData.grades.length || !formData.subjects.length) {
            alert('필수 정보를 모두 입력해주세요.');
            return;
        }
        
        // 제목/내용 길이 제한
        if (formData.title.length > 100) {
            alert('제목은 100자 이내로 입력해주세요.');
            return;
        }
        
        if (formData.content.length > 10000) {
            alert('내용은 10000자 이내로 입력해주세요.');
            return;
        }
        
        // 현재 사용자 정보
        const currentUser = TeacherDashboard.teacherInfo;
        const post = ResourceShareState.currentPost;
        
        // 새 파일 업로드 처리
        let newUploadedFiles = [];
        if (ResourceShareState.uploadedFiles.length > 0) {
            submitBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 파일 처리 중...';
            newUploadedFiles = await uploadResourceFiles(ResourceShareState.uploadedFiles);
        }
        
        // 최종 파일 목록 (기존 파일 + 새 파일)
        const finalFiles = [...(post.files || []), ...newUploadedFiles];
        
        // 게시글 데이터 구성
        const postData = {
            id: post.id,
            ...formData,
            authorId: post.authorId,
            authorName: post.authorName,
            authorSchool: post.authorSchool,
            createdAt: post.createdAt,
            views: post.views,
            likes: post.likes,
            files: finalFiles
        };
        
        // Firestore에 저장
        submitBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 저장 중...';
        await saveResourcePost(postData);
        
        alert('자료가 성공적으로 수정되었습니다!');
        
        // 수정된 게시글 보기로 이동
        ResourceShareState.currentView = 'view';
        ResourceShareState.uploadedFiles = [];
        await viewResourcePost(post.id);
        
    } catch (error) {
        console.error('자료 수정 오류:', error);
        alert('자료 수정 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
        // 제출 버튼 복원
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

/**
 * 게시글 삭제 함수
 */
async function deleteResourcePost(postId) {
    try {
        if (!confirm('정말로 이 자료를 삭제하시겠습니까?\n삭제된 자료는 복구할 수 없습니다.')) {
            return;
        }
        
        console.log('🗑️ 게시글 삭제 시작:', postId);
        
        if (!window.db) {
            throw new Error('Firebase 데이터베이스가 초기화되지 않았습니다');
        }
        
        // 현재 사용자 권한 확인
        const currentUser = TeacherDashboard.teacherInfo;
        const post = ResourceShareState.currentPost;
        
        const isAuthor = post.authorId === currentUser.id;
        const isAdmin = currentUser.role === 'admin';
        
        if (!isAuthor && !isAdmin) {
            alert('게시글을 삭제할 권한이 없습니다.');
            return;
        }
        
        // Firestore에서 삭제
        const docRef = window.doc(window.db, 'resourceShare', postId);
        await window.deleteDoc(docRef);
        
        alert('자료가 성공적으로 삭제되었습니다.');
        
        // 목록으로 돌아가기
        ResourceShareState.currentView = 'list';
        ResourceShareState.currentPost = null;
        await loadResourcePosts();
        
    } catch (error) {
        console.error('게시글 삭제 오류:', error);
        alert('게시글 삭제 중 오류가 발생했습니다.');
    }
}

/**
 * 필터 적용
 */
function applyResourceFilters() {
    const filters = {
        grade: document.getElementById('grade-filter').value,
        subject: document.getElementById('subject-filter').value,
        module: document.getElementById('module-filter').value,
        search: document.getElementById('search-filter').value.trim()
    };
    
    ResourceShareState.filters = filters;
    ResourceShareState.currentPage = 1;
    
    // 필터링된 게시글 목록
    let filteredPosts = [...ResourceShareState.posts];
    
    if (filters.grade) {
        filteredPosts = filteredPosts.filter(post => {
            // 다중 선택 방식 확인
            if (post.grades && Array.isArray(post.grades)) {
                return post.grades.includes(filters.grade);
            }
            // 기존 단일 선택 방식 (호환성)
            return post.grade === filters.grade;
        });
    }
    
    if (filters.subject) {
        filteredPosts = filteredPosts.filter(post => {
            // 다중 선택 방식 확인
            if (post.subjects && Array.isArray(post.subjects)) {
                return post.subjects.includes(filters.subject);
            }
            // 기존 단일 선택 방식 (호환성)
            return post.subject === filters.subject;
        });
    }
    
    if (filters.module) {
        filteredPosts = filteredPosts.filter(post => post.module === filters.module);
    }
    
    if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        filteredPosts = filteredPosts.filter(post => 
            post.title.toLowerCase().includes(searchTerm) ||
            post.content.toLowerCase().includes(searchTerm) ||
            post.authorName.toLowerCase().includes(searchTerm)
        );
    }
    
    renderResourcePostList(filteredPosts);
}

/**
 * 필터 초기화
 */
function resetResourceFilters() {
    document.getElementById('grade-filter').value = '';
    document.getElementById('subject-filter').value = '';
    document.getElementById('module-filter').value = '';
    document.getElementById('search-filter').value = '';
    
    ResourceShareState.filters = {
        grade: '',
        subject: '',
        module: '',
        search: ''
    };
    ResourceShareState.currentPage = 1;
    
    renderResourcePostList(ResourceShareState.posts);
}

/**
 * 필터 드롭다운 이벤트 리스너 설정
 */
function setupFilterListeners() {
    const gradeFilter = document.getElementById('grade-filter');
    const subjectFilter = document.getElementById('subject-filter');
    const moduleFilter = document.getElementById('module-filter');
    
    if (gradeFilter) {
        gradeFilter.addEventListener('change', applyResourceFilters);
    }
    
    if (subjectFilter) {
        subjectFilter.addEventListener('change', applyResourceFilters);
    }
    
    if (moduleFilter) {
        moduleFilter.addEventListener('change', applyResourceFilters);
    }
}

/**
 * 검색 버튼 클릭 시 실행
 */
function applyResourceSearch() {
    applyResourceFilters();
}

/**
 * 검색 엔터키 처리
 */
function handleSearchKeypress(event) {
    if (event.key === 'Enter') {
        applyResourceFilters();
    }
}

/**
 * 정렬 처리
 */
function sortResourcePosts(sortType) {
    let sortedPosts = [...ResourceShareState.posts];
    
    switch (sortType) {
        case 'latest':
            sortedPosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
        case 'popular':
            sortedPosts.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));
            break;
        case 'views':
            sortedPosts.sort((a, b) => (b.views || 0) - (a.views || 0));
            break;
    }
    
    ResourceShareState.posts = sortedPosts;
    ResourceShareState.currentPage = 1;
    renderResourcePostList(sortedPosts);
}


// 전역 함수로 노출
window.renderResourceShareTab = renderResourceShareTab;
window.showResourceWrite = showResourceWrite;
window.cancelResourceWrite = cancelResourceWrite;
window.submitResourcePost = submitResourcePost;
window.applyResourceFilters = applyResourceFilters;
window.applyResourceSearch = applyResourceSearch;
window.resetResourceFilters = resetResourceFilters;
window.handleSearchKeypress = handleSearchKeypress;
window.changeResourcePage = changeResourcePage;
window.viewResourcePost = viewResourcePost;
window.backToResourceList = backToResourceList;
window.toggleResourceLike = toggleResourceLike;
window.submitResourceComment = submitResourceComment;
window.handleFileSelect = handleFileSelect;
window.removeFile = removeFile;
window.sortResourcePosts = sortResourcePosts;
window.uploadResourceFiles = uploadResourceFiles;
window.downloadResourceFile = downloadResourceFile;
window.formatFileSize = formatFileSize;
window.editResourcePost = editResourcePost;
window.deleteResourcePost = deleteResourcePost;
window.showResourceEdit = showResourceEdit;
window.cancelResourceEdit = cancelResourceEdit;
window.submitResourceEdit = submitResourceEdit;
// 인라인 onclick이 bare 식별자로 참조함(동작 동일하게 명시적 노출).
window.cancelCommentEdit = cancelCommentEdit;
window.deleteComment = deleteComment;
window.editComment = editComment;
window.loadResourcePosts = loadResourcePosts;
window.saveCommentEdit = saveCommentEdit;
window.selectColor = selectColor;

/**
 * 리치 텍스트 에디터 설정
 */
function setupRichEditor() {
    const editor = document.getElementById('write-content');
    const hiddenInput = document.getElementById('write-content-hidden');
    const charCountElement = document.getElementById('char-count');
    
    if (!editor || !hiddenInput) return;
    
    // 글자 수 카운터 업데이트 함수
    function updateCharCount() {
        const textContent = editor.textContent || '';
        const charCount = textContent.length;
        
        if (charCountElement) {
            charCountElement.textContent = charCount.toLocaleString();
            
            // 글자 수에 따른 색상 변경
            if (charCount > 9000) {
                charCountElement.style.color = '#dc2626'; // 빨간색
            } else if (charCount > 8000) {
                charCountElement.style.color = '#ea580c'; // 주황색
            } else {
                charCountElement.style.color = '#6b7280'; // 기본 회색
            }
        }
        
        // 10,000자 초과 방지
        if (charCount > 10000) {
            const truncatedText = textContent.substring(0, 10000);
            editor.textContent = truncatedText;
            
            // 커서를 끝으로 이동
            const range = document.createRange();
            const selection = window.getSelection();
            range.selectNodeContents(editor);
            range.collapse(false);
            selection.removeAllRanges();
            selection.addRange(range);
            
            alert('글자 수가 10,000자를 초과했습니다. 초과된 부분이 삭제되었습니다.');
            return false;
        }
        
        return true;
    }
    
    // 에디터 내용 변경 시 숨겨진 입력 필드 업데이트
    editor.addEventListener('input', function() {
        // 글자 수 체크 먼저
        if (!updateCharCount()) {
            return;
        }
        
        hiddenInput.value = editor.innerHTML;
        
        // 플레이스홀더 표시/숨김
        if (editor.textContent.trim() === '') {
            editor.classList.add('empty');
        } else {
            editor.classList.remove('empty');
        }
    });
    
    // 키보드 입력 시 미리 설정된 글자 크기 적용 (간소화)
    editor.addEventListener('input', function(e) {
        const nextFontSize = editor.getAttribute('data-next-font-size');
        if (nextFontSize) {
            const selection = window.getSelection();
            if (selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                const textNode = range.startContainer;
                
                // 방금 입력된 텍스트 노드에 스타일 적용
                if (textNode && textNode.nodeType === Node.TEXT_NODE && textNode.textContent) {
                    const parentElement = textNode.parentElement;
                    if (parentElement && parentElement.classList.contains('rich-editor')) {
                        // 텍스트 노드를 span으로 감싸기
                        const span = document.createElement('span');
                        const className = 'font-' + nextFontSize.replace('px', 'px');
                        span.className = className;
                        span.style.fontSize = nextFontSize;
                        
                        // 텍스트 내용을 span으로 이동
                        span.textContent = textNode.textContent;
                        parentElement.replaceChild(span, textNode);
                        
                        // 커서를 span 끝으로 이동
                        const newRange = document.createRange();
                        newRange.setStartAfter(span);
                        newRange.collapse(true);
                        selection.removeAllRanges();
                        selection.addRange(newRange);
                        
                        console.log('📝 새 입력 텍스트에 글자 크기 적용:', nextFontSize);
                    }
                }
            }
        }
    });
    
    // 특수키 입력 시 스타일 설정 해제
    editor.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete') {
            editor.removeAttribute('data-next-font-size');
        }
    });
    
    // 선택 영역 변경 시 글자 크기 드롭다운 업데이트
    document.addEventListener('selectionchange', function() {
        const selection = window.getSelection();
        const fontSizeSelect = document.querySelector('.font-size-select');
        
        if (selection.rangeCount > 0 && fontSizeSelect) {
            const range = selection.getRangeAt(0);
            
            // 선택된 영역이 에디터 내부인지 확인
            if (editor.contains(range.commonAncestorContainer) || editor === range.commonAncestorContainer) {
                let currentFontSize = '11pt'; // 기본값
                
                // 커서 위치 또는 선택된 영역의 글자 크기 감지
                const startContainer = range.startContainer;
                const element = startContainer.nodeType === Node.TEXT_NODE ? 
                    startContainer.parentElement : startContainer;
                
                if (element && element !== editor) {
                    // 인라인 스타일에서 글자 크기 확인
                    const computedStyle = window.getComputedStyle(element);
                    const fontSize = computedStyle.fontSize;
                    
                    // px를 pt로 변환 (대략적)
                    if (fontSize.includes('px')) {
                        const pxValue = parseFloat(fontSize);
                        const ptValue = Math.round(pxValue * 0.75); // px to pt 변환
                        currentFontSize = ptValue + 'pt';
                    } else if (fontSize.includes('pt')) {
                        currentFontSize = fontSize;
                    }
                    
                    // 클래스에서 글자 크기 확인
                    if (element.className && element.className.includes('font-')) {
                        const fontClass = element.className.match(/font-(\d+pt)/);
                        if (fontClass) {
                            currentFontSize = fontClass[1];
                        }
                    }
                    
                    // 속성에서 글자 크기 확인 (data-font-size)
                    if (element.hasAttribute('data-font-size')) {
                        currentFontSize = element.getAttribute('data-font-size');
                    }
                }
                
                // 드롭다운 값 업데이트 (해당하는 옵션이 있는 경우만)
                const optionExists = Array.from(fontSizeSelect.options).some(option => option.value === currentFontSize);
                if (optionExists) {
                    fontSizeSelect.value = currentFontSize;
                    console.log('📝 글자 크기 드롭다운 업데이트:', currentFontSize);
                }
            }
        }
    });
    
    // 초기 플레이스홀더 설정 및 글자 수 카운터 초기화
    if (editor.textContent.trim() === '') {
        editor.classList.add('empty');
    }
    updateCharCount();
    
    // 붙여넣기 시 서식 제거 (선택사항)
    editor.addEventListener('paste', function(e) {
        e.preventDefault();
        const text = (e.originalEvent || e).clipboardData.getData('text/plain');
        document.execCommand('insertText', false, text);
        updateCharCount();
    });
}

/**
 * 텍스트 서식 적용 (수정됨 - 글자크기 반복 적용 문제 해결)
 */
function formatText(command, value = null) {
    const editor = document.getElementById('write-content');
    
    // 에디터에 포커스
    editor.focus();
    
    // 글자 크기는 클래스 기반으로 처리 (개선됨 - 현재 값 감지 개선)
    if (command === 'fontSize') {
        const selection = window.getSelection();
        
        if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            
            if (!range.collapsed) {
                // 선택된 텍스트가 있는 경우 - 항상 강제 적용
                let selectedContent = range.extractContents();
                
                // 기존 span이 있는지 확인하고 제거
                const tempDiv = document.createElement('div');
                tempDiv.appendChild(selectedContent);
                
                // 기존 글자크기 span들을 정리
                const existingSpans = tempDiv.querySelectorAll('span[class*="font-"], span[style*="font-size"]');
                existingSpans.forEach(span => {
                    // span의 내용만 남기고 span 태그는 제거
                    const parent = span.parentNode;
                    while (span.firstChild) {
                        parent.insertBefore(span.firstChild, span);
                    }
                    parent.removeChild(span);
                });
                
                // 새로운 span 요소 생성
                const span = document.createElement('span');
                const className = 'font-' + value.replace('pt', 'pt');
                span.className = className;
                span.style.fontSize = value;
                span.setAttribute('data-font-size', value); // 추가: 나중에 감지하기 위한 속성
                
                // 정리된 내용을 새 span에 추가
                while (tempDiv.firstChild) {
                    span.appendChild(tempDiv.firstChild);
                }
                
                // range에 span 삽입
                range.insertNode(span);
                
                // 선택 영역을 새로 생성된 span 전체로 설정
                const newRange = document.createRange();
                newRange.selectNode(span);
                selection.removeAllRanges();
                selection.addRange(newRange);
                
                console.log('📝 글자 크기 강제 적용:', value, '클래스:', className);
                
                // 드롭다운 값도 강제로 업데이트
                const fontSizeSelect = document.querySelector('.font-size-select');
                if (fontSizeSelect) {
                    fontSizeSelect.value = value;
                }
                
            } else {
                // 커서만 있는 경우 - 다음 입력을 위한 스타일 저장
                editor.setAttribute('data-next-font-size', value);
                console.log('📝 다음 입력 글자 크기 설정:', value);
            }
        }
        
        // 글자크기 선택 후 포커스를 에디터로 되돌리기
        setTimeout(() => {
            editor.focus();
            console.log('📝 글자크기 적용 완료:', value);
        }, 50);
        
        // 즉시 변화 적용을 위한 이벤트 트리거
        editor.dispatchEvent(new Event('input', { bubbles: true }));
        
    } else {
        // 다른 명령어들은 기존 방식 사용
        if (value) {
            document.execCommand(command, false, value);
        } else {
            document.execCommand(command, false, null);
        }
    }
    
    // 숨겨진 입력 필드 업데이트
    const hiddenInput = document.getElementById('write-content-hidden');
    if (hiddenInput) {
        hiddenInput.value = editor.innerHTML;
    }
}

/**
 * 편집용 리치 텍스트 에디터 설정
 */
function setupEditRichEditor() {
    const editor = document.getElementById('edit-content');
    const hiddenInput = document.getElementById('edit-content-hidden');
    
    if (!editor || !hiddenInput) return;
    
    // 에디터 내용 변경 시 숨겨진 입력 필드 업데이트
    editor.addEventListener('input', function() {
        hiddenInput.value = editor.innerHTML;
    });
    
    // 키보드 입력 시 미리 설정된 글자 크기 적용 (간소화)
    editor.addEventListener('input', function(e) {
        const nextFontSize = editor.getAttribute('data-next-font-size');
        if (nextFontSize) {
            const selection = window.getSelection();
            if (selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                const textNode = range.startContainer;
                
                // 방금 입력된 텍스트 노드에 스타일 적용
                if (textNode && textNode.nodeType === Node.TEXT_NODE && textNode.textContent) {
                    const parentElement = textNode.parentElement;
                    if (parentElement && parentElement.classList.contains('rich-editor')) {
                        // 텍스트 노드를 span으로 감싸기
                        const span = document.createElement('span');
                        const className = 'font-' + nextFontSize.replace('px', 'px');
                        span.className = className;
                        span.style.fontSize = nextFontSize;
                        
                        // 텍스트 내용을 span으로 이동
                        span.textContent = textNode.textContent;
                        parentElement.replaceChild(span, textNode);
                        
                        // 커서를 span 끝으로 이동
                        const newRange = document.createRange();
                        newRange.setStartAfter(span);
                        newRange.collapse(true);
                        selection.removeAllRanges();
                        selection.addRange(newRange);
                        
                        console.log('📝 편집 모드 새 입력 텍스트에 글자 크기 적용:', nextFontSize);
                    }
                }
            }
        }
    });
    
    // 특수키 입력 시 스타일 설정 해제
    editor.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete') {
            editor.removeAttribute('data-next-font-size');
        }
    });
    
    // 선택 영역 변경 시 글자 크기 드롭다운 업데이트 (편집 모드용)
    document.addEventListener('selectionchange', function() {
        const selection = window.getSelection();
        const fontSizeSelect = document.querySelector('.font-size-select');
        
        if (selection.rangeCount > 0 && fontSizeSelect) {
            const range = selection.getRangeAt(0);
            
            // 선택된 영역이 편집 에디터 내부인지 확인
            if (editor.contains(range.commonAncestorContainer) || editor === range.commonAncestorContainer) {
                let currentFontSize = '11pt'; // 기본값
                
                // 커서 위치 또는 선택된 영역의 글자 크기 감지
                const startContainer = range.startContainer;
                const element = startContainer.nodeType === Node.TEXT_NODE ? 
                    startContainer.parentElement : startContainer;
                
                if (element && element !== editor) {
                    // 인라인 스타일에서 글자 크기 확인
                    const computedStyle = window.getComputedStyle(element);
                    const fontSize = computedStyle.fontSize;
                    
                    // px를 pt로 변환 (대략적)
                    if (fontSize.includes('px')) {
                        const pxValue = parseFloat(fontSize);
                        const ptValue = Math.round(pxValue * 0.75); // px to pt 변환
                        currentFontSize = ptValue + 'pt';
                    } else if (fontSize.includes('pt')) {
                        currentFontSize = fontSize;
                    }
                    
                    // 클래스에서 글자 크기 확인
                    if (element.className && element.className.includes('font-')) {
                        const fontClass = element.className.match(/font-(\d+pt)/);
                        if (fontClass) {
                            currentFontSize = fontClass[1];
                        }
                    }
                    
                    // 속성에서 글자 크기 확인 (data-font-size)
                    if (element.hasAttribute('data-font-size')) {
                        currentFontSize = element.getAttribute('data-font-size');
                    }
                }
                
                // 드롭다운 값 업데이트 (해당하는 옵션이 있는 경우만)
                const optionExists = Array.from(fontSizeSelect.options).some(option => option.value === currentFontSize);
                if (optionExists) {
                    fontSizeSelect.value = currentFontSize;
                    console.log('📝 편집 모드 글자 크기 드롭다운 업데이트:', currentFontSize);
                }
            }
        }
    });

    // 초기 값 설정 (에디터에 이미 내용이 있는 경우에만)
    if (editor.innerHTML && editor.innerHTML.trim() !== '') {
        hiddenInput.value = editor.innerHTML;
    }
}

/**
 * 편집용 텍스트 서식 적용 (수정됨 - 글자크기 반복 적용 문제 해결)
 */
function formatEditText(command, value = null) {
    const editor = document.getElementById('edit-content');
    
    // 에디터에 포커스
    editor.focus();
    
    // 글자 크기는 클래스 기반으로 처리 (수정됨)
    if (command === 'fontSize') {
        const selection = window.getSelection();
        
        if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            
            if (!range.collapsed) {
                // 선택된 텍스트가 있는 경우
                let selectedContent = range.extractContents();
                
                // 기존 span이 있는지 확인하고 제거
                const tempDiv = document.createElement('div');
                tempDiv.appendChild(selectedContent);
                
                // 기존 글자크기 span들을 정리
                const existingSpans = tempDiv.querySelectorAll('span[class*="font-"], span[style*="font-size"]');
                existingSpans.forEach(span => {
                    // span의 내용만 남기고 span 태그는 제거
                    const parent = span.parentNode;
                    while (span.firstChild) {
                        parent.insertBefore(span.firstChild, span);
                    }
                    parent.removeChild(span);
                });
                
                // 새로운 span 요소 생성
                const span = document.createElement('span');
                const className = 'font-' + value.replace('pt', 'pt');
                span.className = className;
                span.style.fontSize = value;
                
                // 정리된 내용을 새 span에 추가
                while (tempDiv.firstChild) {
                    span.appendChild(tempDiv.firstChild);
                }
                
                // range에 span 삽입
                range.insertNode(span);
                
                // 선택 영역을 span으로 설정하되, 선택 해제하여 다음 작업 준비
                const newRange = document.createRange();
                newRange.setStartAfter(span);
                newRange.collapse(true);
                selection.removeAllRanges();
                selection.addRange(newRange);
                
                console.log('📝 편집 모드 글자 크기 적용 (기존 스타일 정리됨):', value, '클래스:', className);
                
            } else {
                // 커서만 있는 경우 - 다음 입력을 위한 스타일 저장
                editor.setAttribute('data-next-font-size', value);
                console.log('📝 편집 모드 다음 입력 글자 크기 설정:', value);
            }
        }
        
        // 글자크기 선택 후 포커스를 에디터로 되돌리기
        setTimeout(() => {
            editor.focus();
            // 선택된 글자크기 유지 (초기화하지 않음)
            console.log('📝 편집모드 글자크기 적용 완료, 선택값 유지:', value);
        }, 100);
        
        // 즉시 변화 적용을 위한 이벤트 트리거
        editor.dispatchEvent(new Event('input', { bubbles: true }));
        
    } else {
        // 다른 명령어들은 기존 방식 사용
        if (value) {
            document.execCommand(command, false, value);
        } else {
            document.execCommand(command, false, null);
        }
    }
    
    // 숨겨진 입력 필드 업데이트
    const hiddenInput = document.getElementById('edit-content-hidden');
    if (hiddenInput) {
        hiddenInput.value = editor.innerHTML;
    }
}

// 전역 함수로 노출
window.formatText = formatText;
window.setupRichEditor = setupRichEditor;
window.formatEditText = formatEditText;
window.setupEditRichEditor = setupEditRichEditor;
window.handleEditFileSelect = handleEditFileSelect;
window.removeExistingFile = removeExistingFile;
window.removeNewFile = removeNewFile;
