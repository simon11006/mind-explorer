/**
 * 마음탐험대 - 학생 대시보드 관련 코드
 * 학생 대시보드, 프로필 및 기록 화면 관리
 */

// 디버깅 플래그 설정
const DEBUG_MODE = true;

// 날짜 형식을 다국어로 포맷하는 함수
function formatTestDate(date) {
    const currentLang = window.I18n?.currentLanguage || 'ko';
    
    if (currentLang === 'en') {
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } else if (currentLang === 'th') {
        return date.toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } else {
        // 한국어 (기본값)
        return date.toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
}

// 🔧 제거: 중복 로그아웃 함수 삭제 (아래 상세 버전만 사용)

// 학생 프로필 관련 이벤트 설정
function setupProfileEvents() {
    // 돌아가기 버튼 - 깜빡임 방지를 위한 최적화된 처리
    const profileBackBtn = document.getElementById('profile-back-btn');
    if (profileBackBtn) {
        profileBackBtn.addEventListener('click', function() {
            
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
            
            
            // 화면 전환 완료 후 플래그 해제
            setTimeout(() => {
                window.isScreenTransitioning = false;
            }, 100);
        });
    }

    // 비밀번호 변경 버튼
    const changePasswordBtn = document.getElementById('change-password-btn');
    if (changePasswordBtn) {
        changePasswordBtn.addEventListener('click', function() {
            changeStudentPasswordFromProfile();
        });
    }

    // 로그아웃 버튼 이벤트 - 더 안전한 방식으로 설정
    setTimeout(() => {
        // 대시보드 로그아웃 버튼 (올바른 ID로 수정)
        const dashboardLogoutBtn = document.getElementById('student-dashboard-logout-btn');
        if (dashboardLogoutBtn) {
            dashboardLogoutBtn.removeEventListener('click', handleStudentLogout);
            dashboardLogoutBtn.addEventListener('click', handleStudentLogout);
        }

        // 프로필 로그아웃 버튼 (올바른 ID로 수정)
        const profileLogoutBtn = document.getElementById('student-profile-logout-btn');
        if (profileLogoutBtn) {
            profileLogoutBtn.removeEventListener('click', handleStudentLogout);
            profileLogoutBtn.addEventListener('click', handleStudentLogout);
        }

        // 두 버튼 모두 없으면 경고
        if (!dashboardLogoutBtn && !profileLogoutBtn) {
            console.warn('로그아웃 버튼을 찾을 수 없습니다.');
        }
    }, 100);

    // 프로필 탭 클릭 이벤트 - 클릭 이벤트 핸들러 갱신을 위해 이전 이벤트 제거 및 재부착
    const profileTabButtons = document.querySelectorAll('#student-profile .tab-btn');
    profileTabButtons.forEach(btn => {
        // 기존 이벤트 리스너 클론으로 제거
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);

        // 새 이벤트 리스너 추가
        newBtn.addEventListener('click', function() {
            console.log(`탭 전환: ${this.dataset.tab} 탭 클릭됨`);

            // 새로 생성된 버튼들을 다시 선택해서 active 클래스 제거
            const allNewTabButtons = document.querySelectorAll('#student-profile .tab-btn');
            allNewTabButtons.forEach(b => b.classList.remove('active'));

            // 클릭한 탭 버튼에 active 클래스 추가
            this.classList.add('active');

            // 모든 탭 콘텐츠 숨기기
            const tabContents = document.querySelectorAll('#student-profile .tab-content');
            tabContents.forEach(content => {
                content.classList.remove('active');
                content.style.display = 'none';
            });

            // 선택한 탭 콘텐츠 표시
            const targetTab = this.dataset.tab;
            const targetContent = document.getElementById(targetTab);
            if (targetContent) {
                targetContent.classList.add('active');
                targetContent.style.display = 'block';

                // 탭에 따른 데이터 로드 - 무조건 실행하도록 변경
                console.log(`${targetTab} 탭 데이터 로드 시작`);
                if (targetTab === 'emotion-history') {
                    // 🆕 감정 기록 탭 클릭 시 단일 로딩
                    console.log('🔄 감정 기록 탭 클릭 - 데이터 로드');
                    // 탭 이동시에는 강제 새로고침 플래그 설정 안함 (속도 최적화)
                    
                    // 세션 스토리지 확인
                    const emotionUpdateTime = sessionStorage.getItem('emotionUpdateTime');
                    if (emotionUpdateTime) {
                        const timeDiff = Date.now() - parseInt(emotionUpdateTime);
                        if (timeDiff < 60000) { // 1분 이내
                            console.log("최근 감정 업데이트 감지, 추가 강제 새로고침");
                            window.emotionDataNeedsRefresh = true;
                            sessionStorage.removeItem('emotionUpdateTime');
                        }
                    }

                    // 한 번만 데이터 로드 (checkAndRefreshEmotionData 제거)
                    loadEmotionHistory();
                } else if (targetTab === 'test-history') {
                    console.log('🔍 test-history 탭 클릭됨 - 데이터 로드 시작');
                    loadTestHistory();
                    console.log('🔍 loadTestHistory 완료, loadRelationshipHistory 호출 예정');
                    loadRelationshipHistory();
                    
                    // 🔧 교우관계지도 섹션이 보이는지 확인
                    setTimeout(() => {
                        const relationshipSection = document.querySelector('.relationship-column');
                        if (relationshipSection) {
                            console.log('✅ 교우관계지도 섹션 찾음:', relationshipSection);
                            relationshipSection.style.display = 'block';
                            relationshipSection.style.visibility = 'visible';
                        } else {
                            console.error('❌ 교우관계지도 섹션을 찾을 수 없음');
                        }
                    }, 1000);
                } else if (targetTab === 'badges-collection') {
                    loadBadgesCollection();
                } else if (targetTab === 'settings') {
                    loadUserInfo(); // 설정 탭에 사용자 정보 로드
                }
            }
        });
    });

    // 테마 색상 선택 이벤트
    const colorButtons = document.querySelectorAll('.color-btn');
    colorButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            colorButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // 아바타 선택 이벤트
    const avatarButtons = document.querySelectorAll('.avatar-btn');
    avatarButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            avatarButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // 테마 저장 이벤트
    const saveThemeBtn = document.querySelector('.save-theme-btn');
    if (saveThemeBtn) {
        saveThemeBtn.addEventListener('click', saveUserTheme);
    }
}

// 사용자 테마 저장
async function saveUserTheme() {
    if (!AppState.currentUser) {
        showAlert('로그인 정보가 없습니다.');
        return;
    }

    // 선택된 테마 및 아바타 가져오기
    const selectedTheme = document.querySelector('.color-btn.active')?.dataset.theme || 'mint';
    const selectedAvatar = document.querySelector('.avatar-btn.active')?.dataset.avatar || 'astronaut';

    showLoading('설정을 저장 중...');

    try {
        // 학생 문서 찾기
        const studentsRef = collection(window.db, "students");
        const studentQuery = query(studentsRef, 
            where("school", "==", AppState.currentUser.school),
            where("grade", "==", AppState.currentUser.grade),
            where("class", "==", AppState.currentUser.class),
            where("number", "==", AppState.currentUser.number)
        );
        const studentSnapshot = await getDocs(studentQuery);

        if (studentSnapshot.empty) {
            showAlert('학생 정보를 찾을 수 없습니다.');
            return;
        }

        const studentDoc = studentSnapshot.docs[0];

        // 학생 문서에 설정 정보 업데이트
        await updateDoc(studentDoc.ref, {
            theme: selectedTheme,
            avatar: selectedAvatar
        });

        // 현재 사용자 정보 업데이트
        AppState.currentUser.theme = selectedTheme;
        AppState.currentUser.avatar = selectedAvatar;

        // 설정을 localStorage에도 저장
        localStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));

        // 테마 적용
        applyUserTheme(selectedTheme);

        // 사용자 아바타 적용
        applyUserAvatar(selectedAvatar);

        showAlert('설정이 저장되었습니다!');
    } catch (error) {
        console.error('테마 저장 오류:', error);
        showAlert('설정 저장 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 사용자 테마 적용
function applyUserTheme(theme) {
    // 기존 테마 클래스 제거
    document.body.classList.remove('theme-mint', 'theme-blue', 'theme-purple', 'theme-orange', 'theme-pink', 'theme-green', 'theme-red');

    // 새 테마 클래스 추가
    document.body.classList.add(`theme-${theme}`);

    // CSS 변수로 테마 색상 적용
    const root = document.documentElement;

    switch (theme) {
        case 'blue':
            root.style.setProperty('--primary', '#64B5F6');
            root.style.setProperty('--primary-light', '#E3F2FD');
            root.style.setProperty('--primary-dark', '#1976D2');
            break;
        case 'purple':
            root.style.setProperty('--primary', '#BA68C8');
            root.style.setProperty('--primary-light', '#F3E5F5');
            root.style.setProperty('--primary-dark', '#7B1FA2');
            break;
        case 'orange':
            root.style.setProperty('--primary', '#FFB74D');
            root.style.setProperty('--primary-light', '#FFF8E1');
            root.style.setProperty('--primary-dark', '#F57C00');
            break;
        case 'pink':
            root.style.setProperty('--primary', '#F48FB1');
            root.style.setProperty('--primary-light', '#FCE4EC');
            root.style.setProperty('--primary-dark', '#C2185B');
            break;
        case 'green':
            root.style.setProperty('--primary', '#81C784');
            root.style.setProperty('--primary-light', '#E8F5E8');
            root.style.setProperty('--primary-dark', '#388E3C');
            break;
        case 'red':
            root.style.setProperty('--primary', '#E57373');
            root.style.setProperty('--primary-light', '#FFEBEE');
            root.style.setProperty('--primary-dark', '#D32F2F');
            break;
        default: // mint
            root.style.setProperty('--primary', '#4DB6AC');
            root.style.setProperty('--primary-light', '#B2DFDB');
            root.style.setProperty('--primary-dark', '#00897B');
            break;
    }
}

// 사용자 아바타 적용
function applyUserAvatar(avatar) {
    // 프로필 화면의 캐릭터 이모지 변경
    const profileCharacter = document.querySelector('.profile-character span');
    if (profileCharacter) {
        // 아바타 이모지 매핑
        const avatarEmojis = {
            // 기존 캐릭터
            'explorer': '🧭',
            'scientist': '🔬',
            'artist': '🎨',
            'astronaut': '🚀',
            
            // 직업 캐릭터
            'doctor': '👩‍⚕️',
            'chef': '👨‍🍳',
            'teacher': '👨‍🏫',
            'police': '👮‍♂️',
            
            // 취미 캐릭터
            'musician': '🎵',
            'athlete': '🏃‍♂️',
            'bear': '🐻',
            'gamer': '🎮',
            
            // 판타지 캐릭터
            'wizard': '🧙‍♂️',
            'ninja': '🥷',
            
            // 동물 캐릭터
            'cat': '🐱',
            'dog': '🐶'
        };

        // 선택된 아바타로 이모지 변경
        profileCharacter.textContent = avatarEmojis[avatar] || '📝';
    }

    // 대시보드 메인 화면의 캐릭터도 변경 (있는 경우)
    const dashboardCharacter = document.querySelector('#student-dashboard .profile-character span');
    if (dashboardCharacter) {
        const avatarEmojis = {
            // 기존 캐릭터
            'explorer': '🧭',
            'scientist': '🔬',
            'artist': '🎨',
            'astronaut': '🚀',
            
            // 직업 캐릭터
            'doctor': '👩‍⚕️',
            'chef': '👨‍🍳',
            'teacher': '👨‍🏫',
            'police': '👮‍♂️',
            
            // 취미 캐릭터
            'musician': '🎵',
            'athlete': '🏃‍♂️',
            'bear': '🐻',
            'gamer': '🎮',
            
            // 판타지 캐릭터
            'wizard': '🧙‍♂️',
            'ninja': '🥷',
            
            // 동물 캐릭터
            'cat': '🐱',
            'dog': '🐶'
        };
        dashboardCharacter.textContent = avatarEmojis[avatar] || '📝';
    }
}

// 프로필에서 비밀번호 변경
async function changeStudentPasswordFromProfile() {
    if (!AppState.currentUser) {
        showAlert('로그인 정보가 없습니다.');
        return;
    }

    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        showAlert('모든 필드를 입력해주세요.');
        return;
    }

    if (newPassword !== confirmPassword) {
        showAlert('새 비밀번호와 확인 비밀번호가 일치하지 않습니다.');
        return;
    }

    showLoading('비밀번호 변경 중...');

    try {
        // 학생 정보 가져오기
        const studentsRef = collection(window.db, "students");
        const studentQuery = query(studentsRef, 
            where("school", "==", AppState.currentUser.school),
            where("grade", "==", AppState.currentUser.grade),
            where("class", "==", AppState.currentUser.class),
            where("number", "==", AppState.currentUser.number)
        );
        const studentSnapshot = await getDocs(studentQuery);

        if (studentSnapshot.empty) {
            showAlert('학생 정보를 찾을 수 없습니다.');
            return;
        }

        const studentDoc = studentSnapshot.docs[0];
        const studentData = studentDoc.data();

        if (studentData.password !== currentPassword) {
            showAlert('현재 비밀번호가 일치하지 않습니다.');
            return;
        }

        // 비밀번호 변경
        await updateDoc(studentDoc.ref, { password: newPassword });

        // 현재 사용자 정보 업데이트
        AppState.currentUser.password = newPassword;
        
        // 🔧 수정: 비밀번호 변경 후 로컬스토리지 사용자 정보 업데이트
        localStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
        console.log('✅ 비밀번호 변경 후 사용자 정보 업데이트 완료');

        // 입력 필드 초기화
        document.getElementById('current-password').value = '';
        document.getElementById('new-password').value = '';
        document.getElementById('confirm-password').value = '';

        showAlert('비밀번호가 성공적으로 변경되었습니다.');
    } catch (error) {
        console.error('비밀번호 변경 오류:', error);
        showAlert('비밀번호 변경 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 🔄 최신 학생 정보 가져오기 함수 (학교명 변경 대응)
async function refreshStudentInfo(userData) {
    if (!userData || !userData.school || !userData.grade || !userData.class || !userData.number) {
        console.log('🔄 학생 정보 업데이트: 필요한 정보가 부족함');
        return null;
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
                
                // 업데이트된 사용자 정보 생성
                const updatedUserData = {
                    ...userData,
                    school: latestStudentData.school,
                    grade: latestStudentData.grade,
                    class: latestStudentData.class,
                    name: latestStudentData.name,
                    number: latestStudentData.number || latestStudentData.studentNumber
                };
                
                console.log('🔄 학생 정보 업데이트 완료:', updatedUserData);
                return updatedUserData;
            } else {
                console.log('🔄 학생 정보 변경사항 없음');
                return null; // 변경사항 없음
            }
        } else {
            // 기존 정보로 찾을 수 없는 경우, 이름과 번호로 다시 검색
            console.log('🔄 기존 정보로 학생을 찾을 수 없음, 이름으로 재검색');
            
            const nameQuery = query(studentsRef,
                where("name", "==", userData.name),
                where("number", "==", userData.number)
            );
            const nameSnapshot = await getDocs(nameQuery);
            
            if (!nameSnapshot.empty) {
                const latestStudentData = nameSnapshot.docs[0].data();
                console.log('🔄 이름으로 학생 찾음 (학교/학급 변경됨):', latestStudentData);
                
                // 업데이트된 사용자 정보 생성
                const updatedUserData = {
                    ...userData,
                    school: latestStudentData.school,
                    grade: latestStudentData.grade,
                    class: latestStudentData.class,
                    name: latestStudentData.name,
                    number: latestStudentData.number || latestStudentData.studentNumber
                };
                
                console.log('🔄 학생 정보 업데이트 완료 (학교/학급 변경):', updatedUserData);
                return updatedUserData;
            } else {
                console.log('🔄 학생 정보를 찾을 수 없음');
                return null;
            }
        }
        
    } catch (error) {
        console.error('🔄 학생 정보 업데이트 오류:', error);
        return null;
    }
}

// 사용자 정보 표시 함수
async function loadUserInfo() {
    if (!AppState.currentUser) {
        return;
    }

    // 🔄 최신 학생 정보 가져오기 (학교명 변경 대응)
    try {
        const updatedUserInfo = await refreshStudentInfo(AppState.currentUser);
        if (updatedUserInfo) {
            AppState.currentUser = updatedUserInfo;
            localStorage.setItem('currentUser', JSON.stringify(updatedUserInfo));
        }
    } catch (error) {
        console.log('🔄 학생 정보 업데이트 건너뜀:', error);
    }

    // 사용자 정보 표시
    document.getElementById('user-school').textContent = AppState.currentUser.school || '';
    
    const gradeText = window.t ? window.t('profile.settings.userInfo.gradeText') : '학년';
    const classText = window.t ? window.t('profile.settings.userInfo.classText') : '반';
    document.getElementById('user-grade-class').textContent = `${AppState.currentUser.grade || ''}${gradeText} ${AppState.currentUser.class || ''}${classText}`;
    
    document.getElementById('user-name').textContent = AppState.currentUser.name || '';

    try {
        const studentsRef = collection(window.db, "students");
        const studentQuery = query(studentsRef, 
            where("school", "==", AppState.currentUser.school),
            where("grade", "==", AppState.currentUser.grade),
            where("class", "==", AppState.currentUser.class),
            where("studentNumber", "==", AppState.currentUser.number)
        );
        const studentSnapshot = await getDocs(studentQuery);

        if (!studentSnapshot.empty) {
            const studentData = studentSnapshot.docs[0].data();

            // 저장된 테마가 있으면 적용
            if (studentData.theme) {
                // 테마 버튼 활성화
                const themeButtons = document.querySelectorAll('.color-btn');
                themeButtons.forEach(btn => {
                    btn.classList.remove('active');
                    if (btn.dataset.theme === studentData.theme) {
                        btn.classList.add('active');
                    }
                });

                // 테마 적용
                applyUserTheme(studentData.theme);
            }

            // 저장된 아바타가 있으면 적용
            if (studentData.avatar) {
                const avatarButtons = document.querySelectorAll('.avatar-btn');
                avatarButtons.forEach(btn => {
                    btn.classList.remove('active');
                    if (btn.dataset.avatar === studentData.avatar) {
                        btn.classList.add('active');
                    }
                });
                
                // 아바타 적용
                applyUserAvatar(studentData.avatar);
            }
        }
    } catch (error) {
        console.error('사용자 정보 로드 오류:', error);
    }

    // 활동 통계 로드
    loadActivityStats();
}

// 활동 통계 로드
async function loadActivityStats() {
    if (!AppState.currentUser) {
        return;
    }

    try {
        // 감정 기록 수 가져오기
        const emotionsRef = collection(window.db, "emotions");
        const emotionsQuery = query(emotionsRef, 
            where("school", "==", AppState.currentUser.school),
            where("grade", "==", AppState.currentUser.grade),
            where("class", "==", AppState.currentUser.class),
            where("studentNumber", "==", AppState.currentUser.number)
        );
        const emotionsSnapshot = await getDocs(emotionsQuery);
        const emotionCount = emotionsSnapshot.size;

        // SCT 검사 수
        const sctTestsRef = collection(window.db, "sct_tests");
        const sctQuery = query(sctTestsRef, 
            where("student.school", "==", AppState.currentUser.school),
            where("student.grade", "==", AppState.currentUser.grade),
            where("student.class", "==", AppState.currentUser.class),
            where("student.number", "==", AppState.currentUser.number)
        );
        const sctSnapshot = await getDocs(sctQuery);
        const sctCount = sctSnapshot.size;

        // HTP 검사 수
        const htpTestsRef = collection(window.db, "htp_tests");
        const htpQuery = query(htpTestsRef, 
            where("studentInfo.school", "==", AppState.currentUser.school),
            where("studentInfo.grade", "==", AppState.currentUser.grade),
            where("studentInfo.class", "==", AppState.currentUser.class),
            where("studentInfo.number", "==", AppState.currentUser.number)
        );
        const htpSnapshot = await getDocs(htpQuery);
        const htpCount = htpSnapshot.size;

        // 고민 게시판 글 수 가져오기 - 필드명 수정 및 로깅 추가
        const postsRef = collection(window.db, "worryPosts");

        // 현재 로그인한 사용자 정보 로깅
        console.log("고민 게시판 조회 - 사용자 정보:", {
            school: AppState.currentUser.school,
            grade: AppState.currentUser.grade,
            class: AppState.currentUser.class,
            number: AppState.currentUser.number
        });

        // 가능한 필드명 조합을 모두 시도
        let postCount = 0;
        try {
            // 조합 1: authorSchool, authorGrade 등 형식
            const postsQuery1 = query(postsRef, 
                where("authorSchool", "==", AppState.currentUser.school),
                where("authorGrade", "==", AppState.currentUser.grade),
                where("authorClass", "==", AppState.currentUser.class),
                where("authorNumber", "==", AppState.currentUser.number)
            );
            const postsSnapshot1 = await getDocs(postsQuery1);
            postCount = postsSnapshot1.size;
            console.log("고민 게시판 조회 결과 (조합1):", postCount);

            // 결과가 0이면 다른 조합 시도
            if (postCount === 0) {
                // 조합 2: school, grade 등 형식
                const postsQuery2 = query(postsRef, 
                    where("school", "==", AppState.currentUser.school),
                    where("grade", "==", AppState.currentUser.grade),
                    where("class", "==", AppState.currentUser.class),
                    where("studentNumber", "==", AppState.currentUser.number)
                );
                const postsSnapshot2 = await getDocs(postsQuery2);
                postCount = postsSnapshot2.size;
                console.log("고민 게시판 조회 결과 (조합2):", postCount);
            }

            // 여전히 결과가 0이면 다른 조합 시도
            if (postCount === 0) {
                // 조합 3: 사용자 ID 기반
                const postsQuery3 = query(postsRef, 
                    where("authorId", "==", AppState.currentUser.id)
                );
                const postsSnapshot3 = await getDocs(postsQuery3);
                postCount = postsSnapshot3.size;
                console.log("고민 게시판 조회 결과 (조합3):", postCount);
            }

            // 마지막 시도: 전체 게시글을 가져와서 클라이언트에서 필터링
            if (postCount === 0) {
                const allPostsSnapshot = await getDocs(postsRef);
                let allPosts = [];
                allPostsSnapshot.forEach(doc => {
                    allPosts.push(doc.data());
                });
                console.log("전체 게시글:", allPosts.length);

                // 디버깅을 위해 게시글 구조 확인
                if (allPosts.length > 0) {
                    console.log("게시글 예시 구조:", allPosts[0]);
                }
            }
        } catch (error) {
            console.error("고민 게시판 조회 오류:", error);
        }

        // 배지 개수 가져오기 (추가된 4번째 항목)
        const badgesRef = collection(window.db, "student_badges");
        const badgeQuery = query(badgesRef, 
            where("school", "==", AppState.currentUser.school),
            where("grade", "==", AppState.currentUser.grade),
            where("class", "==", AppState.currentUser.class),
            where("studentNumber", "==", AppState.currentUser.number)
        );
        const badgeSnapshot = await getDocs(badgeQuery);
        let badgeCount = 0;
        if (!badgeSnapshot.empty) {
            const badgeData = badgeSnapshot.docs[0].data();
            badgeCount = badgeData.badges ? badgeData.badges.length : 0;
        }

        // 성격돋보기 개수 계산
        let personalityCount = 0;
        if (window.db) {
            try {
                console.log('성격돋보기 조회 조건:', {
                    school: currentUser.school,
                    grade: currentUser.grade,
                    class: currentUser.class,
                    studentNumber: currentUser.studentNumber || currentUser.number
                });
                
                // 성격돋보기는 여러 방식으로 저장될 수 있으므로 다양한 조건으로 시도
                const studentId = `${currentUser.school}_${currentUser.grade}_${currentUser.class}_${currentUser.studentNumber || currentUser.number}`;
                
                // 방법 1: studentId로 조회
                const personalityQuery1 = window.query(
                    window.collection(window.db, 'personalityResults'),
                    window.where('studentId', '==', studentId)
                );
                const personalitySnapshot1 = await window.getDocs(personalityQuery1);
                
                // 방법 2: 개별 필드로 조회
                const personalityQuery2 = window.query(
                    window.collection(window.db, 'personalityResults'),
                    window.where('school', '==', currentUser.school),
                    window.where('grade', '==', currentUser.grade),
                    window.where('class', '==', currentUser.class),
                    window.where('studentNumber', '==', currentUser.studentNumber || currentUser.number)
                );
                const personalitySnapshot2 = await window.getDocs(personalityQuery2);
                
                // 더 많은 결과를 사용
                personalityCount = Math.max(personalitySnapshot1.size, personalitySnapshot2.size);
                
                console.log('성격돋보기 결과 개수:', personalityCount);
                
                // 모든 성격돋보기 데이터 확인
                const allPersonalityQuery = window.query(window.collection(window.db, 'personalityResults'));
                const allPersonalitySnapshot = await window.getDocs(allPersonalityQuery);
                console.log('전체 성격돋보기 데이터:', allPersonalitySnapshot.docs.map(doc => doc.data()));
                
            } catch (error) {
                console.log('성격돋보기 개수 조회 오류:', error);
            }
        }

        // 교우관계지도 개수 계산
        let friendshipCount = 0;
        if (window.db) {
            try {
                console.log('교우관계지도 조회 조건:', {
                    school: currentUser.school,
                    grade: currentUser.grade,
                    class: currentUser.class,
                    studentNumber: currentUser.studentNumber || currentUser.number
                });
                
                // 교우관계지도는 studentId 필드를 사용
                const studentId = `${currentUser.school}_${currentUser.grade}_${currentUser.class}_${currentUser.studentNumber || currentUser.number}`;
                
                // 방법 1: studentId로 조회
                const friendshipQuery1 = window.query(
                    window.collection(window.db, 'relationshipResults'),
                    window.where('studentId', '==', studentId)
                );
                const friendshipSnapshot1 = await window.getDocs(friendshipQuery1);
                
                // 방법 2: 개별 필드로 조회 (혹시 다른 방식으로 저장된 경우)
                const friendshipQuery2 = window.query(
                    window.collection(window.db, 'relationshipResults'),
                    window.where('school', '==', currentUser.school),
                    window.where('grade', '==', currentUser.grade),
                    window.where('class', '==', currentUser.class),
                    window.where('studentNumber', '==', currentUser.studentNumber || currentUser.number)
                );
                const friendshipSnapshot2 = await window.getDocs(friendshipQuery2);
                
                // 더 많은 결과를 사용
                friendshipCount = Math.max(friendshipSnapshot1.size, friendshipSnapshot2.size);
                
                console.log('교우관계지도 결과 개수:', friendshipCount);
                
                // 모든 교우관계지도 데이터 확인
                const allFriendshipQuery = window.query(window.collection(window.db, 'relationshipResults'));
                const allFriendshipSnapshot = await window.getDocs(allFriendshipQuery);
                console.log('전체 교우관계지도 데이터:', allFriendshipSnapshot.docs.map(doc => doc.data()));
                
            } catch (error) {
                console.log('교우관계지도 개수 조회 오류:', error);
            }
        }

        // HTML 업데이트 - 기존 HTML 요소의 값만 업데이트
        const emotionCountElement = document.getElementById('emotion-count');
        const sctCountElement = document.getElementById('sct-count');
        const htpCountElement = document.getElementById('htp-count');
        const postCountElement = document.getElementById('post-count');
        const personalityCountElement = document.getElementById('personality-count');
        const friendshipCountElement = document.getElementById('friendship-count');
        
        if (emotionCountElement) emotionCountElement.textContent = emotionCount;
        if (sctCountElement) sctCountElement.textContent = sctCount;
        if (htpCountElement) htpCountElement.textContent = htpCount;
        if (postCountElement) postCountElement.textContent = postCount;
        if (personalityCountElement) personalityCountElement.textContent = personalityCount;
        if (friendshipCountElement) friendshipCountElement.textContent = friendshipCount;

    } catch (error) {
        console.error('활동 통계 로드 오류:', error);
        // 에러 발생 시 기본값 0으로 설정
        const emotionCountElement = document.getElementById('emotion-count');
        const sctCountElement = document.getElementById('sct-count');
        const htpCountElement = document.getElementById('htp-count');
        const postCountElement = document.getElementById('post-count');
        const personalityCountElement = document.getElementById('personality-count');
        const friendshipCountElement = document.getElementById('friendship-count');
        
        if (emotionCountElement) emotionCountElement.textContent = '0';
        if (sctCountElement) sctCountElement.textContent = '0';
        if (htpCountElement) htpCountElement.textContent = '0';
        if (postCountElement) postCountElement.textContent = '0';
        if (personalityCountElement) personalityCountElement.textContent = '0';
        if (friendshipCountElement) friendshipCountElement.textContent = '0';
    }
}

// 학생 프로필 로드
async function loadStudentProfile() {
    if (!AppState.currentUser) {
        showAlert('로그인 정보가 없습니다.');
        return;
    }

    console.log("학생 프로필 화면 로드 시작");

    // 세션 스토리지에서 감정 업데이트 확인
    const emotionJustRecorded = sessionStorage.getItem('emotionJustRecorded');
    if (emotionJustRecorded === 'true') {
        console.log("최근에 감정이 기록됨, 새로고침 플래그 설정");
        window.emotionDataNeedsRefresh = true;
        sessionStorage.removeItem('emotionJustRecorded');
    }

    // API 키 확인 및 로그 출력
    console.log("현재 설정된 API 키:", AppState.apiKey || "API 키 없음");

    // 학생 정보 표시
    const profileStudentInfo = document.getElementById('profile-student-info');
    if (profileStudentInfo) {
        profileStudentInfo.textContent = `${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반 ${AppState.currentUser.number}번 ${AppState.currentUser.name}`;
    }

    // 로그아웃 버튼 이벤트 설정
    setTimeout(() => {
        setupLogoutButton();
    }, 100);

    // 🔧 수정: 저장된 아바타 적용 (전체 아바타 매핑 사용)
    if (AppState.currentUser && AppState.currentUser.avatar) {
        applyUserAvatar(AppState.currentUser.avatar);
    }

    // 모든 탭 컨텐츠 확실하게 숨기기 - style.display 속성 사용
    const tabContents = document.querySelectorAll('#student-profile .tab-content');
    tabContents.forEach(content => {
        content.classList.remove('active');
        content.style.display = 'none'; // 명시적으로 display 속성 설정
    });

    // 모든 탭 버튼 비활성화
    const tabButtons = document.querySelectorAll('#student-profile .tab-btn');
    tabButtons.forEach(btn => {
        btn.classList.remove('active');
    });

    // 탭 선택 확인 - 항상 감정기록 탭이 기본으로 활성화되도록 수정
    let activeTab = 'emotion-history'; // 기본값 - 항상 감정기록 탭

    // 선택된 탭 버튼 활성화
    const activeTabBtn = document.querySelector(`#student-profile .tab-btn[data-tab="${activeTab}"]`);
    const activeTabContent = document.getElementById(activeTab);

    if (activeTabBtn && activeTabContent) {
        // 탭 버튼 활성화
        document.querySelectorAll('#student-profile .tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        activeTabBtn.classList.add('active');

        // 탭 콘텐츠 활성화
        activeTabContent.classList.add('active');
        activeTabContent.style.display = 'block';

        console.log(`${activeTab} 탭 활성화 완료, 데이터 로드 시작`);

        // 데이터 로드 - 탭에 따라 적절한 로드 함수 호출
        if (activeTab === 'emotion-history') {
            loadEmotionHistory();
        } else if (activeTab === 'test-history') {
            // 검사 기록 탭 초기화 및 로드
            const sctHistory = document.getElementById('sct-history');
            const htpHistory = document.getElementById('htp-history');

            // 컨테이너가 비어있을 때만 로딩 표시
            if (sctHistory && (!sctHistory.innerHTML || sctHistory.innerHTML.trim() === '')) {
                const sctLoadingText = window.t ? window.t('profile.testHistory.sct.loading') : '생각 탐험수첩 검사 기록을 불러오는 중...';
                sctHistory.innerHTML = `<p class="loading-text"><i class="bx bx-loader bx-spin"></i> ${sctLoadingText}</p>`;
            }
            if (htpHistory && (!htpHistory.innerHTML || htpHistory.innerHTML.trim() === '')) {
                const htpLoadingText = window.t ? window.t('profile.testHistory.htp.loading') : '마음 그림여행 검사 기록을 불러오는 중...';
                htpHistory.innerHTML = `<p class="loading-text"><i class="bx bx-loader bx-spin"></i> ${htpLoadingText}</p>`;
            }

            // 즉시 데이터 로드 (지연 없음)
            loadTestHistory();
            console.log('🔍🔍🔍 즉시 로드에서 loadRelationshipHistory 호출');
            loadRelationshipHistory();
            
            // 🔧 교우관계지도 섹션 확인 및 강제 표시
            setTimeout(() => {
                const testSectionRow = document.querySelector('.test-section-row');
                const relationshipSection = document.querySelector('.test-section-row .test-section:last-child');
                
                console.log('🔧 test-section-row:', testSectionRow);
                console.log('🔧 relationship section:', relationshipSection);
                
                if (testSectionRow) {
                    testSectionRow.style.display = 'flex';
                    testSectionRow.style.gap = '20px';
                }
                
                if (relationshipSection) {
                    relationshipSection.style.display = 'block';
                    relationshipSection.style.visibility = 'visible';
                    relationshipSection.style.opacity = '1';
                    console.log('✅ 교우관계지도 섹션 강제 표시 완료');
                } else {
                    console.error('❌ 교우관계지도 섹션을 찾을 수 없음');
                }
            }, 500);
        } else if (activeTab === 'badges-collection') {
            loadBadgesCollection();
        } else if (activeTab === 'settings') {
            loadUserInfo(); // 설정 탭 정보 로드
        }
    }

    console.log("학생 프로필 화면 로드 완료");
}

// 감정 기록 로드 - 이중 로딩 방지만 적용
async function loadEmotionHistory() {
    // 간단한 이중 로딩 방지
    if (window.isLoadingEmotionHistory) {
        console.log('감정 기록 로딩이 이미 진행 중입니다. 중복 호출 방지');
        return;
    }
    
    window.isLoadingEmotionHistory = true;
    console.log('감정 기록 로딩 시작');

    // 캐시 방지를 위한 타임스탬프 추가
    const timestamp = Date.now();
    console.log("데이터 로드 타임스탬프:", timestamp);

    // 다른 탭 내용이 보이지 않게 확실히 처리
    const testHistoryTab = document.getElementById('test-history');
    const settingsTab = document.getElementById('settings');
    const badgesCollectionTab = document.getElementById('badges-collection');

    if (testHistoryTab) testHistoryTab.style.display = 'none';
    if (settingsTab) settingsTab.style.display = 'none';
    if (badgesCollectionTab) badgesCollectionTab.style.display = 'none';

    // 감정 기록 탭을 확실히 표시
    const emotionHistoryTab = document.getElementById('emotion-history');
    if (emotionHistoryTab) {
        emotionHistoryTab.style.display = 'block';
        emotionHistoryTab.classList.add('active');
    }

    // 🆕 항상 UI 완전 초기화 (사용자 혼란 방지)
    if (emotionHistoryTab) {
        console.log('🔄 감정 기록 탭 UI 완전 초기화 시작');
        
        // 기존 차트 인스턴스 정리
        if (window.emotionChartInstance) {
            try {
                window.emotionChartInstance.destroy();
                window.emotionChartInstance = null;
                console.log('기존 차트 인스턴스 정리 완료');
            } catch (e) {
                console.warn("차트 정리 중 오류:", e);
            }
        }
        
        // 항상 로딩 메시지로 시작 (이전 사용자 데이터 표시 방지)
        const emotionLoadingText = window.t ? window.t('profile.emotionHistory.loadingText') : '감정 기록을 불러오는 중...';
        emotionHistoryTab.innerHTML = `<p class="loading-text"><i class="bx bx-loader bx-spin"></i> ${emotionLoadingText}</p>`;
        console.log('감정 기록 탭 UI 완전 초기화 완료');
        
        // smoothEmotionLoad 플래그 리셋
        window.smoothEmotionLoad = false;
    }

    // API 키 확인 및 설정
    if (!window.AppState) {
        console.log("AppState가 없습니다. 생성합니다.");
        window.AppState = { apiKey: 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg' };
    } else if (!window.AppState.apiKey) {
        console.log("API 키가 설정되지 않았습니다. 기본값을 설정합니다.");
        // 기본값 설정 (관리자가 변경하지 않은 경우)
        window.AppState.apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    }

    console.log("현재 사용 중인 API 키:", window.AppState.apiKey ? "API 키 있음 (설정됨)" : "API 키 없음");

    try {
        // 캐시 방지를 위해 강제로 서버에서 최신 데이터 가져오기
        console.log("서버에서 최신 감정 데이터 강제 로드 시작");

        // 선택된 달력 날짜가 있으면 해당 월을 사용, 없으면 현재 월 사용
        let viewDate = new Date();
        if (window.calendarState && window.calendarState.viewDate) {
            viewDate = window.calendarState.viewDate;
        } else {
            window.calendarState = { viewDate: viewDate };
        }

        // 선택된 월의 첫날과 마지막날 계산
        const currentYear = viewDate.getFullYear();
        const currentMonth = viewDate.getMonth();
        const startOfMonth = new Date(currentYear, currentMonth, 1);
        const endOfMonth = new Date(currentYear, currentMonth + 1, 0);

        // 최근 6개월 데이터 로드 (달력 이동을 위해 더 넓은 범위 가져오기)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        const sixMonthsAgoStr = formatDateForQuery(sixMonthsAgo);

        // 학생 정보로만 쿼리 - 강제로 서버에서 최신 데이터 가져오기
        const emotionsRef = collection(window.db, "emotions");
        const emotionsQuery = query(emotionsRef, 
            where("school", "==", AppState.currentUser.school),
            where("grade", "==", AppState.currentUser.grade),
            where("class", "==", AppState.currentUser.class),
            where("studentNumber", "==", AppState.currentUser.number)
        );

        // 🆕 항상 최신 데이터 강제 로드 (사용자 변경 시 캐시 문제 방지)
        console.log('🔄 감정 기록 최신 데이터 강제 로드 시작');
        
        let emotionsSnapshot;
        try {
            // 첫 번째 시도
            emotionsSnapshot = await getDocs(emotionsQuery);
            console.log(`📊 첫 번째 조회 결과: ${emotionsSnapshot.size}개`);
            
            // 탭 이동 시에는 재조회 건너뛰기 (속도 최적화)
            // 첫 로딩이나 실제 새로고침이 필요한 경우만 재조회
            if (emotionsSnapshot.size === 0 && window.emotionDataNeedsRefresh) {
                console.log('🔄 필요시에만 재조회');
                const freshSnapshot = await getDocs(emotionsQuery);
                console.log(`📊 재조회 결과: ${freshSnapshot.size}개`);
                
                if (freshSnapshot.size > 0) {
                    emotionsSnapshot = freshSnapshot;
                    console.log('✅ 재조회 데이터 사용');
                }
            }
            
            window.emotionDataNeedsRefresh = false;
            
        } catch (error) {
            console.error('감정 데이터 조회 오류:', error);
            // 오류 시 빈 스냅샷 생성
            emotionsSnapshot = { docs: [], size: 0, forEach: () => {} };
        }

        // 가져온 데이터 중 최근 6개월 데이터만 클라이언트에서 필터링
        const allEmotions = [];
        emotionsSnapshot.forEach(doc => {
            const data = doc.data();
            const emotionDate = new Date(data.date);
            if (emotionDate >= sixMonthsAgo) {
                allEmotions.push(data);
            }
        });

        console.log("새로 로드된 감정 데이터 개수:", allEmotions.length);

        // 모든 배지 확인 - 중복 호출 방지
        if (allEmotions.length > 0) {
            // 마지막 배지 체크 시간을 확인하여 중복 방지 (5분 간격)
            const lastBadgeCheck = localStorage.getItem('lastBadgeCheck');
            const now = Date.now();
            const fiveMinutes = 5 * 60 * 1000;

            if (!lastBadgeCheck || (now - parseInt(lastBadgeCheck)) > fiveMinutes) {
                if (typeof checkAllBadges === 'function') {
                    console.log('배지 체크 실행 중...');
                    checkAllBadges(allEmotions);
                    localStorage.setItem('lastBadgeCheck', now.toString());
                }
            } else {
                console.log('최근에 배지 체크했음, 스킵');
            }
        }

        // 현재 보는 월에 해당하는 감정만 필터링
        const currentMonthEmotions = allEmotions.filter(emotion => {
            const emotionDate = new Date(emotion.date);
            return emotionDate >= startOfMonth && emotionDate <= endOfMonth;
        });

        // 최근 한 달 데이터 (차트용 및 일기장용)
        const oneMonthAgo = new Date();
        oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
        const recentMonthEmotions = allEmotions.filter(emotion => {
            const emotionDate = new Date(emotion.date);
            return emotionDate >= oneMonthAgo;
        });

        // 🆕 감정 기록 탭 내용 항상 완전 재구성 (깔끔한 UI)
        if (emotionHistoryTab) {
            console.log('🔄 감정 기록 결과 렌더링 시작');
            
            // 항상 새로운 내용으로 완전 교체
            emotionHistoryTab.innerHTML = '';
            
            if (allEmotions.length === 0) {
                console.log('📭 감정 기록 없음 - 빈 상태 UI 렌더링');
                // 감정 기록이 하나도 없는 경우 - 예쁜 컨테이너로 디자인
                emotionHistoryTab.innerHTML = `
                    <div class="empty-emotions-main-container">
                        <div class="empty-emotions-card">
                            <div class="empty-emotions-icon">
                                <div class="icon-circle">
                                    <i class='bx bx-heart' style="font-size: 2rem; color: white;"></i>
                                </div>
                            </div>
                            <div class="empty-emotions-content">
                                <h3>${window.t ? window.t('profile.emotionHistory.noRecords.title') : '감정 기록이 비어있어요'}</h3>
                                <p class="empty-emotions-subtitle">${window.t ? window.t('profile.emotionHistory.noRecords.subtitle') : '아직 기록된 감정이 없어요!'}</p>
                                <p class="empty-emotions-description">
                                    ${window.t ? window.t('profile.emotionHistory.noRecords.todayQuestion') || '오늘의 기분은 어떤가요?' : '오늘의 기분은 어떤가요?'}<br>
                                    ${window.t ? window.t('profile.emotionHistory.noRecords.recordAdvice') || '첫 번째 감정을 기록해보세요!' : '첫 번째 감정을 기록해보세요!'}
                                </p>
                                <div class="empty-emotions-features">
                                    <div class="feature-item">
                                        <span class="feature-icon">📊</span>
                                        <span>${window.t ? window.t('profile.emotionHistory.statsTitle') : '감정 통계'}</span>
                                    </div>
                                    <div class="feature-item">
                                        <span class="feature-icon">📅</span>
                                        <span>${window.t ? window.t('profile.emotionHistory.features.calendar') : '감정 달력'}</span>
                                    </div>
                                    <div class="feature-item">
                                        <span class="feature-icon">🌟</span>
                                        <span>${window.t ? window.t('profile.emotionHistory.features.aiAnalysis') : 'AI 분석'}</span>
                                    </div>
                                </div>
                                <button class="btn empty-emotions-btn" onclick="openModule('emotion')">
                                    <i class='bx bx-plus'></i>
                                    ${window.t ? window.t('profile.emotionHistory.noRecords.button') : '첫 감정 기록하기'}
                                </button>
                            </div>
                        </div>
                    </div>
                `;
                return;
            }

            // 기존 차트 인스턴스 파괴
            if (window.emotionChartInstance) {
                console.log("기존 차트 인스턴스 파괴");
                try {
                    window.emotionChartInstance.destroy();
                } catch (e) {
                    console.warn("차트 인스턴스 파괴 중 오류:", e);
                }
                window.emotionChartInstance = null;
            }

            // 1. 감정 차트 섹션
            const chartSection = document.createElement('div');
            chartSection.className = 'emotion-section-container chart-section';
            const flowChartTitle = window.t ? window.t('profile.emotionHistory.flowChart.title') : '내 감정의 흐름';
            chartSection.innerHTML = `<h4 class="emotion-section-title flow">${flowChartTitle}</h4>`;

            const chartWrapper = document.createElement('div');
            chartWrapper.className = 'chart-inner-wrapper';
            chartWrapper.style.height = '300px';
            chartWrapper.style.marginBottom = '20px';
            chartSection.appendChild(chartWrapper);

            const chartCanvas = document.createElement('canvas');
            chartCanvas.id = 'emotion-chart';
            chartWrapper.appendChild(chartCanvas);

            emotionHistoryTab.appendChild(chartSection);

            // 차트 그리기
            renderEmotionChart(recentMonthEmotions);

            // 2. 감정 캘린더 섹션
            const calendarSection = document.createElement('div');
            calendarSection.className = 'emotion-section-container calendar-section';
            const calendarTitle = window.t ? window.t('profile.emotionHistory.calendar.title') : '나의 감정 캘린더';
            calendarSection.innerHTML = `<h4 class="emotion-section-title calendar">${calendarTitle}</h4>`;

            const calendarContent = document.createElement('div');
            calendarContent.className = 'calendar-content';
            calendarContent.style.width = '100%';
            calendarSection.appendChild(calendarContent);

            emotionHistoryTab.appendChild(calendarSection);

            // 캘린더 렌더링
            try {
                renderEmotionCalendarWithStickers(allEmotions, calendarContent);
            } catch (error) {
                console.error("캘린더 렌더링 오류:", error);
                calendarContent.innerHTML = '<p class="error-message">캘린더를 불러올 수 없습니다.</p>';
            }

            // 3. 감정 통계 섹션
            const statsSection = document.createElement('div');
            statsSection.className = 'emotion-section-container stats-section';
            const summaryTitle = window.t ? window.t('profile.emotionHistory.summary.title') : '나의 감정 모아보기';
            statsSection.innerHTML = `<h4 class="emotion-section-title summary">${summaryTitle}</h4>`;
            const statsContent = document.createElement('div');
            statsContent.className = 'stats-content';
            statsSection.appendChild(statsContent);

            emotionHistoryTab.appendChild(statsSection);

            // 감정 통계 렌더링
            renderEmotionStats(currentMonthEmotions.length > 0 ? currentMonthEmotions : recentMonthEmotions, statsContent);

            // 4. AI 감정 분석 섹션
            const aiAnalysisSection = document.createElement('div');
            aiAnalysisSection.className = 'emotion-section-container ai-analysis-section';
            const aiAnalysisTitle = window.t ? window.t('profile.emotionHistory.aiAnalysisTitle') : 'AI 감정 분석';
            aiAnalysisSection.innerHTML = `<h4 class="emotion-section-title ai-analysis">${aiAnalysisTitle}</h4>`;

            const loadingDiv = document.createElement('div');
            loadingDiv.className = 'loading-insights';
            const aiLoadingText = window.t ? window.t('profile.emotionHistory.aiAnalysisLoading') : 'AI가 감정을 분석하고 있어요...';
            loadingDiv.innerHTML = `<p><i class="bx bx-loader bx-spin"></i> ${aiLoadingText}</p>`;
            aiAnalysisSection.appendChild(loadingDiv);

            emotionHistoryTab.appendChild(aiAnalysisSection);

            // API 키 로그 출력
    

            // 비동기 처리 - AI 분석과 감정 일기장을 한 번만 추가
            generateEmotionInsights(recentMonthEmotions)
                .then(insightsHtml => {
                    // AI 분석 섹션에 내용 추가
                    aiAnalysisSection.innerHTML = `
                        <h4 class="emotion-section-title ai-analysis">${window.t ? window.t('profile.emotionHistory.aiAnalysisTitle') : 'AI 감정 분석'}</h4>
                        <div class="insights-content">
                            ${insightsHtml}
                        </div>
                    `;
                })
                .catch(error => {
                    console.error("인사이트 생성 오류:", error);
                    aiAnalysisSection.innerHTML = `
                    <h4 class="emotion-section-title ai-analysis">${window.t ? window.t('profile.emotionHistory.aiAnalysisTitle') : 'AI 감정 분석'}</h4>
                    <div class="insight-error">
                        <p>감정 분석 중 오류가 발생했습니다.</p>
                        <p>오류 세부 정보: ${error.message}</p>
                    </div>
                    `;
                })
                .finally(() => {
                    // AI 분석 성공/실패 관계없이 감정 일기장은 한 번만 추가
                    addEmotionDiary(recentMonthEmotions, emotionHistoryTab);
                    
                    // 모든 처리 완료 후 로딩 플래그 해제
                    window.isLoadingEmotionHistory = false;
                    console.log('감정 기록 로딩 완료, 플래그 해제');
                });
        }

    } catch (error) {
        console.error('감정 기록 로드 오류:', error);
        
        // 오류 발생 시에도 플래그 해제
        window.isLoadingEmotionHistory = false;
        
        if (emotionHistoryTab) {
            emotionHistoryTab.innerHTML = `
                <div class="error-message">
                    <div class="error-icon">❌</div>
                    <p>${window.t ? window.t('profile.emotionHistory.loadingError') : '감정 기록을 불러오는 중 오류가 발생했습니다.'}</p>
                    <p>${window.t ? window.t('common.retryMessage') || '다시 시도해주세요.' : '다시 시도해주세요.'}</p>
                    <button class="btn btn-secondary" onclick="loadEmotionHistory()">${window.t ? window.t('common.retry') : '다시 시도하기'}</button>
                </div>
            `;
        }
    }
}

// 감정 일기장 추가 함수 (AI 분석 이후에 추가) - 중복 방지 로직 포함
function addEmotionDiary(emotions, parentContainer) {
    // 🔧 중복 방지: 이미 일기장이 있는지 확인
    const existingDiary = parentContainer.querySelector('.diary-section');
    if (existingDiary) {
        console.log('감정 일기장이 이미 존재함, 중복 생성 방지');
        return;
    }

    // 6. 감정 일기장 섹션 - AI 분석 이후에 추가
    const diarySection = document.createElement('div');
    diarySection.className = 'emotion-section-container diary-section';
    const diaryTitle = window.t ? window.t('profile.emotionHistory.diary.title') : '나의 감정 일기장 (최근 1개월)';
    diarySection.innerHTML = `<h4 class="emotion-section-title diary">${diaryTitle}</h4>`;
    
    console.log('새로운 감정 일기장 섹션 생성');

    // 최근 한 달 감정 기록이 없으면 메시지 표시
    if (emotions.length === 0) {
        diarySection.innerHTML += `
            <div class="empty-month-emotions">
                <div class="empty-emotions-icon">📅</div>
                <p>${window.t ? window.t('profile.emotionHistory.monthlyNoRecords.title') : '최근 1개월간 감정 기록이 없어요!'}</p>
                <p>${window.t ? window.t('profile.emotionHistory.monthlyNoRecords.subtitle') : '오늘의 감정을 기록해보세요.'}</p>
                <button class="btn" onclick="openModule('emotion')">${window.t ? window.t('profile.emotionHistory.monthlyNoRecords.button') : '감정 기록하기'}</button>
            </div>
        `;
    } else {
        // 감정 일기장 컨테이너 추가 - 카드 형태로 개선
        const diaryContainer = document.createElement('div');
        diaryContainer.className = 'emotion-diary-container';

        // 최근 한 달의 감정을 최신순으로 정렬하여 표시 (최대 30개)
        const sortedEmotions = [...emotions]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 30); // 최대 30개로 제한

        sortedEmotions.forEach(emotion => {
            const formattedDate = formatDate(emotion.date);
            const emotionIcon = getEmotionIcon(emotion.emotion);
            const emotionColor = getEmotionColor(emotion.emotion);
            const intensity = emotion.intensity;

            // 감정 카테고리 확인
            let categoryClass = 'neutral';
            if (['행복해', '편안해', '기대돼'].includes(emotion.emotion)) {
                categoryClass = 'positive';
            } else if (['슬퍼', '화가 나', '짜증나'].includes(emotion.emotion)) {
                categoryClass = 'negative';
            }

            // 감정 강도에 따른 이모티콘 크기 및 효과
            const sizeStyle = `font-size: ${1.5 + (intensity * 0.2)}rem;`;
            const intensityLabel = getIntensityLabel(intensity);

            // 날짜가 오늘인지 확인
            const today = getCurrentDate();
            const isToday = emotion.date === today;
            const dateDisplay = isToday ? (window.t ? window.t('common.today') : '오늘') : formattedDate;

            const diaryItem = document.createElement('div');
            diaryItem.className = `diary-card ${categoryClass} ${isToday ? 'today-emotion' : ''}`;
            diaryItem.dataset.date = emotion.date;
            diaryItem.innerHTML = `
                <div class="diary-card-header">
                    <div class="diary-date ${isToday ? 'today-date' : ''}">${dateDisplay}</div>
                    <div class="diary-intensity">${intensityLabel}</div>
                </div>
                <div class="diary-card-content">
                    <div class="diary-emotion-icon" style="${sizeStyle}">${emotionIcon}</div>
                    <div class="diary-emotion-info">
                        <div class="diary-emotion-name">${getTranslatedEmotion(emotion.emotion)}</div>
                        <div class="diary-reason">"${emotion.reason || '이유 없음'}"</div>
                    </div>
                </div>
            `;

            diaryContainer.appendChild(diaryItem);
        });

        // 완료 후 컨테이너에 추가
        diarySection.appendChild(diaryContainer);

        // 감정 항목 클릭 시 상세 정보 표시 이벤트 추가
        setTimeout(() => {
            document.querySelectorAll('.diary-card').forEach(card => {
                card.addEventListener('click', function() {
                    document.querySelectorAll('.diary-card').forEach(c => c.classList.remove('selected'));
                    this.classList.add('selected');
                });
            });
        }, 100);
    }

    // 감정 일기장을 parentContainer에 마지막에 추가 (AI 분석 이후)
    try {
        parentContainer.appendChild(diarySection);
    } catch (error) {
        console.error("감정 일기장 추가 오류:", error);
    }
}

// 감정 데이터 강제 새로고침 함수
async function forceRefreshEmotionData() {
    console.log("감정 데이터 강제 새로고침 시작");

    // 현재 활성화된 탭이 감정 기록 탭인지 확인
    const emotionHistoryTab = document.getElementById('emotion-history');
    const isEmotionTabActive = emotionHistoryTab && emotionHistoryTab.classList.contains('active');

    if (isEmotionTabActive) {
        // 감정 기록 탭이 활성화되어 있으면 즉시 새로고침
        console.log("감정 기록 탭이 활성화되어 있음, 즉시 데이터 새로고침 실행");
        await loadEmotionHistory();
    } else {
        // 감정 기록 탭이 비활성화되어 있으면 플래그만 설정
        console.log("감정 기록 탭이 비활성화되어 있음, 새로고침 플래그 설정");
        window.emotionDataNeedsRefresh = true;
    }
}

// 탭 전환 시 새로고침 체크 함수 - 속도 최적화
function checkAndRefreshEmotionData() {
    // 세션 스토리지에서도 확인
    const emotionUpdateTime = sessionStorage.getItem('emotionUpdateTime');
    const emotionJustRecorded = sessionStorage.getItem('emotionJustRecorded');

    if (window.emotionDataNeedsRefresh || emotionJustRecorded === 'true') {
        console.log("탭 전환 시 감정 데이터 새로고침 실행");
        window.emotionDataNeedsRefresh = false;
        sessionStorage.removeItem('emotionJustRecorded');
        sessionStorage.removeItem('emotionUpdateTime');

        // 지연 없이 즉시 로딩 (속도 개선)
        loadEmotionHistory();
    }
}

// 커스텀 이벤트 리스너 추가 (감정 기록 완료 시 호출됨)
document.addEventListener('emotionDataUpdated', function(event) {
    console.log("감정 데이터 업데이트 이벤트 수신:", event.detail);

    // 학생용 AI 인사이트 캐시 무효화 (새로운 감정 기록이 추가되었으므로)
    try {
        clearStudentInsightsCache();
        console.log("새로운 감정 기록으로 인한 학생 AI 인사이트 캐시 무효화 완료");
    } catch (error) {
        console.error("학생 AI 인사이트 캐시 무효화 오류:", error);
    }

    // 즉시 새로고침 플래그 설정
    window.emotionDataNeedsRefresh = true;

    // 현재 프로필 화면이 활성화되어 있고 감정 기록 탭이 선택되어 있으면
    const currentScreen = document.querySelector('.screen:not(.hidden)');
    const isProfileScreen = currentScreen && currentScreen.id === 'student-profile';
    const emotionTab = document.querySelector('#student-profile .tab-btn[data-tab="emotion-history"]');
    const isEmotionTabActive = emotionTab && emotionTab.classList.contains('active');

    if (isProfileScreen && isEmotionTabActive) {
        console.log("프로필 화면의 감정 탭에서 즉시 새로고침 실행");
        // 3초 대기 후 새로고침 (Firebase 동기화 대기)
        setTimeout(() => {
            forceRefreshEmotionData();
        }, 3000);
    } else {
        console.log("프로필 화면이 아니므로 플래그만 설정");
    }
});

// 감정 강도 라벨 가져오는 함수
function getIntensityLabel(intensity) {
    const intensityKeys = ['veryWeak', 'weak', 'normal', 'strong', 'veryStrong'];
    const key = intensityKeys[intensity - 1] || 'normal';
    
    if (window.t) {
        const translated = window.t(`profile.emotionHistory.diary.intensityLabels.${key}`);
        if (translated && translated !== `profile.emotionHistory.diary.intensityLabels.${key}`) {
            return translated;
        }
    }
    
    const fallbackLabels = ['매우 약함', '약함', '보통', '강함', '매우 강함'];
    return fallbackLabels[intensity - 1] || '보통';
}

// 감정 스티커북 렌더링 (연속 기록 보상)
function renderEmotionStickerBook(emotions, container) {
    // 최근 30일 감정만 표시
    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);

    const recentEmotions = emotions.filter(e => new Date(e.date) >= last30Days);

    // 평일 카운트 계산 (최근 30일 중 주말 제외)
    let weekdayCount = 0;
    const checkDate = new Date();
    for (let i = 0; i < 30; i++) {
        const currentDay = checkDate.getDay();
        if (currentDay !== 0 && currentDay !== 6) { // 0: 일요일, 6: 토요일
            weekdayCount++;
        }
        checkDate.setDate(checkDate.getDate() - 1);
    }

    // 평일 감정 기록만 필터링
    const weekdayEmotions = recentEmotions.filter(e => {
        const emotionDate = new Date(e.date);
        const emotionDay = emotionDate.getDay();
        return emotionDay !== 0 && emotionDay !== 6; // 주말 제외
    });

    const consecutiveDays = calculateConsecutiveDays(recentEmotions);

    // 기록이 없는 경우 안내 메시지 표시
    if (weekdayEmotions.length === 0) {
        container.innerHTML = `
            <div class="empty-sticker-message">
                <div class="empty-sticker-icon">🌟</div>
                <p>${window.t ? window.t('profile.emotionHistory.calendar.emptyStickers.description') || '아직 감정 기록이 없어요! 주말을 제외하고 매일 감정을 기록하면 스티커와 뱃지를 모을 수 있어요.' : '아직 감정 기록이 없어요! 주말을 제외하고 매일 감정을 기록하면 스티커와 뱃지를 모을 수 있어요.'}</p>
                <button class="btn record-emotion-btn" onclick="openModule('emotion')">${window.t ? window.t('profile.emotionHistory.calendar.emptyStickers.button') || '오늘의 감정 기록하기' : '오늘의 감정 기록하기'}</button>
            </div>
        `;
        return;
    }

    // 스티커북 HTML 생성
    let stickerHTML = `
        <div class="sticker-book">
            <div class="sticker-book-header">
                <h5>나의 감정 스티커북</h5>
                <div class="sticker-progress-bar">
                    <div class="sticker-progress" style="width: ${Math.min(100, weekdayEmotions.length / weekdayCount * 100)}%"></div>
                </div>
                <div class="sticker-progress-text">${window.t ? window.t('profile.emotionHistory.calendar.recordStats', { totalDays: weekdayCount, recordedDays: weekdayEmotions.length, percentage: Math.round(weekdayEmotions.length / weekdayCount * 100) }) : `평일 기준 ${weekdayCount}일 중 ${weekdayEmotions.length}일 기록 완료! (${Math.round(weekdayEmotions.length / weekdayCount * 100)}%)`}</div>
            </div>
    `;

    // 배지 표시 (3일 이상 연속 기록 시)
    if (consecutiveDays >= 3) {
        stickerHTML += `
            <div class="sticker-badges">
                <div class="sticker-badge">
                    <div class="badge-icon">🏆</div>
                    <div class="badge-text">${window.t ? window.t('profile.emotionHistory.calendar.streakBadge', { days: consecutiveDays }) : `평일 기준 ${consecutiveDays}일 연속 기록 중!`}</div>
                </div>
        `;

        // 추가 배지 조건들
        if (weekdayEmotions.length >= 10) {
            stickerHTML += `
                <div class="sticker-badge">
                    <div class="badge-icon">⭐</div>
                                                <div class="badge-text">${window.t ? window.t('profile.emotionHistory.calendar.badges.tenDays') || '10일 기록 달성!' : '10일 기록 달성!'}</div>
                </div>
            `;
        }

        if (weekdayEmotions.length >= 20) {
            stickerHTML += `
                <div class="sticker-badge">
                    <div class="badge-icon">🌟</div>
                                                <div class="badge-text">${window.t ? window.t('profile.emotionHistory.calendar.badges.twentyDays') || '20일 기록 달성!' : '20일 기록 달성!'}</div>
                </div>
            `;
        }

        stickerHTML += `</div>`;
    }

    // 다음 목표 안내
    if (consecutiveDays < 5) { // 5일 연속 목표
        const daysToGo = 5 - consecutiveDays;
        stickerHTML += `
            <div class="sticker-next-goal">
                <div class="goal-icon">💪</div>
                <p>${window.t ? window.t('profile.emotionHistory.calendar.streakGoalMessage', { daysToGo: daysToGo }) : `${daysToGo}일만 더 기록하면 5일 연속 기록 배지를 받을 수 있어요!`}</p>
            </div>
        `;
    } else if (weekdayEmotions.length < weekdayCount) {
        const daysToGo = weekdayCount - weekdayEmotions.length;
        stickerHTML += `
            <div class="sticker-next-goal">
                <div class="goal-icon">💪</div>
                <p>${window.t ? window.t('profile.emotionHistory.calendar.monthGoalMessage', { daysToGo: daysToGo }) : `${daysToGo}일만 더 기록하면 한 달 완성 배지를 받을 수 있어요!`}</p>
            </div>
        `;
    } else {
        stickerHTML += `
            <div class="sticker-next-goal achievement">
                <div class="goal-icon">🎉</div>
                <p>${window.t ? window.t('profile.emotionHistory.calendar.monthComplete') || '축하해요! 한 달 동안 평일 기준 모든 날에 감정을 기록했어요!' : '축하해요! 한 달 동안 평일 기준 모든 날에 감정을 기록했어요!'}</p>
            </div>
        `;
    }

    // 스티커 달력 그리드
    stickerHTML += `
        <div class="sticker-grid">
    `;

    // 최근 30일을 역순으로 표시
    const today = new Date();
    for (let i = 0; i < 30; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);

        const dateStr = formatDateForQuery(checkDate);
        const dayOfWeek = checkDate.getDay();
        const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);

        // 해당 날짜에 감정 기록이 있는지 확인
        const emotionForDate = recentEmotions.find(e => e.date === dateStr);

        // 주말이면 회색 스티커, 기록이 있으면 감정 아이콘, 없으면 빈 스티커
        let stickerContent = '';
        let stickerClass = 'empty-sticker';

        if (isWeekend) {
            stickerContent = '🏠';
            stickerClass = 'weekend-sticker';
        } else if (emotionForDate) {
            stickerContent = getEmotionIcon(emotionForDate.emotion);
            stickerClass = `emotion-sticker ${emotionForDate.emotion.replace(' ', '-').toLowerCase()}`;
        } else {
            stickerContent = '✖️';
        }

        // 날짜 포맷 (월/일)
        const month = checkDate.getMonth() + 1;
        const day = checkDate.getDate();

        stickerHTML += `
            <div class="sticker-day ${stickerClass}" data-date="${dateStr}">
                <div class="sticker-day-date">${month}/${day}</div>
                <div class="sticker-day-icon">${stickerContent}</div>
            </div>
        `;
    }

    stickerHTML += `
        </div>
    </div>
    `;

    // 컨테이너에 스티커북 내용 설정
    container.innerHTML = stickerHTML;

    // 감정 스티커 클릭 이벤트 추가
    document.querySelectorAll('.emotion-sticker').forEach(sticker => {
        sticker.addEventListener('click', function() {
            const dateStr = this.dataset.date;
            highlightEmotionInDiary(dateStr);
        });
    });
}

// 배지 획득 처리 함수 - 중복 체크 강화
async function updateStudentBadges(badgeType) {
    if (!AppState.currentUser) return false;

    // 중복 호출 방지를 위한 전역 변수 체크
    if (!window.badgeUpdateQueue) {
        window.badgeUpdateQueue = new Set();
    }

    // 이미 처리 중인 배지라면 중복 처리 방지
    if (window.badgeUpdateQueue.has(badgeType)) {
        console.log(`배지 ${badgeType} 이미 처리 중, 중복 방지`);
        return false;
    }

    window.badgeUpdateQueue.add(badgeType);

    try {
        // 사용자 정보로 배지 문서 참조 가져오기
        const badgesRef = collection(window.db, "student_badges");
        const badgeQuery = query(badgesRef, 
            where("school", "==", AppState.currentUser.school),
            where("grade", "==", AppState.currentUser.grade),
            where("class", "==", AppState.currentUser.class),
            where("studentNumber", "==", AppState.currentUser.number)
        );

        const badgeSnapshot = await getDocs(badgeQuery);

        if (badgeSnapshot.empty) {
            // 배지 정보가 없으면 새로 생성
            console.log(`새 배지 문서 생성: ${badgeType}`);
            await addDoc(badgesRef, {
                school: AppState.currentUser.school,
                grade: AppState.currentUser.grade,
                class: AppState.currentUser.class,
                studentNumber: AppState.currentUser.number,
                studentName: AppState.currentUser.name,
                badges: [{
                    type: badgeType,
                    earned: new Date().toISOString()
                }]
            });
            console.log(`배지 ${badgeType} 새로 획득`);
        } else {
            // 기존 배지 정보 업데이트
            const badgeDoc = badgeSnapshot.docs[0];
            const badgeData = badgeDoc.data();

            // 더 엄격한 중복 체크
            const existingBadges = badgeData.badges || [];
            const hasBadge = existingBadges.some(badge => badge.type === badgeType);

            if (!hasBadge) {
                // 배지 추가
                const updatedBadges = [...existingBadges, {
                    type: badgeType,
                    earned: new Date().toISOString()
                }];

                await updateDoc(badgeDoc.ref, { badges: updatedBadges });
                console.log(`배지 ${badgeType} 새로 획득`);
            } else {
                console.log(`배지 ${badgeType} 이미 보유 중, 중복 획득 방지`);
            }
        }

        return true;
    } catch (error) {
        console.error('배지 업데이트 오류:', error);
        return false;
    } finally {
        // 처리 완료 후 큐에서 제거
        window.badgeUpdateQueue.delete(badgeType);
    }
}

// 감정 달력과 스티커북을 통합한 함수
function renderEmotionCalendarWithStickers(emotions, container) {
    if (emotions.length === 0) {
        container.innerHTML = `
            <div class="empty-calendar-message">
                <div class="empty-calendar-icon">🗓️</div>
                <p>${window.t ? window.t('profile.emotionHistory.calendar.emptyMessage.title') : '아직 기록된 감정이 없어요!'}</p>
                <p>${window.t ? window.t('profile.emotionHistory.calendar.emptyMessage.subtitle') : '감정을 기록하면 달력에 예쁜 스티커가 붙여져요!'}</p>
                <button class="btn record-emotion-btn" onclick="openModule('emotion')">${window.t ? window.t('profile.emotionHistory.calendar.emptyMessage.button') : '감정 기록하러 가기'}</button>
            </div>
        `;
        return;
    }

    // 현재 보는 날짜 (상태에서 가져오거나 현재 날짜 사용)
    let viewDate = new Date();
    if (window.calendarState && window.calendarState.viewDate) {
        viewDate = window.calendarState.viewDate;
    } else {
        window.calendarState = { viewDate: viewDate };
    }

    const currentYear = viewDate.getFullYear();
    const currentMonth = viewDate.getMonth();

    // 월의 첫날과 마지막날
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);

    // 시작 요일 (0: 일요일)
    const startingDay = firstDay.getDay();

    // 월의 총 일수
    const monthLength = lastDay.getDate();

    // 일자별 감정 맵핑
    const emotionByDate = {};
    emotions.forEach(emotion => {
        const date = new Date(emotion.date);
        if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
            emotionByDate[date.getDate()] = emotion;
        }
    });

    // 최근 감정 기록 통계 (스티커북 기능용)
    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);
    const recentEmotions = emotions.filter(e => new Date(e.date) >= last30Days);

    // 연속 기록일 계산
    const consecutiveDays = calculateConsecutiveDays(recentEmotions);

    // 월 이름 배열 - 번역 지원
    const monthNames = window.t ? window.t('monthNames') : ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

    // 통합 캘린더 HTML 생성 - 가장 바깥쪽 컨테이너 제거하고 내부 확장
    let calendarHTML = `
        <!-- 달력 헤더 -->
        <div class="calendar-header" style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 15px; background-color: #B2DFDB; padding: 10px 15px; border-radius: 10px; width: 100%;">
            <button class="prev-month-btn" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; padding: 5px 10px;">◀</button>
            <h3 style="margin: 0; font-size: 1.3rem; font-weight: bold;">${currentYear}${window.t ? (window.t('common.year') || '년') : '년'} ${monthNames[currentMonth]}</h3>
            <button class="next-month-btn" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; padding: 5px 10px;">▶</button>
        </div>

        <!-- 스티커북 통계 표시 확장 -->
        <div class="sticker-book-stats" style="background-color: #f8f9fa; border-radius: 10px; padding: 15px; margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <div style="font-size: 0.9rem;">${window.t ? window.t('profile.emotionHistory.calendar.recordStats', { totalDays: getWeekdaysCount(currentYear, currentMonth), recordedDays: Object.keys(emotionByDate).length, percentage: Math.round(Object.keys(emotionByDate).length / getWeekdaysCount(currentYear, currentMonth) * 100) }) : `평일 기준 ${getWeekdaysCount(currentYear, currentMonth)}일 중 ${Object.keys(emotionByDate).length}일 기록 완료! (${Math.round(Object.keys(emotionByDate).length / getWeekdaysCount(currentYear, currentMonth) * 100)}%)`}</div>
            </div>

            ${consecutiveDays > 0 ? `
            <!-- 연속 기록 배지 표시 -->
            <div style="display: flex; align-items: center; justify-content: center; margin: 10px 0;">
                <div style="background-color: #FFF8E1; border-radius: 20px; padding: 8px 15px; display: flex; align-items: center; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                    <span style="font-size: 1.2rem; margin-right: 8px;">🏆</span>
                    <span style="font-weight: bold;">${window.t ? window.t('profile.emotionHistory.calendar.streakMessage', { days: consecutiveDays }) : `${consecutiveDays}일 연속 기록 중!`}</span>
                </div>
            </div>
            ` : ''}

            ${consecutiveDays > 0 && consecutiveDays < 5 ? `
            <!-- 다음 도전 배지 표시 -->
            <div style="background-color: #E3F2FD; border-radius: 10px; padding: 10px; margin-top: 10px; display: flex; align-items: center;">
                <div style="font-size: 1.2rem; margin-right: 10px;">💪</div>
                <div>${window.t ? window.t('profile.emotionHistory.calendar.streakBadgeGoal', { daysLeft: 5 - consecutiveDays }) : `${5 - consecutiveDays}일만 더 기록하면 5일 연속 기록 배지를 받을 수 있어요!`}</div>
            </div>
            ` : ''}

            ${consecutiveDays >= 5 ? `
            <!-- 축하 메시지 -->
            <div style="background-color: #E8F5E9; border-radius: 10px; padding: 10px; margin-top: 10px; display: flex; align-items: center;">
                <div style="font-size: 1.2rem; margin-right: 10px;">🎉</div>
                <div>${window.t ? window.t('profile.emotionHistory.calendar.congratsMessage') || '멋져요! 5일 이상 연속으로 감정을 기록했어요!' : '멋져요! 5일 이상 연속으로 감정을 기록했어요!'}</div>
            </div>
            ` : ''}
        </div>

        <!-- 요일 표시 줄 -->
        <div class="weekdays" style="display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; font-weight: bold; padding: 8px 0; background-color: #f5f5f5; border-radius: 10px; margin-bottom: 10px;">
            <div style="color: #FF5252;">${window.t ? window.t('dayOfWeek.일') : '일'}</div>
            <div>${window.t ? window.t('dayOfWeek.월') : '월'}</div>
            <div>${window.t ? window.t('dayOfWeek.화') : '화'}</div>
            <div>${window.t ? window.t('dayOfWeek.수') : '수'}</div>
            <div>${window.t ? window.t('dayOfWeek.목') : '목'}</div>
            <div>${window.t ? window.t('dayOfWeek.금') : '금'}</div>
            <div style="color: #3F51B5;">${window.t ? window.t('dayOfWeek.토') : '토'}</div>
        </div>

        <!-- 달력 날짜 그리드 -->
        <div class="calendar-days" style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px;">
    `;

    // 달력 시작 위치 빈칸 채우기
    for (let i = 0; i < startingDay; i++) {
        calendarHTML += `<div class="calendar-day empty" style="aspect-ratio: 1/1;"></div>`;
    }

    // 현재 날짜
    const today = new Date();

    // 달력 날짜 채우기
    for (let i = 1; i <= monthLength; i++) {
        const currentDate = new Date(currentYear, currentMonth, i);
        const dayOfWeek = currentDate.getDay();
        const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
        const isToday = i === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();

        const emotion = emotionByDate[i];

        let dayClass = 'calendar-day';
        if (isToday) dayClass += ' today';
        if (isWeekend) dayClass += ' weekend';
        if (emotion) dayClass += ' has-emotion';

        // 주말일 경우 배경색 다르게 표시 (개선 요청 적용)
        const bgColor = isWeekend 
            ? '#F5F5F5' // 주말 배경색
            : emotion ? '#E0F7FA' : '#FFFFFF'; // 감정 있을 때와 없을 때 배경색

        // 스티커 스타일의 날짜 셀
        calendarHTML += `
            <div class="${dayClass}" data-date="${i}" 
                style="aspect-ratio: 1/1; 
                background-color: ${bgColor}; 
                border-radius: 10px; 
                position: relative; 
                display: flex; 
                flex-direction: column; 
                align-items: center; 
                justify-content: center; 
                ${isToday ? 'border: 2px solid #4DB6AC;' : ''} 
                ${isToday ? 'box-shadow: 0 2px 8px rgba(77, 182, 172, 0.3);' : ''}
                transition: transform 0.2s ease;">

                <div style="position: absolute; top: 3px; left: 5px; font-size: 0.8rem; font-weight: ${isToday ? 'bold' : 'normal'};">${i}</div>

                ${isWeekend ? '<div style="position: absolute; bottom: 3px; right: 5px; font-size: 0.7rem;">🏠</div>' : ''}

                ${emotion ? `
                    <div style="font-size: 1.8rem; margin-top: 5px;">${getEmotionIcon(emotion.emotion)}</div>
                    <div style="font-size: 0.7rem; margin-top: 2px; color: ${getEmotionColor(emotion.emotion)}; font-weight: bold;">${getTranslatedEmotion(emotion.emotion)}</div>
                ` : ''}
            </div>
        `;
    }

    calendarHTML += `
        </div>

        <!-- 달력 하단 범례 -->
        <div class="calendar-legend" style="display: flex; flex-wrap: wrap; justify-content: center; gap: 15px; margin-top: 15px; padding: 10px; background-color: #f8f9fa; border-radius: 10px;">
            <div style="display: flex; align-items: center;">
                <div style="font-size: 0.9rem;">${window.t ? window.t('profile.emotionHistory.calendar.legend.recorded') : '감정 기록 있음'}</div>
                <div style="width: 12px; height: 12px; background-color: #E0F7FA; border-radius: 50%; margin-left: 5px;"></div>
            </div>
            <div style="display: flex; align-items: center;">
                <div style="font-size: 0.9rem;">${window.t ? window.t('profile.emotionHistory.calendar.legend.today') : '오늘'}</div>
                <div style="width: 12px; height: 12px; border: 2px solid #4DB6AC; border-radius: 50%; margin-left: 5px;"></div>
            </div>
            <div style="display: flex; align-items: center;">
                <div style="font-size: 0.9rem;">${window.t ? window.t('profile.emotionHistory.calendar.legend.weekend') : '주말'}</div>
                <div style="width: 12px; height: 12px; background-color: #F5F5F5; border-radius: 50%; margin-left: 5px;"></div>
            </div>
        </div>
    `;

    // 컨테이너에 HTML 추가
    container.innerHTML = calendarHTML;

    // 이전/다음 달 버튼 이벤트 리스너
    const prevBtn = container.querySelector('.prev-month-btn');
    const nextBtn = container.querySelector('.next-month-btn');

    if (prevBtn) {
        prevBtn.addEventListener('click', function() {
            const newDate = new Date(viewDate);
            newDate.setMonth(newDate.getMonth() - 1);
            window.calendarState.viewDate = newDate;
            renderEmotionCalendarWithStickers(emotions, container);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', function() {
            const newDate = new Date(viewDate);
            newDate.setMonth(newDate.getMonth() + 1);
            window.calendarState.viewDate = newDate;
            renderEmotionCalendarWithStickers(emotions, container);
        });
    }

    // 감정이 있는 날짜 클릭 이벤트
    const emotionDays = container.querySelectorAll('.calendar-day.has-emotion');
    emotionDays.forEach(day => {
        day.addEventListener('click', function() {
            const dayNum = this.dataset.date;
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            highlightEmotionInDiary(dateStr);

            // 클릭 효과
            this.style.transform = 'scale(1.1)';
            this.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';

            // 0.5초 후 원래대로
            setTimeout(() => {
                this.style.transform = '';
                this.style.boxShadow = '';
            }, 500);
        });
    });
}

// 해당 월의 주말을 제외한 날짜 수 계산
function getWeekdaysCount(year, month) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let weekdayCount = 0;

    for (let day = 1; day <= daysInMonth; day++) {
        const currentDate = new Date(year, month, day);
        const dayOfWeek = currentDate.getDay();

        // 주말(0: 일요일, 6: 토요일) 제외
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
            weekdayCount++;
        }
    }

    return weekdayCount;
}

// 감정 달력 렌더링 (주말 구분) - 초등학생 친화적 디자인으로 개선
function renderEmotionCalendar(emotions, container) {
    // 현재 날짜 기준으로 월 달력 생성 - 뷰에서 월 이동 가능하도록 상태 변수 사용
    let viewDate = new Date();
    if (window.calendarState && window.calendarState.viewDate) {
        viewDate = window.calendarState.viewDate;
    } else {
        window.calendarState = { viewDate: viewDate };
    }

    const currentMonth = viewDate.getMonth();
    const currentYear = viewDate.getFullYear();
    const today = new Date();

    // 해당 월의 첫날과 마지막날 구하기
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);

    // 달력 시작 위치 (이번 달 1일의 요일, 0: 일요일, 6: 토요일)
    const startingDay = firstDay.getDay();

    // 이번 달의 총 일수
    const monthLength = lastDay.getDate();

    // 일자별 감정 맵핑
    const emotionByDate = {};
    emotions.forEach(emotion => {
        const date = new Date(emotion.date);
        if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
            emotionByDate[date.getDate()] = emotion;
        }
    });

    // 달력 HTML 생성 - 더 귀엽고 초등학생 친화적인 디자인
    let calendarHTML = `
    <div class="emotion-calendar">
        <div class="calendar-header">
            <div class="month-navigation">
                <button class="month-nav-btn prev-month" title="이전 달">
                    <i class='bx bx-chevron-left'></i>
                </button>
                <div class="month-year">${currentYear}${window.t ? (window.t('common.year') || '년') : '년'} ${window.t && window.t('monthNames') ? window.t('monthNames')[currentMonth] : `${currentMonth + 1}월`}</div>
                <button class="month-nav-btn next-month" title="다음 달">
                    <i class='bx bx-chevron-right'></i>
                </button>
            </div>
            <div class="calendar-legend">
                <div class="legend-item"><span class="legend-icon">🏠</span> ${window.t ? window.t('profile.emotionHistory.calendar.legend.weekend') : '주말 (쉬는 날)'}</div>
                <div class="legend-item"><span class="legend-icon">😊</span> ${window.t ? window.t('profile.emotionHistory.calendar.legend.recorded') : '감정 기록 있음'}</div>
            </div>
        </div>
        <div class="calendar-body">
            <div class="weekdays">
                <div class="weekday weekend">${window.t ? window.t('dayOfWeek.일') : '일'}</div>
                <div class="weekday">${window.t ? window.t('dayOfWeek.월') : '월'}</div>
                <div class="weekday">${window.t ? window.t('dayOfWeek.화') : '화'}</div>
                <div class="weekday">${window.t ? window.t('dayOfWeek.수') : '수'}</div>
                <div class="weekday">${window.t ? window.t('dayOfWeek.목') : '목'}</div>
                <div class="weekday">${window.t ? window.t('dayOfWeek.금') : '금'}</div>
                <div class="weekday weekend">${window.t ? window.t('dayOfWeek.토') : '토'}</div>
            </div>
            <div class="days">
    `;

    // 달력 시작 위치 빈칸 채우기
    for (let i = 0; i < startingDay; i++) {
        calendarHTML += `<div class="day empty"></div>`;
    }

    // 날짜 채우기
    for (let i = 1; i <= monthLength; i++) {
        // 해당 날짜의 요일 계산 (0: 일요일, 6: 토요일)
        const currentDate = new Date(currentYear, currentMonth, i);
        const dayOfWeek = currentDate.getDay();
        const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);

        const isToday = i === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
        const emotion = emotionByDate[i];

        // 감정에 따른 클래스 및 아이콘 결정
        let emotionClass = '';
        let emotionIcon = '';
        let emotionStyle = '';

        if (emotion) {
            emotionClass = `has-emotion ${emotion.emotion.replace(' ', '-').toLowerCase()}`;
            emotionIcon = getEmotionIcon(emotion.emotion);
            const emotionColor = getEmotionColor(emotion.emotion);
            emotionStyle = `background-color: ${emotionColor}33; border: 2px solid ${emotionColor};`; // 경계선 추가
        }

        const todayClass = isToday ? 'today' : '';
        const weekendClass = isWeekend ? 'weekend' : '';

        // 더 귀여운 달력 셀 디자인
        calendarHTML += `
            <div class="day ${emotionClass} ${todayClass} ${weekendClass}" 
                 data-date="${i}" 
                 data-weekend="${isWeekend}" 
                 style="${emotionStyle}">
                <div class="date-number">${i}</div>
                ${isWeekend ? '<div class="weekend-icon">🏠</div>' : ''}
                ${emotion ? `<div class="day-emotion">${emotionIcon}</div>` : ''}
            </div>
        `;
    }

    calendarHTML += `
            </div>
        </div>
    </div>
    `;

    // 컨테이너에 달력 추가
    container.innerHTML = calendarHTML;

    // 이전 달, 다음 달 버튼 이벤트 추가
    const prevMonthBtn = container.querySelector('.prev-month');
    const nextMonthBtn = container.querySelector('.next-month');

    if (prevMonthBtn) {
        prevMonthBtn.addEventListener('click', function() {
            // 새 Date 객체 생성하여 이전 달로 설정
            const newDate = new Date(viewDate);
            newDate.setMonth(newDate.getMonth() - 1);
            window.calendarState.viewDate = newDate;
            loadEmotionHistory();
        });
    }

    if (nextMonthBtn) {
        nextMonthBtn.addEventListener('click', function() {
            // 새 Date 객체 생성하여 다음 달로 설정
            const newDate = new Date(viewDate);
            newDate.setMonth(newDate.getMonth() + 1);
            window.calendarState.viewDate = newDate;
            loadEmotionHistory();
        });
    }

    // 달력 날짜 클릭 이벤트 추가
    document.querySelectorAll('.day.has-emotion').forEach(day => {
        day.addEventListener('click', function() {
            const dayNumber = this.dataset.date;
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;

            // 해당 날짜의 감정을 강조 표시
            highlightEmotionInDiary(dateStr);
        });
    });
}

// 감정 통계 렌더링 - 초등학생 친화적으로 개선 (효율적인 디자인)
function renderEmotionStats(emotions, container) {
    if (emotions.length === 0) {
        // 감정 기록이 없는 경우 - 더 친근한 메시지로 개선
        container.innerHTML = `
            <div class="empty-stats-message">
                <div class="empty-stats-icon">🌈</div>
                <p>아직 기록된 감정이 없어요!</p>
                <p>오늘의 감정을 기록하면 여기에 멋진 통계가 나타날 거예요!</p>
                <button class="btn record-emotion-btn" onclick="openModule('emotion')">감정 기록하러 가기</button>
            </div>
        `;
        return;
    }

    // 감정 카테고리 정의 - 새로운 감정 포함
    const emotionCategories = {
        positive: ['행복해', '편안해', '기대돼', '뿌듯해'],
        negative: ['슬퍼', '화가 나', '걱정돼', '외로워'],
        neutral: ['지루해', '궁금해', '피곤해', '고민돼']
    };

    // 카테고리별 감정 목록 (설명 추가)
    const categoryDescriptions = {
        positive: window.t ? window.t('profile.emotionHistory.summary.positiveEmotions') : '기분 좋은 감정',
        negative: window.t ? window.t('profile.emotionHistory.summary.negativeEmotions') : '기분 안 좋은 감정',
        neutral: window.t ? window.t('profile.emotionHistory.summary.neutralEmotions') : '중간 감정'
    };

    // 카테고리별 아이콘과 색상
    const categoryIcons = {
        positive: '😊',
        negative: '☁️',
        neutral: '🌈'
    };

    // 카테고리별 색상
    const categoryColors = {
        positive: '#4CAF50',  // 초록색
        negative: '#FF5252',  // 빨간색
        neutral: '#2196F3'    // 파란색
    };

    // 감정별 및 카테고리별 카운트 계산
    const emotionCounts = {};
    const categoryCounts = {
        positive: 0,
        negative: 0,
        neutral: 0
    };
    const totalEmotions = emotions.length;

    emotions.forEach(emotion => {
        const emotionName = emotion.emotion;
        emotionCounts[emotionName] = (emotionCounts[emotionName] || 0) + 1;

        // 카테고리 카운트 증가
        for (const [category, emotionList] of Object.entries(emotionCategories)) {
            if (emotionList.includes(emotionName)) {
                categoryCounts[category]++;
                break;
            }
        }
    });

    // 가장 많은 감정 찾기
    let mostFrequentEmotion = '';
    let maxCount = 0;

    Object.entries(emotionCounts).forEach(([emotion, count]) => {
        if (count > maxCount) {
            mostFrequentEmotion = emotion;
            maxCount = count;
        }
    });

    // 개선된 통계 HTML 생성 - 효율적인 디자인
    let statsHTML = `
        <div class="emotion-stats-container">
            <!-- 내가 가장 많이 느낀 감정은 -->
            <div class="main-emotion-section">
                <h3 style="margin-bottom: 15px; text-align: center; font-size: 1.2rem;">${window.t ? window.t('profile.emotionHistory.summary.topEmotion') : '내가 가장 많이 느낀 감정은'}</h3>
                <div style="display: flex; align-items: center; background-color: white; padding: 15px; border-radius: 10px; box-shadow: 0 2px 5px rgba(0,0,0,0.1);">
                    <div style="margin-right: 15px; font-size: 2rem;">${getEmotionIcon(mostFrequentEmotion)}</div>
                    <div style="font-weight: bold; font-size: 1.3rem; color: ${getEmotionColor(mostFrequentEmotion)};">${getTranslatedEmotion(mostFrequentEmotion)}</div>
                    <div style="margin-left: auto; font-size: 0.9rem;">${window.t ? window.t('profile.emotionHistory.summary.totalDays', { total: totalEmotions, count: emotionCounts[mostFrequentEmotion] }) : `총 ${totalEmotions}일 중 ${emotionCounts[mostFrequentEmotion]}일`} (${Math.round(emotionCounts[mostFrequentEmotion] / totalEmotions * 100)}%)</div>
                </div>
            </div>

            <!-- 내 감정의 종류 - 이미지와 동일하게 추가 -->
            <div class="emotion-category-section" style="margin-top: 25px;">
                <h3 style="margin-bottom: 15px; text-align: center; font-size: 1.2rem;">${window.t ? window.t('profile.emotionHistory.summary.emotionTypes') : '내 감정의 종류'}</h3>
    `;

    // 감정 카테고리별 통계 - 이미지와 유사한 디자인 적용
    const categoryLabels = {
        positive: window.t ? window.t('profile.emotionHistory.summary.positiveEmotions') : '기분 좋은 감정',
        negative: window.t ? window.t('profile.emotionHistory.summary.negativeEmotions') : '기분 안 좋은 감정',
        neutral: window.t ? window.t('profile.emotionHistory.summary.neutralEmotions') : '중간 감정'
    };

    for (const [category, count] of Object.entries(categoryCounts)) {
        if (count > 0) {
            const categoryName = categoryLabels[category];
            const percentage = Math.round((count / totalEmotions) * 100);
            const days = count;
            let color;
            let icon;

            switch(category) {
                case 'positive':
                    color = '#4CAF50'; // 초록색
                    icon = '😊';
                    break;
                case 'negative':
                    color = '#FF5252'; // 빨간색
                    icon = '☁️';
                    break;
                case 'neutral':
                    color = '#2196F3'; // 파란색
                    icon = '🌈';
                    break;
            }

            // 이미지와 동일한 스타일로 표현
            statsHTML += `
                <div style="margin-bottom: 15px; background-color: #f9f9f9; border-radius: 10px; padding: 15px;">
                    <div style="display: flex; align-items: center; margin-bottom: 8px;">
                        <div style="margin-right: 10px; font-size: 1.5rem;">${icon}</div>
                        <div style="font-weight: bold;">${categoryName}</div>
                        <div style="margin-left: auto;">${days}일 (${percentage}%)</div>
                    </div>
                    <div style="height: 20px; background-color: #eeeeee; border-radius: 10px; position: relative;">
                        <div style="position: absolute; height: 100%; width: ${percentage}%; background-color: ${color}; border-radius: 10px; display: flex; align-items: center;">
                            <span style="color: white; font-weight: bold; font-size: 0.9rem; margin-left: 10px;">${percentage}%</span>
                        </div>
                    </div>
                </div>
            `;
        }
    }

    statsHTML += `
            </div>

            <!-- 어떤 감정을 얼마나 느꼈나요? - 이미지와 유사한 디자인 -->
            <div class="emotion-detail-section" style="margin-top: 25px;">
                <h3 style="margin-bottom: 15px; text-align: center; font-size: 1.2rem;">${window.t ? window.t('profile.emotionHistory.summary.emotionBreakdown') : '어떤 감정을 얼마나 느꼈나요?'}</h3>
    `;

    // 감정별 통계 - 이미지와 유사한 디자인 적용
    const sortedEmotions = Object.entries(emotionCounts)
        .sort((a, b) => b[1] - a[1])
        .filter(([_, count]) => count > 0);

    sortedEmotions.forEach(([emotion, count]) => {
        const percentage = Math.round((count / totalEmotions) * 100);
        const icon = getEmotionIcon(emotion);
        const color = getEmotionColor(emotion);

        // 이미지와 유사하게 디자인
        statsHTML += `
            <div style="margin-bottom: 10px; background-color: #f9f9f9; border-radius: 10px; padding: 8px 15px;">
                <div style="display: flex; align-items: center; margin-bottom: 5px;">
                    <div style="margin-right: 10px; font-size: 1.5rem;">${icon}</div>
                    <div style="font-weight: bold;">${getTranslatedEmotion(emotion)}</div>
                    <div style="margin-left: auto;">${window.t ? window.t('profile.emotionHistory.summary.dayCount', { count: count }) : `${count}일`}</div>
                </div>
                <div style="height: 15px; background-color: #eeeeee; border-radius: 10px; position: relative;">
                    <div style="position: absolute; height: 100%; width: ${percentage}%; background-color: ${color}; border-radius: 10px; display: flex; align-items: center;">
                        <span style="color: white; font-weight: bold; font-size: 0.9rem; margin-left: 10px;">${percentage}%</span>
                    </div>
                </div>
            </div>
        `;
    });

    statsHTML += `
                </div>
            </div>
        </div>
    `;

    // 컨테이너에 통계 HTML 추가
    container.innerHTML = statsHTML;
}

// 연속 기록일 계산 (평일만 카운트, 주말 제외)
function calculateConsecutiveDays(emotions) {
    if (emotions.length === 0) return 0;

    // 날짜순 정렬
    const sortedEmotions = [...emotions].sort((a, b) => new Date(b.date) - new Date(a.date));

    // 현재 날짜
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 가장 최근 기록 날짜 찾기 (주말 제외)
    let latestEmotionDate = null;
    let latestDay = -1;

    // 우선 최근 평일 기록 찾기
    for (const emotion of sortedEmotions) {
        const emotionDate = new Date(emotion.date);
        emotionDate.setHours(0, 0, 0, 0);
        const emotionDay = emotionDate.getDay();

        // 주말이 아닌 기록만 고려
        if (emotionDay !== 0 && emotionDay !== 6) {
            latestEmotionDate = emotionDate;
            latestDay = emotionDay;
            break;
        }
    }

    // 평일 기록이 없는 경우
    if (!latestEmotionDate) return 0;

    // 최근 평일 기록이 너무 오래된 경우 (주말 감안하여 최대 5일까지 허용)
    const timeDiff = today - latestEmotionDate;
    const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));

    // 토, 일요일인 경우는 금요일까지 기록이 있으면 연속으로 인정
    const todayDay = today.getDay();
    let maxAllowedDiff = 1; // 기본값: 하루 차이까지 허용

    // 오늘이 월요일이면, 금요일 기록까지 연속으로 인정 (주말 건너뛰기)
    if (todayDay === 1 && latestDay === 5) { // 월요일이고 마지막 기록이 금요일
        maxAllowedDiff = 3; // 금-토-일-월 = 3일 차이 허용
    } else if (todayDay === 0 || todayDay === 6) { // 오늘이 주말이면
        // 가장 최근 평일(금요일) 기록까지 인정
        const lastWeekday = todayDay === 0 ? 2 : 1; // 일요일은 2일 전, 토요일은 1일 전이 금요일
        maxAllowedDiff = lastWeekday;
    }

    if (daysDiff > maxAllowedDiff) return 0;

    // 연속 평일 계산
    let consecutiveDays = 1;
    let checkDate = new Date(latestEmotionDate);

    while (consecutiveDays < sortedEmotions.length) {
        // 이전 평일 찾기
        do {
            checkDate.setDate(checkDate.getDate() - 1);
        } while (checkDate.getDay() === 0 || checkDate.getDay() === 6); // 주말 건너뛰기

        const checkDateStr = formatDateForQuery(checkDate);
        const hasEmotion = sortedEmotions.some(emotion => emotion.date === checkDateStr);

        if (hasEmotion) {
            consecutiveDays++;
        } else {
            break;
        }
    }

    // 배지 획득 조건 확인 및 처리 (5일 연속 기록)
    if (consecutiveDays >= 5) {
        // 배지 업데이트 함수 호출
        updateStudentBadges('consecutive-5-days');
    }

    // 한 달 완성 배지 확인 (해당 월의 평일 기록 모두 완료)
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const monthEmotions = emotions.filter(e => {
        const date = new Date(e.date);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });

    if (monthEmotions.length > 0) {
        // 이번 달의 평일 수 계산
        const weekdayCount = getWeekdaysCount(currentYear, currentMonth);
        const recordedWeekdays = new Set();

        monthEmotions.forEach(e => {
            const date = new Date(e.date);
            const day = date.getDay();
            if (day !== 0 && day !== 6) { // 주말 제외
                recordedWeekdays.add(date.getDate());
            }
        });

        // 이번 달의 모든 평일에 기록했는지 확인
        if (recordedWeekdays.size === weekdayCount) {
            // 한 달 완성 배지 업데이트
            updateStudentBadges('monthly-completion');
        }
    }

    return consecutiveDays;
}

// 배지 컬렉션 로드 - 새로운 UI
async function loadBadgesCollection() {
    if (!AppState.currentUser) {
        console.error('사용자 정보가 없습니다.');
        return;
    }

    const badgesList = document.getElementById('badges-list');
    if (!badgesList) {
        console.error('배지 목록 컨테이너를 찾을 수 없습니다.');
        return;
    }

    badgesList.innerHTML = '<p class="loading-text"><i class="bx bx-loader bx-spin"></i> 배지 정보를 불러오는 중...</p>';

    try {
        // 배지 정보 가져오기
        const badgesRef = collection(window.db, "student_badges");
        const badgeQuery = query(badgesRef, 
            where("school", "==", AppState.currentUser.school),
            where("grade", "==", AppState.currentUser.grade),
            where("class", "==", AppState.currentUser.class),
            where("studentNumber", "==", AppState.currentUser.number)
        );

        const badgeSnapshot = await getDocs(badgeQuery);

        // 모든 배지 정보 (25개) - 번역 지원
        const getBadgeInfo = (type) => {
            const iconMap = {
                'first-step': '🔥', 'consecutive-3-days': '⚡', 'consecutive-5-days': '🏆', 'consecutive-10-days': '🏃',
                'total-10-days': '🎯', 'total-20-days': '📝', 'total-40-days': '🌟', 'total-60-days': '💎',
                'total-80-days': '👑', 'total-100-days': '🏅', 'total-150-days': '🌈', 'emotion-diversity': '🌈',
                'emotion-explorer': '🎨', 'happy-master': '😊', 'calm-master': '😌', 'excited-expert': '😃',
                'boredom-overcome': '😐', 'curiosity-finder': '😨', 'rest-needed': '😤', 'sadness-understanding': '😢',
                'anger-control': '😠', 'worry-release': '😰', 'emotion-controller': '💪', 'mood-changer': '🌅',
                'monthly-completion': '🌟'
            };
            
            const defaultInfo = {
                'first-step': { name: '첫 걸음 배지', description: '첫 감정 기록 완료!', hint: '감정을 한 번 기록하면 획득!' },
                'consecutive-3-days': { name: '3일 연속 배지', description: '평일 3일 연속 기록!', hint: '평일 기준 3일 연속 기록하면 획득!' },
                'consecutive-5-days': { name: '5일 연속 배지', description: '평일 5일 연속 기록!', hint: '평일 기준 5일 연속 기록하면 획득!' },
                'consecutive-10-days': { name: '10일 연속 배지', description: '평일 10일 연속 기록!', hint: '평일 기준 10일 연속 기록하면 획득!' },
                'total-10-days': { name: '10일 달성 배지', description: '총 10일 기록 완료!', hint: '총 10일 기록하면 획득!' },
                'total-20-days': { name: '20일 달성 배지', description: '총 20일 기록 완료!', hint: '총 20일 기록하면 획득!' },
                'total-40-days': { name: '40일 달성 배지', description: '총 40일 기록 완료!', hint: '총 40일 기록하면 획득!' },
                'total-60-days': { name: '60일 달성 배지', description: '총 60일 기록 완료!', hint: '총 60일 기록하면 획득!' },
                'total-80-days': { name: '80일 달성 배지', description: '총 80일 기록 완료!', hint: '총 80일 기록하면 획득!' },
                'total-100-days': { name: '100일 달성 배지', description: '총 100일 기록 완료!', hint: '총 100일 기록하면 획득!' },
                'total-150-days': { name: '150일 달성 배지', description: '총 150일 기록 완료!', hint: '총 150일 기록하면 획득!' },
                'emotion-diversity': { name: '감정 다양성 배지', description: '9가지 감정 모두 기록!', hint: '9가지 감정을 모두 기록하면 획득!' },
                'emotion-explorer': { name: '감정 탐험가 배지', description: '6가지 이상 감정 기록!', hint: '6가지 이상 감정을 기록하면 획득!' },
                'happy-master': { name: '행복 마스터 배지', description: '행복해를 15번 기록!', hint: '행복해 감정을 15번 기록하면 획득!' },
                'calm-master': { name: '평온함의 달인 배지', description: '편안해를 10번 기록!', hint: '편안해 감정을 10번 기록하면 획득!' },
                'excited-expert': { name: '기대감 전문가 배지', description: '기대돼를 10번 기록!', hint: '기대돼 감정을 10번 기록하면 획득!' },
                'boredom-overcome': { name: '지루함 극복 배지', description: '지루해를 5번 기록!', hint: '지루해 감정을 5번 기록하면 획득!' },
                'curiosity-finder': { name: '호기심 발견 배지', description: '궁금해를 8번 기록!', hint: '궁금해 감정을 8번 기록하면 획득!' },
                'rest-needed': { name: '휴식 필요 배지', description: '피곤해를 5번 기록!', hint: '피곤해 감정을 5번 기록하면 획득!' },
                'sadness-understanding': { name: '슬픔 이해하기 배지', description: '슬퍼를 5번 기록!', hint: '슬퍼 감정을 5번 기록하면 획득!' },
                'anger-control': { name: '화 다스리기 배지', description: '화가 나를 5번 기록!', hint: '화가 나 감정을 5번 기록하면 획득!' },
                'worry-release': { name: '걱정 털어내기 배지', description: '걱정돼를 5번 기록!', hint: '걱정돼 감정을 5번 기록하면 획득!' },
                'emotion-controller': { name: '감정 조절사 배지', description: '부정→긍정 감정 변화!', hint: '부정적 감정 후 긍정적 감정을 기록하면 획득!' },
                'mood-changer': { name: '기분 전환 배지', description: '같은 날 감정 변화!', hint: '같은 날 감정을 긍정적으로 바꿔 기록하면 획득!' },
                'monthly-completion': { name: '한 달 완성 배지', description: '한 달 모든 평일 기록!', hint: '한 달 동안 모든 평일에 기록하면 획득!' }
            };
            
            if (window.t && window.t('profile.badges.badgeList.' + type)) {
                const translatedBadge = window.t('profile.badges.badgeList.' + type);
                return {
                    icon: iconMap[type] || '🏅',
                    name: translatedBadge.name || defaultInfo[type]?.name || type,
                    description: translatedBadge.description || defaultInfo[type]?.description || '',
                    hint: translatedBadge.hint || defaultInfo[type]?.hint || ''
                };
            }
            
            return {
                icon: iconMap[type] || '🏅',
                ...defaultInfo[type]
            };
        };
        
        const allBadgeTypes = [
            'first-step', 'consecutive-3-days', 'consecutive-5-days', 'consecutive-10-days',
            'total-10-days', 'total-20-days', 'total-40-days', 'total-60-days', 'total-80-days',
            'total-100-days', 'total-150-days', 'emotion-diversity', 'emotion-explorer',
            'happy-master', 'calm-master', 'excited-expert', 'boredom-overcome', 'curiosity-finder',
            'rest-needed', 'sadness-understanding', 'anger-control', 'worry-release',
            'emotion-controller', 'mood-changer', 'monthly-completion'
        ];

        // 사용자가 획득한 배지
        let userBadges = [];
        if (!badgeSnapshot.empty) {
            const badgeDoc = badgeSnapshot.docs[0];
            const badgeData = badgeDoc.data();
            userBadges = badgeData.badges || [];
        }

        const earnedBadgeTypes = new Set(userBadges.map(b => b.type));
        const totalBadges = allBadgeTypes.length;
        const earnedCount = userBadges.length;
        const progressPercent = Math.round((earnedCount / totalBadges) * 100);

        // HTML 생성
        const badgeTitle = window.t ? window.t('profile.badges.title') : '🏅 나의 배지 컬렉션';
        const earnedLabel = window.t ? window.t('profile.badges.earned') : '획득한 배지';
        const notEarnedLabel = window.t ? window.t('profile.badges.notEarned') : '다음 목표';
        const progressText = window.t ? window.t('profile.badges.progressText', { earnedCount, totalCount: totalBadges }) : `${earnedCount}개 획득 / ${totalBadges}개 전체`;
        
        let html = `
            <!-- 진행도 표시 -->
            <div class="badge-progress">
                <h3>${badgeTitle}</h3>
                <div class="progress-text">${progressText}</div>
                <div class="progress-bar">
                    <div class="progress-fill static-progress" style="width: ${progressPercent}%"></div>
                </div>
            </div>

            <!-- 탭 메뉴 -->
            <div class="badge-tabs">
                <div class="badge-tab active" data-tab="earned">${earnedLabel} (${earnedCount})</div>
                <div class="badge-tab" data-tab="not-earned">${notEarnedLabel} (${totalBadges - earnedCount})</div>
            </div>

            <!-- 획득한 배지 탭 -->
            <div class="badge-tab-content active" id="earned-badges">
        `;

        if (earnedCount === 0) {
            const noBadgesTitle = window.t ? window.t('profile.badges.noBadges.title') : '아직 획득한 배지가 없어요!';
            const noBadgesSubtitle = window.t ? window.t('profile.badges.noBadges.subtitle') : '감정을 기록하면 첫 번째 배지를 받을 수 있어요.';
            const noBadgesButton = window.t ? window.t('profile.badges.noBadges.button') : '감정 기록하기';
            
            html += `
                <div class="empty-badges">
                    <div class="empty-badges-icon">🏅</div>
                    <p>${noBadgesTitle}</p>
                    <p>${noBadgesSubtitle}</p>
                    <button class="btn" onclick="openModule('emotion')">${noBadgesButton}</button>
                </div>
            `;
        } else {
            html += '<div class="badges-grid">';
            userBadges.forEach(badge => {
                const badgeDetails = getBadgeInfo(badge.type);
                if (badgeDetails) {
                    const formattedDate = formatDateSimple(badge.earned);

                    // 오늘 날짜 확인
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const badgeDate = new Date(badge.earned);
                    badgeDate.setHours(0, 0, 0, 0);
                    const isToday = today.getTime() === badgeDate.getTime();

                    const todayText = window.t ? window.t('profile.badges.today') : '오늘';
                    const earnedText = window.t ? window.t('profile.badges.earnedDate', { date: isToday ? todayText : formattedDate }) : `획득: ${isToday ? todayText : formattedDate}`;
                    const newBadgeText = window.t ? window.t('profile.badges.newBadge') : 'NEW!';

                    // 배지 카드 (wrapper 없이 직접 그리드 아이템으로)
                    html += `
                        <div class="badge-card earned" style="position: relative;">
                            <div class="badge-icon">${badgeDetails.icon}</div>
                            <div class="badge-info">
                                <div class="badge-name">${badgeDetails.name}</div>
                                <div class="badge-description">${badgeDetails.description}</div>
                                <div class="badge-date">${earnedText}</div>
                            </div>
                            ${isToday ? `<div class="new-badge-floating">${newBadgeText}</div>` : ''}
                        </div>
                    `;
                }
            });
            html += '</div>';
        }

        html += `
            </div>

            <!-- 미획득 배지 탭 -->
            <div class="badge-tab-content" id="not-earned-badges">
                <div class="badges-grid">
        `;

        // 미획득 배지 모두 표시
        allBadgeTypes.forEach(type => {
            if (!earnedBadgeTypes.has(type)) {
                const info = getBadgeInfo(type);
                html += `
                    <div class="badge-card not-earned">
                        <div class="badge-icon">${info.icon}</div>
                        <div class="badge-info">
                            <div class="badge-name">${info.name}</div>
                            <div class="badge-description">${info.description}</div>
                            <div class="badge-hint">${info.hint}</div>
                        </div>
                    </div>
                `;
            }
        });

        html += `
                </div>
            </div>
        `;

        badgesList.innerHTML = html;

        // 탭 전환 이벤트 추가
        const tabButtons = badgesList.querySelectorAll('.badge-tab');
        const tabContents = badgesList.querySelectorAll('.badge-tab-content');

        tabButtons.forEach(tab => {
            tab.addEventListener('click', function() {
                // 모든 탭 비활성화
                tabButtons.forEach(t => t.classList.remove('active'));
                tabContents.forEach(c => c.classList.remove('active'));

                // 클릭한 탭 활성화
                this.classList.add('active');
                const targetTab = this.dataset.tab;
                const targetContent = document.getElementById(targetTab + '-badges');
                if (targetContent) {
                    targetContent.classList.add('active');
                }
            });
        });

    } catch (error) {
        console.error('배지 컬렉션 로드 오류:', error);
        const errorMessage = window.t ? window.t('profile.badges.loading') : '배지 정보를 불러오는 중 오류가 발생했습니다.';
        const retryButton = window.t ? window.t('profile.badges.retryButton') : '다시 시도';
        
        badgesList.innerHTML = `
            <div class="error-message">
                <div class="error-icon">❌</div>
                <p>${errorMessage}</p>
                <button class="btn btn-secondary" onclick="loadBadgesCollection()">${retryButton}</button>
            </div>
        `;
    }
}

// 배지 표시 상태 업데이트 - 이제 사용하지 않음 (날짜 기반으로 변경)
/*
async function updateBadgeDisplayed(docId, badgeType) {
    try {
        const badgeRef = doc(window.db, "student_badges", docId);
        const badgeDoc = await getDoc(badgeRef);

        if (badgeDoc.exists()) {
            const badgeData = badgeDoc.data();
            const updatedBadges = badgeData.badges.map(badge => {
                if (badge.type === badgeType) {
                    return { ...badge, displayed: true };
                }
                return badge;
            });

            await updateDoc(badgeRef, { badges: updatedBadges });
        }
    } catch (error) {
        console.error('배지 표시 상태 업데이트 오류:', error);
    }
}
*/

// 모든 배지 체크 함수 (메인 함수) - 중복 방지 강화
async function checkAllBadges(emotions) {
    if (!emotions || emotions.length === 0) return;

    console.log("모든 배지 체크 시작, 감정 데이터:", emotions.length, "개");

    // 한 번에 체크할 배지들을 모아서 처리
    const badgesToCheck = [];

    // 첫 걸음 배지
    if (emotions.length >= 1) {
        badgesToCheck.push('first-step');
    }

    // 총 기록 일수 배지들
    const totalDays = emotions.length;
    const dayMilestones = [10, 20, 40, 60, 80, 100, 150];
    const dayBadgeTypes = ['total-10-days', 'total-20-days', 'total-40-days', 'total-60-days', 'total-80-days', 'total-100-days', 'total-150-days'];

    dayMilestones.forEach((milestone, index) => {
        if (totalDays >= milestone) {
            badgesToCheck.push(dayBadgeTypes[index]);
        }
    });

    // 연속 기록 배지 체크
    const consecutiveDays = calculateConsecutiveDays(emotions);
    if (consecutiveDays >= 3) badgesToCheck.push('consecutive-3-days');
    if (consecutiveDays >= 5) badgesToCheck.push('consecutive-5-days');
    if (consecutiveDays >= 10) badgesToCheck.push('consecutive-10-days');

    // 감정 다양성 배지 체크
    const recordedEmotions = new Set(emotions.map(e => e.emotion));
    if (recordedEmotions.size >= 6) badgesToCheck.push('emotion-explorer');
    if (recordedEmotions.size >= 9) badgesToCheck.push('emotion-diversity');

    // 개별 감정 배지들 체크
    const emotionCounts = {};
    emotions.forEach(e => {
        emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
    });

    if (emotionCounts['행복해'] >= 15) badgesToCheck.push('happy-master');
    if (emotionCounts['편안해'] >= 10) badgesToCheck.push('calm-master');
    if (emotionCounts['기대돼'] >= 10) badgesToCheck.push('excited-expert');
    if (emotionCounts['지루해'] >= 5) badgesToCheck.push('boredom-overcome');
    if (emotionCounts['긍금해'] >= 8) badgesToCheck.push('curiosity-finder');
    if (emotionCounts['피곤해'] >= 5) badgesToCheck.push('rest-needed');
    if (emotionCounts['슬퍼'] >= 5) badgesToCheck.push('sadness-understanding');
    if (emotionCounts['화가 나'] >= 5) badgesToCheck.push('anger-control');
    if (emotionCounts['걱정돼'] >= 5) badgesToCheck.push('worry-release');

    // 중복 제거
    const uniqueBadges = [...new Set(badgesToCheck)];

    // 순차적으로 배지 체크 (동시 실행 방지)
    for (const badgeType of uniqueBadges) {
        await updateStudentBadges(badgeType);
        // 각 배지 체크 사이에 짧은 지연
        await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`배지 체크 완료: ${uniqueBadges.length}개 체크됨`);
}

// 연속 기록 배지 체크
function checkConsecutiveBadges(emotions) {
    const consecutiveDays = calculateConsecutiveDays(emotions);

    if (consecutiveDays >= 3) {
        updateStudentBadges('consecutive-3-days');
    }
    if (consecutiveDays >= 5) {
        updateStudentBadges('consecutive-5-days');
    }
    if (consecutiveDays >= 10) {
        updateStudentBadges('consecutive-10-days');
    }
}

// 감정 다양성 배지 체크 - 12가지 감정으로 수정
function checkEmotionDiversityBadgeNew(emotions) {
    if (emotions.length < 12) return;

    // 모든 감정 유형 (12가지)
    const allEmotionTypes = ['행복해', '편안해', '기대돼', '뿌듯해', '지루해', '궁금해', '피곤해', '고민돼', '슬퍼', '화가 나', '걱정돼', '외로워'];

    // 사용자가 기록한 감정 유형
    const recordedEmotions = new Set(emotions.map(e => e.emotion));

    // 모든 감정 유형을 적어도 한 번씩 기록했는지 확인
    const hasAllEmotions = allEmotionTypes.every(type => recordedEmotions.has(type));

    if (hasAllEmotions) {
        updateStudentBadges('emotion-diversity');
    }
}

// 감정 탐험가 배지 체크
function checkEmotionExplorerBadge(emotions) {
    const recordedEmotions = new Set(emotions.map(e => e.emotion));

    if (recordedEmotions.size >= 6) {
        updateStudentBadges('emotion-explorer');
    }
}

// 개별 감정 배지들 체크
function checkIndividualEmotionBadges(emotions) {
    const emotionCounts = {};

    emotions.forEach(e => {
        emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
    });

    // 긍정 감정 배지
    if (emotionCounts['행복해'] >= 15) {
        updateStudentBadges('happy-master');
    }
    if (emotionCounts['편안해'] >= 10) {
        updateStudentBadges('calm-master');
    }
    if (emotionCounts['기대돼'] >= 10) {
        updateStudentBadges('excited-expert');
    }
    if (emotionCounts['뿌듯해'] >= 10) {
        updateStudentBadges('proud-achiever');
    }

    // 중립 감정 배지
    if (emotionCounts['지루해'] >= 5) {
        updateStudentBadges('boredom-overcome');
    }
    if (emotionCounts['궁금해'] >= 8) {
        updateStudentBadges('curiosity-finder');
    }
    if (emotionCounts['피곤해'] >= 5) {
        updateStudentBadges('rest-needed');
    }
    if (emotionCounts['고민돼'] >= 5) {
        updateStudentBadges('thoughtful-thinker');
    }

    // 부정 감정 관리 배지
    if (emotionCounts['슬퍼'] >= 5) {
        updateStudentBadges('sadness-understanding');
    }
    if (emotionCounts['화가 나'] >= 5) {
        updateStudentBadges('anger-control');
    }
    if (emotionCounts['걱정돼'] >= 5) {
        updateStudentBadges('worry-release');
    }
    if (emotionCounts['외로워'] >= 5) {
        updateStudentBadges('loneliness-overcome');
    }
}

// 감정 변화 배지 체크
function checkEmotionChangeBadges(emotions) {
    if (emotions.length < 2) return;

    // 날짜별로 정렬
    const sortedEmotions = [...emotions].sort((a, b) => new Date(a.date) - new Date(b.date));

    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];

    // 감정 조절사 배지: 부정적 감정 후 다음날 긍정적 감정
    for (let i = 0; i < sortedEmotions.length - 1; i++) {
        const currentEmotion = sortedEmotions[i];
        const nextEmotion = sortedEmotions[i + 1];

        const currentDate = new Date(currentEmotion.date);
        const nextDate = new Date(nextEmotion.date);

        // 다음날인지 확인 (주말 고려)
        const dayDiff = Math.floor((nextDate - currentDate) / (1000 * 60 * 60 * 24));

        if (dayDiff >= 1 && dayDiff <= 3) { // 1-3일 차이 (주말 고려)
            if (negativeEmotions.includes(currentEmotion.emotion) && 
                positiveEmotions.includes(nextEmotion.emotion)) {
                updateStudentBadges('emotion-controller');
                break;
            }
        }
    }
}

// 한 달 완성 배지 체크
function checkMonthlyCompletionBadge(emotions) {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    // 이번 달의 감정 기록만 필터링
    const monthEmotions = emotions.filter(e => {
        const date = new Date(e.date);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });

    if (monthEmotions.length > 0) {
        // 이번 달의 평일 수 계산
        const weekdayCount = getWeekdaysCount(currentYear, currentMonth);
        const recordedWeekdays = new Set();

        monthEmotions.forEach(e => {
            const date = new Date(e.date);
            const day = date.getDay();
            if (day !== 0 && day !== 6) { // 주말 제외
                recordedWeekdays.add(date.getDate());
            }
        });

        // 이번 달의 모든 평일에 기록했는지 확인
        if (recordedWeekdays.size === weekdayCount) {
            updateStudentBadges('monthly-completion');
        }
    }
}

// 해당 날짜의 감정 다이어리 항목 강조 표시
function highlightEmotionInDiary(dateStr) {
    // .diary-card 클래스를 사용하는 모든 요소 선택
    const diaryCards = document.querySelectorAll('.diary-card');

    // 모든 항목의 강조 해제
    diaryCards.forEach(card => {
        card.classList.remove('selected');
    });

    // 해당 날짜 항목 찾기
    const targetCard = Array.from(diaryCards).find(card => card.dataset.date === dateStr);

    if (targetCard) {
        targetCard.classList.add('selected');
        // 해당 항목으로 부드럽게 스크롤
        targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// 날짜 포맷 변환 함수 (쿼리용)
function formatDateForQuery(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// 감정 차트 렌더링 - 최근 한 달 데이터 사용
function renderEmotionChart(emotions) {
    let chartCanvas = document.getElementById('emotion-chart');
    if (!chartCanvas) return;

    // 기존 Chart.js 인스턴스가 있으면 파괴
    if (window.emotionChartInstance) {
        console.log("기존 차트 인스턴스 파괴");
        window.emotionChartInstance.destroy();
        window.emotionChartInstance = null;
    }

    // 차트 컨테이너 변수 정의
    const chartContainer = chartCanvas.parentElement;
    if (!chartContainer) return;

    // 최근 한 달 데이터 사용 (이미 함수 호출 전에 필터링되어 있음)
    const recentEmotions = [...emotions].sort((a, b) => new Date(a.date) - new Date(b.date));

    if (recentEmotions.length === 0) {
        chartContainer.innerHTML = '<div class="placeholder-message"><p>최근 1개월간의 감정 기록이 없습니다.</p></div>';
        return;
    }

    // 긍정/부정 감정 분류 - 새로운 감정 포함
    const positiveEmotions = ['행복해', '기대돼', '편안해', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];
    const neutralEmotions = ['지루해', '궁금해', '피곤해', '고민돼'];

    // 데이터 변환 (날짜 표시 개선)
    const formattedDates = recentEmotions.map(e => {
        const date = new Date(e.date);
        return `${date.getMonth() + 1}/${date.getDate()}`;
    });

    // 감정 점수 계산
    const emotionScores = recentEmotions.map(e => {
        const score = parseInt(e.intensity) || 3;
        if (positiveEmotions.includes(e.emotion)) {
            return score;
        } else if (negativeEmotions.includes(e.emotion)) {
            return -score;
        } else {
            // 중립 감정은 정확히 0으로 처리
            return 0;
        }
    });

    // 감정 아이콘 추가
    const emotionIcons = recentEmotions.map(e => getEmotionIcon(e.emotion));

    // 실제 이미지와 일치하는 색상 사용
    const positiveLineColor = '#4DB6AC'; // 청록색 (선)
    const positiveAreaColor = 'rgba(77, 182, 172, 0.2)'; // 매우 연한 청록색 (긍정 영역)
    const negativeAreaColor = 'rgba(255, 99, 132, 0.2)'; // 매우 연한 빨간색 (부정 영역)
    const negativePointColor = '#FF6384'; // 빨간색 (부정 포인트)
    const neutralPointColor = '#9E9E9E'; // 회색 (중립 포인트)

    // 차트 생성 및 인스턴스 저장
    window.emotionChartInstance = new Chart(chartCanvas, {
        type: 'line',
        data: {
            labels: formattedDates,
            datasets: [
                // 메인 그래프 선
                {
                    label: '나의 감정 흐름',
                    data: emotionScores,
                    borderColor: positiveLineColor,
                    borderWidth: 2,
                    fill: {
                        target: '+1', // 다음 데이터셋 방향으로 채우기
                        above: positiveAreaColor,
                        below: negativeAreaColor
                    },
                    tension: 0.3,
                    pointStyle: 'circle',
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    // 각 데이터 포인트의 배경색 설정
                    pointBackgroundColor: function(context) {
                        const value = context.dataset.data[context.dataIndex];
                        if (value < 0) return negativePointColor;
                        return positiveLineColor;
                    },
                    // 각 데이터 포인트의 경계선 색상 설정
                    pointBorderColor: 'white',
                    pointBorderWidth: 2
                },
                // 기준선 (보이지 않는 데이터셋, 영역 채우기 기준점)
                {
                    data: Array(formattedDates.length).fill(0),
                    borderColor: 'transparent',
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: false,
                },
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    titleColor: '#333',
                    bodyColor: '#333',
                    borderColor: '#ddd',
                    borderWidth: 1,
                    cornerRadius: 8,
                    boxPadding: 5,
                    callbacks: {
                        title: function(context) {
                            const index = context[0].dataIndex;
                            return recentEmotions[index].date;
                        },
                        label: function(context) {
                            if (context.dataset.label !== '나의 감정 흐름') return null;

                            const index = context.dataIndex;
                            const emotion = recentEmotions[index].emotion;
                            const intensity = Math.abs(context.raw);
                            const category = positiveEmotions.includes(emotion) ? '긍정적' : 
                                             negativeEmotions.includes(emotion) ? '부정적' : '중립적';
                            return [
                                `${emotionIcons[index]} ${emotion} (${category} 감정)`, 
                                `${window.t ? window.t('profile.emotionHistory.intensity') : '강도'}: ${Math.abs(intensity)}`
                            ];
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    suggestedMin: -5,
                    suggestedMax: 5,
                    ticks: {
                        stepSize: 1,
                        callback: function(value) {
                            if (value === 0) return '중립';
                            if (value === 5) return '긍정';
                            if (value === -5) return '부정';
                            return Math.abs(value);
                        },
                        font: {
                            size: 12
                        }
                    },
                    grid: {
                        color: function(context) {
                            if (context.tick.value === 0) {
                                return 'rgba(0, 0, 0, 0.2)'; // 중립선은 더 진하게
                            }
                            return 'rgba(200, 200, 200, 0.2)';
                        }
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(200, 200, 200, 0.2)'
                    },
                    ticks: {
                        font: {
                            size: 11
                        }
                    }
                }
            }
        }
    });

    // 차트 아래에 범례 추가
    const chartLegend = document.createElement('div');
    chartLegend.className = 'emotion-chart-legend';

    // 현재 학생의 학년 정보 가져오기
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const studentGrade = parseInt(currentUser.grade) || 4;
    const gradeKey = studentGrade >= 5 ? 'grade56' : 'grade34';

    // 범례 아이템 생성
    const positiveItem = document.createElement('div');
    positiveItem.className = 'legend-item';
    const positiveColor = document.createElement('div');
    positiveColor.className = 'legend-color';
    positiveColor.style.backgroundColor = positiveLineColor;
    const positiveText = document.createElement('div');
    positiveText.className = 'legend-text';
    
    // 학년별 범례 텍스트 설정
    if (window.t && window.t('profile.emotionHistory.flowChart.positiveEmotions')) {
        const translatedText = window.t('profile.emotionHistory.flowChart.positiveEmotions');
        positiveText.textContent = typeof translatedText === 'object' ? translatedText[gradeKey] : translatedText;
    } else {
        // 기본 한국어 범례 (학년별)
        positiveText.textContent = studentGrade >= 5 
            ? '긍정적 감정 (행복해, 편안해, 기대돼, 뿌듯해)'
            : '긍정적 감정 (행복해, 편안해, 기대돼)';
    }
    positiveItem.appendChild(positiveColor);
    positiveItem.appendChild(positiveText);

    const negativeItem = document.createElement('div');
    negativeItem.className = 'legend-item';
    const negativeColor = document.createElement('div');
    negativeColor.className = 'legend-color';
    negativeColor.style.backgroundColor = negativePointColor;
    const negativeText = document.createElement('div');
    negativeText.className = 'legend-text';
    
    if (window.t && window.t('profile.emotionHistory.flowChart.negativeEmotions')) {
        const translatedText = window.t('profile.emotionHistory.flowChart.negativeEmotions');
        negativeText.textContent = typeof translatedText === 'object' ? translatedText[gradeKey] : translatedText;
    } else {
        // 기본 한국어 범례 (학년별)
        negativeText.textContent = studentGrade >= 5 
            ? '부정적 감정 (슬퍼, 화가 나, 걱정돼, 외로워)'
            : '부정적 감정 (슬퍼, 화가 나, 걱정돼)';
    }
    negativeItem.appendChild(negativeColor);
    negativeItem.appendChild(negativeText);

    const neutralItem = document.createElement('div');
    neutralItem.className = 'legend-item';
    const neutralColor = document.createElement('div');
    neutralColor.className = 'legend-color';
    neutralColor.style.backgroundColor = neutralPointColor;
    const neutralText = document.createElement('div');
    neutralText.className = 'legend-text';
    
    if (window.t && window.t('profile.emotionHistory.flowChart.neutralEmotions')) {
        const translatedText = window.t('profile.emotionHistory.flowChart.neutralEmotions');
        neutralText.textContent = typeof translatedText === 'object' ? translatedText[gradeKey] : translatedText;
    } else {
        // 기본 한국어 범례 (학년별)
        neutralText.textContent = studentGrade >= 5 
            ? '중립적 감정 (지루해, 궁금해, 피곤해, 고민돼)'
            : '중립적 감정 (지루해, 궁금해, 피곤해)';
    }
    neutralItem.appendChild(neutralColor);
    neutralItem.appendChild(neutralText);

    // 범례 아이템 추가
    chartLegend.appendChild(positiveItem);
    chartLegend.appendChild(negativeItem);
    chartLegend.appendChild(neutralItem);

    // 범례를 차트 래퍼에 추가 (컨테이너가 아닌 차트 섹션 내부에)
    chartContainer.appendChild(chartLegend);
}

// 차트 인사이트 생성
function generateChartInsight(emotionScores) {
    if (emotionScores.length < 2) {
        return "감정을 더 기록하면 감정 변화를 확인할 수 있어요!";
    }

    // 감정 추세 분석
    const positiveCount = emotionScores.filter(score => score > 0).length;
    const negativeCount = emotionScores.filter(score => score < 0).length;
    const positiveRatio = positiveCount / emotionScores.length;

    // 최근 며칠간의 감정 추세
    const recentTrend = emotionScores.slice(-3);
    const isImproving = recentTrend[recentTrend.length - 1] > recentTrend[0];

    if (positiveRatio >= 0.7) {
        return "최근 2주간 대부분 긍정적인 감정을 느꼈네요! 정말 멋져요! 😊";
    } else if (positiveRatio >= 0.5) {
        return "긍정적인 날이 부정적인 날보다 많았어요! 좋은 감정을 유지해보세요! 👍";
    } else if (isImproving) {
        return "최근에 감정이 점점 긍정적으로 변하고 있어요! 계속 이렇게 유지해보세요! 🌈";
    } else if (positiveRatio <= 0.3) {
        return "최근에 조금 힘든 일이 있었나봐요. 괜찮아요, 곧 좋아질 거예요! 💪";
    } else {
        return "다양한 감정을 경험하고 있네요. 감정을 표현하는 것은 아주 중요해요! 🌟";
    }
}

// AI 감정 인사이트 생성 함수 (캐시 시스템 적용)
async function generateEmotionInsights(emotions) {
    if (emotions.length === 0) {
        return `
            <div class="insight-main">
                <i class='bx bx-line-chart insight-icon'></i>
                <p>아직 감정 기록이 없어요. 감정을 기록하면 인사이트를 제공해 드릴게요!</p>
            </div>
        `;
    }

    // 캐시 키 생성 - 감정 데이터를 기반으로 고유 키 생성
    const cacheKey = generateStudentInsightsCacheKey(emotions);
    console.log("학생 AI 감정분석 캐시 키:", cacheKey);

    // 캐시에서 기존 분석 결과 확인
    const cachedResult = getStudentInsightsFromCache(cacheKey);
    if (cachedResult) {
        console.log("✅ 캐시된 학생 AI 감정분석 결과 사용 - API 호출 생략");
        return cachedResult;
    }

    console.log("🔄 캐시된 결과가 없어 새로운 학생 AI 분석 실행");

    // 🆕 통일된 API 키 관리 함수 사용
    let apiKey;
    try {
        apiKey = await window.getActiveApiKey();
        console.log("✅ 통일된 API 키 관리 시스템 사용 (학생 대시보드):", apiKey.substring(0, 10) + '...');
    } catch (error) {
        console.warn('API 키 조회 실패, 기본 키 사용:', error);
        apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    }

    try {

        // 최근 감정 요약 생성 (AI가 강도를 인식할 수 있게 하되, 숫자 언급 금지)
        const recentEmotions = emotions.slice(-7);
        const emotionSummary = recentEmotions.map(e => 
            `${e.date}: ${e.emotion} (강도: ${e.intensity}) - ${e.reason || '이유 없음'}`
        ).join('\n');

        // 가장 많은 감정 찾기
        const emotionCounts = {};
        emotions.forEach(e => {
            emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
        });

        // 현재 언어 확인
        const currentLanguage = window.I18n ? window.I18n.currentLanguage : 'ko';
        
        // 언어별 프롬프트 생성
        let prompt = '';
        
        if (currentLanguage === 'ko') {
            prompt = `
    초등학생의 최근 1개월간 감정 기록을 분석해서 친근하고, 이해하기 쉬운 말투로 인사이트를 제공해 주세요.

최근 1개월간 감정 기록 요약:
- 총 기록 수: ${emotions.length}개
- 감정 분포: ${JSON.stringify(emotionCounts)}

사용 가능한 감정 (12가지):
긍정: 행복해😊, 편안해😌, 기대돼😃, 뿌듯해😎
중립: 지루해😑, 궁금해🤔, 피곤해😴, 고민돼🤷‍♀️
부정: 슬퍼😢, 화가나😠, 걱정돼😰, 외로워😔

최근 1개월간 감정 기록 중 일부:
${emotionSummary}

다음과 같은 형식과 순서로 한국어로 응답해 주세요:
1. 초등학생을 반갑게 맞이하는 인사말과 최근 1개월간의 전체적인 감정 경향 설명
2. "재미있는 발견:" (굵은 글씨로 표시) - 최근 1개월간의 특별한 패턴이나 발견점
3. "너의 감정 슈퍼파워:" (굵은 글씨로 표시) - 긍정적인 감정 특성에 대한 칭찬
4. "다음에 시도해볼 활동:" (굵은 글씨로 표시) - 감정 관리나 개선을 위한 활동 제안
5. 격려의 메시지

주의사항:
- 이 분석은 최근 1개월간의 기록을 바탕으로 한 것임을 명시해주세요
- "오늘", "어제" 같은 특정 날짜 표현은 사용하지 마세요
- "최근에", "이번 달에" 같은 기간 표현을 사용해주세요
- 각 섹션은 한 줄 띄워서 구분해주세요
- "재미있는 발견:", "너의 감정 슈퍼파워:" 등의 소제목은 반드시 있어야 합니다
- 초등학생이 이해할 수 있는 쉬운 단어를 사용해주세요
- 적절한 이모지를 활용해주세요 (각 섹션 앞에 하나씩)
- 절대로 마크다운 문법 (#, **, __ 등)은 사용하지 마세요
- HTML 태그는 사용하지 마세요
- 텍스트만 반환해주세요
- 중요: 감정 강도 숫자를 직접 언급하지 마세요 (예: "3만큼 좋다", "4점의 행복함", "강도 5로" 등 금지)
- 대신 강도에 따라 자연스럽게 표현해주세요 (강도가 높으면 "정말 많이", "아주 강하게", 낮으면 "조금", "살짝" 등)
- 강도 정보는 공감의 깊이를 조절하는 데만 활용하고, 숫자 자체는 절대 언급하지 마세요
`;
        } else if (currentLanguage === 'en') {
            prompt = `
Analyze an elementary student's past month emotion records and provide insights in a friendly, easy-to-understand tone in English.

Past Month Emotion Records Summary:
- Total records: ${emotions.length}
- Emotion distribution: ${JSON.stringify(emotionCounts)}

Available emotions (12 types):
Positive: Happy😊, Comfortable😌, Excited😃, Proud😎  
Neutral: Bored😑, Curious🤔, Tired😴, Worried🤷‍♀️
Negative: Sad😢, Angry😠, Anxious😰, Lonely😔

Sample from past month emotion records:
${emotionSummary}

Please respond in English with the following format and order:
1. A friendly greeting to the elementary student and explanation of overall emotional trends from the past month
2. "Interesting Discovery:" (in bold) - special patterns or findings from the past month
3. "Your Emotion Superpower:" (in bold) - praise for positive emotional characteristics
4. "Activity to Try Next:" (in bold) - suggestions for emotion management or improvement activities
5. Encouraging message

Guidelines:
- This analysis is based on the past month's records, please mention this clearly
- Do not use specific day references like "today" or "yesterday"
- Use time expressions like "recently" or "this month"
- Separate each section with a line break
- Section titles like "Interesting Discovery:", "Your Emotion Superpower:" must be included
- Use simple words that elementary students can understand
- Use appropriate emojis (one at the beginning of each section)
- Never use markdown syntax (#, **, __ etc.)
- Do not use HTML tags
- Return text only
- Important: Never directly mention intensity numbers (e.g., "3 points happy", "intensity 4", "level 5" are prohibited)
- Instead, express naturally based on intensity (high intensity: "really much", "very strongly", low intensity: "a little", "slightly")
- Use intensity information only to adjust empathy depth, never mention the numbers themselves
`;
        } else if (currentLanguage === 'th') {
            prompt = `
วิเคราะห์บันทึกอารมณ์เดือนที่ผ่านมาของนักเรียนประถมและให้คำแนะนำด้วยน้ำเสียงที่เป็นมิตรและเข้าใจง่ายเป็นภาษาไทย

สรุปบันทึกอารมณ์เดือนที่ผ่านมา:
- จำนวนบันทึกทั้งหมด: ${emotions.length} รายการ
- การกระจายของอารมณ์: ${JSON.stringify(emotionCounts)}

อารมณ์ที่มี (12 แบบ):
เชิงบวก: มีความสุข😊, สบายใจ😌, ตื่นเต้น😃, ภาคภูมิใจ😎
เป็นกลาง: เบื่อ😑, อยากรู้🤔, เหนื่อย😴, กังวล🤷‍♀️
เชิงลบ: เศร้า😢, โกรธ😠, วิตกกังวล😰, เหงา😔

ตัวอย่างจากบันทึกอารมณ์เดือนที่ผ่านมา:
${emotionSummary}

กรุณาตอบเป็นภาษาไทยตามรูปแบบและลำดับนี้:
1. การทักทายนักเรียนประถมอย่างเป็นมิตรและอธิบายแนวโน้มอารมณ์โดยรวมจากเดือนที่ผ่านมา
2. "การค้นพบที่น่าสนใจ:" (ตัวหนา) - รูปแบบพิเศษหรือสิ่งที่ค้นพบจากเดือนที่ผ่านมา
3. "พลังพิเศษด้านอารมณ์ของเธอ:" (ตัวหนา) - ชมเชยลักษณะอารมณ์เชิงบวก
4. "กิจกรรมที่ควรลองต่อไป:" (ตัวหนา) - ข้อเสนอแนะสำหรับการจัดการอารมณ์หรือกิจกรรมปรับปรุง
5. ข้อความให้กำลังใจ

แนวทาง:
- การวิเคราะห์นี้อยู่บนพื้นฐานของบันทึกเดือนที่ผ่านมา โปรดระบุอย่างชัดเจน
- ไม่ใช้การอ้างอิงวันที่เฉพาะเจาะจงเช่น "วันนี้" หรือ "เมื่อวาน"
- ใช้การแสดงเวลาเช่น "เมื่อเร็วๆ นี้" หรือ "เดือนนี้"
- แยกแต่ละส่วนด้วยการขึ้นบรรทัดใหม่
- หัวข้อส่วนต่างๆ เช่น "การค้นพบที่น่าสนใจ:", "พลังพิเศษด้านอารมณ์ของเธอ:" ต้องมี
- ใช้คำง่ายๆ ที่นักเรียนประถมเข้าใจได้
- ใช้อีโมจิที่เหมาะสม (หนึ่งตัวที่จุดเริ่มต้นของแต่ละส่วน)
- ห้ามใช้ไวยากรณ์ markdown (#, **, __ ฯลฯ)
- ไม่ใช้แท็ก HTML
- ส่งคืนเฉพาะข้อความ
- สำคัญ: ห้ามพูดถึงตัวเลขความเข้มข้นโดยตรง (เช่น "มีความสุข 3 คะแนน", "ความเข้ม 4", "ระดับ 5" ห้าม)
- ให้แสดงออกตามธรรมชาติตามความเข้มข้น (เข้มสูง: "มากจริงๆ", "แรงมาก", เข้มต่ำ: "นิดหน่อย", "เล็กน้อย")
- ใช้ข้อมูลความเข้มข้นเพื่อปรับระดับความเข้าใจเท่านั้น ห้ามพูดถึงตัวเลขเอง
`;
        };

        // 항상 기본 API 키를 사용하도록 보장
        const finalApiKey = apiKey || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${finalApiKey}`;



        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 800,
                    thinkingConfig: { thinkingBudget: 0 }
                }
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error("API 응답 오류:", errorText);
            throw new Error(`API 요청 실패: ${response.status} - ${errorText}`);
        }

        const data = await response.json();

        if (!data.candidates || !data.candidates[0]?.content?.parts?.length) {
            throw new Error("API 응답 데이터 형식 오류");
        }

        const resultText = data.candidates[0].content.parts[0].text;

        // 마크다운 처리 함수 호출
        const processedText = processMarkdownToHtml(resultText);

        // 줄바꿈 유지
        const paragraphs = processedText.split('\n\n');
        let html = '';

        // 단순히 단락을 추가하고 스타일 직접 적용
        for (const paragraph of paragraphs) {
            if (paragraph.trim()) {
                html += `<p style="margin-bottom: 20px; line-height: 1.5;">${paragraph}</p>`;
            }
        }

        // AI 분석 결과를 캐시에 저장
        saveStudentInsightsToCache(cacheKey, html);
        console.log("💾 학생 AI 감정분석 결과를 캐시에 저장 완료");

        return html;

    } catch (error) {
        console.error("AI 감정 분석 오류:", error);
        return getDefaultInsights(emotions);
    }
}

// ===============================================
// 🆕 마크다운 처리 함수
// ===============================================

/**
 * 마크다운 텍스트를 HTML로 변환하는 함수
 */
function processMarkdownToHtml(text) {
    if (!text) return text;
    
    let processed = text;
    
    console.log("🔄 마크다운 처리 시작:", text.substring(0, 100) + "...");
    
    // 1. 볼드 마크다운 처리 (**텍스트** → <strong>텍스트</strong>)
    processed = processed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // 2. 이탤릭 마크다운 처리는 볼드 처리 후 남은 단일 * 패턴에서만 처리
    // (간단하게 처리하여 브라우저 호환성 확보)
    processed = processed.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    
    // 3. 언어별 특정 키워드 패턴 처리 (마크다운이 누락된 경우 대비)
    const keywordPatterns = [
        // 한국어
        { pattern: /재미있는 발견:/g, replacement: '<strong>재미있는 발견:</strong>' },
        { pattern: /너의 감정 슈퍼파워:/g, replacement: '<strong>너의 감정 슈퍼파워:</strong>' },
        { pattern: /다음에 시도해볼 활동:/g, replacement: '<strong>다음에 시도해볼 활동:</strong>' },
        { pattern: /감정 분석 결과:/g, replacement: '<strong>감정 분석 결과:</strong>' },
        { pattern: /주요 패턴:/g, replacement: '<strong>주요 패턴:</strong>' },
        { pattern: /권장사항:/g, replacement: '<strong>권장사항:</strong>' },
        
        // 영어
        { pattern: /Interesting Discovery:/g, replacement: '<strong>Interesting Discovery:</strong>' },
        { pattern: /Your Emotion Superpower:/g, replacement: '<strong>Your Emotion Superpower:</strong>' },
        { pattern: /Activity to Try Next:/g, replacement: '<strong>Activity to Try Next:</strong>' },
        { pattern: /Emotion Analysis:/g, replacement: '<strong>Emotion Analysis:</strong>' },
        { pattern: /Key Patterns:/g, replacement: '<strong>Key Patterns:</strong>' },
        { pattern: /Recommendations:/g, replacement: '<strong>Recommendations:</strong>' },
        
        // 태국어
        { pattern: /การค้นพบที่น่าสนใจ:/g, replacement: '<strong>การค้นพบที่น่าสนใจ:</strong>' },
        { pattern: /พลังพิเศษด้านอารมณ์ของเธอ:/g, replacement: '<strong>พลังพิเศษด้านอารมณ์ของเธอ:</strong>' },
        { pattern: /กิจกรรมที่ควรลองต่อไป:/g, replacement: '<strong>กิจกรรมที่ควรลองต่อไป:</strong>' }
    ];
    
    // 키워드 패턴 적용 (이미 <strong> 태그가 있는 경우 중복 처리 방지)
    keywordPatterns.forEach(({ pattern, replacement }) => {
        processed = processed.replace(pattern, (match) => {
            // 이미 <strong> 태그로 감싸져 있는지 확인
            return processed.includes(`<strong>${match}</strong>`) ? match : replacement;
        });
    });
    
    // 4. 숫자가 포함된 제목 패턴 처리 (1. 텍스트, 2. 텍스트 등)
    processed = processed.replace(/^(\d+\.\s+)(.+)$/gm, '$1<strong>$2</strong>');
    
    // 5. 콜론으로 끝나는 제목 패턴 처리 (단, 이미 strong 태그가 있는 경우 제외)
    processed = processed.replace(/^([^<>\n]+:)(?!\s*<\/strong>)/gm, (match, p1) => {
        // 이미 strong 태그가 있는지 확인
        if (processed.includes(`<strong>${p1}</strong>`)) {
            return match;
        }
        return `<strong>${p1}</strong>`;
    });
    
    console.log("✅ 마크다운 처리 완료");
    
    return processed;
}

// ===============================================
// 🆕 학생용 AI 감정분석 캐시 시스템
// ===============================================

/**
 * 학생용 AI 감정분석 캐시 키 생성 함수
 */
function generateStudentInsightsCacheKey(emotions) {
    if (!AppState.currentUser) return null;
    
    // 사용자 식별 정보
    const userKey = `${AppState.currentUser.school}_${AppState.currentUser.grade}_${AppState.currentUser.class}_${AppState.currentUser.number}`;
    
    // 감정 데이터의 해시값 생성 (간단한 체크섬)
    const emotionData = emotions.map(e => `${e.date}_${e.emotion}_${e.intensity}_${e.reason || ''}`).join('|');
    const emotionHash = simpleStudentHash(emotionData);
    
    // 현재 언어
    const currentLanguage = window.I18n ? window.I18n.currentLanguage : 'ko';
    
    return `student_emotion_insights_${userKey}_${currentLanguage}_${emotionHash}`;
}

/**
 * 간단한 해시 함수 (학생용)
 */
function simpleStudentHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // 32bit 정수로 변환
    }
    return Math.abs(hash).toString(36);
}

/**
 * 학생용 캐시에서 인사이트 가져오기
 */
function getStudentInsightsFromCache(cacheKey) {
    if (!cacheKey) return null;
    
    try {
        const cacheData = localStorage.getItem(cacheKey);
        if (!cacheData) return null;
        
        const parsed = JSON.parse(cacheData);
        
        // 캐시 유효성 검증 (현재 세션 동안만 유효)
        const currentSessionId = getStudentSessionId();
        if (parsed.sessionId !== currentSessionId) {
            console.log("학생 세션이 변경되어 캐시 무효화");
            localStorage.removeItem(cacheKey);
            return null;
        }
        
        // 캐시 생성 후 1시간 이내인지 확인 (추가 보안)
        const cacheAge = Date.now() - parsed.timestamp;
        const oneHour = 60 * 60 * 1000;
        if (cacheAge > oneHour) {
            console.log("학생 AI 캐시가 만료되어 삭제");
            localStorage.removeItem(cacheKey);
            return null;
        }
        
        return parsed.insights;
    } catch (error) {
        console.error("학생 캐시 읽기 오류:", error);
        return null;
    }
}

/**
 * 학생용 캐시에 인사이트 저장하기
 */
function saveStudentInsightsToCache(cacheKey, insights) {
    if (!cacheKey || !insights) return;
    
    try {
        const cacheData = {
            insights: insights,
            timestamp: Date.now(),
            sessionId: getStudentSessionId()
        };
        
        localStorage.setItem(cacheKey, JSON.stringify(cacheData));
    } catch (error) {
        console.error("학생 캐시 저장 오류:", error);
    }
}

/**
 * 학생 세션 ID 가져오기 (로그인 시 생성)
 */
function getStudentSessionId() {
    let sessionId = sessionStorage.getItem('studentAIInsightsSessionId');
    if (!sessionId) {
        sessionId = 'student_' + Date.now().toString() + Math.random().toString(36).substr(2, 9);
        sessionStorage.setItem('studentAIInsightsSessionId', sessionId);
    }
    return sessionId;
}

/**
 * 학생별 AI 인사이트 캐시 정리 함수
 */
function clearStudentInsightsCache() {
    if (!AppState.currentUser) return;
    
    const userKey = `${AppState.currentUser.school}_${AppState.currentUser.grade}_${AppState.currentUser.class}_${AppState.currentUser.number}`;
    
    // localStorage에서 해당 사용자의 모든 인사이트 캐시 삭제
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(`student_emotion_insights_${userKey}_`)) {
            keysToRemove.push(key);
        }
    }
    
    keysToRemove.forEach(key => {
        localStorage.removeItem(key);
        console.log("학생 캐시 삭제:", key);
    });
    
    console.log(`학생 ${userKey}의 AI 인사이트 캐시 정리 완료 (${keysToRemove.length}개 항목 삭제)`);
}

/**
 * 학생용 AI 인사이트 캐시 통계 확인 함수 (디버깅 용도)
 */
function getStudentInsightsCacheStats() {
    if (!AppState.currentUser) return null;
    
    const userKey = `${AppState.currentUser.school}_${AppState.currentUser.grade}_${AppState.currentUser.class}_${AppState.currentUser.number}`;
    
    let totalCacheCount = 0;
    let userCacheCount = 0;
    let totalCacheSize = 0;
    
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('student_emotion_insights_')) {
            totalCacheCount++;
            const cacheData = localStorage.getItem(key);
            if (cacheData) {
                totalCacheSize += cacheData.length;
                
                if (key.includes(userKey)) {
                    userCacheCount++;
                }
            }
        }
    }
    
    const stats = {
        totalCacheCount,
        userCacheCount,
        totalCacheSize,
        totalCacheSizeKB: Math.round(totalCacheSize / 1024 * 100) / 100
    };
    
    console.log('학생 AI 인사이트 캐시 통계:', stats);
    return stats;
}

// 기본 인사이트 생성 (API 호출 실패 시 사용)
function getDefaultInsights(emotions) {
    // 기존 로직을 간소화한 버전으로 구현
    const recentEmotions = emotions.slice(-7);

    // 간단한 감정 분석 - 새로운 감정 포함
    const positiveEmotions = ['행복해', '편안해', '기대돼', '뿌듯해'];
    const negativeEmotions = ['슬퍼', '화가 나', '걱정돼', '외로워'];

    let positiveCount = 0;
    let negativeCount = 0;

    recentEmotions.forEach(e => {
        if (positiveEmotions.includes(e.emotion)) positiveCount++;
        if (negativeEmotions.includes(e.emotion)) negativeCount++;
    });

    // 기본 인사이트 생성
    let mainInsight, trendInsight, recommendation;

    if (positiveCount > negativeCount) {
        mainInsight = '최근에는 긍정적인 감정을 많이 느끼고 있네요! 행복하고 편안한 마음이 이어지고 있어요. 😊';
        trendInsight = '긍정적인 감정이 계속되고 있어요. 이런 좋은 흐름을 계속 유지해 보세요!';
        recommendation = '지금의 행복한 순간들을 일기로 기록해두면 나중에 힘든 날에 큰 도움이 될 거예요.';
    } else if (negativeCount > positiveCount) {
        mainInsight = '최근에 조금 어려운 감정들을 경험하고 있군요. 모든 감정은 소중하고 자연스러운 것이에요. 💙';
        trendInsight = '부정적인 감정도 우리 삶의 일부예요. 이런 감정도 잘 표현하고 알아차리는 것이 중요해요.';
        recommendation = '심호흡하기, 좋아하는 음악 듣기, 친구와 대화하기 같은 활동이 기분 전환에 도움이 될 수 있어요.';
    } else {
        mainInsight = '다양한 감정들을 골고루 경험하고 있네요. 감정의 균형을 잘 유지하고 있어요! 🌈';
        trendInsight = '다양한 감정을 경험하는 것은 정서 발달에 매우 중요해요.';
        recommendation = '앞으로도 다양한 감정을 알아차리고 표현하는 연습을 계속해보세요.';
    }

    return `
        <div class="insight-main">
            <i class='bx bx-line-chart insight-icon'></i>
            <p>${mainInsight}</p>
        </div>
        <div class="insight-pattern">
            <i class='bx bx-trending-up insight-icon'></i>
            <p>${trendInsight}</p>
        </div>
        <div class="insight-recommendation">
            <i class='bx bx-bulb insight-icon'></i>
            <p><strong>AI 조언:</strong> ${recommendation}</p>
        </div>
    `;
}

// 🔧 검사 기록 강제 새로고침 함수
function refreshTestHistory() {
    console.log("🔄 검사 기록 강제 새로고침 시작");
    const testHistoryContainer = document.getElementById('test-history');
    if (testHistoryContainer) {
        testHistoryContainer.innerHTML = ''; // 기존 내용 완전 삭제
    }
    loadTestHistory(); // 새로 로드
}

// 전역에 함수 노출
window.refreshTestHistory = refreshTestHistory;

// 언어 변경 시 검사 기록 새로고침
window.addEventListener('languageChanged', function(event) {
    console.log('🌐 언어 변경 감지, 검사 기록 새로고침 시작:', event.detail.language);
    
    // 검사 기록 탭이 현재 활성화되어 있는지 확인
    const testHistoryTab = document.querySelector('.tab-button[data-tab="test-history"]');
    const isTestHistoryActive = testHistoryTab && testHistoryTab.classList.contains('active');
    
    if (isTestHistoryActive) {
        console.log('🔄 검사 기록 탭이 활성화됨, 강제 새로고침 실행');
        
        // 강제 새로고침 플래그 설정
        window.forceReloadTestHistory = true;
        
        // 약간의 지연 후 검사 기록 새로고침 (번역 시스템 완전 로드 대기)
        setTimeout(() => {
            try {
                loadTestHistory();
                loadRelationshipHistory();
                console.log('✅ 언어 변경 후 검사 기록 새로고침 완료');
            } catch (error) {
                console.error('❌ 언어 변경 후 검사 기록 새로고침 오류:', error);
            }
        }, 500);
    } else {
        console.log('📋 검사 기록 탭이 비활성화됨, 새로고침 스킵');
        // 다음에 탭이 활성화될 때 새로고침되도록 플래그만 설정
        window.forceReloadTestHistory = true;
    }
});

// 검사 기록 로드 - 간소화된 버전
async function loadTestHistory() {
    if (!AppState.currentUser) {
        console.error('현재 사용자 정보가 없습니다.');
        return;
    }

    // 🔧 디버깅: 현재 사용자 정보 확인
    console.log("🔍 검사 기록 로드 시작 - 현재 사용자 정보:", {
        school: AppState.currentUser.school,
        grade: AppState.currentUser.grade,
        class: AppState.currentUser.class,
        number: AppState.currentUser.number,
        name: AppState.currentUser.name
    });

    // 검사 기록 탭 컨테이너
    const testHistoryContainer = document.getElementById('test-history');
    if (!testHistoryContainer) {
        console.error('검사 기록 컨테이너를 찾을 수 없습니다.');
        return;
    }

    // 번역 시스템이 완전히 준비될 때까지 대기 (더 엄격한 검사)
    if (!window.I18n || !window.I18n.translations || !window.I18n.currentLanguage) {
        console.log('🌐 번역 시스템 기본 구조 로드 대기 중...');
        testHistoryContainer.innerHTML = `
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <p>번역 시스템을 로드하는 중...</p>
            </div>
        `;
        setTimeout(() => loadTestHistory(), 1000);
        return;
    }

    // 현재 언어의 번역 데이터가 완전히 로드되었는지 확인
    if (!window.I18n.translations[window.I18n.currentLanguage]) {
        console.log(`🌐 ${window.I18n.currentLanguage} 번역 데이터 로드 대기 중...`);
        testHistoryContainer.innerHTML = `
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <p>언어 데이터를 로드하는 중...</p>
            </div>
        `;
        setTimeout(() => loadTestHistory(), 1000);
        return;
    }

    // window.t 함수가 올바르게 작동하는지 테스트
    const testTranslation = window.t('profile.testHistory.sct.testTitle');
    if (!testTranslation || testTranslation === 'profile.testHistory.sct.testTitle') {
        console.log('🌐 window.t 함수가 아직 준비되지 않음, 대기 중...');
        testHistoryContainer.innerHTML = `
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <p>번역 함수를 준비하는 중...</p>
            </div>
        `;
        setTimeout(() => loadTestHistory(), 1000);
        return;
    }

    // 현재 언어 설정 디버깅
    console.log('🌐 현재 언어 설정 디버깅:', {
        currentLanguage: window.I18n.currentLanguage,
        savedLanguage: localStorage.getItem('studentLanguage'),
        selectedLanguage: localStorage.getItem('selectedLanguage'),
        hasTranslations: !!window.I18n.translations[window.I18n.currentLanguage],
        availableLanguages: Object.keys(window.I18n.translations),
        testTranslation: testTranslation
    });

    // 이미 로드된 내용이 있는지 간단히 확인 (개발용: 강제 새로고침 가능)
    const hasContent = testHistoryContainer.querySelector('.two-column-test-history-container');
    if (hasContent && !window.forceReloadTestHistory) {
        console.log("검사 기록이 이미 로드되어 있습니다.");
        return;
    }
    
    // 강제 새로고침 플래그 초기화
    if (window.forceReloadTestHistory) {
        console.log('🔄 강제 새로고침 플래그 감지, 기존 내용 완전 삭제');
        testHistoryContainer.innerHTML = '';
        window.forceReloadTestHistory = false;
    }

    // 기존 2컬럼 + 성격돋보기 레이아웃 검사 기록 구조
    testHistoryContainer.innerHTML = `
        <div class="two-column-test-history-container">
            <div class="test-history-header">
                <div class="test-history-title">
                    <span>📋</span> ${window.t ? window.t('profile.testHistory.common.myTestRecords') : '나의 검사 기록'}
                </div>
                <div class="test-history-summary">
                    <div class="test-type-summary sct-summary">
                        <div class="test-type-summary-title">📝 ${window.t ? window.t('profile.testHistory.sct.summaryTitle') : '생각 탐험수첩'}</div>
                        <div class="test-type-summary-count" id="sct-total-count">0${window.t ? window.t('profile.testHistory.common.itemsCount') : '개'}</div>
                    </div>
                    <div class="test-type-summary htp-summary">
                        <div class="test-type-summary-title">🎨 ${window.t ? window.t('profile.testHistory.htp.summaryTitle') : '마음 그림여행'}</div>
                        <div class="test-type-summary-count" id="htp-total-count">0${window.t ? window.t('profile.testHistory.common.itemsCount') : '개'}</div>
                    </div>
                    <div class="test-type-summary personality-summary">
                        <div class="test-type-summary-title">🔍 ${window.t ? window.t('profile.testHistory.personality.summaryTitle') : '성격돋보기'}</div>
                        <div class="test-type-summary-count" id="personality-total-count">0${window.t ? window.t('profile.testHistory.common.itemsCount') : '개'}</div>
                    </div>
                    <div class="test-type-summary relationship-summary">
                        <div class="test-type-summary-title">🗺️ ${window.t ? window.t('profile.testHistory.relationship.summaryTitle') : '교우관계지도'}</div>
                        <div class="test-type-summary-count" id="relationship-total-count">0${window.t ? window.t('profile.testHistory.common.itemsCount') : '개'}</div>
                    </div>
                </div>
            </div>

            <div class="two-column-test-content">
                <!-- 왼쪽 컬럼: 생각 탐험수첩 검사 기록 -->
                <div class="test-column sct-column">
                    <div id="sct-history" class="column-test-section">
                        <p class="loading-text"><i class="bx bx-loader bx-spin"></i> ${window.t ? window.t('profile.testHistory.sct.loading') : '생각 탐험수첩 검사 기록을 불러오는 중...'}</p>
                    </div>
                </div>

                <!-- 오른쪽 컬럼: 마음 그림여행 검사 기록 -->
                <div class="test-column htp-column">
                    <div id="htp-history" class="column-test-section">
                        <p class="loading-text"><i class="bx bx-loader bx-spin"></i> ${window.t ? window.t('profile.testHistory.htp.loading') : '마음 그림여행 검사 기록을 불러오는 중...'}</p>
                    </div>
                </div>
            </div>
            
            <!-- 성격돋보기와 교우관계지도 섹션 (생각탐험수첩, 마음그림여행과 동일한 디자인) -->
            <div class="two-column-test-content">
                <!-- 왼쪽 컬럼: 성격돋보기 검사 기록 -->
                <div class="test-column personality-column">
                    <div id="personality-history" class="column-test-section">
                        <p class="loading-text"><i class="bx bx-loader bx-spin"></i> ${window.t ? window.t('profile.testHistory.personality.loading') : '성격돋보기 검사 기록을 불러오는 중...'}</p>
                    </div>
                </div>

                <!-- 오른쪽 컬럼: 교우관계지도 검사 기록 -->
                <div class="test-column relationship-column">
                    <div id="relationship-history" class="column-test-section">
                        <p class="loading-text"><i class="bx bx-loader bx-spin"></i> ${window.t ? window.t('profile.testHistory.relationship.loading') : '교우관계지도 검사 기록을 불러오는 중...'}</p>
                    </div>
                </div>
            </div>
        </div>
    `;

    // SCT, HTP, 성격돋보기, 교우관계지도 기록 컨테이너 요소 가져오기
    const sctHistoryNew = document.getElementById('sct-history');
    const htpHistoryNew = document.getElementById('htp-history');
    const personalityHistoryNew = document.getElementById('personality-history');
    const relationshipHistoryNew = document.getElementById('relationship-history');
    
    // 🔧 교우관계지도 섹션이 제대로 생성되었는지 확인
    console.log('🔧 relationship-history 요소:', relationshipHistoryNew);
    console.log('🔧 test-section-row 요소:', document.querySelector('.test-section-row'));

    try {
        // SCT 검사 기록 로드
        if (sctHistoryNew) {
            console.log("🔍 생각 탐험수첩 검사 기록 로드 시작");
            const sctTestsRef = collection(window.db, "sct_tests");

            // 🔧 디버깅: 조회 조건 확인
            console.log("🔍 SCT 조회 조건:", {
                "student.school": AppState.currentUser.school,
                "student.grade": AppState.currentUser.grade,
                "student.class": AppState.currentUser.class,
                "student.number": AppState.currentUser.number
            });

            let sctSnapshot;
            try {
                const sctQuery = query(sctTestsRef, 
                    where("student.school", "==", AppState.currentUser.school),
                    where("student.grade", "==", AppState.currentUser.grade),
                    where("student.class", "==", AppState.currentUser.class),
                    where("student.number", "==", AppState.currentUser.number),
                    orderBy("timestamp", "desc")
                );
                sctSnapshot = await getDocs(sctQuery);
                console.log("✅ SCT 정렬 조회 성공");
            } catch (error) {
                console.log("⚠️ timestamp 정렬 실패, 정렬 없이 시도:", error);
                const sctQueryBasic = query(sctTestsRef, 
                    where("student.school", "==", AppState.currentUser.school),
                    where("student.grade", "==", AppState.currentUser.grade),
                    where("student.class", "==", AppState.currentUser.class),
                    where("student.number", "==", AppState.currentUser.number)
                );
                sctSnapshot = await getDocs(sctQueryBasic);
                console.log("✅ SCT 기본 조회 성공");
            }

            console.log(`📊 SCT 검사 기록 조회 결과: ${sctSnapshot.size}개`);
            
            // 🔧 검사 기록이 없을 때 다른 타입으로 재시도
            if (sctSnapshot.empty) {
                console.log("🔄 SCT 기록 없음, 다른 타입으로 재시도 중...");
                
                // 🔧 수정: 번호를 문자열로 시도 (실제 데이터가 문자열로 저장되어 있음)
                const gradeStr = String(AppState.currentUser.grade);
                const numberStr = String(AppState.currentUser.number);
                
                console.log("🔄 재시도 조건:", {
                    gradeStr: gradeStr,
                    numberStr: numberStr,
                    originalGrade: AppState.currentUser.grade,
                    originalNumber: AppState.currentUser.number
                });
                
                try {
                    const sctRetryQuery = query(sctTestsRef, 
                        where("student.school", "==", AppState.currentUser.school),
                        where("student.grade", "==", gradeStr),
                        where("student.class", "==", AppState.currentUser.class),
                        where("student.number", "==", numberStr)
                    );
                    sctSnapshot = await getDocs(sctRetryQuery);
                    console.log(`🔄 SCT 재시도 결과: ${sctSnapshot.size}개`);
                } catch (retryError) {
                    console.error("SCT 재시도 조회 오류:", retryError);
                }
                
                // 🔧 여전히 없으면 전체 SCT 데이터 샘플 확인
                if (sctSnapshot.empty) {
                    console.log("🔍 전체 SCT 데이터 샘플 확인 중...");
                    try {
                        const allSctQuery = query(sctTestsRef, limit(10));
                        const allSctSnapshot = await getDocs(allSctQuery);
                        
                        console.log(`📊 전체 SCT 데이터 샘플 (${allSctSnapshot.size}개):`);
                        allSctSnapshot.forEach((doc, index) => {
                            const data = doc.data();
                            console.log(`샘플 ${index + 1}:`, {
                                id: doc.id,
                                school: data.student?.school,
                                grade: data.student?.grade,
                                class: data.student?.class,
                                number: data.student?.number,
                                gradeType: typeof data.student?.grade,
                                numberType: typeof data.student?.number
                            });
                        });
                    } catch (sampleError) {
                        console.error("SCT 샘플 조회 오류:", sampleError);
                    }
                }
            }

            // SCT 개수 업데이트
            const sctCountElement = document.getElementById('sct-total-count');
            if (sctCountElement) {
                // 번역 시스템이 로드되었는지 확인하고 적절한 단위 사용
                let countUnit = '개';
                if (window.I18n && window.I18n.currentLanguage) {
                    if (window.I18n.currentLanguage === 'en') {
                        countUnit = ' items';
                    } else if (window.I18n.currentLanguage === 'th') {
                        countUnit = ' รายการ';
                    } else {
                        countUnit = '개';
                    }
                }
                sctCountElement.textContent = `${sctSnapshot.size}${countUnit}`;
            }

            if (sctSnapshot.empty) {
                sctHistoryNew.innerHTML = `
                    <div class="column-test-section-header">
                        <h3 class="column-section-title sct-title">
                            <span class="section-icon">📝</span>
                            ${window.t ? window.t('profile.testHistory.sct.testTitle') : '생각 탐험수첩 검사'}
                        </h3>
                        <p class="column-section-desc">${window.t ? window.t('profile.testHistory.sct.description') : '문장을 완성하며 내 생각을 표현하는 검사예요!'}</p>
                    </div>
                    <div class="no-test-message">
                        <div class="no-test-icon">📝</div>
                        <p>${window.t ? window.t('profile.testHistory.sct.noRecords') : '아직 완료한 생각 탐험수첩 검사가 없어요'}</p>
                    </div>
                `;
            } else {
                let                 html = `
                    <div class="column-test-section-header">
                        <h3 class="column-section-title sct-title">
                            <span class="section-icon">📝</span>
                            ${window.t ? window.t('profile.testHistory.sct.testTitle') : '생각 탐험수첩 검사'}
                        </h3>
                        <p class="column-section-desc">${window.t ? window.t('profile.testHistory.sct.description') : '문장을 완성하며 내 생각을 표현하는 검사예요!'}</p>
                    </div>
                    <div class="column-test-records-container">
                        <div class="test-card-grid">
                `;

                sctSnapshot.docs.forEach((doc, index) => {
                    const test = doc.data();

                    let testDate;
                    try {
                        if (test.timestamp && typeof test.timestamp.toDate === 'function') {
                            testDate = test.timestamp.toDate();
                        } else if (test.timestamp instanceof Date) {
                            testDate = test.timestamp;
                        } else if (typeof test.timestamp === 'string') {
                            testDate = new Date(test.timestamp);
                        } else if (typeof test.timestamp === 'number') {
                            testDate = new Date(test.timestamp);
                        } else {
                            testDate = new Date();
                        }
                    } catch (error) {
                        console.error('SCT 타임스탬프 변환 오류:', error);
                        testDate = new Date();
                    }

                    const isCurrentTest = AppState.currentTestId === doc.id;

                    // 🔧 실제 SCT 검사 날짜를 다국어 형식으로 표시
                    let dateDisplay;
                    try {
                        // 실제 검사 날짜를 다국어 형식으로 변환
                        if (test.date) {
                            // date 필드가 있으면 우선 사용
                            const examDate = new Date(test.date);
                            if (!isNaN(examDate.getTime())) {
                                dateDisplay = formatTestDate(examDate);
                            } else {
                                dateDisplay = formatTestDate(testDate);
                            }
                        } else {
                            // date 필드가 없으면 timestamp 사용
                            dateDisplay = formatTestDate(testDate);
                        }
                        console.log('SCT 검사 날짜 표시:', dateDisplay, '(원본:', test.date || 'timestamp 사용', ')');
                    } catch (error) {
                        console.error('SCT 날짜 변환 오류:', error);
                        dateDisplay = formatTestDate(testDate);
                    }

                    const isNew = index === 0 ? `<div class="new-badge" style="padding: 3px 4px !important; min-width: 40px !important; width: auto !important; display: inline-block !important; white-space: nowrap !important; max-width: fit-content !important; text-align: center !important;">NEW!</div>` : '';

                    html += `
                        <div class="test-card ${isCurrentTest ? 'current-card' : ''}">
                            ${isNew}
                            <div class="test-card-header">
                                <div class="test-card-date">${dateDisplay}</div>
                                <div class="test-card-type">
                                    <span class="test-icon">📝</span> ${window.t ? window.t('profile.testHistory.sct.testTitle') : '생각 탐험수첩 검사'}
                                </div>
                            </div>
                            <div class="test-card-footer">
                                <div class="test-card-status">
                                    <span class="status-icon">✓</span> ${window.t ? window.t('profile.testHistory.common.testCompleted') : '검사 완료!'}
                                </div>
                                <button class="test-card-btn" data-test-id="${doc.id}" data-test-type="sct">${window.t ? window.t('profile.testHistory.common.viewResults') : '결과 보기'}</button>
                            </div>
                        </div>
                    `;
                });

                html += `
                        </div>
                    </div>
                `;

                sctHistoryNew.innerHTML = html;
                console.log("생각 탐험수첩 검사 기록 HTML 생성 완료");

                const viewButtons = sctHistoryNew.querySelectorAll('.test-card-btn');
                viewButtons.forEach(btn => {
                    btn.addEventListener('click', function() {
                        const testId = this.dataset.testId;
                        const testType = this.dataset.testType;
                        viewTestResult(testId, testType);
                    });
                });
            }
        }

        // HTP 검사 기록 로드
        if (htpHistoryNew) {
            console.log("🔍 마음 그림여행 검사 기록 로드 시작");
            const htpTestsRef = collection(window.db, "htp_tests");
            
            // 🔧 디버깅: 조회 조건 확인
            console.log("🔍 HTP 조회 조건:", {
                "studentInfo.school": AppState.currentUser.school,
                "studentInfo.grade": AppState.currentUser.grade,
                "studentInfo.class": AppState.currentUser.class,
                "studentInfo.number": AppState.currentUser.number
            });

            let htpSnapshot;
            try {
                const htpQuery = query(htpTestsRef, 
                    where("studentInfo.school", "==", AppState.currentUser.school),
                    where("studentInfo.grade", "==", AppState.currentUser.grade),
                    where("studentInfo.class", "==", AppState.currentUser.class),
                    where("studentInfo.number", "==", AppState.currentUser.number),
                    orderBy("timestamp", "desc")
                );
                htpSnapshot = await getDocs(htpQuery);
                console.log("✅ HTP 정렬 조회 성공");
            } catch (error) {
                console.log("⚠️ HTP timestamp 정렬 실패, 정렬 없이 시도:", error);
                const htpQueryBasic = query(htpTestsRef, 
                    where("studentInfo.school", "==", AppState.currentUser.school),
                    where("studentInfo.grade", "==", AppState.currentUser.grade),
                    where("studentInfo.class", "==", AppState.currentUser.class),
                    where("studentInfo.number", "==", AppState.currentUser.number)
                );
                htpSnapshot = await getDocs(htpQueryBasic);
                console.log("✅ HTP 기본 조회 성공");
            }
            console.log(`📊 HTP 검사 기록 조회 결과: ${htpSnapshot.size}개`);
            
            // 🔧 HTP 검사 기록이 없을 때 다른 타입으로 재시도
            if (htpSnapshot.empty) {
                console.log("🔄 HTP 기록 없음, 다른 타입으로 재시도 중...");
                
                // 🔧 수정: 번호를 문자열로 시도 (실제 데이터가 문자열로 저장되어 있음)
                const gradeStr = String(AppState.currentUser.grade);
                const numberStr = String(AppState.currentUser.number);
                
                console.log("🔄 HTP 재시도 조건:", {
                    gradeStr: gradeStr,
                    numberStr: numberStr,
                    originalGrade: AppState.currentUser.grade,
                    originalNumber: AppState.currentUser.number
                });
                
                try {
                    const htpRetryQuery = query(htpTestsRef, 
                        where("studentInfo.school", "==", AppState.currentUser.school),
                        where("studentInfo.grade", "==", gradeStr),
                        where("studentInfo.class", "==", AppState.currentUser.class),
                        where("studentInfo.number", "==", numberStr)
                    );
                    htpSnapshot = await getDocs(htpRetryQuery);
                    console.log(`🔄 HTP 재시도 결과: ${htpSnapshot.size}개`);
                } catch (retryError) {
                    console.error("HTP 재시도 조회 오류:", retryError);
                }
                
                // 🔧 여전히 없으면 전체 HTP 데이터 샘플 확인
                if (htpSnapshot.empty) {
                    console.log("🔍 전체 HTP 데이터 샘플 확인 중...");
                    try {
                        const allHtpQuery = query(htpTestsRef, limit(10));
                        const allHtpSnapshot = await getDocs(allHtpQuery);
                        
                        console.log(`📊 전체 HTP 데이터 샘플 (${allHtpSnapshot.size}개):`);
                        allHtpSnapshot.forEach((doc, index) => {
                            const data = doc.data();
                            console.log(`샘플 ${index + 1}:`, {
                                id: doc.id,
                                school: data.studentInfo?.school,
                                grade: data.studentInfo?.grade,
                                class: data.studentInfo?.class,
                                number: data.studentInfo?.number,
                                gradeType: typeof data.studentInfo?.grade,
                                numberType: typeof data.studentInfo?.number
                            });
                        });
                    } catch (sampleError) {
                        console.error("HTP 샘플 조회 오류:", sampleError);
                    }
                }
            }

            // HTP 개수 업데이트
            const htpCountElement = document.getElementById('htp-total-count');
            if (htpCountElement) {
                // 번역 시스템이 로드되었는지 확인하고 적절한 단위 사용
                let countUnit = '개';
                if (window.I18n && window.I18n.currentLanguage) {
                    if (window.I18n.currentLanguage === 'en') {
                        countUnit = ' items';
                    } else if (window.I18n.currentLanguage === 'th') {
                        countUnit = ' รายการ';
                    } else {
                        countUnit = '개';
                    }
                }
                htpCountElement.textContent = `${htpSnapshot.size}${countUnit}`;
            }

            if (htpSnapshot.empty) {
                htpHistoryNew.innerHTML = `
                    <div class="column-test-section-header">
                        <h3 class="column-section-title htp-title">
                            <span class="section-icon">🎨</span>
                            ${window.t ? window.t('profile.testHistory.htp.testTitle') : '마음 그림여행 검사'}
                        </h3>
                        <p class="column-section-desc">${window.t ? window.t('profile.testHistory.htp.description') : '집, 나무, 사람을 그려서 내 마음을 표현해요!'}</p>
                    </div>
                    <div class="no-test-message">
                        <div class="no-test-icon">🎨</div>
                        <p>${window.t ? window.t('profile.testHistory.htp.noRecords') : '아직 완료한 마음 그림여행 검사가 없어요'}</p>
                    </div>
                `;
            } else {
                let                 html = `
                    <div class="column-test-section-header">
                        <h3 class="column-section-title htp-title">
                            <span class="section-icon">🎨</span>
                            ${window.t ? window.t('profile.testHistory.htp.testTitle') : '마음 그림여행 검사'}
                        </h3>
                        <p class="column-section-desc">${window.t ? window.t('profile.testHistory.htp.description') : '집, 나무, 사람을 그려서 내 마음을 표현해요!'}</p>
                    </div>
                    <div class="column-test-records-container">
                        <div class="test-card-grid">
                `;

                htpSnapshot.docs.forEach((doc, index) => {
                    const test = doc.data();

                    let testDate;
                    try {
                        if (test.timestamp && typeof test.timestamp.toDate === 'function') {
                            testDate = test.timestamp.toDate();
                        } else if (test.timestamp instanceof Date) {
                            testDate = test.timestamp;
                        } else if (typeof test.timestamp === 'string') {
                            testDate = new Date(test.timestamp);
                        } else if (typeof test.timestamp === 'number') {
                            testDate = new Date(test.timestamp);
                        } else {
                            testDate = new Date();
                        }
                    } catch (error) {
                        console.error('HTP 타임스탬프 변환 오류:', error);
                        testDate = new Date();
                    }

                    const isCurrentTest = AppState.currentTestId === doc.id;

                    // 🔧 실제 HTP 검사 날짜를 다국어 형식으로 표시
                    let dateDisplay;
                    try {
                        // 실제 검사 날짜를 다국어 형식으로 변환
                        if (test.date) {
                            // date 필드가 있으면 우선 사용
                            const examDate = new Date(test.date);
                            if (!isNaN(examDate.getTime())) {
                                dateDisplay = formatTestDate(examDate);
                            } else {
                                dateDisplay = formatTestDate(testDate);
                            }
                        } else {
                            // date 필드가 없으면 timestamp 사용
                            dateDisplay = formatTestDate(testDate);
                        }
                        console.log('HTP 검사 날짜 표시:', dateDisplay, '(원본:', test.date || 'timestamp 사용', ')');
                    } catch (error) {
                        console.error('HTP 날짜 변환 오류:', error);
                        dateDisplay = formatTestDate(testDate);
                    }

                    const isNew = index === 0 ? `<div class="new-badge" style="padding: 3px 4px !important; min-width: 40px !important; width: auto !important; display: inline-block !important; white-space: nowrap !important; max-width: fit-content !important; text-align: center !important;">NEW!</div>` : '';

                    html += `
                        <div class="test-card ${isCurrentTest ? 'current-card' : ''}">
                            ${isNew}
                            <div class="test-card-header">
                                <div class="test-card-date">${dateDisplay}</div>
                                <div class="test-card-type">
                                    <span class="test-icon">🎨</span> ${window.t ? window.t('profile.testHistory.htp.testTitle') : '마음 그림여행 검사'}
                                </div>
                            </div>
                            <div class="test-card-footer">
                                <div class="test-card-status">
                                    <span class="status-icon">✓</span> ${window.t ? window.t('profile.testHistory.common.testCompleted') : '검사 완료!'}
                                </div>
                                <button class="test-card-btn" data-test-id="${doc.id}" data-test-type="htp">${window.t ? window.t('profile.testHistory.common.viewResults') : '결과 보기'}</button>
                            </div>
                        </div>
                    `;
                });

                html += `
                        </div>
                    </div>
                `;

                htpHistoryNew.innerHTML = html;

                const viewButtons = htpHistoryNew.querySelectorAll('.test-card-btn');
                viewButtons.forEach(btn => {
                    btn.addEventListener('click', function() {
                        const testId = this.dataset.testId;
                        const testType = this.dataset.testType;
                        viewTestResult(testId, testType);
                    });
                });
            }
        }

        // 성격돋보기 검사 기록 로드
        console.log("🔍 성격돋보기 검사 기록 로드 시작");
        console.log("personalityHistoryNew 요소:", personalityHistoryNew);
        console.log("window.db 상태:", !!window.db);
        if (personalityHistoryNew && window.db) {
            console.log("✅ 성격돋보기 로딩 조건 충족, Firestore 쿼리 시작");
            
            // 🔧 디버깅: 조회 조건 상세 로그
            console.log("🔍 성격돋보기 조회 조건:", {
                school: AppState.currentUser.school,
                grade: AppState.currentUser.grade,
                class: AppState.currentUser.class,
                studentNumber: AppState.currentUser.number,
                collection: 'personalityResults'
            });
            
            // 🔧 추가 디버깅: 전체 AppState.currentUser 확인
            console.log("🔍 전체 AppState.currentUser:", AppState.currentUser);
            
            try {
                const personalityTestsRef = collection(window.db, 'personalityResults');
                const personalityQuery = query(
                    personalityTestsRef,
                    where('school', '==', AppState.currentUser.school),
                    where('grade', '==', AppState.currentUser.grade),
                    where('class', '==', AppState.currentUser.class),
                    where('studentNumber', '==', AppState.currentUser.number),
                    orderBy('timestamp', 'desc')
                );
                
                const personalitySnapshot = await getDocs(personalityQuery);
                console.log(`🔍 성격돋보기 검사 기록 조회 결과: ${personalitySnapshot.size}개`);
                
                // 🔧 추가 디버깅: 조회된 데이터의 소유자 확인
                if (personalitySnapshot.size > 0) {
                    personalitySnapshot.docs.forEach((doc, index) => {
                        const data = doc.data();
                        console.log(`🔍 성격돋보기 결과 ${index + 1}:`, {
                            docId: doc.id,
                            school: data.school,
                            grade: data.grade,
                            class: data.class,
                            studentNumber: data.studentNumber,
                            name: data.name,
                            timestamp: data.timestamp
                        });
                    });
                }
                
                // 🔧 디버깅: 전체 데이터 확인 (필터 없이)
                if (personalitySnapshot.size === 0) {
                    console.log("🔎 필터 없이 전체 성격돋보기 데이터 확인 중...");
                    const allPersonalityRef = collection(window.db, 'personalityResults');
                    const allPersonalitySnapshot = await getDocs(allPersonalityRef);
                    console.log(`📊 전체 성격돋보기 데이터 개수: ${allPersonalitySnapshot.size}개`);
                    
                    // 첫 번째 문서 구조 확인
                    if (allPersonalitySnapshot.size > 0) {
                        const firstDoc = allPersonalitySnapshot.docs[0];
                        console.log("📋 첫 번째 성격돋보기 문서 구조:", firstDoc.data());
                    }
                }
                
                // 성격돋보기 총 개수 업데이트
                const personalityTotalCount = document.getElementById('personality-total-count');
                if (personalityTotalCount) {
                    personalityTotalCount.textContent = `${personalitySnapshot.size}${window.t ? window.t('profile.testHistory.common.itemsCount') : '개'}`;
                }

                let html = `
                    <div class="column-test-section-header">
                        <h3 class="column-section-title personality-title">
                            <span class="section-icon">🔍</span>
                            ${window.t ? window.t('profile.testHistory.personality.testTitle') : '성격돋보기 검사'}
                        </h3>
                        <p class="column-section-desc">${window.t ? window.t('profile.testHistory.personality.description') : '나의 고유한 성격 특성을 발견하고 이해하는 검사예요!'}</p>
                    </div>
                    <div class="column-test-records-container">
                `;

                        if (personalitySnapshot.empty) {
            html += `
                <div class="no-test-message">
                    <div class="no-test-icon">🔍</div>
                    <p>${window.t ? window.t('profile.testHistory.personality.noRecords') : '아직 완료한 성격돋보기 검사가 없어요'}</p>
                </div>
            `;
                } else {
                    html += `
                        <div class="test-card-grid">
                    `;

                    personalitySnapshot.docs.forEach((doc, index) => {
                        const result = doc.data();
                        
                        // 🔧 추가 보안: 현재 사용자와 일치하는지 다시 한 번 확인
                        const isOwner = (
                            result.school === AppState.currentUser.school &&
                            result.grade === AppState.currentUser.grade &&
                            result.class === AppState.currentUser.class &&
                            result.studentNumber === AppState.currentUser.number
                        );
                        
                        if (!isOwner) {
                            console.error(`🚨 보안 경고: 다른 사용자의 성격돋보기 데이터 발견!`, {
                                resultOwner: {
                                    school: result.school,
                                    grade: result.grade,
                                    class: result.class,
                                    studentNumber: result.studentNumber,
                                    name: result.name
                                },
                                currentUser: {
                                    school: AppState.currentUser.school,
                                    grade: AppState.currentUser.grade,
                                    class: AppState.currentUser.class,
                                    studentNumber: AppState.currentUser.number,
                                    name: AppState.currentUser.name
                                },
                                docId: doc.id
                            });
                            return; // 이 데이터는 렌더링하지 않음
                        }
                        
                        const testDate = new Date(result.timestamp);
                        const dateDisplay = formatTestDate(testDate);

                        const isCurrentTest = false; // 최신 보고서 배경 표시 제거
                        const isNew = index === 0 ? `<div class="new-badge" style="padding: 3px 4px !important; min-width: 40px !important; width: auto !important; display: inline-block !important; white-space: nowrap !important; max-width: fit-content !important; text-align: center !important;">NEW!</div>` : '';

                        html += `
                            <div class="test-card ${isCurrentTest ? 'current-card' : ''}">
                                ${isNew}
                                <div class="test-card-header">
                                    <div class="test-card-date">${dateDisplay}</div>
                                    <div class="test-card-type">
                                        <span class="test-icon">🔍</span> ${window.t ? window.t('profile.testHistory.personality.testTitle') : '성격돋보기 검사'}
                                    </div>
                                </div>
                                <div class="test-card-footer">
                                    <div class="test-card-status">
                                        <span class="status-icon">✓</span> ${window.t ? window.t('profile.testHistory.common.testCompleted') : '검사 완료!'}
                                    </div>
                                        <button class="test-card-btn" data-test-id="${doc.id}" data-test-type="personality">${window.t ? window.t('profile.testHistory.common.viewResults') : '결과 보기'}</button>
                                </div>
                            </div>
                        `;
                    });

                    html += `
                        </div>
                    </div>
                `;
                }

                personalityHistoryNew.innerHTML = html;
                console.log("성격돋보기 검사 기록 HTML 생성 완료");

                // 결과 보기 버튼 이벤트 설정
                const viewButtons = personalityHistoryNew.querySelectorAll('.test-card-btn');
                viewButtons.forEach(btn => {
                    btn.addEventListener('click', function() {
                        const testId = this.dataset.testId;
                        if (typeof window.viewPersonalityResult === 'function') {
                            window.viewPersonalityResult(testId);
                        } else {
                            console.error('viewPersonalityResult 함수를 찾을 수 없습니다.');
                        }
                    });
                });

            } catch (error) {
                console.error('성격돋보기 검사 기록 로드 오류:', error);
                if (personalityHistoryNew) {
                    personalityHistoryNew.innerHTML = `
                        <div class="column-test-section-header">
                            <h3 class="column-section-title personality-title">
                                <span class="section-icon">🔍</span>
                                ${window.t ? window.t('profile.testHistory.personality.testTitle') : '성격돋보기 검사'}
                            </h3>
                            <p class="column-section-desc">${window.t ? window.t('profile.testHistory.personality.description') : '나의 고유한 성격 특성을 발견하고 이해하는 검사예요!'}</p>
                        </div>
                        <div class="error-simple">
                            <p>성격돋보기 검사 기록을 불러오는 중 오류가 발생했습니다.</p>
                            <button class="btn" onclick="loadTestHistory()">다시 시도하기</button>
                        </div>
                    `;
                }
            }
        } else {
            console.log("❌ 성격돋보기 로딩 조건 불충족 - personalityHistoryNew:", !!personalityHistoryNew, "window.db:", !!window.db);
        }

    } catch (error) {
        console.error('검사 기록 로드 오류:', error);
        if (sctHistoryNew) {
            sctHistoryNew.innerHTML = `
                <div class="test-description">
                    <p>${window.t ? window.t('profile.testHistory.sct.resultDescription') : '문장을 완성하며 내 생각을 표현한 기록이에요.'}</p>
                </div>
                <div class="error-simple">
                    <p>생각 탐험수첩 검사 기록을 불러오는 중 오류가 발생했습니다.</p>
                    <button class="btn" onclick="loadTestHistory()">다시 시도하기</button>
                </div>
            `;
        }
        if (htpHistoryNew) {
            htpHistoryNew.innerHTML = `
                <div class="test-description">
                    <p>${window.t ? window.t('profile.testHistory.htp.resultDescription') : '집, 나무, 사람 그림을 통해 내 마음을 표현한 기록이에요.'}</p>
                </div>
                <div class="error-simple">
                    <p>마음 그림여행 검사 기록을 불러오는 중 오류가 발생했습니다.</p>
                    <button class="btn" onclick="loadTestHistory()">다시 시도하기</button>
                </div>
            `;
        }
    } finally {
        // 로드 완료 처리 생략
    }
}

// 간단한 날짜 포맷 함수 추가
function formatDateSimple(dateString) {
    if (!dateString) return '';

    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    return date.toISOString().split('T')[0]; // YYYY-MM-DD 형식
}

// 검사 결과 보기
async function viewTestResult(testId, testType) {
    if (!testId || !testType) {
        console.error('testId 또는 testType이 없습니다:', { testId, testType });
        showAlert('검사 정보가 올바르지 않습니다.');
        return;
    }

    showLoading('검사 결과를 불러오는 중...');
    console.log(`🔍 검사 결과 로드 시작: testId=${testId}, testType=${testType}`);

    try {
        if (testType === 'htp') {
            // HTP 검사 결과 가져오기
            const htpTestRef = doc(window.db, "htp_tests", testId);
            const htpTestDoc = await getDoc(htpTestRef);

            if (!htpTestDoc.exists()) {
                console.error(`❌ HTP 검사 결과를 찾을 수 없음: testId=${testId}`);
                showAlert('검사 결과를 찾을 수 없습니다.');
                return;
            }

            const testData = htpTestDoc.data();
            console.log(`✅ HTP 검사 데이터 로드 성공:`, testData);

            // HTP 분석 결과 화면에 표시
            if (testData.analysis) {
                // 🔧 수정: AppState와 HtpState에 testId 설정 (로컬스토리지 백업용으로만 사용)
                AppState.currentTestId = testId;
                AppState.previousScreen = 'student-profile';

                // 🆕 개선: 로컬스토리지는 백업용으로만 사용, 실제 데이터는 Firebase에서 직접 조회
                localStorage.setItem('currentHtpTestId', testId);
                console.log('✅ HTP testId 설정 완료:', testId);

                // 상태 설정 - 먼저 상태를 설정해야 결과가 제대로 표시됨
                window.HtpState = window.HtpState || {};
                window.HtpState.currentStep = 'result';
                window.HtpState.currentTestId = testId;
                window.HtpState.drawings = testData.drawings;
                window.HtpState.answers = testData.answers;
                window.HtpState.analysisResult = testData.analysis;

                // 화면 전환 전에 먼저 스크롤을 맨 위로 고정
                window.scrollTo({ top: 0, behavior: 'auto' });

                // 모듈 화면으로 직접 전환
                const htpModuleScreen = document.getElementById('htp-module');
                const htpResultScreen = document.getElementById('htp-result');

                if (htpModuleScreen && htpResultScreen) {
                    // HTP 결과 컨테이너 스크롤도 미리 0으로 설정
                    htpResultScreen.scrollTop = 0;

                    // 모든 화면을 숨기고 HTP 모듈 화면 표시
                    const screens = document.querySelectorAll('.screen, .module-screen');
                    screens.forEach(screen => {
                        screen.classList.add('hidden');
                        screen.style.display = 'none'; // 명시적으로 display 속성 설정
                    });
                    htpModuleScreen.classList.remove('hidden');
                    htpModuleScreen.style.display = 'block'; // 명시적으로 display 속성 설정

                    // HTP 모듈 내의 모든 컨텐츠 숨기기
                    const htpContents = htpModuleScreen.querySelectorAll('.module-content');
                    htpContents.forEach(content => {
                        content.classList.add('hidden');
                    });

                    // 결과 화면만 표시하기
                    htpResultScreen.classList.remove('hidden');

                    console.log('HTP 결과 화면 전환 완료, 데이터 표시 시작');

                    // HTP 상태에 데이터 먼저 설정
                    if (typeof window.HtpState !== 'undefined') {
                        window.HtpState.drawings = testData.drawings;
                        window.HtpState.answers = testData.answers;
                        window.HtpState.analysisResult = testData.analysis;
                    }

                    // 결과 표시 - 안전한 함수 호출 방식
                    const htpTestDate = testData.date; // HTP 검사 실시일 가져오기
                    console.log('HTP 검사 실시일:', htpTestDate);

                    // 약간의 지연을 두고 안전하게 호출
                    setTimeout(() => {
                        try {
                            if (typeof window.displayHtpResults === 'function') {
                                console.log('window.displayHtpResults 함수 호출');
                                window.displayHtpResults(testData.analysis, htpTestDate);
                            } else if (typeof window.displayStudentResults === 'function') {
                                console.log('displayStudentResults 함수로 대체 호출');
                                const studentName = AppState.currentUser?.name || '학생';
                                const studentInfo = AppState.currentUser ? 
                                    `${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반 ${AppState.currentUser.number}번` : '';
                                window.displayStudentResults(testData.analysis, studentName, studentInfo, htpTestDate);
                            } else {
                                console.error('HTP 결과 표시 함수를 찾을 수 없습니다');
                                showAlert('결과를 표시할 수 없습니다. 페이지를 새로고침 해주세요.');
                            }
                            
                            // 결과 표시 완료 후 스크롤 위치 최종 확인
                            console.log('HTP 결과 표시 완료 - 헤더부터 보이도록 설정됨');
                        } catch (error) {
                            console.error('HTP 결과 표시 오류:', error);
                            showAlert('결과 표시 중 오류가 발생했습니다. 페이지를 새로고침 해주세요.');
                        }
                    }, 200);

                    // 돌아가기 버튼 이벤트 리스너 명시적 추가
                    const backButton = document.getElementById('htp-back-btn');
                    if (backButton) {
                        // 기존 이벤트 리스너 제거하여 중복 방지
                        const newBackButton = backButton.cloneNode(true);
                        backButton.parentNode.replaceChild(newBackButton, backButton);

                        newBackButton.addEventListener('click', function() {
                            // 현재 테스트 ID 초기화
                            AppState.currentTestId = null;

                            // goBackFromSct 함수가 있는지 확인
                            if (typeof window.goBackFromSct === 'function') {
                                window.goBackFromSct();
                            } else {
                                console.log('goBackFromSct 함수를 찾을 수 없어 기본 동작 수행');
                                // 학생 프로필 화면으로 돌아가기
                                showScreen('student-profile');

                                // 약간의 지연 후 탭 활성화
                                setTimeout(() => {
                                    const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
                                    if (testHistoryTab) {
                                        testHistoryTab.click();
                                    }
                                }, 100);
                            }
                        });
                    }
                } else {
                    showAlert('결과 화면을 표시할 수 없습니다.');
                }
            } else {
                showAlert('분석 결과가 없습니다.');
            }
        } else if (testType === 'sct') {
            // SCT 검사 결과 가져오기
            const sctTestRef = doc(window.db, "sct_tests", testId);
            const sctTestDoc = await getDoc(sctTestRef);

            if (!sctTestDoc.exists()) {
                console.error(`❌ SCT 검사 결과를 찾을 수 없음: testId=${testId}`);
                showAlert('검사 결과를 찾을 수 없습니다.');
                return;
            }

            const testData = sctTestDoc.data();
            console.log(`✅ SCT 검사 데이터 로드 성공:`, testData);

            // SCT 분석 결과 화면에 표시
            if (testData.analysis) {
                // 🔧 수정: AppState와 SCTState에 testId 설정 (로컬스토리지 백업용으로만 사용)
                AppState.previousScreen = 'student-profile';
                AppState.currentTestId = testId;

                // 🆕 개선: 로컬스토리지는 백업용으로만 사용, 실제 데이터는 Firebase에서 직접 조회
                localStorage.setItem('currentSctTestId', testId);
                console.log('✅ SCT testId 설정 완료:', testId);

                // 상태 설정 - 먼저 상태를 설정해야 결과가 제대로 표시됨
                window.SCTState = window.SCTState || {};
                window.SCTState.currentQuestionIndex = 0; // 초기화
                window.SCTState.currentTestId = testId;
                window.SCTState.analysisResults = testData.analysis;
                
                // 재분석을 위해 원본 응답 데이터를 올바른 형식으로 복원
                window.SCTState.answers = {};
                window.SCTState.selectedQuestions = [];
                
                if (testData.responses) {
                    // testData.responses에서 SCTState.answers 및 selectedQuestions 복원
                    Object.keys(testData.responses).forEach(questionId => {
                        const responseData = testData.responses[questionId];
                        // 답변 데이터 설정
                        window.SCTState.answers[questionId] = responseData.answer;
                        // 문항 데이터 설정
                        window.SCTState.selectedQuestions.push({
                            id: parseInt(questionId),
                            text: responseData.question,
                            category: responseData.category
                        });
                    });
                    
                    console.log('SCT 원본 데이터 복원 완료:', {
                        answersCount: Object.keys(window.SCTState.answers).length,
                        questionsCount: window.SCTState.selectedQuestions.length
                    });
                }

                // 화면 전환 전에 먼저 스크롤을 맨 위로 고정
                window.scrollTo({ top: 0, behavior: 'auto' });

                // 모듈 화면으로 직접 전환
                const sctModuleScreen = document.getElementById('sct-module');
                const sctResultScreen = document.getElementById('sct-result');

                if (sctModuleScreen && sctResultScreen) {
                    // SCT 결과 컨테이너 스크롤도 미리 0으로 설정
                    sctResultScreen.scrollTop = 0;

                    // 모든 화면을 숨기고 SCT 모듈 화면 표시
                    const screens = document.querySelectorAll('.screen, .module-screen');
                    screens.forEach(screen => {
                        screen.classList.add('hidden');
                        screen.style.display = 'none'; // 명시적으로 display 속성 설정
                    });
                    sctModuleScreen.classList.remove('hidden');
                    sctModuleScreen.style.display = 'block'; // 명시적으로 display 속성 설정

                    // SCT 모듈 내의 모든 컨텐츠 숨기기
                    const sctContents = sctModuleScreen.querySelectorAll('.module-content');
                    sctContents.forEach(content => {
                        content.classList.add('hidden');
                    });

                    // 결과 화면만 표시하기
                    sctResultScreen.classList.remove('hidden');

                    console.log('SCT 결과 화면 전환 완료, 데이터 표시 시작');

                    // 결과 표시 - 함수 존재 확인 후 호출 (검사일 함께 전달)
                    const testDate = testData.date; // 검사 실시일 가져오기
                    console.log('검사 실시일:', testDate);

                    if (typeof window.displaySctResults === 'function') {
                        console.log('window.displaySctResults 함수 호출 (기존 결과 조회)');
                        window.displaySctResults(testData.analysis, testDate, true); // isExistingResult = true
                    } else if (typeof displaySctResults === 'function') {
                        console.log('displaySctResults 함수 호출 (기존 결과 조회)');
                        displaySctResults(testData.analysis, testDate, true); // isExistingResult = true
                    } else if (typeof window.prepareStudentResults === 'function') {
                        console.log('window.prepareStudentResults 함수 호출 (기존 결과 조회)');
                        // SCTState에 분석 결과 설정
                        window.SCTState.analysisResults = testData.analysis;
                        window.prepareStudentResults(testData.analysis, testDate, true); // isExistingResult = true
                    } else if (typeof prepareStudentResults === 'function') {
                        console.log('prepareStudentResults 함수 호출 (기존 결과 조회)');
                        // SCTState에 분석 결과 설정
                        window.SCTState.analysisResults = testData.analysis;
                        prepareStudentResults(testData.analysis, testDate, true); // isExistingResult = true
                    } else {
                        console.error('SCT 결과 표시 함수를 찾을 수 없습니다');
                        showAlert('결과를 표시할 수 없습니다. 페이지를 새로고침 해주세요.');
                    }

                    // 돌아가기 버튼 이벤트 리스너 명시적 추가
                    const backButton = document.getElementById('sct-back-btn');
                    if (backButton) {
                        // 기존 이벤트 리스너 제거하여 중복 방지
                        const newBackButton = backButton.cloneNode(true);
                        backButton.parentNode.replaceChild(newBackButton, backButton);

                        newBackButton.addEventListener('click', function() {
                            // goBackFromSct 함수가 있는지 확인
                            if (typeof window.goBackFromSct === 'function') {
                                window.goBackFromSct();
                            } else {
                                console.log('goBackFromSct 함수를 찾을 수 없어 기본 동작 수행');
                                // 학생 프로필 화면으로 돌아가기
                                showScreen('student-profile');

                                // 약간의 지연 후 탭 활성화
                                setTimeout(() => {
                                    const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
                                    if (testHistoryTab) {
                                        testHistoryTab.click();
                                    }
                                }, 100);
                            }
                        });
                    }
                } else {
                    showAlert('결과 화면을 표시할 수 없습니다.');
                }
            } else {
                showAlert('분석 결과가 없습니다.');
            }
        } else if (testType === 'personality') {
            if (typeof window.viewPersonalityResult === 'function') {
                await window.viewPersonalityResult(testId);
            } else {
                showAlert('성격돋보기 결과 표시 기능을 사용할 수 없습니다.');
            }
        }
    } catch (error) {
        console.error('검사 결과 조회 오류:', error);
        showAlert('검사 결과를 불러오는 중 오류가 발생했습니다.');
    } finally {
        hideLoading();
    }
}

// 교우관계지도 검사 기록 로드
async function loadRelationshipHistory() {
    console.log('🔍 loadRelationshipHistory 함수 호출됨');
    const relationshipHistory = document.getElementById('relationship-history');
    
    console.log('🔍 relationship-history element:', relationshipHistory);
    console.log('🔍 AppState.currentUser:', AppState.currentUser);
    console.log('🔍 window.db:', !!window.db);
    
    if (!relationshipHistory || !AppState.currentUser || !window.db) {
        console.log('🔍 필수 조건 불충족으로 함수 종료');
        return;
    }

    // 번역 시스템이 완전히 준비될 때까지 대기 (더 엄격한 검사)
    if (!window.I18n || !window.I18n.translations || !window.I18n.currentLanguage) {
        console.log('🌐 교우관계지도 번역 시스템 기본 구조 로드 대기 중...');
        relationshipHistory.innerHTML = '<p class="loading-text"><i class="bx bx-loader bx-spin"></i> 번역 시스템을 로드하는 중...</p>';
        setTimeout(() => loadRelationshipHistory(), 1000);
        return;
    }

    // 현재 언어의 번역 데이터가 완전히 로드되었는지 확인
    if (!window.I18n.translations[window.I18n.currentLanguage]) {
        console.log(`🌐 교우관계지도 ${window.I18n.currentLanguage} 번역 데이터 로드 대기 중...`);
        relationshipHistory.innerHTML = '<p class="loading-text"><i class="bx bx-loader bx-spin"></i> 언어 데이터를 로드하는 중...</p>';
        setTimeout(() => loadRelationshipHistory(), 1000);
        return;
    }

    // window.t 함수가 올바르게 작동하는지 테스트
    const testTranslation = window.t('profile.testHistory.relationship.testTitle');
    if (!testTranslation || testTranslation === 'profile.testHistory.relationship.testTitle') {
        console.log('🌐 교우관계지도 window.t 함수가 아직 준비되지 않음, 대기 중...');
        relationshipHistory.innerHTML = '<p class="loading-text"><i class="bx bx-loader bx-spin"></i> 번역 함수를 준비하는 중...</p>';
        setTimeout(() => loadRelationshipHistory(), 1000);
        return;
    }

    try {

        relationshipHistory.innerHTML = '<p class="loading-text"><i class="bx bx-loader bx-spin"></i> 교우관계지도 검사 기록을 불러오는 중...</p>';

        // 학생 ID 생성 (relationship-module.js와 동일한 방식)
        const studentNumber = AppState.currentUser.studentNumber || AppState.currentUser.number;
        const classNumber = AppState.currentUser.class || AppState.currentUser.className || '1';
        const studentId = `${AppState.currentUser.school}_${AppState.currentUser.grade}_${classNumber}_${studentNumber}`;
        
        console.log('🔍 교우관계지도 검사 기록 조회:', {
            school: AppState.currentUser.school,
            grade: AppState.currentUser.grade,
            class: classNumber,
            studentNumber: studentNumber,
            studentId: studentId,
            fullUser: AppState.currentUser
        });

        const relationshipQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('studentId', '==', studentId),
            window.orderBy('testDate', 'desc'),
            window.limit(10)
        );

        const relationshipSnapshot = await window.getDocs(relationshipQuery);
        
        // 🔧 디버깅: 모든 교우관계지도 결과 확인
        console.log('🔧 전체 교우관계지도 데이터 확인 시작');
        const allRelationshipQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.orderBy('testDate', 'desc'),
            window.limit(50)
        );
        const allRelationshipSnapshot = await window.getDocs(allRelationshipQuery);
        console.log('🔧 전체 교우관계지도 데이터:', {
            총개수: allRelationshipSnapshot.size,
            데이터목록: allRelationshipSnapshot.docs.map(doc => ({
                id: doc.id,
                studentId: doc.data().studentId,
                school: doc.data().school,
                grade: doc.data().grade,
                class: doc.data().class,
                testDate: doc.data().testDate
            }))
        });
        
        console.log('🔍 쿼리 결과:', {
            isEmpty: relationshipSnapshot.empty,
            size: relationshipSnapshot.size,
            docs: relationshipSnapshot.docs.map(doc => ({
                id: doc.id,
                data: doc.data()
            }))
        });

        // 교우관계지도 개수 업데이트
        const relationshipCountElement = document.getElementById('relationship-total-count');
        if (relationshipCountElement) {
            relationshipCountElement.textContent = `${relationshipSnapshot.size}${window.t ? window.t('profile.testHistory.common.itemsCount') : '개'}`;
        }
        
        // SCT/HTP와 동일한 구조로 HTML 생성
        let html = `
            <div class="column-test-section-header">
                <h3 class="column-section-title">
                    <span class="section-icon">🗺️</span>
                    ${window.t ? window.t('profile.testHistory.relationship.testTitle') : '교우관계지도 검사'}
                </h3>
                <p class="column-section-desc">${window.t ? window.t('profile.testHistory.relationship.sectionDescription') : '친구들과의 관계를 알아보는 특별한 시간이에요.'}</p>
            </div>
            <div class="column-test-records-container">
        `;

        if (relationshipSnapshot.empty) {
            html += `
                <div class="no-test-message">
                    <div class="no-test-icon">🗺️</div>
                    <p>${window.t ? window.t('profile.testHistory.relationship.noRecords') : '아직 완료한 교우관계지도 검사가 없어요'}</p>
                </div>
            `;
        } else {
            html += `
                <div class="test-card-grid">
            `;

            // 각 검사 기록에 대해 반 전체 완료 상태 확인
            for (let index = 0; index < relationshipSnapshot.docs.length; index++) {
                const doc = relationshipSnapshot.docs[index];
                const data = doc.data();
                const testDate = data.testDate?.toDate ? data.testDate.toDate() : new Date(data.testDate);
                const dateDisplay = formatTestDate(testDate);

                const isNew = index === 0 ? `<div class="new-badge" style="padding: 3px 4px !important; min-width: 40px !important; width: auto !important; display: inline-block !important; white-space: nowrap !important; max-width: fit-content !important; text-align: center !important;">NEW!</div>` : '';

                // 해당 월의 반 전체 완료 상태 확인
                const testMonth = testDate.toISOString().slice(0, 7); // YYYY-MM 형식
                console.log('🔍 검사 월 확인:', testMonth, 'for doc:', doc.id);
                
                const classParticipationStatus = await checkClassParticipationForMonth(testMonth);
                console.log('🔍 반 참여 상태 결과:', classParticipationStatus);
                
                let statusMessage = '';
                let buttonHtml = '';
                
                if (classParticipationStatus.allCompleted) {
                    // 모든 학생이 완료한 경우
                    console.log('✅ 모든 학생 완료됨 - 결과보기 버튼 활성화');
                    statusMessage = `<span class="status-icon">✓</span> ${window.t ? window.t('profile.testHistory.common.testCompleted') : '검사 완료!'}`;
                    buttonHtml = `<button class="test-card-btn" data-test-id="${doc.id}" data-test-type="relationship">${window.t ? window.t('profile.testHistory.common.viewResults') : '결과 보기'}</button>`;
                } else {
                    // 아직 완료하지 않은 학생이 있는 경우
                    const completedCount = classParticipationStatus.completedCount;
                    const totalCount = classParticipationStatus.totalCount;
                    console.log('⏳ 아직 미완료 학생 있음 - 대기 상태:', `${completedCount}/${totalCount}명 완료`);
                    statusMessage = `<span class="status-icon">✓</span> ${window.t ? window.t('profile.testHistory.common.testCompleted') : '검사 완료!'}`;
                    buttonHtml = `
                        <div class="waiting-button-container">
                            <div class="waiting-info">${completedCount}/${totalCount}${window.t ? window.t('profile.testHistory.common.peopleUnit') : '명'} ${window.t ? window.t('profile.testHistory.common.completed') : '완료'}</div>
                            <button class="test-card-btn waiting-btn" disabled>${window.t ? window.t('profile.testHistory.common.waitingForFriends') : '친구들 기다리는 중...'}</button>
                        </div>
                    `;
                }

                html += `
                    <div class="test-card">
                        ${isNew}
                        <div class="test-card-header">
                            <div class="test-card-date">${dateDisplay}</div>
                            <div class="test-card-type">
                                <span class="test-icon">🗺️</span> ${window.t ? window.t('profile.testHistory.relationship.testName') : '교우관계지도 검사'}
                            </div>
                        </div>
                        <div class="test-card-footer">
                            <div class="test-card-status">
                                ${statusMessage}
                            </div>
                            ${buttonHtml}
                        </div>
                    </div>
                `;
            }

            html += `
                </div>
            `;
        }

        html += `
            </div>
        `;

        relationshipHistory.innerHTML = html;

        console.log('🔧 교우관계지도 HTML 설정 완료:', {
            htmlLength: html.length,
            elementFound: !!relationshipHistory,
            elementVisible: relationshipHistory.style.display !== 'none'
        });

        // 결과 보기 버튼 이벤트 설정
        const relationshipViewButtons = relationshipHistory.querySelectorAll('.test-card-btn');
        relationshipViewButtons.forEach(btn => {
            btn.addEventListener('click', function() {
                const testId = this.getAttribute('data-test-id');
                const testType = this.getAttribute('data-test-type');
                
                if (testType === 'relationship' && testId) {
                    viewRelationshipResultStudent(testId);
                }
            });
        });

        // 최종 확인: 교우관계지도 컬럼이 표시되는지 체크
        setTimeout(() => {
            const relationshipColumn = document.querySelector('.relationship-column');
            const relationshipHistoryElement = document.getElementById('relationship-history');
            
            console.log('🔧 최종 확인:', {
                relationshipColumn: !!relationshipColumn,
                relationshipHistory: !!relationshipHistoryElement,
                columnVisible: relationshipColumn ? relationshipColumn.offsetHeight > 0 : false,
                historyVisible: relationshipHistoryElement ? relationshipHistoryElement.offsetHeight > 0 : false
            });
        }, 500);

    } catch (error) {
        console.error('교우관계지도 검사 기록 로드 오류:', error);
        
        // 추가 디버깅: 전체 relationshipResults 컬렉션 확인
        try {
            const allResults = await window.getDocs(window.collection(window.db, 'relationshipResults'));
            console.log('🔍 전체 relationshipResults 수:', allResults.size);
            if (allResults.size > 0) {
                allResults.forEach((doc, index) => {
                    if (index < 3) { // 처음 3개만 로그
                        const data = doc.data();
                        console.log(`🔍 결과 ${index + 1}:`, {
                            id: doc.id,
                            studentId: data.studentId,
                            school: data.school,
                            grade: data.grade,
                            class: data.class
                        });
                    }
                });
            }
        } catch (error) {
            console.error('교우관계지도 검사 기록 로드 오류:', error);
            relationshipHistory.innerHTML = `
                <div class="error-simple">
                    <p>교우관계지도 검사 기록을 불러오는 중 오류가 발생했습니다.</p>
                    <button class="btn" onclick="loadRelationshipHistory()">다시 시도하기</button>
                </div>
            `;
        }
    }
}

// 특정 월의 반 전체 참여 상태 확인 함수
async function checkClassParticipationForMonth(targetMonth) {
    try {
        const currentUser = AppState.currentUser;
        console.log('🔍 checkClassParticipationForMonth 호출됨:', {
            targetMonth,
            currentUser: {
                school: currentUser?.school,
                grade: currentUser?.grade,
                class: currentUser?.class,
                className: currentUser?.className,
                number: currentUser?.number,
                role: currentUser?.role,
                전체정보: currentUser
            }
        });

        if (!currentUser) {
            console.log('❌ currentUser 없음');
            return { allCompleted: false, completedCount: 0, totalCount: 0 };
        }

        const classValue = currentUser.class || currentUser.className || '1';
        const gradeValue = String(currentUser.grade); // 문자열로 변환
        console.log('🔍 사용할 class 값:', classValue);
        console.log('🔍 사용할 grade 값:', gradeValue, '(타입:', typeof gradeValue, ')');

        // studentId 패턴 미리 생성 (다른 곳에서 사용하기 위해)
        const studentIdPrefix = `${currentUser.school}_${gradeValue}_${classValue}_`;
        console.log('🔍 생성된 studentId 패턴:', studentIdPrefix);

        // 같은 학교, 학년, 반의 모든 학생 수 조회 (올바른 students 컬렉션 사용)
        const studentsQuery = window.query(
            window.collection(window.db, 'students'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', gradeValue), // 문자열로 변환된 값 사용
            window.where('class', '==', classValue)
        );
        
        console.log('🔍 학생 쿼리 조건 (students 컬렉션):', {
            school: currentUser.school,
            grade: gradeValue, // 변환된 값으로 로그 출력
            class: classValue,
            note: 'students 컬렉션으로 변경됨'
        });

        const studentsSnapshot = await window.getDocs(studentsQuery);
        const totalStudents = studentsSnapshot.size;
        
        console.log('🔍 조회된 총 학생 수:', totalStudents);
        
        // 실제 조회된 학생들의 정보 출력
        if (totalStudents > 0) {
            console.log('🔍 조회된 학생들:');
            studentsSnapshot.docs.forEach((doc, index) => {
                const data = doc.data();
                console.log(`  ${index + 1}. ID: ${doc.id}, 학교: ${data.school}, 학년: ${data.grade}, 반: ${data.class}, 역할: ${data.role}`);
            });
        } else {
            console.log('❌ 조회된 학생이 없음. 전체 users 컬렉션에서 샘플 확인...');
            
            // 전체 users 컬렉션에서 샘플 데이터 확인
            try {
                console.log('🔍 한국초 학생들 확인 중...');
                
                // 한국초 학생들만 조회 (students 컬렉션)
                const koreanSchoolQuery = window.query(
                    window.collection(window.db, 'students'),
                    window.where('school', '==', '한국초')
                );
                const koreanSchoolSnapshot = await window.getDocs(koreanSchoolQuery);
                console.log(`🔍 한국초 전체 학생 수: ${koreanSchoolSnapshot.size}개`);
                
                if (koreanSchoolSnapshot.size > 0) {
                    console.log('🔍 한국초 학생들:');
                    koreanSchoolSnapshot.docs.forEach((doc, index) => {
                        const data = doc.data();
                        console.log(`  ${index + 1}. ID: ${doc.id}, 학년: ${data.grade} (${typeof data.grade}), 반: ${data.class} (${typeof data.class}), 번호: ${data.number} (${typeof data.number}), 역할: ${data.role}`);
                    });
                }
                
                // 현재 사용자와 정확히 같은 조건으로 테스트
                console.log('🔍 현재 사용자 조건으로 직접 테스트...');
                const testQuery = window.query(
                    window.collection(window.db, 'students'),
                    window.where('school', '==', currentUser.school),
                    window.where('grade', '==', gradeValue),
                    window.where('class', '==', classValue)
                );
                const testSnapshot = await window.getDocs(testQuery);
                console.log(`🔍 현재 사용자 조건 테스트 결과: ${testSnapshot.size}개`);
                
                if (testSnapshot.size > 0) {
                    testSnapshot.docs.forEach((doc, index) => {
                        const data = doc.data();
                        console.log(`  매칭 ${index + 1}. ID: ${doc.id}, 이름: ${data.name}, 학년: ${data.grade}, 반: ${data.class}, 번호: ${data.number}`);
                    });
                }
                
                // 전체 샘플도 확인
                const allUsersQuery = window.query(
                    window.collection(window.db, 'students'),
                    window.limit(10)
                );
                const allUsersSnapshot = await window.getDocs(allUsersQuery);
                console.log('🔍 전체 students 샘플 (10개):');
                allUsersSnapshot.docs.forEach((doc, index) => {
                    const data = doc.data();
                    console.log(`  ${index + 1}. ID: ${doc.id}, 학교: ${data.school}, 학년: ${data.grade}, 반: ${data.class}, 역할: ${data.role}, 번호: ${data.number}`);
                });
            } catch (sampleError) {
                console.error('샘플 데이터 조회 오류:', sampleError);
            }
        }

        // users 컬렉션 조회가 실패한 경우 대안 방법 사용
        let actualTotalStudents = totalStudents;
        
        if (totalStudents === 0) {
            console.log('❌ students 컬렉션에서 학생 수 조회 실패, 대안 방법 사용...');
            
            // 대안 1: relationshipResults에서 해당 반의 고유 studentId 개수 확인
            const allClassResultsQuery = window.query(
                window.collection(window.db, 'relationshipResults')
            );
            const allClassResultsSnapshot = await window.getDocs(allClassResultsQuery);
            
            const uniqueStudentIds = new Set();
            allClassResultsSnapshot.docs.forEach(doc => {
                const data = doc.data();
                if (data.studentId && data.studentId.startsWith(studentIdPrefix)) {
                    uniqueStudentIds.add(data.studentId);
                }
            });
            
            actualTotalStudents = uniqueStudentIds.size;
            console.log(`🔍 relationshipResults에서 추정한 반 학생 수: ${actualTotalStudents}명`);
            console.log(`🔍 해당 반 학생 ID들:`, Array.from(uniqueStudentIds));
            
            // 여전히 0명이면 기본값 사용
            if (actualTotalStudents === 0) {
                console.log('⚠️ 추정 학생 수도 0명, 기본값 25명 사용');
                actualTotalStudents = 25; // 일반적인 학급 인원수
            }
        }

        // studentId 패턴을 사용해서 해당 반 학생들의 완료 상태 조회
        // studentId 형식: "한국초_5_1_5" → "학교_학년_반_번호"
        console.log('🔍 studentId 패턴으로 조회:', {
            studentIdPrefix: studentIdPrefix,
            targetMonth: targetMonth,
            note: 'school/grade/class/month 필드 대신 studentId 패턴 사용'
        });

        // relationshipResults 컬렉션에서 해당 월의 모든 결과 가져오기
        const allResultsQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('month', '==', targetMonth)
        );

        const allResultsSnapshot = await window.getDocs(allResultsQuery);
        
        // studentId로 필터링
        const matchingResults = [];
        allResultsSnapshot.docs.forEach(doc => {
            const data = doc.data();
            if (data.studentId && data.studentId.startsWith(studentIdPrefix)) {
                matchingResults.push(data);
            }
        });

        const completedCount = matchingResults.length;
        
        console.log('🔍 studentId 패턴 매칭 결과:', completedCount);
        console.log('🔍 매칭된 학생들:', matchingResults.map(r => r.studentId));

        // 완료한 학생들의 상세 정보 출력
        if (completedCount > 0) {
            console.log('🔍 완료한 학생들 상세:');
            matchingResults.forEach((data, index) => {
                console.log(`  ${index + 1}. 학생ID: ${data.studentId}, 월: ${data.month}, 테스트일: ${data.testDate?.toDate?.() || data.testDate}`);
            });
        }

        const result = {
            allCompleted: completedCount >= actualTotalStudents,
            completedCount: completedCount,
            totalCount: actualTotalStudents
        };

        console.log('🔍 최종 반 참여 상태:', result);

        return result;

    } catch (error) {
        console.error('반 참여 상태 확인 오류:', error);
        return { allCompleted: false, completedCount: 0, totalCount: 0 };
    }
}

// checkClassParticipationForMonth 함수를 전역으로 노출 (relationship-module.js에서 사용)
window.checkClassParticipationForMonth = checkClassParticipationForMonth;

// 교우관계지도 결과 보기 (학생용)
function viewRelationshipResultStudent(resultId) {
    // 학생 모드임을 명확히 설정
    if (window.AppState && window.AppState.currentUser) {
        window.AppState.currentUser.isTeacherViewingStudent = false;
    }
    
    // 🔧 검사기록에서 보고 있다는 것을 표시하기 위해 AppState 설정 (SCT, HTP와 동일)
    window.AppState = window.AppState || {};
    window.AppState.currentTestId = resultId;
    window.AppState.previousScreen = 'student-profile';
    
    console.log('🎓 학생 대시보드에서 교우관계지도 결과 보기:', resultId);
    
    // relationship-module.js의 결과 보기 함수 호출
    if (typeof window.showRelationshipResultById === 'function') {
        window.showRelationshipResultById(resultId);
    } else {
        alert('결과를 표시할 수 없습니다. 페이지를 새로고침 해주세요.');
    }
}

// 이름 수정 기능
function editUserName() {
    const displayElement = document.getElementById('user-name-display');
    const inputElement = document.getElementById('user-name-input');
    const editBtn = document.getElementById('edit-name-btn');
    const saveBtn = document.getElementById('save-name-btn');
    const cancelBtn = document.getElementById('cancel-name-btn');
    
    // 현재 이름을 입력 필드에 설정
    inputElement.value = displayElement.textContent;
    
    // 표시 전환
    displayElement.classList.add('hidden');
    inputElement.classList.remove('hidden');
    editBtn.classList.add('hidden');
    saveBtn.classList.remove('hidden');
    cancelBtn.classList.remove('hidden');
    
    // 입력 필드에 포커스
    inputElement.focus();
    inputElement.select();
}

function cancelEditName() {
    const displayElement = document.getElementById('user-name-display');
    const inputElement = document.getElementById('user-name-input');
    const editBtn = document.getElementById('edit-name-btn');
    const saveBtn = document.getElementById('save-name-btn');
    const cancelBtn = document.getElementById('cancel-name-btn');
    
    // 표시 전환
    displayElement.classList.remove('hidden');
    inputElement.classList.add('hidden');
    editBtn.classList.remove('hidden');
    saveBtn.classList.add('hidden');
    cancelBtn.classList.add('hidden');
}

async function saveUserName() {
    const displayElement = document.getElementById('user-name-display');
    const inputElement = document.getElementById('user-name-input');
    const editBtn = document.getElementById('edit-name-btn');
    const saveBtn = document.getElementById('save-name-btn');
    const cancelBtn = document.getElementById('cancel-name-btn');
    
    const newName = inputElement.value.trim();
    
    // 유효성 검사
    if (!newName) {
        alert('이름을 입력해주세요.');
        inputElement.focus();
        return;
    }
    
    if (newName.length > 10) {
        alert('이름은 10자 이내로 입력해주세요.');
        inputElement.focus();
        return;
    }
    
    try {
        // Firebase에서 현재 사용자 정보 업데이트
        if (!AppState.currentUser || !window.db) {
            throw new Error('사용자 정보 또는 데이터베이스 연결이 없습니다.');
        }
        
        // 현재 사용자 정보 로깅 (디버깅용)
        console.log('현재 사용자 정보:', {
            id: AppState.currentUser.id,
            school: AppState.currentUser.school,
            grade: AppState.currentUser.grade,
            class: AppState.currentUser.class,
            number: AppState.currentUser.number,
            studentNumber: AppState.currentUser.studentNumber,
            name: AppState.currentUser.name
        });
        
        let userDoc = null;
        
        // 방법 1: AppState.currentUser.id가 있는 경우 직접 문서 참조 (교사 대시보드 방식)
        if (AppState.currentUser.id) {
            try {
                console.log('방법 1: ID로 직접 문서 참조 시도:', AppState.currentUser.id);
                
                // users 컬렉션에서 직접 문서 참조
                const userRef = window.doc(window.db, "users", AppState.currentUser.id);
                const userSnapshot = await window.getDoc(userRef);
                
                if (userSnapshot.exists()) {
                    userDoc = userSnapshot;
                    console.log('방법 1 성공: ID로 사용자 찾음');
                    console.log('찾은 사용자 데이터:', userSnapshot.data());
                } else {
                    console.log('방법 1 실패: 해당 ID의 문서가 존재하지 않음');
                }
            } catch (error) {
                console.log('방법 1 실패:', error);
            }
        }
        
        // 방법 2: students 컬렉션에서도 확인 (교사 대시보드에서 사용하는 컬렉션)
        if (!userDoc && AppState.currentUser.id) {
            try {
                console.log('방법 2: students 컬렉션에서 ID로 직접 문서 참조 시도');
                
                const studentRef = window.doc(window.db, "students", AppState.currentUser.id);
                const studentSnapshot = await window.getDoc(studentRef);
                
                if (studentSnapshot.exists()) {
                    userDoc = studentSnapshot;
                    console.log('방법 2 성공: students 컬렉션에서 사용자 찾음');
                    console.log('찾은 사용자 데이터:', studentSnapshot.data());
                } else {
                    console.log('방법 2 실패: students 컬렉션에 해당 ID의 문서가 존재하지 않음');
                }
            } catch (error) {
                console.log('방법 2 실패:', error);
            }
        }
        
        // 방법 3: users 컬렉션에서 쿼리로 검색
        if (!userDoc) {
            try {
                console.log('방법 3: users 컬렉션에서 쿼리 검색 시도');
                
                const userQuery = window.query(
                    window.collection(window.db, 'users'),
                    window.where('school', '==', AppState.currentUser.school),
                    window.where('grade', '==', AppState.currentUser.grade),
                    window.where('class', '==', AppState.currentUser.class),
                    window.where('number', '==', AppState.currentUser.number)
                );
                
                const querySnapshot = await window.getDocs(userQuery);
                if (!querySnapshot.empty) {
                    userDoc = querySnapshot.docs[0];
                    console.log('방법 3 성공: users 컬렉션에서 쿼리로 사용자 찾음');
                    console.log('찾은 사용자 데이터:', querySnapshot.docs[0].data());
                }
            } catch (error) {
                console.log('방법 3 실패:', error);
            }
        }
        
        // 방법 4: students 컬렉션에서 쿼리로 검색
        if (!userDoc) {
            try {
                console.log('방법 4: students 컬렉션에서 쿼리 검색 시도');
                
                const studentQuery = window.query(
                    window.collection(window.db, 'students'),
                    window.where('school', '==', AppState.currentUser.school),
                    window.where('grade', '==', AppState.currentUser.grade),
                    window.where('class', '==', AppState.currentUser.class),
                    window.where('number', '==', AppState.currentUser.number)
                );
                
                const querySnapshot = await window.getDocs(studentQuery);
                if (!querySnapshot.empty) {
                    userDoc = querySnapshot.docs[0];
                    console.log('방법 4 성공: students 컬렉션에서 쿼리로 사용자 찾음');
                    console.log('찾은 사용자 데이터:', querySnapshot.docs[0].data());
                }
            } catch (error) {
                console.log('방법 4 실패:', error);
            }
        }
        
        // 방법 5: 모든 컬렉션에서 전체 검색 (최후의 방법)
        if (!userDoc) {
            console.log('방법 5: 전체 검색 시작');
            
            const collections = ['users', 'students'];
            for (const collectionName of collections) {
                if (userDoc) break;
                
                try {
                    console.log(`${collectionName} 컬렉션에서 전체 검색 시작`);
                    
                    const allQuery = window.query(
                        window.collection(window.db, collectionName),
                        window.where('school', '==', AppState.currentUser.school),
                        window.where('grade', '==', AppState.currentUser.grade),
                        window.where('class', '==', AppState.currentUser.class)
                    );
                    
                    const allSnapshot = await window.getDocs(allQuery);
                    console.log(`${collectionName} 컬렉션에서 해당 학급 전체 사용자 수: ${allSnapshot.docs.length}`);
                    
                    allSnapshot.forEach((doc, index) => {
                        const userData = doc.data();
                        console.log(`${collectionName} 사용자 ${index + 1}:`, userData);
                        
                        // 다양한 방식으로 매칭 시도
                        const isMatch = 
                            userData.number == AppState.currentUser.number ||
                            userData.studentNumber == AppState.currentUser.number ||
                            (userData.name === AppState.currentUser.name && userData.number == AppState.currentUser.number);
                        
                        if (isMatch && !userDoc) {
                            userDoc = doc;
                            console.log(`${collectionName} 전체 검색 성공: 매칭되는 사용자 찾음`, userData);
                        }
                    });
                } catch (error) {
                    console.log(`${collectionName} 전체 검색 실패:`, error);
                }
            }
        }
        
        if (!userDoc) {
            // 상세한 오류 정보 제공
            const errorMsg = `사용자 정보를 찾을 수 없습니다.\n현재 정보: ${AppState.currentUser.school} ${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반 ${AppState.currentUser.number}번\n관리자에게 문의해주세요.`;
            throw new Error(errorMsg);
        }
        
        // 사용자 문서 업데이트 (교사 대시보드 방식 사용)
        console.log('사용자 문서 업데이트 시도');
        await window.updateDoc(userDoc.ref, {
            name: newName
        });
        console.log('사용자 문서 업데이트 완료');
        
        // 관련 데이터 업데이트 (상담기록 등)
        try {
            console.log('🔗 관련 데이터 업데이트 시작 (이름 변경)');
            
            // 기존 데이터
            const oldData = {
                id: AppState.currentUser.id,
                school: AppState.currentUser.school,
                grade: AppState.currentUser.grade,
                class: AppState.currentUser.class,
                number: AppState.currentUser.number,
                name: AppState.currentUser.name
            };
            
            // 새 데이터 (이름만 변경)
            const newData = {
                id: AppState.currentUser.id,
                school: AppState.currentUser.school,
                grade: AppState.currentUser.grade,
                class: AppState.currentUser.class,
                number: AppState.currentUser.number,
                name: newName
            };
            
            // 상담기록 업데이트
            const counselingRef = window.collection(window.db, "counselingRecords");
            
            // 1. 학생 ID로 상담기록 찾기
            if (oldData.id) {
                const counselingQueryById = window.query(counselingRef,
                    window.where("studentId", "==", oldData.id)
                );
                const counselingSnapshot = await window.getDocs(counselingQueryById);
                
                const counselingBatch = window.writeBatch(window.db);
                counselingSnapshot.forEach(doc => {
                    counselingBatch.update(doc.ref, {
                        studentName: newName // 학생 이름 업데이트
                    });
                });
                
                if (counselingSnapshot.size > 0) {
                    await counselingBatch.commit();
                    console.log(`✅ 상담기록 ${counselingSnapshot.size}개 업데이트 완료`);
                }
            }
            
            // 2. 학교/학년/반/번호 조합으로 상담기록 찾기 (studentId가 없는 경우 대비)
            const counselingQueryByLocation = window.query(counselingRef,
                window.where("school", "==", oldData.school),
                window.where("grade", "==", oldData.grade),
                window.where("class", "==", oldData.class),
                window.where("studentNumber", "==", oldData.number)
            );
            const counselingLocationSnapshot = await window.getDocs(counselingQueryByLocation);
            
            if (counselingLocationSnapshot.size > 0) {
                const counselingBatch2 = window.writeBatch(window.db);
                counselingLocationSnapshot.forEach(doc => {
                    const docData = doc.data();
                    // studentId가 없거나 현재 학생과 다른 경우 업데이트
                    if (!docData.studentId || docData.studentId !== oldData.id) {
                        counselingBatch2.update(doc.ref, {
                            studentName: newName,
                            studentId: newData.id // studentId 재연결
                        });
                    }
                });
                await counselingBatch2.commit();
                console.log(`✅ 추가 상담기록 ${counselingLocationSnapshot.size}개 업데이트 완료`);
            }
            
            console.log('✅ 관련 데이터 업데이트 완료');
        } catch (relatedDataError) {
            console.error('관련 데이터 업데이트 오류:', relatedDataError);
            // 이름은 변경되었지만 관련 데이터 업데이트 실패 - 경고만 표시
            console.warn('⚠️ 상담기록 업데이트 실패, 하지만 이름은 변경됨');
        }
        
        // AppState 업데이트
        AppState.currentUser.name = newName;
        
        // localStorage도 업데이트 (첫 화면 새로고침을 위해)
        localStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
        console.log('localStorage 업데이트 완료');
        
        // 화면 업데이트
        displayElement.textContent = newName;
        
        // 다른 곳에 표시된 이름도 업데이트
        const profileStudentInfo = document.getElementById('profile-student-info');
        if (profileStudentInfo) {
            profileStudentInfo.textContent = `${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반 ${AppState.currentUser.number}번 ${newName}`;
        }
        
        // 첫 화면(대시보드)의 이름도 직접 업데이트
        const studentNameEl = document.getElementById('student-name');
        const dashboardGreetingEl = document.getElementById('dashboard-greeting');
        
        if (studentNameEl) {
            studentNameEl.textContent = newName;
            console.log('첫 화면 student-name 업데이트 완료');
        }
        
        if (dashboardGreetingEl) {
            if (typeof t === 'function') {
                const greetingText = t('dashboard.greeting', { name: newName });
                dashboardGreetingEl.textContent = greetingText;
            } else {
                dashboardGreetingEl.textContent = `안녕하세요, ${newName}님!`;
            }
            console.log('첫 화면 인사말 업데이트 완료');
        }
        
        // 표시 전환
        displayElement.classList.remove('hidden');
        inputElement.classList.add('hidden');
        editBtn.classList.remove('hidden');
        saveBtn.classList.add('hidden');
        cancelBtn.classList.add('hidden');
        
        // 성공 메시지
        alert('이름이 성공적으로 변경되었습니다.');
        
    } catch (error) {
        console.error('이름 변경 오류:', error);
        
        // Firebase 업데이트 실패 시 대안 제공
        const useLocalOnly = confirm(
            '서버 업데이트에 실패했습니다.\n' + 
            '현재 세션에서만 이름을 변경하시겠습니까?\n' +
            '(다시 로그인하면 원래 이름으로 돌아갑니다)\n\n' +
            '확인: 현재 세션에서만 변경\n' +
            '취소: 변경 취소'
        );
        
        if (useLocalOnly) {
            try {
                // AppState만 업데이트 (로컬 세션에서만 유효)
                AppState.currentUser.name = newName;
                
                // localStorage도 업데이트 (현재 세션용)
                localStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
                console.log('로컬 세션용 localStorage 업데이트 완료');
                
                // 화면 업데이트
                displayElement.textContent = newName;
                
                // 다른 곳에 표시된 이름도 업데이트
                const profileStudentInfo = document.getElementById('profile-student-info');
                if (profileStudentInfo) {
                    profileStudentInfo.textContent = `${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반 ${AppState.currentUser.number}번 ${newName}`;
                }
                
                // 첫 화면(대시보드)의 이름도 직접 업데이트
                const studentNameEl = document.getElementById('student-name');
                const dashboardGreetingEl = document.getElementById('dashboard-greeting');
                
                if (studentNameEl) {
                    studentNameEl.textContent = newName;
                    console.log('첫 화면 student-name 업데이트 완료 (로컬 세션)');
                }
                
                if (dashboardGreetingEl) {
                    if (typeof t === 'function') {
                        const greetingText = t('dashboard.greeting', { name: newName });
                        dashboardGreetingEl.textContent = greetingText;
                    } else {
                        dashboardGreetingEl.textContent = `안녕하세요, ${newName}님!`;
                    }
                    console.log('첫 화면 인사말 업데이트 완료 (로컬 세션)');
                }
                
                // 표시 전환
                displayElement.classList.remove('hidden');
                inputElement.classList.add('hidden');
                editBtn.classList.remove('hidden');
                saveBtn.classList.add('hidden');
                cancelBtn.classList.add('hidden');
                
                // 경고 메시지
                alert('이름이 현재 세션에서만 변경되었습니다.\n서버 업데이트는 실패했으므로 다시 로그인하면 원래 이름으로 돌아갑니다.');
                
            } catch (localError) {
                console.error('로컬 업데이트도 실패:', localError);
                alert('이름 변경에 완전히 실패했습니다: ' + localError.message);
            }
        } else {
            // 변경 취소 - 원래 상태로 복원
            cancelEditName();
        }
    }
}

// Enter 키로 저장, Escape 키로 취소
function setupNameEditKeyEvents() {
    const inputElement = document.getElementById('user-name-input');
    if (inputElement) {
        inputElement.addEventListener('keydown', function(event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                saveUserName();
            } else if (event.key === 'Escape') {
                event.preventDefault();
                cancelEditName();
            }
        });
    }
}

// 사용자 정보 로드 (설정 탭)
function loadUserInfo() {
    if (!AppState.currentUser) {
        console.error('사용자 정보가 없습니다.');
        return;
    }
    
    // 사용자 정보 표시
    const userSchoolElement = document.getElementById('user-school');
    const userGradeClassElement = document.getElementById('user-grade-class');
    const userNameDisplayElement = document.getElementById('user-name-display');
    
    if (userSchoolElement) {
        userSchoolElement.textContent = AppState.currentUser.school;
    }
    
    if (userGradeClassElement) {
        userGradeClassElement.textContent = `${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반`;
    }
    
    if (userNameDisplayElement) {
        userNameDisplayElement.textContent = AppState.currentUser.name;
    }
    
    // 활동 통계도 함께 로드
    loadActivityStats();
    
    // 키보드 이벤트 설정
    setupNameEditKeyEvents();
    
    console.log('사용자 정보 로드 완료:', {
        school: AppState.currentUser.school,
        grade: AppState.currentUser.grade,
        class: AppState.currentUser.class,
        name: AppState.currentUser.name
    });
}

// 전역 함수로 등록
window.setupProfileEvents = setupProfileEvents;
window.loadStudentProfile = loadStudentProfile;
window.loadEmotionHistory = loadEmotionHistory;
window.loadTestHistory = loadTestHistory;
window.loadRelationshipHistory = loadRelationshipHistory;
window.viewRelationshipResultStudent = viewRelationshipResultStudent;
window.loadBadgesCollection = loadBadgesCollection;
window.viewTestResult = viewTestResult;
window.updateStudentBadges = updateStudentBadges;
window.checkAllBadges = checkAllBadges;
window.forceRefreshEmotionData = forceRefreshEmotionData;
window.checkAndRefreshEmotionData = checkAndRefreshEmotionData;
window.addEmotionDiary = addEmotionDiary;
window.applyUserAvatar = applyUserAvatar; // 🔧 추가: 아바타 적용 함수 전역 등록
window.applyUserTheme = applyUserTheme; // 🔧 추가: 테마 적용 함수도 전역 등록
window.editUserName = editUserName; // 이름 수정 함수
window.saveUserName = saveUserName; // 이름 저장 함수
window.cancelEditName = cancelEditName; // 이름 수정 취소 함수
window.loadUserInfo = loadUserInfo; // 사용자 정보 로드 함수

// 🔧 디버깅용 수동 테스트 함수
window.testLoadRelationshipHistory = function() {
    console.log('🧪 수동 테스트: loadRelationshipHistory 호출');
    loadRelationshipHistory();
};

// 🔧 특정 학생의 교우관계지도 데이터 확인 함수
window.checkStudentRelationshipData = async function(studentNumber) {
    if (!window.db) {
        console.error('❌ Firebase가 초기화되지 않았습니다.');
        return;
    }
    
    const currentUser = AppState.currentUser;
    if (!currentUser) {
        console.error('❌ 현재 사용자 정보가 없습니다.');
        return;
    }
    
    const classNumber = currentUser.class || currentUser.className || '1';
    const studentId = `${currentUser.school}_${currentUser.grade}_${classNumber}_${studentNumber}`;
    
    console.log('🔍 특정 학생 교우관계지도 데이터 확인:', {
        studentNumber: studentNumber,
        studentId: studentId,
        school: currentUser.school,
        grade: currentUser.grade,
        class: classNumber
    });
    
    try {
        const query = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('studentId', '==', studentId)
        );
        
        const snapshot = await window.getDocs(query);
        
        console.log('🔍 검색 결과:', {
            isEmpty: snapshot.empty,
            size: snapshot.size,
            data: snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }))
        });
        
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error('❌ 데이터 조회 오류:', error);
    }
};

// 🔧 전체 학급의 교우관계지도 참여 현황 확인 함수
window.checkClassRelationshipParticipation = async function() {
    if (!window.db) {
        console.error('❌ Firebase가 초기화되지 않았습니다.');
        return;
    }
    
    const currentUser = AppState.currentUser;
    if (!currentUser) {
        console.error('❌ 현재 사용자 정보가 없습니다.');
        return;
    }
    
    console.log('🔍 학급 전체 교우관계지도 참여 현황 확인 시작');
    
    try {
        // 현재 월 계산
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        
        // 같은 반 전체 학생 수 확인
        const studentsQuery = window.query(
            window.collection(window.db, 'students'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', currentUser.grade),
            window.where('class', '==', currentUser.class)
        );
        
        const studentsSnapshot = await window.getDocs(studentsQuery);
        const totalStudents = studentsSnapshot.size;
        const studentsList = studentsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        // 현재 월 교우관계지도 완료 학생 확인
        const completedQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', currentUser.grade),
            window.where('class', '==', currentUser.class),
            window.where('month', '==', currentMonth)
        );
        
        const completedSnapshot = await window.getDocs(completedQuery);
        const completedCount = completedSnapshot.size;
        const completedList = completedSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        console.log('🔍 학급 참여 현황 상세:', {
            currentMonth: currentMonth,
            totalStudents: totalStudents,
            completedCount: completedCount,
            percentage: Math.round((completedCount / totalStudents) * 100),
            allCompleted: completedCount >= totalStudents,
            studentsList: studentsList,
            completedList: completedList,
            missingStudents: studentsList.filter(student => {
                const studentNumber = student.studentNumber || student.number;
                const expectedStudentId = `${currentUser.school}_${currentUser.grade}_${currentUser.class}_${studentNumber}`;
                return !completedList.some(completed => completed.studentId === expectedStudentId);
            })
        });
        
        return {
            currentMonth,
            totalStudents,
            completedCount,
            percentage: Math.round((completedCount / totalStudents) * 100),
            allCompleted: completedCount >= totalStudents,
            studentsList,
            completedList,
            missingStudents: studentsList.filter(student => {
                const studentNumber = student.studentNumber || student.number;
                const expectedStudentId = `${currentUser.school}_${currentUser.grade}_${currentUser.class}_${studentNumber}`;
                return !completedList.some(completed => completed.studentId === expectedStudentId);
            })
        };
        
    } catch (error) {
        console.error('❌ 학급 참여 현황 확인 오류:', error);
    }
};

// 학생 대시보드 업데이트 함수 (다국어 지원)
function updateStudentDashboard() {
    if (!AppState.currentUser) return;

    // 언어 설정 복원 (대시보드 진입 시)
    setTimeout(() => {
        const savedLanguage = localStorage.getItem('studentLanguage');
        if (savedLanguage && window.I18n && savedLanguage !== window.I18n.currentLanguage) {
            console.log('대시보드 업데이트 시 언어 설정 복원:', savedLanguage);
            window.I18n.changeLanguage(savedLanguage);
        }
    }, 100);

    const studentNameEl = document.getElementById('student-name');
    const studentInfoEl = document.getElementById('student-info');

    if (studentNameEl) {
        studentNameEl.textContent = AppState.currentUser.name || '학생';
    }

    if (studentInfoEl) {
        // 다국어 지원으로 학생 정보 표시
        if (typeof t === 'function') {
            const studentInfo = t('dashboard.studentInfo', {
                grade: AppState.currentUser.grade,
                class: AppState.currentUser.class,
                number: AppState.currentUser.number
            });
            studentInfoEl.textContent = studentInfo;
        } else {
            studentInfoEl.textContent = `${AppState.currentUser.grade}학년 ${AppState.currentUser.class}반 ${AppState.currentUser.number}번`;
        }
    }

    // 인사말 업데이트 (다국어 지원)
    const greetingElement = document.getElementById('dashboard-greeting');
    if (greetingElement && AppState.currentUser.name) {
        if (typeof t === 'function') {
            const greetingText = t('dashboard.greeting', { name: AppState.currentUser.name });
            greetingElement.textContent = greetingText;
        } else {
            // 다국어 시스템이 로드되지 않은 경우 기본 한국어 표시
            greetingElement.textContent = `안녕하세요, ${AppState.currentUser.name}님!`;
        }
    }

    // 현재 날짜 업데이트 (다국어 지원)
    updateCurrentDateWithI18n();

    // 만료된 상담 일정 정리 (백그라운드 작업)
    if (typeof cleanupExpiredCounseling === 'function') {
        setTimeout(() => {
            cleanupExpiredCounseling();
        }, 2000);
    }

    // 모듈 카드 클릭 이벤트 설정
    const moduleCards = document.querySelectorAll('.module-card');
    moduleCards.forEach(card => {
        const module = card.dataset.module;
        if (module) {
            card.addEventListener('click', function() {
                console.log('🔧 모듈 카드 클릭됨:', module);
                if (typeof openModule === 'function') {
                    console.log('🔧 openModule 함수 호출 시작:', module);
                    openModule(module);
                    console.log('🔧 openModule 함수 호출 완료:', module);
                } else {
                    console.error('🔧 openModule 함수를 찾을 수 없습니다');
                }
            });
        }
    });

    // 저장된 테마와 아바타가 있으면 적용
    if (AppState.currentUser && AppState.currentUser.theme) {
        applyUserTheme(AppState.currentUser.theme);
    }
    
    // 🔧 추가: 저장된 아바타도 적용
    if (AppState.currentUser && AppState.currentUser.avatar) {
        applyUserAvatar(AppState.currentUser.avatar);
    }
}

// 현재 날짜를 다국어로 업데이트하는 함수
function updateCurrentDateWithI18n() {
    const currentDateEl = document.getElementById('current-date');
    if (!currentDateEl) return;

    try {
        const today = new Date();
        
        if (typeof window.I18n !== 'undefined' && window.I18n.formatDate) {
            // 다국어 시스템이 있으면 해당 언어로 포맷
            const formattedDate = window.I18n.formatDate(today);
            currentDateEl.textContent = formattedDate;
        } else {
            // 폴백: 한국어 포맷
            const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
            const formattedDate = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일 ${dayNames[today.getDay()]}요일`;
            currentDateEl.textContent = formattedDate;
        }
    } catch (error) {
        console.error('날짜 포맷 오류:', error);
    }
}

// 전역 함수로 등록
window.updateStudentDashboard = updateStudentDashboard;

// 페이지 로드 시 언어 설정 복원
window.addEventListener('load', function() {
    // 학생 대시보드가 표시된 상태에서 저장된 언어 설정 확인
    const isDashboard = document.getElementById('student-dashboard') && 
                       !document.getElementById('student-dashboard').classList.contains('hidden');
    
    if (isDashboard && window.I18n) {
        setTimeout(() => {
            const savedLanguage = localStorage.getItem('studentLanguage');
            if (savedLanguage && savedLanguage !== 'ko' && window.I18n.currentLanguage !== savedLanguage) {
                console.log('대시보드 로드 시 언어 설정 복원:', savedLanguage);
                window.I18n.changeLanguage(savedLanguage);
            }
        }, 300);
    }
});

// 문서 로드 완료 시 초기화
document.addEventListener('DOMContentLoaded', function() {
    console.log("student-dashboard.js 로드 완료");

    // 프로필 이벤트 설정
    setTimeout(() => {
        setupProfileEvents();
        // 로그아웃 버튼도 함께 설정
        setupLogoutButton();
    }, 1000);
});

// 감정 기록 완료 후 호출될 함수 - 수정된 버전
function onEmotionRecorded() {
    console.log("감정 기록 완료 이벤트 수신");

    // 세션 스토리지에 플래그 설정
    sessionStorage.setItem('emotionJustRecorded', 'true');
    sessionStorage.setItem('emotionUpdateTime', Date.now().toString());

    // 감정 데이터 새로고침 플래그 설정
    window.emotionDataNeedsRefresh = true;

    // 현재 프로필 화면이 활성화되어 있고 감정 기록 탭이 선택되어 있으면 즉시 새로고침
    const currentScreen = document.querySelector('.screen:not(.hidden)');
    const isProfileScreen = currentScreen && currentScreen.id === 'student-profile';
    const emotionTab = document.querySelector('#student-profile .tab-btn[data-tab="emotion-history"]');
    const isEmotionTabActive = emotionTab && emotionTab.classList.contains('active');

    if (isProfileScreen && isEmotionTabActive) {
        console.log("프로필 화면의 감정 탭에서 즉시 새로고침 실행");
        // 먼저 로딩 표시
        const emotionHistoryTab = document.getElementById('emotion-history');
        if (emotionHistoryTab) {
            emotionHistoryTab.innerHTML = '<p class="loading-text"><i class="bx bx-loader bx-spin"></i> 새로운 감정 기록을 불러오는 중...</p>';
        }

        // 3초 대기 후 새로고침 (Firestore 동기화 충분히 대기)
        setTimeout(() => {
            window.emotionDataNeedsRefresh = true; // 플래그 확실히 설정
            loadEmotionHistory();
        }, 3000);
    } else {
        console.log("프로필 화면이 아니므로 플래그만 설정");
    }
}

// 전역 함수로 등록
window.onEmotionRecorded = onEmotionRecorded;

// 모듈에서 돌아올 때 호출될 함수
function refreshProfileDataIfNeeded() {
    if (window.emotionDataNeedsRefresh) {
        console.log("모듈에서 돌아온 후 감정 데이터 새로고침");
        window.emotionDataNeedsRefresh = false;

        // 현재 활성화된 탭 확인
        const activeTab = document.querySelector('#student-profile .tab-btn.active');
        if (activeTab && activeTab.dataset.tab === 'emotion-history') {
            loadEmotionHistory();
        }
    }
}

// 전역 함수로 등록
window.refreshProfileDataIfNeeded = refreshProfileDataIfNeeded;

// 도우미 함수들
function formatDate(dateString) {
    const date = new Date(dateString);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekDays = ['일', '월', '화', '수', '목', '금', '토'];
    const weekDay = weekDays[date.getDay()];

    return `${month}월 ${day}일 (${weekDay})`;
}

function getCurrentDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getEmotionIcon(emotion) {
    const icons = {
        // 기존 9개 감정
        '행복해': '😊',
        '편안해': '😌',
        '기대돼': '😃',
        '지루해': '😑',
        '궁금해': '🤔',
        '피곤해': '😴',
        '슬퍼': '😢',
        '화가 나': '😠',
        '걱정돼': '😰',
        
        // 새로운 3개 감정 (5-6학년용)
        '뿌듯해': '😎',
        '고민돼': '🤷‍♀️',
        '외로워': '😔'
    };
    return icons[emotion] || '😐';
}

function getEmotionColor(emotion) {
    const colors = {
        // 기존 9개 감정 색상
        '행복해': '#FFD700',      // 노란색 (emotion-module.js와 동일)
        '편안해': '#90EE90',      // 연한 초록색
        '기대돼': '#FF69B4',      // 분홍색
        '지루해': '#808080',      // 회색
        '궁금해': '#9370DB',      // 보라색
        '피곤해': '#FFA07A',      // 연한 주황색
        '슬퍼': '#4682B4',        // 파란색
        '화가 나': '#DC143C',     // 빨간색
        '걱정돼': '#708090',      // 청회색
        
        // 새로운 3개 감정 색상 (5-6학년용)
        '뿌듯해': '#FF8C00',      // 진한 주황색 (성취감)
        '고민돼': '#DDA0DD',      // 연한 보라색 (고민)
        '외로워': '#B0C4DE'       // 연한 파란색 (외로움)
    };
    return colors[emotion] || '#999';
}

function getTranslatedEmotion(emotion) {
    // 1. 현재 언어가 한국어인 경우 원본 반환
    if (!window.I18n || window.I18n.getCurrentLanguage() === 'ko') {
        return emotion;
    }
    
    // 2. 다국어 시스템이 있는 경우 번역 시도
    if (typeof window.translateEmotion === 'function') {
        const translated = window.translateEmotion(emotion);
        // 번역이 성공했고 키값이 아닌 경우 반환
        if (translated && translated !== emotion && !translated.startsWith('emotion.emotions.') && !translated.startsWith('profile.emotionHistory.emotions.')) {
            return translated;
        }
    }
    
    // 3. t 함수로 번역 시도 (기존 경로)
    if (window.t) {
        const translatedEmotion = window.t(`profile.emotionHistory.emotions.${emotion}`);
        if (translatedEmotion !== `profile.emotionHistory.emotions.${emotion}`) {
            return translatedEmotion;
        }
        
        // 새로운 경로 시도
        const translatedEmotion2 = window.t(`emotion.emotions.${emotion}`);
        if (translatedEmotion2 !== `emotion.emotions.${emotion}`) {
            return translatedEmotion2;
        }
    }
    
    // 4. 모든 번역이 실패한 경우 원본 한국어 반환
    return emotion;
}

// 전역 함수로 도우미 함수들도 등록
window.formatDate = formatDate;
window.getCurrentDate = getCurrentDate;
window.getEmotionIcon = getEmotionIcon;
window.getEmotionColor = getEmotionColor;
window.getTranslatedEmotion = getTranslatedEmotion;

/**
 * 학생 로그아웃 처리 함수
 */
function handleStudentLogout() {
    console.log('로그아웃 버튼 클릭됨');
    
    const confirmMessage = window.t ? window.t('dashboard.logoutConfirm') : '정말 로그아웃하시겠습니까?';
    if (confirm(confirmMessage)) {
        try {
            console.log('로그아웃 처리 시작');
            
            // 로컬 스토리지에서 사용자 정보 제거
            localStorage.removeItem('currentUser');
            localStorage.removeItem('userType');
            
            // 🆕 세션 정리 (app.js의 clearSession 함수 사용)
            if (typeof window.clearSession === 'function') {
                window.clearSession();
                console.log('🧹 세션 정리 완료');
            }
            
            // 세션 스토리지 정리
            sessionStorage.clear();
            
            // 학생용 AI 인사이트 캐시 정리 (로그아웃 시 사용자별 캐시 삭제)
            try {
                clearStudentInsightsCache();
                console.log('학생 AI 인사이트 캐시 정리 완료');
            } catch (error) {
                console.error('학생 AI 인사이트 캐시 정리 오류:', error);
            }
            
            // 🆕 검사 기록 캐시 정리 (로그아웃 시)
            try {
                window.forceReloadTestHistory = true;
                
                // 검사 기록 컨테이너 초기화
                const testHistoryContainer = document.getElementById('test-history');
                if (testHistoryContainer) {
                    testHistoryContainer.innerHTML = '';
                }
                
                const relationshipHistoryContainer = document.getElementById('relationship-history');
                if (relationshipHistoryContainer) {
                    relationshipHistoryContainer.innerHTML = '';
                }
                
                console.log('🗑️ 검사 기록 캐시 정리 완료 (로그아웃)');
            } catch (error) {
                console.error('❌ 검사 기록 캐시 정리 오류:', error);
            }
            
            // 성공 메시지 (다국어 시스템 초기화 전에 표시)
            const successMessage = window.t ? window.t('dashboard.logoutSuccess') : '로그아웃되었습니다.';
            if (typeof window.showAlert === 'function') {
                window.showAlert(successMessage);
            } else {
                alert(successMessage);
            }
            
            // AppState 초기화
            if (window.AppState) {
                window.AppState.currentUser = null;
                window.AppState.userType = null;
            }
            
            // 다국어 시스템 상태 초기화
            if (window.I18n) {
                console.log('다국어 시스템 상태 초기화 시작');
                
                // 언어를 한국어로 리셋
                window.I18n.currentLanguage = 'ko';
                
                // 저장된 언어 설정 제거
                localStorage.removeItem('studentLanguage');
                
                // 언어 선택기 리셋
                const languageSelector = document.getElementById('language-selector');
                if (languageSelector) {
                    languageSelector.value = 'ko';
                }
                
                console.log('다국어 시스템 상태 초기화 완료');
            }
            
            console.log('사용자 데이터 정리 완료');
            
            // 로그인 화면으로 이동
            if (typeof window.showScreen === 'function') {
                window.showScreen('login-screen');
                console.log('로그인 화면으로 이동');
            } else {
                // showScreen 함수가 없으면 페이지 새로고침
                console.log('showScreen 함수를 찾을 수 없어 페이지 새로고침');
                window.location.reload();
            }
            
            console.log('학생 로그아웃 완료');
        } catch (error) {
            console.error('로그아웃 중 오류 발생:', error);
            const errorMessage = window.t ? window.t('dashboard.logoutError') : '로그아웃 중 오류가 발생했습니다.';
            if (typeof window.showAlert === 'function') {
                window.showAlert(errorMessage);
            } else {
                alert(errorMessage);
            }
        }
    }
}

// 로그아웃 버튼 이벤트 설정 함수
function setupLogoutButton() {
    // 대시보드의 로그아웃 버튼 설정
    const dashboardLogoutBtn = document.getElementById('student-dashboard-logout-btn');
    if (dashboardLogoutBtn) {
        dashboardLogoutBtn.removeEventListener('click', handleStudentLogout);
        dashboardLogoutBtn.addEventListener('click', handleStudentLogout);
        console.log('대시보드 로그아웃 버튼 이벤트 리스너 설정 완료');
    }

    // 프로필의 로그아웃 버튼 설정
    const profileLogoutBtn = document.getElementById('student-profile-logout-btn');
    if (profileLogoutBtn) {
        profileLogoutBtn.removeEventListener('click', handleStudentLogout);
        profileLogoutBtn.addEventListener('click', handleStudentLogout);
        console.log('프로필 로그아웃 버튼 이벤트 리스너 설정 완료');
    }

    if (!dashboardLogoutBtn && !profileLogoutBtn) {
        console.warn('로그아웃 버튼들을 찾을 수 없습니다.');
        
        // DOM이 아직 준비되지 않았을 수 있으므로 재시도
        setTimeout(() => {
            const retryDashboardBtn = document.getElementById('student-dashboard-logout-btn');
            const retryProfileBtn = document.getElementById('student-profile-logout-btn');
            
            if (retryDashboardBtn) {
                retryDashboardBtn.removeEventListener('click', handleStudentLogout);
                retryDashboardBtn.addEventListener('click', handleStudentLogout);
                console.log('대시보드 로그아웃 버튼 이벤트 리스너 재시도 성공');
            }
            
            if (retryProfileBtn) {
                retryProfileBtn.removeEventListener('click', handleStudentLogout);
                retryProfileBtn.addEventListener('click', handleStudentLogout);
                console.log('프로필 로그아웃 버튼 이벤트 리스너 재시도 성공');
            }
        }, 500);
        
        return false;
    }
    
    return true;
}

// 전역 함수로 즉시 등록
window.handleStudentLogout = handleStudentLogout;
window.setupLogoutButton = setupLogoutButton;

// 학생용 AI 인사이트 캐시 관련 함수들을 전역으로 등록
window.clearStudentInsightsCache = clearStudentInsightsCache;
window.getStudentInsightsCacheStats = getStudentInsightsCacheStats;
window.processMarkdownToHtml = processMarkdownToHtml;

// 즉시 실행하여 함수가 사용 가능하도록 함
if (typeof window !== 'undefined') {
    window.handleStudentLogout = handleStudentLogout;
    window.setupLogoutButton = setupLogoutButton;
    window.clearStudentInsightsCache = clearStudentInsightsCache;
    window.getStudentInsightsCacheStats = getStudentInsightsCacheStats;
    window.processMarkdownToHtml = processMarkdownToHtml;
}

console.log("student-dashboard.js 전체 로드 완료");