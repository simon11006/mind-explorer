/**
 * 마음탐험대 - 교우관계지도 모듈 (학생용)
 * 파일: relationship-module.js
 * 
 * 주요 기능:
 * - 사회측정법 기반 주제별 친구 선택 검사 (6개 주제)
 * - 관계 스타일 진단 (5가지 캐릭터 타입)
 * - 성격돋보기 연동 친구 추천 시스템
 * - AI 기반 개인 맞춤 분석 및 조언
 * - 월별 검사 관리 시스템
 */

// 교우관계지도 모듈 전역 상태 관리
const RelationshipModule = {
    currentStep: 'intro',
    questionIndex: 0,
    answers: {},
    classmates: [],
    currentUser: null,
    testMonth: null,
    isCompleted: false,
    lastResult: null,
    personalityResult: null
};

// 주제별 친구 선택 문항 정의 (사회측정법 기반)
const RELATIONSHIP_QUESTIONS = [
    {
        id: 'study',
        title: '공부할 때 도움이 되는 친구',
        description: '숙제나 공부를 할 때 도움을 주거나 설명을 잘 해주는 친구를 선택해주세요. (최대 2명)',
        instruction: '공부할 때 도움이 되고 함께 하면 좋을 친구들을 골라보세요!',
        maxSelections: 2,
        icon: '📚',
        category: 'academic'
    },
    {
        id: 'play', 
        title: '재미있게 놀 수 있는 친구',
        description: '쉬는 시간이나 방과 후에 재미있는 놀이나 게임을 함께 할 수 있는 친구를 선택해주세요. (최대 3명)',
        instruction: '놀 때 재미있고 즐거운 시간을 보낼 수 있는 친구들을 골라보세요!',
        maxSelections: 3,
        icon: '🎮',
        category: 'social'
    },
    {
        id: 'support',
        title: '믿을 수 있고 도움을 주는 친구', 
        description: '어려운 일이 있을 때 나를 도와주거나 위로해주는 친구를 선택해주세요. (최대 2명)',
        instruction: '믿을 만하고 언제든 도움을 받을 수 있는 친구들을 골라보세요!',
        maxSelections: 2,
        icon: '💪',
        category: 'support'
    },
    {
        id: 'leader',
        title: '리더십이 있는 친구',
        description: '리더십이 있고 우리 반을 잘 이끌어갈 수 있는 친구를 선택해주세요. (최대 2명)',
        instruction: '리더십이 있고 반을 잘 이끌어갈 수 있는 친구를 골라보세요!',
        maxSelections: 2,
        icon: '👑',
        category: 'leadership'
    },
    {
        id: 'trust',
        title: '비밀을 털어놓고 싶은 친구',
        description: '개인적인 이야기나 비밀을 털어놓고 싶은 친구 2명을 선택해주세요',
        instruction: '마음을 편하게 털어놓을 수 있는 믿음직한 친구들을 골라보세요!',
        maxSelections: 2,
        icon: '🤝',
        category: 'intimacy'
    },
    {
        id: 'avoid',
        title: '함께 하기 어려운 친구',
        description: '함께 활동하기 어렵다고 생각하는 친구가 있다면 선택해주세요 (선택하지 않아도 됩니다)',
        instruction: '솔직하게 답해주세요. 이 정보는 선생님이 더 좋은 학급 환경을 만드는 데 도움이 됩니다.',
        maxSelections: 2,
        icon: '😔',
        category: 'negative',
        optional: false
    }
];


/**
 * 교우관계지도 모듈 초기화
 */
function initRelationshipModule() {
    
    // 현재 사용자 정보 설정
    RelationshipModule.currentUser = window.AppState?.currentUser || JSON.parse(localStorage.getItem('currentUser') || '{}');
    RelationshipModule.testMonth = getCurrentMonth();
    
    
    // 이벤트 리스너 설정
    setupRelationshipEventListeners();
    
    // 네비게이션 버튼 이벤트 설정
    setupNavigationButtons();
    
    // 직접적인 버튼 설정 (추가 보장)
    setTimeout(() => {
        const startBtn = document.getElementById('start-relationship-test');
        if (startBtn) {
            startBtn.onclick = async () => {
                console.log('🎉🎉🎉 직접 onclick으로 버튼 클릭됨!');
                try {
                    await startRelationshipTest();
                } catch (error) {
                    console.error('❌ 검사 시작 오류:', error);
                    alert('검사를 시작할 수 없습니다. 다시 시도해주세요.');
                }
            };
            console.log('🔧🔧🔧 직접 onclick 설정 완료');
        } else {
            console.error('🔧🔧🔧 직접 설정에서도 버튼을 찾을 수 없음');
        }
    }, 1000);
    
    // 학급 친구 목록 로드 (사용자가 로그인된 경우에만)
    if (RelationshipModule.currentUser && Object.keys(RelationshipModule.currentUser).length > 0) {
        loadClassmates();
    }
    // 로그인 전에는 친구 목록을 로드하지 않음 (정상 동작)
    
    // 추가적인 버튼 설정 (안전장치)
    setTimeout(() => {
        console.log('🔧🔧🔧 안전장치 타이머 실행됨');
        const startBtn = document.getElementById('start-relationship-test');
        console.log('🔧🔧🔧 안전장치에서 버튼 찾기:', startBtn);
        console.log('🔧🔧🔧 버튼 리스너 속성:', startBtn ? startBtn.hasAttribute('data-listener-added') : 'null');
        
        if (startBtn && !startBtn.hasAttribute('data-listener-added')) {
            console.log('🔧🔧🔧 추가 안전장치: 시작 버튼 재설정');
            console.log('🔧🔧🔧 setupRelationshipEventListeners 함수 존재 여부:', typeof setupRelationshipEventListeners);
            try {
                setupRelationshipEventListeners();
            } catch (error) {
                console.error('🔧🔧🔧 setupRelationshipEventListeners 호출 오류:', error);
            }
        } else if (startBtn) {
            console.log('🔧🔧🔧 버튼 이미 설정됨, 재설정 강제 실행');
            console.log('🔧🔧🔧 setupRelationshipEventListeners 함수 존재 여부:', typeof setupRelationshipEventListeners);
            try {
                setupRelationshipEventListeners();
            } catch (error) {
                console.error('🔧🔧🔧 setupRelationshipEventListeners 호출 오류:', error);
            }
        } else {
            console.log('🔧🔧🔧 안전장치에서도 버튼을 찾을 수 없음');
        }
    }, 2000);
    
    // 추가 안전장치 - 더 늦게도 시도
    setTimeout(() => {
        console.log('🔧🔧🔧 최종 안전장치 실행');
        console.log('🔧🔧🔧 최종 setupRelationshipEventListeners 함수 존재 여부:', typeof setupRelationshipEventListeners);
        try {
            setupRelationshipEventListeners();
        } catch (error) {
            console.error('🔧🔧🔧 최종 setupRelationshipEventListeners 호출 오류:', error);
        }
    }, 5000);
    
    console.log('교우관계지도 모듈 초기화 완료');
}

/**
 * 이벤트 리스너 설정
 */
function setupRelationshipEventListeners() {
    console.log('🔧🔧🔧 교우관계지도 이벤트 리스너 설정 시작');
    
    // 더 강력한 버튼 설정
    const setupStartButton = () => {
        console.log('🔧🔧🔧 setupStartButton 함수 실행됨');
        const startBtn = document.getElementById('start-relationship-test');
        console.log('🔧🔧🔧 버튼 찾기 시도, 결과:', startBtn);
        console.log('🔧🔧🔧 현재 relationship-intro 요소:', document.getElementById('relationship-intro'));
        console.log('🔧🔧🔧 현재 relationship-module 요소:', document.getElementById('relationship-module'));
        
        if (startBtn) {
            console.log('🔧🔧🔧 시작 버튼 찾음!');
            console.log('🔧🔧🔧 버튼 이미 리스너 있는지 확인:', startBtn.hasAttribute('data-listener-added'));
            console.log('🔧🔧🔧 버튼 현재 텍스트:', startBtn.textContent);
            console.log('🔧🔧🔧 버튼 비활성화 상태:', startBtn.disabled);
            
            // 강제로 기존 속성 제거
            startBtn.removeAttribute('data-listener-added');
            
            // 새로운 이벤트 리스너 추가
            const handleClick = async (event) => {
                event.preventDefault();
                event.stopPropagation();
                console.log('🎉🎉🎉 교우관계지도 시작 버튼 클릭됨!!!');
                
                try {
                    console.log('🎉 startRelationshipTest 함수 호출 시작');
                    await startRelationshipTest();
                    console.log('🎉 startRelationshipTest 함수 호출 완료');
                } catch (error) {
                    console.error('❌ 검사 시작 중 오류:', error);
                    alert('검사를 시작할 수 없습니다. 다시 시도해주세요.');
                }
            };
            
            // 이벤트 리스너 완전히 새로 추가
            const allEvents = ['click', 'touchstart', 'mousedown'];
            allEvents.forEach(eventType => {
                startBtn.removeEventListener(eventType, handleClick);
                startBtn.addEventListener(eventType, handleClick);
                console.log(`🔧🔧🔧 ${eventType} 이벤트 리스너 추가됨`);
            });
            
            startBtn.setAttribute('data-listener-added', 'true');
            
            console.log('🔧🔧🔧 시작 버튼 이벤트 리스너 설정 완료!');
            
            // 직접 클릭 테스트도 가능하도록
            window.testRelationshipButton = () => {
                console.log('🧪 테스트 버튼 클릭 실행');
                handleClick({preventDefault: () => {}, stopPropagation: () => {}});
            };
            
            // 추가 테스트: 직접 onclick도 설정
            startBtn.onclick = handleClick;
            console.log('🔧🔧🔧 onclick 이벤트도 설정됨');
            
        } else {
            console.error('❌❌❌ 시작 버튼을 찾을 수 없습니다');
            console.log('🔧🔧🔧 현재 DOM에서 찾을 수 있는 모든 버튼들:');
            const allButtons = document.querySelectorAll('button');
            allButtons.forEach((btn, index) => {
                console.log(`🔧 버튼 ${index}:`, btn.id, btn.textContent, btn);
            });
            
            // relationship-intro 내부의 모든 요소 확인
            const relationshipIntro = document.getElementById('relationship-intro');
            if (relationshipIntro) {
                console.log('🔧🔧🔧 relationship-intro 내부 HTML:', relationshipIntro.innerHTML);
            }
        }
    };
    
    // 즉시 실행
    console.log('🔧🔧🔧 즉시 실행');
    setupStartButton();
    
    // 여러 번 재시도
    console.log('🔧🔧🔧 지연 실행 스케줄링');
    setTimeout(() => {
        console.log('🔧🔧🔧 500ms 후 재시도');
        setupStartButton();
    }, 500);
    setTimeout(() => {
        console.log('🔧🔧🔧 1000ms 후 재시도');
        setupStartButton();
    }, 1000);
    setTimeout(() => {
        console.log('🔧🔧🔧 2000ms 후 재시도');
        setupStartButton();
    }, 2000);
    setTimeout(() => {
        console.log('🔧🔧🔧 5000ms 후 최종 재시도');
        setupStartButton();
    }, 5000);
    
    // 뒤로가기 버튼 (결과 화면에서 동적으로 추가될 수도 있음)
    const setupBackButton = () => {
        const backBtn = document.getElementById('relationship-back-btn');
        if (backBtn && !backBtn.hasAttribute('data-listener-added')) {
            console.log('🔧 뒤로가기 버튼 찾음, 이벤트 리스너 추가');
            backBtn.addEventListener('click', async () => {
                console.log('🔧 교우관계지도 뒤로가기 버튼 클릭됨');
                
                // URL 파라미터에서 testId 확인 (검사기록 보기인 경우)
                const urlParams = new URLSearchParams(window.location.search);
                const testId = urlParams.get('testId');
                
                if (testId) {
                    console.log('✅ 검사기록 보기 상황 - 검사기록 탭으로 이동');
                    
                    // 학생 프로필로 돌아가기
                    window.AppState.currentTestId = null;
                    showScreen('student-profile');
                    
                    // 검사기록 탭 활성화
                    setTimeout(() => {
                        const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
                        if (testHistoryTab) {
                            testHistoryTab.click();
                            console.log('✅ 검사기록 탭 활성화 완료');
                        }
                    }, 100);
                    return;
                }
                
                // 일반적인 검사 중단의 경우
                console.log('❓ 일반 검사 진행 중 - 확인 창 표시');
                
                // 경고 확인 창 표시
                const userConfirmed = confirm(
                    "⚠️ 교우관계지도 검사를 중단하시겠습니까?\n\n" +
                    "• 지금까지 선택한 친구들의 기록이 모두 사라집니다.\n" +
                    "• 다시 시작하려면 처음부터 다시 진행해야 합니다.\n\n" +
                    "정말로 대시보드로 돌아가시겠습니까?"
                );
                
                if (!userConfirmed) {
                    console.log('🔧 사용자가 대시보드 이동을 취소함');
                    return;
                }
                
                console.log('🔧 사용자가 대시보드 이동을 확인함');
                
                // 모듈 상태 초기화
                resetRelationshipModuleState();
                // 학생 대시보드로 돌아가기
                document.getElementById('relationship-module').classList.add('hidden');
                document.getElementById('student-dashboard').classList.remove('hidden');
                document.getElementById('student-dashboard').style.display = 'block';
                window.AppState.currentScreen = 'student-dashboard';
            });
            backBtn.setAttribute('data-listener-added', 'true');
        }
    };
    
    setupBackButton();
    // 결과 화면에서 버튼이 동적으로 추가될 때를 대비
    setTimeout(setupBackButton, 500);
    
    // 다음/이전 버튼
    const nextBtn = document.getElementById('next-relationship-question');
    const prevBtn = document.getElementById('prev-relationship-question');
    
    console.log('🔧 다음 버튼 찾기:', nextBtn);
    console.log('🔧 이전 버튼 찾기:', prevBtn);
    
    if (nextBtn) {
        nextBtn.addEventListener('click', nextQuestion);
        console.log('🔧 다음 버튼 이벤트 설정 완료');
    } else {
        console.warn('⚠️ 다음 버튼을 찾을 수 없습니다');
    }
    
    if (prevBtn) {
        prevBtn.addEventListener('click', prevQuestion);
        console.log('🔧 이전 버튼 이벤트 설정 완료');
    } else {
        console.warn('⚠️ 이전 버튼을 찾을 수 없습니다');
    }
    
    // 대시보드로 돌아가기 버튼
    const dashboardBtn = document.getElementById('relationship-question-back-btn');
    console.log('🔧 대시보드 버튼 찾기:', dashboardBtn);
    
    if (dashboardBtn) {
        dashboardBtn.addEventListener('click', goBackToDashboard);
        console.log('🔧 대시보드 버튼 이벤트 설정 완료');
    } else {
        console.warn('⚠️ 대시보드 버튼을 찾을 수 없습니다');
    }
    
    // 검사 완료 버튼
    const completeBtn = document.getElementById('complete-relationship-test');
    if (completeBtn) {
        completeBtn.addEventListener('click', completeRelationshipTest);
    }
    
    // 결과 보기 버튼
    const showResultBtn = document.getElementById('show-relationship-result');
    if (showResultBtn) {
        showResultBtn.addEventListener('click', showRelationshipResult);
    }
}

/**
 * 네비게이션 버튼 이벤트 설정 (매번 강제 실행)
 */
function setupNavigationButtons() {
    console.log('🔧 네비게이션 버튼 이벤트 재설정 시작');
    
    // 다음/이전 버튼
    const nextBtn = document.getElementById('next-relationship-question');
    const prevBtn = document.getElementById('prev-relationship-question');
    
    console.log('🔧 다음 버튼 찾기:', nextBtn);
    console.log('🔧 이전 버튼 찾기:', prevBtn);
    
    if (nextBtn) {
        // 기존 이벤트 제거 후 재설정
        nextBtn.removeEventListener('click', nextQuestion);
        nextBtn.addEventListener('click', nextQuestion);
        console.log('🔧 다음 버튼 이벤트 재설정 완료');
    } else {
        console.warn('⚠️ 다음 버튼을 찾을 수 없습니다');
    }
    
    if (prevBtn) {
        // 기존 이벤트 제거 후 재설정
        prevBtn.removeEventListener('click', prevQuestion);
        prevBtn.addEventListener('click', prevQuestion);
        // 직접 onclick도 설정 (추가 보장)
        prevBtn.onclick = prevQuestion;
        console.log('🔧 이전 버튼 이벤트 재설정 완료 (addEventListener + onclick)');
    } else {
        console.warn('⚠️ 이전 버튼을 찾을 수 없습니다');
    }
    
    // 대시보드로 돌아가기 버튼
    const dashboardBtn = document.getElementById('relationship-question-back-btn');
    console.log('🔧 대시보드 버튼 찾기:', dashboardBtn);
    
    if (dashboardBtn) {
        // 기존 이벤트 제거 후 재설정
        dashboardBtn.removeEventListener('click', goBackToDashboard);
        dashboardBtn.addEventListener('click', goBackToDashboard);
        console.log('🔧 대시보드 버튼 이벤트 재설정 완료');
    } else {
        console.warn('⚠️ 대시보드 버튼을 찾을 수 없습니다');
    }
}

/**
 * 학급 친구 목록 로드
 */
async function loadClassmates() {
    try {
        const currentUser = RelationshipModule.currentUser;
        console.log('🔍 현재 사용자 정보:', currentUser);
        
        if (!currentUser || !currentUser.school || !currentUser.grade || !currentUser.class) {
            console.warn('⚠️ 학생 정보가 불완전합니다. 사용자가 로그인하지 않았거나 정보가 누락되었습니다.');
            RelationshipModule.classmates = [];
            return;
        }
        
        const currentUserNumber = currentUser.studentNumber || currentUser.number;
        console.log(`🔍 현재 사용자 번호: ${currentUserNumber}`);
        
        if (!currentUserNumber) {
            console.warn('⚠️ 현재 사용자의 학번이 없습니다:', currentUser);
            RelationshipModule.classmates = [];
            return;
        }
        console.log(`🔍 같은 반 학생 검색 조건: 학교=${currentUser.school}, 학년=${currentUser.grade}, 반=${currentUser.class}`);
        
        // Firebase에서 같은 반 학생들 조회
        const studentsQuery = window.query(
            window.collection(window.db, 'students'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', currentUser.grade),
            window.where('class', '==', currentUser.class)
        );
        
        console.log('🔍 Firebase 쿼리 실행 중...');
        const snapshot = await window.getDocs(studentsQuery);
        console.log(`🔍 Firebase에서 조회된 학생 수: ${snapshot.size}명`);
        
        // 만약 학생이 조회되지 않으면 다른 방법으로 시도
        if (snapshot.size === 0) {
            console.log('🔍 학생이 조회되지 않음. 다른 방법으로 시도...');
            
            // 1. students 컬렉션 전체 조회해서 확인
            const allStudentsSnapshot = await window.getDocs(window.collection(window.db, 'students'));
            console.log(`🔍 전체 학생 수: ${allStudentsSnapshot.size}명`);
            
            if (allStudentsSnapshot.size > 0) {
                console.log('🔍 전체 학생 목록 중 일부:');
                let count = 0;
                allStudentsSnapshot.forEach(doc => {
                    if (count < 5) {  // 처음 5명만 로그
                        const data = doc.data();
                        console.log(`🔍 학생 예시: 학교=${data.school}, 학년=${data.grade}, 반=${data.class}, 번호=${data.studentNumber}, 이름=${data.name}`);
                        count++;
                    }
                });
            }
            
            // 2. 다른 컬렉션 이름도 시도 (personalityResults에서 같은 반 학생 찾기)
            try {
                const personalitySnapshot = await window.getDocs(window.collection(window.db, 'personalityResults'));
                console.log(`🔍 personalityResults 컬렉션에서 학생 수: ${personalitySnapshot.size}명`);
                
                const sameClassStudents = new Set();
                personalitySnapshot.forEach(doc => {
                    const data = doc.data();
                    if (data.school === currentUser.school && 
                        data.grade === currentUser.grade && 
                        data.class === currentUser.class &&
                        data.studentNumber !== currentUser.studentNumber) {
                        sameClassStudents.add(data.studentNumber);
                        console.log(`🔍 personalityResults에서 발견: ${data.studentNumber}번`);
                    }
                });
                
                if (sameClassStudents.size > 0) {
                    console.log(`🔍 personalityResults에서 같은 반 학생 ${sameClassStudents.size}명 발견`);
                }
            } catch (personalityError) {
                console.log('🔍 personalityResults 조회 실패:', personalityError);
            }
        }
        
        const classmates = [];
        
        snapshot.forEach(doc => {
            const studentData = doc.data();
            console.log(`🔍 학생 데이터:`, studentData);
            
            // 학생 번호 필드 확인 (studentNumber 또는 number 필드 사용)
            const studentNumber = studentData.studentNumber || studentData.number;
            const currentUserNumber = currentUser.studentNumber || currentUser.number;
            
            console.log(`🔍 학생 번호: ${studentNumber}, 현재 사용자 번호: ${currentUserNumber}`);
            
            // 본인 제외
            if (studentNumber && studentNumber !== currentUserNumber) {
                classmates.push({
                    id: doc.id,
                    studentNumber: studentNumber,
                    name: studentData.name || `${studentNumber}번`,  // 실제 이름 우선, 없으면 번호
                    ...studentData
                });
                console.log(`✅ 추가된 학생: ${studentNumber}번 ${studentData.name || '이름없음'}`);
            } else {
                console.log(`⏭️ 본인 제외: ${studentNumber}번 (현재 사용자: ${currentUserNumber}번)`);
            }
        });
        
        // 번호순 정렬
        classmates.sort((a, b) => a.studentNumber - b.studentNumber);
        RelationshipModule.classmates = classmates;
        
        console.log(`✅ 학급 친구 ${classmates.length}명 로드 완료`);
        console.log('🔍 로드된 친구 목록:', classmates.map(c => `${c.studentNumber}번 ${c.name}`));
        
    } catch (error) {
        console.error('❌ 학급 친구 목록 로드 오류:', error);
        RelationshipModule.classmates = [];
    }
}

/**
 * 교우관계 검사 시작
 */
async function startRelationshipTest() {
    console.log('🔧 교우관계 검사 시작 함수 실행됨');
    
    // 🔧 현재 사용자 정보 재설정 (최신 정보 반영)
    RelationshipModule.currentUser = window.AppState?.currentUser || JSON.parse(localStorage.getItem('currentUser') || '{}');
    console.log('🔧 현재 사용자 정보 재설정:', RelationshipModule.currentUser);
    
    // 🔧 교우관계 검사 시작 시 항상 최신 학급 친구 목록 로드 (전학생 변동사항 반영)
    console.log('🔧 교우관계 검사 시작을 위해 최신 학급 친구 목록 로드');
    await loadClassmates();
    console.log('🔧 최신 친구 목록 로드 완료:', RelationshipModule.classmates?.length || 0, '명');
    
    // 여전히 친구가 없다면 테스트용 친구 목록 생성
    if (!RelationshipModule.classmates || RelationshipModule.classmates.length === 0) {
        console.log('🔧 테스트용 친구 목록 생성');
        const testNames = ['김민수', '이지은', '박준호', '최서연', '정우진', '한소희', '임태양', '오수빈', '윤지호', '강하늘', 
                          '신예은', '장민재', '김다은', '이승우', '박지민', '최동욱', '정수아', '한민석', '오예린', '윤태현'];
        RelationshipModule.classmates = [];
        const currentUserNumber = RelationshipModule.currentUser?.studentNumber || RelationshipModule.currentUser?.number || 0;
        for (let i = 1; i <= 20; i++) {
            if (i !== currentUserNumber) {
                RelationshipModule.classmates.push({
                    id: `student_${i}`,
                    studentNumber: i,
                    name: testNames[i-1] || `${i}번`
                });
            }
        }
        console.log('🔧 테스트용 친구 목록 생성 완료:', RelationshipModule.classmates.length + '명');
    }
    
    // 이미 이번 달에 검사했는지 확인
    try {
        const hasCompletedThisMonth = await checkRelationshipTestCompletion();
        if (hasCompletedThisMonth) {
            showRelationshipTestCompletedMessage();
            return;
        }
    } catch (error) {
        console.log('🔧 검사 완료 여부 확인 중 오류, 검사 진행:', error);
    }
    
    // 성격돋보기 검사 완료 여부 확인
    try {
        console.log('🔧 성격돋보기 상태 확인 시작');
        const personalityStatus = await checkPersonalityTestStatus();
        RelationshipModule.personalityResult = personalityStatus.result;
        console.log('🔧 성격돋보기 완료 여부:', personalityStatus.completed);
        if (personalityStatus.completed) {
            console.log('🔧 성격돋보기 결과 연동됨:', personalityStatus.result.id);
        }
    } catch (error) {
        console.log('🔧 성격돋보기 상태 확인 중 오류, 검사 진행:', error);
        RelationshipModule.personalityResult = null;
    }
    
    console.log('🔧 검사 시작 준비 완료, 첫 번째 질문으로 이동');
    
    // 검사 시작
    RelationshipModule.currentStep = 'questions';
    RelationshipModule.questionIndex = 0;
    RelationshipModule.answers = {
        avoidReasons: {}
    };
    
    showRelationshipQuestion();
}

/**
 * 이번 달 검사 완료 여부 확인
 */
async function checkRelationshipTestCompletion() {
    try {
        const currentUser = RelationshipModule.currentUser;
        const currentMonth = getCurrentMonth();
        const studentId = createStudentId(currentUser);
        
        console.log('🔧 검사 완료 여부 확인 중:');
        console.log('  - 현재 사용자:', currentUser);
        console.log('  - 학생 ID:', studentId);
        console.log('  - 현재 월:', currentMonth);
        
        const testQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('studentId', '==', studentId),
            window.where('month', '==', currentMonth)
        );
        
        const snapshot = await window.getDocs(testQuery);
        const hasCompleted = !snapshot.empty;
        
        console.log('  - 검사 완료 여부:', hasCompleted);
        if (hasCompleted) {
            console.log('  - 찾은 결과 수:', snapshot.size);
            snapshot.forEach(doc => {
                const data = doc.data();
                console.log('  - 결과 데이터:', {
                    studentId: data.studentId,
                    month: data.month,
                    testDate: data.testDate
                });
            });
        }
        
        return hasCompleted;
        
    } catch (error) {
        console.error('검사 완료 여부 확인 오류:', error);
        return false;
    }
}

/**
 * 성격돋보기 검사 상태 확인
 */
async function checkPersonalityTestStatus() {
    try {
        const currentUser = RelationshipModule.currentUser;
        console.log('🔧 checkPersonalityTestStatus - currentUser:', currentUser);
        
        if (!currentUser) {
            console.warn('🔧 currentUser가 null입니다');
            return { completed: false, result: null };
        }
        
        // 🔧 student-dashboard.js와 동일한 조회 조건 사용 (studentNumber 필드명 수정)
        const studentNumber = currentUser.studentNumber || currentUser.number;
        
        if (!studentNumber) {
            console.warn('🔧 studentNumber가 없습니다:', currentUser);
            return { completed: false, result: null };
        }
        
        console.log('🔧 성격돋보기 조회 조건:', {
            school: currentUser.school,
            grade: currentUser.grade,
            class: currentUser.class,
            studentNumber: studentNumber,
            collection: 'personalityResults'
        });
        
        // student-dashboard.js와 동일한 방식으로 조회 (개별 필드 사용)
        const personalityQuery = window.query(
            window.collection(window.db, 'personalityResults'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', currentUser.grade),
            window.where('class', '==', currentUser.class),
            window.where('studentNumber', '==', studentNumber),
            window.orderBy('timestamp', 'desc'),
            window.limit(1)
        );
        
        const snapshot = await window.getDocs(personalityQuery);
        console.log('🔧 checkPersonalityTestStatus - snapshot.size:', snapshot.size);
        
        if (snapshot.empty) {
            console.log('🔧 성격돋보기 결과 없음 - 미완료');
            return { completed: false, result: null };
        }
        
        const latestResult = snapshot.docs[0].data();
        console.log('🔧 성격돋보기 결과 찾음 - 완료:', latestResult.id || '결과ID없음');
        return { completed: true, result: latestResult };
        
    } catch (error) {
        console.error('성격돋보기 상태 확인 오류:', error);
        return { completed: false, result: null };
    }
}

/**
 * 관계 검사 문항 표시
 */
function showRelationshipQuestion() {
    console.log('🔧🔧🔧 showRelationshipQuestion 함수 시작');
    console.log('🔧🔧🔧 현재 질문 인덱스:', RelationshipModule.questionIndex);
    
    const questionContainer = document.getElementById('relationship-question');
    const introContainer = document.getElementById('relationship-intro');
    
    console.log('🔧🔧🔧 questionContainer:', questionContainer);
    console.log('🔧🔧🔧 introContainer:', introContainer);
    
    if (introContainer) {
        introContainer.classList.add('hidden');
        console.log('🔧🔧🔧 intro 숨김 완료');
    }
    if (questionContainer) {
        questionContainer.classList.remove('hidden');
        console.log('🔧🔧🔧 question 표시 완료');
    }
    
    const currentQuestion = RELATIONSHIP_QUESTIONS[RelationshipModule.questionIndex];
    console.log('🔧🔧🔧 현재 질문:', currentQuestion);
    
    if (!currentQuestion) {
        console.log('🔧🔧🔧 질문이 없어서 검사 완료');
        completeRelationshipTest();
        return;
    }
    
    console.log('🔧🔧🔧 진행률 업데이트 시작');
    updateProgressBar();
    
    console.log('🔧🔧🔧 질문 표시 업데이트 시작');
    updateQuestionDisplay(currentQuestion);
    
    console.log('🔧🔧🔧 네비게이션 버튼 업데이트 시작');
    updateNavigationButtons();
    
    // 네비게이션 버튼 이벤트 재설정 (매번 강제 설정)
    setupNavigationButtons();
    
    console.log('🔧🔧🔧 showRelationshipQuestion 함수 완료');
}

/**
 * 진행률 표시 업데이트 (성격돋보기 스타일)
 */
function updateProgressBar() {
    const progressBar = document.getElementById('relationship-progress-bar');
    const progressPercent = document.getElementById('relationship-progress-percent');
    
    const totalQuestions = RELATIONSHIP_QUESTIONS.length;
    const currentIndex = RelationshipModule.questionIndex;
    const progress = Math.round(((currentIndex + 1) / totalQuestions) * 100);
    const currentQuestion = currentIndex + 1;
    
    if (progressBar) {
        progressBar.style.width = `${progress}%`;
    }
    
    if (progressPercent) {
        // 다국어 지원으로 진행률 표시
        const getTranslation = (key, fallback) => {
            try {
                if (typeof window.t === 'function') {
                    const translation = window.t(key);
                    if (translation && translation !== key && typeof translation === 'string') {
                        return translation;
                    }
                }
                
                if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
                    const langData = window.I18n.translations[window.I18n.currentLanguage];
                    if (langData) {
                        const keys = key.split('.');
                        let value = langData;
                        for (const k of keys) {
                            if (value && typeof value === 'object' && k in value) {
                                value = value[k];
                            } else {
                                value = null;
                                break;
                            }
                        }
                        if (value && typeof value === 'string') {
                            return value;
                        }
                    }
                }
                return fallback;
            } catch (error) {
                console.error('번역 오류:', key, error);
                return fallback;
            }
        };
        
        const stepText = getTranslation('modules.friendship.progress.stepFormat', '{current}단계/{total}단계')
            .replace('{current}', currentQuestion)
            .replace('{total}', totalQuestions);
        const progressText = getTranslation('modules.friendship.progress.percentFormat', '{percent}% ({stepText})')
            .replace('{percent}', progress)
            .replace('{stepText}', stepText);
        progressPercent.textContent = progressText;
    }
}

/**
 * 문항 내용 표시 업데이트
 */
function updateQuestionDisplay(question) {
    const titleElement = document.getElementById('relationship-question-title');
    const descElement = document.getElementById('relationship-question-description');
    const instructionElement = document.getElementById('relationship-question-instruction');
    const friendsContainer = document.getElementById('relationship-friends-container');
    
    // 다국어 지원으로 문항 내용 표시
    const getTranslation = (key, fallback) => {
        try {
            // 전역 t 함수 확인
            if (typeof window.t === 'function') {
                const translation = window.t(key);
                if (translation && translation !== key && typeof translation === 'string') {
                    return translation;
                }
            }
            
            // I18n 시스템 직접 확인
            if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
                const langData = window.I18n.translations[window.I18n.currentLanguage];
                if (langData) {
                    const keys = key.split('.');
                    let value = langData;
                    for (const k of keys) {
                        if (value && typeof value === 'object' && k in value) {
                            value = value[k];
                        } else {
                            value = null;
                            break;
                        }
                    }
                    if (value && typeof value === 'string') {
                        return value;
                    }
                }
            }
            
            // fallback 반환
            return fallback;
        } catch (error) {
            console.error('번역 오류:', key, error);
            return fallback;
        }
    };
    
    if (titleElement) {
        const translatedTitle = getTranslation(`modules.friendship.questions.${question.id}.title`, question.title);
        titleElement.textContent = `${question.icon} ${translatedTitle}`;
    }
    
    if (descElement) {
        descElement.textContent = getTranslation(`modules.friendship.questions.${question.id}.description`, question.description);
    }
    
    if (instructionElement) {
        instructionElement.textContent = getTranslation(`modules.friendship.questions.${question.id}.instruction`, question.instruction);
    }
    
    // 친구 선택 카드 생성
    if (friendsContainer) {
        friendsContainer.innerHTML = generateFriendsCards(question);
        setupFriendCardEvents(question);
    }
}

/**
 * 친구 선택 카드 HTML 생성
 */
function generateFriendsCards(question) {
    const selectedFriends = RelationshipModule.answers[question.id] || [];
    
    let cardsHTML = '<div class="friends-grid">';
    
    RelationshipModule.classmates.forEach(classmate => {
        const isSelected = selectedFriends.includes(classmate.id);
        const cardClass = isSelected ? 'friend-card selected' : 'friend-card';
        
        cardsHTML += `
            <div class="${cardClass}" data-friend-id="${classmate.id}">
                <div class="friend-number">${classmate.studentNumber}</div>
                <div class="friend-name">${classmate.name}</div>
                <div class="friend-check-icon">${isSelected ? '✅' : ''}</div>
            </div>
        `;
    });
    
    cardsHTML += '</div>';
    
    // "없음" 버튼 추가 (다국어 지원)
    const getTranslation = (key, fallback) => {
        try {
            if (typeof window.t === 'function') {
                const translation = window.t(key);
                if (translation && translation !== key && typeof translation === 'string') {
                    return translation;
                }
            }
            
            if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
                const langData = window.I18n.translations[window.I18n.currentLanguage];
                if (langData) {
                    const keys = key.split('.');
                    let value = langData;
                    for (const k of keys) {
                        if (value && typeof value === 'object' && k in value) {
                            value = value[k];
                        } else {
                            value = null;
                            break;
                        }
                    }
                    if (value && typeof value === 'string') {
                        return value;
                    }
                }
            }
            return fallback;
        } catch (error) {
            console.error('번역 오류:', key, error);
            return fallback;
        }
    };
    
    const isNoneSelected = selectedFriends.includes('none');
    const noneOptionText = getTranslation('modules.friendship.ui.noneOption', '❌ 해당하는 친구가 없어요');
    cardsHTML += `
        <div class="none-option-container">
            <button class="none-option-btn ${isNoneSelected ? 'selected' : ''}" data-friend-id="none">
                ${noneOptionText}
            </button>
        </div>
    `;
    
    // 선택 상태 표시 (다국어 지원)
    const selectedCount = selectedFriends.filter(id => id !== 'none').length;
    const maxSelections = question.maxSelections;
    
    const noneSelectedText = getTranslation('modules.friendship.ui.noneSelected', '해당하는 친구가 없다고 선택했습니다.');
    const selectedCountText = getTranslation('modules.friendship.ui.selectedCount', '명 선택됨');
    
    cardsHTML += `
        <div class="selection-status">
            <span class="selection-count">${selectedCount}</span> / ${maxSelections} ${selectedCountText}
        </div>

        <!-- 함께 하기 어려운 친구 이유 입력 영역 추가 -->
        <div id="avoid-reasons-container" class="avoid-reasons-container" style="${question.id === 'avoid' ? 'display: block; margin-top: 20px;' : 'display: none;'}">
        </div>
        
        <!-- 네비게이션 버튼을 선택 상태 바로 아래로 이동 -->
        <div class="relationship-navigation-inline" style="display: flex; gap: 10px; align-items: center; justify-content: center; margin: 15px 0;">
            <button id="prev-relationship-question-inline" class="btn btn-secondary" data-i18n="modules.friendship.ui.previousButton">${getTranslation('modules.friendship.ui.previousButton', '이전')}</button>
            <button id="next-relationship-question-inline" class="btn" data-i18n="modules.friendship.ui.nextButton">${getTranslation('modules.friendship.ui.nextButton', '다음')}</button>
            <button id="relationship-question-back-btn-inline" class="btn btn-secondary" style="background-color: #6c757d; color: white; font-size: 0.9rem;" data-i18n="modules.friendship.ui.backToDashboard">${getTranslation('modules.friendship.ui.backToDashboard', '🏠 첫 화면으로')}</button>
        </div>
    `;
    
    return cardsHTML;
}

/**
 * 친구 카드 이벤트 설정
 */
function setupFriendCardEvents(question) {
    const friendCards = document.querySelectorAll('.friend-card');
    const noneButton = document.querySelector('.none-option-btn');
    
    friendCards.forEach(card => {
        card.addEventListener('click', () => {
            const friendId = card.dataset.friendId;
            toggleFriendSelection(friendId, question);
        });
    });
    
    // "없음" 버튼 이벤트 설정
    if (noneButton) {
        noneButton.addEventListener('click', () => {
            toggleFriendSelection('none', question);
        });
    }
    
    // 인라인 네비게이션 버튼 이벤트 설정
    const nextBtnInline = document.getElementById('next-relationship-question-inline');
    const prevBtnInline = document.getElementById('prev-relationship-question-inline');
    const backBtnInline = document.getElementById('relationship-question-back-btn-inline');
    
    if (nextBtnInline) {
        nextBtnInline.removeEventListener('click', nextQuestion);
        nextBtnInline.addEventListener('click', nextQuestion);
        console.log('🔧 인라인 다음 버튼 이벤트 설정 완료');
    }
    
    if (prevBtnInline) {
        prevBtnInline.removeEventListener('click', prevQuestion);
        prevBtnInline.addEventListener('click', prevQuestion);
        console.log('🔧 인라인 이전 버튼 이벤트 설정 완료');
    }
    
    if (backBtnInline) {
        backBtnInline.removeEventListener('click', goBackToDashboard);
        backBtnInline.addEventListener('click', goBackToDashboard);
        console.log('🔧 인라인 대시보드 돌아가기 버튼 이벤트 설정 완료');
    }
}

/**
 * 친구 선택/해제 토글
 */
function toggleFriendSelection(friendId, question) {
    const selectedFriends = RelationshipModule.answers[question.id] || [];
    const isSelected = selectedFriends.includes(friendId);
    
    if (friendId === 'none') {
        // "없음" 선택/해제
        if (isSelected) {
            // "없음" 해제
            RelationshipModule.answers[question.id] = selectedFriends.filter(id => id !== 'none');
        } else {
            // "없음" 선택 - 다른 모든 선택 해제하고 "없음"만 선택
            RelationshipModule.answers[question.id] = ['none'];
        }
    } else {
        // 일반 친구 선택/해제
        if (isSelected) {
            // 선택 해제
            RelationshipModule.answers[question.id] = selectedFriends.filter(id => id !== friendId);
            
            // "함께 하기 어려운 친구"인 경우 이유 데이터도 삭제
            if (question.id === 'avoid' && RelationshipModule.answers.avoidReasons) {
                delete RelationshipModule.answers.avoidReasons[friendId];
            }
        } else {
            // 친구 선택 시 "없음" 해제하고 선택 추가
            const withoutNone = selectedFriends.filter(id => id !== 'none');
            
            if (withoutNone.length < question.maxSelections) {
                RelationshipModule.answers[question.id] = [...withoutNone, friendId];
                
                // "함께 하기 어려운 친구"인 경우 이유 데이터 초기화
                if (question.id === 'avoid' && RelationshipModule.answers.avoidReasons) {
                    RelationshipModule.answers.avoidReasons[friendId] = '';
                }
            } else {
                alert(`최대 ${question.maxSelections}명까지만 선택할 수 있습니다.`);
                return;
            }
        }
    }
    
    // 카드 상태만 업데이트 (재렌더링 없이)
    updateFriendSelectionState(question);
    updateNavigationButtons();
}


/**
 * 친구 카드 선택 상태만 업데이트 (재렌더링 없이)
 */
function updateFriendSelectionState(question) {
    const selectedFriends = RelationshipModule.answers[question.id] || [];
    
    // 모든 친구 카드의 선택 상태 업데이트
    document.querySelectorAll('.friend-card').forEach(card => {
        const friendId = card.dataset.friendId;
        const isSelected = selectedFriends.includes(friendId);
        
        // 클래스 업데이트
        if (isSelected) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
        
        // 체크 아이콘 업데이트
        const checkIcon = card.querySelector('.friend-check-icon');
        if (checkIcon) {
            checkIcon.textContent = isSelected ? '✅' : '';
        }
    });
    
    // "없음" 버튼 상태 업데이트
    const noneButton = document.querySelector('.none-option-btn');
    if (noneButton) {
        const isNoneSelected = selectedFriends.includes('none');
        if (isNoneSelected) {
            noneButton.classList.add('selected');
        } else {
            noneButton.classList.remove('selected');
        }
    }
    
    // 선택 상태 텍스트 업데이트
    const selectionStatus = document.querySelector('.selection-status');
    if (selectionStatus) {
        const isNoneSelected = selectedFriends.includes('none');
        const selectedCount = selectedFriends.filter(id => id !== 'none').length;
        const maxSelections = question.maxSelections;
        
        // 다국어 지원으로 선택 상태 표시
        const getTranslation = (key, fallback) => {
            try {
                if (typeof window.t === 'function') {
                    const translation = window.t(key);
                    if (translation && translation !== key && typeof translation === 'string') {
                        return translation;
                    }
                }
                
                if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
                    const langData = window.I18n.translations[window.I18n.currentLanguage];
                    if (langData) {
                        const keys = key.split('.');
                        let value = langData;
                        for (const k of keys) {
                            if (value && typeof value === 'object' && k in value) {
                                value = value[k];
                            } else {
                                value = null;
                                break;
                            }
                        }
                        if (value && typeof value === 'string') {
                            return value;
                        }
                    }
                }
                return fallback;
            } catch (error) {
                console.error('번역 오류:', key, error);
                return fallback;
            }
        };
        
        const noneSelectedText = getTranslation('modules.friendship.ui.noneSelected', '해당하는 친구가 없다고 선택했습니다.');
        const selectedCountText = getTranslation('modules.friendship.ui.selectedCount', '명 선택됨');
        
        if (isNoneSelected) {
            selectionStatus.innerHTML = `<span style="color: #888;">${noneSelectedText}</span>`;
        } else {
            selectionStatus.innerHTML = `<span class="selection-count">${selectedCount}</span> / ${maxSelections} ${selectedCountText}`;
        }
    }

    // "함께 하기 어려운 친구" 이유 영역 업데이트
    if (question.id === 'avoid') {
        renderAvoidReasons(selectedFriends);
    }
}

/**
 * 함께 하기 어려운 친구 이유 입력 영역 렌더링
 */
function renderAvoidReasons(selectedFriendIds) {
    const container = document.getElementById('avoid-reasons-container');
    if (!container) return;
    
    // "없음"이 선택되었거나 선택된 친구가 없으면 숨김
    if (selectedFriendIds.includes('none') || selectedFriendIds.length === 0) {
        container.innerHTML = '';
        container.style.display = 'none';
        return;
    }
    
    container.style.display = 'block';
    
    let html = `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
            <h4 style="margin: 0 0 15px 0; color: #1e293b; font-size: 1rem; display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 1.2rem;">📝</span> 선택한 친구와 함께 하기 어려운 이유를 적어주세요
            </h4>
            <div style="display: flex; flex-direction: column; gap: 12px;">
    `;
    
    selectedFriendIds.forEach(friendId => {
        const classmate = RelationshipModule.classmates.find(c => c.id === friendId);
        if (!classmate) return;
        
        const currentReason = RelationshipModule.answers.avoidReasons[friendId] || '';
        
        html += `
            <div style="background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px;">
                <div style="font-weight: 600; color: #334155; margin-bottom: 8px;">${classmate.studentNumber}번 ${classmate.name}</div>
                <textarea 
                    class="avoid-reason-input" 
                    data-friend-id="${friendId}"
                    placeholder="함께 참여하기 어려운 이유를 간단히 적어주세요. (필수 입력)"
                    style="width: 100%; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; font-size: 14px; min-height: 60px; resize: vertical;"
                >${currentReason}</textarea>
            </div>
        `;
    });
    
    html += `
            </div>
            <p style="margin: 10px 0 0 0; font-size: 12px; color: #64748b;">
                * 입력해주신 내용은 선생님만 확인하실 수 있으며, 학급 환경 개선을 위해 소중하게 사용됩니다.
            </p>
        </div>
    `;
    
    container.innerHTML = html;
    
    // 이벤트 리스너 추가
    container.querySelectorAll('.avoid-reason-input').forEach(input => {
        // debounce 처리가 필요할 수도 있지만, 일단 바로 업데이트
        input.addEventListener('input', (e) => {
            const friendId = e.target.dataset.friendId;
            const reason = e.target.value;
            RelationshipModule.answers.avoidReasons[friendId] = reason;
            
            // 입력할 때마다 다음 버튼 상태 업데이트 (실시간 반영)
            updateNavigationButtons();
        });
    });
}

/**
 * 네비게이션 버튼 상태 업데이트
 */
function updateNavigationButtons() {
    const nextBtn = document.getElementById('next-relationship-question');
    const prevBtn = document.getElementById('prev-relationship-question');
    
    // 인라인 버튼들도 함께 업데이트
    const nextBtnInline = document.getElementById('next-relationship-question-inline');
    const prevBtnInline = document.getElementById('prev-relationship-question-inline');
    
    console.log('🔧 네비게이션 버튼 업데이트 - 다음 버튼:', nextBtn, nextBtnInline);
    console.log('🔧 네비게이션 버튼 업데이트 - 이전 버튼:', prevBtn, prevBtnInline);
    
    const currentQuestion = RELATIONSHIP_QUESTIONS[RelationshipModule.questionIndex];
    const selectedAnswers = RelationshipModule.answers[currentQuestion.id] || [];
    
    console.log('🔧 현재 선택된 답변:', selectedAnswers);
    
    // 이전 버튼 활성화 상태 및 표시/숨김 (기존 + 인라인)
    [prevBtn, prevBtnInline].forEach(btn => {
        if (btn) {
            if (RelationshipModule.questionIndex === 0) {
                // 1단계에서는 이전 버튼 숨기기
                btn.style.display = 'none';
                btn.disabled = true;
                btn.setAttribute('disabled', 'true');
                console.log('🔧 이전 버튼: 1단계이므로 숨김');
            } else {
                // 2단계 이후에는 이전 버튼 표시 및 활성화
                btn.style.display = 'inline-block';
                btn.disabled = false;
                btn.removeAttribute('disabled');
                // CSS 클래스도 제거
                btn.classList.remove('disabled');
                // 강제로 클릭 가능하도록 스타일 설정
                btn.style.pointerEvents = 'auto';
                btn.style.opacity = '1';
                console.log('🔧 이전 버튼: 표시 및 활성화 (disabled 속성 제거, 스타일 강제 설정)');
            }
        }
    });
    
    // 다음 버튼 활성화 상태 (더 엄격한 검증) (기존 + 인라인)
    [nextBtn, nextBtnInline].forEach(btn => {
        if (btn) {
        let canProceed = false;
        
        if (currentQuestion.optional) {
            // 선택적 문항은 항상 진행 가능
            canProceed = true;
        } else {
            // 필수 문항의 경우
            const hasSelection = selectedAnswers.length > 0;
            
            if (currentQuestion.id === 'avoid') {
                // 함께 하기 어려운 친구: "없음" 선택 또는 (친구 선택 + 모든 이유 입력)
                const hasNoneSelected = selectedAnswers.includes('none');
                const selectedFriendIds = selectedAnswers.filter(id => id !== 'none');
                const hasFriendSelected = selectedFriendIds.length > 0;
                
                if (hasNoneSelected) {
                    canProceed = true;
                } else if (hasFriendSelected) {
                    // 모든 선택된 친구에 대해 이유가 입력되었는지 확인
                    const allReasonsProvided = selectedFriendIds.every(id => {
                        const reason = RelationshipModule.answers.avoidReasons[id];
                        return reason && reason.trim().length > 0;
                    });
                    canProceed = allReasonsProvided;
                } else {
                    canProceed = false;
                }
            } else if (currentQuestion.type === 'friend-selection' || currentQuestion.maxSelections > 0) {
                // 일반 친구 선택 문항: "없음" 선택 또는 실제 친구 선택이 있어야 함
                const hasNoneSelected = selectedAnswers.includes('none');
                const hasFriendSelected = selectedAnswers.some(answer => answer !== 'none');
                canProceed = hasNoneSelected || hasFriendSelected;
            } else {
                // 기타 필수 문항: 하나 이상 선택되어야 함
                canProceed = hasSelection;
            }
        }
        
        btn.disabled = !canProceed;
        
        console.log('🔧 다음 버튼 - 선택 여부:', selectedAnswers.length > 0);
        console.log('🔧 다음 버튼 - 진행 가능 여부:', canProceed);
        console.log('🔧 다음 버튼 상태:', btn.disabled ? '비활성화' : '활성화');
        
        // 마지막 단계인 경우 버튼 텍스트 변경
        if (RelationshipModule.questionIndex === RELATIONSHIP_QUESTIONS.length - 1) {
            btn.textContent = '검사 완료하기';
        } else {
            btn.textContent = '다음 단계';
        }
        }
    });
}

/**
 * 다음 단계로 이동 (유효성 검사 포함)
 */
function nextQuestion() {
    console.log('🔧 다음 버튼 클릭됨!', RelationshipModule.questionIndex);
    
    const currentQuestion = RELATIONSHIP_QUESTIONS[RelationshipModule.questionIndex];
    const selectedAnswers = RelationshipModule.answers[currentQuestion.id] || [];
    
    // 🚨 유효성 검사: 필수 선택 문항에서 아무것도 선택하지 않은 경우 차단
    if (!currentQuestion.optional && selectedAnswers.length === 0) {
        console.warn('⚠️ 필수 선택 문항에서 아무것도 선택하지 않음');
        
        // 사용자에게 알림 표시
        if (window.showToast) {
            showToast('선택지를 하나 이상 선택해주세요.', 'warning');
        } else {
            alert('선택지를 하나 이상 선택해주세요.');
        }
        
        // 다음 단계로 진행하지 않음
        return;
    }
    
    // 🚨 유효성 검사: 친구 선택 문항에서 "없음"이 아닌데 아무도 선택하지 않은 경우
    if (currentQuestion.id === 'avoid') {
        const hasNoneSelected = selectedAnswers.includes('none');
        const selectedFriendIds = selectedAnswers.filter(id => id !== 'none');
        
        if (!hasNoneSelected && selectedFriendIds.length === 0) {
            alert('친구를 선택하거나 "없음"을 선택해주세요.');
            return;
        }
        
        if (selectedFriendIds.length > 0) {
            const missingReasonFriend = selectedFriendIds.find(id => {
                const reason = RelationshipModule.answers.avoidReasons[id];
                return !reason || reason.trim().length === 0;
            });
            
            if (missingReasonFriend) {
                const classmate = RelationshipModule.classmates.find(c => c.id === missingReasonFriend);
                alert(`${classmate ? classmate.name : '선택한'} 친구에 대한 이유를 입력해주세요.`);
                return;
            }
        }
    } else if (currentQuestion.type === 'friend-selection') {
        const hasNoneSelected = selectedAnswers.includes('none');
        const hasFriendSelected = selectedAnswers.some(answer => answer !== 'none');
        
        if (!hasNoneSelected && !hasFriendSelected) {
            console.warn('⚠️ 친구 선택 문항에서 "없음"도 선택하지 않고 친구도 선택하지 않음');
            
            if (window.showToast) {
                showToast('친구를 선택하거나 "없음"을 선택해주세요.', 'warning');
            } else {
                alert('친구를 선택하거나 "없음"을 선택해주세요.');
            }
            
            return;
        }
    }
    
    console.log('✅ 유효성 검사 통과 - 다음 단계 진행');
    
    if (RelationshipModule.questionIndex < RELATIONSHIP_QUESTIONS.length - 1) {
        RelationshipModule.questionIndex++;
        console.log('🔧 다음 단계로 이동:', RelationshipModule.questionIndex);
        showRelationshipQuestion();
    } else {
        console.log('🔧 검사 완료로 이동');
        // 다음 버튼에 스피너 표시
        showNextButtonSpinner();
        
        // 약간의 딜레이 후 검사 완료 함수 호출
        setTimeout(() => {
            completeRelationshipTest();
        }, 100);
    }
}

/**
 * 이전 단계로 이동
 */
function prevQuestion() {
    console.log('🔧 이전 버튼 클릭됨!', '현재 단계:', RelationshipModule.questionIndex);
    
    if (RelationshipModule.questionIndex > 0) {
        RelationshipModule.questionIndex--;
        console.log('🔧 이전 단계로 이동:', RelationshipModule.questionIndex);
        
        // 질문 화면 다시 표시
        showRelationshipQuestion();
        
        // 네비게이션 버튼 상태 강제 업데이트
        setTimeout(() => {
            updateNavigationButtons();
            setupNavigationButtons();
        }, 100);
        
    } else {
        console.log('🔧 첫 번째 단계이므로 이동하지 않음');
    }
}

/**
 * 교우관계지도 모듈 상태 초기화
 */
function resetRelationshipModuleState() {
    console.log('🔧 교우관계지도 모듈 상태 초기화 시작');
    
    // 모듈 상태 초기화
    RelationshipModule.questionIndex = 0;
    RelationshipModule.answers = {
        avoidReasons: {}
    };
    RelationshipModule.classmates = [];
    RelationshipModule.personalityResult = null;
    
    // 검사 시작 버튼 상태 초기화
    const startBtn = document.getElementById('start-relationship-test');
    if (startBtn) {
        startBtn.textContent = '검사 시작하기';
        startBtn.disabled = false;
        console.log('🔧 검사 시작 버튼 상태 초기화 완료');
    }
    
    // 인트로 화면 표시, 질문 화면 숨기기
    const introContainer = document.getElementById('relationship-intro');
    const questionContainer = document.getElementById('relationship-question');
    
    if (introContainer) {
        introContainer.classList.remove('hidden');
    }
    
    if (questionContainer) {
        questionContainer.classList.add('hidden');
    }
    
    // 이전 버튼 초기 상태 설정 (숨김)
    const prevBtn = document.getElementById('prev-relationship-question');
    if (prevBtn) {
        prevBtn.style.display = 'none';
        console.log('🔧 이전 버튼 초기 상태: 숨김');
    }
    
    console.log('🔧 교우관계지도 모듈 상태 초기화 완료');
}

/**
 * 대시보드로 돌아가기
 */
async function goBackToDashboard() {
    console.log('🔧 대시보드로 돌아가기 버튼 클릭됨');
    
    // URL 파라미터에서 testId 확인 (검사기록 보기인 경우)
    const urlParams = new URLSearchParams(window.location.search);
    const testId = urlParams.get('testId');
    
    if (testId) {
        console.log('✅ 검사기록 보기 상황 - 검사기록 탭으로 이동');
        
        // 학생 프로필로 돌아가기
        window.AppState.currentTestId = null;
        showScreen('student-profile');
        
        // 검사기록 탭 활성화
        setTimeout(() => {
            const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
            if (testHistoryTab) {
                testHistoryTab.click();
                console.log('✅ 검사기록 탭 활성화 완료');
            }
        }, 100);
        return;
    }
    
    // 일반적인 검사 중단의 경우
    console.log('❓ 일반 검사 진행 중 - 확인 창 표시');
    
    // 경고 확인 창 표시
    const userConfirmed = confirm(
        "⚠️ 교우관계지도 검사를 중단하시겠습니까?\n\n" +
        "• 지금까지 선택한 친구들의 기록이 모두 사라집니다.\n" +
        "• 다시 시작하려면 처음부터 다시 진행해야 합니다.\n\n" +
        "정말로 대시보드로 돌아가시겠습니까?"
    );
    
    if (!userConfirmed) {
        console.log('🔧 사용자가 대시보드 이동을 취소함');
        return; // 사용자가 취소를 선택한 경우 함수 종료
    }
    
    console.log('🔧 사용자가 대시보드 이동을 확인함');
    
    // 모듈 상태 초기화
    resetRelationshipModuleState();
    
    // 교우관계지도 모듈 숨기기
    const relationshipModule = document.getElementById('relationship-module');
    if (relationshipModule) {
        relationshipModule.classList.add('hidden');
    }
    
    // 학생 대시보드 보이기
    const studentDashboard = document.getElementById('student-dashboard');
    if (studentDashboard) {
        studentDashboard.classList.remove('hidden');
        studentDashboard.style.display = 'block';
    }
    
    // 앱 상태 업데이트
    if (window.AppState) {
        window.AppState.currentScreen = 'student-dashboard';
    }
    
    console.log('🔧 학생 대시보드로 이동 완료');
}

/**
 * 교우관계 검사 완료
 */
async function completeRelationshipTest() {
    try {
        // 🚨 최종 유효성 검사: 모든 필수 문항이 답변되었는지 확인
        const incompleteQuestions = validateAllAnswers();
        if (incompleteQuestions.length > 0) {
            console.warn('⚠️ 미완료 필수 문항 발견:', incompleteQuestions);
            
            const questionTitles = incompleteQuestions.map(q => `"${q.title}"`).join(', ');
            const message = `다음 문항을 완료해주세요:\n${questionTitles}`;
            
            if (window.showToast) {
                showToast('모든 필수 문항을 완료해주세요.', 'warning');
            } else {
                alert(message);
            }
            
            // 첫 번째 미완료 문항으로 이동
            const firstIncompleteIndex = RELATIONSHIP_QUESTIONS.findIndex(q => q.id === incompleteQuestions[0].id);
            if (firstIncompleteIndex !== -1) {
                RelationshipModule.questionIndex = firstIncompleteIndex;
                showRelationshipQuestion();
            }
            
            return;
        }
        
        console.log('✅ 모든 필수 문항 완료 - 검사 결과 분석 시작');
        
        // AI 분석 수행
        const analysisResult = await performRelationshipAnalysis();
        
        // 성격 기반 친구 추천 (성격돋보기 완료 시)
        let friendRecommendations = null;
        if (RelationshipModule.personalityResult) {
            friendRecommendations = await generatePersonalityBasedRecommendations();
        }
        
        // 결과 저장
        // 학생 번호 확인 (number 또는 studentNumber 필드)
        const studentNumber = RelationshipModule.currentUser.number || 
                             RelationshipModule.currentUser.studentNumber;
        
        console.log('💾 교우관계 검사 결과 저장:', {
            studentId: createStudentId(RelationshipModule.currentUser),
            studentNumber: studentNumber,
            school: RelationshipModule.currentUser.school,
            grade: RelationshipModule.currentUser.grade,
            class: RelationshipModule.currentUser.class,
            month: RelationshipModule.testMonth,
            testDate: new Date().toISOString()
        });
        
        const resultData = {
            studentId: createStudentId(RelationshipModule.currentUser),
            studentNumber: studentNumber, // 명확하게 studentNumber 필드 저장
            number: studentNumber, // 호환성을 위해 number 필드도 저장
            school: RelationshipModule.currentUser.school,
            grade: RelationshipModule.currentUser.grade,
            class: RelationshipModule.currentUser.class,
            month: RelationshipModule.testMonth,
            testDate: new Date(),
            createdAt: new Date().toISOString(),
            choices: RelationshipModule.answers,
            relationshipStyle: analysisResult.relationshipStyle,
            analysis: analysisResult,
            friendRecommendations: friendRecommendations,
            personalityLinked: !!RelationshipModule.personalityResult
        };
        
        await window.addDoc(window.collection(window.db, 'relationshipResults'), resultData);
        
        RelationshipModule.lastResult = resultData;
        RelationshipModule.isCompleted = true;
        
        hideLoadingSpinner();
        hideNextButtonSpinner();
        showRelationshipComplete();
        
    } catch (error) {
        console.error('교우관계 검사 완료 오류:', error);
        hideLoadingSpinner();
        hideNextButtonSpinner();
        alert('검사 결과 저장 중 오류가 발생했습니다. 다시 시도해주세요.');
    }
}

/**
 * 재분석 결과 저장
 */
async function saveReanalysisResult(resultData) {
    try {
        console.log('🔄 재분석 결과 저장 함수 시작:', resultData);
        
        if (!resultData || !resultData.id) {
            console.error('❌ 저장할 결과 데이터가 없거나 ID가 없습니다');
            throw new Error('결과 데이터 또는 ID가 없습니다');
        }
        
        // 업데이트할 데이터 준비
        const updateData = {
            relationshipStyle: resultData.relationshipStyle,
            analysis: resultData.analysis,
            friendRecommendations: resultData.friendRecommendations,
            lastReanalyzedAt: new Date() // 재분석 시간 기록
        };
        
        console.log('🔄 업데이트할 데이터:', updateData);
        
        // Firestore에서 기존 문서 업데이트
        const docRef = window.doc(window.db, 'relationshipResults', resultData.id);
        await window.updateDoc(docRef, updateData);
        
        console.log('✅ Firestore 업데이트 완료');
        
        // 로컬 결과 데이터에도 재분석 시간 추가
        resultData.lastReanalyzedAt = updateData.lastReanalyzedAt;
        
    } catch (error) {
        console.error('❌ 재분석 결과 저장 중 오류:', error);
        throw error;
    }
}

/**
 * 친구추천만 파이어베이스에 저장 (새로 생성되었을 때)
 */
async function saveFriendRecommendationsToFirebase(resultId, friendRecommendations) {
    try {
        console.log('💾 친구추천 파이어베이스 저장 시작:', resultId);
        
        if (!resultId) {
            throw new Error('결과 ID가 없습니다');
        }
        
        // Firestore 문서 업데이트
        const docRef = window.doc(window.db, 'relationshipResults', resultId);
        const updateData = {
            friendRecommendations: friendRecommendations,
            friendRecommendationsGeneratedAt: new Date() // 친구추천 생성 시간 기록
        };
        
        await window.updateDoc(docRef, updateData);
        
        console.log('✅ 친구추천 파이어베이스 저장 완료');
        
    } catch (error) {
        console.error('❌ 친구추천 파이어베이스 저장 중 오류:', error);
        throw error;
    }
}

/**
 * AI 기반 관계 스타일 분석
 */
async function performRelationshipAnalysis(isReanalysis = false) {
    try {
        console.log('🤖 AI 분석 시작' + (isReanalysis ? ' (재분석)' : ''));
        const analysisPrompt = generateRelationshipAnalysisPrompt();
        console.log('🤖 AI 프롬프트 생성 완료');
        
        // 재분석 시에는 더 일관된 결과를 위해 temperature를 낮춤
        const temperature = isReanalysis ? 0.2 : 0.7;
        console.log('🤖 Temperature 설정:', temperature, isReanalysis ? '(재분석 - 일관성 우선)' : '(초기 분석 - 다양성 허용)');
        
        const response = await window.callGeminiAPI(analysisPrompt, {
            temperature: temperature,
            maxRetries: 3
        });
        
        console.log('🤖 AI 응답 받음:', response ? '성공' : '실패');
        console.log('🤖 AI 응답 길이:', response ? response.length : 0);
        
        // AI 응답 전처리 (마크다운 코드블록 제거)
        let cleanedResponse = response;
        if (response.includes('```json')) {
            // ```json과 ``` 사이의 내용만 추출
            const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
            if (jsonMatch) {
                cleanedResponse = jsonMatch[1].trim();
            }
        } else if (response.includes('```')) {
            // 일반 코드블록 처리
            const codeMatch = response.match(/```\s*([\s\S]*?)\s*```/);
            if (codeMatch) {
                cleanedResponse = codeMatch[1].trim();
            }
        }
        
        // JSON 파싱 시도
        let analysisResult;
        try {
            console.log('🤖 JSON 파싱 시도 중...');
            analysisResult = JSON.parse(cleanedResponse);
            console.log('🤖 AI 분석 결과:', analysisResult);
            console.log('🤖 AI가 선택한 스타일:', analysisResult.relationshipStyle);
        } catch (parseError) {
            // JSON 파싱 실패 시 기본 결과 반환
            console.warn('🤖 AI 응답 파싱 실패, 기본 분석 결과 사용:', parseError);
            console.log('🤖 원본 응답:', response);
            console.log('🤖 정리된 응답:', cleanedResponse);
            console.log('🤖 기본 분석으로 전환');
            analysisResult = generateDefaultAnalysis();
        }
        
        // 결과 검증 및 보완
        const finalResult = validateAndEnhanceAnalysis(analysisResult);
        console.log('🤖 최종 분석 결과:', finalResult);
        console.log('🤖 최종 선택된 스타일:', finalResult.relationshipStyle);
        return finalResult;
        
    } catch (error) {
        console.error('🤖 AI 관계 분석 오류:', error);
        console.log('🤖 오류로 인한 기본 분석 사용');
        const defaultResult = generateDefaultAnalysis();
        console.log('🤖 기본 분석 결과:', defaultResult);
        return defaultResult;
    }
}

/**
 * 관계 분석 프롬프트 생성
 */
function generateRelationshipAnalysisPrompt() {
    const currentUser = RelationshipModule.currentUser;
    const choices = RelationshipModule.answers;
    
    // 사용자 언어 확인
    const currentLanguage = window.I18n?.currentLanguage || 'ko';
    
    // 성격검사 결과 가져오기
    const personalityResult = RelationshipModule.personalityResult;
    
    // 언어별 프롬프트 생성
    if (currentLanguage === 'en') {
        return generateEnglishAnalysisPrompt(currentUser, choices, personalityResult);
    } else if (currentLanguage === 'th') {
        return generateThaiAnalysisPrompt(currentUser, choices, personalityResult);
    } else {
        return generateKoreanAnalysisPrompt(currentUser, choices, personalityResult);
    }
}

function generateKoreanAnalysisPrompt(currentUser, choices, personalityResult) {
    const personalityInfo = personalityResult ? `

성격검사 결과:
- 성격 유형: ${personalityResult.personalityType || '정보 없음'}
- 주요 특성: ${personalityResult.characteristics ? personalityResult.characteristics.join(', ') : '정보 없음'}
- 성격 점수: ${personalityResult.scores ? JSON.stringify(personalityResult.scores, null, 2) : '정보 없음'}

⚠️ 중요: 성격검사 결과를 바탕으로 개인화된 실천 방법(practiceMethods)을 제시해주세요. 
이 학생의 성격 특성과 교우관계 스타일을 고려하여 실제로 실행 가능한 구체적인 방법들을 제안해주세요.` : `

성격검사 결과: 없음 (성격검사를 하지 않은 학생)
⚠️ 참고: 성격검사 결과가 없으므로 교우관계 선택 패턴만으로 분석합니다.`;

    return `
초등학생의 친구 선택 패턴을 분석하여 아래 10가지 관계 스타일 중 정확히 하나를 선택해주세요.

학생 정보:
- 학년: ${currentUser.grade}학년
- 반: ${currentUser.class}반${personalityInfo}

선택 패턴:
${JSON.stringify(choices, null, 2)}

학급 친구 수: ${RelationshipModule.classmates.length}명

⚠️ 중요: relationshipStyle 필드에는 반드시 아래 10개 키 중 하나만 사용해야 합니다 ⚠️

관계 스타일 분류 (10가지 - 키값을 정확히 사용하세요):
1. bridge_builder - 다리건설자형: 다양한 친구들과 골고루 연결되어 모두를 이어주는 스타일
2. reliable_supporter - 든든한지지자형: 친구들에게 믿음직한 도움을 주고 응원해주는 스타일
3. creative_leader - 창의적리더형: 참신한 아이디어와 리더십으로 친구들을 이끄는 스타일
4. warm_friend - 따뜻한친구형: 깊은 신뢰관계를 소중히 여기고 진심으로 친구를 대하는 스타일
5. growing_sprout - 성장하는새싹형: 매일 조금씩 성장하며 친구관계도 발전시키는 스타일
6. cheerful_companion - 유쾌한동반자형: 재미있는 활동의 중심이 되어 즐거움을 선사하는 스타일
7. quiet_sage - 조용한현자형: 깊이 있는 관찰과 지혜로운 조언으로 도움을 주는 스타일
8. active_explorer - 활발한탐험가형: 새로운 시도와 모험을 좋아하며 다양한 경험을 만드는 스타일
9. caring_angel - 배려깊은천사형: 세심한 관심과 도움으로 친구들을 보살피는 스타일
10. balanced_harmonizer - 균형잡힌조화자형: 상황에 맞는 유연한 대응으로 조화를 이루는 스타일

응답 예시:
{
  "relationshipStyle": "bridge_builder",
  "character": "다리건설자형",
  "description": "다양한 친구들과 골고루 연결되어 모두를 이어주는 특별한 능력을 가진 너!",
  "strengths": ["서로 다른 친구들을 자연스럽게 연결해주는 능력", "누구와도 쉽게 친해질 수 있는 사교성", "갈등이 생겼을 때 중간에서 해결해주는 지혜"],
  "missions": ["이번 주에 평소 잘 안 어울렸던 친구와 함께 놀아보기", "쉬는 시간에 혼자 있는 친구에게 먼저 다가가 말 걸어보기", "서로 다른 그룹의 친구들을 함께 모아 재미있는 활동 제안하기"],
  "practiceMethods": ["이번 달에는 새로운 친구와 대화 시작해보기", "친구들의 공통 관심사 찾아서 함께 활동하기", "갈등 상황에서 중재자 역할 연습하기"],
  "growthTip": "친구들의 관심사를 더 자세히 알아보고 공통점 찾아보기",
  "specialMessage": "너는 친구들 사이의 다리 역할을 하는 특별한 친구야!",
  "growthStory": "너는 다리건설자형으로서 친구들과 특별한 관계를 만들어가고 있어! 다양한 친구들과 골고루 연결되어 모두를 이어주는 특별한 능력을 가진 너! 지금까지 친구들과 함께한 소중한 순간들이 모여서 너만의 멋진 관계 스토리를 만들어가고 있어. 앞으로도 너의 특별한 능력을 발휘해서 더욱 따뜻하고 즐거운 친구 관계를 만들어갈 수 있을 거야!"
}

⚠️ 필수 규칙 ⚠️
1. relationshipStyle 필드에는 반드시 위의 10개 키값 중 하나만 사용 (bridge_builder, reliable_supporter, creative_leader, warm_friend, growing_sprout, cheerful_companion, quiet_sage, active_explorer, caring_angel, balanced_harmonizer)
2. leader, connector, helper 등 다른 키값 사용 절대 금지
3. JSON 형식으로만 응답
4. 모든 표현은 긍정적으로 작성
5. 초등학생이 이해하기 쉬운 언어 사용
`;
}

function generateEnglishAnalysisPrompt(currentUser, choices, personalityResult) {
    const personalityInfo = personalityResult ? `

Personality Test Results:
- Personality Type: ${personalityResult.personalityType || 'No information'}
- Main Characteristics: ${personalityResult.characteristics ? personalityResult.characteristics.join(', ') : 'No information'}
- Personality Scores: ${personalityResult.scores ? JSON.stringify(personalityResult.scores, null, 2) : 'No information'}

⚠️ Important: Please provide personalized practice methods (practiceMethods) based on the personality test results.
Consider this student's personality traits and relationship style to suggest specific, actionable methods.` : `

Personality Test Results: None (Student who did not take personality test)
⚠️ Note: Since there are no personality test results, analysis is based only on relationship choice patterns.`;

    return `
Please analyze the elementary student's friend selection patterns and choose exactly one of the 10 relationship styles below.

Student Information:
- Grade: Grade ${currentUser.grade}
- Class: Class ${currentUser.class}${personalityInfo}

Selection Patterns:
${JSON.stringify(choices, null, 2)}

Number of classmates: ${RelationshipModule.classmates.length} students

⚠️ Important: The relationshipStyle field must use exactly one of the 10 keys below ⚠️

Relationship Style Classification (10 types - use the exact key values):
1. bridge_builder - Bridge Builder Type: Connects various friends evenly and brings everyone together
2. reliable_supporter - Reliable Supporter Type: Provides trustworthy help and encouragement to friends
3. creative_leader - Creative Leader Type: Leads friends with innovative ideas and leadership
4. warm_friend - Warm Friend Type: Values deep trust relationships and treats friends sincerely
5. growing_sprout - Growing Sprout Type: Grows a little each day and develops friendships
6. cheerful_companion - Cheerful Companion Type: Becomes the center of fun activities and brings joy
7. quiet_sage - Quiet Sage Type: Helps with deep observation and wise advice
8. active_explorer - Active Explorer Type: Likes new attempts and adventures, creating various experiences
9. caring_angel - Caring Angel Type: Takes care of friends with detailed attention and help
10. balanced_harmonizer - Balanced Harmonizer Type: Achieves harmony with flexible responses to situations

Response Example:
{
  "relationshipStyle": "bridge_builder",
  "character": "Bridge Builder Type",
  "description": "You have a special ability to connect various friends evenly and bring everyone together!",
  "strengths": ["Ability to naturally connect different friends", "Sociability to easily become friends with anyone", "Wisdom to resolve conflicts in the middle"],
  "missions": ["Try playing with friends you don't usually hang out with this week", "Approach and talk to friends who are alone during break time", "Suggest fun activities by bringing together friends from different groups"],
  "practiceMethods": ["Start conversations with new friends this month", "Find common interests with friends and do activities together", "Practice being a mediator in conflict situations"],
  "growthTip": "Learn more about friends' interests and find common ground",
  "specialMessage": "You are a special friend who acts as a bridge between friends!",
  "growthStory": "You are a Bridge Builder Type who is building special relationships with friends! You have a special ability to connect various friends evenly and bring everyone together! The precious moments you've shared with friends so far are coming together to create your own wonderful relationship story. You'll be able to continue using your special abilities to create even warmer and more enjoyable friendships in the future!"
}

⚠️ Essential Rules ⚠️
1. The relationshipStyle field must use exactly one of the 10 key values above
2. Never use other key values like leader, connector, helper
3. Respond only in JSON format
4. Write all expressions positively
5. Use language that elementary students can easily understand
`;
}

function generateThaiAnalysisPrompt(currentUser, choices, personalityResult) {
    const personalityInfo = personalityResult ? `

ผลการทดสอบบุคลิกภาพ:
- ประเภทบุคลิกภาพ: ${personalityResult.personalityType || 'ไม่มีข้อมูล'}
- ลักษณะหลัก: ${personalityResult.characteristics ? personalityResult.characteristics.join(', ') : 'ไม่มีข้อมูล'}
- คะแนนบุคลิกภาพ: ${personalityResult.scores ? JSON.stringify(personalityResult.scores, null, 2) : 'ไม่มีข้อมูล'}

⚠️ สำคัญ: กรุณาให้วิธีปฏิบัติเฉพาะบุคคล (practiceMethods) โดยอิงจากผลการทดสอบบุคลิกภาพ
พิจารณาลักษณะบุคลิกภาพและสไตล์ความสัมพันธ์ของนักเรียนคนนี้เพื่อเสนอวิธีการที่เฉพาะเจาะจงและสามารถปฏิบัติได้จริง` : `

ผลการทดสอบบุคลิกภาพ: ไม่มี (นักเรียนที่ไม่ได้ทำการทดสอบบุคลิกภาพ)
⚠️ หมายเหตุ: เนื่องจากไม่มีผลการทดสอบบุคลิกภาพ จึงวิเคราะห์จากรูปแบบการเลือกความสัมพันธ์เท่านั้น`;

    return `
กรุณาวิเคราะห์รูปแบบการเลือกเพื่อนของนักเรียนประถมและเลือกสไตล์ความสัมพันธ์ที่ตรงที่สุดจาก 10 แบบด้านล่าง

ข้อมูลนักเรียน:
- ชั้น: ชั้นประถมศึกษาปีที่ ${currentUser.grade}
- ห้อง: ห้อง ${currentUser.class}${personalityInfo}

รูปแบบการเลือก:
${JSON.stringify(choices, null, 2)}

จำนวนเพื่อนร่วมชั้น: ${RelationshipModule.classmates.length} คน

⚠️ สำคัญ: ฟิลด์ relationshipStyle ต้องใช้คีย์จาก 10 ตัวเลือกด้านล่างเท่านั้น ⚠️

การจำแนกสไตล์ความสัมพันธ์ (10 แบบ - ใช้คีย์ที่ตรงตัว):
1. bridge_builder - นักสร้างสะพาน: เชื่อมต่อเพื่อนหลากหลายอย่างสมดุลและนำทุกคนมาร่วมกัน
2. reliable_supporter - ผู้สนับสนุนที่เชื่อถือได้: ให้ความช่วยเหลือและกำลังใจที่เชื่อถือได้แก่เพื่อน
3. creative_leader - ผู้นำที่สร้างสรรค์: นำเพื่อนด้วยไอเดียใหม่และความเป็นผู้นำ
4. warm_friend - เพื่อนที่อบอุ่น: ให้ความสำคัญกับความสัมพันธ์ที่ไว้วางใจลึกซึ้งและปฏิบัติต่อเพื่อนด้วยความจริงใจ
5. growing_sprout - หน่อไผ่ที่เติบโต: เติบโตทีละนิดทุกวันและพัฒนามิตรภาพ
6. cheerful_companion - เพื่อนร่วมทางที่ร่าเริง: เป็นศูนย์กลางของกิจกรรมสนุกสนานและนำความสุขมาให้
7. quiet_sage - นักปราชญ์เงียบ: ช่วยเหลือด้วยการสังเกตอย่างลึกซึ้งและคำแนะนำที่ชาญฉลาด
8. active_explorer - นักสำรวจที่กระตือรือร้น: ชอบการลองใหม่และการผจญภัย สร้างประสบการณ์หลากหลาย
9. caring_angel - นางฟ้าที่เอาใจใส่: ดูแลเพื่อนด้วยความใส่ใจและความช่วยเหลืออย่างละเอียด
10. balanced_harmonizer - ผู้สร้างความสามัคคีที่สมดุล: สร้างความสามัคคีด้วยการตอบสนองที่ยืดหยุ่นตามสถานการณ์

ตัวอย่างการตอบ:
{
  "relationshipStyle": "bridge_builder",
  "character": "นักสร้างสะพาน",
  "description": "คุณมีความสามารถพิเศษในการเชื่อมต่อเพื่อนหลากหลายอย่างสมดุลและนำทุกคนมาร่วมกัน!",
  "strengths": ["ความสามารถในการเชื่อมต่อเพื่อนที่แตกต่างกันอย่างธรรมชาติ", "ความเป็นมิตรที่ทำให้เป็นเพื่อนกับใครได้ง่าย", "ปัญญาในการแก้ไขความขัดแย้งจากตรงกลาง"],
  "missions": ["ลองเล่นกับเพื่อนที่ไม่ค่อยได้เล่นด้วยในสัปดาห์นี้", "เข้าไปคุยกับเพื่อนที่อยู่คนเดียวในเวลาพัก", "เสนอกิจกรรมสนุกสนานโดยรวมเพื่อนจากกลุ่มต่างๆ เข้าด้วยกัน"],
  "practiceMethods": ["เริ่มการสนทนากับเพื่อนใหม่ในเดือนนี้", "หาความสนใจร่วมกับเพื่อนและทำกิจกรรมด้วยกัน", "ฝึกเป็นคนกลางในสถานการณ์ขัดแย้ง"],
  "growthTip": "เรียนรู้เกี่ยวกับความสนใจของเพื่อนมากขึ้นและหาจุดร่วม",
  "specialMessage": "คุณเป็นเพื่อนพิเศษที่ทำหน้าที่เป็นสะพานเชื่อมระหว่างเพื่อน!",
  "growthStory": "คุณเป็นนักสร้างสะพานที่กำลังสร้างความสัมพันธ์พิเศษกับเพื่อน! คุณมีความสามารถพิเศษในการเชื่อมต่อเพื่อนหลากหลายอย่างสมดุลและนำทุกคนมาร่วมกัน! ช่วงเวลาอันมีค่าที่คุณได้แบ่งปันกับเพื่อนๆ มาจนถึงตอนนี้กำลังรวมตัวกันเพื่อสร้างเรื่องราวความสัมพันธ์ที่ยอดเยี่ยมของคุณเอง คุณจะสามารถใช้ความสามารถพิเศษของคุณต่อไปเพื่อสร้างมิตรภาพที่อบอุ่นและสนุกสนานยิ่งขึ้นในอนาคต!"
}

⚠️ กฎที่จำเป็น ⚠️
1. ฟิลด์ relationshipStyle ต้องใช้คีย์จาก 10 ตัวเลือกข้างต้นเท่านั้น
2. ห้ามใช้คีย์อื่นเช่น leader, connector, helper
3. ตอบเฉพาะในรูปแบบ JSON เท่านั้น
4. เขียนการแสดงออกทั้งหมดในแง่บวก
5. ใช้ภาษาที่นักเรียนประถมเข้าใจได้ง่าย
`;
}

/**
 * 기본 분석 결과 생성 (AI 실패 시)
 */
function generateDefaultAnalysis() {
    console.log('🔧 기본 분석 함수 시작');
    const choices = RelationshipModule.answers;
    console.log('🔧 분석할 선택 데이터:', choices);
    
    // 10가지 스타일 시스템을 사용하여 분석 (AI 실패 시 대체)
    console.log('🔧 analyzeRelationshipStyle 함수 존재 여부:', !!window.analyzeRelationshipStyle);
    
    const styleKey = window.analyzeRelationshipStyle ? 
        window.analyzeRelationshipStyle(choices) : 
        'balanced_harmonizer'; // 기본값
    
    console.log('🔧 기본 분석에서 선택된 스타일:', styleKey);
    
    console.log('🔧 getRelationshipStyleData 함수 존재 여부:', !!window.getRelationshipStyleData);
    
    const style = window.getRelationshipStyleData ? 
        window.getRelationshipStyleData(styleKey) : 
        window.RELATIONSHIP_STYLES['balanced_harmonizer'];
    
    console.log('🔧 스타일 데이터:', style);
    
    const result = {
        relationshipStyle: styleKey,
        character: style.name,
        description: style.description,
        strengths: style.abilities || ["친구와의 관계를 소중히 여기는 마음", "따뜻한 배려심", "성장하려는 의지"],
        missions: style.practiceMethods || ["친구에게 먼저 인사하기", "친구의 이야기 잘 들어주기", "함께 놀 수 있는 활동 제안하기"],
        growthTip: style.growthMethods ? style.growthMethods[0] : "친구들과의 관계를 소중히 여기고 더욱 따뜻한 마음으로 대해보세요!",
        specialMessage: "당신은 정말 멋진 친구예요! 계속해서 좋은 관계를 만들어가세요!"
    };
    
    console.log('🔧 기본 분석 최종 결과:', result);
    return result;
}

/**
 * 분석 결과 검증 및 보완
 */
function validateAndEnhanceAnalysis(analysisResult) {
    // 필수 필드 확인
    const requiredFields = ['relationshipStyle', 'character', 'description', 'strengths', 'missions', 'growthTip'];
    const missingFields = requiredFields.filter(field => !analysisResult[field]);
    
    if (missingFields.length > 0) {
        console.warn('분석 결과 필수 필드 누락:', missingFields);
        return generateDefaultAnalysis();
    }
    
    // 10가지 스타일 시스템에서 관계 스타일 유효성 검사
    const validStyles = ['bridge_builder', 'reliable_supporter', 'creative_leader', 'warm_friend', 
                        'growing_sprout', 'cheerful_companion', 'quiet_sage', 'active_explorer', 
                        'caring_angel', 'balanced_harmonizer'];
    
    // AI가 잘못된 스타일을 선택한 경우 매핑
    const styleMapping = {
        'leader': 'creative_leader',
        'connector': 'bridge_builder',
        'deepFriend': 'warm_friend',
        'helper': 'caring_angel',
        'creative': 'creative_leader',
        'thoughtful': 'quiet_sage',
        'supporter': 'reliable_supporter',
        'harmonizer': 'balanced_harmonizer',
        'explorer': 'active_explorer',
        'companion': 'cheerful_companion'
    };
    
    if (!validStyles.includes(analysisResult.relationshipStyle)) {
        console.warn('유효하지 않은 관계 스타일:', analysisResult.relationshipStyle);
        
        // 매핑 테이블에서 찾기
        const mappedStyle = styleMapping[analysisResult.relationshipStyle];
        if (mappedStyle) {
            console.log('스타일 매핑:', analysisResult.relationshipStyle, '→', mappedStyle);
            analysisResult.relationshipStyle = mappedStyle;
        } else {
            console.log('매핑되지 않은 스타일, 기본값 사용:', analysisResult.relationshipStyle);
            analysisResult.relationshipStyle = 'balanced_harmonizer';
        }
    }
    
    // 배열 필드 검증
    if (!Array.isArray(analysisResult.strengths)) {
        const style = window.getRelationshipStyleData ? 
            window.getRelationshipStyleData(analysisResult.relationshipStyle) : null;
        analysisResult.strengths = style?.abilities || ["친구와의 관계를 소중히 여기는 마음", "따뜻한 배려심", "성장하려는 의지"];
    }
    
    if (!Array.isArray(analysisResult.missions)) {
        const style = window.getRelationshipStyleData ? 
            window.getRelationshipStyleData(analysisResult.relationshipStyle) : null;
        analysisResult.missions = style?.practiceMethods || ["친구에게 먼저 인사하기", "친구의 이야기 잘 들어주기", "함께 놀 수 있는 활동 제안하기"];
    }
    
    return analysisResult;
}

/**
 * 성격 기반 친구 추천 생성
 */
async function generatePersonalityBasedRecommendations() {
    try {
        if (!RelationshipModule.personalityResult) {
            console.log('🔧 성격돋보기 결과 없음 - 추천 불가');
            return null;
        }
        
        // 🔧 친구추천 생성 전 최신 학급 친구 목록 다시 로드
        console.log('🔧 친구추천 생성을 위해 최신 학급 친구 목록 로드');
        await loadClassmates();
        console.log('🔧 최신 친구 목록 로드 완료:', RelationshipModule.classmates.length + '명');
        
        // 학급 성격돋보기 참여율 확인
        const participationData = await checkClassPersonalityParticipation();
        console.log('🔧 친구 추천 생성 시 참여율 확인:', participationData);
        
        if (!participationData.isRecommendationAvailable) {
            console.log(`🔧 참여율 부족 (${participationData.participationRate.toFixed(1)}%) - 친구 추천 생성하지 않음`);
            return null;
        }
        
        // 반 친구들의 성격 결과와 교우관계지도 결과 조회
        const classmatesPersonality = await getClassmatesPersonalityResults();
        const classmatesRelationship = await getClassmatesRelationshipResults();
        
        if (classmatesPersonality.length === 0) {
            console.log('🔧 반 친구들의 성격 결과 없음 - 추천 불가');
            return null;
        }
        
        console.log(`🔧 성격 기반 친구 추천 생성 시작 - 참여율: ${participationData.participationRate.toFixed(1)}%, 분석 가능한 친구: ${classmatesPersonality.length}명`);
        
        const recommendationPrompt = generateFriendRecommendationPrompt(classmatesPersonality, classmatesRelationship);
        const response = await window.callGeminiAPI(recommendationPrompt, {
            temperature: 0.3,
            maxRetries: 3
        });
        
        let recommendations;
        try {
            // 🔧 마크다운 코드 블록 제거 및 JSON 추출
            let cleanResponse = response.trim();
            
            // ```json ... ``` 형태의 코드 블록 제거
            if (cleanResponse.includes('```json')) {
                const jsonMatch = cleanResponse.match(/```json\s*([\s\S]*?)\s*```/);
                if (jsonMatch) {
                    cleanResponse = jsonMatch[1].trim();
                }
            } else if (cleanResponse.includes('```')) {
                const codeMatch = cleanResponse.match(/```\s*([\s\S]*?)\s*```/);
                if (codeMatch) {
                    cleanResponse = codeMatch[1].trim();
                }
            }
            
            // JSON 객체만 추출 (첫 번째 { 부터 마지막 } 까지)
            const firstBrace = cleanResponse.indexOf('{');
            const lastBrace = cleanResponse.lastIndexOf('}');
            
            if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
                cleanResponse = cleanResponse.substring(firstBrace, lastBrace + 1);
            }
            
            // 앞뒤 공백 제거
            cleanResponse = cleanResponse.trim();
            
            console.log('🔧 정리된 응답:', cleanResponse);
            recommendations = JSON.parse(cleanResponse);
            
            // OOO를 실제 이름으로 교체
            recommendations = replaceOOOWithRealNames(recommendations);
            
            // 기존 친구 추천 제거됨
            if (recommendations.new && recommendations.new.length > 6) {
                recommendations.new = recommendations.new.slice(0, 6);
                console.log('🔧 새로운 친구 추천을 6명으로 제한');
            }
            
        } catch (parseError) {
            console.warn('친구 추천 응답 파싱 실패:', parseError);
            console.warn('원본 응답:', response);
            console.warn('정리된 응답:', cleanResponse);
            return null;
        }
        
        return recommendations;
        
    } catch (error) {
        console.error('성격 기반 친구 추천 오류:', error);
        return null;
    }
}

/**
 * OOO를 실제 학생 이름으로 교체
 */
function replaceOOOWithRealNames(recommendations) {
    if (!recommendations) return recommendations;
    
    const currentUser = RelationshipModule.currentUser;
    const currentUserName = currentUser?.name || '학생';
    
    // 학번으로 이름을 찾는 함수
    function getNameByNumber(studentNumber) {
        const classmate = RelationshipModule.classmates.find(c => c.studentNumber == studentNumber);
        return classmate?.name || `${studentNumber}번`;
    }
    
    // 텍스트에서 OOO를 실제 이름으로 교체하는 함수
    function replaceOOOInText(text, targetStudentNumber) {
        if (!text || typeof text !== 'string') return text;
        
        const targetName = getNameByNumber(targetStudentNumber);
        let result = text;
        
        // 1. 명확한 패턴들 먼저 처리
        // "OOO(8번 학생 이름)" 같은 패턴
        const numberPattern = /OOO\((\d+)번[^)]*\)/g;
        result = result.replace(numberPattern, (match, number) => {
            return getNameByNumber(parseInt(number));
        });
        
        // "OOO(학생 이름)" -> 현재 학생 이름
        result = result.replace(/OOO\([^)]*학생[^)]*이름[^)]*\)/g, currentUserName);
        result = result.replace(/OOO\([^)]*학생[^)]*\)/g, currentUserName);
        
        // 2. 문맥을 고려한 OOO 교체
        // 두 명의 학생이 언급되는 경우를 처리
        const sentences = result.split(/[.!?]\s*/);
        
        sentences.forEach((sentence, index) => {
            if (sentence.includes('OOO')) {
                // 현재 학생과 대상 학생을 구분하여 교체
                let updatedSentence = sentence;
                
                // 첫 번째 OOO는 보통 현재 학생
                // 두 번째 OOO는 보통 대상 친구
                const oooCount = (sentence.match(/OOO/g) || []).length;
                
                if (oooCount === 1) {
                    // OOO가 하나만 있는 경우 - 문맥에 따라 판단
                    if (sentence.includes('에게') || sentence.includes('한테') || sentence.includes('와') || sentence.includes('과')) {
                        // 대상을 지칭하는 경우가 많음
                        updatedSentence = updatedSentence.replace(/OOO/, targetName);
                    } else {
                        // 주어를 지칭하는 경우가 많음  
                        updatedSentence = updatedSentence.replace(/OOO/, currentUserName);
                    }
                } else if (oooCount === 2) {
                    // OOO가 두 개인 경우 - 첫 번째는 현재 학생, 두 번째는 대상 친구
                    updatedSentence = updatedSentence.replace(/OOO/, currentUserName);
                    updatedSentence = updatedSentence.replace(/OOO/, targetName);
                } else if (oooCount > 2) {
                    // 3개 이상인 경우 - 교대로 교체
                    let currentReplace = true; // true: 현재 학생, false: 대상 친구
                    updatedSentence = updatedSentence.replace(/OOO/g, () => {
                        const name = currentReplace ? currentUserName : targetName;
                        currentReplace = !currentReplace;
                        return name;
                    });
                }
                
                sentences[index] = updatedSentence;
            }
        });
        
        result = sentences.join('. ');
        
        // 3. 남은 OOO가 있다면 대상 친구 이름으로 교체
        result = result.replace(/OOO/g, targetName);
        
        return result;
    }
    
    // existing 배열 처리 (제거됨)
    if (false && recommendations.existing && Array.isArray(recommendations.existing)) {
        recommendations.existing.forEach(item => {
            if (item.reason) {
                item.reason = replaceOOOInText(item.reason, item.studentNumber);
            }
            if (item.activities && Array.isArray(item.activities)) {
                item.activities = item.activities.map(activity => replaceOOOInText(activity, item.studentNumber));
            }
        });
    }
    
    // new 배열 처리
    if (recommendations.new && Array.isArray(recommendations.new)) {
        recommendations.new.forEach(item => {
            if (item.reason) {
                item.reason = replaceOOOInText(item.reason, item.studentNumber);
            }
            if (item.approachTips && Array.isArray(item.approachTips)) {
                item.approachTips = item.approachTips.map(tip => replaceOOOInText(tip, item.studentNumber));
            }
        });
    }
    
    console.log('🔧 OOO 교체 완료된 추천 결과:', recommendations);
    return recommendations;
}

/**
 * 반 친구들의 교우관계지도 결과 조회
 */
async function getClassmatesRelationshipResults() {
    try {
        const currentUser = RelationshipModule.currentUser;
        console.log('🔧 반 친구들 교우관계지도 결과 조회 시작');
        
        // 🔧 현재 학급에 실제로 존재하는 학생 번호들 추출
        const currentClassmateNumbers = RelationshipModule.classmates.map(c => c.studentNumber);
        console.log('🔧 현재 학급 학생 번호들:', currentClassmateNumbers);
        
        // 같은 반 학생들의 교우관계지도 결과 조회
        const relationshipQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', currentUser.grade),
            window.where('class', '==', currentUser.class),
            window.orderBy('testDate', 'desc')
        );
        
        const snapshot = await window.getDocs(relationshipQuery);
        const relationshipResults = [];
        const seenStudents = new Set();
        
        snapshot.forEach((doc) => {
            const data = doc.data();
            const studentNumber = extractStudentNumberFromId(data.studentId);
            
            // 🔧 현재 학급에 존재하는 학생이고 중복이 아닌 경우만 포함
            if (studentNumber && 
                currentClassmateNumbers.includes(studentNumber) && 
                !seenStudents.has(studentNumber)) {
                seenStudents.add(studentNumber);
                relationshipResults.push({
                    studentId: data.studentId,
                    studentNumber: studentNumber,
                    relationshipStyle: data.relationshipStyle,
                    choices: data.choices,
                    analysis: data.analysis,
                    testDate: data.testDate
                });
                console.log(`🔧 교우관계지도 결과 포함: ${studentNumber}번`);
            } else if (studentNumber && !currentClassmateNumbers.includes(studentNumber)) {
                console.log(`🔧 전학간 학생 데이터 제외: ${studentNumber}번`);
            }
        });
        
        console.log('🔧 현재 학급 친구들 교우관계지도 결과:', relationshipResults.length + '명');
        return relationshipResults;
        
    } catch (error) {
        console.error('반 친구들 교우관계지도 결과 조회 오류:', error);
        return [];
    }
}

/**
 * 반 친구들의 성격 결과 조회
 */
async function getClassmatesPersonalityResults() {
    try {
        const currentUser = RelationshipModule.currentUser;
        console.log('🔧 반 친구들 성격 결과 조회 시작');
        console.log('🔧 현재 사용자:', currentUser);
        console.log('🔧 반 친구들 수:', RelationshipModule.classmates.length);
        
        const classmateIds = RelationshipModule.classmates.map(c => 
            createStudentId({
                school: currentUser.school,
                grade: currentUser.grade,
                class: currentUser.class,
                studentNumber: c.studentNumber
            })
        );
        
        console.log('🔧 생성된 반 친구 ID들:', classmateIds);
        
        if (classmateIds.length === 0) {
            console.log('🔧 반 친구 ID 없음 - 빈 배열 반환');
            return [];
        }
        
        // 🔧 먼저 studentId 방식으로 조회
        console.log('🔧 성격돋보기 결과 조회 (studentId 방식)');
        const personalityQuery1 = window.query(
            window.collection(window.db, 'personalityResults'),
            window.where('studentId', 'in', classmateIds.slice(0, 10)) // Firestore 제한
        );
        
        const snapshot1 = await window.getDocs(personalityQuery1);
        console.log(`🔧 studentId 방식 조회 결과: ${snapshot1.size}개`);
        
        // 🔧 대안: 개별 필드로 조회 (같은 학급 전체)
        console.log('🔧 성격돋보기 결과 조회 (개별 필드 방식)');
        const personalityQuery2 = window.query(
            window.collection(window.db, 'personalityResults'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', currentUser.grade),
            window.where('class', '==', currentUser.class)
        );
        
        const snapshot2 = await window.getDocs(personalityQuery2);
        console.log(`🔧 개별 필드 방식 조회 결과: ${snapshot2.size}개`);
        
        // 더 많은 결과를 가진 쪽을 사용
        const snapshot = snapshot1.size > snapshot2.size ? snapshot1 : snapshot2;
        console.log(`🔧 최종 사용할 결과: ${snapshot.size}개 (${snapshot1.size > snapshot2.size ? 'studentId' : '개별 필드'} 방식)`);
        
        const results = [];
        
        snapshot.forEach(doc => {
            const data = doc.data();
            console.log('🔧 문서 요약:', {
                id: doc.id,
                studentId: data.studentId,
                hasBig5Scores: !!data.big5Scores,
                hasAiResults: !!data.aiResults,
                hasScores: !!data.scores,
                hasAnalysisResults: !!data.analysisResults,
                hasPersonalityType: !!data.personalityType,
                testDate: data.testDate,
                timestamp: data.timestamp,
                school: data.school,
                grade: data.grade,
                class: data.class,
                studentNumber: data.studentNumber,
                allKeys: Object.keys(data)
            });
            
            // 🔧 aiResults와 scores 내부 구조 확인
            if (data.aiResults) {
                console.log('🔧 aiResults 구조:', {
                    keys: Object.keys(data.aiResults),
                    hasBig5: !!data.aiResults.big5Scores,
                    hasScores: !!data.aiResults.scores,
                    hasAnalysis: !!data.aiResults.analysis,
                    content: data.aiResults
                });
            }
            
            if (data.scores) {
                console.log('🔧 scores 구조:', {
                    keys: Object.keys(data.scores),
                    content: data.scores
                });
            }
            
            // 🔧 현재 사용자는 제외 (본인 제외)
            const isCurrentUser = data.studentNumber === currentUser.studentNumber || 
                                 data.studentNumber === currentUser.number;
            
            // 🔧 현재 학급에 실제로 존재하는 학생인지 확인
            const currentClassmateNumbers = RelationshipModule.classmates.map(c => c.studentNumber);
            const isCurrentClassmate = currentClassmateNumbers.includes(data.studentNumber);
            
            // 🔧 다양한 성격 데이터 형태 지원
            let personalityScores = null;
            
            if (data.big5Scores) {
                personalityScores = data.big5Scores;
                console.log('🔧 big5Scores 발견');
            } else if (data.scores) {
                personalityScores = data.scores;
                console.log('🔧 scores 발견');
            } else if (data.aiResults && data.aiResults.big5Scores) {
                personalityScores = data.aiResults.big5Scores;
                console.log('🔧 aiResults.big5Scores 발견');
            } else if (data.aiResults && data.aiResults.scores) {
                personalityScores = data.aiResults.scores;
                console.log('🔧 aiResults.scores 발견');
            } else if (data.analysisResults && data.analysisResults.big5Scores) {
                personalityScores = data.analysisResults.big5Scores;
                console.log('🔧 analysisResults.big5Scores 발견');
            } else if (data.analysisResults && data.analysisResults.scores) {
                personalityScores = data.analysisResults.scores;
                console.log('🔧 analysisResults.scores 발견');
            } else if (data.personalityType) {
                // personalityType이 있으면 기본 점수 생성
                personalityScores = generateDefaultBig5Scores(data.personalityType);
                console.log('🔧 personalityType 기반 점수 생성');
            }
            
            // 🔧 현재 학급에 존재하는 학생이고 본인이 아닌 경우만 포함
            if (personalityScores && !isCurrentUser && data.studentNumber && isCurrentClassmate) {
                console.log(`🔧 성격 결과 포함: ${data.studentNumber}번`);
            } else if (personalityScores && !isCurrentUser && data.studentNumber && !isCurrentClassmate) {
                console.log(`🔧 전학간 학생 성격 데이터 제외: ${data.studentNumber}번`);
            }
            
            if (personalityScores && !isCurrentUser && data.studentNumber && isCurrentClassmate) {
                results.push({
                    studentId: data.studentId || `${data.school}_${data.grade}_${data.class}_${data.studentNumber}`,
                    studentNumber: data.studentNumber,
                    scores: personalityScores,
                    testDate: data.testDate || data.timestamp,
                    name: data.name,
                    personalityType: data.personalityType
                });
                console.log(`🔧 유효한 친구 데이터 추가: ${data.studentNumber}번`);
            } else if (isCurrentUser) {
                console.log('🔧 현재 사용자 데이터 - 제외됨');
            } else if (!personalityScores) {
                console.log('🔧 성격 점수 데이터 없음 - 제외됨');
            } else if (!data.studentNumber) {
                console.log('🔧 studentNumber 없음 - 제외됨');
            }
        });
        
        console.log(`🔧 유효한 성격 결과: ${results.length}개`);
        console.log('🔧 결과 상세:', results);
        
        return results;
        
    } catch (error) {
        console.error('반 친구들 성격 결과 조회 오류:', error);
        return [];
    }
}

/**
 * personalityType 기반으로 기본 Big5 점수 생성
 */
function generateDefaultBig5Scores(personalityType) {
    // 기본 점수 (중간값)
    const defaultScores = {
        openness: 50,
        conscientiousness: 50,
        extraversion: 50,
        agreeableness: 50,
        neuroticism: 50
    };
    
    // personalityType에 따른 조정 (간단한 매핑)
    if (typeof personalityType === 'string') {
        const type = personalityType.toLowerCase();
        
        if (type.includes('외향') || type.includes('활발')) {
            defaultScores.extraversion = 70;
        } else if (type.includes('내향') || type.includes('조용')) {
            defaultScores.extraversion = 30;
        }
        
        if (type.includes('성실') || type.includes('꼼꼼')) {
            defaultScores.conscientiousness = 70;
        }
        
        if (type.includes('개방') || type.includes('창의')) {
            defaultScores.openness = 70;
        }
        
        if (type.includes('친화') || type.includes('협력')) {
            defaultScores.agreeableness = 70;
        }
    }
    
    console.log(`🔧 ${personalityType} → 기본 점수 생성:`, defaultScores);
    return defaultScores;
}

/**
 * 학급 성격돋보기 참여율 확인 (전체 학생 대상)
 */
async function checkClassPersonalityParticipation() {
    try {
        const currentUser = RelationshipModule.currentUser;
        
        // 🔧 학급 전체 학생 수 계산 - 교사 모드와 학생 모드 구별
        let totalStudents = 1; // 기본값
        
        if (RelationshipModule.classmates && RelationshipModule.classmates.length > 0) {
            // 학생 모드: classmates 기반 계산
            const classmatesCount = RelationshipModule.classmates.length;
            totalStudents = classmatesCount + 1; // 본인 포함
            console.log(`🔧 학생 모드 - classmates 기반: ${totalStudents}명 (classmates: ${classmatesCount}명 + 본인: 1명)`);
        } else {
            // 교사 모드 또는 classmates 없음: 실제 학급 학생 수 조회
            console.log('🔧 교사 모드 또는 classmates 없음 - 실제 학급 학생 수 조회');
            try {
                const studentsQuery = window.query(
                    window.collection(window.db, 'students'),
                    window.where('school', '==', currentUser.school),
                    window.where('grade', '==', currentUser.grade),
                    window.where('class', '==', currentUser.class)
                );
                const studentsSnapshot = await window.getDocs(studentsQuery);
                totalStudents = studentsSnapshot.size;
                console.log(`🔧 실제 학급 학생 수 조회 결과: ${totalStudents}명`);
            } catch (error) {
                console.error('🔧 학급 학생 수 조회 오류:', error);
                // 폴백: personalityResults에서 해당 학급의 고유 학생 수 계산
                const personalityQuery = window.query(
                    window.collection(window.db, 'personalityResults'),
                    window.where('school', '==', currentUser.school),
                    window.where('grade', '==', currentUser.grade),
                    window.where('class', '==', currentUser.class)
                );
                const personalitySnapshot = await window.getDocs(personalityQuery);
                const uniqueStudents = new Set();
                personalitySnapshot.forEach(doc => {
                    const data = doc.data();
                    if (data.studentNumber) {
                        uniqueStudents.add(data.studentNumber);
                    }
                });
                totalStudents = Math.max(uniqueStudents.size, 1); // 최소 1명
                console.log(`🔧 폴백 - personalityResults 기반 고유 학생 수: ${totalStudents}명`);
            }
        }
        
        console.log('🔧 학급 성격돋보기 참여율 확인 시작');
        console.log('🔧 현재 사용자 정보:', {
            school: currentUser.school,
            grade: currentUser.grade,
            class: currentUser.class,
            studentNumber: currentUser.studentNumber || currentUser.number
        });
        console.log(`🔧 최종 전체 학생 수: ${totalStudents}명`);
        
        // 🔧 학급 전체 학생들의 성격돋보기 완료 여부 확인
        const classQuery = window.query(
            window.collection(window.db, 'personalityResults'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', currentUser.grade),
            window.where('class', '==', currentUser.class)
        );
        
        const querySnapshot = await window.getDocs(classQuery);
        const completedStudents = new Set(); // 중복 제거를 위한 Set
        let invalidDataCount = 0; // 잘못된 데이터 개수 추적
        
        console.log(`🔧 personalityResults 컬렉션에서 조회된 문서 수: ${querySnapshot.size}개`);
        
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            
            // 🔧 필수 필드가 누락되거나 null인 데이터는 제외
            if (!data.studentNumber || 
                data.studentNumber === null || 
                data.studentNumber === undefined ||
                !data.school || 
                !data.grade || 
                !data.class) {
                invalidDataCount++;
                console.log('🔧 잘못된 데이터 발견:', {
                    studentNumber: data.studentNumber,
                    school: data.school,
                    grade: data.grade,
                    class: data.class
                });
                return; // 이 레코드는 건너뛰기
            }
            
            // 학생 식별자 생성 (학번 기준)
            const studentId = `${data.school}_${data.grade}_${data.class}_${data.studentNumber}`;
            completedStudents.add(studentId);
            console.log(`🔧 유효한 성격돋보기 완료 학생: ${data.studentNumber}번 - ${data.name || '이름없음'}`);
        });
        
        // 🔧 잘못된 데이터가 있으면 한 번만 요약해서 출력
        if (invalidDataCount > 0) {
            console.warn(`⚠️ 잘못된 성격돋보기 데이터 ${invalidDataCount}개 발견됨 (studentNumber null). Firebase 정리 필요.`);
        }
        
        const completedCount = completedStudents.size;
        const participationRate = totalStudents > 0 ? (completedCount / totalStudents) * 100 : 0;
        
        console.log('🔧 학급 성격돋보기 참여 현황 (최종):');
        console.log(`  - 전체 학생 수: ${totalStudents}명`);
        console.log(`  - 완료한 학생 수: ${completedCount}명`);
        console.log(`  - 완료한 학생들:`, Array.from(completedStudents));
        console.log(`  - 참여율: ${participationRate.toFixed(1)}%`);
        
        return {
            totalStudents,
            completedCount,
            participationRate,
            isRecommendationAvailable: participationRate >= 80 // 80% 이상 참여 시 추천 가능
        };
        
    } catch (error) {
        console.error('학급 성격돋보기 참여율 확인 오류:', error);
        return {
            totalStudents: 1,
            completedCount: 0,
            participationRate: 0,
            isRecommendationAvailable: false
        };
    }
}

/**
 * 친구 추천 프롬프트 생성 (언어별)
 */
function generateFriendRecommendationPrompt(classmatesPersonality, classmatesRelationship) {
    // 사용자 언어 확인
    const currentLanguage = window.I18n?.currentLanguage || 'ko';
    
    // 언어별 프롬프트 생성
    if (currentLanguage === 'en') {
        return generateEnglishFriendRecommendationPrompt(classmatesPersonality, classmatesRelationship);
    } else if (currentLanguage === 'th') {
        return generateThaiFriendRecommendationPrompt(classmatesPersonality, classmatesRelationship);
    } else {
        return generateKoreanFriendRecommendationPrompt(classmatesPersonality, classmatesRelationship);
    }
}

/**
 * 한국어 친구 추천 프롬프트 생성
 */
function generateKoreanFriendRecommendationPrompt(classmatesPersonality, classmatesRelationship) {
    console.log('🔧 현재 사용자 성격 결과 구조:', RelationshipModule.personalityResult);
    
    // 🔧 안전한 성격 점수 추출
    let myPersonality = null;
    if (RelationshipModule.personalityResult) {
        if (RelationshipModule.personalityResult.big5Scores) {
            myPersonality = RelationshipModule.personalityResult.big5Scores;
            console.log('🔧 big5Scores 사용');
        } else if (RelationshipModule.personalityResult.scores) {
            myPersonality = RelationshipModule.personalityResult.scores;
            console.log('🔧 scores 사용');
        } else if (RelationshipModule.personalityResult.aiResults && RelationshipModule.personalityResult.aiResults.big5Scores) {
            myPersonality = RelationshipModule.personalityResult.aiResults.big5Scores;
            console.log('🔧 aiResults.big5Scores 사용');
        } else if (RelationshipModule.personalityResult.aiResults && RelationshipModule.personalityResult.aiResults.scores) {
            myPersonality = RelationshipModule.personalityResult.aiResults.scores;
            console.log('🔧 aiResults.scores 사용');
        }
    }
    
    if (!myPersonality) {
        console.error('🔧 현재 사용자의 성격 점수를 찾을 수 없음');
        throw new Error('현재 사용자의 성격 점수 데이터가 없습니다.');
    }
    
    console.log('🔧 사용할 성격 점수:', myPersonality);
    const existingChoices = RelationshipModule.answers;
    
    // 학번으로 성격 데이터와 관계 데이터 매핑 및 이름 정보 포함
    const personalityMap = {};
    const relationshipMap = {};
    const friendNames = {};
    
    // 친구들의 이름 매핑
    RelationshipModule.classmates.forEach(classmate => {
        friendNames[classmate.studentNumber] = classmate.name;
    });
    
    // 성격 데이터 매핑
    classmatesPersonality.forEach(data => {
        const studentNumber = extractStudentNumberFromId(data.studentId);
        if (studentNumber) {
            personalityMap[studentNumber] = data.scores;
        }
    });
    
    // 교우관계지도 데이터 매핑
    classmatesRelationship.forEach(data => {
        if (data.studentNumber) {
            relationshipMap[data.studentNumber] = {
                relationshipStyle: data.relationshipStyle,
                choices: data.choices,
                choiceCount: Object.values(data.choices || {}).flat().length,
                diversityScore: Object.keys(data.choices || {}).length
            };
        }
    });
    
    const currentUser = RelationshipModule.currentUser;
    
    return `
교우관계지도 검사 결과와 Big5 성격 검사 결과를 종합적으로 분석하여 
기존 친한 친구들과 새로운 친구 후보를 구분하여 추천해주세요.
서로 긍정적으로 선택한 친구들은 이미 친할 확률이 높으므로 기존 친구로 분류하고,
나머지 모든 관계(일방향, 미선택)를 대상으로 새로운 친구를 추천해주세요.

현재 학생 정보:
- 이름: ${currentUser.name || '학생'}
- 학번: ${currentUser.studentNumber || currentUser.number}번

현재 학생 성격 점수 (1-5점 및 백분율):
- 외향성: ${myPersonality.extraversion || myPersonality.외향성 || 3}점 (${Math.round(((myPersonality.extraversion || myPersonality.외향성 || 3) - 1) / 4 * 100)}%)
- 친화성: ${myPersonality.agreeableness || myPersonality.호감성 || 3}점 (${Math.round(((myPersonality.agreeableness || myPersonality.호감성 || 3) - 1) / 4 * 100)}%)
- 성실성: ${myPersonality.conscientiousness || myPersonality.성실성 || 3}점 (${Math.round(((myPersonality.conscientiousness || myPersonality.성실성 || 3) - 1) / 4 * 100)}%)
- 정서안정성: ${5 - (myPersonality.neuroticism || myPersonality.신경성 || 3)}점 (${Math.round(((5 - (myPersonality.neuroticism || myPersonality.신경성 || 3)) - 0) / 4 * 100)}%)
- 개방성: ${myPersonality.openness || myPersonality.개방성 || 3}점 (${Math.round(((myPersonality.openness || myPersonality.개방성 || 3) - 1) / 4 * 100)}%)

⚠️ 성격 점수 해석 가이드라인 ⚠️
- 0-25%: 매우 낮음 (해당 특성이 매우 약함)
- 26-45%: 낮음 (해당 특성이 약함)  
- 46-55%: 보통 (해당 특성이 평균적)
- 56-75%: 높음 (해당 특성이 강함)
- 76-100%: 매우 높음 (해당 특성이 매우 강함)

예시: 외향성 30%라면 "내향적인 성격", 정서안정성 33%라면 "감정이 풍부한 성격"으로 해석

현재 학생의 교우관계지도 검사 결과:
- 관계 스타일: ${RelationshipModule.lastResult?.relationshipStyle || '미확인'}
- 친구 선택 패턴: ${JSON.stringify(existingChoices, null, 2)}
- 선택한 친구 수: ${Object.values(existingChoices).flat().length}명
- 선택 다양성: ${Object.keys(existingChoices).length}개 영역

반 친구들 이름 정보:
${JSON.stringify(friendNames, null, 2)}

반 친구들 성격 데이터:
${JSON.stringify(personalityMap, null, 2)}

반 친구들 교우관계지도 데이터:
${JSON.stringify(relationshipMap, null, 2)}

새로운 친구 발굴 중심:
- **새로운 인연 발굴**: 아직 친하지 않지만 성격적으로 잘 맞을 수 있는 친구들 중심 추천
- **관계 발전 가능성**: 성격 궁합과 관계 발전 가능성을 기준으로 평가

응답 형식 (JSON):
{
  "new": [
    {
      "studentNumber": 12,
      "compatibility": 88,
      "reason": "수진이는 너와 다른 성격이지만 그래서 더 좋은 친구가 될 수 있어! 네가 활발할 때 수진이가 차분하게 균형을 맞춰줄 수 있거든.",
      "approachTips": ["먼저 웃으면서 인사해보기", "수진이가 좋아하는 책이나 그림에 관심 보이기"]
    }
  ]
}

분석 기준:
1. **교우관계지도 분석**: 학생의 관계 스타일, 선택 패턴, 선택 다양성 고려
2. **성격 궁합 분석**: Big5 성격 요소 간 호환성 및 상호 보완성 분석
3. **관계 발전 가능성**: 성격 궁합과 새로운 관계 형성 가능성 평가

추천 조건:
- **새로운 친구 (new)**: 아직 친하지 않은 모든 친구들을 대상으로 분석하여 추천 (최대 4명)
  * 성격 궁합과 관계 발전 가능성을 중점 분석하여 새로운 인연 발굴
  * 다양한 성격 유형의 친구들을 균형있게 추천
- 교우관계 패턴과 성격 특성을 모두 반영한 구체적 이유 제시
- 구체적이고 실행 가능한 친해지는 방법 제시
- 모든 내용 초등학생 눈높이로 작성
- 관계 스타일과 성격 차이를 장점으로 승화하여 설명
- 자연스럽고 친근한 표현 사용: "너", "네가", "${currentUser.name || '너'}" 등을 적절히 섞어서 사용
- "학생이"라는 부자연스러운 표현은 사용하지 말고, 실제 이름이나 "너" 같은 친근한 표현 사용
- reason과 approachTips에서 현재 학생과 친구의 실제 이름을 모두 사용하되, 자연스러운 문체로 작성
- JSON 형식으로만 응답
`;
}

/**
 * 영어 친구 추천 프롬프트 생성
 */
function generateEnglishFriendRecommendationPrompt(classmatesPersonality, classmatesRelationship) {
    console.log('🔧 Current user personality result structure:', RelationshipModule.personalityResult);
    
    // 🔧 Safe personality score extraction
    let myPersonality = null;
    if (RelationshipModule.personalityResult) {
        if (RelationshipModule.personalityResult.big5Scores) {
            myPersonality = RelationshipModule.personalityResult.big5Scores;
            console.log('🔧 Using big5Scores');
        } else if (RelationshipModule.personalityResult.scores) {
            myPersonality = RelationshipModule.personalityResult.scores;
            console.log('🔧 Using scores');
        } else if (RelationshipModule.personalityResult.aiResults && RelationshipModule.personalityResult.aiResults.big5Scores) {
            myPersonality = RelationshipModule.personalityResult.aiResults.big5Scores;
            console.log('🔧 Using aiResults.big5Scores');
        } else if (RelationshipModule.personalityResult.aiResults && RelationshipModule.personalityResult.aiResults.scores) {
            myPersonality = RelationshipModule.personalityResult.aiResults.scores;
            console.log('🔧 Using aiResults.scores');
        }
    }
    
    if (!myPersonality) {
        console.error('🔧 Cannot find current user personality scores');
        throw new Error('Current user personality score data is missing.');
    }
    
    console.log('🔧 Personality scores to use:', myPersonality);
    const existingChoices = RelationshipModule.answers;
    
    // Map student numbers to personality data, relationship data, and names
    const personalityMap = {};
    const relationshipMap = {};
    const friendNames = {};
    
    // Map friend names
    RelationshipModule.classmates.forEach(classmate => {
        friendNames[classmate.studentNumber] = classmate.name;
    });
    
    // Map personality data
    classmatesPersonality.forEach(data => {
        const studentNumber = extractStudentNumberFromId(data.studentId);
        if (studentNumber) {
            personalityMap[studentNumber] = data.scores;
        }
    });
    
    // Map friendship map data
    classmatesRelationship.forEach(data => {
        if (data.studentNumber) {
            relationshipMap[data.studentNumber] = {
                relationshipStyle: data.relationshipStyle,
                choices: data.choices,
                choiceCount: Object.values(data.choices || {}).flat().length,
                diversityScore: Object.keys(data.choices || {}).length
            };
        }
    });
    
    const currentUser = RelationshipModule.currentUser;
    
    return `
Please comprehensively analyze the Friendship Map test results and Big5 personality test results to recommend new friend candidates.

Current Student Information:
- Name: ${currentUser.name || 'Student'}
- Student Number: ${currentUser.studentNumber || currentUser.number}

Current Student Personality Scores (1-5 scale and percentage):
- Extraversion: ${myPersonality.extraversion || myPersonality.외향성 || 3} points (${Math.round(((myPersonality.extraversion || myPersonality.외향성 || 3) - 1) / 4 * 100)}%)
- Agreeableness: ${myPersonality.agreeableness || myPersonality.호감성 || 3} points (${Math.round(((myPersonality.agreeableness || myPersonality.호감성 || 3) - 1) / 4 * 100)}%)
- Conscientiousness: ${myPersonality.conscientiousness || myPersonality.성실성 || 3} points (${Math.round(((myPersonality.conscientiousness || myPersonality.성실성 || 3) - 1) / 4 * 100)}%)
- Emotional Stability: ${5 - (myPersonality.neuroticism || myPersonality.신경성 || 3)} points (${Math.round(((5 - (myPersonality.neuroticism || myPersonality.신경성 || 3)) - 0) / 4 * 100)}%)
- Openness: ${myPersonality.openness || myPersonality.개방성 || 3} points (${Math.round(((myPersonality.openness || myPersonality.개방성 || 3) - 1) / 4 * 100)}%)

⚠️ Personality Score Interpretation Guidelines ⚠️
- 0-25%: Very Low (trait is very weak)
- 26-45%: Low (trait is weak)  
- 46-55%: Average (trait is moderate)
- 56-75%: High (trait is strong)
- 76-100%: Very High (trait is very strong)

Example: If Extraversion is 30%, interpret as "introverted personality"; if Emotional Stability is 33%, interpret as "emotionally expressive personality"

Current Student's Friendship Map Test Results:
- Relationship Style: ${RelationshipModule.lastResult?.relationshipStyle || 'Unknown'}
- Friend Selection Pattern: ${JSON.stringify(existingChoices, null, 2)}
- Number of Selected Friends: ${Object.values(existingChoices).flat().length}
- Selection Diversity: ${Object.keys(existingChoices).length} areas

Classmates' Name Information:
${JSON.stringify(friendNames, null, 2)}

Classmates' Personality Data:
${JSON.stringify(personalityMap, null, 2)}

Classmates' Friendship Map Data:
${JSON.stringify(relationshipMap, null, 2)}

Focus on New Friend Discovery:
- **New Connection Discovery**: Recommend friends who aren't close yet but could be personality-wise compatible
- **Relationship Development Potential**: Evaluate based on personality compatibility and relationship development possibilities

Response Format (JSON):
{
  "new": [
    {
      "studentNumber": 12,
      "compatibility": 88,
      "reason": "Sarah has a different personality from you, but that's why you could become great friends! When you're active, Sarah can provide calm balance.",
      "approachTips": ["Start by smiling and greeting first", "Show interest in Sarah's favorite books or drawings"]
    }
  ]
}

Analysis Criteria:
1. **Friendship Map Analysis**: Consider student's relationship style, selection patterns, and selection diversity
2. **Personality Compatibility Analysis**: Analyze compatibility and mutual complementarity between Big5 personality factors
3. **Relationship Development Potential**: Evaluate personality compatibility and potential for new relationship formation

Recommendation Conditions:
- **New Friends (new)**: Analyze and recommend from all friends who aren't close yet (maximum 4 people)
  * Focus on personality compatibility and relationship development potential for new connection discovery
  * Recommend diverse personality types in a balanced way
- Provide specific reasons reflecting both friendship patterns and personality traits
- Provide specific and actionable ways to become friends
- Write all content at elementary school level
- Explain personality and relationship style differences as advantages
- Use natural and friendly expressions: "you", "your", "${currentUser.name || 'you'}" etc. appropriately mixed
- All responses must be in English
- Use encouraging and positive tone throughout

⚠️ Important Rules ⚠️
1. All text in reason and approachTips must be in English
2. Use elementary school-friendly language
3. Focus on positive aspects and growth opportunities
4. Provide practical and achievable friendship tips
5. Respond only in JSON format

`;
}

/**
 * 태국어 친구 추천 프롬프트 생성
 */
function generateThaiFriendRecommendationPrompt(classmatesPersonality, classmatesRelationship) {
    console.log('🔧 โครงสร้างผลลัพธ์บุคลิกภาพของผู้ใช้ปัจจุบัน:', RelationshipModule.personalityResult);
    
    // 🔧 การดึงคะแนนบุคลิกภาพอย่างปลอดภัย
    let myPersonality = null;
    if (RelationshipModule.personalityResult) {
        if (RelationshipModule.personalityResult.big5Scores) {
            myPersonality = RelationshipModule.personalityResult.big5Scores;
            console.log('🔧 ใช้ big5Scores');
        } else if (RelationshipModule.personalityResult.scores) {
            myPersonality = RelationshipModule.personalityResult.scores;
            console.log('🔧 ใช้ scores');
        } else if (RelationshipModule.personalityResult.aiResults && RelationshipModule.personalityResult.aiResults.big5Scores) {
            myPersonality = RelationshipModule.personalityResult.aiResults.big5Scores;
            console.log('🔧 ใช้ aiResults.big5Scores');
        } else if (RelationshipModule.personalityResult.aiResults && RelationshipModule.personalityResult.aiResults.scores) {
            myPersonality = RelationshipModule.personalityResult.aiResults.scores;
            console.log('🔧 ใช้ aiResults.scores');
        }
    }
    
    if (!myPersonality) {
        console.error('🔧 ไม่พบคะแนนบุคลิกภาพของผู้ใช้ปัจจุบัน');
        throw new Error('ข้อมูลคะแนนบุคลิกภาพของผู้ใช้ปัจจุบันหายไป');
    }
    
    console.log('🔧 คะแนนบุคลิกภาพที่จะใช้:', myPersonality);
    const existingChoices = RelationshipModule.answers;
    
    // แมปหมายเลขนักเรียนกับข้อมูลบุคลิกภาพ ข้อมูลความสัมพันธ์ และชื่อ
    const personalityMap = {};
    const relationshipMap = {};
    const friendNames = {};
    
    // แมปชื่อเพื่อน
    RelationshipModule.classmates.forEach(classmate => {
        friendNames[classmate.studentNumber] = classmate.name;
    });
    
    // แมปข้อมูลบุคลิกภาพ
    classmatesPersonality.forEach(data => {
        const studentNumber = extractStudentNumberFromId(data.studentId);
        if (studentNumber) {
            personalityMap[studentNumber] = data.scores;
        }
    });
    
    // แมปข้อมูลแผนที่มิตรภาพ
    classmatesRelationship.forEach(data => {
        if (data.studentNumber) {
            relationshipMap[data.studentNumber] = {
                relationshipStyle: data.relationshipStyle,
                choices: data.choices,
                choiceCount: Object.values(data.choices || {}).flat().length,
                diversityScore: Object.keys(data.choices || {}).length
            };
        }
    });
    
    const currentUser = RelationshipModule.currentUser;
    
    return `
กรุณาวิเคราะห์ผลการทดสอบแผนที่มิตรภาพและผลการทดสอบบุคลิกภาพ Big5 อย่างครอบคลุมเพื่อแนะนำเพื่อนใหม่ที่เป็นไปได้

ข้อมูลนักเรียนปัจจุบัน:
- ชื่อ: ${currentUser.name || 'นักเรียน'}
- หมายเลขนักเรียน: ${currentUser.studentNumber || currentUser.number}

คะแนนบุคลิกภาพของนักเรียนปัจจุบัน (มาตราส่วน 1-5 และเปอร์เซ็นต์):
- การเป็นคนเปิดเผย: ${myPersonality.extraversion || myPersonality.외향성 || 3} คะแนน (${Math.round(((myPersonality.extraversion || myPersonality.외향성 || 3) - 1) / 4 * 100)}%)
- ความเป็นมิตร: ${myPersonality.agreeableness || myPersonality.호감성 || 3} คะแนน (${Math.round(((myPersonality.agreeableness || myPersonality.호감성 || 3) - 1) / 4 * 100)}%)
- ความมีระเบียบ: ${myPersonality.conscientiousness || myPersonality.성실성 || 3} คะแนน (${Math.round(((myPersonality.conscientiousness || myPersonality.성실성 || 3) - 1) / 4 * 100)}%)
- ความมั่นคงทางอารมณ์: ${5 - (myPersonality.neuroticism || myPersonality.신경성 || 3)} คะแนน (${Math.round(((5 - (myPersonality.neuroticism || myPersonality.신경성 || 3)) - 0) / 4 * 100)}%)
- ความเปิดกว้าง: ${myPersonality.openness || myPersonality.개방성 || 3} คะแนน (${Math.round(((myPersonality.openness || myPersonality.개방성 || 3) - 1) / 4 * 100)}%)

⚠️ แนวทางการตีความคะแนนบุคลิกภาพ ⚠️
- 0-25%: ต่ำมาก (ลักษณะนิสัยอ่อนมาก)
- 26-45%: ต่ำ (ลักษณะนิสัยอ่อน)  
- 46-55%: ปานกลาง (ลักษณะนิสัยปกติ)
- 56-75%: สูง (ลักษณะนิสัยแข็งแกร่ง)
- 76-100%: สูงมาก (ลักษณะนิสัยแข็งแกร่งมาก)

ตัวอย่าง: หากการเป็นคนเปิดเผย 30% ให้ตีความว่า "บุคลิกภาพเก็บตัว" หากความมั่นคงทางอารมณ์ 33% ให้ตีความว่า "บุคลิกภาพแสดงออกทางอารมณ์"

ผลการทดสอบแผนที่มิตรภาพของนักเรียนปัจจุบัน:
- รูปแบบความสัมพันธ์: ${RelationshipModule.lastResult?.relationshipStyle || 'ไม่ทราบ'}
- รูปแบบการเลือกเพื่อน: ${JSON.stringify(existingChoices, null, 2)}
- จำนวนเพื่อนที่เลือก: ${Object.values(existingChoices).flat().length} คน
- ความหลากหลายในการเลือก: ${Object.keys(existingChoices).length} พื้นที่

ข้อมูลชื่อเพื่อนร่วมชั้น:
${JSON.stringify(friendNames, null, 2)}

ข้อมูลบุคลิกภาพของเพื่อนร่วมชั้น:
${JSON.stringify(personalityMap, null, 2)}

ข้อมูลแผนที่มิตรภาพของเพื่อนร่วมชั้น:
${JSON.stringify(relationshipMap, null, 2)}

มุ่งเน้นการค้นพบเพื่อนใหม่:
- **การค้นพบความสัมพันธ์ใหม่**: แนะนำเพื่อนที่ยังไม่สนิทแต่อาจเข้ากันได้ทางบุคลิกภาพ
- **ศักยภาพการพัฒนาความสัมพันธ์**: ประเมินตามความเข้ากันของบุคลิกภาพและความเป็นไปได้ในการพัฒนาความสัมพันธ์

รูปแบบการตอบ (JSON):
{
  "new": [
    {
      "studentNumber": 12,
      "compatibility": 88,
      "reason": "สมศรีมีบุคลิกภาพที่แตกต่างจากคุณ แต่นั่นคือเหตุผลที่คุณสามารถเป็นเพื่อนที่ดีได้! เมื่อคุณกระตือรือร้น สมศรีสามารถให้ความสมดุลที่สงบได้",
      "approachTips": ["เริ่มต้นด้วยการยิ้มและทักทายก่อน", "แสดงความสนใจในหนังสือหรือภาพวาดที่สมศรีชอบ"]
    }
  ]
}

เกณฑ์การวิเคราะห์:
1. **การวิเคราะห์แผนที่มิตรภาพ**: พิจารณารูปแบบความสัมพันธ์ของนักเรียน รูปแบบการเลือก และความหลากหลายในการเลือก
2. **การวิเคราะห์ความเข้ากันของบุคลิกภาพ**: วิเคราะห์ความเข้ากันและการเสริมซึ่งกันและกันระหว่างปัจจัยบุคลิกภาพ Big5
3. **ศักยภาพการพัฒนาความสัมพันธ์**: ประเมินความเข้ากันของบุคลิกภาพและศักยภาพในการสร้างความสัมพันธ์ใหม่

เงื่อนไขการแนะนำ:
- **เพื่อนใหม่ (new)**: วิเคราะห์และแนะนำจากเพื่อนทั้งหมดที่ยังไม่สนิท (สูงสุด 4 คน)
  * มุ่งเน้นความเข้ากันของบุคลิกภาพและศักยภาพการพัฒนาความสัมพันธ์เพื่อค้นพบความสัมพันธ์ใหม่
  * แนะนำบุคลิกภาพที่หลากหลายอย่างสมดุล
- ให้เหตุผลเฉพาะที่สะท้อนทั้งรูปแบบมิตรภาพและลักษณะบุคลิกภาพ
- ให้วิธีการเป็นเพื่อนที่เฉพาะเจาะจงและสามารถปฏิบัติได้
- เขียนเนื้อหาทั้งหมดในระดับประถมศึกษา
- อธิบายความแตกต่างของบุคลิกภาพและรูปแบบความสัมพันธ์เป็นข้อได้เปรียบ
- ใช้การแสดงออกที่เป็นธรรมชาติและเป็นมิตร: "คุณ", "ของคุณ", "${currentUser.name || 'คุณ'}" ฯลฯ ผสมผสานอย่างเหมาะสม
- การตอบทั้งหมดต้องเป็นภาษาไทย
- ใช้น้ำเสียงที่ให้กำลังใจและเป็นบวกตลอด

⚠️ กฎสำคัญ ⚠️
1. ข้อความทั้งหมดใน reason และ approachTips ต้องเป็นภาษาไทย
2. ใช้ภาษาที่เหมาะสมกับเด็กประถม
3. มุ่งเน้นด้านบวกและโอกาสในการเติบโต
4. ให้คำแนะนำมิตรภาพที่ปฏิบัติได้และเป็นไปได้จริง
5. ตอบเฉพาะในรูปแบบ JSON เท่านั้น

`;
}

/**
 * 학생 ID에서 학번 추출
 */
function extractStudentNumberFromId(studentId) {
    const parts = studentId.split('_');
    return parts.length >= 4 ? parseInt(parts[3]) : null;
}

/**
 * 학급 전체 참여 현황 확인
 */
async function checkClassParticipationStatus() {
    try {
        const currentUser = RelationshipModule.currentUser;
        const currentMonth = getCurrentMonth();
        
        console.log('🔧 학급 참여 현황 확인 시작');
        console.log('🔧 현재 사용자 정보:', {
            school: currentUser.school,
            grade: currentUser.grade,
            class: currentUser.class,
            studentNumber: currentUser.studentNumber || currentUser.number
        });
        
        // 🔧 방법 1: students 컬렉션에서 학급 전체 학생 수 조회 (디버깅용)
        const totalStudentsQuery = window.query(
            window.collection(window.db, 'students'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', currentUser.grade),
            window.where('class', '==', currentUser.class)
        );
        
        const totalStudentsSnapshot = await window.getDocs(totalStudentsQuery);
        console.log('🔧 students 컬렉션에서 조회된 학생 수:', totalStudentsSnapshot.size);
        
        // 🔧 students 컬렉션의 실제 데이터 확인
        const studentsInCollection = [];
        totalStudentsSnapshot.forEach(doc => {
            const data = doc.data();
            studentsInCollection.push({
                id: doc.id,
                school: data.school,
                grade: data.grade,
                class: data.class,
                number: data.number || data.studentNumber,
                name: data.name
            });
        });
        console.log('🔧 students 컬렉션 데이터 상세:', studentsInCollection);
        
        // 🔧 방법 2: RelationshipModule.classmates 기반으로 학급 학생 수 계산 (더 정확함)
        const classmatesCount = RelationshipModule.classmates ? RelationshipModule.classmates.length : 0;
        const totalStudentsFromClassmates = classmatesCount + 1; // 본인 포함
        
        console.log('🔧 RelationshipModule.classmates 기반 학생 수:', {
            classmates: classmatesCount,
            totalWithSelf: totalStudentsFromClassmates,
            classmatesData: RelationshipModule.classmates?.map(c => ({
                number: c.number,
                name: c.name
            }))
        });
        
        // 🔧 더 정확한 방법 선택: RelationshipModule.classmates 기반 사용
        const totalStudents = totalStudentsFromClassmates;
        
        // 현재 월에 검사 완료한 학생 수 계산
        const completedQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('school', '==', currentUser.school),
            window.where('grade', '==', currentUser.grade),
            window.where('class', '==', currentUser.class),
            window.where('month', '==', currentMonth)
        );
        
        const completedSnapshot = await window.getDocs(completedQuery);
        const completedCount = completedSnapshot.size;
        
        // 🔧 완료한 학생들의 상세 정보도 확인
        const completedStudents = [];
        completedSnapshot.forEach(doc => {
            const data = doc.data();
            completedStudents.push({
                studentNumber: data.studentNumber || data.number,
                name: data.name,
                month: data.month
            });
        });
        console.log('🔧 완료한 학생들 상세:', completedStudents);
        
        const percentage = totalStudents > 0 ? Math.round((completedCount / totalStudents) * 100) : 0;
        const allCompleted = completedCount >= totalStudents && totalStudents > 0;
        
        console.log('🔧 최종 학급 참여 현황:', {
            totalStudents: totalStudents,
            completedCount: completedCount,
            percentage: percentage,
            allCompleted: allCompleted,
            studentsCollectionSize: totalStudentsSnapshot.size,
            classmatesBasedSize: totalStudentsFromClassmates
        });
        
        return {
            totalStudents,
            completedCount,
            percentage,
            allCompleted
        };
        
    } catch (error) {
        console.error('학급 참여 현황 확인 오류:', error);
        return {
            totalStudents: 1,
            completedCount: 1,
            percentage: 100,
            allCompleted: true
        };
    }
}

/**
 * 검사 완료 화면 표시
 */
async function showRelationshipComplete() {
    const questionContainer = document.getElementById('relationship-question');
    const completeContainer = document.getElementById('relationship-complete');
    
    if (questionContainer) questionContainer.classList.add('hidden');
    if (completeContainer) completeContainer.classList.remove('hidden');
    
    // AppState 업데이트 - 완료 화면임을 명시
    if (window.AppState) {
        window.AppState.currentScreen = 'relationship-module';
        console.log('🔧 AppState.currentScreen을 relationship-module로 설정 (완료 화면)');
    }
    
    // 전체 참여 현황 확인
    try {
        const participationStatus = await checkClassParticipationStatus();
        const messageElement = document.getElementById('relationship-complete-message');
        const buttonElement = document.getElementById('show-relationship-result');
        
        if (messageElement && buttonElement) {
            if (participationStatus.allCompleted) {
                // 모든 학생이 참여 완료한 경우 (다국어 지원)
                const getTranslation = (key, fallback) => {
                    try {
                        if (typeof window.t === 'function') {
                            const translation = window.t(key);
                            if (translation && translation !== key && typeof translation === 'string') {
                                return translation;
                            }
                        }
                        
                        if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
                            const langData = window.I18n.translations[window.I18n.currentLanguage];
                            if (langData) {
                                const keys = key.split('.');
                                let value = langData;
                                for (const k of keys) {
                                    if (value && typeof value === 'object' && k in value) {
                                        value = value[k];
                                    } else {
                                        value = null;
                                        break;
                                    }
                                }
                                if (value && typeof value === 'string') {
                                    return value;
                                }
                            }
                        }
                        return fallback;
                    } catch (error) {
                        console.error('번역 오류:', key, error);
                        return fallback;
                    }
                };
                
                const title = getTranslation('modules.relationship.complete.title', '교우관계지도 완성!');
                const description1 = getTranslation('modules.relationship.complete.description1', '정말 잘했어요! 솔직하게 답해줘서 고마워요.');
                const allCompleted = getTranslation('modules.relationship.complete.allCompleted', '우리 반 모든 친구들이 참여했어요!');
                const description2 = getTranslation('modules.relationship.complete.description2', '이제 여러분의 관계 스타일과 친구 추천을 확인해보세요!');
                const backButton = getTranslation('modules.relationship.complete.backToDashboard', '🏠 첫 화면으로');
                const analyzeButton = getTranslation('modules.relationship.complete.analyzeButton', '🔍 결과 분석 보기');
                
                messageElement.innerHTML = `
                    <div class="complete-icon">🎉</div>
                    <h2>${title}</h2>
                    <p>${description1}</p>
                    <p>${allCompleted}</p>
                    <p>${description2}</p>
                `;
                
                // 버튼 컨테이너를 새로 만들어서 두 버튼을 같은 줄에 배치
                buttonElement.innerHTML = `
                    <div class="complete-button-row" style="display: flex; justify-content: center; gap: 15px; margin-top: 20px;">
                        <button onclick="goBackToMainDashboard()" class="btn btn-secondary" style="white-space: nowrap; padding: 12px 24px; font-size: 16px;">${backButton}</button>
                        <button onclick="console.log('🔍 결과 분석 보기 버튼 클릭됨'); showRelationshipResult()" class="btn btn-primary" style="white-space: nowrap; padding: 12px 24px; font-size: 16px;">${analyzeButton}</button>
                    </div>
                `;
                buttonElement.style.display = 'block';
            } else {
                // 아직 모든 학생이 참여하지 않은 경우
                // 다국어 지원으로 완료 메시지 생성
                const getTranslation = (key, fallback) => {
                    try {
                        if (typeof window.t === 'function') {
                            const translation = window.t(key);
                            if (translation && translation !== key && typeof translation === 'string') {
                                return translation;
                            }
                        }
                        
                        if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
                            const langData = window.I18n.translations[window.I18n.currentLanguage];
                            if (langData) {
                                const keys = key.split('.');
                                let value = langData;
                                for (const k of keys) {
                                    if (value && typeof value === 'object' && k in value) {
                                        value = value[k];
                                    } else {
                                        value = null;
                                        break;
                                    }
                                }
                                if (value && typeof value === 'string') {
                                    return value;
                                }
                            }
                        }
                        return fallback;
                    } catch (error) {
                        console.error('번역 오류:', key, error);
                        return fallback;
                    }
                };
                
                const title = getTranslation('modules.relationship.complete.title', '검사 완료!');
                const description1 = getTranslation('modules.relationship.complete.description1', '정말 잘했어요! 솔직하게 답해줘서 고마워요.');
                const participationStatusText = getTranslation('modules.relationship.complete.participationStatus', '현재 {total}명 중 {completed}명이 참여했습니다')
                    .replace('{total}', participationStatus.totalStudents)
                    .replace('{completed}', participationStatus.completedCount);
                const completionRateText = getTranslation('modules.relationship.complete.completionRate', '{percent}% 완료')
                    .replace('{percent}', participationStatus.percentage);
                const waitingMessage = getTranslation('modules.relationship.complete.waitingMessage', '모든 친구들이 참여할 때까지 조금만 기다려주세요!');
                const encourageMessage = getTranslation('modules.relationship.complete.encourageMessage', '친구들에게도 참여하도록 알려주면 더 좋은 결과를 얻을 수 있어요.');
                const backButton = getTranslation('modules.relationship.complete.backToDashboard', '🏠 첫 화면으로');
                
                messageElement.innerHTML = `
                    <div class="complete-icon">✅</div>
                    <h2>${title}</h2>
                    <p>${description1}</p>
                    <div class="participation-status">
                        <p><strong>${participationStatusText}</strong></p>
                        <div class="progress-bar">
                            <div class="progress-fill" id="relationship-progress-fill" style="width: 0%"></div>
                        </div>
                        <p class="progress-text">${completionRateText}</p>
                    </div>
                    <p>🤝 ${waitingMessage}</p>
                    <p>${encourageMessage}</p>
                    <div class="complete-actions" style="display: flex; justify-content: center; margin-top: 20px;">
                        <button onclick="goBackToMainDashboard()" class="btn btn-secondary" style="white-space: nowrap; padding: 12px 24px; font-size: 16px;">${backButton}</button>
                    </div>
                `;
                buttonElement.style.display = 'none';
                
                // 진행률 바 설정 (애니메이션 없이 고정된 퍼센트로)
                setTimeout(() => {
                    const progressFill = document.getElementById('relationship-progress-fill');
                    if (progressFill) {
                        progressFill.style.width = `${participationStatus.percentage}%`;
                        // 🔧 완료된 진행바는 애니메이션 제거
                        progressFill.classList.add('completed');
                    }
                }, 100);
                buttonElement.disabled = true;
            }
        }
    } catch (error) {
        console.error('참여 현황 확인 오류:', error);
        // 오류 발생시 기본 완료 메시지 표시 (다국어 지원)
        const messageElement = document.getElementById('relationship-complete-message');
        if (messageElement) {
            const getTranslation = (key, fallback) => {
                try {
                    if (typeof window.t === 'function') {
                        const translation = window.t(key);
                        if (translation && translation !== key && typeof translation === 'string') {
                            return translation;
                        }
                    }
                    
                    if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
                        const langData = window.I18n.translations[window.I18n.currentLanguage];
                        if (langData) {
                            const keys = key.split('.');
                            let value = langData;
                            for (const k of keys) {
                                if (value && typeof value === 'object' && k in value) {
                                    value = value[k];
                                } else {
                                    value = null;
                                    break;
                                }
                            }
                            if (value && typeof value === 'string') {
                                return value;
                            }
                        }
                    }
                    return fallback;
                } catch (error) {
                    console.error('번역 오류:', key, error);
                    return fallback;
                }
            };
            
            const title = getTranslation('modules.relationship.complete.title', '교우관계지도 완성!');
            const description1 = getTranslation('modules.relationship.complete.description1', '정말 잘했어요! 솔직하게 답해줘서 고마워요.');
            const description2 = getTranslation('modules.relationship.complete.description2', '이제 여러분의 관계 스타일과 친구 추천을 확인해보세요!');
            const backButton = getTranslation('modules.relationship.complete.backToDashboard', '🏠 첫 화면으로');
            
            messageElement.innerHTML = `
                <div class="complete-icon">🎉</div>
                <h2>${title}</h2>
                <p>${description1}</p>
                <p>${description2}</p>
                <div class="complete-actions">
                    <button onclick="goBackToMainDashboard()" class="btn btn-secondary">${backButton}</button>
                </div>
            `;
        }
    }
}

/**
 * ID로 교우관계지도 결과 표시 (대시보드에서 호출)
 */
async function showRelationshipResultById(resultId) {
    try {
        showLoadingSpinner('결과를 불러오는 중...');
        
        // Firebase에서 결과 데이터 가져오기
        const resultDoc = await window.getDoc(window.doc(window.db, 'relationshipResults', resultId));
        
        if (!resultDoc.exists()) {
            hideLoadingSpinner();
            alert('결과를 찾을 수 없습니다.');
            return;
        }
        
        const resultData = resultDoc.data();
        
        // 현재 사용자 정보 설정 (결과 데이터에서 추출)
        const extractedStudentNumber = extractStudentNumberFromId(resultData.studentId);
        
        // 사용자 정보 유효성 검사
        if (!resultData.school || !resultData.grade || !resultData.class || !extractedStudentNumber) {
            console.error('🔧 결과 데이터에서 사용자 정보 추출 실패:', {
                school: resultData.school,
                grade: resultData.grade,
                class: resultData.class,
                extractedStudentNumber: extractedStudentNumber,
                studentId: resultData.studentId
            });
            
            // AppState에서 현재 사용자 정보 가져오기 시도
            if (window.AppState && window.AppState.currentUser) {
                console.log('🔧 AppState에서 사용자 정보 사용');
                RelationshipModule.currentUser = {
                    ...window.AppState.currentUser,
                    isTeacherViewingStudent: false // 학생이 직접 보는 경우임을 명시
                };
            } else {
                console.error('🔧 사용자 정보를 찾을 수 없습니다');
                hideLoadingSpinner();
                alert('사용자 정보를 확인할 수 없습니다. 다시 로그인해주세요.');
                return;
            }
        } else {
            RelationshipModule.currentUser = {
                school: resultData.school,
                grade: resultData.grade,
                class: resultData.class,
                studentNumber: extractedStudentNumber,
                name: resultData.name || '학생',
                isTeacherViewingStudent: false // 학생이 직접 보는 경우임을 명시
            };
        }
        
        console.log('🔧 결과 조회 시 사용자 정보 설정:');
        console.log('  - resultData.studentId:', resultData.studentId);
        console.log('  - extractedStudentNumber:', extractedStudentNumber);
        console.log('  - currentUser:', RelationshipModule.currentUser);
        console.log('  - resultData.personalityLinked:', resultData.personalityLinked);
        
        // 현재 성격돋보기 상태 확인 (최신 상태 반영)
        try {
            console.log('🔧 결과 조회 시 성격돋보기 상태 재확인 시작');
            const personalityStatus = await checkPersonalityTestStatus();
            console.log('🔧 성격돋보기 상태 확인 결과:', personalityStatus);
            
            // 기존 결과의 personalityLinked 상태와 현재 성격돋보기 완료 상태를 비교
            if (personalityStatus.completed && !resultData.personalityLinked) {
                console.log('🔧 성격돋보기가 새로 완료됨 - 결과 업데이트 필요');
                // personalityLinked 상태를 현재 상태로 업데이트
                resultData.personalityLinked = true;
                // 성격 기반 친구 추천도 새로 생성 가능
                RelationshipModule.personalityResult = personalityStatus.result;
                console.log('🔧 personalityLinked 상태 업데이트 완료');
            } else if (personalityStatus.completed) {
                console.log('🔧 성격돋보기 완료 상태 - personalityResult 설정');
                RelationshipModule.personalityResult = personalityStatus.result;
            } else {
                console.log('🔧 성격돋보기 미완료 상태');
                RelationshipModule.personalityResult = null;
            }
        } catch (error) {
            console.error('🔧 성격돋보기 상태 재확인 중 오류:', error);
            RelationshipModule.personalityResult = null;
        }
        
        // 결과 데이터를 모듈 변수에 설정 (데이터 구조 표준화)
        RelationshipModule.lastResult = {
            ...resultData,
            choices: resultData.choices || resultData.selectedFriends || {},
            id: resultData.id || resultId
        };
        
        // 디버깅용 로그 추가
        console.log('🔍 학생 대시보드 choices 데이터 상세:', {
            'resultData.choices': resultData.choices,
            'resultData.selectedFriends': resultData.selectedFriends,
            '최종 choices': RelationshipModule.lastResult.choices,
            'choices 키 개수': Object.keys(RelationshipModule.lastResult.choices).length
        });
        
        // 결과 화면 표시
        await showRelationshipResult();
        
        hideLoadingSpinner();
        
    } catch (error) {
        console.error('교우관계지도 결과 표시 오류:', error);
        hideLoadingSpinner();
        alert('결과를 표시하는 중 오류가 발생했습니다.');
    }
}

/**
 * 관계 결과 화면 표시
 */
async function showRelationshipResult() {
    try {
        console.log('🔍 showRelationshipResult 함수 시작');
        console.log('🔍 RelationshipModule.lastResult:', RelationshipModule.lastResult);
        console.log('🔍 RelationshipModule.currentUser:', RelationshipModule.currentUser);
        
        // 🔧 결과 표시 전 최신 학급 친구 목록 로드 (전학생 변동사항 반영)
        console.log('🔧 결과 표시를 위해 최신 학급 친구 목록 로드');
        await loadClassmates();
        console.log('🔧 최신 친구 목록 로드 완료:', RelationshipModule.classmates?.length || 0, '명');
        
        // 기존 교사용 버튼들 정리 (학생이 보는 경우)
        const currentUser = RelationshipModule.currentUser || {};
        if (!currentUser.isTeacherViewingStudent) {
            console.log('🔧 학생 모드 - 기존 교사용 버튼들 정리');
            const existingTeacherActions = document.querySelectorAll('.relationship-result-actions');
            existingTeacherActions.forEach(action => {
                if (action.innerHTML.includes('교사 대시보드로 돌아가기')) {
                    console.log('🔧 교사용 액션 버튼 제거:', action);
                    action.remove();
                }
            });
        }
        
        if (!RelationshipModule.lastResult) {
            console.error('❌ lastResult가 없습니다!');
            alert('결과 데이터를 찾을 수 없습니다. 검사를 다시 시도해주세요.');
            return;
        }
        
        // 🔧 전체 학급 참여 완료 여부 확인 - 검사 결과의 실제 월을 기준으로 확인
        // lastResult의 month 정보를 사용하거나, testDate에서 월 정보를 추출
        let targetMonth;
        if (RelationshipModule.lastResult.month) {
            targetMonth = RelationshipModule.lastResult.month;
        } else if (RelationshipModule.lastResult.testDate) {
            // testDate에서 YYYY-MM 형식 추출
            const testDate = RelationshipModule.lastResult.testDate.toDate ? 
                            RelationshipModule.lastResult.testDate.toDate() : 
                            new Date(RelationshipModule.lastResult.testDate);
            targetMonth = `${testDate.getFullYear()}-${String(testDate.getMonth() + 1).padStart(2, '0')}`;
        } else {
            // 둘 다 없으면 현재 월 사용 (fallback)
            targetMonth = getCurrentMonth();
        }
        
        console.log('🔍 검사 결과 확인 대상 월:', targetMonth);
        
        // student-dashboard.js의 checkClassParticipationForMonth 함수 사용
        let participationStatus;
        if (typeof window.checkClassParticipationForMonth === 'function') {
            // student-dashboard.js의 함수가 있으면 사용 (해당 월의 참여 상태 확인)
            console.log('✅ checkClassParticipationForMonth 함수 사용 - 대상 월:', targetMonth);
            participationStatus = await window.checkClassParticipationForMonth(targetMonth);
        } else {
            // 없으면 기존 함수 사용하되, 로그에 경고 표시
            console.warn('⚠️ checkClassParticipationForMonth 함수를 찾을 수 없음. 현재 월 기준으로 확인합니다.');
            participationStatus = await checkClassParticipationStatus();
        }
        
        if (!participationStatus.allCompleted) {
            const completedCount = participationStatus.completedCount;
            const totalCount = participationStatus.totalCount;
            alert(`아직 모든 친구들이 검사를 완료하지 않았습니다.\n모든 친구들이 완료하면 결과를 확인할 수 있어요!\n\n현재 완료: ${completedCount}/${totalCount}명`);
            return;
        }
        
        showLoadingSpinner('결과를 준비하는 중...');
        
        // 🔧 다른 모듈들과 동일한 방식으로 화면 전환
        console.log('🔧 교우관계지도 모듈로 화면 전환 시도');
        
        // 모든 화면 숨기기 (다른 모듈들과 동일한 방식)
        const allScreens = document.querySelectorAll('.module-screen, #student-dashboard, #student-profile');
        allScreens.forEach(screen => {
            screen.classList.add('hidden');
            screen.style.display = 'none';
        });
        
        // 교우관계지도 모듈 화면 강제 활성화
        const relationshipModule = document.getElementById('relationship-module');
        if (relationshipModule) {
            relationshipModule.classList.remove('hidden');
            relationshipModule.style.display = 'block';
            relationshipModule.style.visibility = 'visible';
            console.log('🔧 교우관계지도 모듈 강제 활성화 완료');
            
            // AppState 업데이트 - 결과 화면임을 명시
            if (window.AppState) {
                window.AppState.currentScreen = 'relationship-module';
                console.log('🔧 AppState.currentScreen을 relationship-module로 설정');
            }
        }
        
        const resultContainer = document.getElementById('relationship-result');
        const completeContainer = document.getElementById('relationship-complete');
        
        console.log('🔍 결과 컨테이너:', resultContainer);
        console.log('🔍 완료 컨테이너:', completeContainer);
        
        // 교우관계지도 모듈 내의 모든 컨텐츠 숨기기 (다른 모듈들과 동일)
        if (relationshipModule) {
            const relationshipContents = relationshipModule.querySelectorAll('.module-content');
            relationshipContents.forEach(content => {
                content.classList.add('hidden');
            });
        }
        
        // 완료 컨테이너 숨기기
        if (completeContainer) {
            completeContainer.classList.add('hidden');
            completeContainer.style.display = 'none';
        }
        
        // 결과 화면만 표시하기 (다른 모듈들과 동일)
        if (resultContainer) {
            resultContainer.classList.remove('hidden');
            resultContainer.style.display = 'block';
            resultContainer.style.visibility = 'visible';
            
            // 스크롤 위치를 맨 위로 초기화 (모든 가능한 스크롤 컨테이너)
            resultContainer.scrollTop = 0;
            
            // 교우관계지도 모듈 전체 스크롤도 맨 위로
            if (relationshipModule) {
                relationshipModule.scrollTop = 0;
            }
            
            // 전체 페이지 스크롤도 맨 위로
            window.scrollTo(0, 0);
            document.body.scrollTop = 0;
            document.documentElement.scrollTop = 0;
            
            const resultHTML = generateResultHTML();
            console.log('🔍 생성된 결과 HTML 길이:', resultHTML.length);
            resultContainer.innerHTML = resultHTML;
            
            // 🌐 동적으로 생성된 HTML에 번역 적용
            if (window.I18n && window.I18n.translateElement) {
                console.log('🌐 결과 HTML에 번역 적용 중...');
                window.I18n.translateElement(resultContainer);
                console.log('🌐 결과 HTML 번역 적용 완료');
            }
            
            // HTML 삽입 후에도 한 번 더 스크롤 위치 확인
            setTimeout(() => {
                resultContainer.scrollTop = 0;
                if (relationshipModule) {
                    relationshipModule.scrollTop = 0;
                }
                window.scrollTo(0, 0);
                console.log('📍 스크롤 위치 재설정 완료');
            }, 100);
            
            console.log('🔧 교우관계지도 결과 화면 전환 완료, 데이터 표시 시작');
            
        } else {
            console.error('❌ relationship-result 컨테이너를 찾을 수 없습니다!');
        }
        
        hideLoadingSpinner();
        
    } catch (error) {
        console.error('결과 표시 오류:', error);
        hideLoadingSpinner();
        alert('결과를 불러오는 중 오류가 발생했습니다: ' + error.message);
    }
}

/**
 * 결과 HTML 생성
 */
function generateResultHTML() {
    const result = RelationshipModule.lastResult;
    
    if (!result) {
        console.error('❌ generateResultHTML: result가 없습니다');
        return '<div class="error">결과 데이터를 찾을 수 없습니다.</div>';
    }
    
    // 🌐 AI 분석 결과 우선 사용 (다국어 지원)
    const relationshipStyleKey = result.relationshipStyle || result.analysis?.relationshipStyle || 'balanced_harmonizer';
    
    // AI 분석 결과에서 다국어 데이터 추출
    let relationshipStyle;
    if (result.analysis && result.analysis.character) {
        // AI가 생성한 다국어 데이터 사용
        const baseStyleData = getRelationshipStyleData(relationshipStyleKey);
        relationshipStyle = {
            name: result.analysis.character,
            emoji: baseStyleData.emoji, // 이모지는 기본 데이터에서
            description: result.analysis.description,
            abilities: result.analysis.strengths || [],
            activities: result.analysis.missions || [],
            styleDescription: result.analysis.description,
            practiceMethods: result.analysis.practiceMethods || baseStyleData.practiceMethods || [], // 🔧 AI 실천 방법 우선, 없으면 하드코딩된 것 사용
            growthMethods: result.analysis.growthTip ? [result.analysis.growthTip] : [],
            goal: baseStyleData.goal || ''
        };
        console.log('🌐 AI 생성 다국어 데이터 사용:', relationshipStyle);
    } else {
        // 기본 한국어 데이터 사용
        relationshipStyle = getRelationshipStyleData(relationshipStyleKey);
        console.log('🔍 기본 한국어 데이터 사용:', relationshipStyle);
    }
    
    console.log('🔍 최종 관계 스타일 데이터:', relationshipStyleKey, relationshipStyle);
    
    // 현재 사용자 정보
    const currentUser = AppState.currentUser || {};
    const studentName = currentUser.name || '학생';
    const studentInfo = `${currentUser.grade || ''}학년 ${currentUser.class || ''}반`;
    
    // 검사일 포맷팅
    const testDate = result.testDate;
    let dateString = '검사일 미상';
    
    console.log('🔍 결과 표시 시 날짜 데이터 확인:', {
        'result.testDate': result.testDate,
        'testDate 타입': typeof result.testDate,
        'testDate 값': result.testDate
    });
    
    if (testDate) {
        try {
            let date;
            
            // Firebase Timestamp 객체인 경우
            if (testDate.toDate && typeof testDate.toDate === 'function') {
                date = testDate.toDate();
                console.log('🔍 Firebase Timestamp → Date:', date);
            } 
            // 이미 Date 객체인 경우
            else if (testDate instanceof Date) {
                date = testDate;
                console.log('🔍 기존 Date 객체 사용:', date);
            }
            // 문자열이나 숫자인 경우
            else {
                date = new Date(testDate);
                console.log('🔍 새 Date 객체 생성:', date);
            }
            
            // 유효한 날짜인지 확인
            if (!isNaN(date.getTime())) {
                dateString = `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
                console.log('✅ 날짜 포맷팅 완료:', dateString);
            } else {
                console.warn('⚠️ 유효하지 않은 날짜, 기본값 사용');
                dateString = '검사일 미상';
            }
        } catch (error) {
            console.error('❌ 날짜 포맷팅 오류:', error);
            dateString = '검사일 미상';
        }
    }

    // 교사가 보는지 학생이 직접 보는지 구분
    const isTeacherViewing = currentUser.isTeacherViewingStudent;

    let html = `
        <div class="explorer-result relationship-result-container" data-test-id="${result.id || ''}">
            <!-- 교우관계지도 헤더 (성격돋보기와 동일한 구조) -->
            <div class="relationship-result-header-new" style="background: linear-gradient(135deg, #4CAF50 0%, #66BB6A 100%); color: white; padding: 20px; border-radius: 15px; margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between;">
                <div style="display: flex; align-items: center;">
                    <div class="header-icon" style="font-size: 2rem; margin-right: 15px;">🤝</div>
                    <div class="header-content">
                        <h2 style="margin: 0 !important; font-size: 1.4rem !important; font-weight: 700 !important; color: white !important; text-shadow: none !important;">${studentName}<span data-i18n="modules.relationship.result.titleSuffix" style="color: white !important;">님의 교우관계지도 검사 결과</span></h2>
                        <div class="result-date" style="font-size: 0.9rem !important; opacity: 0.9 !important; margin-top: 5px !important; color: white !important;">📅 <span data-i18n="modules.relationship.result.testDateLabel" style="color: white !important;">검사일</span>: ${dateString}</div>
                    </div>
                </div>
                ${!isTeacherViewing ? `
                <div class="header-actions">
                    <button onclick="reanalyzeRelationshipTest()" style="background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.3); color: white; padding: 8px 15px; border-radius: 20px; font-size: 0.85rem; cursor: pointer; backdrop-filter: blur(10px);">
                        🔄 <span data-i18n="modules.relationship.result.reanalyzeButton">재분석</span>
                    </button>
                </div>
                ` : ''}
            </div>

            <!-- 관계 스타일 발견 섹션 -->
            <div class="relationship-style-section">
                <h3 class="section-title" style="font-weight: 700 !important;">
                    <span class="title-icon">🎭</span>
                    <span data-i18n="modules.relationship.result.myRelationshipStyle" style="font-weight: 700 !important;"><strong style="font-weight: 700 !important;">나의 교우 관계 스타일 발견</strong></span>
                </h3>
                <div class="character-diagnosis">
                    <div class="character-header">
                        <div class="character-icon">${relationshipStyle.emoji}</div>
                        <div class="character-info">
                            <h4 class="character-type">${relationshipStyle.name}</h4>
                            <p class="character-description">"${relationshipStyle.description}"</p>
                        </div>
                    </div>
                    
                    <div class="character-details">
                        <div class="abilities-section">
                            <h5><span data-i18n="modules.relationship.result.specialAbilities">✨ 너의 특별한 능력:</span></h5>
                            <ul class="ability-list">
                                ${relationshipStyle.abilities.map(ability => `<li>${ability}</li>`).join('')}
                            </ul>
                        </div>
                        
                        <div class="activities-section">
                            <h5><span data-i18n="modules.relationship.result.recommendedActions">🎈 이런 활동을 좋아해요:</span></h5>
                            <ul class="activity-list">
                                ${relationshipStyle.activities.map(activity => `<li>${activity}</li>`).join('')}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 맞춤형 친구 사귀기 팁 섹션 -->
            <div class="friendship-tips-section">
                <h3 class="section-title" style="font-weight: 700 !important;">
                    <span class="title-icon">💡</span>
                    <span data-i18n="modules.relationship.result.friendshipTipsTitle" style="font-weight: 700 !important;"><strong style="font-weight: 700 !important;">나에게 맞는 친구 사귀기 비법 추천</strong></span>
                </h3>
                
                <div class="personalized-advice">
                    <div class="practice-methods">
                        <h5>🌈 <span data-i18n="modules.relationship.result.practiceMethodsTitle">이번 달 실천 방법:</span></h5>
                        <ul class="practice-list">
                            ${relationshipStyle.practiceMethods.map(method => `<li>${method}</li>`).join('')}
                        </ul>
                    </div>
                    
                    <div class="growth-suggestions">
                        <h5>💪 <span data-i18n="modules.relationship.result.growthSuggestionsTitle">더 성장하려면:</span></h5>
                        <ul class="growth-list">
                            ${relationshipStyle.growthMethods.map(method => `<li>${method}</li>`).join('')}
                        </ul>
                    </div>
                </div>
            </div>

            <!-- 너만의 관계 목표 독립 섹션 -->
            <div class="relationship-goal-section">
                <h3 class="section-title" style="font-weight: 700 !important;">
                    <span class="title-icon">🏆</span>
                    <span data-i18n="modules.relationship.result.relationshipGoalTitle" style="font-weight: 700 !important;"><strong style="font-weight: 700 !important;">나만의 교우관계 목표 추천</strong></span>
                </h3>
                <div class="goal-content">
                    <div class="goal-box">
                        <p data-i18n="modules.relationship.result.relationshipGoals.${relationshipStyleKey}">${relationshipStyle.goal}</p>
                    </div>
                </div>
            </div>


            <!-- 너를 위한 응원 메시지 섹션 -->
            <div class="encouragement-section">
                <h3 class="section-title" style="font-weight: 700 !important;">
                    <span class="title-icon">💌</span>
                    <span data-i18n="modules.relationship.result.growthStoryTitle" style="font-weight: 700 !important;"><strong style="font-weight: 700 !important;">너를 위한 응원 메시지</strong></span>
                </h3>
                
                <div class="encouragement-content">
                    <div class="message-box">
                        <p data-i18n="modules.relationship.result.encouragementMessage">친구 관계에서 가장 중요한 것은 진심이야! 너는 이미 친구들에게 소중한 존재이고, 너만의 특별한 방식으로 친구들과 연결되어 있어. 때로는 어려울 수도 있지만, 그런 순간들도 모두 너를 더 성장하게 해주는 소중한 경험이야. 자신감을 가지고 친구들과 함께 행복한 추억을 많이 만들어가길 바라! 너는 정말 멋진 친구야! 💖</p>
                    </div>
                </div>
            </div>
    `;
    
    // 성격 기반 친구 추천 섹션 (저장된 결과 우선 사용)
    const isPersonalityCompleted = RelationshipModule.personalityResult !== null;
    const hasSavedRecommendations = result.friendRecommendations && result.friendRecommendations !== null;
    console.log('🔧 성격돋보기 완료 상태:', isPersonalityCompleted);
    console.log('🔧 저장된 friendRecommendations 여부:', hasSavedRecommendations);
    console.log('🔧 저장된 friendRecommendations 내용:', result.friendRecommendations);
    
    if (!isPersonalityCompleted) {
        // 성격돋보기 미완료 - 유도 메시지 표시
        html += generatePersonalityPromptHTML();
    } else if (hasSavedRecommendations) {
        // 저장된 친구 추천이 있는 경우 - 바로 표시
        console.log('✅ 저장된 친구 추천 사용');
        html += generateFriendRecommendationsHTML(result.friendRecommendations);
    } else {
        // 성격돋보기 완료했지만 저장된 추천이 없는 경우 - 실시간 생성
        console.log('🔧 저장된 추천 없음 - 실시간 생성 시도');
        html += `
            <div id="personality-participation-section">
                <div class="personality-prompt-section">
                <h3>🔍 <span data-i18n="modules.relationship.result.comprehensiveRecommendationGenerating">종합 친구 추천 준비 중...</span></h3>
                <div class="prompt-content">
                    <div class="prompt-icon loading-spinner">⏳</div>
                    <p data-i18n="modules.relationship.result.generatingRecommendations">학급 친구들의 성격돋보기 참여 현황을 확인하고 있어요!</p>
                    <p data-i18n="modules.relationship.result.pleaseWait">조건이 충족되면 교우관계지도와 성격돋보기를 종합하여 친구 추천을 생성해드릴게요!</p>
                    </div>
                </div>
            </div>
        `;
    }
    
    // 하단 버튼 - 학생용과 교사용 구별
    
    if (isTeacherViewing) {
        // 교사가 학생 결과를 보는 경우 - 기존 버튼 유지 (교사용 버튼은 별도로 추가됨)
        html += `
            <div class="result-actions">
                <button id="relationship-result-back" class="btn btn-back-dashboard" data-i18n="modules.relationship.result.backToDashboard">
                    🏠 대시보드로 돌아가기
                </button>
            </div>
        </div>
        `;
    } else {
        // 학생이 직접 보는 경우 - 성격돋보기 검사 완료 여부에 따라 다른 버튼 표시
        const hasPersonalityResult = RelationshipModule.personalityResult && RelationshipModule.personalityResult !== null;
        
        if (hasPersonalityResult) {
            // 성격돋보기 검사 완료한 경우
            html += `
            <div class="result-actions">
                <button id="relationship-result-back" class="btn btn-back-dashboard" data-i18n="modules.relationship.result.backToDashboard">
                    🏠 학생 대시보드로 돌아가기
                </button>
            </div>
        </div>
        `;
        } else {
            // 성격돋보기 검사 미완료한 경우
            html += `
            <div class="result-actions">
                <button id="relationship-result-back" class="btn btn-back-dashboard" data-i18n="modules.relationship.result.backToDashboard">
                    🏠 학생 대시보드로 돌아가기
                </button>
            </div>
        </div>
        `;
        }
    }
    
    // 버튼 이벤트 리스너 설정
    setTimeout(() => {
        const backBtn = document.getElementById('relationship-result-back');
        const reanalyzeBtn = document.getElementById('relationship-reanalyze-btn');
        
        if (backBtn) {
            backBtn.addEventListener('click', async () => {
                console.log('🔧 결과 화면 뒤로가기 버튼 클릭됨');
                // 검사기록에서 보고 있는지 확인하여 적절히 처리
                await handleRelationshipStudentHistoryReturn();
            });
        }
        
        // 재분석 버튼은 onclick 이벤트로 처리되므로 여기서는 설정하지 않음
        // (HTML에서 onclick="reanalyzeRelationshipTest()" 사용)
        if (false) { // 비활성화
            reanalyzeBtn.addEventListener('click', async () => {
                console.log('🔧 교우관계지도 재분석 버튼 클릭됨');
                const confirmed = confirm('결과를 다시 분석하시겠습니까? 새로운 분석 결과로 업데이트됩니다.');
                if (confirmed) {
                    try {
                        showLoadingSpinner('재분석 중...');
                        
                        // 현재 결과의 선택 데이터를 사용하여 재분석
                        if (RelationshipModule.lastResult && RelationshipModule.lastResult.choices) {
                            console.log('🔄 재분석 시작:', RelationshipModule.lastResult.choices);
                            
                            // 🌐 AI 기반 다국어 분석 수행
                            RelationshipModule.answers = RelationshipModule.lastResult.choices;
                            const newAnalysisResult = await performRelationshipAnalysis(true); // 재분석임을 명시
                            
                            console.log('🔄 AI 재분석 결과:', newAnalysisResult);
                            
                            // 친구 추천도 다시 생성 (성격돋보기 완료 시)
                            let newFriendRecommendations = null;
                            if (RelationshipModule.personalityResult) {
                                console.log('🔄 친구 추천 재생성 시작');
                                try {
                                    newFriendRecommendations = await generatePersonalityBasedRecommendations();
                                    console.log('🔄 친구 추천 재생성 완료:', newFriendRecommendations);
                                } catch (error) {
                                    console.error('🔄 친구 추천 재생성 오류:', error);
                                }
                            }
                            
                            // 🌐 AI 분석 결과로 데이터 업데이트
                            RelationshipModule.lastResult.relationshipStyle = newAnalysisResult.relationshipStyle;
                            RelationshipModule.lastResult.analysis = newAnalysisResult;
                            RelationshipModule.lastResult.friendRecommendations = newFriendRecommendations;
                            
                            // 🔄 재분석된 결과를 Firestore에 저장
                            try {
                                console.log('🔄 재분석 결과 저장 시작');
                                await saveReanalysisResult(RelationshipModule.lastResult);
                                console.log('✅ 재분석 결과 저장 완료');
                            } catch (saveError) {
                                console.error('❌ 재분석 결과 저장 오류:', saveError);
                                // 저장 실패해도 화면 업데이트는 계속 진행
                            }
                            
                            // 결과 HTML 재생성
                            const resultContainer = document.getElementById('relationship-result');
                            if (resultContainer) {
                                const newResultHTML = generateResultHTML();
                                resultContainer.innerHTML = newResultHTML;
                                
                                // 🌐 재생성된 HTML에 번역 적용
                                if (window.I18n && window.I18n.translateElement) {
                                    window.I18n.translateElement(resultContainer);
                                }
                                
                                // 스크롤을 맨 위로 (모든 가능한 스크롤 컨테이너)
                                resultContainer.scrollTop = 0;
                                
                                // 교우관계지도 모듈 전체 스크롤도 맨 위로
                                const relationshipModule = document.getElementById('relationship-module');
                                if (relationshipModule) {
                                    relationshipModule.scrollTop = 0;
                                }
                                
                                // 전체 페이지 스크롤도 맨 위로
                                window.scrollTo(0, 0);
                                document.body.scrollTop = 0;
                                document.documentElement.scrollTop = 0;
                                
                                console.log('✅ 재분석 완료 및 화면 업데이트 (스크롤 위치 초기화)');
                            }
                        } else {
                            console.error('❌ 재분석할 데이터가 없습니다');
                            alert('재분석할 데이터를 찾을 수 없습니다.');
                        }
                        
                        hideLoadingSpinner();
                    } catch (error) {
                        console.error('❌ 재분석 중 오류:', error);
                        hideLoadingSpinner();
                        alert('재분석 중 오류가 발생했습니다. 다시 시도해주세요.');
                    }
                }
            });
        }
        
        // 성격돋보기 관련 버튼 이벤트 리스너 추가
        const personalityBtn = document.getElementById('go-to-personality-test');
        const updateBtn = document.getElementById('update-personality-recommendations');
        
        if (personalityBtn) {
            personalityBtn.addEventListener('click', () => {
                console.log('🔧 성격돋보기 검사하기 버튼 클릭됨');
                
                // 교우관계 모듈 숨기기
                document.getElementById('relationship-module').classList.add('hidden');
                document.getElementById('relationship-module').style.display = 'none';
                
                // 성격돋보기 모듈 표시
                const personalityModule = document.getElementById('personality-module');
                if (personalityModule) {
                    personalityModule.classList.remove('hidden');
                    personalityModule.style.display = 'block';
                    
                    // AppState 업데이트
                    if (window.AppState) {
                        window.AppState.currentScreen = 'personality-module';
                    }
                    
                    // 성격돋보기 모듈 초기화
                    if (typeof window.initPersonalityModule === 'function') {
                        window.initPersonalityModule();
                    }
                } else {
                    console.error('❌ 성격돋보기 모듈을 찾을 수 없습니다');
                    alert('성격돋보기 모듈을 찾을 수 없습니다.');
                }
            });
        }
        
        if (updateBtn) {
            updateBtn.addEventListener('click', () => {
                console.log('🔧 친구 추천 업데이트 버튼 클릭됨');
                alert('새로운 교우관계지도 검사를 통해 성격 기반 친구 추천을 받을 수 있습니다!\n대시보드에서 교우관계지도를 다시 시작해보세요.');
                
                // 대시보드로 돌아가기
                document.getElementById('relationship-module').classList.add('hidden');
                document.getElementById('student-dashboard').classList.remove('hidden');
                document.getElementById('student-dashboard').style.display = 'block';
                window.AppState.currentScreen = 'student-dashboard';
            });
        }
        
        // 성격돋보기 완료 시 학급 참여율 확인 및 메시지 업데이트
        const participationSection = document.getElementById('personality-participation-section');
        if (participationSection && RelationshipModule.personalityResult) {
            checkAndUpdatePersonalityParticipation();
        }
    }, 100);
    
    return html;
}

/**
 * 다국어 참여 현황 텍스트 생성
 */
function getParticipationText(completedCount, totalStudents, participationRate) {
    const currentLanguage = window.I18n?.currentLanguage || 'ko';
    
    // 🔧 안전장치: undefined 값들 처리
    const safeCompletedCount = completedCount || 0;
    const safeTotalStudents = totalStudents || '?';
    const safeParticipationRate = participationRate || 0;
    
    if (currentLanguage === 'en') {
        return `Currently ${safeCompletedCount} out of ${safeTotalStudents} students (${safeParticipationRate.toFixed(1)}%) have completed the Personality Explorer.`;
    } else if (currentLanguage === 'th') {
        return `ปัจจุบันนักเรียนในชั้นของเรา ${safeCompletedCount} คนจาก ${safeTotalStudents} คน (${safeParticipationRate.toFixed(1)}%) ได้ทำเครื่องมือสำรวจบุคลิกภาพเสร็จแล้ว`;
    } else {
        return `현재 우리 반 ${safeCompletedCount}명/${safeTotalStudents}명 (${safeParticipationRate.toFixed(1)}%)이 성격돋보기를 완료했어요.`;
    }
}

/**
 * 학급 참여율 확인 및 메시지 업데이트
 */
async function checkAndUpdatePersonalityParticipation() {
    try {
        const participationData = await checkClassPersonalityParticipation();
        const participationSection = document.getElementById('personality-participation-section');
        
        if (!participationSection) return;
        
        const { totalStudents, completedCount, participationRate, isRecommendationAvailable } = participationData;
        
        // 🔧 디버깅: participationData 확인
        console.log('🔧 checkAndUpdatePersonalityParticipation - participationData:', participationData);
        console.log('🔧 totalStudents:', totalStudents, typeof totalStudents);
        console.log('🔧 completedCount:', completedCount, typeof completedCount);
        console.log('🔧 participationRate:', participationRate, typeof participationRate);
        
        let html = '';
        
        if (isRecommendationAvailable) {
            // 80% 이상 참여 - 실시간 친구 추천 생성
            console.log('🔧 참여율 충족 - 실시간 친구 추천 생성 시작');
            
            // 먼저 로딩 메시지 표시
            const currentLanguage = window.I18n?.currentLanguage || 'ko';
            let participationText, generatingText, pleaseWaitText, titleText;
            
            if (currentLanguage === 'en') {
                // 🔧 안전장치: totalStudents가 undefined인 경우 처리
                const safeTotalStudents = totalStudents || '?';
                participationText = `${completedCount} out of ${safeTotalStudents} students (${participationRate.toFixed(1)}%) in our class have completed the Personality Explorer!`;
                generatingText = "We'll generate friend recommendations by combining Friendship Map and Personality Explorer results!";
                pleaseWaitText = "Please wait a moment...";
                titleText = "Generating Comprehensive Friend Recommendations...";
            } else if (currentLanguage === 'th') {
                // 🔧 안전장치: totalStudents가 undefined인 경우 처리
                const safeTotalStudents = totalStudents || '?';
                participationText = `นักเรียนในชั้นของเรา ${completedCount} คนจาก ${safeTotalStudents} คน (${participationRate.toFixed(1)}%) ได้ทำเครื่องมือสำรวจบุคลิกภาพเสร็จแล้ว!`;
                generatingText = "เราจะสร้างคำแนะนำเพื่อนโดยรวมผลลัพธ์จากแผนที่ความสัมพันธ์กับเพื่อนและเครื่องมือสำรวจบุคลิกภาพ!";
                pleaseWaitText = "กรุณารอสักครู่...";
                titleText = "กำลังสร้างคำแนะนำเพื่อนแบบครอบคลุม...";
            } else {
                // 🔧 안전장치: totalStudents가 undefined인 경우 처리
                const safeTotalStudents = totalStudents || '?';
                participationText = `우리 반 ${completedCount}명/${safeTotalStudents}명 (${participationRate.toFixed(1)}%)이 성격돋보기를 완료했어요!`;
                generatingText = "교우관계지도와 성격돋보기 결과를 종합하여 친구 추천을 생성해드릴게요!";
                pleaseWaitText = "잠시만 기다려주세요...";
                titleText = "종합 친구 추천 생성 중...";
            }

            html = `
                <div class="personality-prompt-section">
                    <h3>✨ ${titleText}</h3>
                    <div class="prompt-content">
                        <div class="prompt-icon loading-spinner">
                            <div class="spinner-container">
                                <div class="spinner-ring"></div>
                                <div class="spinner-text">📊</div>
                    </div>
                </div>
                        <p><strong>${participationText}</strong></p>
                        <p>${generatingText}</p>
                        <p>${pleaseWaitText}</p>
                    </div>
                </div>
                <style>
                    .spinner-container {
                        position: relative;
                        display: inline-block;
                        width: 40px;
                        height: 40px;
                    }
                    .spinner-ring {
                        position: absolute;
                        top: 0;
                        left: 0;
                        width: 100%;
                        height: 100%;
                        border: 3px solid #e3f2fd;
                        border-top: 3px solid #2196f3;
                        border-radius: 50%;
                        animation: spin-ring 1s linear infinite;
                    }
                    .spinner-text {
                        position: absolute;
                        top: 50%;
                        left: 50%;
                        transform: translate(-50%, -50%);
                        font-size: 20px;
                        animation: pulse-icon 2s ease-in-out infinite;
                    }
                    @keyframes spin-ring {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                    @keyframes pulse-icon {
                        0%, 100% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                        50% { opacity: 0.7; transform: translate(-50%, -50%) scale(1.1); }
                    }
                </style>
            `;
            
            // 실시간 친구 추천 생성 (비동기) - 이미 저장된 추천이 있으면 생성하지 않음
            setTimeout(async () => {
                try {
                    const section = document.getElementById('personality-participation-section');
                    if (!section) return;
                    
                    // 🔧 이미 저장된 친구추천이 있는지 확인
                    if (RelationshipModule.lastResult && RelationshipModule.lastResult.friendRecommendations) {
                        console.log('✅ 이미 저장된 친구추천 사용 (실시간 생성 방지)');
                        section.innerHTML = generateFriendRecommendationsHTML(RelationshipModule.lastResult.friendRecommendations);
                        return;
                    }
                    
                    // 저장된 추천이 없는 경우에만 새로 생성
                    const recommendations = await generatePersonalityBasedRecommendations();
                    
                    if (recommendations && section) {
                        // 친구 추천 성공 - 파이어베이스에 저장
                        section.innerHTML = generateFriendRecommendationsHTML(recommendations);
                        console.log('🎉 실시간 친구 추천 생성 완료:', recommendations);
                        
                        // 🔧 생성된 친구추천을 결과에 저장하고 파이어베이스에 업데이트
                        if (RelationshipModule.lastResult) {
                            RelationshipModule.lastResult.friendRecommendations = recommendations;
                            try {
                                await saveFriendRecommendationsToFirebase(RelationshipModule.lastResult.id, recommendations);
                                console.log('✅ 친구추천 파이어베이스 저장 완료');
                            } catch (saveError) {
                                console.error('❌ 친구추천 파이어베이스 저장 오류:', saveError);
                            }
                        }
                    } else if (section) {
                        // 친구 추천 실패 또는 데이터 없음
                        section.innerHTML = `
                            <div class="personality-prompt-section">
                                <h3>✨ <span data-i18n="modules.relationship.result.comprehensiveRecommendationReady">종합 친구 추천 준비 완료!</span></h3>
                                <div class="prompt-content">
                                    <div class="prompt-icon">🎉</div>
                                    <p><strong>${participationText}</strong></p>
                                    <p data-i18n="modules.relationship.result.insufficientData">충분한 친구들이 참여했지만, 현재 추천 가능한 친구 데이터가 부족해요.</p>
                                    <p data-i18n="modules.relationship.result.tryAgainLater">조금 더 기다린 후 다시 확인해보세요!</p>
                                    <div style="background: #e3f2fd; padding: 15px; border-radius: 10px; margin-top: 15px;">
                                        <p style="margin: 0; color: #1565c0; font-weight: 500;">💡 <strong data-i18n="modules.relationship.result.recommendationCriteria">추천 기준: 교우관계 패턴(30%) + 성격 궁합도(50%) + 관계 발전 가능성(20%) = 종합 분석</strong></p>
                                    </div>
                                    <div style="margin-top: 20px;">
                                        <button onclick="generateFriendRecommendationsManually()" style="background: #4CAF50; color: white; border: none; padding: 10px 20px; border-radius: 20px; cursor: pointer; font-size: 0.9rem;">
                                            🔄 <span data-i18n="modules.relationship.result.reanalyzeButton">재분석</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        `;
                        
                        // 🌐 동적으로 생성된 HTML에 번역 적용
                        if (window.I18n && window.I18n.translateElement) {
                            window.I18n.translateElement(section);
                        }
                    }
                } catch (error) {
                    console.error('실시간 친구 추천 생성 오류:', error);
                    const section = document.getElementById('personality-participation-section');
                    if (section) {
                        section.innerHTML = `
                            <div class="personality-prompt-section">
                                <h3>❌ 친구 추천 생성 실패</h3>
                                <div class="prompt-content">
                                    <div class="prompt-icon">⚠️</div>
                                    <p>친구 추천을 생성하는 중 오류가 발생했어요.</p>
                                    <p>나중에 다시 시도해보세요!</p>
                                    <div style="margin-top: 20px;">
                                        <button onclick="generateFriendRecommendationsManually()" style="background: #FF9800; color: white; border: none; padding: 10px 20px; border-radius: 20px; cursor: pointer; font-size: 0.9rem;">
                                            🔄 <span data-i18n="modules.relationship.result.reanalyzeButton">재분석</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        `;
                        
                        // 🌐 동적으로 생성된 HTML에 번역 적용
                        if (window.I18n && window.I18n.translateElement) {
                            window.I18n.translateElement(section);
                        }
                    }
                }
            }, 1000); // 1초 후 실행
        } else {
            // 80% 미만 참여 - 친구 추천 불가
            // 다국어 텍스트 생성
            const currentLanguage = window.I18n?.currentLanguage || 'ko';
            let preparingTitle, requirementText, encouragementText, goalText;
            
            // 🔧 안전장치: totalStudents가 undefined인 경우 처리
            const safeTotalStudents = totalStudents || 1;
            const targetCount = Math.ceil(safeTotalStudents * 0.8);
            const remainingCount = Math.max(targetCount - completedCount, 0);
            
            if (currentLanguage === 'en') {
                preparingTitle = "Preparing Comprehensive Friend Recommendations";
                requirementText = "For accurate comprehensive friend recommendations, <strong>more than 80% of classmates</strong> need to participate.";
                encouragementText = "You can receive more accurate recommendations when more friends complete the Personality Explorer!";
                goalText = totalStudents ? `<strong>Goal:</strong> ${targetCount} or more participants (${remainingCount} more needed)` : `<strong>Goal:</strong> More classmates need to participate`;
            } else if (currentLanguage === 'th') {
                preparingTitle = "กำลังเตรียมคำแนะนำเพื่อนแบบครอบคลุม";
                requirementText = "สำหรับคำแนะนำเพื่อนแบบครอบคลุมที่แม่นยำ จำเป็นต้องมี<strong>เพื่อนร่วมชั้นมากกว่า 80%</strong> เข้าร่วม";
                encouragementText = "คุณจะได้รับคำแนะนำที่แม่นยำมากขึ้นเมื่อเพื่อนๆ ทำเครื่องมือสำรวจบุคลิกภาพให้เสร็จมากขึ้น!";
                goalText = totalStudents ? `<strong>เป้าหมาย:</strong> ${targetCount} คนขึ้นไป (ต้องการอีก ${remainingCount} คน)` : `<strong>เป้าหมาย:</strong> เพื่อนร่วมชั้นต้องเข้าร่วมมากขึ้น`;
            } else {
                preparingTitle = "종합 친구 추천 준비 중";
                requirementText = "정확한 종합 친구 추천을 위해서는 <strong>반 친구들의 80% 이상</strong> 참여가 필요해요.";
                encouragementText = "더 많은 친구들이 성격돋보기를 완료하면 더 정확한 추천을 받을 수 있어요!";
                goalText = totalStudents ? `<strong>목표:</strong> ${targetCount}명 이상 참여 (현재 ${remainingCount}명 더 필요)` : `<strong>목표:</strong> 더 많은 반 친구들의 참여가 필요해요`;
            }

            html = `
                <div class="personality-prompt-section">
                    <h3>📊 ${preparingTitle}</h3>
                    <div class="prompt-content">
                        <div class="prompt-icon">📈</div>
                        <p><strong>${getParticipationText(completedCount, totalStudents, participationRate)}</strong></p>
                        <p>${requirementText}</p>
                        <p>${encouragementText}</p>
                        <div style="background: #fff3e0; padding: 15px; border-radius: 10px; margin-top: 15px;">
                            <p style="margin: 0; color: #ef6c00; font-weight: 500;">🎯 ${goalText}</p>
                        </div>
                    </div>
                </div>
            `;
        }
        
        participationSection.innerHTML = html;
        
        // 🌐 동적으로 생성된 HTML에 번역 적용
        if (window.I18n && window.I18n.translateElement) {
            window.I18n.translateElement(participationSection);
        }
        
    } catch (error) {
        console.error('학급 참여율 확인 및 업데이트 오류:', error);
        const participationSection = document.getElementById('personality-participation-section');
        if (participationSection) {
            participationSection.innerHTML = `
                <div class="personality-prompt-section">
                    <h3>❌ 참여 현황 확인 실패</h3>
                    <div class="prompt-content">
                        <div class="prompt-icon">⚠️</div>
                        <p>학급 성격돋보기 참여 현황을 확인하는 중 오류가 발생했어요.</p>
                        <p>나중에 다시 확인해보세요!</p>
                    </div>
                </div>
            `;
        }
    }
}

/**
 * 학번으로 친구 이름 찾기
 */
function getFriendNameByNumber(studentNumber) {
    // RelationshipModule.classmates에서 이름 찾기
    const classmate = RelationshipModule.classmates.find(c => c.studentNumber == studentNumber);
    if (classmate && classmate.name) {
        return classmate.name;
    }
    
    // 현재 사용자인지 확인
    const currentUser = RelationshipModule.currentUser;
    if (currentUser && (currentUser.studentNumber == studentNumber || currentUser.number == studentNumber)) {
        return currentUser.name || '나';
    }
    
    // 이름을 찾을 수 없으면 번호만 반환
    return `${studentNumber}번`;
}

/**
 * 친구 추천 HTML 생성 (초등학생 친화적 디자인)
 */
function generateFriendRecommendationsHTML(recommendations) {
    let html = `
        <div class="friend-recommendations-section">
            <div class="recommendation-header">
                <h3 class="section-title" style="font-weight: 700 !important;">
                    <span class="title-icon">👥</span>
                    <span data-i18n="modules.relationship.result.newFriendRecommendations" style="font-weight: 700 !important;"><strong style="font-weight: 700 !important;">새로운 친구 추천</strong></span>
                </h3>
                <p data-i18n="modules.relationship.result.recommendationIntro">교우관계지도와 성격돋보기 결과를 종합하여 새로운 친구들을 추천해드려요!</p>
                <p><strong data-i18n="modules.relationship.result.recommendationSubtitle">새로운 인연을 만들어보세요!</strong></p>
            </div>
    `;
    
    
    // 새로운 친구 추천
    if (recommendations.new && recommendations.new.length > 0) {
        html += `
            <div class="new-friends">
                <div class="section-header">
                    <h4><span data-i18n="modules.relationship.result.recommendedFriends">🌟 추천 친구들</span></h4>
                    <p class="section-desc" data-i18n="modules.relationship.result.recommendedFriendsDesc">새롭게 발견할 수 있는 나와 잘 맞는 친구들이에요!</p>
                </div>
                <div class="friend-recommendation-grid">
                    ${recommendations.new.map((friend, index) => {
                        const friendName = getFriendNameByNumber(friend.studentNumber);
                        const getTranslation = (key, fallback) => {
                            try {
                                if (typeof window.t === 'function') {
                                    const translation = window.t(key);
                                    if (translation && translation !== key && typeof translation === 'string') {
                                        return translation;
                                    }
                                }
                                if (window.I18n && window.I18n.currentLanguage && window.I18n.translations) {
                                    const langData = window.I18n.translations[window.I18n.currentLanguage];
                                    if (langData) {
                                        const keys = key.split('.');
                                        let value = langData;
                                        for (const k of keys) {
                                            if (value && typeof value === 'object' && k in value) {
                                                value = value[k];
                                            } else {
                                                value = null;
                                                break;
                                            }
                                        }
                                        if (value && typeof value === 'string') {
                                            return value;
                                        }
                                    }
                                }
                                return fallback;
                            } catch (error) {
                                return fallback;
                            }
                        };
                        
                        const compatibilityLevel = friend.compatibility >= 90 ? getTranslation('modules.relationship.result.compatibilityLevels.perfect', '완벽한 궁합') : 
                                                 friend.compatibility >= 80 ? getTranslation('modules.relationship.result.compatibilityLevels.veryGood', '매우 좋은 궁합') : 
                                                 friend.compatibility >= 70 ? getTranslation('modules.relationship.result.compatibilityLevels.good', '좋은 궁합') : getTranslation('modules.relationship.result.compatibilityLevels.decent', '괜찮은 궁합');
                        const compatibilityColor = friend.compatibility >= 90 ? '#ff6b6b' : 
                                                  friend.compatibility >= 80 ? '#4ecdc4' : 
                                                  friend.compatibility >= 70 ? '#45b7d1' : '#96ceb4';
                        
                        return `
                        <div class="recommendation-card">
                            <div class="friend-header">
                                <div class="friend-rank new-friend">${index + 1}</div>
                                <div class="friend-details">
                                    <div class="friend-name">${friend.studentNumber}번 ${friendName}</div>
                                </div>
                                <div class="compatibility-badge new" style="background-color: ${compatibilityColor}">
                                    <span class="compatibility-score">${friend.compatibility}%</span>
                                    <span class="compatibility-level">${compatibilityLevel}</span>
                                </div>
                            </div>
                            <div class="recommendation-reason">
                                <p>${friend.reason}</p>
                            </div>
                            <div class="approach-tips">
                                <div class="tips-header">
                                    <strong data-i18n="modules.relationship.result.approachTips">친해지는 방법</strong>
                                </div>
                                <div class="tips-list">
                                    ${friend.approachTips.map(tip => `
                                        <div class="tip-item">
                                            <span class="tip-number">-</span>
                                            <span>${tip}</span>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }
    
    html += '</div>';
    return html;
}

/**
 * 성격돋보기 유도 HTML 생성 (미완료 시)
 */
function generatePersonalityPromptHTML() {
    return `
        <div class="personality-prompt-section">
            <h3 data-i18n="modules.relationship.result.personalityPromptTitle">🔍 성격돋보기 검사를 완료해보세요!</h3>
            <div class="prompt-content">
                <div class="prompt-icon">🔒</div>
                <p data-i18n="modules.relationship.result.personalityPromptDesc">교우관계지도와 성격돋보기를 함께 완료하면 더 정확한 친구 추천을 받을 수 있어요!</p>
                <button id="go-to-personality-test" class="btn btn-primary" data-i18n="modules.relationship.result.personalityPromptButton">
                    🔍 성격돋보기 하러 가기
                </button>
            </div>
        </div>
    `;
}

/**
 * 성격돋보기 업데이트 안내 HTML 생성 (완료했지만 미연동 시)
 */
function generatePersonalityUpdatePromptHTML() {
    return `
        <div class="personality-prompt-section">
            <h3>✨ 성격돋보기 완료! 친구 추천 업데이트하기</h3>
            <div class="prompt-content">
                <div class="prompt-icon">🎉</div>
                <p>성격돋보기 검사를 완료하셨네요! 축하해요!</p>
                <p>이제 나의 성격에 맞는 친구들을 추천받을 수 있어요.</p>
                <p>교우관계지도를 다시 해서 성격 기반 친구 추천을 받아보세요!</p>
                <button id="update-personality-recommendations" class="btn btn-primary">
                    🔄 친구 추천 업데이트하기
                </button>
            </div>
        </div>
    `;
}

/**
 * 성격돋보기 처리 중 HTML 생성 (완료 및 연동됨)
 */
function generatePersonalityProcessingHTML() {
    return `
        <div class="personality-prompt-section">
            <h3>🎯 종합 친구 추천 준비 중</h3>
            <div class="prompt-content">
                <div class="prompt-icon loading-spinner">⏳</div>
                <p>성격돋보기 결과와 교우관계지도를 종합 분석하고 있어요!</p>
                <p>곧 나에게 딱 맞는 친구들을 추천해드릴게요.</p>
                <p>다음에 교우관계지도를 할 때 더 정확한 추천을 받을 수 있어요!</p>
            </div>
        </div>
    `;
}

/**
 * 대시보드로 돌아가기 (모달 닫고 첫 페이지로 이동)
 */
async function goBackToDashboard_Modal() {
    // 모달 닫기
    if (typeof window.hideModal === 'function') {
        window.hideModal();
    }
    
    // URL 파라미터에서 testId 확인 (검사기록 보기인 경우)
    const urlParams = new URLSearchParams(window.location.search);
    const testId = urlParams.get('testId');
    
    if (testId) {
        console.log('✅ 모달에서 검사기록 보기 상황 - 검사기록 탭으로 이동');
        
        // 학생 프로필로 돌아가기
        window.AppState.currentTestId = null;
        showScreen('student-profile');
        
        // 검사기록 탭 활성화
        setTimeout(() => {
            const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
            if (testHistoryTab) {
                testHistoryTab.click();
                console.log('✅ 검사기록 탭 활성화 완료');
            }
        }, 100);
    } else {
    // 첫 페이지(학생 대시보드)로 이동
    if (typeof window.showScreen === 'function') {
        window.showScreen('student-dashboard');
        }
    }
}

/**
 * 이미 검사 완료된 경우 메시지 표시
 */
function showRelationshipTestCompletedMessage() {
    // 현재 언어 확인
    let currentLang = 'ko'; // 기본값
    if (window.I18n && window.I18n.currentLanguage) {
        currentLang = window.I18n.currentLanguage;
    } else if (localStorage.getItem('selectedLanguage')) {
        currentLang = localStorage.getItem('selectedLanguage');
    }

    // 언어별 텍스트 정의
    const translations = {
        ko: {
            title: '교우관계지도',
            modalTitle: '이번 달 검사를 이미 완료했어요!',
            description1: '교우관계지도 검사는 한 달에 한 번 하는 것을 추천해요.',
            description2: '다음 달까지 기다리거나 다시 실시할 수 있어요.',
            nextMonthButton: '다음 달에 참여하기',
            retakeButton: '다시 실시하기',
            confirmButton: '확인'
        },
        en: {
            title: 'Friendship Map',
            modalTitle: "You've already completed this month's test!",
            description1: 'We recommend taking the Friendship Map test once per month.',
            description2: 'You can wait until next month or retake it now.',
            nextMonthButton: 'Wait for Next Month',
            retakeButton: 'Retake Test',
            confirmButton: 'OK'
        },
        th: {
            title: 'แผนที่ความสัมพันธ์กับเพื่อน',
            modalTitle: 'คุณได้ทำแบบทดสอบประจำเดือนนี้แล้ว!',
            description1: 'เราแนะนำให้ทำแบบทดสอบแผนที่มิตรภาพเดือนละครั้ง',
            description2: 'คุณสามารถรอจนถึงเดือนหน้าหรือทำใหม่ตอนนี้ได้',
            nextMonthButton: 'รอเดือนหน้า',
            retakeButton: 'ทำใหม่',
            confirmButton: 'ตกลง'
        }
    };

    const t = translations[currentLang] || translations.ko;

    const modalContent = `
        <div class="completed-test-modal">
            <div class="modal-icon">✅</div>
            <h3>${t.modalTitle}</h3>
            <p>${t.description1}</p>
            <p>${t.description2}</p>
            <div class="modal-actions" style="display: flex; gap: 10px; justify-content: center; margin-top: 20px;">
                <button onclick="goBackToMainDashboard()" class="btn btn-secondary">${t.nextMonthButton}</button>
                <button onclick="restartRelationshipTest()" class="btn btn-primary">${t.retakeButton}</button>
            </div>
        </div>
    `;
    
    // 모달 표시 - 여러 모달 시스템 지원
    if (window.showModal) {
        window.showModal(t.title, modalContent);
    } else {
        // 대체 방법: alert 사용
        alert(t.modalTitle + '\n\n' + t.description1 + '\n' + t.description2);
    }
}

/**
 * 다음 달에 참여하기 - 확인 창 없이 바로 첫 화면으로 돌아가기
 */
async function goBackToMainDashboard() {
    console.log('🔧 다음 달에 참여하기 버튼 클릭됨 - 바로 첫 화면으로 이동');
    
    // 모달 닫기
    if (typeof window.hideModal === 'function') {
        window.hideModal();
    }
    
    // 모듈 상태 초기화
    resetRelationshipModuleState();
    
    // 교우관계지도 모듈 숨기기
    const relationshipModule = document.getElementById('relationship-module');
    if (relationshipModule) {
        relationshipModule.classList.add('hidden');
    }
    
    // 학생 대시보드로 돌아가기
    showScreen('student-dashboard');
    console.log('✅ 학생 대시보드로 이동 완료');
}

/**
 * 교우관계지도 검사 다시 실시하기
 */
async function restartRelationshipTest() {
    // 현재 언어 확인
    let currentLang = 'ko';
    if (window.I18n && window.I18n.currentLanguage) {
        currentLang = window.I18n.currentLanguage;
    } else if (localStorage.getItem('selectedLanguage')) {
        currentLang = localStorage.getItem('selectedLanguage');
    }

    // 바로 검사 재시작 (확인 메시지 없음)

    try {
            // 모달 닫기 - 모든 가능한 방법으로 강제 닫기
            console.log('🔧 모달 닫기 시작');
            
            // 방법 1: 모든 모달 관련 요소 즉시 제거/숨김
            const allModalElements = document.querySelectorAll(
                '.modal-backdrop, #modal-backdrop, .modal, [class*="modal"], [id*="modal"], .completed-test-modal'
            );
            
            allModalElements.forEach((element, index) => {
                console.log(`🔧 모달 요소 ${index + 1} 처리:`, element.className, element.id);
                element.style.display = 'none !important';
                element.style.visibility = 'hidden !important';
                element.style.opacity = '0 !important';
                element.classList.add('hidden');
                
                // 부모 요소도 확인하여 모달 컨테이너인 경우 숨김
                if (element.parentElement && (
                    element.parentElement.classList.contains('modal-backdrop') ||
                    element.parentElement.id === 'modal-backdrop'
                )) {
                    element.parentElement.style.display = 'none !important';
                    element.parentElement.style.visibility = 'hidden !important';
                    element.parentElement.classList.add('hidden');
                }
            });
            
            // 방법 2: body 스타일 복원
            document.body.style.overflow = '';
            document.body.style.position = '';
            document.documentElement.style.overflow = '';
            
            // 방법 3: window.hideModal 함수 호출
            if (typeof window.hideModal === 'function') {
                window.hideModal();
                console.log('✅ window.hideModal 호출 완료');
            }
            
            // 방법 4: 0.1초 후 추가 정리 (비동기 모달 대응)
            setTimeout(() => {
                const remainingModals = document.querySelectorAll(
                    '.modal-backdrop, #modal-backdrop, .modal, [class*="modal"], [id*="modal"]'
                );
                remainingModals.forEach(modal => {
                    if (modal.style.display !== 'none') {
                        modal.style.display = 'none !important';
                        modal.remove();
                    }
                });
                console.log('✅ 지연 모달 정리 완료');
            }, 100);
            
            console.log('✅ 모든 모달 닫기 처리 완료');
            
            // 기존 데이터 삭제
            await deleteExistingRelationshipData();
            
            // 모듈 상태 초기화
            RelationshipModule.currentStep = 'intro';
            RelationshipModule.questionIndex = 0;
            RelationshipModule.answers = {};
            RelationshipModule.isCompleted = false;
            RelationshipModule.lastResult = null;
            
            // 검사 시작
            await startRelationshipTest();
            
    } catch (error) {
        console.error('검사 재시작 중 오류:', error);
        alert('검사를 다시 시작하는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    }
}

/**
 * 기존 교우관계지도 데이터 삭제
 */
async function deleteExistingRelationshipData() {
    try {
        const currentUser = RelationshipModule.currentUser;
        const currentMonth = getCurrentMonth();
        const studentId = createStudentId(currentUser);
        
        console.log('🗑️ 기존 교우관계지도 데이터 삭제 시작:', {
            studentId,
            currentMonth
        });
        
        // relationshipResults 컬렉션에서 기존 데이터 삭제
        const testQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('studentId', '==', studentId),
            window.where('month', '==', currentMonth)
        );
        
        const snapshot = await window.getDocs(testQuery);
        
        if (!snapshot.empty) {
            const deletePromises = [];
            snapshot.forEach(doc => {
                deletePromises.push(window.deleteDoc(doc.ref));
                console.log('🗑️ 삭제할 문서 ID:', doc.id);
            });
            
            await Promise.all(deletePromises);
            console.log('✅ 기존 교우관계지도 데이터 삭제 완료');
            
            // 교사 화면 캐시 무효화
            if (window.TeacherRelationship) {
                window.TeacherRelationship.sociogramData = null;
                window.TeacherRelationship.cache.clear();
                console.log('🗑️ 교사 교우관계 캐시 무효화 완료');
            }
            
            // AI 분석 캐시 무효화
            if (window.RelationshipAICache) {
                window.RelationshipAICache.clear();
                console.log('🗑️ 교우관계 AI 캐시 무효화 완료');
            }
        } else {
            console.log('ℹ️ 삭제할 기존 데이터가 없습니다');
        }
        
    } catch (error) {
        console.error('기존 데이터 삭제 중 오류:', error);
        throw error;
    }
}

// PDF 저장 기능 제거됨

/**
 * 유틸리티 함수들
 */

/**
 * 현재 월 반환 (YYYY-MM 형식)
 */
function getCurrentMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * 학생 ID 생성
 */
function createStudentId(userInfo) {
    if (!userInfo) {
        console.error('🔧 createStudentId - userInfo가 null/undefined');
        return null;
    }
    
    // number 또는 studentNumber 필드 사용 (호환성 고려)
    const studentNumber = userInfo.studentNumber || userInfo.number;
    // class 또는 className 필드 사용 (호환성 고려), 기본값은 1반
    const classNumber = userInfo.class || userInfo.className || '1';
    
    console.log('🔧 createStudentId 디버깅:');
    console.log('  - userInfo:', userInfo);
    console.log('  - userInfo.studentNumber:', userInfo.studentNumber);
    console.log('  - userInfo.number:', userInfo.number);
    console.log('  - studentNumber:', studentNumber);
    console.log('  - userInfo.class:', userInfo.class);
    console.log('  - classNumber:', classNumber);
    
    // 필수 필드 검증
    if (!userInfo.school || !userInfo.grade || !studentNumber) {
        console.error('🔧 createStudentId - 필수 필드 누락:', {
            school: userInfo.school,
            grade: userInfo.grade,
            studentNumber: studentNumber
        });
        return null;
    }
    
    const result = `${userInfo.school}_${userInfo.grade}_${classNumber}_${studentNumber}`;
    console.log('  - 생성된 ID:', result);
    
    return result;
}

/**
 * 로딩 스피너 표시
 */
function showLoadingSpinner(message = '로딩 중...') {
    const loadingElement = document.getElementById('loading');
    const loadingText = document.getElementById('loading-text');
    
    if (loadingText) {
        loadingText.textContent = message;
    }
    
    if (loadingElement) {
        loadingElement.classList.remove('hidden');
    }
}

/**
 * 로딩 스피너 숨기기
 */
function hideLoadingSpinner() {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
        loadingElement.classList.add('hidden');
    }
}


/**
 * 다음 버튼에 스피너 표시 (기존 + 인라인 버튼 모두)
 */
function showNextButtonSpinner() {
    const nextBtn = document.getElementById('next-relationship-question');
    const nextBtnInline = document.getElementById('next-relationship-question-inline');
    
    [nextBtn, nextBtnInline].forEach(btn => {
        if (btn) {
            // 버튼 비활성화
            btn.disabled = true;
            
            // 원본 텍스트 저장
            if (!btn.dataset.originalText) {
                btn.dataset.originalText = btn.textContent;
            }
            
            // 스피너와 텍스트 표시 (다국어 지원)
            const analyzingText = getTranslation('modules.friendship.ui.analyzing', '분석 중...');
            btn.innerHTML = `
                <span style="display: inline-flex; align-items: center; gap: 8px;">
                    <div style="width: 16px; height: 16px; border: 2px solid #ffffff40; border-top: 2px solid #ffffff; border-radius: 50%; animation: spin 1s linear infinite;"></div>
                    ${analyzingText}
                </span>
            `;
        }
    });
        
    // CSS 애니메이션 추가 (한 번만)
    if (!document.getElementById('button-spinner-style')) {
        const style = document.createElement('style');
        style.id = 'button-spinner-style';
        style.textContent = `
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }
}

/**
 * 다음 버튼 스피너 제거 (기존 + 인라인 버튼 모두)
 */
function hideNextButtonSpinner() {
    const nextBtn = document.getElementById('next-relationship-question');
    const nextBtnInline = document.getElementById('next-relationship-question-inline');
    
    [nextBtn, nextBtnInline].forEach(btn => {
        if (btn && btn.dataset.originalText) {
            // 원본 텍스트 복원
            btn.textContent = btn.dataset.originalText;
            btn.disabled = false;
            delete btn.dataset.originalText;
        }
    });
}

/**
 * 화면 전환 함수
 */
function showRelationshipScreen(screenName) {
    if (typeof window.showScreen === 'function') {
        window.showScreen(screenName);
    } else {
        console.warn('showScreen 함수를 찾을 수 없습니다.');
    }
}



// 모듈 초기화 (DOM 로드 후)
document.addEventListener('DOMContentLoaded', function() {
    // Firebase 준비 후 초기화
    if (window.db) {
        initRelationshipModule();
    } else {
        window.addEventListener('firebaseReady', function() {
            initRelationshipModule();
        });
    }
});

// ========== 10가지 관계 스타일 분석 시스템 ==========

/**
 * 10가지 관계 스타일 데이터 정의
 */
const RELATIONSHIP_STYLES = {
    bridge_builder: {
        name: '다리건설자형',
        emoji: '🌉',
        description: '다양한 친구들과 골고루 연결되어 모두를 이어주는 특별한 능력을 가진 너!',
        abilities: [
            '서로 다른 친구들을 자연스럽게 연결해주는 뛰어난 능력',
            '누구와도 쉽게 친해질 수 있는 따뜻한 사교성',
            '갈등이 생겼을 때 중간에서 해결해주는 현명한 지혜',
            '친구들의 다양한 관심사를 파악하고 공통점을 찾아내는 통찰력',
            '어색한 분위기를 자연스럽게 풀어주는 특별한 재능'
        ],
        activities: [
            '여러 친구들이 함께하는 단체 게임 주도하기',
            '새로운 친구를 기존 친구들에게 소개하기',
            '다양한 그룹의 친구들과 어울리기'
        ],
        styleDescription: '너는 친구들 사이의 다리 역할을 하는 특별한 친구야! 서로 다른 성격의 친구들을 자연스럽게 연결해주고, 모두가 함께 어울릴 수 있게 도와주는 능력이 있어.',
        practiceMethods: [
            '이번 주에 평소 잘 안 어울렸던 친구와 함께 놀아보기',
            '쉬는 시간에 혼자 있는 친구에게 먼저 다가가 말 걸어보기',
            '서로 다른 그룹의 친구들을 함께 모아 재미있는 활동 제안하기'
        ],
        growthMethods: [
            '친구들의 관심사를 더 자세히 알아보고 공통점 찾아보기',
            '갈등이 생겼을 때 양쪽 이야기를 차분히 들어주는 연습하기',
            '새로운 친구를 사귈 때 기존 친구들과도 잘 어울릴 수 있도록 도와주기'
        ],
        goal: '이번 달에는 더 많은 친구들과 친해지고 모두가 함께 어울릴 수 있도록 도와주기'
    },
    reliable_supporter: {
        name: '든든한지지자형',
        emoji: '🛡️',
        description: '친구들에게 믿음직한 도움을 주고, 언제나 곁에서 응원해주는 든든한 너!',
        abilities: [
            '친구가 힘들 때 든든한 버팀목이 되어주는 믿음직한 능력이 있어요',
            '어려운 상황에서도 침착하게 도움을 주는 현명한 지혜를 가지고 있어요',
            '친구들의 고민을 잘 들어주고 따뜻한 조언을 해주는 마음을 가지고 있어요'
        ],
        activities: [
            '친구가 어려워하는 공부 도와주기',
            '힘든 일이 있는 친구 위로하고 응원하기',
            '친구들과 함께 문제 해결 방법 찾아보기'
        ],
        styleDescription: '너는 친구들에게 든든한 지지자가 되어주는 특별한 친구야! 어려운 일이 있을 때마다 먼저 나서서 도와주고, 친구들이 너를 믿고 의지할 수 있게 해줘.',
        practiceMethods: [
            '친구가 힘들어 보일 때 "괜찮아?" 하고 먼저 물어보기',
            '공부나 숙제에서 어려워하는 친구 도와주기',
            '친구의 고민을 끝까지 들어주고 함께 해결 방법 생각해보기'
        ],
        growthMethods: [
            '도움을 줄 때 친구의 기분도 함께 살피는 연습하기',
            '내 감정도 친구들과 나누어 더 깊은 관계 만들어보기',
            '다양한 도움 방법을 배워서 더 효과적으로 지원하기'
        ],
        goal: '이번 달에는 친구들이 힘들 때 더 든든한 버팀목이 되어주기'
    },
    creative_leader: {
        name: '창의적리더형',
        emoji: '🎨',
        description: '참신한 아이디어와 리더십으로 친구들을 이끌어가는 창의적인 너!',
        abilities: [
            '새롭고 재미있는 아이디어를 많이 생각해내는 뛰어난 창의력을 가지고 있어요',
            '친구들을 자연스럽게 이끌어가는 훌륭한 리더십을 발휘할 수 있어요',
            '어려운 상황도 재미있게 바꿔버리는 긍정적인 에너지를 가지고 있어요'
        ],
        activities: [
            '새로운 놀이나 게임 만들어서 친구들과 함께하기',
            '반 활동이나 프로젝트에서 아이디어 제안하기',
            '친구들과 함께 창의적인 작품이나 발표 준비하기'
        ],
        styleDescription: '너는 항상 새로운 아이디어로 가득한 창의적인 리더야! 친구들이 생각하지 못한 재미있는 것들을 제안하고, 모두가 즐겁게 참여할 수 있도록 이끌어가는 능력이 있어.',
        practiceMethods: [
            '이번 주에 친구들과 함께 할 새로운 놀이 하나 제안해보기',
            '수업 시간에 창의적인 아이디어나 의견 적극적으로 발표하기',
            '친구들의 의견도 잘 들으면서 함께 더 좋은 아이디어 만들어보기'
        ],
        growthMethods: [
            '다른 친구들의 아이디어도 존중하고 함께 발전시키는 연습하기',
            '리더 역할을 할 때 모든 친구들이 참여할 수 있도록 배려하기',
            '실패해도 괜찮다는 마음으로 더 도전적인 아이디어 시도해보기'
        ],
        goal: '이번 달에는 친구들과 함께 새롭고 창의적인 활동 하나 성공시키기'
    },
    warm_friend: {
        name: '따뜻한친구형',
        emoji: '🤗',
        description: '깊은 신뢰관계를 소중히 여기고, 진심 어린 마음으로 친구를 대하는 따뜻한 너!',
        abilities: [
            '친구의 마음을 깊이 이해하고 공감해주는 따뜻한 마음을 가지고 있어요',
            '진실한 마음으로 친구와 깊은 관계를 만드는 특별한 능력이 있어요',
            '친구의 작은 변화도 알아차리고 관심을 보여주는 세심한 마음을 가지고 있어요'
        ],
        activities: [
            '친구와 깊은 이야기 나누며 마음 나누기',
            '친구의 특별한 날 기억해서 축하해주기',
            '친구가 좋아하는 것들을 함께 즐기기'
        ],
        styleDescription: '너는 친구들에게 따뜻한 마음을 전해주는 특별한 친구야! 많은 친구보다는 진짜 마음을 나눌 수 있는 소중한 친구들과 깊고 의미 있는 관계를 만들어가는 것을 좋아해.',
        practiceMethods: [
            '친구와 둘이서 조용히 마음 깊은 이야기 나누는 시간 가져보기',
            '친구의 고민이나 걱정을 진심으로 들어주고 함께 생각해보기',
            '친구가 좋아하는 것이나 특별한 날을 기억해서 챙겨주기'
        ],
        growthMethods: [
            '새로운 친구들에게도 마음을 열고 따뜻함을 나누어보기',
            '친구의 다양한 면을 이해하려고 노력하기',
            '내 마음도 친구들과 더 솔직하게 나누어보기'
        ],
        goal: '이번 달에는 소중한 친구들과 더 깊고 진실한 우정 만들어가기'
    },
    growing_sprout: {
        name: '성장하는새싹형',
        emoji: '🌱',
        description: '매일매일 조금씩 성장하며, 친구 관계도 점점 더 좋아지고 있는 발전하는 너!',
        abilities: [
            '어제보다 오늘 더 나은 모습으로 성장하는 꾸준한 마음을 가지고 있어요',
            '새로운 것을 배우고 시도하는 용기있는 마음을 가지고 있어요',
            '실수해도 포기하지 않고 계속 도전하는 강한 끈기를 가지고 있어요'
        ],
        activities: [
            '새로운 친구에게 용기내어 먼저 말 걸어보기',
            '친구들과 함께 새로운 것 배우고 도전해보기',
            '어려웠던 일도 친구들과 함께 해결해보기'
        ],
        styleDescription: '너는 매일매일 조금씩 성장하고 있는 멋진 새싹 같은 친구야! 친구 관계에서도 처음엔 어색했던 것들이 점점 자연스러워지고, 더 많은 친구들과 가까워지고 있어.',
        practiceMethods: [
            '이번 주에 평소보다 한 명 더 많은 친구와 이야기해보기',
            '친구들 앞에서 내 의견을 용기내어 말해보기',
            '어려운 일이 있어도 친구들과 함께 해결하려고 노력해보기'
        ],
        growthMethods: [
            '작은 성공경험들을 기억해두고 자신감 키우기',
            '친구들의 좋은 점들을 배워서 나도 따라해보기',
            '실수하거나 실패해도 괜찮다는 마음으로 계속 도전하기'
        ],
        goal: '이번 달이 끝날 때 "나 정말 많이 성장했구나!"라고 뿌듯해하기'
    },
    cheerful_companion: {
        name: '유쾌한동반자형',
        emoji: '🎪',
        description: '재미있는 활동의 중심이 되어 친구들에게 즐거움을 선사하는 유쾌한 너!',
        abilities: [
            '어떤 상황도 재미있게 만드는 뛰어난 유머 감각을 가지고 있어요',
            '친구들을 웃게 만들고 즐겁게 해주는 밝은 에너지를 가지고 있어요',
            '지루한 일도 신나는 놀이로 바꿔버리는 특별한 창의력을 가지고 있어요'
        ],
        activities: [
            '친구들과 함께 재미있는 게임이나 놀이하기',
            '웃긴 이야기나 농담으로 친구들 웃게 만들기',
            '심심할 때 재미있는 활동 제안하기'
        ],
        styleDescription: '너는 친구들에게 즐거움을 선사하는 유쾌한 동반자야! 네가 있으면 어떤 일도 재미있어지고, 친구들이 항상 웃음이 끊이지 않게 해주는 특별한 능력이 있어.',
        practiceMethods: [
            '쉬는 시간에 친구들과 함께 할 수 있는 재미있는 놀이 제안하기',
            '친구가 기분이 안 좋을 때 웃을 수 있도록 도와주기',
            '수업이나 활동이 지루할 때 재미있게 참여할 수 있는 방법 생각해보기'
        ],
        growthMethods: [
            '재미있게 하면서도 친구들의 기분을 배려하는 연습하기',
            '때와 장소를 생각해서 적절한 유머 사용하기',
            '친구들의 다양한 재미 포인트를 파악해서 모두가 즐길 수 있게 하기'
        ],
        goal: '이번 달에는 친구들과 함께 더 많이 웃고 즐거운 시간 보내기'
    },
    quiet_sage: {
        name: '조용한현자형',
        emoji: '🦉',
        description: '깊이 있는 관찰과 지혜로운 조언으로 친구들에게 도움을 주는 현명한 너!',
        abilities: [
            '상황을 차분히 관찰하고 분석하는 뛰어난 통찰력을 가지고 있어요',
            '친구들의 고민을 깊이 생각해서 좋은 조언해주는 현명한 지혜를 가지고 있어요',
            '말은 적지만 정말 필요할 때 도움이 되는 말을 하는 특별한 능력이 있어요'
        ],
        activities: [
            '친구의 고민을 차분히 들어주고 함께 생각해보기',
            '어려운 문제가 생겼을 때 해결 방법 찾아주기',
            '친구들이 놓친 중요한 것들을 알려주기'
        ],
        styleDescription: '너는 조용하지만 정말 현명한 친구야! 평소에는 말이 많지 않지만, 친구들이 정말 도움이 필요할 때 가장 좋은 조언과 지혜를 나누어주는 특별한 능력이 있어.',
        practiceMethods: [
            '친구가 고민이 있을 때 끝까지 들어주고 함께 생각해보기',
            '평소에 친구들을 잘 관찰해서 도움이 필요한 순간 알아채기',
            '내가 알고 있는 좋은 방법이나 정보를 친구들과 나누어주기'
        ],
        growthMethods: [
            '조금 더 적극적으로 친구들과 대화에 참여해보기',
            '내 생각이나 의견도 친구들과 더 많이 나누어보기',
            '친구들의 다양한 관심사에 대해서도 알아보고 이야기해보기'
        ],
        goal: '이번 달에는 친구들에게 더 도움이 되는 지혜로운 조언 해주기'
    },
    active_explorer: {
        name: '활발한탐험가형',
        emoji: '🏃‍♀️',
        description: '새로운 시도와 모험을 좋아하며, 친구들과 함께 다양한 경험을 만들어가는 활발한 너!',
        abilities: [
            '새로운 것에 대한 뛰어난 호기심과 도전 정신을 가지고 있어요',
            '친구들을 이끌고 재미있는 모험을 만들어가는 훌륭한 리더십을 발휘할 수 있어요',
            '활발한 에너지로 친구들에게 활력을 주는 특별한 능력이 있어요'
        ],
        activities: [
            '친구들과 함께 새로운 놀이나 활동 시도해보기',
            '교실 밖에서 친구들과 다양한 경험하기',
            '체육 활동이나 신체를 사용하는 게임 주도하기'
        ],
        styleDescription: '너는 언제나 활기차고 모험심이 가득한 탐험가야! 새로운 것을 시도하는 것을 좋아하고, 친구들과 함께 다양하고 재미있는 경험을 만들어가는 것을 즐겨해.',
        practiceMethods: [
            '이번 주에 친구들과 함께 해보지 않았던 새로운 놀이 시도해보기',
            '체육 시간이나 쉬는 시간에 친구들과 활발한 활동하기',
            '친구들에게 새로운 경험이나 모험을 제안해보기'
        ],
        growthMethods: [
            '새로운 시도를 할 때 친구들의 안전도 함께 생각하기',
            '모든 친구들이 함께 참여할 수 있는 활동 계획하기',
            '실패하거나 어려워도 포기하지 않고 다른 방법 찾아보기'
        ],
        goal: '이번 달에는 친구들과 함께 새롭고 신나는 경험 만들어보기'
    },
    caring_angel: {
        name: '배려깊은천사형',
        emoji: '😇',
        description: '세심한 관심과 도움으로 친구들을 보살펴주는 배려 깊은 너!',
        abilities: [
            '친구들의 작은 변화나 어려움도 알아채는 세심한 마음을 가지고 있어요',
            '다른 사람을 먼저 생각하고 배려하는 따뜻한 마음을 가지고 있어요',
            '친구가 필요로 하는 것을 미리 준비해주는 뛰어난 준비성을 가지고 있어요'
        ],
        activities: [
            '친구가 필요한 것이 있을 때 미리 챙겨주기',
            '아픈 친구나 힘든 친구 보살펴주기',
            '친구들이 편안하고 행복할 수 있도록 도와주기'
        ],
        styleDescription: '너는 친구들을 보살펴주는 천사 같은 친구야! 친구들의 작은 변화도 놓치지 않고 알아채서, 항상 필요한 도움을 제때 제공해주는 특별한 능력이 있어.',
        practiceMethods: [
            '친구가 준비물을 깜빡했을 때 나누어주기',
            '친구의 기분이 안 좋아 보일 때 따뜻하게 위로해주기',
            '친구들이 어려워하는 일이 있을 때 먼저 나서서 도와주기'
        ],
        growthMethods: [
            '배려할 때 친구의 기분도 함께 생각해서 도움주기',
            '나 자신도 소중히 여기면서 친구들과 균형잡힌 관계 만들기',
            '다양한 방법으로 친구들을 도울 수 있는 방법 배워보기'
        ],
        goal: '이번 달에는 친구들을 더 세심하게 배려하고 도와주기'
    },
    balanced_harmonizer: {
        name: '균형잡힌조화자형',
        emoji: '⚖️',
        description: '상황에 맞는 유연한 대응으로 친구들 사이의 조화를 이루어가는 균형잡힌 너!',
        abilities: [
            '상황에 따라 적절하게 행동할 수 있는 뛰어난 유연성을 가지고 있어요',
            '친구들 사이의 갈등을 중재하고 조화를 만드는 특별한 능력이 있어요',
            '모든 친구들의 의견을 듣고 균형잡힌 해결책을 찾는 현명한 지혜를 가지고 있어요'
        ],
        activities: [
            '친구들 사이에 갈등이 있을 때 중간에서 조율하기',
            '모든 친구들이 공평하게 참여할 수 있는 활동 계획하기',
            '다양한 의견들을 조합해서 더 좋은 아이디어 만들기'
        ],
        styleDescription: '너는 친구들 사이의 균형을 잡아주는 조화자야! 어떤 상황에서든 모든 친구들을 배려하면서도 가장 좋은 해결책을 찾아내는 특별한 능력이 있어.',
        practiceMethods: [
            '친구들 사이에 의견이 다를 때 양쪽 이야기를 모두 들어보기',
            '모든 친구들이 참여할 수 있는 공평한 방법 제안하기',
            '갈등이 생겼을 때 감정적이 되지 않고 차분히 해결하기'
        ],
        growthMethods: [
            '더 많은 상황에서 조화를 이루는 방법 배워보기',
            '내 의견도 적절히 표현하면서 균형 잡힌 관계 만들기',
            '다양한 친구들의 특성을 이해하고 맞춤형 소통하기'
        ],
        goal: '이번 달에는 모든 친구들과 균형 있고 조화로운 관계 만들어가기'
    }
};

/**
 * 관계 스타일 분석 함수
 * 6가지 질문의 답변을 분석하여 10가지 타입 중 가장 적합한 타입을 반환
 */
function analyzeRelationshipStyle(choices) {
    console.log('🔍 관계 스타일 분석 시작:', choices);
    console.log('🔍 choices 타입:', typeof choices);
    console.log('🔍 choices 키 목록:', choices ? Object.keys(choices) : 'null/undefined');
    
    if (!choices || Object.keys(choices).length === 0) {
        console.warn('⚠️ 선택 데이터가 없음, 기본 타입 반환');
        console.warn('⚠️ choices 상세 정보:', {
            choices: choices,
            isNull: choices === null,
            isUndefined: choices === undefined,
            isEmptyObject: choices && Object.keys(choices).length === 0,
            type: typeof choices
        });
        return 'balanced_harmonizer';
    }
    
    // 각 스타일별 점수 초기화
    const styleScores = {
        bridge_builder: 0,     // 다리건설자형
        reliable_supporter: 0, // 든든한지지자형  
        creative_leader: 0,    // 창의적리더형
        warm_friend: 0,        // 따뜻한친구형
        growing_sprout: 0,     // 성장하는새싹형
        cheerful_companion: 0, // 유쾌한동반자형
        quiet_sage: 0,         // 조용한현자형
        active_explorer: 0,    // 활발한탐험가형
        caring_angel: 0,       // 배려깊은천사형
        balanced_harmonizer: 0 // 균형잡힌조화자형
    };
    
    // 전체 선택된 친구 수 계산
    let totalSelections = 0;
    let uniqueFriends = new Set();
    let categoryDistribution = {
        academic: 0,  // 공부 관련
        social: 0,    // 사회적 활동
        emotional: 0  // 정서적 지지
    };
    
    // 각 질문별 선택 분석
    Object.entries(choices).forEach(([questionId, selectedFriends]) => {
        const question = RELATIONSHIP_QUESTIONS.find(q => q.id === questionId);
        if (!question || !selectedFriends) return;
        
        const selectionCount = selectedFriends.length;
        totalSelections += selectionCount;
        
        // 고유 친구 수 계산
        selectedFriends.forEach(friend => uniqueFriends.add(friend.id || friend.name));
        
        // 카테고리별 분류
        if (question.category) {
            categoryDistribution[question.category] += selectionCount;
        }
        
        // 질문별 스타일 점수 계산
        switch (questionId) {
            case 'study': // 공부할 때 도움이 되는 친구
                if (selectionCount >= 4) {
                    styleScores.reliable_supporter += 3; // 많은 친구에게 도움받음
                    styleScores.bridge_builder += 2;     // 다양한 연결
                }
                if (selectionCount <= 2) {
                    styleScores.warm_friend += 2;        // 선별적 관계
                    styleScores.quiet_sage += 1;         // 소수 정예
                }
                break;
                
            case 'play': // 재미있게 놀 수 있는 친구
                if (selectionCount >= 4) {
                    styleScores.cheerful_companion += 3; // 많은 놀이 친구
                    styleScores.active_explorer += 2;    // 활발한 활동
                }
                if (selectionCount >= 3) {
                    styleScores.creative_leader += 2;    // 놀이 주도
                }
                break;
                
            case 'support': // 믿을 수 있고 도움을 주는 친구
                if (selectionCount <= 2) {
                    styleScores.warm_friend += 3;        // 깊은 신뢰 관계
                    styleScores.quiet_sage += 1;         // 신중한 선택
                }
                if (selectionCount >= 3) {
                    styleScores.caring_angel += 2;       // 많은 이들을 돌봄
                    styleScores.reliable_supporter += 2; // 서로 지지
                }
                break;
                
            case 'leader': // 리더 역할을 잘하는 친구
                if (selectionCount >= 3) {
                    styleScores.creative_leader += 3;    // 리더십 인정
                    styleScores.bridge_builder += 2;     // 다양한 리더 타입
                }
                if (selectionCount <= 1) {
                    styleScores.growing_sprout += 2;     // 리더십 발전 중
                }
                break;
                
            case 'creative': // 창의적이고 아이디어가 좋은 친구
                if (selectionCount >= 3) {
                    styleScores.creative_leader += 3;    // 창의적 리더십
                    styleScores.active_explorer += 2;    // 새로운 시도
                }
                if (selectionCount <= 2) {
                    styleScores.quiet_sage += 2;         // 신중한 창의성
                }
                break;
                
            case 'kind': // 친절하고 배려심 많은 친구
                if (selectionCount >= 4) {
                    styleScores.caring_angel += 3;       // 많은 배려 친구
                    styleScores.bridge_builder += 2;     // 친절한 연결자
                }
                if (selectionCount <= 2) {
                    styleScores.warm_friend += 2;        // 선별적 친절
                }
                break;
        }
    });
    
    // 전체적인 패턴 분석
    const uniqueFriendCount = uniqueFriends.size;
    const averageSelectionsPerQuestion = totalSelections / Object.keys(choices).length;
    
    // 다양성 기반 점수 추가
    if (uniqueFriendCount >= 15) {
        styleScores.bridge_builder += 4;      // 매우 다양한 관계
        styleScores.active_explorer += 2;
    } else if (uniqueFriendCount >= 10) {
        styleScores.cheerful_companion += 2;  // 적당히 다양한 관계
        styleScores.balanced_harmonizer += 3;
    } else if (uniqueFriendCount <= 6) {
        styleScores.warm_friend += 3;         // 깊은 관계 선호
        styleScores.quiet_sage += 2;
    }
    
    // 선택 강도 기반 점수 추가
    if (averageSelectionsPerQuestion >= 4) {
        styleScores.bridge_builder += 2;      // 적극적 관계 형성
        styleScores.cheerful_companion += 2;
    } else if (averageSelectionsPerQuestion <= 2) {
        styleScores.growing_sprout += 3;      // 신중하거나 성장 중
        styleScores.quiet_sage += 2;
    }
    
    // 카테고리 분포 기반 점수 추가
    const maxCategory = Object.keys(categoryDistribution).reduce((a, b) => 
        categoryDistribution[a] > categoryDistribution[b] ? a : b
    );
    
    switch (maxCategory) {
        case 'academic':
            styleScores.reliable_supporter += 2;
            styleScores.quiet_sage += 1;
            break;
        case 'social':
            styleScores.cheerful_companion += 2;
            styleScores.active_explorer += 1;
            break;
        case 'emotional':
            styleScores.caring_angel += 2;
            styleScores.warm_friend += 1;
            break;
    }
    
    // 균형잡힌 선택 패턴 확인
    const categoryValues = Object.values(categoryDistribution);
    const isBalanced = Math.max(...categoryValues) - Math.min(...categoryValues) <= 2;
    if (isBalanced) {
        styleScores.balanced_harmonizer += 3;
    }
    
    // 성장 지표 확인 (선택이 적거나 일관성이 낮은 경우)
    if (totalSelections < 12 || uniqueFriendCount < 8) {
        styleScores.growing_sprout += 2;
    }
    
    console.log('🔍 스타일별 점수:', styleScores);
    console.log('🔍 분석 데이터:', {
        totalSelections,
        uniqueFriendCount,
        averageSelectionsPerQuestion,
        categoryDistribution,
        isBalanced
    });
    
    // 최고 점수 스타일 반환
    const maxScore = Math.max(...Object.values(styleScores));
    const topStyles = Object.entries(styleScores)
        .filter(([_, score]) => score === maxScore)
        .map(([style, _]) => style);
    
    // 동점인 경우 우선순위 적용
    if (topStyles.length > 1) {
        const priority = [
            'bridge_builder', 'balanced_harmonizer', 'cheerful_companion',
            'caring_angel', 'reliable_supporter', 'creative_leader',
            'warm_friend', 'active_explorer', 'quiet_sage', 'growing_sprout'
        ];
        
        for (const style of priority) {
            if (topStyles.includes(style)) {
                console.log('🔍 선택된 스타일 (우선순위):', style);
                return style;
            }
        }
    }
    
    const selectedStyle = topStyles[0] || 'balanced_harmonizer';
    console.log('🔍 선택된 스타일:', selectedStyle);
    return selectedStyle;
}

/**
 * 관계 스타일 데이터 가져오기
 */
function getRelationshipStyleData(styleKey) {
    return RELATIONSHIP_STYLES[styleKey] || RELATIONSHIP_STYLES.balanced_harmonizer;
}

/**
 * 테스트용 함수 - 관계 스타일 분석 테스트
 */
function testRelationshipStyleAnalysis() {
    console.log('🧪 관계 스타일 분석 테스트 시작');
    
    // 테스트 케이스 1: 다리건설자형 (많은 다양한 친구들 선택)
    const testChoices1 = {
        study: [
            {name: '김철수', id: '1'}, {name: '이영희', id: '2'}, 
            {name: '박민수', id: '3'}, {name: '최지영', id: '4'}
        ],
        play: [
            {name: '김철수', id: '1'}, {name: '정우진', id: '5'}, 
            {name: '한소영', id: '6'}, {name: '임동현', id: '7'}
        ],
        support: [
            {name: '이영희', id: '2'}, {name: '박민수', id: '3'}, 
            {name: '김나영', id: '8'}
        ],
        leader: [
            {name: '최지영', id: '4'}, {name: '정우진', id: '5'}, 
            {name: '한소영', id: '6'}
        ],
        creative: [
            {name: '임동현', id: '7'}, {name: '김나영', id: '8'}, 
            {name: '이준호', id: '9'}
        ],
        kind: [
            {name: '박민수', id: '3'}, {name: '최지영', id: '4'}, 
            {name: '한소영', id: '6'}, {name: '김나영', id: '8'}
        ]
    };
    
    const result1 = analyzeRelationshipStyle(testChoices1);
    console.log('테스트 1 결과:', result1, getRelationshipStyleData(result1).name);
    
    // 테스트 케이스 2: 따뜻한친구형 (적은 수의 깊은 관계)
    const testChoices2 = {
        study: [{name: '김철수', id: '1'}, {name: '이영희', id: '2'}],
        play: [{name: '김철수', id: '1'}, {name: '박민수', id: '3'}],
        support: [{name: '이영희', id: '2'}],
        leader: [{name: '김철수', id: '1'}],
        creative: [{name: '박민수', id: '3'}],
        kind: [{name: '이영희', id: '2'}, {name: '박민수', id: '3'}]
    };
    
    const result2 = analyzeRelationshipStyle(testChoices2);
    console.log('테스트 2 결과:', result2, getRelationshipStyleData(result2).name);
    
    // 테스트 케이스 3: 유쾌한동반자형 (놀이 친구 많음)
    const testChoices3 = {
        study: [{name: '김철수', id: '1'}, {name: '이영희', id: '2'}],
        play: [
            {name: '김철수', id: '1'}, {name: '정우진', id: '5'}, 
            {name: '한소영', id: '6'}, {name: '임동현', id: '7'}, 
            {name: '김나영', id: '8'}
        ],
        support: [{name: '이영희', id: '2'}, {name: '박민수', id: '3'}],
        leader: [{name: '정우진', id: '5'}],
        creative: [{name: '한소영', id: '6'}, {name: '임동현', id: '7'}],
        kind: [{name: '김나영', id: '8'}, {name: '박민수', id: '3'}]
    };
    
    const result3 = analyzeRelationshipStyle(testChoices3);
    console.log('테스트 3 결과:', result3, getRelationshipStyleData(result3).name);
    
    console.log('🧪 관계 스타일 분석 테스트 완료');
}

/**
 * 모든 필수 문항이 답변되었는지 검사
 * @returns {Array} 미완료 필수 문항 배열
 */
function validateAllAnswers() {
    const incompleteQuestions = [];
    
    RELATIONSHIP_QUESTIONS.forEach(question => {
        // 선택적(optional) 문항은 건너뜀
        if (question.optional) {
            return;
        }
        
        const answers = RelationshipModule.answers[question.id] || [];
        
        // 필수 문항인데 답변이 없는 경우
        if (answers.length === 0) {
            incompleteQuestions.push({
                id: question.id,
                title: question.title,
                type: question.type
            });
            return;
        }
        
        // 친구 선택 문항의 경우 추가 검증
        if (question.type === 'friend-selection') {
            const hasNoneSelected = answers.includes('none');
            const hasFriendSelected = answers.some(answer => answer !== 'none');
            
            // "없음"도 선택하지 않고 친구도 선택하지 않은 경우
            if (!hasNoneSelected && !hasFriendSelected) {
                incompleteQuestions.push({
                    id: question.id,
                    title: question.title,
                    type: question.type
                });
            } else if (question.id === 'avoid' && hasFriendSelected) {
                // "함께 하기 어려운 친구"는 모든 선택된 친구에 대해 이유가 있어야 함
                const selectedFriendIds = answers.filter(id => id !== 'none');
                const allReasonsProvided = selectedFriendIds.every(id => {
                    const reason = RelationshipModule.answers.avoidReasons[id];
                    return reason && reason.trim().length > 0;
                });
                
                if (!allReasonsProvided) {
                    incompleteQuestions.push({
                        id: question.id,
                        title: question.title,
                        type: question.type,
                        message: '모든 친구에 대한 이유를 입력해주세요.'
                    });
                }
            }
        }
    });
    
    console.log('🔍 전체 답변 유효성 검사 결과:', {
        totalQuestions: RELATIONSHIP_QUESTIONS.length,
        requiredQuestions: RELATIONSHIP_QUESTIONS.filter(q => !q.optional).length,
        incompleteQuestions: incompleteQuestions.length,
        incompleteList: incompleteQuestions.map(q => q.title)
    });
    
    return incompleteQuestions;
}

/**
 * 교우관계지도 재분석 (실제 재분석 수행)
 */
async function reanalyzeRelationshipTest() {
    console.log('🔄 교우관계지도 재분석 시작');
    
    const confirmMessage = window.t ? window.t('modules.friendship.reanalysis.confirmMessage') : '결과를 다시 분석하시겠습니까? 새로운 분석 결과로 업데이트됩니다.';
    
    if (confirm(confirmMessage)) {
        try {
            showLoadingSpinner('재분석 중...');
            
            // 현재 결과의 선택 데이터를 사용하여 재분석
            if (RelationshipModule.lastResult && RelationshipModule.lastResult.choices) {
                console.log('🔄 재분석 시작:', RelationshipModule.lastResult.choices);
                
                // 🌐 AI 기반 다국어 분석 수행
                RelationshipModule.answers = RelationshipModule.lastResult.choices;
                const newAnalysisResult = await performRelationshipAnalysis(true); // 재분석임을 명시
                
                console.log('🔄 AI 재분석 결과:', newAnalysisResult);
                
                // 친구 추천도 다시 생성 (성격돋보기 완료 시)
                let newFriendRecommendations = null;
                if (RelationshipModule.personalityResult) {
                    console.log('🔄 친구 추천 재생성 시작');
                    try {
                        newFriendRecommendations = await generateFriendRecommendations(RelationshipModule.answers, RelationshipModule.personalityResult);
                        console.log('🔄 친구 추천 재생성 완료:', newFriendRecommendations);
                    } catch (recError) {
                        console.error('친구 추천 재생성 오류:', recError);
                        // 친구 추천 실패해도 계속 진행
                    }
                }
                
                // 🌐 AI 분석 결과로 데이터 업데이트
                RelationshipModule.lastResult.relationshipStyle = newAnalysisResult.relationshipStyle;
                RelationshipModule.lastResult.analysis = newAnalysisResult;
                RelationshipModule.lastResult.friendRecommendations = newFriendRecommendations;
                
                // 🔄 재분석된 결과를 Firestore에 저장
                try {
                    console.log('🔄 재분석 결과 저장 시작');
                    await saveReanalysisResult(RelationshipModule.lastResult);
                    console.log('✅ 재분석 결과 저장 완료');
                } catch (saveError) {
                    console.error('❌ 재분석 결과 저장 오류:', saveError);
                    // 저장 실패해도 화면 업데이트는 계속 진행
                }
                
                // 결과 HTML 재생성
                const resultContainer = document.getElementById('relationship-result');
                if (resultContainer) {
                    const newResultHTML = generateResultHTML();
                    resultContainer.innerHTML = newResultHTML;
                    
                    // 🌐 재생성된 HTML에 번역 적용
                    if (typeof window.I18n?.applyTranslations === 'function') {
                        setTimeout(() => {
                            window.I18n.applyTranslations();
                        }, 100);
                    }
                    
                    // 스크롤 위치 초기화
                    setTimeout(() => {
                        // 결과 컨테이너 스크롤을 맨 위로
                        if (resultContainer.scrollTo) {
                            resultContainer.scrollTo(0, 0);
                        }
                        // 전체 페이지 스크롤도 맨 위로
                        window.scrollTo(0, 0);
                        document.body.scrollTop = 0;
                        document.documentElement.scrollTop = 0;
                        
                        console.log('✅ 재분석 완료 및 화면 업데이트 (스크롤 위치 초기화)');
                    }, 200);
                }
            } else {
                console.error('❌ 재분석할 데이터가 없습니다');
                alert('재분석할 데이터를 찾을 수 없습니다.');
            }
            
            hideLoadingSpinner();
            
        } catch (error) {
            console.error('❌ 재분석 중 오류:', error);
            hideLoadingSpinner();
            alert('재분석 중 오류가 발생했습니다. 다시 시도해주세요.');
        }
    }
}

/**
 * 수동으로 친구추천 생성 (재분석 버튼용)
 */
async function generateFriendRecommendationsManually() {
    try {
        console.log('🔄 수동 친구추천 생성 시작');
        
        const section = document.getElementById('personality-participation-section');
        if (!section) {
            alert('친구추천 섹션을 찾을 수 없습니다.');
            return;
        }
        
        // 로딩 상태 표시
        section.innerHTML = `
            <div class="personality-prompt-section">
                <h3>🔄 <span data-i18n="modules.relationship.result.reanalyzeButton">재분석</span> 중...</h3>
                <div class="prompt-content">
                    <div class="prompt-icon loading-spinner">⏳</div>
                    <p>새로운 친구 추천을 생성하고 있어요...</p>
                    <p>잠시만 기다려주세요!</p>
                </div>
            </div>
        `;
        
        // 친구추천 재생성
        const recommendations = await generatePersonalityBasedRecommendations();
        
        if (recommendations) {
            // 성공적으로 생성됨
            section.innerHTML = generateFriendRecommendationsHTML(recommendations);
            console.log('🎉 수동 친구 추천 생성 완료:', recommendations);
            
            // 🔧 생성된 친구추천을 결과에 저장하고 파이어베이스에 업데이트
            if (RelationshipModule.lastResult) {
                RelationshipModule.lastResult.friendRecommendations = recommendations;
                try {
                    await saveFriendRecommendationsToFirebase(RelationshipModule.lastResult.id, recommendations);
                    console.log('✅ 수동 생성 친구추천 파이어베이스 저장 완료');
                } catch (saveError) {
                    console.error('❌ 수동 생성 친구추천 파이어베이스 저장 오류:', saveError);
                }
            }
        } else {
            // 생성 실패
            section.innerHTML = `
                <div class="personality-prompt-section">
                    <h3>❌ 친구 추천 생성 실패</h3>
                    <div class="prompt-content">
                        <div class="prompt-icon">⚠️</div>
                        <p>현재 친구 추천을 생성할 수 없어요.</p>
                        <p>조금 더 기다린 후 다시 시도해보세요!</p>
                        <div style="margin-top: 20px;">
                            <button onclick="generateFriendRecommendationsManually()" style="background: #FF9800; color: white; border: none; padding: 10px 20px; border-radius: 20px; cursor: pointer; font-size: 0.9rem;">
                                🔄 <span data-i18n="modules.relationship.result.reanalyzeButton">재분석</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }
        
        // 🌐 동적으로 생성된 HTML에 번역 적용
        if (window.I18n && window.I18n.translateElement) {
            window.I18n.translateElement(section);
        }
        
    } catch (error) {
        console.error('수동 친구추천 생성 오류:', error);
        
        const section = document.getElementById('personality-participation-section');
        if (section) {
            section.innerHTML = `
                <div class="personality-prompt-section">
                    <h3>❌ 친구 추천 생성 실패</h3>
                    <div class="prompt-content">
                        <div class="prompt-icon">⚠️</div>
                        <p>친구 추천 생성 중 오류가 발생했어요.</p>
                        <p>다시 시도해보세요!</p>
                        <div style="margin-top: 20px;">
                            <button onclick="generateFriendRecommendationsManually()" style="background: #FF9800; color: white; border: none; padding: 10px 20px; border-radius: 20px; cursor: pointer; font-size: 0.9rem;">
                                🔄 <span data-i18n="modules.relationship.result.reanalyzeButton">재분석</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            // 🌐 동적으로 생성된 HTML에 번역 적용
            if (window.I18n && window.I18n.translateElement) {
                window.I18n.translateElement(section);
            }
        }
        
        alert('친구추천 생성 중 오류가 발생했습니다: ' + error.message);
    }
}

// 전역 함수로 노출
window.RelationshipModule = RelationshipModule;
window.initRelationshipModule = initRelationshipModule;
window.showRelationshipResultById = showRelationshipResultById;
window.analyzeRelationshipStyle = analyzeRelationshipStyle;
window.getRelationshipStyleData = getRelationshipStyleData;
window.testRelationshipStyleAnalysis = testRelationshipStyleAnalysis;
window.validateAllAnswers = validateAllAnswers;
window.prevQuestion = prevQuestion;
window.nextQuestion = nextQuestion;
window.retakeRelationshipTest = restartRelationshipTest;
window.reanalyzeRelationshipTest = reanalyzeRelationshipTest;
window.generateFriendRecommendationsManually = generateFriendRecommendationsManually;
window.RELATIONSHIP_STYLES = RELATIONSHIP_STYLES;

/**
 * 🆕 교우관계 검사기록에서 돌아가기 처리 함수
 */
async function handleRelationshipStudentHistoryReturn() {
    console.log('👨‍🎓 교우관계 학생 검사기록에서 돌아가기 처리');
    
    // AppState에서 이전 화면 정보 확인 (SCT, HTP와 동일한 방식)
    const previousScreen = window.AppState?.previousScreen;
    const currentTestId = window.AppState?.currentTestId;
    
    if (previousScreen === 'student-profile' && currentTestId) {
        console.log('✅ 검사기록 보기 상황 - 검사기록 탭으로 이동');
        
        // 학생 프로필로 돌아가기
        window.AppState.currentTestId = null;
        window.AppState.previousScreen = null;
        
        showScreen('student-profile');
        
        // 검사기록 탭 활성화
        setTimeout(() => {
            const testHistoryTab = document.querySelector('#student-profile .tab-btn[data-tab="test-history"]');
            if (testHistoryTab) {
                testHistoryTab.click();
                console.log('✅ 검사기록 탭 활성화 완료');
            }
        }, 100);
    } else {
        console.log('❓ 일반 검사 완료 상황 - 기본 학생 대시보드로 이동');
        
        // 일반적인 경우 (검사 완료 후 결과 보기)
        document.getElementById('relationship-module').classList.add('hidden');
        document.getElementById('student-dashboard').classList.remove('hidden');
        document.getElementById('student-dashboard').style.display = 'block';
        window.AppState.currentScreen = 'student-dashboard';
    }
}

// 함수를 전역으로 노출
window.handleRelationshipStudentHistoryReturn = handleRelationshipStudentHistoryReturn;

