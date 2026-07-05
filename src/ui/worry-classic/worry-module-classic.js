// worry-module.js - 고민망원경 모듈 (게시판 기능)
// 파일: src/ui/worry-classic/worry-module-classic.js (Phase P: worry-module.js에서 이전, 로직 동일)
// 2026-07-04 Phase P: 게시판 렌더링/CRUD 전체를 src/ui/worry-board/(WorryBoardApp)로
// 이전. 이 파일은 이제 (1) 사용자/권한 해석 (2) React 셸 마운트 (3) 화면 전환 브릿지만
// 담당하는 얇은 진입점이다. Firestore 로직은 src/data/worry-post-actions.js,
// 렌더링은 src/ui/worry-board/*.jsx가 소유한다.

import { AppState } from '../../app/app-classic.js';
import { queryStudents } from '../../data/students-repository.js';
import { mountWorryBoardApp } from '../worry-board/mount.js';

// ================================
// 전역 변수 선언
// ================================
let db;
let auth;
let currentUser = null;
let isTeacherGlobal = false;
let isInitialized = false;

// 교사 대시보드에서의 접근 여부를 확인하기 위한 플래그
window.fromTeacherDashboard = false;

/**
 * 모듈 초기화 함수 (교사/관리자 경로에서 호출)
 */
function initWorryModule(_db, _auth, _user, _isTeacher) {
    if (isInitialized && currentUser && _user && currentUser.id === _user.id) {
        return;
    }

    db = _db || window.db;
    auth = _auth || window.auth;

    if (_user && typeof _user === 'object' && _user.id) {
        currentUser = _user;
        isTeacherGlobal = _user.isTeacher || false;
    } else if (AppState && AppState.currentUser) {
        currentUser = AppState.currentUser;
        isTeacherGlobal = AppState.currentUser.isTeacher || false;
    } else {
        try {
            const savedUser = localStorage.getItem('currentUser');
            if (savedUser) {
                currentUser = JSON.parse(savedUser);
                isTeacherGlobal = currentUser.isTeacher || false;
            }
        } catch (err) {
            console.error('🔧 localStorage 접근 오류:', err);
        }
    }

    if (currentUser) {
        const hasStudentInfo = currentUser.school && currentUser.grade && currentUser.class && currentUser.number;
        const isNotTeacher = currentUser.isTeacher !== true;
        const isNotAdmin = currentUser.isAdmin !== true;
        if (hasStudentInfo && isNotTeacher && isNotAdmin) {
            isTeacherGlobal = false;
        }
    }

    if (AppState) {
        if (!AppState.currentUser || AppState.currentUser.id !== currentUser?.id) {
            AppState.currentUser = currentUser;
        }
        AppState.isTeacher = isTeacherGlobal;
    }

    isInitialized = true;
}

/**
 * 고민게시판 표시 — 권한 확인 후 React 셸(WorryBoardApp) 마운트.
 * 학생/교사/관리자 공용 진입점(교사/관리자는 school/grade/class가 이미 대시보드
 * 필터로 해석된 상태로 userData에 담겨 들어온다).
 */
async function showWorryBoard(isAdmin, userData) {
    if (!userData) {
        if (currentUser) {
            userData = currentUser;
        } else if (AppState && AppState.currentUser) {
            userData = AppState.currentUser;
            currentUser = userData;
        } else {
            alert("로그인이 필요합니다. 로그인 화면으로 이동합니다.");
            window.navigateToScreen('login-screen');
            return;
        }
    }

    const appDiv = document.getElementById('worry-module');
    if (!appDiv) {
        return;
    }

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

    if (!isRealAdmin && !isRealTeacher && !isStudent) {
        alert("접근 권한이 없습니다.");
        window.navigateToScreen('login-screen');
        return;
    }

    appDiv.classList.remove('hidden');

    const isTeacherMode = isRealTeacher || isRealAdmin;
    mountWorryBoardApp(appDiv, {
        userData,
        showFooterBack: !isTeacherMode,
        onBack: goBackFromWorry,
    });
}

/**
 * 학생용 고민게시판 뷰 초기화 (student-dashboard의 모듈 카드에서 진입)
 */
async function initWorryView() {
    window.fromTeacherDashboard = false;

    if (window.worryInitializing) {
        return;
    }
    window.worryInitializing = true;

    try {
        if (!isInitialized) {
            isInitialized = true;
            db = window.db;
            auth = window.auth;
        }

        let userData = null;

        if (AppState && AppState.currentUser) {
            userData = AppState.currentUser;
            currentUser = userData;
        } else if (currentUser) {
            userData = currentUser;
        } else {
            try {
                const savedUser = localStorage.getItem('currentUser');
                if (savedUser) {
                    userData = JSON.parse(savedUser);
                    currentUser = userData;
                }
            } catch (error) {
                console.error('🔍 localStorage 접근 오류:', error);
            }
        }

        if (!userData) {
            alert("사용자 정보를 찾을 수 없습니다. 다시 로그인해주세요.");
            window.navigateToScreen('login-screen');
            return;
        }

        const hasStudentInfo = userData.school && userData.grade && userData.class && userData.number;
        const isNotTeacher = userData.isTeacher !== true;
        const isNotAdmin = userData.isAdmin !== true;
        const isStudent = hasStudentInfo && isNotTeacher && isNotAdmin;

        if (!isStudent) {
            try {
                const refreshedUserData = await refreshUserInfo(userData);
                if (refreshedUserData) {
                    const refreshedHasStudentInfo = refreshedUserData.school && refreshedUserData.grade && refreshedUserData.class && refreshedUserData.number;
                    const refreshedIsNotTeacher = refreshedUserData.isTeacher !== true;
                    const refreshedIsNotAdmin = refreshedUserData.isAdmin !== true;
                    const isStudentAfterRefresh = refreshedHasStudentInfo && refreshedIsNotTeacher && refreshedIsNotAdmin;

                    if (isStudentAfterRefresh) {
                        userData = refreshedUserData;
                        currentUser = refreshedUserData;

                        if (AppState) {
                            AppState.currentUser = refreshedUserData;
                            AppState.isTeacher = false;
                            AppState.isAdmin = false;
                            AppState.userType = 'student';
                        }

                        await showWorryBoard(false, refreshedUserData);
                        return;
                    }
                }
            } catch (error) {
                console.error('🔄 최신 정보 조회 오류:', error);
            }

            alert("학생만 이용할 수 있습니다. 다시 로그인해주세요.");
            window.navigateToScreen('login-screen');
            return;
        }

        if (AppState) {
            AppState.currentUser = userData;
            AppState.isTeacher = false;
            AppState.isAdmin = false;
            AppState.userType = 'student';
        }

        await showWorryBoard(false, userData);

    } catch (error) {
        console.error('🔧 고민게시판 초기화 오류:', error);
        alert('고민게시판을 불러오는 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
        window.worryInitializing = false;
    }
}

/**
 * 고민망원경 모듈에서 돌아가기 — 학생 대시보드로 화면 전환.
 * (예전 setupWorryEventListeners()의 #worry-back-btn 인라인 핸들러와 동일한
 * 실제 동작을 재현: 항상 학생 대시보드로 돌아간다.)
 */
function goBackFromWorry() {
    window.isScreenTransitioning = true;

    const allScreens = document.querySelectorAll('.screen, .module-screen');
    allScreens.forEach((screen) => {
        screen.classList.add('hidden');
        screen.style.display = 'none';
    });

    const dashboardScreen = document.getElementById('student-dashboard');
    if (dashboardScreen) {
        dashboardScreen.classList.remove('hidden');
        dashboardScreen.style.display = 'block';
    }

    AppState.previousScreen = AppState.currentScreen;
    AppState.currentScreen = 'student-dashboard';

    window.scrollTo({ top: 0, behavior: 'auto' });
    document.body.classList.add('student-dashboard-active');

    setTimeout(() => {
        window.isScreenTransitioning = false;
    }, 100);
}

/**
 * 🔄 최신 사용자 정보 가져오기 (학교명 변경 대응)
 */
async function refreshUserInfo(userData) {
    if (userData && (userData.isAdmin || userData.isTeacher)) {
        return userData;
    }

    if (!userData || !userData.school || !userData.grade || !userData.class || !userData.number) {
        return userData;
    }

    try {
        const studentDocs = await queryStudents([
            ['school', '==', userData.school],
            ['grade', '==', userData.grade],
            ['class', '==', userData.class],
            ['number', '==', userData.number]
        ], {
            db: window.db, collection: window.collection,
            query: window.query, where: window.where, getDocs: window.getDocs
        });

        if (studentDocs.length > 0) {
            const latestStudentData = studentDocs[0];
            const hasChanges =
                userData.school !== latestStudentData.school ||
                userData.grade !== latestStudentData.grade ||
                userData.class !== latestStudentData.class ||
                userData.name !== latestStudentData.name;

            if (hasChanges) {
                const updatedUserData = {
                    ...userData,
                    school: latestStudentData.school,
                    grade: latestStudentData.grade,
                    class: latestStudentData.class,
                    name: latestStudentData.name,
                    number: latestStudentData.number || latestStudentData.studentNumber,
                    isTeacher: false,
                    isAdmin: false
                };

                if (AppState) {
                    AppState.currentUser = updatedUserData;
                }
                currentUser = updatedUserData;
                localStorage.setItem('currentUser', JSON.stringify(updatedUserData));
                return updatedUserData;
            }
            return userData;
        }

        const nameDocs = await queryStudents([
            ['name', '==', userData.name],
            ['number', '==', userData.number]
        ], {
            db: window.db, collection: window.collection,
            query: window.query, where: window.where, getDocs: window.getDocs
        });

        if (nameDocs.length > 0) {
            const latestStudentData = nameDocs[0];
            const updatedUserData = {
                ...userData,
                school: latestStudentData.school,
                grade: latestStudentData.grade,
                class: latestStudentData.class,
                name: latestStudentData.name,
                number: latestStudentData.number || latestStudentData.studentNumber,
                isTeacher: false,
                isAdmin: false
            };

            if (AppState) {
                AppState.currentUser = updatedUserData;
            }
            currentUser = updatedUserData;
            localStorage.setItem('currentUser', JSON.stringify(updatedUserData));
            return updatedUserData;
        }

        return userData;

    } catch (error) {
        console.error('🔄 사용자 정보 업데이트 오류:', error);
        return userData;
    }
}

// 전역 함수 내보내기
window.initWorryView = initWorryView;
window.showWorryBoard = showWorryBoard;
window.initWorryModule = initWorryModule;
