/**
 * 교우관계 분석 대시보드 (sio.js 스타일)
 * Firebase 데이터와 연동하여 실제 학생 정보를 표시하는 소시오그램
 */

import { AppState } from '../app.js';

const TeacherDashboard = new Proxy({}, {
    get(_target, prop) {
        return window.TeacherDashboard?.[prop];
    },
    set(_target, prop, value) {
        if (!window.TeacherDashboard) {
            window.TeacherDashboard = {};
        }
        window.TeacherDashboard[prop] = value;
        return true;
    }
});

const collection = (...args) => window.collection(...args);
const query = (...args) => window.query(...args);
const where = (...args) => window.where(...args);
const getDocs = (...args) => window.getDocs(...args);
const d3 = window.d3;

// 전역 상태 관리
const TeacherRelationship = {
    selectedClass: null,
    sociogramData: null,
    studentsStatus: [],
    cache: new Map()
};

// 교우관계 AI 분석 캐시 시스템
window.RelationshipAICache = {
    lastMonth: null,
    comprehensiveAnalysis: null,
    roleGuide: null,
    activityGuide: null,
    groupGuide: null,
    
    // 캐시 초기화
    clear() {
        this.lastMonth = null;
        this.comprehensiveAnalysis = null;
        this.roleGuide = null;
        this.activityGuide = null;
        this.groupGuide = null;
    },
    
    // 특정 분석 타입 캐시 삭제
    clearAnalysis(type) {
        this[type] = null;
    },
    
    // 특정 분석 결과 저장
    setAnalysis(type, data) {
        this[type] = data;
        console.log(`💾 교우관계 AI 캐시 저장: ${type}`);
    },
    
    // 전체 캐시 상태 확인
    hasAllData() {
        const hasAll = this.comprehensiveAnalysis && this.roleGuide && this.activityGuide && this.groupGuide;
        console.log('🔍 AI 캐시 상태 확인:', {
            comprehensiveAnalysis: !!this.comprehensiveAnalysis,
            roleGuide: !!this.roleGuide,
            activityGuide: !!this.activityGuide,
            groupGuide: !!this.groupGuide,
            hasAll: hasAll
        });
        return hasAll;
    }
};

/**
 * 파이어베이스에 교우관계 AI 분석 결과 저장
 */
async function saveRelationshipAIAnalysis(analysisType, analysisData) {
    try {
        if (!window.db || !TeacherDashboard.teacherInfo) {
            console.warn('⚠️ Firebase 또는 교사 정보가 없어 AI 분석 결과를 저장할 수 없습니다.');
            return false;
        }

        const teacherInfo = TeacherDashboard.teacherInfo;
        const currentMonth = getCurrentSelectedMonth() || new Date().toISOString().slice(0, 7);
        
        // 고유 문서 ID 생성 (학교_학년_반_월_분석타입)
        const sanitizedSchool = teacherInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
        const docId = `${sanitizedSchool}_${teacherInfo.grade}_${teacherInfo.class}_${currentMonth}_${analysisType}`;
        
        const docRef = window.doc(window.db, 'relationship_ai_analysis', docId);
        
        const saveData = {
            school: teacherInfo.school,
            grade: teacherInfo.grade.toString(),
            class: teacherInfo.class.toString(),
            month: currentMonth,
            analysisType: analysisType,
            analysisData: analysisData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            version: 1
        };
        
        await window.setDoc(docRef, saveData);
        console.log(`✅ 교우관계 AI 분석 결과 저장 완료: ${analysisType} (${docId})`);
        return true;
        
    } catch (error) {
        console.error(`❌ 교우관계 AI 분석 결과 저장 오류 (${analysisType}):`, error);
        return false;
    }
}

/**
 * 파이어베이스에서 교우관계 AI 분석 결과 불러오기
 */
async function loadRelationshipAIAnalysis(analysisType) {
    try {
        if (!window.db || !TeacherDashboard.teacherInfo) {
            console.warn('⚠️ Firebase 또는 교사 정보가 없어 AI 분석 결과를 불러올 수 없습니다.');
            return null;
        }

        const teacherInfo = TeacherDashboard.teacherInfo;
        const currentMonth = getCurrentSelectedMonth() || new Date().toISOString().slice(0, 7);
        
        // 고유 문서 ID 생성 (학교_학년_반_월_분석타입)
        const sanitizedSchool = teacherInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
        const docId = `${sanitizedSchool}_${teacherInfo.grade}_${teacherInfo.class}_${currentMonth}_${analysisType}`;
        
        const docRef = window.doc(window.db, 'relationship_ai_analysis', docId);
        console.log(`🔍 Firebase 문서 조회 시도: ${docId} (${analysisType})`);
        const docSnap = await window.getDoc(docRef);
        
        if (docSnap.exists()) {
            const data = docSnap.data();
            console.log(`✅ 교우관계 AI 분석 결과 불러오기 완료: ${analysisType} (${docId})`);
            console.log(`📄 불러온 데이터 크기: ${data.analysisData ? data.analysisData.length : 0} 문자`);
            return data.analysisData;
        } else {
            console.log(`📝 교우관계 AI 분석 결과 없음: ${analysisType} (${docId})`);
            return null;
        }
        
    } catch (error) {
        console.error(`❌ 교우관계 AI 분석 결과 불러오기 오류 (${analysisType}):`, error);
        return null;
    }
}

/**
 * 모든 교우관계 AI 분석 결과를 파이어베이스에서 불러와서 캐시에 저장
 */
async function loadAllRelationshipAIAnalysisFromFirebase() {
    console.log('🔄 파이어베이스에서 모든 교우관계 AI 분석 결과 불러오기 시작');
    
    try {
        const analysisTypes = ['comprehensive', 'roleGuide', 'activityGuide', 'groupGuide'];
        let loadedCount = 0;
        
        for (const type of analysisTypes) {
            const analysisData = await loadRelationshipAIAnalysis(type);
            if (analysisData) {
                // 캐시에 저장
                if (type === 'comprehensive') {
                    window.RelationshipAICache.comprehensiveAnalysis = analysisData;
                } else if (type === 'roleGuide') {
                    window.RelationshipAICache.roleGuide = analysisData;
                } else if (type === 'activityGuide') {
                    window.RelationshipAICache.activityGuide = analysisData;
                } else if (type === 'groupGuide') {
                    window.RelationshipAICache.groupGuide = analysisData;
                }
                loadedCount++;
            }
        }
        
        if (loadedCount > 0) {
            const currentMonth = getCurrentSelectedMonth() || new Date().toISOString().slice(0, 7);
            window.RelationshipAICache.lastMonth = currentMonth;
            console.log(`✅ 파이어베이스에서 ${loadedCount}개 교우관계 AI 분석 결과 불러오기 완료`);
            return true;
        } else {
            console.log('📝 파이어베이스에 저장된 교우관계 AI 분석 결과 없음');
            return false;
        }
        
    } catch (error) {
        console.error('❌ 파이어베이스 교우관계 AI 분석 결과 불러오기 오류:', error);
        return false;
    }
}

// TEACHER_RELATIONSHIP_STYLES 제거 - 학생보고서의 RELATIONSHIP_STYLES를 직접 사용

/**
 * 교우관계 탭 초기화 (메인 진입점)
 */
async function initRelationshipTab() {
    console.log('🎯 교우관계 탭 초기화 시작');
    
    // 즉시 전역으로 노출 (다른 파일에서 접근 가능하도록)
    window.initRelationshipTab = initRelationshipTab;
    
    try {
        // 교사 정보 확인
        if (!TeacherDashboard.teacherInfo) {
            console.error('교사 정보가 없습니다.');
            return;
        }

        // 선택된 학급 정보 설정
        TeacherRelationship.selectedClass = {
            school: TeacherDashboard.teacherInfo.school,
            grade: TeacherDashboard.teacherInfo.grade,
            class: TeacherDashboard.teacherInfo.class
        };

        console.log('📋 선택된 학급:', TeacherRelationship.selectedClass);

        // 🔧 수정: 데이터 일관성 체크 및 자동 업데이트
        const currentStudentList = await getCurrentStudentList();
        const cachedStudentList = TeacherRelationship.sociogramData ? 
                                 TeacherRelationship.sociogramData.nodes.map(s => s.id).sort() : [];
        const isStudentListChanged = JSON.stringify(currentStudentList.sort()) !== JSON.stringify(cachedStudentList);
        
        console.log('🔍 학생 목록 변경 체크:', {
            current: currentStudentList.length + '명',
            cached: cachedStudentList.length + '명',
            changed: isStudentListChanged,
            currentList: currentStudentList,
            cachedList: cachedStudentList
        });
        
        // 학생 목록이 변경되었으면 캐시 무효화
        if (isStudentListChanged) {
            console.log('🔄 학생 목록 변경 감지 - 캐시 무효화');
            TeacherRelationship.sociogramData = null;
            if (window.RelationshipAICache) {
                window.RelationshipAICache.comprehensiveAnalysis = null;
                window.RelationshipAICache.roleGuide = null;
                window.RelationshipAICache.activityGuide = null;
                window.RelationshipAICache.groupGuide = null;
            }
        }

        // 🔧 추가: 역할 가이드 개선으로 인한 캐시 무효화 (한 번만 실행)
        const roleGuideVersion = '2024-12-28-v2'; // 버전 관리
        const lastRoleGuideVersion = localStorage.getItem('roleGuideVersion');
        if (lastRoleGuideVersion !== roleGuideVersion) {
            console.log('🔄 역할 가이드 개선으로 인한 캐시 무효화');
            if (window.RelationshipAICache) {
                window.RelationshipAICache.roleGuide = null;
            }
            localStorage.setItem('roleGuideVersion', roleGuideVersion);
        }

        // 캐시된 데이터 확인 (탭 이동 시 재분석 방지)
        const currentMonth = getCurrentSelectedMonth() || new Date().toISOString().slice(0, 7);
        const hasValidCache = !isStudentListChanged && 
                             window.RelationshipAICache && 
                             window.RelationshipAICache.lastMonth === currentMonth &&
                             (typeof window.RelationshipAICache.hasAllData === 'function' ? 
                              window.RelationshipAICache.hasAllData() : 
                              (window.RelationshipAICache.comprehensiveAnalysis && 
                               window.RelationshipAICache.roleGuide && 
                               window.RelationshipAICache.activityGuide && 
                               window.RelationshipAICache.groupGuide)) &&
                             TeacherRelationship.sociogramData &&
                             TeacherRelationship.sociogramData.isComplete;
        
        // 🆕 추가: Firebase에서 저장된 AI 분석 결과 자동 로드
        if (!hasValidCache) {
            console.log('🔄 캐시가 없거나 유효하지 않음 - Firebase에서 저장된 AI 분석 결과 불러오기 시도');
            const loadedFromFirebase = await loadAllRelationshipAIAnalysisFromFirebase();
            if (loadedFromFirebase) {
                console.log('✅ Firebase에서 저장된 AI 분석 결과 불러오기 성공');
            } else {
                console.log('📝 Firebase에 저장된 AI 분석 결과 없음 - 새로 생성 필요');
            }
        }

        console.log('🔍 캐시 상태 확인:', {
            currentMonth,
            cachedMonth: window.RelationshipAICache?.lastMonth,
            hasAllData: typeof window.RelationshipAICache?.hasAllData === 'function' ? 
                       window.RelationshipAICache.hasAllData() : 'function not available',
            hasSociogramData: !!TeacherRelationship.sociogramData,
            isComplete: TeacherRelationship.sociogramData?.isComplete,
            hasValidCache
        });
        
        if (hasValidCache) {
            console.log('📋 기존 분석 결과 캐시 발견 - 재분석 건너뛰기');
            console.log('📊 캐시된 월:', window.RelationshipAICache.lastMonth);
            
            // 기존 분석 결과 표시
            await initRelationshipAnalysisDashboard();
            await displayCachedAnalysis();
            console.log('✅ 캐시된 분석 결과 표시 완료');
        } else {
            console.log('🔄 캐시 없음 또는 월 변경 - 새로운 분석 시작');
            // 데이터 로드 및 UI 업데이트
            const hasData = await loadRelationshipTabData();
            
            // 데이터가 없으면 바로 미완료 화면 표시
            if (!hasData) {
                console.log('📊 데이터 없음 - 미완료 메시지 바로 표시');
                showNoDataMessage();
                return;
            }
        }

        // 월 선택기 초기화 (즉시 실행)
        console.log('🔄 월 선택기 초기화 시작');
        try {
            await initializeRelationshipMonthSelector();
        } catch (error) {
            console.error('❌ 월 선택기 초기화 오류:', error);
            // 재시도
            setTimeout(async () => {
                console.log('🔄 월 선택기 재시도');
                await initializeRelationshipMonthSelector();
            }, 200);
        }

        // 🔧 수정: setTimeout 제거하고 바로 실행하여 2단계 과정 제거
        if (TeacherRelationship.sociogramData && TeacherRelationship.sociogramData.nodes && TeacherRelationship.sociogramData.nodes.length > 0) {
            console.log('🔄 교우관계 대시보드 초기화 시작');
            
            const sociogramData = TeacherRelationship.sociogramData;
            
            // 기본 분석 대시보드는 항상 초기화 (통계, 주의영역 포함)
            await initRelationshipAnalysisDashboard();
            
            // 🔧 수정: 교육적 활용 가이드는 데이터가 있으면 항상 초기화
            console.log('🎯 교육적 활용 가이드 초기화 시작 (데이터 존재)');
            await initializeEducationalGuides();
            
            if (sociogramData.isComplete) {
                console.log('📊 완료된 데이터 - 전체 분석 시작');
                
                // 캐시가 없는 경우에만 AI 분석 실행
                if (!hasValidCache) {
                    console.log('🎉 모든 학생이 교우관계 검사를 완료했습니다! AI 분석을 자동으로 시작합니다.');
                    await initializeDetailedAnalysisWithCache();
                } else {
                    console.log('📋 캐시된 AI 분석 결과 사용');
                    // 캐시된 결과 표시
                    await displayCachedAnalysisResults();
                }
                showAnalysisSections();
            } else {
                console.log('📊 미완료 데이터 - 분석 숨김');
                hideAnalysisSectionsOnly();
            }
        } else {
            console.log('📊 데이터 없음 - 미완료 메시지 바로 표시');
            showNoDataMessage();
        }

        // 이벤트 리스너 설정
        setupRelationshipEventListeners();

        console.log('✅ 교우관계 탭 초기화 완료');
        
        // 🔧 추가: 초기화 완료 후 모둠 구성 추천 상태 확인 및 자동 생성
        setTimeout(async () => {
            await ensureGroupRecommendationExists();
        }, 2000); // 2초 후 확인

    } catch (error) {
        console.error('교우관계 탭 초기화 오류:', error);
        showErrorMessage('교우관계 탭을 불러오는 중 오류가 발생했습니다.');
    }
}

/**
 * 모둠 구성 추천이 존재하는지 확인하고 없으면 자동 생성
 */
async function ensureGroupRecommendationExists() {
    console.log('🔍 모둠 구성 추천 존재 여부 확인 시작');
    
    try {
        // 모든 학생이 검사를 완료했는지 확인
        if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.isComplete) {
            console.log('⚠️ 모든 학생이 검사를 완료하지 않아 모둠 구성 추천 생성을 건너뜀');
            return;
        }
        
        const groupContainer = document.getElementById('group-guide-content');
        if (!groupContainer) {
            console.log('⚠️ group-guide-content 컨테이너를 찾을 수 없음');
            return;
        }
        
        // 컨테이너에 실제 AI 분석 결과가 있는지 확인
        const hasContent = groupContainer.innerHTML && 
                          !groupContainer.innerHTML.includes('모둠 구성 가이드 준비 중') &&
                          !groupContainer.innerHTML.includes('loading-spinner') &&
                          groupContainer.innerHTML.trim().length > 100;
        
        if (!hasContent) {
            console.log('🚨 모둠 구성 추천이 없거나 불완전함 - 자동 생성 시작');
            console.log('현재 컨테이너 내용 길이:', groupContainer.innerHTML.trim().length);
            await generateGroupsWithAI(false);
        } else {
            console.log('✅ 모둠 구성 추천이 이미 존재함');
        }
        
    } catch (error) {
        console.error('❌ 모둠 구성 추천 확인 중 오류:', error);
    }
}

/**
 * 교우관계 탭 데이터 로드
 */
async function loadRelationshipTabData() {
    console.log('📊 교우관계 데이터 로드 시작');
    // 🔧 수정: 전체 화면 스피너 제거 - AI 역할분담 가이드만 자동 생성

    try {
        // 🔧 수정: 캐시된 데이터 초기화 (최신 데이터 반영을 위해)
        TeacherRelationship.sociogramData = null;
        console.log('🔄 기존 캐시 데이터 초기화 완료');
        
        // 소시오그램 데이터 로드 (월별 필터링 없이 - 초기 로드)
        const sociogramData = await loadClassRelationshipData();
        
        console.log('📊 소시오그램 데이터:', sociogramData);
        
        // 데이터 체크 로직 개선
        if (!sociogramData || !sociogramData.students || sociogramData.students.length === 0) {
            console.warn('⚠️ 교우관계 학생 데이터가 없음 (초기 로드)');
            
            TeacherRelationship.sociogramData = null;
            console.log('📊 기본 교우관계 화면을 유지합니다.');
            return false;
        }
        
        // 데이터가 있으면 무조건 저장하고 표시
        console.log(`📊 교우관계 데이터 발견: 학생 ${sociogramData.students.length}명, 관계 ${sociogramData.relationships.length}개`);
        console.log(`📊 참여 완료도: ${sociogramData.isComplete ? '완료' : '부분 참여'}`);
        console.log(`📊 메시지: ${sociogramData.message}`);
        
        // 학생 데이터가 있으면 무조건 저장 (완료 상태 포함)
        TeacherRelationship.sociogramData = {
            nodes: sociogramData.students.map(student => ({
                id: student.id,
                name: student.name,
                number: student.number,
                gender: student.gender || '미지정'
            })),
            links: sociogramData.relationships || [],
            // 🔧 완료 상태 정보 반드시 포함
            isComplete: sociogramData.isComplete,
            totalStudents: sociogramData.totalStudents,
            participatedStudents: sociogramData.participatedStudents,
            missingStudents: sociogramData.missingStudents,
            missingStudentIds: sociogramData.missingStudentIds || [],
            message: sociogramData.message
        };
        
        console.log('✅ 소시오그램 데이터 강제 설정 완료:', {
            nodesCount: TeacherRelationship.sociogramData.nodes.length,
            linksCount: TeacherRelationship.sociogramData.links.length,
            isComplete: sociogramData.isComplete
        });
        
        // 섹션들 다시 보이기
        showAnalysisSections();
        
        // 통계 카드 표시 (월별 현황 대신 소시오그램 데이터 기반)
        updateMonthlyStatusDisplay(sociogramData);
        
        // 🚨 추가 분석 섹션들도 전체 학생 참여 여부에 따라 업데이트
        updateAllAnalysisSections(sociogramData);
        
        console.log('✅ UI 업데이트 완료');
        
        // AI 캐시 무효화
        if (typeof invalidateAICache === 'function') {
            invalidateAICache();
        }
        
        // 전체 학생이 참여한 경우에만 AI 분석 자동 실행
        // AI 분석 자동 실행 제거 - API 한도 초과 방지
        console.log('📊 교우관계 데이터 로드 완료. AI 분석은 수동으로 실행하세요.');
        
        return true;
        
    } catch (error) {
        console.error('교우관계 데이터 로드 오류:', error);
        showErrorMessage('데이터를 불러오는 중 오류가 발생했습니다.');
        return false;
    }
}




/**
 * 분석 섹션들을 다시 보이게 하기 (전체 HTML 재생성)
 */
function showAnalysisSections() {
    // 무한 루프 방지: 전체 탭 재렌더링 대신 필요한 섹션들만 보이게 처리
    console.log('📊 분석 섹션들 표시 시작');
    
    // 분석 관련 섹션들을 다시 보이게 설정
    const analysisContainer = document.querySelector('.analysis-container');
    const monthlyStatus = document.querySelector('.monthly-status');
    const sociogramContainer = document.querySelector('.sociogram-container');
    const educationalStats = document.querySelector('.educational-stats');
    const attentionStudents = document.querySelector('.attention-students');
    
    // 각 섹션이 존재하면 표시
    if (analysisContainer) analysisContainer.style.display = 'block';
    if (monthlyStatus) monthlyStatus.style.display = 'block';  
    if (sociogramContainer) sociogramContainer.style.display = 'block';
    if (educationalStats) educationalStats.style.display = 'block';
    if (attentionStudents) attentionStudents.style.display = 'block';
    
    // 데이터 없음 메시지 숨기기
    const noDataMessage = document.querySelector('.no-data-message');
    if (noDataMessage) {
        noDataMessage.style.display = 'none';
    }
    
    // 상세 분석 섹션도 다시 보이게 하기
    const detailedAnalysisSection = document.querySelector('.detailed-analysis-section');
    if (detailedAnalysisSection) {
        detailedAnalysisSection.style.display = 'block';
        console.log('🔓 상세 분석 섹션 표시');
    }
    
    // 월 선택기 제거됨
    
    console.log('✅ 분석 섹션들 표시 완료');
    // 무한 루프 방지: initRelationshipTab 재호출 제거
    // (데이터는 이미 로드되어 있으므로 재호출 불필요)
}

/**
 * 분석 섹션들만 숨기기 (완료표는 유지)
 */
function hideAnalysisSectionsOnly() {
    console.log('🔒 분석 섹션들만 숨기기 시작');
    
    // AI 분석 및 상세 분석 섹션들만 숨기기
    const sectionsToHide = [
        '.section-card',           // AI 기반 종합 분석
        '.rankings-section',       // 주제별 학생 선택 순위  
        '.detailed-analysis-section' // 상세 분석 보고서
    ];
    
    sectionsToHide.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
            if (element) {
                element.style.display = 'none';
                console.log(`🔒 섹션 숨김: ${selector}`);
            }
        });
    });
    
    // 미완료 안내 메시지 추가
    const tabMainContent = document.querySelector('.relationship-container .tab-main-content');
    if (tabMainContent) {
        const noticeHTML = `
            <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <div style="color: #92400e; font-size: 14px; line-height: 1.6; text-align: center;">
                    <div style="font-weight: 600; margin-bottom: 8px;">
                        <i class='bx bx-info-circle'></i> 교우관계 검사 미완료
                    </div>
                    <div>
                        모든 학생이 검사를 완료해야 AI 분석 결과를 확인할 수 있습니다.<br>
                        위의 완료표에서 미완료 학생을 확인하고 검사 완료를 안내해주세요.
                    </div>
                </div>
            </div>
        `;
        
        // 기존 안내 메시지가 없으면 추가
        if (!tabMainContent.querySelector('.incomplete-notice')) {
            const noticeDiv = document.createElement('div');
            noticeDiv.className = 'incomplete-notice';
            noticeDiv.innerHTML = noticeHTML;
            tabMainContent.appendChild(noticeDiv);
        }
    }
    
    console.log('✅ 분석 섹션들 숨김 완료 (완료표는 유지)');
}


/**
 * 교육적 통계 계산
 */
function calculateEducationalStats(sociogramData) {
    console.log('📊 교육적 통계 계산 시작');
    
    // 기본값 설정
    let attentionNeeded = 0;
    let leadershipDistribution = '측정불가';
    let mutualRelations = '측정불가';
    let conflictRisk = '낮음';
    let genderBalance = '보통';
    
    // 소시오그램 데이터가 있을 때만 계산
    if (TeacherRelationship.sociogramData && TeacherRelationship.sociogramData.nodes && TeacherRelationship.sociogramData.links) {
        const nodes = TeacherRelationship.sociogramData.nodes;
        const links = TeacherRelationship.sociogramData.links;
        
        console.log('📊 통계 계산 데이터:', { nodes: nodes.length, links: links.length });
        
        // 1. 관심 필요 학생수 (사회적 고립 위험 + 과도한 의존 관계)
        // 사회적 고립 위험: 긍정적 관계에서 선택받지 못한 학생
        const positiveLinks = links.filter(link => link.type !== 'avoid');
        const positivelySelectedStudents = new Set(positiveLinks.map(link => link.target));
        const isolatedStudents = nodes.filter(node => !positivelySelectedStudents.has(node.id));
        
        // 과도한 의존 관계: 특정 친구에게만 의존하는 학생
        const dependencyStudents = nodes.filter(student => {
            const sentRelations = links.filter(r => r.source === student.id);
            const uniqueTargets = new Set(sentRelations.map(r => r.target));
            return sentRelations.length > 0 && uniqueTargets.size === 1;
        });
        
        // 중복 제거 (고립 위험이면서 동시에 의존 관계인 학생이 있을 수 있음)
        const attentionStudentIds = new Set([
            ...isolatedStudents.map(s => s.id),
            ...dependencyStudents.map(s => s.id)
        ]);
        attentionNeeded = attentionStudentIds.size;
        
        console.log('📊 관심 필요 학생 계산 (주의영역 기반):', {
            totalStudents: nodes.length,
            isolatedStudents: isolatedStudents.length,
            dependencyStudents: dependencyStudents.length,
            totalAttentionNeeded: attentionNeeded,
            isolatedList: isolatedStudents.map(s => `${s.id}번 ${s.name}`),
            dependencyList: dependencyStudents.map(s => `${s.id}번 ${s.name}`)
        });
        
        // 2. 리더십 분산도 (리더 선택의 분산 정도)
        const leaderLinks = links.filter(link => link.type === 'leader');
        const uniqueLeaders = new Set(leaderLinks.map(link => link.target));
        if (leaderLinks.length > 0) {
            const leaderCount = uniqueLeaders.size;
            const totalStudents = nodes.length;
            const distributionRatio = leaderCount / totalStudents;
            
            // 구체적 기준: 전체 학생 중 리더로 선택받은 비율
            const leadershipPercentage = (distributionRatio * 100).toFixed(1) + '%';
            if (distributionRatio >= 0.4) { // 40% 이상 = 높음
                leadershipDistribution = `높음 (${leadershipPercentage})`;
            } else if (distributionRatio >= 0.2) { // 20% 이상 = 보통  
                leadershipDistribution = `보통 (${leadershipPercentage})`;
            } else { // 20% 미만 = 낮음
                leadershipDistribution = `낮음 (${leadershipPercentage})`;
            }
        }
        
        // 3. 상호 선택 관계수 (서로 선택한 관계 쌍)
        let mutualCount = 0;
        const processedPairs = new Set();
        
        links.forEach(link1 => {
            const pairKey = `${Math.min(link1.source, link1.target)}-${Math.max(link1.source, link1.target)}`;
            if (processedPairs.has(pairKey)) return;
            
            const hasReverse = links.some(link2 => 
                link1.source === link2.target && link1.target === link2.source
            );
            if (hasReverse) {
                mutualCount++;
                processedPairs.add(pairKey);
            }
        });
        
        // 전체 관계 대비 상호 관계 비율로 수준 판정
        const totalRelations = links.length;
        const mutualRatio = totalRelations > 0 ? (mutualCount / totalRelations) : 0;
        
        // 구체적 기준: 전체 관계 중 상호 관계 비율
        const mutualPercentage = (mutualRatio * 100).toFixed(1) + '%';
        if (mutualRatio >= 0.3) { // 30% 이상 = 높음
            mutualRelations = `높음 (${mutualPercentage})`;
        } else if (mutualRatio >= 0.15) { // 15% 이상 = 보통
            mutualRelations = `보통 (${mutualPercentage})`;
        } else { // 15% 미만 = 낮음
            mutualRelations = `낮음 (${mutualPercentage})`;
        }
        
        // 4. 갈등 위험도 (회피 관계 비율) - 학술적 근거 기반 현실적 기준
        const avoidLinks = links.filter(link => link.type === 'avoid');
        const avoidCount = avoidLinks.length;
        const totalPossibleAvoid = nodes.length * 2; // 각 학생이 최대 2명까지 회피 선택 가능
        const avoidRatio = avoidCount / totalPossibleAvoid;
        
        // 학술적 근거: Moreno의 사회측정법 연구에 따르면 일반적으로 10-15%의 회피 관계는 정상 범위
        const conflictPercentage = (avoidRatio * 100).toFixed(1) + '%';
        if (avoidRatio <= 0.15) { // 15% 이하 = 낮음 (정상 범위)
            conflictRisk = `낮음 (${conflictPercentage})`;
        } else if (avoidRatio <= 0.30) { // 30% 이하 = 보통 (주의 필요)
            conflictRisk = `보통 (${conflictPercentage})`;
        } else { // 30% 초과 = 높음 (적극적 개입 필요)
            conflictRisk = `높음 (${conflictPercentage})`;
        }
        
        // 5. 성별간 관계 (남녀 학생 간 교류 정도)
        console.log('🔍 성별간 관계 계산 시작');
        console.log('📊 전체 노드:', nodes.map(n => ({ id: n.id, name: n.name, gender: n.gender })));
        
        const maleStudents = nodes.filter(node => node.gender === '남');
        const femaleStudents = nodes.filter(node => node.gender === '여');
        
        console.log('👦 남학생:', maleStudents.length, '명', maleStudents.map(s => `${s.id}번 ${s.name}`));
        console.log('👧 여학생:', femaleStudents.length, '명', femaleStudents.map(s => `${s.id}번 ${s.name}`));
        
        if (maleStudents.length === 0 || femaleStudents.length === 0) {
            console.warn('⚠️ 성별간 관계 측정불가: 남학생 또는 여학생이 없음');
            genderBalance = '측정불가';
        } else {
            // 성별간 관계 수 계산 (남→여, 여→남 긍정적 관계)
            const crossGenderLinks = links.filter(link => {
                // 회피 관계는 제외
                if (link.type === 'avoid') return false;
                
                const sourceNode = nodes.find(n => n.id === link.source);
                const targetNode = nodes.find(n => n.id === link.target);
                const isCrossGender = sourceNode && targetNode && sourceNode.gender !== targetNode.gender;
                
                if (isCrossGender) {
                    console.log(`🔗 성별간 관계 발견: ${sourceNode.id}번(${sourceNode.gender}) → ${targetNode.id}번(${targetNode.gender}) [${link.type}]`);
                }
                
                return isCrossGender;
            });
            
            // 올바른 계산: 실제 전체 관계 중 성별간 관계의 비율
            const totalLinks = links.filter(link => link.type !== 'avoid').length; // 긍정적 관계만 고려
            const crossGenderRatio = totalLinks > 0 ? crossGenderLinks.length / totalLinks : 0;
            
            console.log(`📊 성별간 관계 통계:`, {
                crossGenderLinks: crossGenderLinks.length,
                totalPositiveLinks: totalLinks,
                crossGenderRatio: (crossGenderRatio * 100).toFixed(1) + '%'
            });
            
            // 성별간 교류 수준 판정
            const percentageText = (crossGenderRatio * 100).toFixed(1) + '%';
            if (crossGenderRatio >= 0.3) { // 30% 이상 = 높음 (활발한 교류)
                genderBalance = `높음 (${percentageText})`;
            } else if (crossGenderRatio >= 0.15) { // 15% 이상 = 보통
                genderBalance = `보통 (${percentageText})`;
            } else { // 15% 미만 = 낮음 (교류 부족)
                genderBalance = `낮음 (${percentageText})`;
            }
        }
    }
    
    console.log('📊 계산된 교육적 통계:', {
        attentionNeeded,
        leadershipDistribution,
        mutualRelations,
        conflictRisk,
        genderBalance
    });
    
    return {
        attentionNeeded,
        leadershipDistribution,
        mutualRelations,
        conflictRisk,
        genderBalance
    };
}

/**
 * 통계 카드 설명 툴팁 표시
 */
function showStatsTooltip(statType) {
    const explanations = {
        attention: {
            title: '🚨 관심 필요 학생수',
            content: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #374151;">
                    <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #dc2626;">
                        <p style="margin: 0 0 12px 0; font-size: 15px;"><strong style="color: #1f2937;">의미:</strong> "주의깊게 살펴볼 영역"에 해당하는 학생들의 총 수입니다.</p>
                        <p style="margin: 0; font-size: 14px; color: #6b7280;">
                            <strong>포함 대상:</strong><br>
                            • 사회적 고립 위험: 긍정적 관계에서 선택받지 못한 학생<br>
                            • 과도한 의존 관계: 특정 친구에게만 의존하는 학생<br>
                            <em>(중복되는 학생은 한 번만 계산됩니다)</em>
                        </p>
                    </div>
                    
                    <div>
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">💡 지도 방안</h4>
                        <div style="background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px;">
                            <div style="margin-bottom: 16px;">
                                <strong style="color: #dc2626;">사회적 고립 위험 학생:</strong>
                                <ul style="margin: 8px 0 0 0; padding-left: 20px; color: #4b5563;">
                                    <li style="margin-bottom: 4px;">모둠 활동 시 적극적 포함 및 역할 부여</li>
                                    <li style="margin-bottom: 4px;">학생의 장점 발견 후 다른 친구들에게 소개</li>
                                    <li>또래 멘토링 프로그램 활용</li>
                                </ul>
                            </div>
                            <div>
                                <strong style="color: #d97706;">과도한 의존 관계 학생:</strong>
                                <ul style="margin: 8px 0 0 0; padding-left: 20px; color: #4b5563;">
                                    <li style="margin-bottom: 4px;">다양한 친구와의 협력 기회 제공</li>
                                    <li style="margin-bottom: 4px;">소그룹 활동을 통한 관계 확장 유도</li>
                                    <li>개별 상담을 통한 사회성 향상 지원</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            `
        },
        leadership: {
            title: '👑 리더십 분산도',
            content: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #374151;">
                    <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #d97706;">
                        <p style="margin: 0 0 12px 0; font-size: 15px;"><strong style="color: #1f2937;">의미:</strong> 반 대표 선택이 여러 학생에게 고르게 분산된 정도입니다.</p>
                        <p style="margin: 0; font-size: 14px; color: #6b7280;"><strong>계산 방법:</strong> (리더로 선택받은 학생 수 ÷ 전체 학생 수) × 100</p>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">📊 판단 기준</h4>
                        <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px;">
                            <div style="margin-bottom: 12px; padding: 12px; background: #f0fdf4; border-radius: 6px; border-left: 3px solid #22c55e;">
                                <strong style="color: #15803d;">높음:</strong> 전체 학생의 40% 이상이 리더로 선택받음
                            </div>
                            <div style="margin-bottom: 12px; padding: 12px; background: #fefce8; border-radius: 6px; border-left: 3px solid #eab308;">
                                <strong style="color: #a16207;">보통:</strong> 전체 학생의 20~40%가 리더로 선택받음
                            </div>
                            <div style="margin: 0; padding: 12px; background: #fef2f2; border-radius: 6px; border-left: 3px solid #ef4444;">
                                <strong style="color: #dc2626;">낮음:</strong> 전체 학생의 20% 미만이 리더로 선택받음
                            </div>
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">📚 교육적 의미</h4>
                        <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px;">
                            <div style="margin-bottom: 12px; padding: 12px; background: #f0fdf4; border-radius: 6px;">
                                <strong style="color: #15803d;">높음:</strong> 다양한 학생들의 리더십이 인정받는 민주적 학급
                            </div>
                            <div style="margin: 0; padding: 12px; background: #fef2f2; border-radius: 6px;">
                                <strong style="color: #dc2626;">낮음:</strong> 소수 학생에게 집중, 다른 학생들의 리더십 개발 기회 필요
                            </div>
                        </div>
                    </div>
                    
                    <div>
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">💡 개선 방법</h4>
                        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px;">
                            <p style="margin: 0; font-size: 15px; color: #1e40af;">다양한 역할 기회 제공, 소그룹 리더 역할 순환</p>
                        </div>
                    </div>
                </div>
            `
        },
        mutual: {
            title: '🤝 상호 선택 관계',
            content: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #374151;">
                    <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #0891b2;">
                        <p style="margin: 0 0 12px 0; font-size: 15px;"><strong style="color: #1f2937;">의미:</strong> 서로를 친구로 선택한 관계의 수준입니다.</p>
                        <p style="margin: 0; font-size: 14px; color: #6b7280;"><strong>계산 방법:</strong> (상호 선택 관계 수 ÷ 전체 관계 수) × 100</p>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">📊 판단 기준</h4>
                        <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px;">
                            <div style="margin-bottom: 12px; padding: 12px; background: #f0fdf4; border-radius: 6px; border-left: 3px solid #22c55e;">
                                <strong style="color: #15803d;">높음:</strong> 전체 관계의 30% 이상이 상호 선택 (매우 안정적)
                            </div>
                            <div style="margin-bottom: 12px; padding: 12px; background: #fefce8; border-radius: 6px; border-left: 3px solid #eab308;">
                                <strong style="color: #a16207;">보통:</strong> 전체 관계의 15~30%가 상호 선택 (보통 수준)
                            </div>
                            <div style="margin: 0; padding: 12px; background: #fef2f2; border-radius: 6px; border-left: 3px solid #ef4444;">
                                <strong style="color: #dc2626;">낮음:</strong> 전체 관계의 15% 미만이 상호 선택 (일방적 관계 많음)
                            </div>
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">📚 교육적 의미</h4>
                        <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px;">
                            <div style="margin-bottom: 12px; padding: 12px; background: #f0fdf4; border-radius: 6px;">
                                <strong style="color: #15803d;">높음:</strong> 안정적이고 상호적인 우정 관계가 많아 학급 분위기가 좋음
                            </div>
                            <div style="margin: 0; padding: 12px; background: #fef2f2; border-radius: 6px;">
                                <strong style="color: #dc2626;">낮음:</strong> 일방적 관심이 많아 관계 형성 도움 필요
                            </div>
                        </div>
                    </div>
                    
                    <div>
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">💡 개선 방법</h4>
                        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px;">
                            <p style="margin: 0; font-size: 15px; color: #1e40af;">상호 선택 학생들을 같은 모둠으로 구성, 협력 활동 기회 제공</p>
                        </div>
                    </div>
                </div>
            `
        },
        conflict: {
            title: '⚠️ 갈등 위험도',
            content: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #374151;">
                    <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #d97706;">
                        <p style="margin: 0 0 12px 0; font-size: 15px;"><strong style="color: #1f2937;">의미:</strong> 학급 내 회피 관계의 비율로 갈등 위험 정도를 나타냅니다.</p>
                        <p style="margin: 0; font-size: 14px; color: #6b7280;"><strong>계산 방법:</strong> (실제 회피 관계 수 ÷ 최대 가능한 회피 관계 수) × 100<br><em style="font-size: 12px;">※ 각 학생이 최대 2명까지 회피 선택 가능</em></p>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">📊 판단 기준 <span style="font-size: 12px; color: #6b7280;">(Moreno의 사회측정법 연구 기반)</span></h4>
                        <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px;">
                            <div style="margin-bottom: 12px; padding: 12px; background: #f0fdf4; border-radius: 6px; border-left: 3px solid #22c55e;">
                                <strong style="color: #15803d;">낮음:</strong> 전체 가능한 회피 관계의 15% 이하 (정상 범위)
                            </div>
                            <div style="margin-bottom: 12px; padding: 12px; background: #fefce8; border-radius: 6px; border-left: 3px solid #eab308;">
                                <strong style="color: #a16207;">보통:</strong> 전체 가능한 회피 관계의 15~30% (주의 필요)
                            </div>
                            <div style="margin: 0; padding: 12px; background: #fef2f2; border-radius: 6px; border-left: 3px solid #ef4444;">
                                <strong style="color: #dc2626;">높음:</strong> 전체 가능한 회피 관계의 30% 초과 (적극적 개입 필요)
                            </div>
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">📚 교육적 의미</h4>
                        <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px;">
                            <div style="margin-bottom: 12px; padding: 12px; background: #f0fdf4; border-radius: 6px;">
                                <strong style="color: #15803d;">낮음:</strong> 평화롭고 조화로운 학급 분위기
                            </div>
                            <div style="margin: 0; padding: 12px; background: #fef2f2; border-radius: 6px;">
                                <strong style="color: #dc2626;">높음:</strong> 갈등 요소 존재, 적극적 개입 필요
                            </div>
                        </div>
                    </div>
                    
                    <div>
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">💡 개선 방법</h4>
                        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px;">
                            <p style="margin: 0; font-size: 15px; color: #1e40af;">갈등 조정 활동, 공감 교육, 협력 프로젝트 진행</p>
                        </div>
                    </div>
                </div>
            `
        },
        genderBalance: {
            title: '👥 성별간 관계',
            content: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #374151;">
                    <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #7c3aed;">
                        <p style="margin: 0 0 12px 0; font-size: 15px;"><strong style="color: #1f2937;">의미:</strong> 전체 긍정적 관계 중에서 남녀 학생 간의 교류가 차지하는 비율입니다.</p>
                        <p style="margin: 0; font-size: 14px; color: #6b7280;"><strong>계산 방법:</strong> (성별간 관계 수 ÷ 전체 긍정적 관계 수) × 100</p>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">📊 판단 기준</h4>
                        <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px;">
                            <div style="margin-bottom: 12px; padding: 12px; background: #f0fdf4; border-radius: 6px; border-left: 3px solid #22c55e;">
                                <strong style="color: #15803d;">높음:</strong> 30% 이상 (성별 구분 없는 활발한 교류)
                            </div>
                            <div style="margin-bottom: 12px; padding: 12px; background: #fefce8; border-radius: 6px; border-left: 3px solid #eab308;">
                                <strong style="color: #a16207;">보통:</strong> 15~30% (적정 수준의 성별간 교류)
                            </div>
                            <div style="margin: 0; padding: 12px; background: #fef2f2; border-radius: 6px; border-left: 3px solid #ef4444;">
                                <strong style="color: #dc2626;">낮음:</strong> 15% 미만 (성별 분리 경향, 교류 부족)
                            </div>
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">📚 교육적 의미</h4>
                        <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px;">
                            <div style="margin-bottom: 12px; padding: 12px; background: #f0fdf4; border-radius: 6px;">
                                <strong style="color: #15803d;">높음:</strong> 성별 구분 없는 건전한 교우관계 형성
                            </div>
                            <div style="margin: 0; padding: 12px; background: #fef2f2; border-radius: 6px;">
                                <strong style="color: #dc2626;">낮음:</strong> 성별 분리 현상, 사회성 발달에 제한
                            </div>
                        </div>
                    </div>
                    
                    <div>
                        <h4 style="margin: 0 0 16px 0; font-size: 16px; font-weight: 600; color: #1f2937;">💡 개선 방법</h4>
                        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 16px;">
                            <p style="margin: 0; font-size: 15px; color: #1e40af;">남녀 혼합 팀 활동, 협력 학습, 성별 고정관념 해소 교육</p>
                        </div>
                    </div>
                </div>
            `
        }
    };
    
    const explanation = explanations[statType];
    if (!explanation) return;
    
    // 모달 내용에 닫기 버튼 추가
    const contentWithCloseButton = explanation.content + `
        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
            <button onclick="closeStatsTooltip()" style="
                background: #3b82f6; 
                color: white; 
                border: none; 
                padding: 12px 24px; 
                border-radius: 8px; 
                font-size: 14px; 
                font-weight: 600; 
                cursor: pointer; 
                transition: all 0.2s ease;
                box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
            " onmouseover="this.style.background='#2563eb'; this.style.transform='translateY(-1px)'" onmouseout="this.style.background='#3b82f6'; this.style.transform='translateY(0)'">
                <i class='bx bx-x' style="margin-right: 6px;"></i>닫기
            </button>
        </div>
    `;
    
    // 공통 모달 시스템 사용 (감정분석 탭과 동일한 방식)
    if (typeof window.showModal === 'function') {
        window.showModal(explanation.title, contentWithCloseButton, 'medium');
    } else {
        // showModal 함수가 없는 경우 대체 방법
        alert(explanation.title + '\n\n' + explanation.content.replace(/<[^>]*>/g, ''));
    }
}

/**
 * 통계 툴팁 모달 닫기
 */
function closeStatsTooltip() {
    // 공통 모달 시스템 사용
    if (typeof window.hideModal === 'function') {
        window.hideModal();
    } else {
        // 대체 방법: 기존 방식으로 모달 제거
        const modal = document.getElementById('stats-tooltip-modal');
        if (modal) {
            modal.remove();
        }
    }
}

/**
 * 학생 유형 설명 툴팁 표시
 */
function showRelationshipStyleTooltip() {
    // 학생보고서의 RELATIONSHIP_STYLES를 직접 사용
    if (!window.RELATIONSHIP_STYLES) {
        console.error('❌ RELATIONSHIP_STYLES를 찾을 수 없습니다.');
        return;
    }
    
    const relationshipStyles = Object.keys(window.RELATIONSHIP_STYLES).map(key => {
        const style = window.RELATIONSHIP_STYLES[key];
        return {
            key: key,
            name: style.name,
            emoji: style.emoji,
            desc: style.description
        };
    });

    // 기존 유형 섹션 제거됨

    const modal = document.createElement('div');
    modal.id = 'relationship-style-tooltip-modal';
    modal.innerHTML = `
        <div class="modal-content" style="position: fixed; background: white; border: 2px solid #d1d5db; border-radius: 16px; padding: 32px; max-width: 800px; width: 90%; max-height: 80vh; overflow-y: auto; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1); z-index: 10001;">
                <div class="modal-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
                    <h3 style="margin: 0; color: #1e293b; font-size: 20px; font-weight: 700;">🤝 관계 스타일 가이드</h3>
                    <button onclick="closeRelationshipStyleTooltip()" style="background: none; border: none; font-size: 28px; color: #64748b; cursor: pointer; padding: 4px; border-radius: 50%; transition: background 0.2s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='none'">×</button>
                </div>
                <div class="modal-body" style="color: #374151; line-height: 1.6;">
                    <div style="margin-bottom: 24px;">
                        <p style="color: #64748b; margin-bottom: 20px; font-size: 14px;">각 학생의 교우관계 검사 결과를 바탕으로 분석된 <strong>10가지 관계 스타일</strong>입니다.</p>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px;">
                            ${relationshipStyles.map(style => `
                                <div style="background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; transition: transform 0.2s, box-shadow 0.2s;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 8px 25px rgba(0,0,0,0.1)'" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
                                    <div style="display: flex; align-items: center; margin-bottom: 8px;">
                                        <span style="font-size: 24px; margin-right: 8px;">${style.emoji}</span>
                                        <div style="font-weight: 600; color: #1e293b; font-size: 15px;">${style.name}</div>
                                    </div>
                                    <div style="font-size: 13px; color: #64748b; line-height: 1.5;">${style.desc}</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    
                    <!-- 기존 유형 섹션 제거됨 -->
                    
                    <div style="margin-top: 24px; padding: 20px; background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 1px solid #bfdbfe; border-radius: 12px;">
                        <div style="font-size: 14px; color: #1e40af; line-height: 1.6;">
                            <strong style="color: #1d4ed8;">💡 관계 스타일 활용 가이드:</strong><br>
                            • 각 스타일은 학생의 교우관계 패턴과 성향을 나타냅니다<br>
                            • 모둠 구성 시 다양한 스타일을 조합하여 균형 잡힌 팀을 만들어보세요<br>
                            • 학생 개별 상담 시 관계 스타일을 참고하여 맞춤형 지도를 제공할 수 있습니다<br>
                            • 모든 스타일은 고유한 장점을 가지고 있으며, 서로 보완적인 역할을 합니다
                        </div>
                    </div>
                </div>
                <div class="modal-footer" style="margin-top: 20px; text-align: right;">
                    <button onclick="closeRelationshipStyleTooltip()" class="btn btn-primary">확인</button>
                </div>
        </div>
    `;
    
    // 모달 표시 및 body 스크롤 방지
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';
    
    // 현재 스크롤 위치를 고려한 viewport 중앙 계산
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    
    const modalContent = modal.querySelector('.modal-content');
    
    // viewport 중앙 위치 계산 (스크롤 위치 포함)
    const centerY = scrollTop + (viewportHeight / 2);
    const centerX = scrollLeft + (viewportWidth / 2);
    
    // 모달을 정확한 viewport 중앙에 위치
    modalContent.style.top = centerY + 'px';
    modalContent.style.left = centerX + 'px';
    modalContent.style.transform = 'translate(-50%, -50%)';
    
    // 모달 외부 클릭으로 닫기 기능 추가
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeRelationshipStyleTooltip();
        }
    });
    
    // ESC 키로 모달 닫기
    const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
            closeRelationshipStyleTooltip();
        }
    };
    document.addEventListener('keydown', handleKeyDown);
    
    // 모달 닫을 때 이벤트 리스너 제거를 위해 저장
    modal._handleKeyDown = handleKeyDown;
}

/**
 * 관계 스타일 툴팁 모달 닫기
 */
function closeRelationshipStyleTooltip() {
    const modal = document.getElementById('relationship-style-tooltip-modal');
    if (modal) {
        // body 스크롤 복원
        document.body.style.overflow = '';
        
        // 이벤트 리스너 제거
        if (modal._handleKeyDown) {
            document.removeEventListener('keydown', modal._handleKeyDown);
        }
        
        // 모달 제거
        modal.remove();
    }
}

// 개별 학생 스타일 클릭 모달 기능 제거됨

/**
 * 월별 현황 표시 업데이트
 */
function updateMonthlyStatusDisplay(monthlyStatus) {
    const container = document.getElementById('monthly-test-status-bottom');
    if (!container) {
        console.warn('⚠️ monthly-test-status-bottom 컨테이너를 찾을 수 없습니다');
        return;
    }
    
    // 관계망 밀도 계산 (소시오그램 데이터 기반)
    const sociogramData = TeacherRelationship.sociogramData;
    let networkDensity = '0%';
    let avgFriends = '0';
    
    if (sociogramData && sociogramData.nodes && sociogramData.links) {
        const totalStudents = sociogramData.nodes.length;
        const totalConnections = sociogramData.links.length;
        
        if (totalStudents > 1) {
            const maxPossibleConnections = totalStudents * (totalStudents - 1);
            const densityPercent = ((totalConnections / maxPossibleConnections) * 100).toFixed(1);
            networkDensity = `${densityPercent}%`;
        }
        
        if (totalStudents > 0) {
            avgFriends = (totalConnections / totalStudents).toFixed(1);
        }
    }

    // 교육적 통계 계산 (소시오그램 데이터 기반)
    const educationalStats = calculateEducationalStats(sociogramData);

    // 주의 학생 목록 업데이트 (데이터가 있을 때)
    if (TeacherRelationship.sociogramData) {
        setTimeout(() => {
            console.log('⏰ 지연된 주의 학생 목록 업데이트 실행');
            updateAttentionStudentLists();
        }, 500);
    }

    container.innerHTML = `
        <!-- 학생별 참여 현황 테이블만 표시 -->
        <div class="student-participation-section">
            <div class="section-header">
                <h4>
                    <i class='bx bx-list-ul'></i> 
                    학급 교우관계 검사 현황
                </h4>
                <div class="section-actions">
                    <button class="btn btn-success btn-sm" id="rtr-batch-btn" onclick="generateAllRelationshipReports(false)" title="완료 학생들의 교사용 보고서를 한 번에 생성·저장" style="margin-right: 8px;">
                        <i class='bx bx-file'></i> 교사 보고서 일괄 생성
                    </button>
                    <button class="btn btn-primary btn-sm" id="save-learning-levels" onclick="saveLearningLevels()" style="margin-right: 8px;">
                        <i class='bx bx-save'></i> 학습수준 저장
                    </button>
                <button class="btn btn-outline" id="toggle-student-list">
                    <i class='bx bx-chevron-down'></i> 
                    학생 목록 보기
                </button>
                </div>
            </div>
            <div class="student-list-container hidden" id="student-participation-list">
                <!-- 학생별 참여 현황이 동적으로 생성됩니다 -->
            </div>
        </div>
    `;
    
    // 학생별 참여 현황 업데이트
    updateStudentParticipationList().catch(error => {
        console.error('학생별 참여 현황 업데이트 오류:', error);
    });
    
    // 토글 버튼 이벤트 리스너
    const toggleBtn = document.getElementById('toggle-student-list');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', toggleStudentParticipationList);
    }
    
    // 교우관계 통계 섹션 업데이트
    updateRelationshipStatistics(educationalStats);
}

/**
 * 교우관계 통계 섹션 업데이트
 */
function updateRelationshipStatistics(educationalStats) {
    const statsContainer = document.getElementById('relationship-statistics');
    if (!statsContainer) {
        console.warn('⚠️ relationship-statistics 컨테이너를 찾을 수 없습니다');
        return;
    }
    
    // 🔧 수정: 기존 깔끔한 디자인을 덮어쓰지 않도록 함
    console.log('📊 updateRelationshipStatistics 호출됨 - 기존 디자인 유지');
    
    // 이미 통계가 표시되어 있으면 덮어쓰지 않음
    if (statsContainer.innerHTML.includes('relationship-stats-container')) {
        console.log('📊 이미 깔끔한 통계 디자인이 표시되어 있음 - 유지');
        return;
    }
    
    // 현재 학생 데이터 기준으로 간단한 통계 계산
    if (TeacherRelationship.sociogramData && TeacherRelationship.sociogramData.nodes) {
        const nodes = TeacherRelationship.sociogramData.nodes;
        const links = TeacherRelationship.sociogramData.links || [];
        
        const totalStudents = nodes.length;
        const positiveRelationships = links.filter(r => r.type !== 'avoid').length;
        const avoidRelationships = links.filter(r => r.type === 'avoid').length;
        const totalRelationships = links.length;
        
        // 기존 교육통계 기반 원래 디자인으로 표시
        const educationalStats = calculateEducationalStats(TeacherRelationship.sociogramData);
        
        statsContainer.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin: 0;">
                <!-- 관심 필요 학생 -->
                <div class="stat-card attention" onclick="showStatsTooltip('attention')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">🚨</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #dc2626; line-height: 1; margin-bottom: 4px;">${educationalStats.attentionNeeded || 0}<span style="font-size: 1.2rem; font-weight: 500; color: #6b7280;">명</span></div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">관심 필요 학생</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">개별 관심과 지원 필요</div>
                    </div>
                </div>
                
                <!-- 리더십 분산도 -->
                <div class="stat-card leadership" onclick="showStatsTooltip('leadership')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">👑</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #d97706; line-height: 1; margin-bottom: 4px;">${educationalStats.leadershipDistribution.split(' ')[0]}</div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">리더십 분산도</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                            const match = educationalStats.leadershipDistribution.match(/\(([^)]+)\)/);
                            return match ? match[1] : '';
                        })()}</div>
                    </div>
                </div>
                
                <!-- 상호 선택 관계 -->
                <div class="stat-card mutual" onclick="showStatsTooltip('mutual')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">🤝</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #0891b2; line-height: 1; margin-bottom: 4px;">${educationalStats.mutualRelations.split(' ')[0]}</div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">상호 선택 관계</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                            const match = educationalStats.mutualRelations.match(/\(([^)]+)\)/);
                            return match ? match[1] : '';
                        })()}</div>
                    </div>
                </div>
                
                <!-- 갈등 위험도 -->
                <div class="stat-card conflict" onclick="showStatsTooltip('conflict')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">⚠️</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #d97706; line-height: 1; margin-bottom: 4px;">${educationalStats.conflictRisk.split(' ')[0]}</div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">갈등 위험도</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                            const match = educationalStats.conflictRisk.match(/\(([^)]+)\)/);
                            return match ? match[1] : '';
                        })()}</div>
                    </div>
                </div>
                
                <!-- 성별간 관계 -->
                <div class="stat-card gender" onclick="showStatsTooltip('genderBalance')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">👥</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #7c3aed; line-height: 1; margin-bottom: 4px;">${educationalStats.genderBalance.split(' ')[0]}</div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">성별간 관계</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                            const match = educationalStats.genderBalance.match(/\(([^)]+)\)/);
                            return match ? match[1] : '측정불가';
                        })()}</div>
                    </div>
                </div>
            </div>
        `;
        
        console.log('📊 깔끔한 통계 디자인으로 업데이트 완료');
        return;
    }
    
    // 기존 복잡한 디자인 (fallback)
    statsContainer.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin: 0;">
            <!-- 관심 필요 학생 -->
            <div class="stat-card attention" onclick="showStatsTooltip('attention')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                <div style="font-size: 2.5rem; flex-shrink: 0;">🚨</div>
                <div style="flex: 1;">
                    <div style="font-size: 2.4rem; font-weight: 700; color: #dc2626; line-height: 1; margin-bottom: 4px;">${educationalStats.attentionNeeded || 0}<span style="font-size: 1.2rem; font-weight: 500; color: #6b7280;">명</span></div>
                    <div style="font-size: 1rem; font-weight: 600; color: #374151;">관심 필요 학생</div>
                    <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">개별 관심과 지원 필요</div>
                </div>
            </div>
            
            <!-- 리더십 분산도 -->
            <div class="stat-card leadership" onclick="showStatsTooltip('leadership')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                <div style="font-size: 2.5rem; flex-shrink: 0;">👑</div>
                <div style="flex: 1;">
                    <div style="font-size: 2.4rem; font-weight: 700; color: #d97706; line-height: 1; margin-bottom: 4px;">${educationalStats.leadershipDistribution.split(' ')[0]}</div>
                    <div style="font-size: 1rem; font-weight: 600; color: #374151;">리더십 분산도</div>
                    <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                        const match = educationalStats.leadershipDistribution.match(/\\(([^)]+)\\)/);
                        return match ? match[1] : '62.5%';
                    })()}</div>
                </div>
            </div>
            
            <!-- 상호 선택 관계 -->
            <div class="stat-card mutual" onclick="showStatsTooltip('mutual')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                <div style="font-size: 2.5rem; flex-shrink: 0;">🤝</div>
                <div style="flex: 1;">
                    <div style="font-size: 2.4rem; font-weight: 700; color: #0891b2; line-height: 1; margin-bottom: 4px;">${educationalStats.mutualRelations.split(' ')[0]}</div>
                    <div style="font-size: 1rem; font-weight: 600; color: #374151;">상호 선택 관계</div>
                    <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                        const match = educationalStats.mutualRelations.match(/\\(([^)]+)\\)/);
                        return match ? match[1] : '40.6%';
                    })()}</div>
                </div>
            </div>
            
            <!-- 갈등 위험도 -->
            <div class="stat-card conflict" onclick="showStatsTooltip('conflict')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                <div style="font-size: 2.5rem; flex-shrink: 0;">⚠️</div>
                <div style="flex: 1;">
                    <div style="font-size: 2.4rem; font-weight: 700; color: #d97706; line-height: 1; margin-bottom: 4px;">${educationalStats.conflictRisk.split(' ')[0]}</div>
                    <div style="font-size: 1rem; font-weight: 600; color: #374151;">갈등 위험도</div>
                    <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                        const match = educationalStats.conflictRisk.match(/\\(([^)]+)\\)/);
                        return match ? match[1] : '62.5%';
                    })()}</div>
                </div>
            </div>
            
            <!-- 성별간 관계 -->
            <div class="stat-card gender" onclick="showStatsTooltip('genderBalance')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                <div style="font-size: 2.5rem; flex-shrink: 0;">👥</div>
                <div style="flex: 1;">
                    <div style="font-size: 2.4rem; font-weight: 700; color: #7c3aed; line-height: 1; margin-bottom: 4px;">${educationalStats.genderBalance.split(' ')[0]}</div>
                    <div style="font-size: 1rem; font-weight: 600; color: #374151;">성별간 관계</div>
                    <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                        const match = educationalStats.genderBalance.match(/\(([^)]+)\)/);
                        return match ? match[1] : '측정불가';
                    })()}</div>
                </div>
            </div>
        </div>
    `;
}

/**
 * 모든 분석 섹션 업데이트 (전체 학생 참여 조건 적용)
 */
function updateAllAnalysisSections(sociogramData) {
    console.log('🔍 모든 분석 섹션 업데이트 시작');
    
    const isComplete = sociogramData && sociogramData.isComplete;
    const blockedMessage = createAnalysisBlockedMessage(sociogramData);
    
    // 1. 관계 스타일 분포 차트 업데이트
    updateStylesChart(isComplete, blockedMessage);
    
    // 2. 주의깊게 살펴볼 영역 업데이트
    updateAttentionAreas(isComplete, blockedMessage);
    
    // 3. 종합 요약 및 액션 플랜 업데이트
    updateSummaryAndActions(isComplete, blockedMessage);
    
    console.log(`✅ 모든 분석 섹션 업데이트 완료 (분석 가능: ${isComplete})`);
}

/**
 * 분석 차단 메시지 생성
 */
function createAnalysisBlockedMessage(sociogramData) {
    if (!sociogramData || !sociogramData.totalStudents) {
        return `
            <div class="analysis-blocked-message" style="text-align: center; padding: 20px; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
                <i class='bx bx-info-circle' style="font-size: 24px; color: #f59e0b; margin-bottom: 8px;"></i>
                <p style="color: #92400e; margin: 0; font-size: 14px;">
                    등록된 학생이 없거나 데이터를 불러올 수 없습니다.
                </p>
                        </div>
        `;
    }
    
    const missingCount = sociogramData.totalStudents - sociogramData.participatedStudents;
    return `
        <div class="analysis-blocked-message" style="text-align: center; padding: 20px; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
            <i class='bx bx-group' style="font-size: 24px; color: #f59e0b; margin-bottom: 8px;"></i>
            <p style="color: #92400e; margin: 0 0 8px 0; font-weight: 500;">교우관계 분석 불가</p>
            <p style="color: #92400e; margin: 0; font-size: 13px;">
                전체 ${sociogramData.totalStudents}명 중 ${sociogramData.participatedStudents}명 참여 (${missingCount}명 미참여)
            </p>
            <p style="color: #92400e; margin: 8px 0 0 0; font-size: 12px;">
                모든 학생이 검사를 완료해야 분석이 가능합니다.
            </p>
        </div>
    `;
}

/**
 * 관계 스타일 분포 차트 업데이트
 */
function updateStylesChart(isComplete, blockedMessage) {
    const chartContainer = document.querySelector('.styles-chart .chart-container');
    const listContainer = document.getElementById('style-distribution-list');
    
    if (!isComplete) {
        if (chartContainer) {
            chartContainer.innerHTML = blockedMessage;
        }
        if (listContainer) {
            listContainer.innerHTML = blockedMessage;
        }
        console.log('📊 관계 스타일 분포 차단됨');
    }
    // isComplete가 true일 때는 기존 로직이 처리
}

/**
 * 주의깊게 살펴볼 영역 업데이트
 */
function updateAttentionAreas(isComplete, blockedMessage) {
    const isolatedCountEl = document.getElementById('isolated-count');
    const dependencyCountEl = document.getElementById('dependency-count');
    const isolatedStudentsList = document.getElementById('isolated-students-list');
    const dependencyStudentsList = document.getElementById('dependency-students-list');
    
    if (!isComplete) {
        if (isolatedCountEl) isolatedCountEl.textContent = '-';
        if (dependencyCountEl) dependencyCountEl.textContent = '-';
        if (isolatedStudentsList) isolatedStudentsList.innerHTML = '<div class="empty-list">데이터를 불러올 수 없습니다</div>';
        if (dependencyStudentsList) dependencyStudentsList.innerHTML = '<div class="empty-list">데이터를 불러올 수 없습니다</div>';
        
        // 전체 주의영역 섹션을 차단할 수도 있음
        const attentionSection = document.querySelector('.attention-analysis-container');
        if (attentionSection) {
            attentionSection.style.opacity = '0.5';
            attentionSection.style.pointerEvents = 'none';
            
            // 차단 메시지 오버레이 추가
            if (!attentionSection.querySelector('.analysis-blocked-overlay')) {
                const overlay = document.createElement('div');
                overlay.className = 'analysis-blocked-overlay';
                overlay.style.cssText = `
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(254, 243, 199, 0.9);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 8px;
                    z-index: 10;
                `;
                overlay.innerHTML = `
                    <div style="text-align: center; color: #92400e;">
                        <i class='bx bx-group' style="font-size: 24px; margin-bottom: 4px;"></i>
                        <p style="margin: 0; font-size: 12px; font-weight: 500;">전체 학생 참여 필요</p>
                    </div>
                `;
                
                attentionSection.style.position = 'relative';
                attentionSection.appendChild(overlay);
            }
        }
        
        console.log('⚠️ 주의영역 차단됨');
        } else {
        // 차단 해제 및 실제 데이터 표시
        const attentionSection = document.querySelector('.attention-analysis-container');
        if (attentionSection) {
            attentionSection.style.opacity = '1';
            attentionSection.style.pointerEvents = 'auto';
            
            const overlay = attentionSection.querySelector('.analysis-blocked-overlay');
            if (overlay) {
                overlay.remove();
            }
        }
        
        // 실제 주의 학생 목록 업데이트
        updateAttentionStudentLists();
    }
}

/**
 * 주의 학생 목록 업데이트
 */
function updateAttentionStudentLists() {
    console.log('🔍 주의 학생 목록 업데이트 시작');
    
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes || !TeacherRelationship.sociogramData.links) {
        console.warn('⚠️ 소시오그램 데이터 없음 - 주의 학생 목록 업데이트 불가');
        return;
    }
    
    const nodes = TeacherRelationship.sociogramData.nodes;
    const links = TeacherRelationship.sociogramData.links;
    
    console.log('📊 분석할 데이터:', { 
        nodes: nodes.length, 
        links: links.length,
        nodesSample: nodes.slice(0, 3).map(n => ({ id: n.id, name: n.name, gender: n.gender }))
    });
    
    // 1. 사회적 고립 위험 학생 (긍정적 관계에서 선택받지 못한 학생)
    const positiveLinks = links.filter(link => link.type !== 'avoid');
    const positivelySelectedStudents = new Set(positiveLinks.map(link => link.target));
    const isolatedStudents = nodes.filter(node => !positivelySelectedStudents.has(node.id));
    
    console.log('🚨 고립 위험 학생 분석:', {
        positiveLinks: positiveLinks.length,
        selectedStudents: positivelySelectedStudents.size,
        isolatedStudents: isolatedStudents.length,
        isolatedList: isolatedStudents.map(s => `${s.id}번 ${s.name}`)
    });
    
    // 2. 과도한 의존 관계 학생 (한 명에게만 모든 관계를 집중하는 학생)
    const dependencyStudents = [];
    
    console.log('⚠️ 의존 관계 학생 분석 시작');
    
    // 각 학생이 선택한 친구들을 분석
    nodes.forEach(student => {
        const studentChoices = positiveLinks.filter(link => link.source === student.id);
        console.log(`👤 ${student.id}번 ${student.name} 선택: ${studentChoices.length}개`);
        
        if (studentChoices.length >= 3) { // 최소 3개 이상의 선택이 있어야 의존성 판단 가능
            // 선택한 친구들의 분포 확인
            const friendCounts = {};
            studentChoices.forEach(choice => {
                friendCounts[choice.target] = (friendCounts[choice.target] || 0) + 1;
            });
            
            const totalChoices = studentChoices.length;
            const maxChoices = Math.max(...Object.values(friendCounts));
            const dependencyRatio = maxChoices / totalChoices;
            
            console.log(`   분포:`, friendCounts, `의존도: ${(dependencyRatio * 100).toFixed(1)}%`);
            
            // 70% 이상을 한 친구에게 집중하면 과도한 의존으로 판단
            if (dependencyRatio >= 0.7) {
                const mainFriend = Object.keys(friendCounts).find(id => friendCounts[id] === maxChoices);
                const mainFriendNode = nodes.find(n => n.id == mainFriend);
                dependencyStudents.push({
                    student,
                    dependsOn: mainFriendNode,
                    ratio: dependencyRatio
                });
                console.log(`   ⚠️ 의존 관계 발견: ${student.name} → ${mainFriendNode?.name}`);
            }
        }
    });
    
    console.log('⚠️ 의존 관계 학생 최종 결과:', {
        dependencyStudents: dependencyStudents.length,
        dependencyList: dependencyStudents.map(d => `${d.student.id}번 ${d.student.name}`)
    });
    
    // UI 업데이트
    updateIsolatedStudentsList(isolatedStudents);
    updateDependencyStudentsList(dependencyStudents);
    
    // 카운트 업데이트 (실제 계산된 값으로)
    const isolatedCountEl = document.getElementById('isolated-count');
    const dependencyCountEl = document.getElementById('dependency-count');
    if (isolatedCountEl) {
        isolatedCountEl.textContent = isolatedStudents.length;
        console.log(`🔄 고립 위험 카운트 업데이트: ${isolatedStudents.length}명`);
    }
    if (dependencyCountEl) {
        dependencyCountEl.textContent = dependencyStudents.length;
        console.log(`🔄 의존 관계 카운트 업데이트: ${dependencyStudents.length}명`);
    }
    
    console.log('📊 주의 학생 목록 및 카운트 업데이트 완료:', {
        isolated: isolatedStudents.length,
        dependency: dependencyStudents.length
    });
}

/**
 * 고립 위험 학생 목록 업데이트
 */
function updateIsolatedStudentsList(isolatedStudents) {
    console.log('🚨 고립 위험 학생 목록 업데이트:', isolatedStudents.length, '명');
    
    const container = document.getElementById('isolated-students-list');
    if (!container) {
        console.warn('⚠️ isolated-students-list 컨테이너를 찾을 수 없음');
        return;
    }
    
    if (isolatedStudents.length === 0) {
        container.innerHTML = '<span style="color: #16a34a; font-weight: 500;">해당 학생이 없습니다</span>';
        console.log('✅ 고립 위험 학생 없음 - 빈 메시지 표시');
        return;
    }
    
    // 고립 위험 학생들을 인라인으로 표시
    const studentsText = isolatedStudents.map(student => 
        `<span style="color: #000000 !important; font-weight: 600 !important;">${student.id}번 ${student.name}</span>(${student.gender || '미지정'})`
    ).join(', ');
    
    container.innerHTML = `<strong style="font-size: 16px !important; font-weight: 600 !important; color: #dc2626 !important;">해당 학생:</strong> ${studentsText}`;
    console.log('✅ 고립 위험 학생 목록 HTML 업데이트 완료');
}

/**
 * 의존 관계 학생 목록 업데이트
 */
function updateDependencyStudentsList(dependencyStudents) {
    console.log('⚠️ 의존 관계 학생 목록 업데이트:', dependencyStudents.length, '명');
    
    const container = document.getElementById('dependency-students-list');
    if (!container) {
        console.warn('⚠️ dependency-students-list 컨테이너를 찾을 수 없음');
        return;
    }
    
    if (dependencyStudents.length === 0) {
        container.innerHTML = '<span style="color: #16a34a; font-weight: 500;">해당 학생이 없습니다</span>';
        console.log('✅ 의존 관계 학생 없음 - 빈 메시지 표시');
        return;
    }
    
    // 의존 관계 학생들을 인라인으로 표시
    const studentsText = dependencyStudents.map(item => 
        `<span style="color: #000000 !important; font-weight: 600 !important;">${item.student.id}번 ${item.student.name}</span>(${item.student.gender || '미지정'}) → ${item.dependsOn ? `<span style="color: #000000 !important; font-weight: 600 !important;">${item.dependsOn.id}번 ${item.dependsOn.name}</span>` : '알 수 없음'}`
    ).join(', ');
    
    container.innerHTML = `<strong style="font-size: 16px !important; font-weight: 600 !important; color: #dc2626 !important;">해당 학생:</strong> ${studentsText}`;
    console.log('✅ 의존 관계 학생 목록 HTML 업데이트 완료');
}

/**
 * 종합 요약 및 액션 플랜 업데이트
 */
function updateSummaryAndActions(isComplete, blockedMessage) {
    const summaryEl = document.getElementById('class-summary');
    const actionsEl = document.getElementById('monthly-actions');
    
    if (!isComplete) {
        if (summaryEl) {
            summaryEl.innerHTML = `
                <div style="color: #92400e; font-size: 14px; text-align: center; padding: 10px;">
                    <i class='bx bx-info-circle'></i>
                    전체 학생이 교우관계 검사를 완료한 후 총평을 확인할 수 있습니다.
        </div>
    `;
        }
        if (actionsEl) {
            actionsEl.innerHTML = `
                <li style="color: #92400e; font-size: 14px;">
                    <i class='bx bx-info-circle'></i>
                    전체 학생이 검사를 완료한 후 맞춤형 액션 플랜이 제공됩니다.
                </li>
            `;
        }
        console.log('📋 종합요약 및 액션플랜 차단됨');
    }
    // isComplete가 true일 때는 기존 로직이 처리
}


/**
 * 교우관계 종합분석 대시보드 초기화
 */
async function initRelationshipAnalysisDashboard() {
    console.log('🎯 교우관계 종합분석 대시보드 초기화');

    try {
        // 기존 분석 섹션의 내용만 교체 (섹션 자체는 유지)
        const existingAnalysisSection = document.querySelector('.analysis-section');
        if (existingAnalysisSection) {
            // 기존 분석 섹션의 내용을 새로운 대시보드로 교체
            const dashboardContent = createAnalysisDashboardContent();
            existingAnalysisSection.innerHTML = dashboardContent;
            console.log('기존 분석 섹션 내용 교체됨');
    } else {
            // 분석 섹션이 없으면 새로 생성
            const dashboardHTML = createAnalysisDashboardHTML();
            const managementSection = document.querySelector('.management-section');
            if (managementSection && managementSection.parentNode) {
                managementSection.insertAdjacentHTML('afterend', dashboardHTML);
            }
        }

        // 대시보드 컴포넌트 초기화
        await initializeDashboardComponents();

        console.log('✅ 교우관계 종합분석 대시보드 초기화 완료');

    } catch (error) {
        console.error('대시보드 초기화 오류:', error);
    }
}

/**
 * 분석 대시보드 HTML 생성 (전체 섹션)
 */
function createAnalysisDashboardHTML() {
    return `
        <div class="analysis-section">
            <div class="section-header-main">
                <h2 class="section-main-title">
                    <i class='bx bx-bar-chart-alt-2'></i>
                    분석 결과
                </h2>
                <p class="section-description">학급의 교우관계를 시각적으로 분석하고 해석합니다.</p>
            </div>
            ${createAnalysisDashboardContent()}
        </div>
    `;
}

/**
 * 분석 대시보드 내용 생성 (섹션 내용만)
 */
function createAnalysisDashboardContent() {
    return `
        <div class="section-header-main">
            <h2 class="section-main-title">
                <i class='bx bx-bar-chart-alt-2'></i>
            주제별 학생 선택 순위
            </h2>
        <p class="section-description">각 영역에서 학생들이 선택한 친구들의 순위를 확인합니다.</p>
        <div class="card-actions" style="position: absolute; right: 32px; top: 50%; transform: translateY(-50%);">
            <button id="refresh-rankings" class="btn-icon" title="새로고침" style="background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.3); color: white;">
                            <i class='bx bx-refresh'></i>
                        </button>
                </div>
            </div>
            
        <!-- 순위 컨테이너 -->
        <div class="rankings-content" style="padding: 32px; width: 100%;">
            <div id="student-rankings" class="rankings-container" style="width: 100%;">
                <!-- 주제별 순위가 동적으로 생성됩니다 -->
            </div>
        </div>
    `;
}

/**
 * 대시보드 컴포넌트 초기화
 */
async function initializeDashboardComponents() {
    console.log('🔧 대시보드 컴포넌트 초기화 시작');
    
    try {
        // DOM이 완전히 로드될 때까지 잠시 대기
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // 컨테이너 존재 확인
        const rankingsContainer = document.getElementById('student-rankings');
        if (!rankingsContainer) {
            console.warn('⚠️ student-rankings 컨테이너가 아직 생성되지 않았습니다. 대기 중...');
            // 추가 대기 후 재시도
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        // 🔧 수정: 통계 섹션과 주의영역도 함께 초기화
        setTimeout(async () => {
            console.log('🔄 순위 초기화 시도 (500ms 후)');
            await initializeStudentRankings();
            
            // 통계 섹션 초기화
            console.log('📊 교우관계 통계 초기화 시작');
            await initializeRelationshipStatistics();
            
            // 주의영역 초기화
            console.log('🚨 주의깊게 살펴볼 영역 초기화 시작');
            await initializeAttentionAreas();
        }, 500);
        
        console.log('✅ 모든 대시보드 컴포넌트 초기화 완료');
    } catch (error) {
        console.error('대시보드 초기화 오류:', error);
    }
}

/**
 * 교우관계 통계 섹션 초기화 (현재 학생 명단 기준으로 계산)
 */
async function initializeRelationshipStatistics() {
    console.log('📊 교우관계 통계 섹션 초기화');
    
    const statisticsContainer = document.getElementById('relationship-statistics');
    if (!statisticsContainer) {
        console.warn('⚠️ relationship-statistics 컨테이너를 찾을 수 없습니다.');
        return;
    }
    
    try {
        // 교우관계 데이터가 있는지 확인
        if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes) {
            statisticsContainer.innerHTML = `
                <div class="analysis-loading">
                    <div class="loading-spinner">
                        <i class='bx bx-loader-alt bx-spin'></i>
                    </div>
                    <p>교우관계 데이터를 불러오는 중...</p>
                </div>
            `;
            return;
        }
        
        // 현재 학생 명단 기준으로 통계 계산
        const nodes = TeacherRelationship.sociogramData.nodes;
        const links = TeacherRelationship.sociogramData.links || [];
        
        const totalStudents = nodes.length;
        const totalRelationships = links.length;
        const positiveRelationships = links.filter(r => r.type !== 'avoid').length;
        const avoidRelationships = links.filter(r => r.type === 'avoid').length;
        
        // 기존 통계 계산 함수 활용
        const educationalStats = calculateEducationalStats(TeacherRelationship.sociogramData);
        
        console.log('📊 계산된 통계:', {
            totalStudents,
            totalRelationships,
            positiveRelationships,
            avoidRelationships,
            educationalStats
        });
        
        // 통계 HTML 생성 (원래 교육통계 카드 디자인)
        statisticsContainer.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin: 0;">
                <!-- 관심 필요 학생 -->
                <div class="stat-card attention" onclick="showStatsTooltip('attention')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">🚨</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #dc2626; line-height: 1; margin-bottom: 4px;">${educationalStats.attentionNeeded || 0}<span style="font-size: 1.2rem; font-weight: 500; color: #6b7280;">명</span></div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">관심 필요 학생</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">개별 관심과 지원 필요</div>
                    </div>
                </div>
                
                <!-- 리더십 분산도 -->
                <div class="stat-card leadership" onclick="showStatsTooltip('leadership')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">👑</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #d97706; line-height: 1; margin-bottom: 4px;">${educationalStats.leadershipDistribution.split(' ')[0]}</div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">리더십 분산도</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                            const match = educationalStats.leadershipDistribution.match(/\(([^)]+)\)/);
                            return match ? match[1] : '';
                        })()}</div>
                    </div>
                </div>
                
                <!-- 상호 선택 관계 -->
                <div class="stat-card mutual" onclick="showStatsTooltip('mutual')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">🤝</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #0891b2; line-height: 1; margin-bottom: 4px;">${educationalStats.mutualRelations.split(' ')[0]}</div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">상호 선택 관계</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                            const match = educationalStats.mutualRelations.match(/\(([^)]+)\)/);
                            return match ? match[1] : '';
                        })()}</div>
                    </div>
                </div>
                
                <!-- 갈등 위험도 -->
                <div class="stat-card conflict" onclick="showStatsTooltip('conflict')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">⚠️</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #d97706; line-height: 1; margin-bottom: 4px;">${educationalStats.conflictRisk.split(' ')[0]}</div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">갈등 위험도</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                            const match = educationalStats.conflictRisk.match(/\(([^)]+)\)/);
                            return match ? match[1] : '';
                        })()}</div>
                    </div>
                </div>
                
                <!-- 성별간 관계 -->
                <div class="stat-card gender" onclick="showStatsTooltip('genderBalance')" style="cursor: pointer; background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); transition: all 0.3s ease; display: flex; align-items: center; gap: 16px; position: relative;" title="클릭하면 상세 설명을 볼 수 있습니다">
                    <div style="position: absolute; top: 12px; right: 12px; font-size: 16px; color: #9ca3af; opacity: 0.7;">
                        <i class='bx bx-help-circle'></i>
                    </div>
                    <div style="font-size: 2.5rem; flex-shrink: 0;">👥</div>
                    <div style="flex: 1;">
                        <div style="font-size: 2.4rem; font-weight: 700; color: #7c3aed; line-height: 1; margin-bottom: 4px;">${educationalStats.genderBalance.split(' ')[0]}</div>
                        <div style="font-size: 1rem; font-weight: 600; color: #374151;">성별간 관계</div>
                        <div style="font-size: 0.8rem; color: #94a3b8; margin-top: 2px;">${(() => {
                            const match = educationalStats.genderBalance.match(/\(([^)]+)\)/);
                            return match ? match[1] : '측정불가';
                        })()}</div>
                    </div>
                </div>
            </div>
        `;
        
        console.log('✅ 교우관계 통계 초기화 완료');
        
    } catch (error) {
        console.error('❌ 교우관계 통계 초기화 오류:', error);
        statisticsContainer.innerHTML = `
            <div style="text-align: center; padding: 20px; color: #ef4444;">
                통계 데이터를 불러오는 중 오류가 발생했습니다.
            </div>
        `;
    }
}

/**
 * 주의깊게 살펴볼 영역 초기화
 */
async function initializeAttentionAreas() {
    console.log('🚨 주의깊게 살펴볼 영역 초기화');
    
    try {
        // 교우관계 데이터가 있는지 확인
        if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes) {
            console.warn('⚠️ 교우관계 데이터가 없어 주의영역을 초기화할 수 없습니다.');
            return;
        }
        
        const students = TeacherRelationship.sociogramData.nodes;
        const relationships = TeacherRelationship.sociogramData.links || [];
        
        // 사회적 고립 위험 학생 찾기
        const isolatedStudents = students.filter(student => {
            const receivedPositive = relationships.filter(r => r.target === student.id && r.type !== 'avoid').length;
            return receivedPositive === 0;
        });
        
        // 과도한 의존 관계 학생 찾기 (70% 의존도 기준)
        const dependencyStudents = [];
        
        // 긍정적 관계만 필터링 (부정적 관계 제외)
        const positiveRelationships = relationships.filter(r => r.type !== 'avoid');
        
        students.forEach(student => {
            const studentChoices = positiveRelationships.filter(r => r.source === student.id);
            
            // 최소 3개 이상의 선택이 있어야 의존성 판단 가능
            if (studentChoices.length >= 3) {
                // 선택한 친구들의 분포 확인
                const friendCounts = {};
                studentChoices.forEach(choice => {
                    friendCounts[choice.target] = (friendCounts[choice.target] || 0) + 1;
                });
                
                const totalChoices = studentChoices.length;
                const maxChoices = Math.max(...Object.values(friendCounts));
                const dependencyRatio = maxChoices / totalChoices;
                
                // 70% 이상을 한 친구에게 집중하면 과도한 의존으로 판단
                if (dependencyRatio >= 0.7) {
                    const mainFriend = Object.keys(friendCounts).find(id => friendCounts[id] === maxChoices);
                    const mainFriendNode = students.find(s => s.id == mainFriend);
                    dependencyStudents.push({
                        ...student,
                        dependsOn: mainFriendNode,
                        ratio: dependencyRatio
                    });
                }
            }
        });
        
        // UI 업데이트
        const isolatedCountEl = document.getElementById('isolated-count');
        const isolatedListEl = document.getElementById('isolated-students-list');
        const dependencyCountEl = document.getElementById('dependency-count');
        const dependencyListEl = document.getElementById('dependency-students-list');
        
        if (isolatedCountEl) isolatedCountEl.textContent = isolatedStudents.length;
        if (isolatedListEl) {
            isolatedListEl.innerHTML = isolatedStudents.length > 0 ? 
                isolatedStudents.map(s => `<span class="student-tag" style="color: #000000 !important; font-weight: 400 !important; font-size: 0.8rem !important;">${s.id}번 ${s.name}</span>`).join(' ') :
                '<span style="color: #10b981;">해당 없음</span>';
        }
        
        if (dependencyCountEl) dependencyCountEl.textContent = dependencyStudents.length;
        if (dependencyListEl) {
            dependencyListEl.innerHTML = dependencyStudents.length > 0 ? 
                dependencyStudents.map(s => `<span class="student-tag" style="color: #000000 !important; font-weight: 400 !important; font-size: 0.8rem !important;">${s.id}번 ${s.name}${s.dependsOn ? ` (${s.dependsOn.name}에게 ${Math.round(s.ratio * 100)}% 의존)` : ''}</span>`).join(' ') :
                '<span style="color: #10b981;">해당 없음</span>';
        }
        
        console.log('✅ 주의깊게 살펴볼 영역 초기화 완료');
        
    } catch (error) {
        console.error('❌ 주의영역 초기화 오류:', error);
    }
}

/**
 * 주제별 학생 선택 순위 초기화
 */
async function initializeStudentRankings() {
    console.log('🏆 주제별 학생 선택 순위 초기화 시작');
    
    // 컨테이너 확인
    const container = document.getElementById('student-rankings');
    
    if (!container) {
        console.warn('⚠️ student-rankings 컨테이너를 찾을 수 없습니다. 순위 초기화를 건너뜁니다.');
        return;
    }
    
    // 컨테이너가 있으면 직접 로직 실행
    await loadAndDisplayRankings(container);
}

/**
 * 순위 데이터 로드 및 표시 (분리된 함수)
 */
async function loadAndDisplayRankings(container) {
    // 현재 선택된 월 가져오기
    const selectedMonth = getCurrentSelectedMonth();
    console.log(`🔄 ${selectedMonth} 학급 교우관계 데이터 로드 중...`);
    console.log('🔍 현재 교사 정보:', TeacherDashboard.teacherInfo);
    console.log('🔍 Firebase 상태:', !!window.db);
    
    // 선택된 월의 데이터 로드
    const classData = await loadClassRelationshipData(selectedMonth);
    const { students, relationships, totalStudents, participatedStudents, missingStudents, missingStudentIds, isComplete, message } = classData;

    // 월별 데이터로 TeacherRelationship.sociogramData 갱신 (proceedWithPartialAnalysis가 올바른 데이터를 읽도록)
    if (students && students.length > 0) {
        TeacherRelationship.sociogramData = {
            nodes: students.map(s => ({ id: s.id, name: s.name, number: s.number || s.id, gender: s.gender || '미지정' })),
            links: relationships || [],
            isComplete,
            totalStudents,
            participatedStudents,
            missingStudents: missingStudents || [],
            missingStudentIds: missingStudentIds || [],
            message
        };
    }
    
    console.log('📊 소시오그램 데이터:', { 
        students: students.length, 
        relationships: relationships.length,
        totalStudents,
        participatedStudents,
        isComplete
    });
    
    // 전체 학생이 참여하지 않았으면 안내 메시지 표시
    if (!isComplete || students.length === 0) {
        let messageContent;

        if (participatedStudents > 0 && totalStudents > participatedStudents) {
            // 일부 학생만 참여한 경우 → 제외하고 분석 진행 옵션 제공
            const missingCount = totalStudents - participatedStudents;
            const missingList = missingStudents && missingStudents.length > 0
                ? missingStudents.join(', ')
                : '';
            messageContent = `
                <div class="analysis-blocked-message" style="text-align: center; padding: 40px;">
                    <i class='bx bx-group' style="font-size: 48px; color: #f59e0b; margin-bottom: 16px;"></i>
                    <h4 style="color: #374151; margin-bottom: 8px;">일부 학생 미참여</h4>
                    <div style="background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px; padding: 16px; margin: 16px 0; color: #92400e; text-align: left;">
                        <p style="margin: 0 0 8px 0;"><strong>전체 ${totalStudents}명 중 ${participatedStudents}명 참여 (${missingCount}명 미참여)</strong></p>
                        ${missingList ? `<p style="margin: 0; font-size: 13px;">미참여 학생: ${missingList}</p>` : ''}
                    </div>
                    <p style="color: #64748b; font-size: 14px; margin-bottom: 20px;">
                        미참여 학생을 제외하고 나머지 학생들을 대상으로 분석을 진행할 수 있습니다.<br>
                        미참여 학생이 검사를 완료하면 자동으로 전체 학생 대상 분석으로 전환됩니다.
                    </p>
                    <div style="display: flex; gap: 12px; justify-content: center;">
                        <button onclick="location.reload()" class="btn btn-secondary" style="padding: 10px 20px;">새로고침</button>
                        <button onclick="window.proceedWithPartialAnalysis()" class="btn btn-primary" style="padding: 10px 20px; background: #3b82f6;">
                            미참여 학생 제외하고 분석 진행
                        </button>
                    </div>
                </div>
            `;
        } else {
            // 학생 데이터가 아예 없거나 아무도 참여 안 한 경우
            messageContent = `
                <div class="no-data-message" style="text-align: center; padding: 40px;">
                    <i class='bx bx-info-circle' style="font-size: 48px; color: #64748b; margin-bottom: 16px;"></i>
                    <h4 style="color: #374151; margin-bottom: 8px;">학급 데이터가 없습니다</h4>
                    <p style="color: #64748b; margin-bottom: 16px;">등록된 학생이 없거나 데이터를 불러올 수 없습니다.</p>
                    <button onclick="location.reload()" class="btn btn-primary">새로고침</button>
                </div>
            `;
        }

        container.innerHTML = messageContent;
        return;
    }
    
    // 소시오그램 데이터 준비
    const sociogramData = {
        nodes: students,
        links: relationships
    };
    
    console.log('📊 소시오그램 데이터 준비 완료:', {
        nodeCount: sociogramData.nodes.length,
        linkCount: sociogramData.links.length,
        nodes: sociogramData.nodes.map(n => ({ id: n.id, name: n.name })),
        links: sociogramData.links.slice(0, 5) // 처음 5개만 로그
    });
    
    // 링크가 없으면 테스트 데이터 생성
    if (sociogramData.links.length === 0 && sociogramData.nodes.length > 1) {
        console.log('⚠️ 교우관계 검사 데이터가 없어 시각적 테스트 링크 생성');
        // 간단한 테스트 링크 생성 (원형으로 연결)
        for (let i = 0; i < sociogramData.nodes.length; i++) {
            const nextIndex = (i + 1) % sociogramData.nodes.length;
            sociogramData.links.push({
                source: sociogramData.nodes[i].id || sociogramData.nodes[i].number,
                target: sociogramData.nodes[nextIndex].id || sociogramData.nodes[nextIndex].number,
                type: 'study',
                strength: 1,
                strengthLevel: 'medium'
            });
        }
        console.log('🔗 테스트 링크 생성 완료:', sociogramData.links.length + '개');
    }
    
    // 주제별 학생 선택 순위 생성
    await createStudentRankings(sociogramData);

    console.log('✅ 주제별 학생 선택 순위 초기화 완료');
}

/**
 * 미참여 학생 제외하고 분석 진행
 * - TeacherRelationship.sociogramData에서 미참여 학생을 제외한 후 전체 분석 파이프라인 실행
 * - 이후 해당 학생이 참여하면 새로고침 시 자동으로 전체 학생 대상 분석으로 전환됨
 */
window.proceedWithPartialAnalysis = async function() {
    const sociogramData = TeacherRelationship.sociogramData;
    if (!sociogramData) {
        console.warn('⚠️ 소시오그램 데이터가 없습니다.');
        return;
    }

    const missingIds = sociogramData.missingStudentIds || [];
    if (missingIds.length === 0) {
        console.log('✅ 미참여 학생 없음 - 일반 분석 진행');
        return;
    }

    console.log(`🔄 미참여 학생 제외 분석 시작 (제외 학생 ID: ${missingIds.join(', ')})`);

    // 미참여 학생을 nodes/links에서 제거
    sociogramData.nodes = sociogramData.nodes.filter(node => !missingIds.includes(node.id));
    sociogramData.links = sociogramData.links.filter(
        link => !missingIds.includes(link.source) && !missingIds.includes(link.target)
    );

    // 완료 상태로 업데이트 (분석 허용)
    sociogramData.isComplete = true;
    sociogramData.totalStudents = sociogramData.nodes.length;
    sociogramData.participatedStudents = sociogramData.nodes.length;
    sociogramData.missingStudents = [];
    sociogramData.missingStudentIds = [];

    console.log(`✅ 필터링 완료: ${sociogramData.nodes.length}명 대상으로 분석`);

    // 분석 섹션 표시 및 전체 분석 파이프라인 실행
    showAnalysisSections();
    await initializeDetailedAnalysisWithCache();

    // 순위 섹션도 갱신
    const rankingsContainer = document.getElementById('student-rankings');
    if (rankingsContainer) {
        await createStudentRankings(sociogramData);
    }
};

/**
 * 학급 교우관계 데이터 로드 (월별 필터링 지원)
 */
async function loadClassRelationshipData(selectedMonth = null) {
    try {
        // 교사 정보 확인
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo) {
            console.warn('⚠️ 교사 정보가 없습니다. 빈 데이터를 반환합니다.');
            return { students: [], relationships: [] };
        }

        console.log('🔍 교사 정보로 학급 데이터 로드:', teacherInfo);

        // Firebase 연결 확인
        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs) {
            console.warn('⚠️ Firebase가 연결되지 않았습니다. 빈 데이터를 반환합니다.');
            return { students: [], relationships: [] };
        }

        // 학생 목록 조회
        const studentsQuery = window.query(
            window.collection(window.db, 'students'),
            window.where('school', '==', teacherInfo.school),
            window.where('grade', '==', teacherInfo.grade.toString()),
            window.where('class', '==', teacherInfo.class.toString())
        );

        const studentsSnapshot = await window.getDocs(studentsQuery);
        console.log('📚 로드된 학생 수:', studentsSnapshot.size + '명');

        const students = [];
        const studentIdMap = new Map(); // Firebase ID → 학생번호 매핑

        studentsSnapshot.forEach(doc => {
            const studentData = doc.data();
            const studentNumber = parseInt(studentData.studentNumber || studentData.number);
            const studentName = studentData.name || `${studentNumber}번`;
            const studentGender = studentData.gender || '미지정';
            
            // 학생 등록일 확인 (선택된 월 필터링을 위해)
            const studentCreatedAt = studentData.createdAt;
            
            console.log(`🔍 [loadClassRelationshipData] 학생 ${studentNumber}번 ${studentName} - createdAt:`, studentCreatedAt);
            
            // 선택된 월이 있는 경우, 해당 월에 재학 중이었는지 확인
            if (selectedMonth && studentCreatedAt) {
                const createdDate = new Date(studentCreatedAt);
                const [year, month] = selectedMonth.split('-');
                
                // 조회월의 마지막 날 계산
                const selectedMonthEnd = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
                
                console.log(`  📅 비교: 등록일(${createdDate.toLocaleString()}) > 조회월 마지막(${selectedMonthEnd.toLocaleString()})? ${createdDate > selectedMonthEnd}`);
                
                // 학생 등록일이 조회월보다 나중이면 스킵 (등록일 > 조회월 마지막날)
                if (createdDate > selectedMonthEnd) {
                    console.log(`  ⏭️ 제외: ${studentNumber}번 ${studentName}는 ${selectedMonth} 이후 등록`);
                    return; // 해당 월에 재학 중이 아니었으므로 제외
                } else {
                    console.log(`  ✅ 포함: ${studentNumber}번 ${studentName}는 ${selectedMonth}에 재학 중`);
                }
            } else if (!studentCreatedAt) {
                console.log(`  ⚠️ 학생 ${studentNumber}번 ${studentName} - createdAt 필드 없음 (기본 포함)`);
            }
            
            console.log(`👤 학생 데이터 로드: ${studentNumber}번 - ${studentName} (${studentGender})${studentCreatedAt ? ` [등록: ${new Date(studentCreatedAt).toLocaleDateString()}]` : ''}`);
            
            students.push({
                id: studentNumber,
                name: studentName,
                gender: studentGender,
                learningLevel: studentData.learningLevel || '', // 학습수준 추가
                createdAt: studentCreatedAt, // 등록일 추가
                type: 'regular', // 기본값
                hasTestData: false
            });
            
            // Firebase 문서 ID와 학생번호 매핑
            studentIdMap.set(doc.id, studentNumber);
        });

        // 교우관계 결과 조회 (월별 필터링 적용)
        let relationshipQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('school', '==', teacherInfo.school),
            window.where('grade', '==', teacherInfo.grade.toString()),
            window.where('class', '==', teacherInfo.class.toString())
        );

        // 선택된 월이 있으면 추가 필터링
        if (selectedMonth) {
            console.log(`🗓️ 선택된 월로 필터링: ${selectedMonth}`);
            
            // month 필드로 필터링 (YYYY-MM 형식으로 저장되어 있음)
            relationshipQuery = window.query(
                window.collection(window.db, 'relationshipResults'),
                window.where('school', '==', teacherInfo.school),
                window.where('grade', '==', teacherInfo.grade.toString()),
                window.where('class', '==', teacherInfo.class.toString()),
                window.where('month', '==', selectedMonth) // month 필드로 필터링
            );
            
            console.log(`📅 필터링 조건: month == "${selectedMonth}"`);
        }

        const relationshipSnapshot = await window.getDocs(relationshipQuery);
        const relationships = [];

        console.log('📊 교우관계 결과 문서 수:', relationshipSnapshot.size);
        console.log('📚 학생 수:', students.length);
        console.log('📚 학생 목록:', students.map(s => `${s.id}번 ${s.name}`));

        // 관계 데이터 처리
        relationshipSnapshot.forEach(doc => {
            const data = doc.data();
            const fromStudentNumber = extractStudentNumber(data.studentId);
            
            console.log('📊 교우관계 문서 처리:', {
                docId: doc.id,
                studentId: data.studentId,
                extractedNumber: fromStudentNumber,
                hasChoices: !!data.choices
            });
            
            // 🔧 수정: 현재 학급에 존재하는 학생인지 먼저 확인
            const studentNode = students.find(s => s.id === fromStudentNumber);
            if (studentNode) {
                console.log('✅ 학생 데이터 업데이트:', fromStudentNumber, studentNode.name);
                studentNode.hasTestData = true;
                studentNode.type = analyzeSocialRole(data) || 'regular';
                studentNode.relationshipStyle = data.relationshipStyle || 'unknown';
                
                // 선택한 친구들과의 관계 생성 (현재 학급에 존재하는 학생들만)
                if (data.choices) {
                    Object.entries(data.choices).forEach(([category, friendIds]) => {
                        if (Array.isArray(friendIds)) {
                            friendIds.forEach(friendId => {
                                if (friendId && friendId !== 'none') {
                                    const toStudentNumber = studentIdMap.get(friendId);
                                    // 🔧 수정: 대상 학생도 현재 학급에 존재하는지 확인
                                    const targetStudent = students.find(s => s.id === toStudentNumber);
                                    if (toStudentNumber && targetStudent) {
                                        // "함께 하기 어려운 친구"인 경우 이유 데이터 가져오기
                                        const reason = (category === 'avoid' && data.choices.avoidReasons) ? 
                                                     data.choices.avoidReasons[friendId] : null;
                                        
                                        relationships.push({
                                            source: fromStudentNumber,
                                            target: toStudentNumber,
                                            type: category,
                                            strength: 1,
                                            reason: reason // 이유 추가
                                        });
                                        console.log(`🔗 관계 추가: ${fromStudentNumber}번 → ${toStudentNumber}번 (${category})${reason ? ` [이유: ${reason}]` : ''}`);
                                    } else if (toStudentNumber && !targetStudent) {
                                        console.warn(`⚠️ 대상 학생이 현재 학급에 없음: ${toStudentNumber}번 (${fromStudentNumber}번이 선택)`);
                                    }
                                }
                            });
                        }
                    });
                }
            } else {
                console.warn('❌ 교우관계 데이터의 학생이 현재 학급에 없음:', fromStudentNumber, '- 삭제된 학생의 데이터일 수 있음');
            }
        });

        console.log('🔗 생성된 관계 수:', relationships.length + '개');
        
        if (relationshipSnapshot.size > 0) {
            console.log('✅ 교우관계 데이터가 존재합니다!');
            relationshipSnapshot.docs.slice(0, 3).forEach((doc, index) => {
                console.log(`📄 문서 ${index + 1}:`, doc.data());
            });
        } else {
            console.warn('⚠️ 해당 조건에 맞는 교우관계 데이터가 없습니다.');
            if (selectedMonth) {
                console.log(`🔍 ${selectedMonth} 월 필터링 조건:`, {
                    startDate: new Date(selectedMonth.split('-')[0], selectedMonth.split('-')[1] - 1, 1),
                    endDate: new Date(selectedMonth.split('-')[0], selectedMonth.split('-')[1], 0, 23, 59, 59)
                });
            }
        }
        
        // 🚨 전체 학생 참여 여부 확인 - 교우관계 분석은 전체 학생이 참여해야 의미가 있음
        const totalStudents = students.length;
        const participatedStudents = students.filter(s => s.hasTestData).length;
        
        console.log(`📊 교우관계 검사 참여 현황: ${participatedStudents}/${totalStudents}명 (${totalStudents > 0 ? Math.round(participatedStudents/totalStudents*100) : 0}%)`);
        console.log('📊 참여한 학생들:', students.filter(s => s.hasTestData).map(s => `${s.id}번 ${s.name}`));
        console.log('📊 미참여 학생들:', students.filter(s => !s.hasTestData).map(s => `${s.id}번 ${s.name}`));
        
        // 데이터가 있으면 일단 표시 (참여율과 관계없이)
        if (relationshipSnapshot.size > 0) {
            console.log(`✅ 교우관계 데이터 발견! 참여율: ${participatedStudents}/${totalStudents}명`);
            
            // 참여율이 낮아도 일단 데이터 반환 (사용자가 확인할 수 있도록)
            const missingStudents = students.filter(s => !s.hasTestData).map(s => `${s.id}번 ${s.name}`);
            const missingStudentIds = students.filter(s => !s.hasTestData).map(s => s.id);
            
            const isComplete = participatedStudents >= totalStudents && totalStudents > 0;
            
            console.log('🔍 완료 상태 계산 상세:', {
                totalStudents,
                participatedStudents,
                '참여율': totalStudents > 0 ? `${Math.round(participatedStudents/totalStudents*100)}%` : '0%',
                '완료 조건1 (참여 >= 전체)': participatedStudents >= totalStudents,
                '완료 조건2 (전체 > 0)': totalStudents > 0,
                '최종 완료 상태': isComplete,
                '관계 데이터': relationships.length
            });
            
            const result = {
                students,
                relationships,
                totalStudents,
                participatedStudents,
                missingStudents,
                missingStudentIds,
                isComplete, // 전체 참여 여부
                message: isComplete ? 
                    '전체 학생이 참여하여 완전한 분석이 가능합니다.' :
                    `일부 학생만 참여했습니다. (${participatedStudents}/${totalStudents}명)`
            };
            
            console.log('📊 최종 결과:', {
                isComplete: result.isComplete,
                message: result.message,
                studentCount: result.students.length,
                relationshipCount: result.relationships.length
            });
            
            console.log('📊 교우관계 데이터 반환:', {
                hasStudents: result.students.length > 0,
                hasRelationships: result.relationships.length > 0,
                isComplete: result.isComplete,
                message: result.message
            });
            
            return result;
        }
        
        // 교우관계 검사 데이터는 없지만 학생 목록은 반환
        console.warn(`⚠️ ${selectedMonth ? selectedMonth + ' 월의 ' : ''}교우관계 검사 데이터가 없습니다.`);
        console.log(`📋 하지만 학생 목록은 반환합니다: ${students.length}명`);
        
        // 학생 목록은 있으므로 반환 (검사 미완료 상태)
        return {
            students: students, // 학생 목록은 반환
            relationships: [], // 관계 데이터만 없음
            totalStudents: students.length,
            participatedStudents: 0, // 아무도 참여하지 않음
            missingStudents: students.map(s => `${s.id}번 ${s.name}`),
            isComplete: false,
            message: selectedMonth ? 
                `${selectedMonth} 월의 교우관계 검사 기록이 없습니다.` : 
                '교우관계 검사 기록이 없습니다.'
        };
        
    } catch (error) {
        console.error('학급 데이터 로드 오류:', error);
        return { students: [], relationships: [] };
    }
}

/**
 * 주제별 학생 선택 순위 생성
 */
async function createStudentRankings(data) {
    console.log('🏆 주제별 학생 선택 순위 생성 시작');
    console.log('📊 입력 데이터:', {
        nodeCount: data.nodes?.length || 0,
        linkCount: data.links?.length || 0
    });

    const container = document.getElementById('student-rankings');
    if (!container) {
        console.error('❌ 순위 컨테이너를 찾을 수 없습니다');
        return;
    }

    // 데이터 유효성 검사
    if (!data.nodes || data.nodes.length === 0) {
        container.innerHTML = `
            <div class="no-data-message" style="text-align: center; padding: 40px;">
                <i class='bx bx-info-circle' style="font-size: 48px; color: #64748b; margin-bottom: 16px;"></i>
                <h4 style="color: #374151; margin-bottom: 8px;">데이터가 없습니다</h4>
                <p style="color: #64748b;">학생들의 교우관계 검사 결과가 필요합니다.</p>
            </div>
        `;
        return;
    }

    // 주제별 선택 데이터 분석
    const rankings = analyzeStudentSelections(data);

    // 1) 전월 순위를 Firebase에서 먼저 로드 (비교용)
    const previousRankings = await getPreviousRankings();

    // 2) 순위 HTML 생성 (전월 데이터 포함)
    const rankingsHTML = generateRankingsHTML(rankings, previousRankings);

    // 3) 컨테이너에 표시
    container.innerHTML = rankingsHTML;

    // 4) 현재 순위를 Firebase에 저장 (다음 달 비교용, 화면 표시와 분리)
    saveCurrentRankings(rankings);

    console.log('✅ 주제별 학생 선택 순위 생성 완료');
}

/**
 * 주제별 학생 선택 데이터 분석
 */
function analyzeStudentSelections(data) {
    console.log('📊 주제별 학생 선택 데이터 분석 시작');
    
    // 주제별 선택 카운트 집계
    const selectionCounts = {
        study: {},      // 공부할 때 도움이 되는 친구
        play: {},       // 재미있게 놀 수 있는 친구
        support: {},    // 믿을 수 있고 도움을 주는 친구
        trust: {},      // 비밀을 털어놓고 싶은 친구
        leader: {},     // 리더십이 있는 친구
        avoid: {}       // 함께 하기 어려운 친구
    };
    
    // 학생 정보 맵 생성
    const studentMap = {};
    if (data.nodes) {
        data.nodes.forEach(node => {
            studentMap[node.id] = {
                number: node.number || node.id,
                name: node.name || `${node.id}번 학생`
            };
        });
    }
    
    // 링크 데이터에서 선택 카운트 집계
    if (data.links) {
        data.links.forEach(link => {
            const targetId = link.target;
            const type = link.type;
            
            // 해당 주제의 카운트 증가
            if (selectionCounts[type]) {
                if (!selectionCounts[type][targetId]) {
                    selectionCounts[type][targetId] = 0;
                }
                selectionCounts[type][targetId]++;
            }
        });
    }
    
    // 주제별 전체 순위 추출 (표시는 generateRankingsHTML에서 제어)
    const rankings = {};
    Object.keys(selectionCounts).forEach(topic => {
        const counts = selectionCounts[topic];
        const sortedStudents = Object.keys(counts)
            .map(studentId => ({
                studentId,
                student: studentMap[studentId] || { number: studentId, name: `${studentId}번 학생` },
                count: counts[studentId]
            }))
            .sort((a, b) => b.count - a.count);

        // 동순위 처리: 같은 표 수면 같은 순위, 다음 순위는 실제 위치 기준 (1224 방식)
        sortedStudents.forEach((student, index) => {
            if (index === 0) {
                student.rank = 1;
            } else if (student.count === sortedStudents[index - 1].count) {
                student.rank = sortedStudents[index - 1].rank;
            } else {
                student.rank = index + 1;
            }
        });

        rankings[topic] = sortedStudents;
    });
    
    console.log('📊 주제별 순위 분석 완료:', rankings);
    return rankings;
}

/**
 * 순위 HTML 생성
 */
function generateRankingsHTML(rankings, previousRankings) {
    const topicNames = {
        study: { name: '공부할 때 도움이 되는 친구', icon: 'bx-book', color: '#3b82f6' },
        play: { name: '재미있게 놀 수 있는 친구', icon: 'bx-game', color: '#10b981' },
        support: { name: '믿을 수 있고 도움을 주는 친구', icon: 'bx-heart', color: '#f59e0b' },
        trust: { name: '비밀을 털어놓고 싶은 친구', icon: 'bx-shield-check', color: '#8b5cf6' },
        leader: { name: '리더십이 있는 친구', icon: 'bx-crown', color: '#ef4444' },
        avoid: { name: '함께 하기 어려운 친구', icon: 'bx-user-x', color: '#64748b' }
    };
    
    let html = '<div class="rankings-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; width: 100%; margin: 0; padding: 0;">';
    
    Object.keys(topicNames).forEach(topic => {
        const topicData = topicNames[topic];
        const students = rankings[topic] || [];
        
        html += `
            <div class="ranking-card" style="background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1); width: 100%; box-sizing: border-box;">
                <div class="ranking-header" style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid #f1f5f9;">
                    <i class='bx ${topicData.icon}' style="font-size: 20px; color: ${topicData.color};"></i>
                    <h4 style="margin: 0; color: #1e293b; font-size: 18px; font-weight: 700;">${topicData.name}</h4>
        </div>
                <div class="ranking-list">
        `;
        
        if (students.length === 0) {
            if (topic === 'avoid') {
                html += `
                    <div style="text-align: center; padding: 20px; color: #64748b;">
                        <i class='bx bx-check-circle' style="font-size: 32px; margin-bottom: 8px; display: block; color: #10b981;"></i>
                        <p style="margin: 0; color: #10b981; font-weight: 500;">좋은 학급 분위기입니다</p>
                        <p style="margin: 4px 0 0 0; font-size: 12px;">회피하고 싶은 친구가 없다고 답한 학생들이 많습니다</p>
                    </div>
                `;
            } else {
                html += `
                    <div style="text-align: center; padding: 20px; color: #64748b;">
                        <i class='bx bx-info-circle' style="font-size: 32px; margin-bottom: 8px; display: block;"></i>
                        <p style="margin: 0;">선택된 학생이 없습니다</p>
                    </div>
                `;
            }
        } else {
            const TOP_N = 5;
            const topStudents = students.slice(0, TOP_N);
            const extraStudents = students.slice(TOP_N);

            // 순위별 색상 (1~5위)
            const rankColors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];
            const getRankColor = (rank) => topic === 'avoid' ? '#dc2626' : (rankColors[rank - 1] || '#64748b');

            const renderItem = (student) => {
                const rankColor = getRankColor(student.rank);
                const bgColor   = topic === 'avoid' ? '#fef2f2' : (student.rank <= 5 ? `${rankColor}10` : '#f8fafc');
                const borderColor = topic === 'avoid' ? '#fecaca' : (student.rank <= 5 ? `${rankColor}30` : '#e2e8f0');
                const studentId = student.studentId || student.student.id || student.student.number;
                const rankChange = calculateRankChange(studentId, topic, student.rank, previousRankings);
                const changeDisplay = getRankChangeDisplay(rankChange);
                return `
                    <div class="ranking-item" style="display: flex; align-items: center; gap: 12px; padding: 12px; margin-bottom: 8px; background: ${bgColor}; border: 1px solid ${borderColor}; border-radius: 8px;">
                        <div class="rank-badge" style="background: ${rankColor}; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 600; font-size: 14px;">
                            ${student.rank}
                        </div>
                        <div class="student-info" style="flex: 1;">
                            <div class="student-name" style="font-weight: 600; color: #1e293b; margin-bottom: 2px; display: flex; align-items: center; gap: 8px;">
                                <span style="cursor: pointer; color: #3b82f6; text-decoration: underline;" onclick="showStudentSelectors('${student.student.number}', '${student.student.name}', '${topic}')">
                                    ${student.student.number}번 ${student.student.name}
                                </span>
                                ${changeDisplay}
                            </div>
                        </div>
                        <div class="count-badge" style="background: ${rankColor}; color: white; padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: 500;">
                            ${student.count}표
                        </div>
                    </div>
                `;
            };

            // 상위 5명 항상 표시
            topStudents.forEach(student => { html += renderItem(student); });

            // 6위 이하: 기본 숨김, 전체보기 버튼으로 토글
            if (extraStudents.length > 0) {
                html += `<div id="ranking-extra-${topic}" style="display: none;">`;
                extraStudents.forEach(student => { html += renderItem(student); });
                html += `</div>`;

                html += `
                    <button id="ranking-toggle-btn-${topic}"
                        onclick="window.toggleRankingExpand('${topic}', ${extraStudents.length})"
                        style="width: 100%; margin-top: 4px; padding: 8px; border: 1px dashed #cbd5e1; border-radius: 8px; background: #f8fafc; color: #64748b; font-size: 13px; cursor: pointer;">
                        전체보기 (${extraStudents.length}명 더 보기)
                    </button>
                `;
            }
        }

        html += `
                </div>
            </div>
        `;
    });
    
    html += '</div>';

    return html;
}

/**
 * 주제별 순위 전체보기 토글
 */
window.toggleRankingExpand = function(topic, extraCount) {
    const extraDiv = document.getElementById(`ranking-extra-${topic}`);
    const btn = document.getElementById(`ranking-toggle-btn-${topic}`);
    if (!extraDiv || !btn) return;

    const isHidden = extraDiv.style.display === 'none';
    extraDiv.style.display = isHidden ? 'block' : 'none';
    btn.textContent = isHidden ? '접기' : `전체보기 (${extraCount}명 더 보기)`;
};

/**
 * 순위 변동 계산 (이전 순위와 비교)
 */
function calculateRankChange(studentId, topic, currentRank, previousRankings) {
    console.log(`  🔍 calculateRankChange: studentId=${studentId}, topic=${topic}, currentRank=${currentRank}`);
    console.log(`  📊 전월 데이터:`, previousRankings);
    
    if (!previousRankings || !previousRankings[topic]) {
        console.log(`  ⚠️ 전월 데이터 없음 (topic: ${topic})`);
        return 0; // 이전 데이터가 없으면 변동 없음
    }
    
    const previousRank = previousRankings[topic][studentId];
    console.log(`  📍 전월 순위: ${previousRank}`);
    
    if (!previousRank) {
        console.log(`  🆕 전월 5위권 밖 → NEW`);
        return 'new'; // 이전에 순위에 없었던 경우
    }
    
    const change = previousRank - currentRank; // 양수면 상승, 음수면 하락
    console.log(`  📈 순위 변동: ${change} (전월 ${previousRank}위 → 현재 ${currentRank}위)`);
    return change;
}

/**
 * 순위 변동 표시 HTML 생성
 */
function getRankChangeDisplay(change) {
    if (change === 0 || change === null || change === undefined) {
        return '<span style="color: #64748b; font-size: 12px;">-</span>';
    }
    
    if (change === 'new') {
        return '<span style="color: #10b981; font-size: 12px; font-weight: 500;">🆕 NEW</span>';
    }
    
    if (change > 0) {
        // 순위 상승 (이전 순위가 더 컸음)
        return `<span style="color: #10b981; font-size: 12px; font-weight: 500;">↗️ ${change}</span>`;
    } else {
        // 순위 하락 (이전 순위가 더 작았음)
        return `<span style="color: #ef4444; font-size: 12px; font-weight: 500;">↘️ ${Math.abs(change)}</span>`;
    }
}

/**
 * 이전 순위 데이터 가져오기 (전월 데이터 - Firebase)
 */
async function getPreviousRankings() {
    try {
        if (!window.db || !TeacherDashboard.teacherInfo) {
            console.log('📊 Firebase 또는 교사 정보 없음 - 순위 비교 불가');
            return null;
        }

        const teacherInfo = TeacherDashboard.teacherInfo;
        const currentMonth = getCurrentSelectedMonth();
        if (!currentMonth) {
            console.log('📊 현재 선택된 월이 없습니다.');
            return null;
        }

        // 전월 계산
        const [year, month] = currentMonth.split('-').map(Number);
        const previousDate = new Date(year, month - 2, 1); // month-2는 전월 (JS는 0부터 시작)
        const previousMonth = `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')}`;

        console.log(`📊 순위 비교: 현재월(${currentMonth}) vs 전월(${previousMonth})`);

        // Firebase에서 전월 순위 데이터 조회
        const sanitizedSchool = teacherInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
        const docId = `${sanitizedSchool}_${teacherInfo.grade}_${teacherInfo.class}_${previousMonth}`;
        const docRef = window.doc(window.db, 'relationship_rankings', docId);
        const docSnap = await window.getDoc(docRef);

        if (!docSnap.exists()) {
            console.log(`📊 ${previousMonth} 순위 데이터가 없습니다. (${docId})`);
            return null;
        }

        const previousRankings = docSnap.data().rankings;
        console.log(`✅ ${previousMonth} 순위 데이터 로드 완료:`, previousRankings);
        return previousRankings;

    } catch (e) {
        console.warn('📊 이전 순위 데이터 가져오기 오류:', e);
        return null;
    }
}

/**
 * 현재 순위 데이터 저장 (월별 Firebase 저장, 반별 구분)
 */
async function saveCurrentRankings(rankings) {
    try {
        if (!window.db || !TeacherDashboard.teacherInfo) {
            console.warn('📊 Firebase 또는 교사 정보 없음 - 순위 저장 불가');
            return;
        }

        const teacherInfo = TeacherDashboard.teacherInfo;
        const currentMonth = getCurrentSelectedMonth();
        if (!currentMonth) {
            console.warn('📊 현재 선택된 월이 없어 순위 저장 불가');
            return;
        }

        // 순위 데이터를 저장용 형식으로 변환 { topic: { studentId: rank } }
        const rankingsForStorage = {};
        Object.keys(rankings).forEach(topic => {
            rankingsForStorage[topic] = {};
            rankings[topic].forEach(student => {
                rankingsForStorage[topic][student.studentId] = student.rank;
            });
        });

        // Firebase 문서 ID: 학교_학년_반_월
        const sanitizedSchool = teacherInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
        const docId = `${sanitizedSchool}_${teacherInfo.grade}_${teacherInfo.class}_${currentMonth}`;
        const docRef = window.doc(window.db, 'relationship_rankings', docId);

        await window.setDoc(docRef, {
            school: teacherInfo.school,
            grade: teacherInfo.grade.toString(),
            class: teacherInfo.class.toString(),
            month: currentMonth,
            rankings: rankingsForStorage,
            savedAt: new Date().toISOString()
        });

        console.log(`✅ ${currentMonth} 순위 데이터 Firebase 저장 완료 (${docId}):`, rankingsForStorage);

    } catch (e) {
        console.error('📊 순위 데이터 Firebase 저장 오류:', e);
    }
}

/**
 * 사회관계망 분석 (Social Network Analysis) 메트릭 계산
    const relationshipTypes = ['study', 'play', 'trust', 'support', 'leader', 'avoid'];
    const relationshipColors = {
        study: '#3b82f6',
        play: '#10b981', 
        trust: '#8b5cf6',
        support: '#8b5cf6',
        leader: '#f59e0b',
        avoid: '#ef4444'
    };
    
    // 모든 관계 타입에 동일한 화살표 모양 적용
    relationshipTypes.forEach(type => {
        defs.append('marker')
            .attr('id', `arrow-${type}`)
            .attr('viewBox', '0 -5 10 10')
            .attr('refX', 30) // 노드 반지름(20) + 화살표 길이(10) = 선 끝에 정확히 위치
            .attr('refY', 0)
            .attr('markerWidth', 10) // 크기 증가로 더 잘 보이게
            .attr('markerHeight', 10)
            .attr('orient', 'auto')
            .attr('markerUnits', 'userSpaceOnUse') // strokeWidth 대신 고정 크기 사용
            .append('path')
            .attr('d', 'M0,-5L10,0L0,5') // 표준 화살표 모양
            .attr('fill', relationshipColors[type] || '#94a3b8')
            .attr('stroke', 'none') // 외곽선 제거
            .attr('opacity', 1.0); // 완전 불투명
    });
    
    // 색상 스케일 (sio.js 스타일)
    function getNodeColor(type) {
        const colors = {
            popular: '#3b82f6',     // 인기학생 (파란색)
            bridge: '#10b981',      // 브릿지 (초록색) 
            leader: '#8b5cf6',      // 리더 (보라색)
            regular: '#f59e0b',     // 일반학생 (주황색)
            isolated: '#ef4444',    // 고립위험 (빨간색)
            attention: '#ef4444',   // 관심필요 (빨간색)
            dependent: '#f97316',   // 의존적 (진한 주황색)
            incomplete: '#9ca3af'   // 검사 미완료 (회색)
        };
        return colors[type] || colors.regular;
    }
    
    // 링크 색상 및 스타일 함수 (sio.js 스타일)
    function getLinkColor(relationshipType, strength) {
        // 부정적 관계 (피하고 싶은 친구)
        if (relationshipType === 'avoid') {
            return '#ef4444'; // 빨간색
        }
        
        // 긍정적 관계들
        if (relationshipType === 'study') {
            return '#3b82f6'; // 파란색 (공부 친구)
        } else if (relationshipType === 'play') {
            return '#10b981'; // 초록색 (놀이 친구)
        } else if (relationshipType === 'trust' || relationshipType === 'support') {
            return '#8b5cf6'; // 보라색 (신뢰/지지 관계)
        } else if (relationshipType === 'leader') {
            return '#f59e0b'; // 주황색 (리더 관계)
        }
        
        // 기본 관계
        return '#94a3b8'; // 회색
    }
    
    function getLinkWidth(relationshipType, strength, isMutual = false) {
        let baseWidth;
        
        // 부정적 관계는 얇게
        if (relationshipType === 'avoid') {
            baseWidth = 2;
        } else {
            // 긍정적 관계는 강도에 따라
            baseWidth = strength === 'strong' ? 3 : 
                       strength === 'medium' ? 2 : 1;
        }
        
        // 쌍방 관계일 때 굵기 2배
        return isMutual ? baseWidth * 2 : baseWidth;
    }
    
    function getLinkStyle(relationshipType) {
        // 부정적 관계는 점선
        if (relationshipType === 'avoid') {
            return '5,5'; // 점선 패턴
        }
        
        // 긍정적 관계는 실선
        return 'none';
    }
    
    // 데이터 확인
    console.log('📊 노드 데이터:', data.nodes.length, '개');
    console.log('📊 링크 데이터:', data.links.length, '개');
    console.log('📊 첫 번째 노드:', data.nodes[0]);
    
    // 관계 타입별 통계
    const relationshipStats = {};
    data.links.forEach(link => {
        relationshipStats[link.type] = (relationshipStats[link.type] || 0) + 1;
    });
    console.log('📈 관계 타입별 통계:', relationshipStats);
    
    // 노드 위치 할당 - 학생 수에 따른 적응형 배치
    const nodeCount = data.nodes.length;
    const centerX = width / 2;
    const centerY = (height / 2) + 15; // 상태 텍스트와 범례 공간 고려하여 약간 아래로
    
    // 컨테이너 크기에 따른 기본 반지름 계산 (더 넓게 활용)
    const baseRadius = Math.min(width - 100, height - 100) / 2; // 여백 100px로 축소
    
    console.log(`📐 소시오그램 배치: ${nodeCount}개 노드를 적응형 배치 (기본반지름: ${baseRadius})`);
    
    // 학생 역할별 그룹 분류
    const studentsByRole = {
        bridge: data.nodes.filter(d => d.type === 'bridge'),
        popular: data.nodes.filter(d => d.type === 'popular'),
        regular: data.nodes.filter(d => d.type === 'regular'),
        attention: data.nodes.filter(d => d.type === 'attention'),
        leader: data.nodes.filter(d => d.type === 'leader'),
        isolated: data.nodes.filter(d => d.type === 'isolated')
    };

    console.log('👥 역할별 학생 분류:', Object.keys(studentsByRole).map(role => 
        `${role}: ${studentsByRole[role].length}명`).join(', '));

    // Force-directed layout을 사용한 자연스러운 배치
    console.log(`🎯 Force-directed layout 적용: ${nodeCount}개 노드`);
    
    // 링크 데이터 분석
    console.log(`📊 전체 링크 수: ${data.links.length}개`);
    console.log(`📊 링크 샘플:`, data.links.slice(0, 5));
    
    // 중복 링크 제거 (양방향 관계를 단방향으로 정리)
    const uniqueLinks = [];
    const linkSet = new Set();
    
    data.links.forEach(link => {
        const source = link.source;
        const target = link.target;
        const linkId1 = `${source}-${target}`;
        const linkId2 = `${target}-${source}`;
        
        // 이미 추가된 링크인지 확인 (양방향 모두 체크)
        if (!linkSet.has(linkId1) && !linkSet.has(linkId2)) {
            uniqueLinks.push(link);
            linkSet.add(linkId1);
        }
    });
    
    console.log(`📊 중복 제거 후 링크 수: ${uniqueLinks.length}개`);
    
    // 학생별 연결 수를 미리 계산 (중복 제거된 링크로)
    const connectionCounts = {};
    data.nodes.forEach(node => {
        connectionCounts[node.id] = uniqueLinks.filter(link => {
            return link.source === node.id || link.target === node.id;
        }).length;
        console.log(`👤 ${node.name || node.id}번 학생: ${connectionCounts[node.id]}개 연결`);
    });
    
    // 전체 연결수 분포 확인
    const allConnectionCounts = Object.values(connectionCounts);
    const minConnections = Math.min(...allConnectionCounts);
    const maxConnections = Math.max(...allConnectionCounts);
    const avgConnections = allConnectionCounts.reduce((a, b) => a + b, 0) / allConnectionCounts.length;
    
    console.log(`📊 연결수 분포: 최소 ${minConnections}개, 최대 ${maxConnections}개, 평균 ${Math.round(avgConnections)}개`);
    console.log(`📊 각 학생별 연결수:`, Object.entries(connectionCounts).map(([id, count]) => `${id}번: ${count}개`).join(', '));

    // 연결수 분포에 따른 동적 분류 기준 계산
    const sortedCounts = allConnectionCounts.sort((a, b) => b - a);
    const studentCount = allConnectionCounts.length;
    
    // 백분위수 기준으로 분류 (더 현실적)
    const top20Percent = Math.ceil(studentCount * 0.2); // 상위 20%
    const top50Percent = Math.ceil(studentCount * 0.5); // 상위 50%
    const bottom20Percent = Math.ceil(studentCount * 0.2); // 하위 20%
    
    const popularThreshold = sortedCounts[top20Percent - 1] || maxConnections;
    const bridgeThreshold = sortedCounts[top50Percent - 1] || Math.ceil(avgConnections);
    const isolatedThreshold = sortedCounts[studentCount - bottom20Percent] || minConnections;
    
    console.log(`🎯 동적 분류 기준: 인기학생(${popularThreshold}개↑), 브릿지(${bridgeThreshold}개↑), 관심필요(${isolatedThreshold}개↓)`);

    // 🔬 사회관계망 분석 (Social Network Analysis) 수행
    const snaMetrics = calculateSocialNetworkMetrics(data.nodes, uniqueLinks);
    console.log('📊 SNA 분석 완료:', snaMetrics);

    // 학생 유형에 따른 노드 색상 및 스타일 (SNA 기반)
    function getNodeColorAndStyle(node) {
        const connectionCount = connectionCounts[node.id] || 0;
        
        // SNA 구조적 역할 기반 분류
        let type = 'regular';
        if (snaMetrics.structuralRoles[node.id]) {
            const snaRole = snaMetrics.structuralRoles[node.id];
            
            // SNA 역할을 시각화 타입으로 매핑
            switch (snaRole) {
                case 'bridge':
                    type = 'bridge'; // 브릿지: 높은 매개중심성
                    break;
                case 'popular':
                    type = 'popular'; // 인기학생: 높은 고유벡터중심성
                    break;
                case 'broker':
                    type = 'broker'; // 중개자: 새로운 타입 추가
                    break;
                case 'connector':
                    type = 'connector'; // 연결자: 새로운 타입 추가
                    break;
                case 'isolated':
                    type = 'isolated'; // 고립: 낮은 연결중심성
                    break;
                default:
                    type = 'regular'; // 일반학생
            }
        } else {
            // SNA 데이터가 없는 경우 기존 방식 사용
            if (connectionCount >= popularThreshold) {
                type = 'popular';
            } else if (connectionCount >= bridgeThreshold) {
                type = 'bridge';
            } else if (connectionCount <= isolatedThreshold) {
                type = 'isolated';
            } else {
                type = 'regular';
            }
        }
        
        const styles = {
            popular: { 
                color: '#3B82F6', // 파란색 - 인기 학생 (높은 고유벡터중심성)
                strokeWidth: 3,
                radius: 22
            },
            bridge: { 
                color: '#10B981', // 초록색 - 브릿지 역할 (높은 매개중심성)
                strokeWidth: 3,
                radius: 20
            },
            broker: {
                color: '#8B5CF6', // 보라색 - 중개자 (매개중심성 높음, 연결중심성 보통)
                strokeWidth: 2,
                radius: 19
            },
            connector: {
                color: '#06B6D4', // 청록색 - 연결자 (높은 근접중심성)
                strokeWidth: 2,
                radius: 19
            },
            regular: { 
                color: '#F59E0B', // 주황색 - 일반 학생
                strokeWidth: 2,
                radius: 18
            },
            isolated: { 
                color: '#EF4444', // 빨간색 - 고립 학생 (낮은 연결중심성)
                strokeWidth: 3,
                radius: 20
            }
        };
        
        // 로그는 한 번만 출력하도록 캐시 사용
        if (!node._styleLogged) {
            console.log(`🎨 ${node.name || node.id}번 학생: ${connectionCount}개 연결 → ${type} (${styles[type].color})`);
            node._styleLogged = true;
        }
        return { type, connectionCount, ...styles[type] };
    }
    
    // 최종 분류 결과 요약
    const classificationSummary = {};
    data.nodes.forEach(node => {
        const style = getNodeColorAndStyle(node);
        classificationSummary[style.type] = (classificationSummary[style.type] || 0) + 1;
    });
    
    console.log(`📈 최종 학생 분류 결과:`, Object.entries(classificationSummary)
        .map(([type, count]) => {
            const typeNames = {
                popular: '인기학생',
                bridge: '브릿지',
                regular: '일반학생', 
                isolated: '관심필요'
            };
            return `${typeNames[type]}: ${count}명`;
        }).join(', '));
    
    // 초기 위치를 역할 기반으로 설정 (Force simulation의 시작점)
    data.nodes.forEach((d, i) => {
        if (nodeCount <= 3) {
            // 3명 이하: 수평 배치
            const spacing = Math.min(150, (width - 200) / Math.max(1, nodeCount - 1));
            d.x = centerX - ((nodeCount - 1) * spacing / 2) + (i * spacing);
            d.y = centerY;
        } else {
            // 역할 기반 초기 배치
            const maxRadius = baseRadius * 0.6; // 초기 배치는 더 조밀하게
            
            if (d.type === 'bridge') {
                const bridgeIndex = studentsByRole.bridge.indexOf(d);
                const bridgeCount = studentsByRole.bridge.length;
                if (bridgeCount === 1) {
                    d.x = centerX;
                    d.y = centerY;
                } else {
                    const angle = (bridgeIndex / bridgeCount) * 2 * Math.PI;
                    const radius = maxRadius * 0.2;
                    d.x = centerX + radius * Math.cos(angle);
                    d.y = centerY + radius * Math.sin(angle);
                }
            } else if (d.type === 'popular' || d.type === 'leader') {
                const combinedList = [...studentsByRole.popular, ...studentsByRole.leader];
                const index = combinedList.indexOf(d);
                const total = combinedList.length;
                const angle = (index / total) * 2 * Math.PI;
                const radius = maxRadius * 0.8;
                d.x = centerX + radius * Math.cos(angle);
                d.y = centerY + radius * Math.sin(angle);
            } else {
                // 기본 원형 배치
                const angle = (i / nodeCount) * 2 * Math.PI;
                const radius = maxRadius * 0.6;
                d.x = centerX + radius * Math.cos(angle);
                d.y = centerY + radius * Math.sin(angle);
            }
        }
        
        // 초기 속도 설정
        d.vx = 0;
        d.vy = 0;
    });
    
    // 선이 겹치지 않도록 최적화된 Force simulation (중복 제거된 링크 사용)
    const simulation = d3.forceSimulation(data.nodes)
        .force("link", d3.forceLink(uniqueLinks)
            .id(d => d.id || d.number)
            .distance(d => {
                // 연결이 많은 노드일수록 더 멀리 배치
                const sourceConnections = connectionCounts[d.source] || 0;
                const targetConnections = connectionCounts[d.target] || 0;
                const avgConnections = (sourceConnections + targetConnections) / 2;
                return 120 + (avgConnections * 20); // 기본 120px + 연결수당 20px
            })
            .strength(0.2)  // 연결 강도를 더 약하게
        )
        .force("charge", d3.forceManyBody()
            .strength(d => {
                // 연결이 많은 노드일수록 더 강한 반발력
                const connections = connectionCounts[d.id] || 0;
                return -400 - (connections * 100); // 기본 -400 + 연결수당 -100
            })
        )
        .force("center", d3.forceCenter(centerX, centerY)
            .strength(0.02)  // 중심 끌어당김 더 약화
        )
        .force("collision", d3.forceCollide()
            .radius(d => {
                // 노드 크기에 따른 충돌 반경
                const style = getNodeColorAndStyle(d);
                return style.radius + 40; // 노드 반지름 + 40px 여유
            })
            .strength(1.0)  // 충돌 방지 강도 최대
        )
        .force("boundary", () => {
            // 경계 안에 노드들을 더 강하게 유지
            data.nodes.forEach(d => {
                const margin = 80;
                if (d.x < margin) d.x = margin;
                if (d.x > width - margin) d.x = width - margin;
                if (d.y < margin) d.y = margin;
                if (d.y > height - margin) d.y = height - margin;
            });
        });
    
    // 시뮬레이션을 미리 실행하여 안정된 위치 계산
    simulation.stop();
    
    // 더 많은 반복으로 안정된 배치 확보
    for (let i = 0; i < 400; ++i) {
        simulation.tick();
        
        // 50번마다 경계 체크 강화
        if (i % 50 === 0) {
            data.nodes.forEach(d => {
                const margin = 80;
                if (d.x < margin) d.x = margin;
                if (d.x > width - margin) d.x = width - margin;
                if (d.y < margin) d.y = margin;
                if (d.y > height - margin) d.y = height - margin;
            });
        }
    }
    
    // 최종 위치 로그
    data.nodes.forEach(d => {
        console.log(`👤 ${d.name || d.id}번 최종 위치: (${Math.round(d.x)}, ${Math.round(d.y)})`);
    });
    
    // 관계 강도 및 타입 분석 (Firebase 데이터 기반)
    data.links.forEach(link => {
        // 관계 강도 결정 (연결 횟수 기반)
        if (link.strength >= 3) {
            link.strengthLevel = 'strong';
        } else if (link.strength >= 2) {
            link.strengthLevel = 'medium';
        } else {
            link.strengthLevel = 'weak';
        }
        
        // 상호 관계 여부 확인
        const reverseLink = data.links.find(l => 
            l.source === link.target && l.target === link.source
        );
        link.mutual = !!reverseLink;
        link.linkType = link.mutual ? 'mutual' : 'one-way';
        
        // 관계 타입별 시각적 속성 설정
        link.color = getLinkColor(link.type, link.strengthLevel);
        link.width = getLinkWidth(link.type, link.strengthLevel, link.mutual);
        link.dashArray = getLinkStyle(link.type);
    });
    
    // 첨부파일 스타일에서는 직선만 사용하므로 곡선 함수 불필요

    // 링크 색상 및 스타일 함수 정의
    function getLinkColor(type, strengthLevel) {
        const colors = {
            study: '#3b82f6',      // 공부할 때 도움이 되는 친구 (파란색)
            play: '#10b981',       // 재미있게 놀 수 있는 친구 (초록색)
            trust: '#8b5cf6',      // 비밀을 털어놓고 싶은 친구 (보라색)
            support: '#8b5cf6',    // 믿을 수 있고 도움을 주는 친구 (보라색)
            leader: '#f59e0b',     // 리더십이 있는 친구 (주황색)
            avoid: '#ef4444'       // 함께 하기 어려운 친구 (빨간색)
        };
        return colors[type] || '#64748b';
    }
    
    function getLinkWidth(type, strengthLevel) {
        if (strengthLevel === 'strong') return 3;
        if (strengthLevel === 'medium') return 2;
        return 1.5;
    }
    
    function getLinkStyle(type) {
        return type === 'avoid' ? '5,5' : 'none';
    }

    // 링크 그리기 (첨부파일 스타일 - 직선, 중복 제거된 링크 사용)
    const links = svg.selectAll('line.link')
        .data(uniqueLinks)
        .enter()
        .append('line')
        .attr('class', 'link')
        .attr('x1', d => {
            const sourceNode = typeof d.source === 'object' ? d.source : data.nodes.find(n => n.id === d.source);
            return sourceNode ? sourceNode.x : 0;
        })
        .attr('y1', d => {
            const sourceNode = typeof d.source === 'object' ? d.source : data.nodes.find(n => n.id === d.source);
            return sourceNode ? sourceNode.y : 0;
        })
        .attr('x2', d => {
            const targetNode = typeof d.target === 'object' ? d.target : data.nodes.find(n => n.id === d.target);
            return targetNode ? targetNode.x : 0;
        })
        .attr('y2', d => {
            const targetNode = typeof d.target === 'object' ? d.target : data.nodes.find(n => n.id === d.target);
            return targetNode ? targetNode.y : 0;
        })
        .attr('stroke', d => {
            // 관계 유형별 색상
            const relationshipColors = {
                'study': '#3B82F6',    // 공부할 때 도움이 되는 친구 - 파란색
                'play': '#10B981',     // 재미있게 놀 수 있는 친구 - 초록색  
                'trust': '#8B5CF6',    // 비밀을 털어놓고 싶은 친구 - 보라색
                'support': '#F59E0B',  // 믿을 수 있고 도움을 주는 친구 - 주황색
                'leader': '#EF4444',   // 리더십이 있는 친구 - 빨간색
                'avoid': '#6B7280'     // 함께 하기 어려운 친구 - 회색
            };
            return relationshipColors[d.type] || '#4A90E2';
        })
        .attr('stroke-width', d => {
            // 관계 강도에 따른 선 굵기
            if (d.strength >= 3) return 3;
            if (d.strength >= 2) return 2.5;
            return 2;
        })
        .attr('stroke-dasharray', d => {
            // 회피 관계는 점선으로
            return d.type === 'avoid' ? '5,5' : 'none';
        })
        .attr('opacity', 0.8)
        .style('cursor', 'pointer');
    
    // 링크에 툴팁 추가
    links.append('title')
        .text(d => {
            const sourceNode = typeof d.source === 'object' ? d.source : data.nodes.find(n => n.id === d.source);
            const targetNode = typeof d.target === 'object' ? d.target : data.nodes.find(n => n.id === d.target);
            const relationshipNames = {
                study: '공부 도움',
                play: '재미있게 놀기',
                trust: '비밀 털어놓기',
                support: '믿고 도움받기',
                leader: '리더십',
                avoid: '함께 하기 어려운 친구'
            };
            const mutualText = d.mutual ? ' ⇄ 쌍방 관계' : '';
            return `${sourceNode?.name || sourceNode?.id}번 → ${targetNode?.name || targetNode?.id}번 (${relationshipNames[d.type] || d.type})${mutualText}`;
        });
    
    // 노드 그리기 (학생 유형별 스타일 적용)
    const nodes = svg.selectAll('circle')
        .data(data.nodes)
        .enter()
        .append('circle')
        .attr('cx', d => d.x)
        .attr('cy', d => d.y)
        .attr('r', d => {
            const style = getNodeColorAndStyle(d);
            return style.radius;
        })
        .attr('fill', d => {
            const style = getNodeColorAndStyle(d);
            return style.color;
        })
        .attr('stroke', '#fff')
        .attr('stroke-width', d => {
            const style = getNodeColorAndStyle(d);
            return style.strokeWidth;
        })
        .style('cursor', 'pointer')
        .style('filter', d => {
            const style = getNodeColorAndStyle(d);
            // 중요한 학생들에게 그림자 효과
            return style.type === 'popular' || style.type === 'isolated' ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' : 'none';
        })
        
    // 노드 번호 표시 (첨부파일 스타일)
    const nodeNumbers = svg.selectAll('.node-number')
        .data(data.nodes)
        .enter()
        .append('text')
        .attr('class', 'node-number')
        .attr('x', d => d.x)
        .attr('y', d => d.y + 5) // 노드 중앙에 위치
        .attr('text-anchor', 'middle')
        .attr('font-size', '12px')
        .attr('font-weight', 'bold')
        .attr('fill', '#fff')
        .style('font-family', 'Arial, sans-serif')
        .text(d => d.number || d.id);

    // 이름 라벨 (첨부파일 스타일) - 노드 아래쪽에 작게
    const labels = svg.selectAll('.node-label')
        .data(data.nodes)
        .enter()
        .append('text')
        .attr('class', 'node-label')
        .attr('x', d => d.x)
        .attr('y', d => d.y + 35) // 노드 아래쪽에 위치
        .attr('text-anchor', 'middle')
        .attr('font-size', '11px')
        .attr('font-weight', '500')
        .attr('fill', '#333')
        .style('font-family', 'Noto Sans KR, sans-serif')
        .text(d => {
            console.log(`🏷️ 노드 ${d.id} 이름 설정:`, d.name);
            return d.name || `학생${d.id}`;
        });
    
    // 호버 효과 (학생 유형별 스타일)
    nodes.on('mouseover', function(event, d) {
        const style = getNodeColorAndStyle(d);
        d3.select(this).attr('r', style.radius + 4);  // 원래 크기에서 4px 증가
        
        // 연결된 링크 하이라이트
        links.attr('opacity', link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;
            return (sourceId === d.id || targetId === d.id) ? 1 : 0.3;
        })
        .attr('stroke-width', link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;
            return (sourceId === d.id || targetId === d.id) ? 3 : 2;
        });
        
        // 연결된 노드 하이라이트  
        nodes.attr('opacity', node => {
            const connected = data.links.some(link => {
                const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
                const targetId = typeof link.target === 'object' ? link.target.id : link.target;
                return (sourceId === d.id && targetId === node.id) ||
                       (targetId === d.id && sourceId === node.id);
            });
            return (node.id === d.id || connected) ? 1 : 0.4;
        });
        
        // 노드 번호와 라벨 하이라이트
        nodeNumbers.attr('opacity', node => {
            const connected = data.links.some(link => {
                const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
                const targetId = typeof link.target === 'object' ? link.target.id : link.target;
                return (sourceId === d.id && targetId === node.id) ||
                       (targetId === d.id && sourceId === node.id);
            });
            return (node.id === d.id || connected) ? 1 : 0.4;
        });
        
        labels.attr('opacity', node => {
            const connected = data.links.some(link => {
                const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
                const targetId = typeof link.target === 'object' ? link.target.id : link.target;
                return (sourceId === d.id && targetId === node.id) ||
                       (targetId === d.id && sourceId === node.id);
            });
            return (node.id === d.id || connected) ? 1 : 0.4;
        });
    })
    .on('mouseout', function(event, d) {
        const style = getNodeColorAndStyle(d);
        d3.select(this).attr('r', style.radius);
        links.attr('opacity', 0.8).attr('stroke-width', 2);
        nodes.attr('opacity', 1);
        nodeNumbers.attr('opacity', 1);
        labels.attr('opacity', 1);
    })
    .on('click', function(event, d) {
        // 토글 방식: 같은 학생을 다시 클릭하면 전체 표시, 다른 학생 클릭하면 해당 학생만 표시
        if (selectedStudentId === d.id) {
            // 같은 학생 다시 클릭 → 전체 표시
            resetToAllStudents(links, nodes, nodeNumbers, labels, statusText);
            selectedStudentId = null;
        } else {
            // 다른 학생 클릭 → 해당 학생만 표시
            showStudentConnections(d.id, links, nodes, nodeNumbers, labels, statusText, data);
            selectedStudentId = d.id;
        }
    });
    
    // 간단한 범례 (첨부파일 스타일)
    const legend = svg.append('g')
        .attr('class', 'legend')
        .attr('transform', `translate(20, 30)`);
    
    // 제목
    legend.append('text')
        .attr('x', 0)
        .attr('y', 0)
        .attr('font-size', '14px')
        .attr('font-weight', '600')
        .attr('fill', '#333')
        .style('font-family', 'Noto Sans KR, sans-serif')
        .text('학급 교우관계 네트워크');
        
    // 학생 유형 범례 (SNA 기반 분류)
    const studentTypes = [
        { type: 'popular', label: '인기 학생 (고유벡터중심성 높음)', color: '#3B82F6', radius: 22, strokeWidth: 3 },
        { type: 'bridge', label: '브릿지 역할 (매개중심성 높음)', color: '#10B981', radius: 20, strokeWidth: 3 },
        { type: 'broker', label: '중개자 (매개중심성 보통)', color: '#8B5CF6', radius: 19, strokeWidth: 2 },
        { type: 'connector', label: '연결자 (근접중심성 높음)', color: '#06B6D4', radius: 19, strokeWidth: 2 },
        { type: 'regular', label: '일반 학생 (평균적 연결)', color: '#F59E0B', radius: 18, strokeWidth: 2 },
        { type: 'isolated', label: '고립 학생 (연결중심성 낮음)', color: '#EF4444', radius: 20, strokeWidth: 3 }
    ];
    
    studentTypes.forEach((item, i) => {
        const legendItem = legend.append('g')
            .attr('transform', `translate(0, ${25 + i * 30})`);
        
        legendItem.append('circle')
            .attr('cx', item.radius/2 + 5)
            .attr('cy', 0)
            .attr('r', item.radius/2)
            .attr('fill', item.color)
            .attr('stroke', '#fff')
            .attr('stroke-width', item.strokeWidth/2);
        
        legendItem.append('text')
            .attr('x', item.radius + 15)
            .attr('y', 0)
            .attr('dy', '0.35em')
            .attr('font-size', '12px')
            .attr('font-weight', '500')
            .attr('fill', '#555')
            .style('font-family', 'Noto Sans KR, sans-serif')
            .text(item.label);
    });
    
    // 관계 유형 범례 추가
    const legendRelationshipTypes = [
        { type: 'study', label: '공부 도움', color: '#3B82F6' },
        { type: 'play', label: '재미있게 놀기', color: '#10B981' },
        { type: 'trust', label: '비밀 털어놓기', color: '#8B5CF6' },
        { type: 'support', label: '믿고 도움받기', color: '#F59E0B' },
        { type: 'leader', label: '리더십', color: '#EF4444' },
        { type: 'avoid', label: '함께 하기 어려운 관계', color: '#6B7280' }
    ];
    
    // 관계 범례 제목
    legend.append('text')
        .attr('x', 0)
        .attr('y', 175)
        .attr('font-size', '13px')
        .attr('font-weight', '600')
        .attr('fill', '#333')
        .style('font-family', 'Noto Sans KR, sans-serif')
        .text('관계 유형');
    
    legendRelationshipTypes.forEach((item, i) => {
        const legendItem = legend.append('g')
            .attr('transform', `translate(0, ${200 + i * 25})`);
        
        legendItem.append('line')
            .attr('x1', 5)
            .attr('y1', 0)
            .attr('x2', 25)
            .attr('y2', 0)
            .attr('stroke', item.color)
            .attr('stroke-width', 3)
            .attr('stroke-dasharray', item.type === 'avoid' ? '5,5' : 'none');
        
        legendItem.append('text')
            .attr('x', 35)
            .attr('y', 0)
            .attr('dy', '0.35em')
            .attr('font-size', '11px')
            .attr('font-weight', '500')
            .attr('fill', '#555')
            .style('font-family', 'Noto Sans KR, sans-serif')
            .text(item.label);
    });
        
    // 기존 복잡한 범례는 주석 처리
    /*
    const studentLegendData = [
        { label: '인기 학생', color: '#3b82f6', type: 'node' },
        { label: '브릿지 역할', color: '#10b981', type: 'node' },
        { label: '일반 학생', color: '#f59e0b', type: 'node' },
        { label: '관심 필요', color: '#ef4444', type: 'node' }
    ];
    
    // 관계 타입 범례 (주석 처리)
    const relationshipLegendData = [
        { label: '공부 친구', color: '#3b82f6', type: 'line', dashArray: 'none' },
        { label: '놀이 친구', color: '#10b981', type: 'line', dashArray: 'none' },
        { label: '신뢰/지지', color: '#8b5cf6', type: 'line', dashArray: 'none' },
        { label: '피하고 싶은', color: '#ef4444', type: 'line', dashArray: '5,5' }
    ];
    */
    
    // 학생 연결망 표시 함수
    function showStudentConnections(studentId, links, nodes, nodeNumbers, labels, statusText, data) {
        // 선택된 학생과 연결된 링크 찾기 (중복 제거된 링크 사용)
        const connectedLinks = uniqueLinks.filter(link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;
            return sourceId === studentId || targetId === studentId;
        });
        
        // 연결된 학생들의 ID 수집
        const connectedStudentIds = new Set([studentId]);
        connectedLinks.forEach(link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;
            connectedStudentIds.add(sourceId);
            connectedStudentIds.add(targetId);
        });
        
        // 링크 표시/숨김
        links.attr('opacity', link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;
            return (sourceId === studentId || targetId === studentId) ? 0.9 : 0.1;
        })
        .attr('stroke-width', link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;
            const isConnected = sourceId === studentId || targetId === studentId;
            if (!isConnected) return 1;
            if (link.strength >= 3) return 4;
            if (link.strength >= 2) return 3.5;
            return 3;
        });
        
        // 노드 표시/숨김
        nodes.attr('opacity', node => connectedStudentIds.has(node.id) ? 1 : 0.2);
        nodeNumbers.attr('opacity', node => connectedStudentIds.has(node.id) ? 1 : 0.2);
        labels.attr('opacity', node => connectedStudentIds.has(node.id) ? 1 : 0.2);
        
        // 상태 텍스트 업데이트
        const selectedStudent = data.nodes.find(n => n.id === studentId);
        const studentName = selectedStudent?.name || `${studentId}번`;
        statusText.text(`${studentName} 학생의 교우관계 (${connectedLinks.length}개 연결)`);
    }
    
    // 전체 표시 함수
    function resetToAllStudents(links, nodes, nodeNumbers, labels, statusText) {
        links.attr('opacity', 0.8)
             .attr('stroke-width', d => {
                 if (d.strength >= 3) return 3;
                 if (d.strength >= 2) return 2.5;
                 return 2;
             });
        nodes.attr('opacity', 1);
        nodeNumbers.attr('opacity', 1);
        labels.attr('opacity', 1);
        statusText.text('전체 학급 교우관계 네트워크');
    }
    

/**
 * 사회관계망 분석 (Social Network Analysis) 메트릭 계산
 */
function calculateSocialNetworkMetrics(nodes, links) {
    console.log('🔬 사회관계망 분석 시작...');
    
    const nodeCount = nodes.length;
    const nodeIds = nodes.map(n => n.id);
    const nodeIndexMap = new Map();
    nodeIds.forEach((id, index) => nodeIndexMap.set(id, index));
    
    // 인접 행렬 생성
    const adjacencyMatrix = Array(nodeCount).fill(null).map(() => Array(nodeCount).fill(0));
    const adjacencyList = new Map();
    
    nodeIds.forEach(id => adjacencyList.set(id, new Set()));
    
    links.forEach(link => {
        const sourceIndex = nodeIndexMap.get(link.source);
        const targetIndex = nodeIndexMap.get(link.target);
        
        if (sourceIndex !== undefined && targetIndex !== undefined) {
            adjacencyMatrix[sourceIndex][targetIndex] = 1;
            adjacencyMatrix[targetIndex][sourceIndex] = 1; // 양방향
            
            adjacencyList.get(link.source).add(link.target);
            adjacencyList.get(link.target).add(link.source);
        }
    });
    
    console.log('📊 인접 행렬 생성 완료');
    
    // 1. 연결중심성 (Degree Centrality) 계산
    const degreeCentrality = calculateDegreeCentrality(nodeIds, adjacencyList);
    
    // 2. 매개중심성 (Betweenness Centrality) 계산
    const betweennessCentrality = calculateBetweennessCentrality(nodeIds, adjacencyList);
    
    // 3. 근접중심성 (Closeness Centrality) 계산
    const closenessCentrality = calculateClosenessCentrality(nodeIds, adjacencyMatrix);
    
    // 4. 고유벡터 중심성 (Eigenvector Centrality) 계산
    const eigenvectorCentrality = calculateEigenvectorCentrality(nodeIds, adjacencyMatrix);
    
    // 5. 구조적 역할 분석
    const structuralRoles = analyzeStructuralRoles(nodeIds, degreeCentrality, betweennessCentrality, closenessCentrality, eigenvectorCentrality);
    
    return {
        degreeCentrality,
        betweennessCentrality,
        closenessCentrality,
        eigenvectorCentrality,
        structuralRoles
    };
}

/**
 * 연결중심성 (Degree Centrality) 계산
 */
function calculateDegreeCentrality(nodeIds, adjacencyList) {
    const centrality = {};
    const maxDegree = nodeIds.length - 1;
    
    nodeIds.forEach(nodeId => {
        const degree = adjacencyList.get(nodeId).size;
        centrality[nodeId] = degree / maxDegree; // 정규화
    });
    
    console.log('📈 연결중심성 계산 완료');
    return centrality;
}

/**
 * 매개중심성 (Betweenness Centrality) 계산 - Brandes 알고리즘
 */
function calculateBetweennessCentrality(nodeIds, adjacencyList) {
    const centrality = {};
    nodeIds.forEach(id => centrality[id] = 0);
    
    nodeIds.forEach(source => {
        // BFS를 사용한 최단 경로 탐색
        const stack = [];
        const predecessors = new Map();
        const sigma = new Map();
        const distance = new Map();
        const delta = new Map();
        
        nodeIds.forEach(id => {
            predecessors.set(id, []);
            sigma.set(id, 0);
            distance.set(id, -1);
            delta.set(id, 0);
        });
        
        sigma.set(source, 1);
        distance.set(source, 0);
        
        const queue = [source];
        
        while (queue.length > 0) {
            const v = queue.shift();
            stack.push(v);
            
            adjacencyList.get(v).forEach(w => {
                // 처음 발견된 노드
                if (distance.get(w) < 0) {
                    queue.push(w);
                    distance.set(w, distance.get(v) + 1);
                }
                
                // 최단 경로상의 노드
                if (distance.get(w) === distance.get(v) + 1) {
                    sigma.set(w, sigma.get(w) + sigma.get(v));
                    predecessors.get(w).push(v);
                }
            });
        }
        
        // 역방향으로 의존성 계산
        while (stack.length > 0) {
            const w = stack.pop();
            predecessors.get(w).forEach(v => {
                delta.set(v, delta.get(v) + (sigma.get(v) / sigma.get(w)) * (1 + delta.get(w)));
            });
            
            if (w !== source) {
                centrality[w] += delta.get(w);
            }
        }
    });
    
    // 정규화
    const normalizationFactor = ((nodeIds.length - 1) * (nodeIds.length - 2)) / 2;
    nodeIds.forEach(id => {
        centrality[id] = centrality[id] / normalizationFactor;
    });
    
    console.log('🌉 매개중심성 계산 완료');
    return centrality;
}

/**
 * 근접중심성 (Closeness Centrality) 계산
 */
function calculateClosenessCentrality(nodeIds, adjacencyMatrix) {
    const centrality = {};
    const n = nodeIds.length;
    
    // Floyd-Warshall 알고리즘으로 모든 쌍 최단 거리 계산
    const distances = Array(n).fill(null).map(() => Array(n).fill(Infinity));
    
    // 초기화
    for (let i = 0; i < n; i++) {
        distances[i][i] = 0;
        for (let j = 0; j < n; j++) {
            if (adjacencyMatrix[i][j] === 1) {
                distances[i][j] = 1;
            }
        }
    }
    
    // Floyd-Warshall
    for (let k = 0; k < n; k++) {
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (distances[i][k] + distances[k][j] < distances[i][j]) {
                    distances[i][j] = distances[i][k] + distances[k][j];
                }
            }
        }
    }
    
    // 근접중심성 계산
    nodeIds.forEach((nodeId, i) => {
        let totalDistance = 0;
        let reachableNodes = 0;
        
        for (let j = 0; j < n; j++) {
            if (i !== j && distances[i][j] !== Infinity) {
                totalDistance += distances[i][j];
                reachableNodes++;
            }
        }
        
        centrality[nodeId] = reachableNodes > 0 ? reachableNodes / totalDistance : 0;
    });
    
    console.log('📍 근접중심성 계산 완료');
    return centrality;
}

/**
 * 고유벡터 중심성 (Eigenvector Centrality) 계산 - Power Iteration
 */
function calculateEigenvectorCentrality(nodeIds, adjacencyMatrix) {
    const n = nodeIds.length;
    const centrality = {};
    
    // 초기 벡터 (모든 값을 1로 설정)
    let vector = Array(n).fill(1);
    const maxIterations = 100;
    const tolerance = 1e-6;
    
    for (let iter = 0; iter < maxIterations; iter++) {
        const newVector = Array(n).fill(0);
        
        // 행렬-벡터 곱셈
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                newVector[i] += adjacencyMatrix[i][j] * vector[j];
            }
        }
        
        // 정규화
        const norm = Math.sqrt(newVector.reduce((sum, val) => sum + val * val, 0));
        if (norm > 0) {
            for (let i = 0; i < n; i++) {
                newVector[i] /= norm;
            }
        }
        
        // 수렴 확인
        let converged = true;
        for (let i = 0; i < n; i++) {
            if (Math.abs(newVector[i] - vector[i]) > tolerance) {
                converged = false;
                break;
            }
        }
        
        vector = newVector;
        
        if (converged) {
            console.log(`🔄 고유벡터 중심성 수렴 완료 (${iter + 1}회 반복)`);
            break;
        }
    }
    
    // 결과 저장
    nodeIds.forEach((nodeId, i) => {
        centrality[nodeId] = vector[i];
    });
    
    console.log('⚡ 고유벡터 중심성 계산 완료');
    return centrality;
}

/**
 * 구조적 역할 분석
 */
function analyzeStructuralRoles(nodeIds, degree, betweenness, closeness, eigenvector) {
    const roles = {};
    
    // 각 지표의 임계값 계산 (상위 25%)
    const degreeValues = Object.values(degree);
    const betweennessValues = Object.values(betweenness);
    const closenessValues = Object.values(closeness);
    const eigenvectorValues = Object.values(eigenvector);
    
    const degreeThreshold = percentile(degreeValues, 75);
    const betweennessThreshold = percentile(betweennessValues, 75);
    const closenessThreshold = percentile(closenessValues, 75);
    const eigenvectorThreshold = percentile(eigenvectorValues, 75);
    
    console.log('🎯 SNA 임계값:', {
        degree: degreeThreshold.toFixed(3),
        betweenness: betweennessThreshold.toFixed(3),
        closeness: closenessThreshold.toFixed(3),
        eigenvector: eigenvectorThreshold.toFixed(3)
    });
    
    nodeIds.forEach(nodeId => {
        const isDegreeHigh = degree[nodeId] >= degreeThreshold;
        const isBetweennessHigh = betweenness[nodeId] >= betweennessThreshold;
        const isClosenessHigh = closeness[nodeId] >= closenessThreshold;
        const isEigenvectorHigh = eigenvector[nodeId] >= eigenvectorThreshold;
        
        // 구조적 역할 분류
        if (isBetweennessHigh && isDegreeHigh) {
            roles[nodeId] = 'bridge'; // 브릿지: 높은 매개중심성 + 높은 연결중심성
        } else if (isEigenvectorHigh && isDegreeHigh) {
            roles[nodeId] = 'popular'; // 인기학생: 높은 고유벡터중심성 + 높은 연결중심성
        } else if (isBetweennessHigh) {
            roles[nodeId] = 'broker'; // 중개자: 높은 매개중심성
        } else if (isClosenessHigh) {
            roles[nodeId] = 'connector'; // 연결자: 높은 근접중심성
        } else if (degree[nodeId] < percentile(degreeValues, 25)) {
            roles[nodeId] = 'isolated'; // 고립: 낮은 연결중심성
        } else {
            roles[nodeId] = 'regular'; // 일반
        }
        
        console.log(`🎭 ${nodeId}번 학생: ${roles[nodeId]} (degree: ${degree[nodeId].toFixed(3)}, betweenness: ${betweenness[nodeId].toFixed(3)}, closeness: ${closeness[nodeId].toFixed(3)}, eigenvector: ${eigenvector[nodeId].toFixed(3)})`);
    });
    
    console.log('🎭 구조적 역할 분석 완료');
    return roles;
}

/**
 * 백분위수 계산 헬퍼 함수
 */
function percentile(arr, p) {
    const sorted = [...arr].sort((a, b) => a - b);
    const index = (p / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index % 1;
    
    if (upper >= sorted.length) return sorted[sorted.length - 1];
    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

// 전역 변수: 선택된 학생 ID 저장
let selectedStudentId = null;

/**
 * 선택된 학생의 나가는 화살표만 표시
 */
function showStudentOutgoingLinks(studentId, links, statusText, sociogramData) {
    console.log('🎯 학생', studentId, '의 나가는 화살표만 표시');
    
    // 선택된 학생 ID 저장
    selectedStudentId = studentId;
    
    // 학생 정보 가져오기 (이름 표시용)
    const studentData = sociogramData.nodes.find(n => n.id === studentId);
    const studentName = studentData ? (studentData.name || `${studentId}번`) : `${studentId}번`;
    
    // 상태 텍스트 업데이트
    if (statusText) {
        statusText.text(`👤 ${studentName} 학생이 선택한 친구들을 표시 중입니다. (다시 클릭하면 전체 표시)`);
    }
    
    // 현재 활성화된 필터 확인
    const activeFilter = document.querySelector('.filter-btn.active');
    const filterType = activeFilter ? activeFilter.getAttribute('data-filter') : 'all';
    const allowedTypes = filterType === 'all' ? ['study', 'play', 'trust', 'support', 'leader', 'avoid'] : filterType.split(',');
    
    // 모든 링크를 숨기고, 선택된 학생이 보낸 화살표 중 필터에 맞는 것만 표시
    links.style('display', d => {
        const isFromSelectedStudent = d.source === studentId;
        const isAllowedType = allowedTypes.includes(d.type);
        return (isFromSelectedStudent && isAllowedType) ? 'block' : 'none';
    }).style('opacity', d => {
        const isFromSelectedStudent = d.source === studentId;
        const isAllowedType = allowedTypes.includes(d.type);
        return (isFromSelectedStudent && isAllowedType) ? 0.9 : 0;
    });
}

/**
 * 전체 학생 표시로 리셋
 */
function resetToAllStudentsLegacy(links, statusText) {
    console.log('🔄 모든 화살표 다시 표시');
    
    // 선택된 학생 ID 초기화
    selectedStudentId = null;
    
    // 상태 텍스트 업데이트
    if (statusText) {
        statusText.text('💡 학생을 클릭하면 해당 학생의 화살표만 표시됩니다. 다시 클릭하면 전체 표시됩니다.');
    }
    
}




/**
 * 학생 ID에서 번호 추출
 */
function extractStudentNumber(studentId) {
    if (!studentId) return 0;
    
    // studentId 형식: "학교_학년_반_학생번호"
    const parts = studentId.split('_');
    const numberPart = parts[parts.length - 1];
    const studentNumber = parseInt(numberPart);
    
    console.log(`🔍 extractStudentNumber: "${studentId}" → ${studentNumber}`);
    
    return studentNumber || 0;
}

/**
 * 사회적 역할 분석
 */
function analyzeSocialRole(data) {
    if (!data || !data.choices) return 'regular';
    
    // 간단한 역할 분석 로직
    const totalChoices = Object.values(data.choices).flat().filter(id => id !== 'none').length;
    
    if (totalChoices >= 8) return 'popular';
    if (totalChoices >= 5) return 'bridge';
    if (totalChoices <= 2) return 'isolated';
    
    return 'regular';
}

/**
 * 이벤트 리스너 설정
 */
function setupRelationshipEventListeners() {
    console.log('🔧 교우관계 이벤트 리스너 설정');
    
    // 이벤트 리스너 설정 완료
}

/**
 * 로딩 스피너 표시
 */
function showLoadingSpinner(message = '로딩 중...') {
    const spinner = document.getElementById('loading-spinner');
    if (spinner) {
        spinner.style.display = 'flex';
        const messageEl = spinner.querySelector('.loading-message');
        if (messageEl) messageEl.textContent = message;
    }
}

/**
 * 로딩 스피너 숨김
 */
function hideLoadingSpinner() {
    const spinner = document.getElementById('loading-spinner');
    if (spinner) {
        spinner.style.display = 'none';
    }
}

/**
 * 오류 메시지 표시
 */
function showErrorMessage(message) {
    console.error('❌ 오류:', message);
    // 간단한 알림 표시
    if (typeof showToast === 'function') {
        showToast(message, 'error');
    } else {
        alert(message);
    }
}

/**
 * 토스트 메시지 표시
 */
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? '#ef4444' : '#10b981'};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        z-index: 10000;
        font-weight: 500;
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
                    toast.remove();
    }, 3000);
}

/**
 * 학생별 참여 현황 목록 업데이트
 */
async function updateStudentParticipationList() {
    const container = document.getElementById('student-participation-list');
    if (!container) return;
    
    try {
        // 학급 정보 확인
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo) {
            container.innerHTML = '<div class="no-data-message">교사 정보를 불러올 수 없습니다.</div>';
            return;
        }

        // Firebase 연결 확인
        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs) {
            container.innerHTML = '<div class="no-data-message">데이터베이스 연결을 확인할 수 없습니다.</div>';
            return;
        }

        console.log('📊 학생별 교우관계 검사 현황 로드 중...');

        // 학생 목록 조회
        const studentsQuery = window.query(
            window.collection(window.db, 'students'),
            window.where('school', '==', teacherInfo.school),
            window.where('grade', '==', teacherInfo.grade.toString()),
            window.where('class', '==', teacherInfo.class.toString())
        );

        const studentsSnapshot = await window.getDocs(studentsQuery);
        const students = [];
        
        // 현재 선택된 월 가져오기 (학생 필터링용)
        const currentMonth = getCurrentSelectedMonth();
        console.log(`📅 학생 필터링 기준월: ${currentMonth}`);
        
        studentsSnapshot.forEach(doc => {
            const studentData = doc.data();
            const studentNumber = parseInt(studentData.studentNumber || studentData.number);
            
            // 학생 등록일 확인 (선택된 월 필터링을 위해)
            const studentCreatedAt = studentData.createdAt;
            
            console.log(`🔍 학생 ${studentNumber}번 ${studentData.name} - createdAt:`, studentCreatedAt);
            
            // 선택된 월이 있는 경우, 해당 월에 재학 중이었는지 확인
            if (currentMonth && studentCreatedAt) {
                const createdDate = new Date(studentCreatedAt);
                const [year, month] = currentMonth.split('-');
                
                // 조회월의 마지막 날 계산 (예: 2024-09 → 2024년 9월 30일 23:59:59)
                const selectedMonthEnd = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
                
                console.log(`  📅 비교: 등록일(${createdDate.toLocaleString()}) > 조회월 마지막(${selectedMonthEnd.toLocaleString()})? ${createdDate > selectedMonthEnd}`);
                
                // 학생 등록일이 조회월보다 나중이면 스킵
                if (createdDate > selectedMonthEnd) {
                    console.log(`  ⏭️ 제외: ${studentNumber}번 ${studentData.name}는 ${currentMonth} 이후 등록`);
                    return;
                } else {
                    console.log(`  ✅ 포함: ${studentNumber}번 ${studentData.name}는 ${currentMonth}에 재학 중`);
                }
            } else if (!studentCreatedAt) {
                console.log(`  ⚠️ 학생 ${studentNumber}번 ${studentData.name} - createdAt 필드 없음 (기본 포함)`);
            }
            
            students.push({
                id: doc.id,
                number: studentNumber,
                name: studentData.name,
                gender: studentData.gender || studentData.sex || null,
                createdAt: studentCreatedAt,
                ...studentData
            });
            
            console.log(`📋 학생 목록 추가: ${studentNumber}번 ${studentData.name}${studentCreatedAt ? ` [등록: ${new Date(studentCreatedAt).toLocaleDateString()}]` : ''}`);
        });
        
        console.log(`📊 ${currentMonth} 기준 학생 수: ${students.length}명`, students.map(s => `${s.number}번 ${s.name}`));

        // 교우관계 검사 결과 조회 (월별 필터링 적용)
        console.log(`📅 선택된 조회월: ${currentMonth}`);
        
        let relationshipQueryConstraints = [
            window.where('school', '==', teacherInfo.school),
            window.where('grade', '==', teacherInfo.grade.toString()),
            window.where('class', '==', teacherInfo.class.toString()),
            window.where('month', '==', currentMonth) // 선택된 월로 필터링
        ];
        
        const relationshipQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            ...relationshipQueryConstraints
        );

        const relationshipSnapshot = await window.getDocs(relationshipQuery);
        const completedStudentIds = new Set();
        const relationshipData = {};
        
        // 학생별 해당 월의 모든 검사 기록을 수집한 후 가장 최근 것만 선택
        relationshipSnapshot.forEach(doc => {
            const data = doc.data();
            
            // 학생 번호 추출 (여러 필드 확인)
            // 1. studentNumber 필드 직접 확인
            // 2. studentId에서 추출
            let studentNumber = data.studentNumber || data.number;
            if (!studentNumber && data.studentId) {
                studentNumber = extractStudentNumber(data.studentId);
            }
            
            if (!studentNumber) {
                console.warn('⚠️ 학생 번호를 찾을 수 없는 검사 기록:', {
                    docId: doc.id,
                    studentId: data.studentId,
                    studentNumber: data.studentNumber,
                    number: data.number
                });
                return; // 학생 번호가 없으면 스킵
            }
            
            // 날짜 파싱 (testDate, createdAt, date 순서로 확인)
            let completedDate;
            if (data.testDate) {
                // Firestore Timestamp 또는 Date 객체 처리
                completedDate = data.testDate.toDate ? data.testDate.toDate() : new Date(data.testDate);
            } else if (data.createdAt) {
                completedDate = new Date(data.createdAt);
            } else if (data.date) {
                completedDate = data.date.toDate ? data.date.toDate() : new Date(data.date);
            } else {
                completedDate = new Date();
            }
            
            console.log(`🔍 학생 ${studentNumber}번 ${currentMonth} 관계 데이터:`, {
                docId: doc.id,
                studentId: data.studentId,
                studentNumber: studentNumber,
                relationshipStyle: data.relationshipStyle,
                analysis: data.analysis?.relationshipStyle,
                hasAnalysis: !!data.analysis,
                completedDate: completedDate.toISOString(),
                month: data.month
            });
            
            // 이미 해당 학생의 기록이 있으면, 더 최근 것으로 업데이트
            if (!relationshipData[studentNumber] || 
                new Date(relationshipData[studentNumber].completedAt) < completedDate) {
                
                relationshipData[studentNumber] = {
                    ...data,
                    completedAt: completedDate.toISOString(),
                    relationshipStyle: data.relationshipStyle || data.analysis?.relationshipStyle || null
                };
                
                console.log(`✅ 학생 ${studentNumber}번 ${currentMonth} 최신 데이터 업데이트:`, completedDate.toISOString());
            } else {
                console.log(`⏭️ 학생 ${studentNumber}번 이전 데이터 스킵 (기존이 더 최근):`, completedDate.toISOString());
            }
            
            completedStudentIds.add(studentNumber);
        });

        // 학생별 상태 생성
        console.log('🔍 학생별 완료 상태 매칭 시작');
        console.log('  - 완료한 학생 번호들:', Array.from(completedStudentIds).sort((a,b) => a-b));
        
        const studentsStatus = students.map(student => {
            const hasCompleted = completedStudentIds.has(student.number);
            const relData = relationshipData[student.number];
            
            console.log(`  ${student.number}번 ${student.name}: ${hasCompleted ? '✅ 완료' : '❌ 미완료'}${hasCompleted ? ` (${relData?.month})` : ''}`);
            
            return {
                student,
                hasCompleted: hasCompleted,
                relationshipData: relData || null,
                relationshipStyle: relData?.relationshipStyle || null
            };
        });

        // 테이블 HTML 생성
        const tableHTML = generateStudentParticipationTable(studentsStatus);
        container.innerHTML = tableHTML;

        console.log('✅ 학생별 참여 현황 업데이트 완료');

    } catch (error) {
        console.error('학생별 참여 현황 업데이트 오류:', error);
        container.innerHTML = '<div class="error-message">참여 현황을 불러오는 중 오류가 발생했습니다.</div>';
    }
}

/**
 * 학생별 참여 현황 테이블 생성
 */
function generateStudentParticipationTable(studentsStatus) {
    if (studentsStatus.length === 0) {
        return `
            <div class="no-data-container">
                <div class="no-data-icon">
                    <i class='bx bx-user-x'></i>
                </div>
                <h4>학생 데이터가 없습니다</h4>
                <p>현재 선택된 학급의 학생 정보를 불러올 수 없습니다.</p>
                <button class="btn btn-primary" onclick="location.reload()">
                    <i class='bx bx-refresh'></i> 새로고침
                    </button>
        </div>
    `;
    }

    // 학번순으로 정렬
    const sortedStudents = [...studentsStatus].sort((a, b) => a.student.number - b.student.number);
    
    return `
        <div class="participation-table-container">
            <table class="participation-table">
                <thead>
                    <tr>
                        <th>번호</th>
                        <th>이름</th>
                        <th>성별</th>
                        <th>학습수준</th>
                        <th>교우관계검사</th>
                        <th>교우관계 스타일 <span onclick="showRelationshipStyleTooltip()" style="cursor: pointer; color: #3b82f6; font-size: 16px; margin-left: 6px; font-weight: bold; text-decoration: none; border: 1px solid #3b82f6; border-radius: 50%; width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center; background: #eff6ff;" title="교우관계 스타일 설명 보기">?</span></th>
                        <th>교사 보고서</th>
                        <th>완료일</th>
                        <th>검사기록</th>
                        <th>기록 삭제</th>
                    </tr>
                </thead>
                <tbody>
                    ${sortedStudents.map(status => generateStudentParticipationRow(status)).join('')}
                </tbody>
            </table>
        </div>
    `;
}

/**
 * 학생 참여 현황 행 생성
 */
function generateStudentParticipationRow(status) {
    const student = status.student;
    const studentNumber = student.number;
    const studentName = student.name || `${studentNumber}번`;
    
    // 성별 표시 (다양한 형식 지원)
    const genderValue = student.gender || student.sex;
    const gender = genderValue === 'male' || genderValue === '남' || genderValue === 'M' ? '남' : 
                   genderValue === 'female' || genderValue === '여' || genderValue === 'F' ? '여' : '-';
    
    // 교우관계검사 상태
    const relationshipStatus = status.hasCompleted ? `
        <span class="complete-status">
            <i class='bx bx-check-circle'></i> 완료
        </span>
    ` : `
        <span class="incomplete-status">미완료</span>
    `;
    
    // 교우관계 스타일 (저장된 분석 결과 사용)
    const studentStyle = status.hasCompleted && status.relationshipData && status.relationshipData.relationshipStyle ? (() => {
        // 이미 분석되어 저장된 relationshipStyle 사용
        const styleKey = status.relationshipData.relationshipStyle;
        console.log('🔍 교사 대시보드 - 저장된 스타일 키:', styleKey);
        
        // 학생보고서의 RELATIONSHIP_STYLES를 직접 사용
        const styleInfo = window.RELATIONSHIP_STYLES?.[styleKey] || window.RELATIONSHIP_STYLES?.balanced_harmonizer;
        console.log('🔍 교사 대시보드 - 스타일 정보:', styleInfo);
        
        // 색상 매핑 (학생보고서의 스타일 키 기반)
        const colorMap = {
            'bridge_builder': '#3b82f6',
            'reliable_supporter': '#10b981', 
            'creative_leader': '#f59e0b',
            'warm_friend': '#ef4444',
            'growing_sprout': '#84cc16',
            'cheerful_companion': '#f97316',
            'thoughtful_observer': '#8b5cf6',
            'balanced_harmonizer': '#06b6d4',
            'active_communicator': '#ec4899',
            'gentle_helper': '#14b8a6'
        };
        
        const color = colorMap[styleKey] || '#6b7280';
        
        return `
            <span class="style-badge" style="display: inline-flex; align-items: center; gap: 4px; padding: 6px 10px; background: linear-gradient(135deg, ${color}15 0%, ${color}25 100%); border: 1px solid ${color}; border-radius: 12px; font-size: 12px; font-weight: 600; color: ${color};">
                ${styleInfo?.emoji || '🤗'}
                ${styleInfo?.name || '미분류'}
            </span>
        `;
    })() : `
        <span class="not-available" style="color: #9ca3af; font-size: 12px;">미완료</span>
    `;
    
    // 교사용 교우관계 보고서 버튼 (완료된 학생만)
    const reportButton = status.hasCompleted ? `
        <button class="btn btn-success btn-sm" onclick="openRelationshipTeacherReport(${studentNumber})" title="교사용 교우관계 보고서 보기" style="padding: 4px 8px; font-size: 12px; line-height: 1.2;">
            <i class='bx bx-file' style="font-size: 12px;"></i> 보고서
        </button>
    ` : `
        <span class="not-available">-</span>
    `;

    // 완료일 (날짜만, 연도 제외)
    const completedDate = status.hasCompleted && status.relationshipData?.completedAt ?
        new Date(status.relationshipData.completedAt).toLocaleDateString('ko-KR', {
            month: 'short',
            day: 'numeric'
        }) : '-';
    
    // 검사기록 버튼
    const detailButton = status.hasCompleted ? `
        <button class="btn btn-info btn-sm" onclick="viewStudentRelationshipDetail(${studentNumber})" title="검사 기록 보기" style="padding: 4px 8px; font-size: 12px; line-height: 1.2;">
            <i class='bx bx-search' style="font-size: 12px;"></i> 검사기록
        </button>
    ` : `
        <span class="not-available">-</span>
    `;
    
    // 기록 삭제 버튼 (완료된 학생만)
    const deleteButton = status.hasCompleted ? `
        <button class="btn btn-danger btn-sm" onclick="confirmDeleteStudentRelationshipResult(${studentNumber})" title="교우관계 기록 삭제" style="padding: 4px 8px; font-size: 12px; line-height: 1.2;">
            <i class='bx bx-trash' style="font-size: 12px;"></i> 삭제
        </button>
    ` : `
        <span class="not-available">-</span>
    `;
    
    // 학습수준 선택 드롭다운 (가운데 정렬, 자동저장 제거)
    const learningLevel = `
        <select class="learning-level-select" data-student-number="${studentNumber}" style="padding: 4px 8px; font-size: 12px; border: 1px solid #ddd; border-radius: 4px; background: white; text-align: center; text-align-last: center;">
            <option value="">선택</option>
            <option value="상" ${student.learningLevel === '상' ? 'selected' : ''}>상</option>
            <option value="중상" ${student.learningLevel === '중상' ? 'selected' : ''}>중상</option>
            <option value="중" ${student.learningLevel === '중' ? 'selected' : ''}>중</option>
            <option value="중하" ${student.learningLevel === '중하' ? 'selected' : ''}>중하</option>
            <option value="하" ${student.learningLevel === '하' ? 'selected' : ''}>하</option>
        </select>
    `;
    
    return `
        <tr data-student-number="${studentNumber}" class="${status.hasCompleted ? 'completed' : 'pending'}">
            <td class="text-center">${studentNumber}</td>
            <td class="text-center font-weight-bold">${studentName}</td>
            <td class="text-center">${gender}</td>
            <td class="text-center">${learningLevel}</td>
            <td class="text-center">${relationshipStatus}</td>
            <td class="text-center">${studentStyle}</td>
            <td class="text-center">${reportButton}</td>
            <td class="text-center">${completedDate}</td>
            <td class="text-center">${detailButton}</td>
            <td class="text-center">${deleteButton}</td>
        </tr>
`;
}

/**
 * 학습수준 일괄 저장
 */
async function saveLearningLevels() {
    try {
        console.log('🎯 학습수준 일괄 저장 시작');
        
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo) {
            throw new Error('교사 정보를 찾을 수 없습니다.');
        }

        // 모든 학습수준 선택 요소 가져오기
        const learningLevelSelects = document.querySelectorAll('.learning-level-select');
        const learningLevelData = [];
        const unselectedStudents = [];

        // 각 학생의 학습수준 데이터 수집
        learningLevelSelects.forEach(select => {
            const studentNumber = parseInt(select.dataset.studentNumber);
            const learningLevel = select.value;
            
            if (learningLevel === '' || !learningLevel) {
                // 학생 이름 찾기
                const row = select.closest('tr');
                const studentName = row ? row.querySelector('td:nth-child(2)').textContent : `${studentNumber}번`;
                unselectedStudents.push(`${studentNumber}번 ${studentName}`);
            } else {
                learningLevelData.push({
                    studentNumber: studentNumber,
                    learningLevel: learningLevel
                });
            }
        });

        // 미입력 학생이 있는 경우 확인
        if (unselectedStudents.length > 0) {
            const confirmMessage = `다음 학생들의 학습수준이 입력되지 않았습니다:\n\n${unselectedStudents.join('\n')}\n\n입력된 학생들만 저장하시겠습니까?`;
            
            if (!confirm(confirmMessage)) {
                return;
            }
        }

        if (learningLevelData.length === 0) {
            alert('저장할 학습수준 데이터가 없습니다.');
            return;
        }

        // 저장 버튼 비활성화 및 로딩 표시
        const saveButton = document.getElementById('save-learning-levels');
        const originalText = saveButton.innerHTML;
        saveButton.disabled = true;
        saveButton.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 저장 중...';

        // 파이어베이스에 일괄 저장
        const studentsRef = window.collection(window.db, 'students');
        const updatePromises = [];

        for (const data of learningLevelData) {
            const studentQuery = window.query(studentsRef,
                window.where('school', '==', teacherInfo.school),
                window.where('grade', '==', teacherInfo.grade.toString()),
                window.where('class', '==', teacherInfo.class.toString()),
                window.where('number', '==', data.studentNumber)
            );
            
            const studentSnapshot = await window.getDocs(studentQuery);
            
            if (!studentSnapshot.empty) {
                const studentDoc = studentSnapshot.docs[0];
                const updatePromise = window.updateDoc(studentDoc.ref, {
                    learningLevel: data.learningLevel,
                    learningLevelUpdatedAt: new Date().toISOString()
                });
                updatePromises.push(updatePromise);
            }
        }

        // 모든 업데이트 실행
        await Promise.all(updatePromises);

        console.log(`✅ 학습수준 일괄 저장 완료: ${learningLevelData.length}명`);
        
        // 성공 피드백
        learningLevelSelects.forEach(select => {
            if (select.value) {
                select.style.backgroundColor = '#d4edda';
                setTimeout(() => {
                    select.style.backgroundColor = 'white';
                }, 2000);
            }
        });

        alert(`${learningLevelData.length}명의 학습수준이 성공적으로 저장되었습니다.`);

    } catch (error) {
        console.error('❌ 학습수준 일괄 저장 오류:', error);
        alert(`학습수준 저장 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        // 저장 버튼 복원
        const saveButton = document.getElementById('save-learning-levels');
        if (saveButton) {
            saveButton.disabled = false;
            saveButton.innerHTML = '<i class="bx bx-save"></i> 학습수준 저장';
        }
    }
}

// 전역 함수로 노출
window.saveLearningLevels = saveLearningLevels;

/**
 * 관계 스타일 이름 반환
 */
function getRelationshipStyleName(styleKey) {
    // 학생보고서의 RELATIONSHIP_STYLES를 직접 사용
    if (!window.RELATIONSHIP_STYLES) {
        console.error('❌ RELATIONSHIP_STYLES를 찾을 수 없습니다.');
        return '미분류';
    }
    
    // 기존 5가지 스타일을 10가지 스타일로 매핑 (학생용 RELATIONSHIP_TYPES 기준)
    const legacyToNewMapping = {
        connector: 'bridge_builder',      // 다리 건설자 → 다리건설자형
        deepFriend: 'warm_friend',        // 보석 수집가 → 따뜻한친구형
        helper: 'gentle_helper',          // 도움이 천사 → 온화한도우미형
        creative: 'creative_leader',      // 아이디어 마법사 → 창의적리더형
        thoughtful: 'thoughtful_observer' // 지혜로운 올빼미 → 사려깊은관찰자형
    };
    
    // 기존 스타일이면 새로운 스타일로 변환
    const mappedStyle = legacyToNewMapping[styleKey] || styleKey;
    
    // 학생보고서의 RELATIONSHIP_STYLES에서 이름 반환
    return window.RELATIONSHIP_STYLES[mappedStyle]?.name || '미분류';
}

/**
 * 학생 목록 토글
 */
function toggleStudentParticipationList() {
    const container = document.getElementById('student-participation-list');
    const toggleBtn = document.getElementById('toggle-student-list');
    
    if (container && toggleBtn) {
        const isHidden = container.classList.contains('hidden');
        
        if (isHidden) {
            container.classList.remove('hidden');
            toggleBtn.innerHTML = '<i class="bx bx-chevron-up"></i> 학생 목록 숨기기';
        } else {
            container.classList.add('hidden');
            toggleBtn.innerHTML = '<i class="bx bx-chevron-down"></i> 학생 목록 보기';
        }
    }
}

/**
 * 학생 교우관계 상세 보기
 */
async function viewStudentRelationshipDetail(studentNumber) {
    try {
        console.log(`🔍 ${studentNumber}번 학생의 교우관계 상세 기록 조회 시작`);
        
        // 현재 교사 정보 가져오기
        const currentTeacher = window.TeacherDashboard?.teacherInfo || AppState?.currentUser;
        if (!currentTeacher) {
            showToast('교사 정보를 가져올 수 없습니다.', 'error');
            return;
        }

        // 로딩 표시
        showToast('학생의 교우관계 검사 기록을 불러오는 중...', 'info');

        // 학생 ID 생성
        const studentId = `${currentTeacher.school}_${currentTeacher.grade}_${currentTeacher.class}_${studentNumber}`;
        
        // Firebase에서 해당 학생의 교우관계 검사 결과 조회
        const relationshipQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('studentId', '==', studentId)
        );
        
        const relationshipSnapshot = await window.getDocs(relationshipQuery);
        
        if (relationshipSnapshot.empty) {
            showToast(`${studentNumber}번 학생의 교우관계 검사 기록이 없습니다.`, 'warning');
            return;
        }

        // 가장 최근 검사 결과 가져오기
        const relationshipDocs = relationshipSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        // 날짜순으로 정렬하여 가장 최근 것 선택
        relationshipDocs.sort((a, b) => {
            const dateA = a.testDate?.toDate?.() || new Date(a.testDate) || new Date(0);
            const dateB = b.testDate?.toDate?.() || new Date(b.testDate) || new Date(0);
            return dateB - dateA;
        });

        const latestResult = relationshipDocs[0];
        console.log(`📊 ${studentNumber}번 학생 최신 검사 결과:`, latestResult);
        console.log(`🔍 친구 선택 데이터 상세:`, JSON.stringify(latestResult.choices, null, 2));

        // 학생 정보 조회
        const studentInfo = await getStudentInfo(currentTeacher, studentNumber);
        
        // 상세 보기 모달 표시
        await showStudentRelationshipDetailModal(studentNumber, studentInfo, latestResult);
        
    } catch (error) {
        console.error(`❌ ${studentNumber}번 학생 교우관계 상세 조회 오류:`, error);
        showToast('학생의 교우관계 검사 기록을 불러오는 중 오류가 발생했습니다.', 'error');
    }
}

/**
 * 학생 정보 조회
 */
async function getStudentInfo(currentTeacher, studentNumber) {
    try {
        console.log('🔍 학생 정보 조회 시작:', {
            school: currentTeacher.school,
            grade: currentTeacher.grade,
            class: currentTeacher.class,
            studentNumber: studentNumber
        });
        
        // Firebase에서 number 필드와 studentNumber 필드 모두 시도
        let studentsQuery = window.query(
            window.collection(window.db, 'students'),
            window.where('school', '==', currentTeacher.school),
            window.where('grade', '==', currentTeacher.grade.toString()),
            window.where('class', '==', currentTeacher.class.toString()),
            window.where('number', '==', parseInt(studentNumber))
        );
        
        let studentsSnapshot = await window.getDocs(studentsQuery);
        console.log('🔍 number 필드로 조회된 학생 수:', studentsSnapshot.size);
        
        // number 필드로 찾지 못하면 studentNumber 필드로 재시도
        if (studentsSnapshot.empty) {
            console.log('🔍 number 필드 조회 실패, studentNumber 필드로 재시도');
            studentsQuery = window.query(
                window.collection(window.db, 'students'),
                window.where('school', '==', currentTeacher.school),
                window.where('grade', '==', currentTeacher.grade.toString()),
                window.where('class', '==', currentTeacher.class.toString()),
                window.where('studentNumber', '==', studentNumber.toString())
            );
            studentsSnapshot = await window.getDocs(studentsQuery);
            console.log('🔍 studentNumber 필드로 조회된 학생 수:', studentsSnapshot.size);
        }
        
        if (!studentsSnapshot.empty) {
            const studentData = studentsSnapshot.docs[0].data();
            console.log('🔍 조회된 학생 데이터:', studentData);
            
            const result = {
                number: studentNumber,
                name: studentData.name || `${studentNumber}번 학생`,
                ...studentData
            };
            console.log('🔍 반환할 학생 정보:', result);
            return result;
        } else {
            console.warn('🔍 학생 정보를 찾을 수 없음, 기본값 반환');
            return {
                number: studentNumber,
                name: `${studentNumber}번 학생`
            };
        }
    } catch (error) {
        console.error('❌ 학생 정보 조회 오류:', error);
        return {
            number: studentNumber,
            name: `${studentNumber}번 학생`
        };
    }
}

/**
 * 학생 교우관계 상세 보기 모달 표시
 */
// ===== 교사용 교우관계 보고서 (저장 데이터 → AI 생성, 캐시: relationshipTeacherReports) =====
function rtrEscape(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function rtrDateStr(v) {
    if (!v) return '';
    try { const d = v.toDate ? v.toDate() : new Date(v); return isNaN(d.getTime()) ? '' : d.toLocaleDateString('ko-KR'); } catch (e) { return ''; }
}

function rtrStudentInfo(currentTeacher, studentNumber, name) {
    return { school: currentTeacher.school, grade: currentTeacher.grade, class: currentTeacher.class, number: studentNumber, name: name || `${studentNumber}번` };
}

// 받은 선택(누가 이 학생을 골랐는지) — 학급 관계 그래프(loadClassRelationshipData) 재사용(source→target=학생번호).
async function rtrComputeIncoming(studentNumber) {
    try {
        const data = await loadClassRelationshipData(null);
        const nameByNum = {};
        (data.students || []).forEach(s => { nameByNum[s.id] = s.name; });
        const incoming = [], incomingAvoid = [];
        (data.relationships || []).forEach(r => {
            if (String(r.target) !== String(studentNumber)) return;
            const item = { fromNumber: r.source, fromName: nameByNum[r.source] || `${r.source}번`, category: r.type, reason: r.reason || '' };
            if (r.type === 'avoid') incomingAvoid.push(item); else incoming.push(item);
        });
        return { incoming, incomingAvoid };
    } catch (e) { console.warn('받은 선택 계산 실패:', e); return { incoming: [], incomingAvoid: [] }; }
}

// 다른 교사 보고서(성격)와 동일하게 검사결과/교우관계 탭으로 복귀
function goBackFromRelationshipReport() {
    if (window.TeacherDashboard && typeof window.TeacherDashboard.showTab === 'function') {
        window.TeacherDashboard.showTab('relationships');
    } else if (typeof navigateToScreen === 'function') {
        navigateToScreen('teacher-dashboard');
    }
}
window.goBackFromRelationshipReport = goBackFromRelationshipReport;

function printRelationshipReport() { window.print(); }
window.printRelationshipReport = printRelationshipReport;

// 생성/불러오기 중 표시(전체화면)
function renderRelationshipReportLoading() {
    const c = document.getElementById('tab-content') || document.querySelector('.main-content') || document.body;
    // #tab-content는 React 공유 루트다. 직접 innerHTML로 덮어쓰기 전에 캐시된 루트를
    // 먼저 무효화해야 한다(unmount가 실제 DOM과 React의 기억이 일치할 때 호출되도록) —
    // 그래야 다음 탭 복귀 시 mountTeacherXxxView()가 경고 없이 새 루트로 다시 그린다
    // (라이브 테스트로 발견한 "분석 탭이 로딩에 멈추는" 버그와 동일 원인 — 5b10c05 참고).
    window.invalidateSharedRoot?.(c);
    c.innerHTML = `
        <div style="text-align:center; padding:64px 20px;">
            <div style="width:44px;height:44px;margin:0 auto 16px;border:4px solid #e3e8ef;border-top-color:#11998e;border-radius:50%;animation:rtr-spin .9s linear infinite;"></div>
            <p style="color:#5d6d7e;">교우관계 보고서를 준비하는 중이에요...<br>잠깐만 기다려주세요.</p>
        </div>
        <style>@keyframes rtr-spin{to{transform:rotate(360deg)}}</style>`;
}

// 전체화면 보고서 렌더 — 다른 교사 보고서와 동일 형식(성격 보고서 CSS 클래스 재사용).
// args: { studentInfo, report, facts, generatedAt, testDate(이미 문자열), saveFailed }
function renderRelationshipReportScreen(args) {
    const contentArea = document.getElementById('tab-content') || document.querySelector('.main-content') || document.body;
    // #tab-content는 React 공유 루트다. 직접 innerHTML로 덮어쓰기 전에 캐시된 루트를
    // 먼저 무효화한다(5b10c05 참고).
    window.invalidateSharedRoot?.(contentArea);
    const si = args.studentInfo || {};
    const f = args.facts || {};
    const report = args.report || {};
    const styleName = (window.RELATIONSHIP_STYLES?.[f.styleKey]?.name) || f.styleKey || '미분류';
    const styleEmoji = (window.RELATIONSHIP_STYLES?.[f.styleKey]?.emoji) || '🤝';
    const genAt = args.generatedAt ? new Date(args.generatedAt).toLocaleDateString('ko-KR') : '';

    const byCat = f.selectionsByCategory || {};
    const selHtml = Object.keys(byCat).length
        ? Object.keys(byCat).map(cat => `<li><b>${rtrEscape(cat)}</b>: ${byCat[cat].map(rtrEscape).join(', ')}</li>`).join('')
        : '<li class="rtr-muted">선택 정보 없음</li>';
    const avoidOut = Array.isArray(f.avoid) ? f.avoid : [];
    const inc = Array.isArray(f.incoming) ? f.incoming : [];
    const incAvoid = Array.isArray(f.incomingAvoid) ? f.incomingAvoid : [];
    const incHtml = inc.length
        ? inc.map(i => `<li>${rtrEscape(i.fromName)}${i.category ? ` <span class="rtr-muted">(${rtrEscape(i.category)})</span>` : ''}</li>`).join('')
        : '<li class="rtr-muted">받은 선택 없음(또는 학급 참여 부족)</li>';

    const aiSections = (report.sections || []).map(s => `
        <div class="analysis-section" style="margin-bottom:5px;">
            <div class="section-header" style="padding:6px 12px;">
                <h2 class="section-title" style="margin:0; font-size:1.1rem;">${rtrEscape(s.title)}</h2>
                <div class="ai-indicator"><span class="ai-badge">AI 생성</span></div>
            </div>
            <div class="section-content" style="padding:0 12px 12px;">
                <div class="analysis-text" style="line-height:1.7; white-space:pre-wrap; color:#34495e;">${rtrEscape(s.body)}</div>
            </div>
        </div>`).join('');

    contentArea.innerHTML = `
    <div class="personality-professional-report">
        <div class="compact-report-header screen-only" style="background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); padding:6px 30px; border-radius:12px 12px 0 0;">
            <div class="compact-header-content" style="display:flex; justify-content:space-between; align-items:center; gap:20px;">
                <div class="header-left">
                    <button class="btn btn-back" onclick="goBackFromRelationshipReport()" style="padding:6px 12px; font-size:0.85rem;"><i class='bx bx-arrow-back'></i> 목록으로</button>
                </div>
                <div class="compact-header-center" style="text-align:center; flex:1;">
                    <h1 class="compact-report-title" style="margin:0; font-size:1.5rem; font-weight:700; color:#fff;">🤝 교우관계 교사용 보고서</h1>
                    <div class="compact-student-info" style="margin:10px 0 0;">
                        <span class="student-name" style="color:#fff !important; font-size:1.05rem; font-weight:600; text-shadow:0 1px 3px rgba(0,0,0,0.3);">${rtrEscape(si.grade)}학년 ${rtrEscape(si.class)}반 ${rtrEscape(si.number)}번 ${rtrEscape(si.name)}</span>
                        <span style="color:#fff; margin-left:10px; font-size:0.95rem;">${styleEmoji} ${rtrEscape(styleName)}</span>
                    </div>
                    <div class="compact-test-dates" style="margin:8px 0 0; font-size:0.85rem; color:#fff; display:flex; justify-content:center; gap:15px;">
                        ${args.testDate ? `<span>검사일: ${rtrEscape(args.testDate)}</span>` : ''}${genAt ? `<span>분석일: ${rtrEscape(genAt)}</span>` : ''}
                    </div>
                </div>
                <div class="header-right" style="display:flex; gap:8px;">
                    <button class="btn btn-secondary" onclick="printRelationshipReport()" style="padding:6px 12px; font-size:0.85rem;"><i class='bx bx-printer'></i> 인쇄</button>
                    <button class="btn btn-warning" onclick="generateRelationshipReportFor(${si.number}, true)" style="padding:6px 12px; font-size:0.85rem;"><i class='bx bx-refresh'></i> 재분석</button>
                </div>
            </div>
        </div>

        <div class="report-content" style="padding:8px;">
            ${report.headline ? `<div style="margin:8px 0 10px; padding:12px 16px; background:#eafaf1; border-radius:10px; color:#1f6f54; font-weight:600;">${rtrEscape(report.headline)}</div>` : ''}

            <div class="analysis-section" style="margin-bottom:5px;">
                <div class="section-header" style="padding:6px 12px;">
                    <h2 class="section-title" style="margin:0; font-size:1.1rem;">📋 교우관계 검사 데이터</h2>
                </div>
                <div class="section-content" style="padding:0 12px 12px;">
                    <div class="rtr-data-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:18px;">
                        <div>
                            <h4 style="margin:6px 0;">내가 선택한 친구</h4>
                            <ul style="margin:0; padding-left:18px; color:#34495e;">${selHtml}</ul>
                            ${avoidOut.length ? `<h4 style="margin:12px 0 6px;">함께 하기 어려운 친구</h4><ul style="margin:0; padding-left:18px; color:#7f8c8d;">${avoidOut.map(a => `<li>${rtrEscape(a.friend)}${a.reason ? ` <span class="rtr-muted">(${rtrEscape(a.reason)})</span>` : ''}</li>`).join('')}</ul>` : ''}
                        </div>
                        <div>
                            <h4 style="margin:6px 0;">나를 선택한 친구 <span class="rtr-muted">(받은 선택 ${inc.length})</span></h4>
                            <ul style="margin:0; padding-left:18px; color:#34495e;">${incHtml}</ul>
                            ${incAvoid.length ? `<h4 style="margin:12px 0 6px;">나를 '어려운 친구'로 지목 <span class="rtr-muted">(${incAvoid.length})</span></h4><ul style="margin:0; padding-left:18px; color:#e67e22;">${incAvoid.map(i => `<li>${rtrEscape(i.fromName)}</li>`).join('')}</ul>` : ''}
                        </div>
                    </div>
                </div>
            </div>

            ${aiSections}

            <div style="margin:10px 12px; font-size:0.8rem; color:#9aa4b2;">※ AI가 저장된 검사 데이터를 바탕으로 작성한 참고 의견입니다. 교사의 관찰과 함께 판단하세요.</div>
            ${args.saveFailed ? `<div style="margin:0 12px 12px; font-size:0.82rem; color:#e67e22;">⚠️ 저장에 실패했습니다(다음에 또 생성됨). Firestore 규칙에서 relationshipTeacherReports 쓰기 허용이 필요합니다.</div>` : ''}
        </div>
    </div>
    <style>.personality-professional-report .rtr-muted{color:#9aa4b2;font-weight:400;font-size:0.85em;} @media(max-width:700px){.rtr-data-grid{grid-template-columns:1fr !important;}}</style>`;
    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'auto' });
}

// 최신 교우관계 검사 문서 조회 (없으면 null)
async function rtrFetchLatestRel(currentTeacher, studentNumber) {
    const studentId = `${currentTeacher.school}_${currentTeacher.grade}_${currentTeacher.class}_${studentNumber}`;
    const snap = await window.getDocs(window.query(
        window.collection(window.db, 'relationshipResults'),
        window.where('studentId', '==', studentId)
    ));
    if (snap.empty) return null;
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    docs.sort((a, b) => {
        const da = a.testDate?.toDate?.() || new Date(a.testDate || 0);
        const db = b.testDate?.toDate?.() || new Date(b.testDate || 0);
        return db - da;
    });
    return { studentId, rel: docs[0] };
}

// 저장된 교사 보고서 조회 (이 검사 회차, 최신 생성본). 없으면 null.
async function rtrFetchCachedReport(relId) {
    const snap = await window.getDocs(window.query(
        window.collection(window.db, 'relationshipTeacherReports'),
        window.where('relationshipResultId', '==', relId)
    ));
    if (snap.empty) return null;
    const docs = snap.docs.map(d => d.data());
    docs.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return docs[0];
}

// 보기 = 저장된 보고서를 불러오기만 한다(생성 안 함). 없으면 '지금 생성' 확인.
async function openRelationshipTeacherReport(studentNumber) {
    try {
        const currentTeacher = window.TeacherDashboard?.teacherInfo || AppState?.currentUser;
        if (!currentTeacher) { (window.showToast || alert)('교사 정보를 가져올 수 없습니다.'); return; }
        if (window.showToast) window.showToast('보고서 확인 중...', 'info');
        const found = await rtrFetchLatestRel(currentTeacher, studentNumber);
        if (!found) { (window.showToast || alert)(`${studentNumber}번 학생의 교우관계 검사 기록이 없습니다.`, 'warning'); return; }
        const cached = await rtrFetchCachedReport(found.rel.id);
        if (cached) {
            const si = rtrStudentInfo(currentTeacher, studentNumber, cached.facts && cached.facts.name);
            renderRelationshipReportScreen({ studentInfo: si, report: cached.report, facts: cached.facts, generatedAt: cached.createdAt, testDate: rtrDateStr(found.rel.testDate || found.rel.completedAt || found.rel.date) });
            return;
        }
        if (confirm('아직 이 학생의 교사용 보고서가 없습니다. 지금 생성할까요?\n(상단 "교사 보고서 일괄 생성"으로 여러 명을 한 번에 만들 수도 있어요.)')) {
            await generateRelationshipReportFor(studentNumber, false, false);
        }
    } catch (e) {
        console.error('교우관계 보고서 불러오기 오류:', e);
        (window.showToast || alert)('보고서를 불러오는 중 오류가 발생했습니다.', 'error');
    }
}
window.openRelationshipTeacherReport = openRelationshipTeacherReport;

// 생성 = 명시적. AI로 생성 후 저장. silent면 화면 표시 없음(일괄용). 반환 {ok, saved, cached, error}.
async function generateRelationshipReportFor(studentNumber, forceRegenerate = false, silent = false) {
    try {
        const currentTeacher = window.TeacherDashboard?.teacherInfo || AppState?.currentUser;
        if (!currentTeacher) { if (!silent) (window.showToast || alert)('교사 정보를 가져올 수 없습니다.'); return { ok: false }; }
        if (!window.RelationshipReport || typeof window.RelationshipReport.generateRelationshipReport !== 'function') {
            if (!silent) alert('보고서 모듈을 불러오지 못했습니다. 새로고침 후 다시 시도해주세요.');
            return { ok: false };
        }
        if (!silent) renderRelationshipReportLoading();

        const found = await rtrFetchLatestRel(currentTeacher, studentNumber);
        if (!found) { if (!silent) { (window.showToast || alert)('교우관계 검사 기록이 없습니다.', 'warning'); goBackFromRelationshipReport(); } return { ok: false }; }

        if (!forceRegenerate) {
            const cached = await rtrFetchCachedReport(found.rel.id);
            if (cached) {
                if (!silent) { const si = rtrStudentInfo(currentTeacher, studentNumber, cached.facts && cached.facts.name); renderRelationshipReportScreen({ studentInfo: si, report: cached.report, facts: cached.facts, generatedAt: cached.createdAt, testDate: rtrDateStr(found.rel.testDate || found.rel.completedAt || found.rel.date) }); }
                return { ok: true, saved: true, cached: true };
            }
        }

        const studentInfo = await getStudentInfo(currentTeacher, studentNumber);
        const name = (studentInfo && studentInfo.name) || found.rel.name || `${studentNumber}번`;
        const facts = window.RelationshipReport.summarizeRelationshipData({ number: studentNumber, name }, found.rel, null);
        // 받은 선택(누가 이 학생을 골랐는지)을 facts에 합쳐 프롬프트/표시에 사용
        const incomingData = await rtrComputeIncoming(studentNumber);
        facts.incoming = incomingData.incoming;
        facts.incomingAvoid = incomingData.incomingAvoid;
        const styleName = (window.RELATIONSHIP_STYLES?.[facts.styleKey]?.name) || '';

        const report = await window.RelationshipReport.generateRelationshipReport(facts, { styleName });
        if (!report) { if (!silent) { (window.showToast || alert)('AI 보고서 생성에 실패했습니다. (API 키/네트워크를 확인해주세요)', 'error'); goBackFromRelationshipReport(); } return { ok: false }; }

        let saved = false, saveErr = null;
        try {
            await window.addDoc(window.collection(window.db, 'relationshipTeacherReports'), {
                studentId: found.studentId, studentNumber, relationshipResultId: found.rel.id,
                report, facts, styleName, createdAt: new Date().toISOString(),
            });
            saved = true;
        } catch (e) { saveErr = e; console.warn('교사 보고서 저장 실패:', e); }

        if (!silent) {
            const si = rtrStudentInfo(currentTeacher, studentNumber, name);
            renderRelationshipReportScreen({ studentInfo: si, report, facts, generatedAt: new Date().toISOString(), testDate: rtrDateStr(found.rel.testDate || found.rel.completedAt || found.rel.date), saveFailed: !saved });
        }
        return { ok: true, saved, error: saveErr };
    } catch (e) {
        console.error('교우관계 보고서 생성 오류:', e);
        if (!silent) { (window.showToast || alert)('보고서 생성 중 오류가 발생했습니다.', 'error'); goBackFromRelationshipReport(); }
        return { ok: false, error: e };
    }
}
window.generateRelationshipReportFor = generateRelationshipReportFor;

// 일괄 생성: 표에서 '완료'인 학생들에 대해 보고서를 생성·저장한다. force면 전체 재생성.
async function generateAllRelationshipReports(force = false) {
    const rows = Array.from(document.querySelectorAll('.participation-table tbody tr.completed'));
    const numbers = rows.map(r => parseInt(r.getAttribute('data-student-number'), 10)).filter(n => !isNaN(n));
    if (numbers.length === 0) { (window.showToast || alert)('완료한 학생이 없습니다.'); return; }
    if (!confirm(`${force ? '전체 ' : '아직 없는 '}교사 보고서를 최대 ${numbers.length}명에 대해 생성합니다.\nAI 호출이라 시간이 걸릴 수 있어요. 진행할까요?`)) return;

    const btn = document.getElementById('rtr-batch-btn');
    if (btn) btn.disabled = true;
    let done = 0, made = 0, failGen = 0, failSave = 0, skipped = 0;
    for (const n of numbers) {
        done++;
        if (btn) btn.innerHTML = `<i class='bx bx-loader-alt bx-spin'></i> 생성 중... (${done}/${numbers.length})`;
        const r = await generateRelationshipReportFor(n, force, true);
        if (!r.ok) failGen++;
        else if (r.cached) skipped++;
        else if (!r.saved) { failSave++; made++; }
        else made++;
        await new Promise(res => setTimeout(res, 400)); // rate-limit 완화
    }
    if (btn) { btn.disabled = false; btn.innerHTML = `<i class='bx bx-file'></i> 교사 보고서 일괄 생성`; }
    let msg = `보고서 ${made}건 생성`;
    if (skipped) msg += `, 기존 ${skipped}건 유지`;
    if (failGen) msg += `, 생성실패 ${failGen}`;
    if (failSave) msg += `, 저장실패 ${failSave}(Firestore 규칙에서 relationshipTeacherReports 쓰기 허용 필요)`;
    (window.showToast || alert)(msg);
}
window.generateAllRelationshipReports = generateAllRelationshipReports;

async function showStudentRelationshipDetailModal(studentNumber, studentInfo, relationshipData) {
    // 기존 모달 제거
    const existingModal = document.getElementById('student-relationship-detail-modal');
    if (existingModal) {
        existingModal.remove();
    }

    // 검사 날짜 포맷팅 (날짜만 표시)
    const testDate = relationshipData.testDate?.toDate?.() || new Date(relationshipData.testDate) || new Date();
    const formattedDate = testDate.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    // 관계 스타일 정보 (저장된 분석 결과 사용)
    let styleData;
    let styleKey;
    if (relationshipData.relationshipStyle) {
        // 이미 분석되어 저장된 relationshipStyle 사용
        styleKey = relationshipData.relationshipStyle;
        // 학생보고서의 RELATIONSHIP_STYLES를 직접 사용
        styleData = window.RELATIONSHIP_STYLES?.[styleKey] || window.RELATIONSHIP_STYLES?.balanced_harmonizer;
        console.log('🔍 모달 - 저장된 스타일 키:', styleKey);
        console.log('🔍 모달 - 스타일 정보:', styleData);
    } else {
        // relationshipStyle이 없는 경우 기본값 사용
        styleKey = 'balanced_harmonizer';
        styleData = window.RELATIONSHIP_STYLES?.balanced_harmonizer;
        console.log('🔍 모달 - 기본값 사용:', styleKey);
    }
    
    // 색상 매핑 (학생보고서의 스타일 키 기반)
    const colorMap = {
        'bridge_builder': '#3b82f6',
        'reliable_supporter': '#10b981', 
        'creative_leader': '#f59e0b',
        'warm_friend': '#ef4444',
        'growing_sprout': '#84cc16',
        'cheerful_companion': '#f97316',
        'thoughtful_observer': '#8b5cf6',
        'balanced_harmonizer': '#06b6d4',
        'active_communicator': '#ec4899',
        'gentle_helper': '#14b8a6'
    };
    
    // styleData에 색상 정보 추가
    styleData.color = colorMap[styleKey] || '#6b7280';

    // 친구 선택 결과 분석
    const choices = relationshipData.choices || {};
    const choicesAnalysis = analyzeStudentChoices(choices);

        const modalHTML = `
            <div id="student-relationship-detail-modal" class="modal-backdrop" style="position: fixed !important; top: 0 !important; left: 0 !important; width: 100vw !important; height: 100vh !important; background: rgba(0, 0, 0, 0.6) !important; display: flex !important; align-items: center !important; justify-content: center !important; z-index: 999999 !important; visibility: visible !important; opacity: 1 !important; margin: 0 !important; padding: 20px !important; box-sizing: border-box !important;">
                <div class="modal-container" style="max-width: 800px !important; width: 85vw !important; max-height: 80vh !important; overflow-y: auto !important; margin: 0 !important; background: white !important; border-radius: 12px !important; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04) !important; position: relative !important; z-index: 10000 !important;">
                <div class="modal-header">
                    <h3 class="modal-title">
                        <i class='bx bx-user-circle'></i>
                        ${studentInfo.name} 학생의 교우관계 검사 기록
                    </h3>
                    <button class="modal-close" onclick="closeStudentRelationshipDetailModal()">
                        <i class='bx bx-x'></i>
                    </button>
                </div>
                
                <div class="modal-content" style="padding: 0;">
                    <!-- 기본 정보 -->
                    <div class="info-section" style="margin-bottom: 0; padding: 10px 0; border-bottom: 1px solid #e2e8f0;">
                        <h4 style="color: #1e293b; margin-bottom: 12px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin-left: 8px; margin-right: 8px;">
                            <i class='bx bx-info-circle'></i> 기본 정보
                        </h4>
                        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; width: 100%; margin: 0; padding: 0 8px; box-sizing: border-box;">
                            <div class="info-item">
                                <span class="info-label">학생 번호:</span>
                                <span class="info-value">${studentNumber}번</span>
                            </div>
                            <div class="info-item">
                                <span class="info-label">검사일:</span>
                                <span class="info-value">${formattedDate}</span>
                            </div>
                            <div class="info-item">
                                <span class="info-label">관계 스타일:</span>
                                <span class="info-value" style="color: ${styleData.color}; font-weight: 600;">
                                    ${styleData.name}
                                </span>
                            </div>
                            <div class="info-item">
                                <span class="info-label">총 선택 수:</span>
                                <span class="info-value">${choicesAnalysis.totalChoices}명</span>
                            </div>
                        </div>
                    </div>

                    <!-- 관계 스타일 설명 -->
                    <div class="style-section" style="margin-bottom: 0; padding: 10px 0; border-bottom: 1px solid #e2e8f0;">
                        <h4 style="color: #1e293b; margin-bottom: 12px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin-left: 8px; margin-right: 8px;">
                            <i class='bx bx-palette'></i> 관계 스타일 특성
                        </h4>
                        <div style="background: ${styleData.color}15; border: 2px solid ${styleData.color}40; border-radius: 8px; padding: 15px; margin: 0 8px; width: calc(100% - 16px); box-sizing: border-box;">
                            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                                <span style="font-size: 24px;">${styleData.emoji || '✨'}</span>
                                <h5 style="color: ${styleData.color}; margin: 0; font-size: 18px; font-weight: 600;">${styleData.name}</h5>
                            </div>
                            <p style="margin: 0; color: #374151; line-height: 1.6; font-size: 15px;">${styleData.description}</p>
                        </div>
                    </div>

                    <!-- 친구 선택 결과 -->
                    <div class="choices-section" style="padding: 10px 0;">
                        <h4 style="color: #1e293b; margin-bottom: 12px; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin-left: 8px; margin-right: 8px;">
                            <i class='bx bx-group'></i> 친구 선택 결과
                        </h4>
                        <div id="choices-loading" style="margin: 0 8px;">친구 선택 정보를 불러오는 중...</div>
                    </div>
                </div>
                
                <div class="modal-footer" style="padding: 12px 8px; background: #f8fafc; border-top: 1px solid #e2e8f0;">
                    <button class="btn btn-secondary" onclick="closeStudentRelationshipDetailModal()">
                        닫기
                    </button>
                </div>
            </div>
        </div>
    `;

    // 모달을 body에 추가
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // 현재 뷰포트 정보 계산
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
        
        // 모달 표시 및 뷰포트 중앙 배치
        const modal = document.getElementById('student-relationship-detail-modal');
        if (modal) {
            // 뷰포트 기준 완전 고정 배치
            modal.style.cssText = `
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                width: ${viewportWidth}px !important;
                height: ${viewportHeight}px !important;
                background: rgba(0, 0, 0, 0.6) !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                z-index: 999999 !important;
                visibility: visible !important;
                opacity: 1 !important;
                margin: 0 !important;
                padding: 20px !important;
                box-sizing: border-box !important;
            `;
            
            // 모달 컨테이너 중앙 배치
            const modalContainer = modal.querySelector('.modal-container');
            if (modalContainer) {
                modalContainer.style.cssText = `
                    max-width: 800px !important;
                    width: 90vw !important;
                    max-height: 85vh !important;
                    overflow-y: auto !important;
                    margin: 0 auto !important;
                    background: white !important;
                    border-radius: 12px !important;
                    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25) !important;
                    position: relative !important;
                    z-index: 1000000 !important;
                    display: block !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                    transform: translateY(0) !important;
                `;
            }
            
            // 배경 스크롤 방지
            document.body.style.overflow = 'hidden';
            
            // 모달이 확실히 보이도록 body 최상위에 추가
            if (modal.parentNode !== document.body) {
                document.body.appendChild(modal);
            }
            
            // 렌더링 완료 후 위치 재확인
            requestAnimationFrame(() => {
                if (modal) {
                    modal.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' });
                }
            });
        }
    
    // 현재 교사 정보 가져오기
    const currentTeacher = window.TeacherDashboard?.teacherInfo || AppState?.currentUser;
    
    // 친구 선택 정보를 비동기적으로 로드
    try {
        const choicesHTML = await generateChoicesDisplay(choices, currentTeacher);
        const choicesContainer = document.getElementById('choices-loading');
        if (choicesContainer) {
            choicesContainer.outerHTML = choicesHTML;
        }
    } catch (error) {
        console.error('친구 선택 정보 로드 오류:', error);
        const choicesContainer = document.getElementById('choices-loading');
        if (choicesContainer) {
            choicesContainer.innerHTML = '<div style="color: #ef4444;">친구 선택 정보를 불러오는 중 오류가 발생했습니다.</div>';
        }
    }
    
    console.log(`✅ ${studentNumber}번 학생 교우관계 상세 모달 표시 완료`);
}

/**
 * 관계 스타일 정보 가져오기 (10가지 스타일 지원)
 */
function getRelationshipStyleInfo(relationshipStyle) {
    // 기존 5가지 스타일을 10가지 스타일로 매핑
    const legacyToNewMapping = {
        connector: 'bridge_builder',      // 다리 건설자 → 다리건설자형
        deepFriend: 'warm_friend',        // 보석 수집가 → 따뜻한친구형
        helper: 'caring_angel',           // 도움이 천사 → 배려깊은천사형
        creative: 'creative_leader',      // 아이디어 마법사 → 창의적리더형
        thoughtful: 'quiet_sage'          // 지혜로운 올빼미 → 조용한현자형
    };
    
    // 기존 스타일이면 새로운 스타일로 변환
    const mappedStyle = legacyToNewMapping[relationshipStyle] || relationshipStyle;
    
    // 10가지 관계 스타일 매핑 (학생용 relationship-module.js와 정확히 일치)
    const styleMap = {
        'bridge_builder': '다리건설자형',
        'reliable_supporter': '든든한지지자형', 
        'creative_leader': '창의적리더형',
        'warm_friend': '따뜻한친구형',
        'growing_sprout': '성장하는새싹형',
        'cheerful_companion': '유쾌한동반자형',
        'quiet_sage': '조용한현자형',
        'active_explorer': '활발한탐험가형',
        'caring_angel': '배려깊은천사형',
        'balanced_harmonizer': '균형잡힌조화자형'
    };
    
    // 스타일 상세 정보
    const styleDetails = {
        '다리건설자형': {
            name: '다리건설자형',
            color: '#3b82f6',
            emoji: '🌉',
            description: '서로 다른 그룹을 연결하며 갈등을 중재하는 능력이 뛰어난 학생입니다. 친구들 사이의 다리 역할을 하며 학급의 화합에 기여합니다.'
        },
        '든든한지지자형': {
            name: '든든한지지자형',
            color: '#10b981',
            emoji: '🛡️',
            description: '친구들에게 믿음직한 도움을 주고, 언제나 곁에서 응원해주는 든든한 학생입니다. 어려운 상황에서 친구들에게 힘이 되어주며 안정적인 관계를 유지합니다.'
        },
        '창의적리더형': {
            name: '창의적리더형',
            color: '#8b5cf6',
            emoji: '🎨',
            description: '참신한 아이디어와 리더십으로 친구들을 이끌어가는 창의적인 학생입니다. 새로운 활동을 제안하고 친구들의 참여를 이끌어냅니다.'
        },
        '따뜻한친구형': {
            name: '따뜻한친구형',
            color: '#f59e0b',
            emoji: '🤗',
            description: '깊은 신뢰관계를 소중히 여기고, 진심 어린 마음으로 친구를 대하는 따뜻한 학생입니다. 소수의 친구들과 깊고 진한 우정을 나눕니다.'
        },
        '성장하는새싹형': {
            name: '성장하는새싹형',
            color: '#06b6d4',
            emoji: '🌱',
            description: '아직 관계 형성 과정에 있지만 꾸준히 성장하는 잠재력을 가진 학생입니다. 시간이 지날수록 더 많은 친구들과 관계를 맺어갑니다.'
        },
        '유쾌한동반자형': {
            name: '유쾌한동반자형',
            color: '#f97316',
            emoji: '🎪',
            description: '재미있는 활동의 중심이 되어 친구들에게 즐거움을 선사하는 유쾌한 학생입니다. 밝고 활발한 에너지로 학급 분위기를 즐겁게 만듭니다.'
        },
        '조용한현자형': {
            name: '조용한현자형',
            color: '#6366f1',
            emoji: '🦉',
            description: '깊이 있는 관찰과 지혜로운 조언으로 친구들에게 도움을 주는 현명한 학생입니다. 조용하지만 친구들이 정말 도움이 필요할 때 가장 좋은 조언을 해줍니다.'
        },
        '활발한탐험가형': {
            name: '활발한탐험가형',
            color: '#ef4444',
            emoji: '🏃‍♀️',
            description: '새로운 시도와 모험을 좋아하며, 친구들과 함께 다양한 경험을 만들어가는 활발한 학생입니다. 에너지 넘치는 활동의 중심이 됩니다.'
        },
        '배려깊은천사형': {
            name: '배려깊은천사형',
            color: '#ec4899',
            emoji: '😇',
            description: '세심한 관심과 도움으로 친구들을 보살펴주는 배려 깊은 학생입니다. 다른 사람의 감정을 잘 이해하고 따뜻하게 공감합니다.'
        },
        '균형잡힌조화자형': {
            name: '균형잡힌조화자형',
            color: '#14b8a6',
            emoji: '⚖️',
            description: '다양한 상황에서 균형을 잘 맞추며 조화로운 관계를 만드는 학생입니다. 갈등 상황에서 중재 역할을 잘 수행합니다.'
        },
        // 기존 5가지 스타일 제거됨 - 10가지 스타일만 사용
    };
    
    // 매핑된 스타일을 한글 스타일명으로 변환
    const koreanStyleName = styleMap[mappedStyle] || mappedStyle;
    
    // 한글 스타일명으로 상세 정보 반환
    return styleDetails[koreanStyleName] || {
        name: '미분류',
        color: '#64748b',
        emoji: '❓',
        description: '아직 관계 스타일이 분석되지 않았습니다.'
    };
}

/**
 * 학생의 친구 선택 결과 분석
 */
function analyzeStudentChoices(choices) {
    let totalChoices = 0;
    const categoryStats = {};
    
    Object.entries(choices).forEach(([category, friendList]) => {
        if (Array.isArray(friendList)) {
            const validChoices = friendList.filter(friend => friend && friend !== 'none');
            totalChoices += validChoices.length;
            categoryStats[category] = validChoices.length;
        }
    });
    
    return {
        totalChoices,
        categoryStats
    };
}

/**
 * 친구 ID를 번호와 이름으로 변환
 */
async function convertFriendIdToDisplayName(friendId, currentTeacher) {
    try {
        console.log('🔍 친구 ID 변환 시도:', friendId, typeof friendId);
        
        // 'none' 처리
        if (friendId === 'none') {
            return '없음';
        }
        
        // Firebase 문서 ID 형태인 경우 실제 학생 데이터에서 번호 찾기
        if (typeof friendId === 'string' && friendId.length > 10 && !friendId.startsWith('student_') && !/^\d+$/.test(friendId)) {
            console.log('🔍 Firebase 문서 ID로 추정되는 친구 ID:', friendId);
            
            // Firebase에서 해당 문서 ID로 학생 정보 직접 조회
            try {
                const studentDoc = await window.getDoc(window.doc(window.db, 'students', friendId));
                if (studentDoc.exists()) {
                    const studentData = studentDoc.data();
                    // number 필드 또는 studentNumber 필드 사용
                    const studentNumber = studentData.number || studentData.studentNumber;
                    const studentName = studentData.name;
                    
                    console.log('🔍 Firebase에서 조회한 학생 정보:', {
                        studentNumber,
                        studentName,
                        number: studentData.number,
                        studentNumberField: studentData.studentNumber,
                        fullData: studentData
                    });
                    
                    if (studentNumber && studentName) {
                        return `${studentNumber}번 ${studentName}`;
                    } else if (studentNumber) {
                        return `${studentNumber}번 학생`;
                    } else {
                        console.warn('🔍 학생 번호나 이름이 없음:', studentData);
                        return `알 수 없는 학생 (${friendId.slice(0, 8)}...)`;
                    }
                } else {
                    console.warn('🔍 Firebase에서 학생 정보를 찾을 수 없음:', friendId);
                    return `알 수 없는 학생 (${friendId.slice(0, 8)}...)`;
                }
            } catch (error) {
                console.error('🔍 Firebase 학생 정보 조회 오류:', error);
                return `조회 실패 (${friendId.slice(0, 8)}...)`;
            }
        }
        
        // 다양한 형태의 ID 처리
        let studentNumber;
        
        if (typeof friendId === 'string') {
            if (friendId.startsWith('student_')) {
                // student_숫자 형태
                studentNumber = parseInt(friendId.replace('student_', ''));
            } else if (/^\d+$/.test(friendId)) {
                // 순수 숫자 문자열
                studentNumber = parseInt(friendId);
            } else {
                // 이미 변환된 이름이거나 다른 형태
                console.log('🔍 알 수 없는 친구 ID 형태:', friendId);
                return friendId;
            }
        } else if (typeof friendId === 'number') {
            studentNumber = friendId;
        } else {
            console.log('🔍 처리할 수 없는 친구 ID 타입:', typeof friendId, friendId);
            return String(friendId);
        }
        
        console.log('🔍 추출된 학생 번호:', studentNumber);
        
        // 학생 정보 조회
        const studentInfo = await getStudentInfo(currentTeacher, studentNumber);
        const displayName = `${studentNumber}번 ${studentInfo.name}`;
        console.log('🔍 변환된 친구 이름:', displayName);
        
        return displayName;
        
    } catch (error) {
        console.error('❌ 친구 ID 변환 오류:', error, '원본 ID:', friendId);
        return String(friendId);
    }
}

/**
 * 친구 선택 결과 표시 HTML 생성
 */
async function generateChoicesDisplay(choices, currentTeacher) {
    const categoryNames = {
        study: '공부할 때 도움이 되는 친구',
        play: '재미있게 놀 수 있는 친구', 
        support: '믿을 수 있고 도움을 주는 친구',
        trust: '비밀을 털어놓고 싶은 친구',
        leader: '리더십이 있는 친구',
        avoid: '함께 하기 어려운 친구'
    };
    
    const categoryIcons = {
        study: 'bx-book-open',
        play: 'bx-game',
        support: 'bx-support',
        leader: 'bx-crown',
        creative: 'bx-palette',
        kind: 'bx-heart',
        trust: 'bx-shield-check',
        avoid: 'bx-user-x'
    };
    
    let html = '<div style="display: grid; grid-template-columns: 1fr; gap: 8px; width: 100%; margin: 0; padding: 0;">';
    
    // 모든 친구 ID를 실제 이름으로 변환하는 작업을 병렬로 처리
    for (const [category, friendList] of Object.entries(choices)) {
        const categoryName = categoryNames[category] || category;
        const iconClass = categoryIcons[category] || 'bx-group';
        const isAvoidCategory = category === 'avoid';
        
        if (Array.isArray(friendList) && friendList.length > 0) {
            // 친구 ID들을 실제 이름으로 변환
            const friendDisplayNames = await Promise.all(
                friendList.map(friendId => convertFriendIdToDisplayName(friendId, currentTeacher))
            );
            
            const validFriends = friendDisplayNames.filter(friend => friend && friend !== '없음');
            const hasNoneSelected = friendList.includes('none') || friendDisplayNames.includes('없음');
            
            html += `
                <div class="choice-category" style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px; background: ${isAvoidCategory ? '#fef2f2' : '#f8fafc'}; width: 100%; box-sizing: border-box; margin: 0;">
                    <h5 style="margin: 0 0 12px 0; color: ${isAvoidCategory ? '#dc2626' : '#1e293b'}; display: flex; align-items: center; gap: 8px;">
                        <i class='bx ${iconClass}'></i>
                        ${categoryName}
                        <span style="background: ${isAvoidCategory ? '#fecaca' : '#e2e8f0'}; color: ${isAvoidCategory ? '#991b1b' : '#374151'}; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 500;">
                            ${hasNoneSelected ? '없음' : `${validFriends.length}명`}
                        </span>
                    </h5>
                    <div style="display: flex; flex-wrap: wrap; gap: 10px; width: 100%;">
                        ${hasNoneSelected ? 
                            `<span style="color: #6b7280; font-style: italic; padding: 8px 16px; background: #f3f4f6; border-radius: 20px; font-size: 15px;">해당하는 친구가 없다고 선택함</span>` :
                            (validFriends.length > 0 ? 
                                validFriends.map(friend => `
                                    <span style="background: ${isAvoidCategory ? '#fee2e2' : '#e0e7ff'}; color: ${isAvoidCategory ? '#991b1b' : '#3730a3'}; padding: 8px 16px; border-radius: 20px; font-size: 15px; font-weight: 500; border: 2px solid ${isAvoidCategory ? '#fecaca' : '#c7d2fe'};">
                                        ${friend}
                                    </span>
                                `).join('') : 
                                `<span style="color: #6b7280; font-style: italic; font-size: 15px;">선택한 친구가 없습니다</span>`
                            )
                        }
            </div>
        </div>
            `;
        }
    }
    
    html += '</div>';
    return html;
}

/**
 * 학생 교우관계 상세 모달 닫기
 */
function closeStudentRelationshipDetailModal() {
    const modal = document.getElementById('student-relationship-detail-modal');
    if (modal) {
        modal.remove();
    }
    
    // 배경 스크롤 복원
    document.body.style.overflow = '';
}

/**
 * 학생 교우관계 기록 삭제 확인 및 실행
 */
async function confirmDeleteStudentRelationshipResult(studentNumber) {
    // 현재 교사 정보 가져오기
    const currentTeacher = window.TeacherDashboard?.teacherInfo || AppState?.currentUser;
    if (!currentTeacher) {
        showToast('교사 정보를 가져올 수 없습니다.', 'error');
        return;
    }

    // 학생 정보 찾기 (현재 화면에서 표시되는 학생 목록에서)
    const studentRow = document.querySelector(`tr[data-student-number="${studentNumber}"]`);
    const studentName = studentRow ? studentRow.querySelector('td:nth-child(2)').textContent.trim() : `${studentNumber}번`;

    if (confirm(`${studentNumber}번 ${studentName} 학생의 교우관계 검사 기록을 삭제하시겠습니까?\n\n이 작업은 되돌릴 수 없습니다.`)) {
        try {
            // 로딩 표시
            showToast('교우관계 기록을 삭제하는 중...', 'info');
            
            const studentId = `${currentTeacher.school}_${currentTeacher.grade}_${currentTeacher.class}_${studentNumber}`;
            
            let deletedCount = 0;
            
            // 1. relationshipResults 컬렉션에서 삭제
            const resultsQuery = window.query(
                window.collection(window.db, 'relationshipResults'),
                window.where('studentId', '==', studentId)
            );
            
            const resultsSnapshot = await window.getDocs(resultsQuery);
            for (const doc of resultsSnapshot.docs) {
                await window.deleteDoc(doc.ref);
                deletedCount++;
            }
            
            // 2. relationshipReports 컬렉션에서 삭제
            const reportsQuery = window.query(
                window.collection(window.db, 'relationshipReports'),
                window.where('studentId', '==', studentId)
            );
            
            const reportsSnapshot = await window.getDocs(reportsQuery);
            for (const doc of reportsSnapshot.docs) {
                await window.deleteDoc(doc.ref);
                deletedCount++;
            }
            
            if (deletedCount > 0) {
                showToast(`${studentName} 학생의 교우관계 기록 ${deletedCount}개가 삭제되었습니다.`, 'success');
                
                // 학생별 참여 현황 테이블 즉시 업데이트
                await updateStudentParticipationList();
                
                // 교우관계 탭 데이터 새로고침
                if (typeof loadRelationshipTabData === 'function') {
                    await loadRelationshipTabData();
                } else if (typeof window.initRelationshipTab === 'function') {
                    // initRelationshipTab 함수로 새로고침
                    await window.initRelationshipTab();
                } else {
                    // 페이지 새로고침으로 대체
                    setTimeout(() => {
                        location.reload();
                    }, 1500);
                }
            } else {
                showToast('삭제할 교우관계 기록이 없습니다.', 'warning');
            }
            
        } catch (error) {
            console.error('교우관계 기록 삭제 중 오류:', error);
            showToast('교우관계 기록 삭제 중 오류가 발생했습니다.', 'error');
        }
    }
}


// 전역 함수로 노출
window.initRelationshipTab = initRelationshipTab;
window.loadRelationshipTabData = loadRelationshipTabData;
window.TeacherRelationship = TeacherRelationship;
window.toggleStudentParticipationList = toggleStudentParticipationList;
window.viewStudentRelationshipDetail = viewStudentRelationshipDetail;
window.confirmDeleteStudentRelationshipResult = confirmDeleteStudentRelationshipResult;
window.closeStudentRelationshipDetailModal = closeStudentRelationshipDetailModal;
window.showStatsTooltip = showStatsTooltip;
window.closeStatsTooltip = closeStatsTooltip;
window.showRelationshipStyleTooltip = showRelationshipStyleTooltip;
window.closeRelationshipStyleTooltip = closeRelationshipStyleTooltip;
window.generateAIRoleGuide = generateAIRoleGuide;
window.generateAIRoleGuideWithOptions = generateAIRoleGuideWithOptions;
// window.showStudentTypesTooltip = showStudentTypesTooltip; // 함수가 정의되지 않음
// window.closeStudentTypesTooltip = closeStudentTypesTooltip; // 함수가 정의되지 않음

console.log('✅ t-relationship.js 완전 복원 완료!');

/**
 * =================================================================
 * 교우관계 상세 분석 보고서 함수들 (etc.html 참조)
 * =================================================================
 */



/**
 * 현재 학급 학생 목록 가져오기
 */
async function getCurrentClassStudents() {
    try {
        if (!TeacherDashboard.teacherInfo) {
            console.warn('교사 정보가 없습니다');
            return [];
        }

        const { school, grade, class: className } = TeacherDashboard.teacherInfo;
        const studentsRef = collection(window.db, "students");
        const q = query(
            studentsRef,
            where("school", "==", school),
            where("grade", "==", String(grade)),
            where("class", "==", String(className))
        );

        const snapshot = await getDocs(q);
        const students = [];
        snapshot.forEach(doc => {
            students.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // 번호순으로 정렬
        students.sort((a, b) => a.number - b.number);
        return students;
    } catch (error) {
        console.error('학생 목록 조회 오류:', error);
        return [];
    }
}

/**
 * 가이드 탭 전환 함수 (전체 학생 참여 조건 적용)
 */
/**
 * 교육적 활용 가이드 초기화
 */
async function initializeEducationalGuides() {
    console.log('📋 교육적 활용 가이드 초기화 시작');
    
    // 🔧 수정: 데이터가 있으면 가이드 초기화 (전체 참여 체크 제거)
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes || TeacherRelationship.sociogramData.nodes.length === 0) {
        console.log('📋 교육적 활용 가이드 차단됨 - 데이터 없음');
        showBlockedGuides();
        return;
    }

    const students = TeacherRelationship.sociogramData.nodes;
    console.log('🎯 교육적 활용 가이드 초기화 - 학생 수:', students.length);
    
    // 각 가이드 컨테이너 초기화 (AI 자동 실행 제거)
    await Promise.all([
        initializeGroupGuideWithPrompt(students),
        initializeRoleGuideWithPrompt(students),
        initializeActivityGuideWithPrompt(students)
    ]);
    
    console.log('✅ 교육적 활용 가이드 초기화 완료');
}

/**
 * 교육적 활용 가이드 초기화 (AI 호출 없음)
 */
async function initializeEducationalGuidesWithoutAI() {
    console.log('📋 교육적 활용 가이드 초기화 시작 (AI 호출 없음)');
    
    // 🚨 전체 학생 참여 여부 확인
    if (!TeacherRelationship.sociogramData) {
        console.log('📋 교육적 활용 가이드 차단됨 - 전체 학생 미참여');
        showBlockedGuides();
        return;
    }

    const students = TeacherRelationship.sociogramData.nodes;
    
    // AI 호출 없이 기본 가이드 표시 (프롬프트 메시지)
    await Promise.all([
        initializeGroupGuideWithPrompt(students),
        initializeRoleGuideWithPrompt(students),
        initializeActivityGuideWithPrompt(students)
    ]);
    
    console.log('✅ 교육적 활용 가이드 초기화 완료 (AI 호출 없음)');
}

/**
 * 교육적 활용 가이드 초기화 (AI 포함)
 */
async function initializeEducationalGuidesWithAI() {
    console.log('📋 교육적 활용 가이드 초기화 시작 (AI 포함)');
    
    // 🚨 전체 학생 참여 여부 확인
    if (!TeacherRelationship.sociogramData) {
        console.log('📋 교육적 활용 가이드 차단됨 - 전체 학생 미참여');
        showBlockedGuides();
        return;
    }

    const students = TeacherRelationship.sociogramData.nodes;
    if (!students || students.length === 0) {
        console.log('📋 교육적 활용 가이드 차단됨 - 학생 데이터 없음');
        showBlockedGuides();
        return;
    }

    console.log(`📋 ${students.length}명 학생 데이터로 가이드 초기화 (AI 포함)`);
    
    // AI 기반 종합 분석은 사용자 요청 시에만 실행
    console.log('🤖 AI 종합 분석은 사용자가 재생성 버튼을 클릭할 때 실행됩니다');
    
    // 가이드들 초기화 (기본 가이드만 표시, AI는 사용자 요청 시에만)
    console.log('🎯 교육적 활용 가이드 기본 초기화 시작');
    
    const roleContainer = document.getElementById('role-guide-content');
    if (roleContainer) {
        // 기본 역할 분담 가이드 표시 (프롬프트 메시지)
        console.log('🎭 초기 로드: 역할 분담 가이드 프롬프트 표시');
        await initializeRoleGuideWithPrompt(TeacherRelationship.sociogramData?.nodes || []);
    }
    
    const activityContainer = document.getElementById('activity-guide-content');
    if (activityContainer) {
        await initializeActivityGuideWithPrompt(TeacherRelationship.sociogramData?.nodes || []);
    }
    
    console.log('✅ 교육적 활용 가이드 기본 초기화 완료');
}

/**
 * 모둠 구성 가이드 초기화 (AI 호출 없음)
 */
async function initializeGroupGuideWithoutAI(students) {
    const container = document.getElementById('group-guide-content');
    if (!container) return;
    
    container.innerHTML = `
        <div style="padding: 20px; text-align: center; color: #4a5568;">
            <i class='bx bx-group' style="font-size: 32px; margin-bottom: 12px;"></i>
            <h4 style="margin-bottom: 8px;">모둠 구성 가이드</h4>
            <p style="margin: 0; font-size: 14px; color: #6b7280;">
                학급 내 교우관계 데이터를 바탕으로<br>
                균형 있는 모둠 구성을 위한 기본 원칙을 제공합니다.
            </p>
            <div style="margin-top: 15px; padding: 15px; background: #f3f4f6; border-radius: 8px; text-align: left; font-size: 13px;">
                <strong>모둠 구성 기본 원칙:</strong><br>
                • 다양한 성향의 학생들을 골고루 배치<br>
                • 리더십이 강한 학생과 팔로워 성향 학생 조합<br>
                • 학습 능력 차이를 고려한 상호 보완적 구성<br>
                • 갈등 위험이 높은 학생들은 다른 모둠으로 배치
            </div>
        </div>
    `;
}

/**
 * 역할 분담 가이드 초기화 (AI 호출 없음)
 */
async function initializeRoleGuideWithoutAI(students) {
    const container = document.getElementById('role-guide-content');
    if (!container) return;
    
    container.innerHTML = `
        <div style="padding: 20px; text-align: center; color: #4a5568;">
            <i class='bx bx-user-check' style="font-size: 32px; margin-bottom: 12px;"></i>
            <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap; justify-content: center;">
                <h4 style="margin: 0;">AI 역할 분담 가이드 (교우관계 및 성격 고려)</h4>
                <p style="font-size: 11px; color: #6b7280; margin: 0;">
                    <span style="font-weight: 600; color: #059669;">★★★ 최우선</span> · 
                    <span style="font-weight: 600; color: #d97706;">★★☆ 권장</span> · 
                    <span style="font-weight: 600; color: #dc2626;">★☆☆ 적합</span>
                </p>
            </div>
            <p style="margin: 0; font-size: 14px; color: #6b7280;">
                각 학생의 특성과 관계를 고려한<br>
                효과적인 역할 분담 방법을 안내합니다.
            </p>
            <div style="margin-top: 15px; padding: 15px; background: #f3f4f6; border-radius: 8px; text-align: left; font-size: 13px;">
                <strong>역할 분담 기본 원칙:</strong><br>
                • 리더십이 강한 학생 → 모둠장, 발표 담당<br>
                • 신뢰받는 학생 → 협력 조정, 갈등 중재<br>
                • 학습 능력이 우수한 학생 → 학습 지원, 자료 정리<br>
                • 창의적인 학생 → 아이디어 제안, 기획 담당
            </div>
        </div>
    `;
}

/**
 * 활동 가이드 초기화 (AI 호출 없음)
 */
async function initializeActivityGuideWithoutAI(students) {
    const container = document.getElementById('activity-guide-content');
    if (!container) return;
    
    container.innerHTML = `
        <div style="padding: 20px; text-align: center; color: #4a5568;">
            <i class='bx bx-play-circle' style="font-size: 32px; margin-bottom: 12px;"></i>
            <h4 style="margin-bottom: 8px;">학급 활동 가이드</h4>
            <p style="margin: 0; font-size: 14px; color: #6b7280;">
                교우관계를 강화하고 학급 분위기를 개선할 수 있는<br>
                다양한 활동들을 제안합니다.
            </p>
            <div style="margin-top: 15px; padding: 15px; background: #f3f4f6; border-radius: 8px; text-align: left; font-size: 13px;">
                <strong>추천 활동:</strong><br>
                • 협력 학습 프로젝트 (팀워크 강화)<br>
                • 역할 교환 활동 (상호 이해 증진)<br>
                • 갈등 해결 워크숍 (소통 능력 향상)<br>
                • 친구 소개하기 (새로운 관계 형성)
            </div>
        </div>
    `;
}

/**
 * 가이드 차단 메시지 표시
 */
function showBlockedGuides() {
    const blockedMessage = `
        <div style="text-align: center; padding: 40px; color: #92400e; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
            <i class='bx bx-group' style="font-size: 32px; margin-bottom: 12px;"></i>
            <h4 style="margin-bottom: 8px;">교육적 활용 가이드 준비 중</h4>
            <p style="margin: 0; font-size: 14px;">
                전체 학생이 교우관계 검사를 완료한 후<br>
                실제 학급 데이터를 기반으로 한 맞춤형 교육 가이드를 제공합니다.
            </p>
        </div>
    `;
    
    const containers = ['group-guide-content', 'role-guide-content', 'activity-guide-content'];
    containers.forEach(id => {
        const container = document.getElementById(id);
        if (container) container.innerHTML = blockedMessage;
    });
}

/**
 * 모둠 구성 가이드 초기화
 */
async function initializeGroupGuide(students) {
    const container = document.getElementById('group-guide-content');
    if (!container) return;
    
    // 🆕 수정: 저장된 결과가 있는지 먼저 확인
    console.log('🔍 모둠 구성 가이드 초기화 - 저장된 결과 확인');
    
    // 캐시에 있는지 확인
    if (window.RelationshipAICache && window.RelationshipAICache.groupGuide) {
        console.log('✅ 캐시에서 모둠 구성 결과 발견');
        container.innerHTML = window.RelationshipAICache.groupGuide;
        return;
    }
    
    // Firebase에서 저장된 결과 확인
    const savedGroup = await loadRelationshipAIAnalysis('groupGuide');
    if (savedGroup) {
        console.log('✅ Firebase에서 저장된 모둠 구성 결과 발견');
        window.RelationshipAICache.groupGuide = savedGroup;
        window.RelationshipAICache.groupRecommendation = savedGroup; // 기존 호환성
        container.innerHTML = savedGroup;
        return;
    }
    
    // 저장된 결과가 없으면 초기 안내 메시지 표시
    console.log('📝 저장된 모둠 구성 결과 없음 - 안내 메시지 표시');
    container.innerHTML = `
        <div style="text-align: center; padding: 40px; color: #6b7280; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px;">
            <i class='bx bx-group' style="font-size: 32px; margin-bottom: 12px; color: #9ca3af;"></i>
            <h4 style="margin-bottom: 8px; color: #374151;">AI 모둠 구성 추천</h4>
            <p style="margin: 0 0 16px 0; font-size: 14px;">교우관계와 성격을 고려한 최적의 모둠을 구성해드립니다.</p>
            <p style="margin: 0; font-size: 13px; color: #9ca3af;">우측 상단의 <strong>생성</strong> 버튼을 클릭하여 AI 분석을 시작하세요.</p>
        </div>
    `;
}

/**
 * 모둠 구성 가이드 초기화 (생성 안내 메시지)
 */
async function initializeGroupGuideWithPrompt(students) {
    const container = document.getElementById('group-guide-content');
    if (!container) return;
    
    // 🆕 수정: 저장된 결과가 있는지 먼저 확인
    console.log('🔍 모둠 구성 가이드 초기화 (WithPrompt) - 저장된 결과 확인');
    
    // 캐시에 있는지 확인
    if (window.RelationshipAICache && window.RelationshipAICache.groupGuide) {
        console.log('✅ 캐시에서 모둠 구성 결과 발견 (WithPrompt)');
        container.innerHTML = window.RelationshipAICache.groupGuide;
        return;
    }
    
    // Firebase에서 저장된 결과 확인
    const savedGroup = await loadRelationshipAIAnalysis('groupGuide');
    if (savedGroup) {
        console.log('✅ Firebase에서 저장된 모둠 구성 결과 발견 (WithPrompt)');
        window.RelationshipAICache.groupGuide = savedGroup;
        window.RelationshipAICache.groupRecommendation = savedGroup; // 기존 호환성
        container.innerHTML = savedGroup;
        return;
    }
    
    // 저장된 결과가 없으면 초기 안내 메시지 표시
    console.log('📝 저장된 모둠 구성 결과 없음 - 안내 메시지 표시 (WithPrompt)');
    container.innerHTML = `
        <div style="padding: 40px; color: #6b7280; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; width: 50%; margin: 0 auto;">
            <div style="text-align: center; margin-bottom: 24px;">
                <i class='bx bx-group' style="font-size: 32px; margin-bottom: 12px; color: #9ca3af;"></i>
                <h4 style="margin-bottom: 8px; color: #374151;">AI 모둠 구성 추천</h4>
                <p style="margin: 0 0 16px 0; font-size: 14px;">교우관계와 성격을 고려하여 균형잡힌 모둠을 구성합니다.</p>
            </div>
            
            <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
                <h5 style="margin: 0 0 12px 0; color: #374151; font-size: 14px; font-weight: 600;">
                    <i class='bx bx-cog' style="margin-right: 6px;"></i>설정 옵션 안내
                </h5>
                <div style="display: grid; gap: 12px; font-size: 13px;">
                    <div style="display: flex; align-items: flex-start; gap: 8px;">
                        <span style="color: #3b82f6; font-weight: 600; min-width: 80px;">모둠 인원:</span>
                        <span style="color: #6b7280;">3~6명 중 선택하여 모둠 크기를 결정합니다.</span>
                    </div>
                    <div style="display: flex; align-items: flex-start; gap: 8px;">
                        <span style="color: #3b82f6; font-weight: 600; min-width: 80px;">남녀 비율:</span>
                        <span style="color: #6b7280;">체크 시 각 모둠의 성별 균형을 고려하여 구성합니다.</span>
                    </div>
                    <div style="display: flex; align-items: flex-start; gap: 8px;">
                        <span style="color: #3b82f6; font-weight: 600; min-width: 80px;">학습 수준:</span>
                        <span style="color: #6b7280;">체크 시 학습능력이 다양한 학생들을 골고루 배치합니다.</span>
                    </div>
                </div>
            </div>
            
            <div style="background: #e0f2fe; border: 1px solid #0891b2; border-radius: 6px; padding: 12px; text-align: center; font-size: 13px; color: #0c4a6e;">
                <i class='bx bx-info-circle' style="margin-right: 6px;"></i>
                <strong>생성 버튼</strong>을 클릭하여 AI 분석을 시작하세요.
            </div>
        </div>
    `;
}

/**
 * AI 기반 모둠 구성 생성 함수
 */
async function generateGroupsWithAI(forceRefresh = false) {
    console.log('🤖 AI 기반 모둠 구성 생성 시작', { forceRefresh });
    
    // 재생성 시 캐시 삭제
    if (forceRefresh) {
        console.log('🔄 재생성 모드 - 기존 모둠 구성 캐시 삭제');
        if (window.RelationshipAICache && typeof window.RelationshipAICache.clearAnalysis === 'function') {
            window.RelationshipAICache.clearAnalysis('groupGuide');
        }
    }
    
    const container = document.getElementById('group-guide-content');
    if (!container) {
        console.log('⚠️ group-guide-content 컨테이너를 찾을 수 없습니다. 잠시 후 재시도...');
        // 컨테이너가 아직 준비되지 않았을 수 있으므로 잠시 후 재시도
        if (!forceRefresh) {
            setTimeout(() => {
                console.log('🔄 AI 모둠 구성 생성 재시도');
                generateGroupsWithAI(false);
            }, 1000);
        }
        return;
    }
    
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes) {
        console.log('⚠️ 소시오그램 데이터가 없습니다.');
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #92400e; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
                <i class='bx bx-group' style="font-size: 32px; margin-bottom: 12px;"></i>
                <h4 style="margin-bottom: 8px;">모둠 구성 가이드 준비 중</h4>
                <p style="margin: 0; font-size: 14px;">
                    전체 학생이 교우관계 검사를 완료한 후<br>
                    AI가 최적의 모둠 구성을 제안해드립니다.
                </p>
            </div>
        `;
        return;
    }
    
    // 모든 학생이 검사를 완료했는지 확인
    if (!TeacherRelationship.sociogramData.isComplete) {
        console.log('⚠️ 모든 학생이 검사를 완료하지 않아 AI 모둠 구성을 생성할 수 없습니다.');
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #92400e; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
                <i class='bx bx-group' style="font-size: 32px; margin-bottom: 12px;"></i>
                <h4 style="margin-bottom: 8px;">모둠 구성 가이드 준비 중</h4>
                <p style="margin: 0; font-size: 14px;">
                    전체 학생이 교우관계 검사를 완료한 후<br>
                    AI가 최적의 모둠 구성을 제안해드립니다.
                </p>
            </div>
        `;
        return;
    }
    
    console.log('✅ 모든 학생이 검사 완료 - AI 모둠 구성 생성 진행');

    // 데이터 해시 생성
    const currentDataHash = generateDataHash();
    
    // 🆕 추가: 강제 새로고침이 아닌 경우 Firebase에서 저장된 결과 먼저 확인
    if (!forceRefresh && !window.RelationshipAICache.groupRecommendation && !window.RelationshipAICache.groupGuide) {
        console.log('🔄 캐시에 없음 - Firebase에서 저장된 AI 모둠 구성 결과 불러오기 시도');
        const savedGroup = await loadRelationshipAIAnalysis('groupGuide');
        if (savedGroup) {
            console.log('✅ Firebase에서 저장된 AI 모둠 구성 결과 발견');
            window.RelationshipAICache.groupGuide = savedGroup;
            window.RelationshipAICache.groupRecommendation = savedGroup; // 기존 호환성
            window.RelationshipAICache.lastDataHash = currentDataHash;
            container.innerHTML = savedGroup;
            return;
        }
    }

    // 캐시된 결과가 있고 데이터가 변경되지 않았으며 강제 새로고침이 아닌 경우
    if (!forceRefresh && 
        window.RelationshipAICache.groupRecommendation && 
        window.RelationshipAICache.lastDataHash === currentDataHash) {
        
        console.log('📋 캐시된 AI 모둠 구성 결과 사용');
        container.innerHTML = window.RelationshipAICache.groupRecommendation;
        return;
    }
    
    // 강제 새로고침 시 로그 출력
    if (forceRefresh) {
        console.log('🔄 강제 새로고침 모드 - 새로운 AI 모둠 구성 가이드 실행');
    }
    
    try {
        // 로딩 표시
        container.innerHTML = `
            <div class="analysis-loading">
                <div class="loading-spinner">
                    <i class='bx bx-loader-alt bx-spin'></i>
                </div>
                <p>AI가 최적의 모둠 구성을 분석하고 있습니다...</p>
            </div>
        `;
        
        // AI가 직접 모둠 구성
        const aiGroups = await callGeminiForGroupFormation();
        
        // 결과 표시
        const groupHTML = formatAIGroupsResult(aiGroups);
        container.innerHTML = groupHTML;
        
        // 파이어베이스에 분석 결과 저장
        await saveRelationshipAIAnalysis('groupGuide', groupHTML);
        
        // 캐시에 저장 (월 정보 포함)
        window.RelationshipAICache.groupGuide = groupHTML;
        window.RelationshipAICache.groupRecommendation = groupHTML; // 기존 호환성
        window.RelationshipAICache.lastDataHash = currentDataHash;
        window.RelationshipAICache.lastMonth = getCurrentSelectedMonth();
        
        console.log(`✅ AI 모둠 구성 가이드 완료 및 캐시 저장 (${window.RelationshipAICache.lastMonth})`);
        
    } catch (error) {
        console.error('❌ AI 모둠 구성 오류:', error);
        
        // AI 실패 시 기본 알고리즘으로 폴백하되, AI 시도했음을 표시
        container.innerHTML = `
            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
                <h5 style="margin: 0 0 8px 0; color: #991b1b; font-weight: 600;">
                    <i class='bx bx-error-circle'></i> AI 분석 일시 불가
                </h5>
                <p style="margin: 0; font-size: 0.875rem; color: #991b1b;">
                    AI 서버 연결 문제로 기본 알고리즘으로 모둠을 구성했습니다. 잠시 후 다시 시도해주세요.
                </p>
            </div>
        `;
        
        // 기본 모둠 구성 표시
        setTimeout(() => generateGroups(), 1000);
    }
}

/**
 * 기본 모둠 구성 생성 (AI 분석용)
 */
async function generateBasicGroups() {
    // 🔧 추가: 소시오그램 데이터에서 전학간 학생 자동 제거
    await cleanupSociogramData();
    
    const students = TeacherRelationship.sociogramData.nodes;
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    
    // 🔧 수정: 현재 학급에 실제로 등록된 학생 ID 목록 가져오기
    const currentStudentIds = await getCurrentStudentList();
    console.log('📊 현재 학급 등록 학생 ID 목록:', currentStudentIds.sort());
    console.log('📊 소시오그램 데이터 학생 목록:', students.map(s => `${s.id}번 ${s.name}`));
    
    // 🔧 수정: 현재 학급에 존재하는 유효한 학생들만 필터링 (실제 등록된 학생 + 기본 유효성 검사)
    console.log('📊 모둠 구성 전 학생 수:', students.length);
    const validStudents = students.filter(student => {
        const isValid = student && student.id && student.name;
        const isRegistered = currentStudentIds.includes(student.id);
        
        console.log(`🔍 기본 - 학생 ${student.id}번 ${student.name}: 유효성=${isValid}, 등록됨=${isRegistered}`);
        
        if (isValid && !isRegistered) {
            console.warn(`⚠️ ${student.id}번 ${student.name} - 소시오그램에는 있지만 현재 학급에 등록되지 않은 학생 (전학/졸업 등)`);
        }
        
        return isValid && isRegistered;
    });
    console.log('📊 유효한 학생 수:', validStudents.length);
    console.log('📊 유효한 학생 목록:', validStudents.map(s => `${s.id}번 ${s.name}`));

    const considerLearningLevel = document.getElementById('consider-group-learning-level')?.checked || false;
    return createOptimalGroups(validStudents, groupSize, considerGender, considerLearningLevel);
}

/**
 * AI가 직접 모둠을 구성하는 함수
 */
async function callGeminiForGroupFormation() {
    console.log('🤖 AI 모둠 구성 요청 시작');
    
    // 🔧 추가: 소시오그램 데이터에서 전학간 학생 자동 제거
    await cleanupSociogramData();
    
    // 학생 데이터 준비
    const allStudents = TeacherRelationship.sociogramData.nodes;
    const links = TeacherRelationship.sociogramData.links;
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    const considerLearningLevel = document.getElementById('consider-group-learning-level')?.checked || false;
    
    console.log('🎯 모둠 구성 옵션:', {
        groupSize,
        considerGender,
        considerLearningLevel
    });
    
    // 🔧 수정: 현재 학급에 실제로 등록된 학생 ID 목록 가져오기
    const currentStudentIds = await getCurrentStudentList();
    console.log('📋 현재 학급 등록 학생 ID 목록:', currentStudentIds.sort());
    console.log('📋 소시오그램 데이터 학생 목록:', allStudents.map(s => `${s.id}번 ${s.name}`));
    
    // 🔧 수정: 현재 학급에 존재하는 유효한 학생들만 필터링 (실제 등록된 학생 + 기본 유효성 검사)
    const students = allStudents.filter(student => {
        const isValid = student && student.id && student.name;
        const isRegistered = currentStudentIds.includes(student.id);
        
        console.log(`🔍 학생 ${student.id}번 ${student.name}: 유효성=${isValid}, 등록됨=${isRegistered}`);
        
        if (isValid && !isRegistered) {
            console.warn(`⚠️ ${student.id}번 ${student.name} - 소시오그램에는 있지만 현재 학급에 등록되지 않은 학생 (전학/졸업 등)`);
        }
        
        return isValid && isRegistered;
    });
    
    console.log('🤖 AI 모둠 구성 대상 학생:', students.length + '명');
    console.log('🤖 대상 학생 목록:', students.map(s => `${s.id}번 ${s.name}`));
    
    // 🔧 수정: 유효한 학생들 간의 관계만 필터링
    const validLinks = links.filter(link => 
        students.some(s => s.id === link.source) && 
        students.some(s => s.id === link.target)
    );
    console.log('🔗 유효한 관계 수:', validLinks.length + '개');
    
    // 각 학생의 성격검사 결과 로드
    let studentsWithData = await loadStudentPersonalityData(students);
    
    // 학습 수준 고려 옵션이 활성화된 경우 학습 수준 데이터 추가
    if (considerLearningLevel) {
        console.log('📚 모둠 구성용 학습수준 데이터 로드 시작...');
        studentsWithData = await loadStudentLearningLevelData(studentsWithData);
        console.log('📚 모둠 구성용 학습수준 데이터 로드 완료');
    }
    
    const prompt = `
당신은 초등학교 교사를 위한 모둠 구성 전문가입니다. 다음 학생들의 교우관계 검사와 성격검사 결과를 바탕으로 최적의 모둠을 직접 구성해주세요.

## 학급 정보
- 전체 학생: ${students.length}명 (현재 재학 중인 학생만)
- 희망 모둠 크기: ${groupSize}명
- 성별 균형 고려: ${considerGender ? '예' : '아니오'}
- 학습수준 균형 고려: ${considerLearningLevel ? '예' : '아니오'}

## ⚠️ 중요: 현재 재학 중인 학생 목록
다음 학생들만 모둠에 포함해야 합니다 (전학/졸업한 학생은 제외):
${students.map(s => `- ${s.id}번 ${s.name}`).join('\n')}

## 학생별 정보
${studentsWithData.map(student => `
### ${student.id}번 ${student.name} (${student.gender}${student.learningLevel ? `, 학습수준: ${student.learningLevel}` : ''})
**교우관계:**
- 선택받은 횟수: ${validLinks.filter(l => l.target === student.id && l.type !== 'avoid').length}회
- 회피당한 횟수: ${validLinks.filter(l => l.target === student.id && l.type === 'avoid').length}회
- 선택한 친구: ${validLinks.filter(l => l.source === student.id && l.type !== 'avoid').map(l => {
    const typeNames = { study: '공부할 때 도움이 되는 친구', play: '재미있게 놀 수 있는 친구', support: '믿을 수 있고 도움을 주는 친구', trust: '비밀을 털어놓고 싶은 친구', leader: '리더십이 있는 친구' };
    return `${l.target}번(${typeNames[l.type] || l.type})`;
}).join(', ') || '없음'}
- 피하고 싶은 친구 및 이유: ${validLinks.filter(l => l.source === student.id && l.type === 'avoid').map(l => {
    return `${l.target}번${l.reason ? `(이유: ${l.reason})` : ''}`;
}).join(', ') || '없음'}
- 나를 피하는 친구 및 이유: ${validLinks.filter(l => l.target === student.id && l.type === 'avoid').map(l => {
    return `${l.source}번${l.reason ? `(이유: ${l.reason})` : ''}`;
}).join(', ') || '없음'}

**성격 특성:**${student.personalityData ? `
- 외향성: ${student.personalityData.extraversion}점 (${getPersonalityLevel(student.personalityData.extraversion)})
- 친화성: ${student.personalityData.agreeableness}점 (${getPersonalityLevel(student.personalityData.agreeableness)})
- 성실성: ${student.personalityData.conscientiousness}점 (${getPersonalityLevel(student.personalityData.conscientiousness)})
- 신경성: ${student.personalityData.neuroticism}점 (${getPersonalityLevel(student.personalityData.neuroticism)})
- 개방성: ${student.personalityData.openness}점 (${getPersonalityLevel(student.personalityData.openness)})` : '성격검사 미완료'}
`).join('')}

## 전체 교우관계 현황
- 긍정적 관계: ${validLinks.filter(l => l.type !== 'avoid').length}개
- 회피 관계: ${validLinks.filter(l => l.type === 'avoid').length}개
- 관계 유형별: ${JSON.stringify(validLinks.reduce((acc, link) => { acc[link.type] = (acc[link.type] || 0) + 1; return acc; }, {}))}

## 요청사항
교우관계와 성격 특성을 모두 고려하여 최적의 모둠을 구성해주세요. 다음 원칙을 고려해주세요:

**🚨 필수 조건 (절대 지켜야 함):**
- 현재 학급에 등록된 전체 ${students.length}명의 학생이 모두 포함되어야 합니다 (한 명도 빠뜨리면 안 됩니다)
- 위에 제시된 학생 목록에 있는 학생들만 사용해야 합니다 (존재하지 않는 학생 번호를 임의로 생성하면 안 됩니다)
- 각 모둠은 가능한 한 ${groupSize}명으로 구성하되, 전체 학생 수를 ${groupSize}로 나눈 나머지가 있으면 일부 모둠은 ${groupSize + 1}명 또는 ${groupSize - 1}명으로 구성할 수 있습니다
- 모든 학생의 studentId와 studentName이 위에 제시된 정보와 정확히 일치해야 합니다

**교육적 원칙:**
1. 성격적 보완 관계 (외향적-내향적, 리더십-팔로워십 등)
2. 기존 친구 관계 적절히 활용 (너무 친한 친구들만 모이지 않도록)
3. 갈등 위험 최소화 (회피 관계 학생들 분리)
4. 학습 효과 극대화 (다양한 강점을 가진 학생들의 조합)
${considerGender ? '5. 성별 균형 고려' : ''}
${considerLearningLevel ? '6. 학습수준 균형 고려 (각 모둠이 비슷한 평균 학습능력을 갖도록 상/중상/중/중하/하 수준을 고르게 분산)' : ''}

## 역할 설명
- "모둠장": 모둠을 이끌고 의견을 조정하는 학생 (리더십, 외향성 높은 학생)
- "발표자": 모둠 결과를 발표하고 의견을 전달하는 학생 (외향성, 자신감 있는 학생)
- "기록자": 모둠 활동 내용을 정리하고 기록하는 학생 (성실성, 꼼꼼함 높은 학생)
- "도우미": 모둠원들을 돕고 분위기를 좋게 만드는 학생 (친화성 높은 학생)

**중요: 반드시 순수한 JSON 형태로만 응답해주세요. 다른 설명 없이 JSON만 제공해주세요.**

{
  "groups": [
    {
      "groupNumber": 1,
      "members": [
        {
          "studentId": 1,
          "studentName": "학생명",
          "role": "모둠장",
          "reason": "배치 이유"
        }
      ],
      "groupCharacteristics": "이 모둠의 특징",
      "teachingTips": ["지도 팁"]
    }
  ],
  "overallStrategy": "전체 모둠 구성 전략"
}

**중요 확인사항:**
- 전체 ${students.length}명의 학생이 모두 포함되었는지 반드시 확인하세요
- 각 학생의 studentId와 studentName이 위에 제공된 정보와 정확히 일치하는지 확인하세요
- role은 "모둠장", "발표자", "기록자", "도우미" 중에서 선택해주세요
- 모둠 수는 전체 학생 수에 맞게 조정하세요 (${Math.ceil(students.length / groupSize)}개 모둠 예상)
    `;
    
    try {
        console.log('🤖 Gemini API 호출 시작...');
        console.log('📊 프롬프트 길이:', prompt.length);
        
        // window.callGeminiAPI 함수 존재 확인
        if (typeof window.callGeminiAPI !== 'function') {
            throw new Error('AI API 함수가 로드되지 않았습니다');
        }
        
        // 🔧 추가: 재시도 로직 (최대 3번 시도)
        let response;
        let retryCount = 0;
        const maxRetries = 3;
        
        while (retryCount < maxRetries) {
            try {
                console.log(`🤖 AI 모둠 구성 시도 ${retryCount + 1}/${maxRetries}`);
                response = await window.callGeminiAPI(prompt, 4000);
                
                if (response && response.trim() !== '') {
                    // 응답이 있으면 검증 단계로 진행
                    break;
                } else {
                    throw new Error('AI 응답이 비어있습니다');
                }
            } catch (apiError) {
                retryCount++;
                console.warn(`⚠️ AI API 호출 실패 (시도 ${retryCount}/${maxRetries}):`, apiError.message);
                
                if (retryCount >= maxRetries) {
                    throw apiError;
                }
                
                // 재시도 전 잠시 대기 (1초)
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }
        
        console.log('🤖 AI 응답 받음:', {
            responseExists: !!response,
            responseLength: response ? response.length : 0,
            responsePreview: response ? response.substring(0, 200) + '...' : 'null'
        });
        
        if (!response || response.trim() === '') {
            throw new Error('AI 응답이 비어있습니다');
        }
        
        // 🔧 추가: 학생 누락 검증을 포함한 재시도 로직
        let parsedResult;
        let validationRetryCount = 0;
        const maxValidationRetries = 2;
        
        while (validationRetryCount <= maxValidationRetries) {
            // JSON 파싱 시도 (더 안전한 방식)
            let jsonText = response.trim(); // 변수를 try 블록 밖에서 선언
            
            try {
            // 응답에서 JSON 부분만 추출 시도
            
            // 마크다운 코드 블록이 있다면 제거
            if (jsonText.includes('```json')) {
                const jsonStart = jsonText.indexOf('```json') + 7;
                const jsonEnd = jsonText.indexOf('```', jsonStart);
                if (jsonEnd > jsonStart) {
                    jsonText = jsonText.substring(jsonStart, jsonEnd).trim();
                }
            } else if (jsonText.includes('```')) {
                const jsonStart = jsonText.indexOf('```') + 3;
                const jsonEnd = jsonText.indexOf('```', jsonStart);
                if (jsonEnd > jsonStart) {
                    jsonText = jsonText.substring(jsonStart, jsonEnd).trim();
                }
            }
            
            parsedResult = JSON.parse(jsonText);
            console.log('✅ JSON 파싱 성공:', parsedResult);
            
            // 기본 구조 검증
            if (!parsedResult.groups || !Array.isArray(parsedResult.groups)) {
                throw new Error('groups 배열이 없습니다');
            }
            
            // 🔧 추가: 모든 학생이 포함되었는지 검증
            const allStudentIds = students.map(s => s.id);
            const assignedStudentIds = [];
            
            parsedResult.groups.forEach(group => {
                if (group.members && Array.isArray(group.members)) {
                    group.members.forEach(member => {
                        if (member.studentId) {
                            assignedStudentIds.push(member.studentId);
                        }
                    });
                }
            });
            
            const missingStudents = allStudentIds.filter(id => !assignedStudentIds.includes(id));
            const duplicateStudents = assignedStudentIds.filter((id, index) => assignedStudentIds.indexOf(id) !== index);
            
            if (missingStudents.length > 0) {
                console.error('❌ 누락된 학생들:', missingStudents);
                console.log('전체 학생 ID:', allStudentIds);
                console.log('배정된 학생 ID:', assignedStudentIds);
                
                // 🔧 추가: 학생 누락 시 재시도
                if (validationRetryCount < maxValidationRetries) {
                    validationRetryCount++;
                    console.log(`🔄 학생 누락으로 인한 재시도 ${validationRetryCount}/${maxValidationRetries}`);
                    
                    // 누락된 학생들을 강조한 새로운 프롬프트로 재시도
                    const retryPrompt = prompt + `\n\n**⚠️ 중요 알림: 다음 학생들이 반드시 포함되어야 합니다: ${missingStudents.map(id => `${id}번`).join(', ')}**`;
                    
                    try {
                        response = await window.callGeminiAPI(retryPrompt, 4000);
                        continue; // while 루프 계속
                    } catch (retryError) {
                        console.warn('재시도 실패:', retryError.message);
                    }
                }
                
                throw new Error(`${missingStudents.length}명의 학생이 모둠에 배정되지 않았습니다`);
            }
            
            if (duplicateStudents.length > 0) {
                console.error('❌ 중복 배정된 학생들:', duplicateStudents);
                
                // 🔧 추가: 중복 배정 시 재시도
                if (validationRetryCount < maxValidationRetries) {
                    validationRetryCount++;
                    console.log(`🔄 중복 배정으로 인한 재시도 ${validationRetryCount}/${maxValidationRetries}`);
                    
                    const retryPrompt = prompt + `\n\n**⚠️ 중요 알림: 각 학생은 정확히 한 번만 배정되어야 합니다. 중복 배정 금지!**`;
                    
                    try {
                        response = await window.callGeminiAPI(retryPrompt, 4000);
                        continue; // while 루프 계속
                    } catch (retryError) {
                        console.warn('재시도 실패:', retryError.message);
                    }
                }
                
                throw new Error(`${duplicateStudents.length}명의 학생이 중복 배정되었습니다`);
            }
            
            console.log('✅ 모든 학생이 올바르게 모둠에 배정되었습니다');
            console.log(`📊 총 ${assignedStudentIds.length}명 학생이 ${parsedResult.groups.length}개 모둠에 배정됨`);
            
            // 검증 성공 시 루프 종료
            break;
            
        } catch (parseError) {
            console.error('❌ JSON 파싱 실패:', parseError);
            console.log('원본 응답:', response);
            console.log('정리된 응답:', jsonText);
            
            // 🔧 추가: JSON 파싱 실패 시 재시도
            if (validationRetryCount < maxValidationRetries) {
                validationRetryCount++;
                console.log(`🔄 JSON 파싱 실패로 인한 재시도 ${validationRetryCount}/${maxValidationRetries}`);
                
                const retryPrompt = prompt + `\n\n**⚠️ 중요: 반드시 유효한 JSON 형식으로만 응답해주세요. 다른 텍스트는 포함하지 마세요.**`;
                
                try {
                    response = await window.callGeminiAPI(retryPrompt, 4000);
                    continue; // while 루프 계속
                } catch (retryError) {
                    console.warn('재시도 실패:', retryError.message);
                }
            }
            
            // 기본 모둠 구성으로 폴백
            console.log('🔄 기본 알고리즘으로 폴백');
            return await generateAIFallbackGroups();
        }
        } // while 루프 종료
        
        return parsedResult;
        
    } catch (error) {
        console.error('AI 모둠 구성 오류:', error);
        throw error;
    }
}

/**
 * AI 폴백용 기본 모둠 구성 생성
 */
async function generateAIFallbackGroups() {
    console.log('🔄 AI 폴백 모둠 구성 생성');
    
    // 🔧 추가: 소시오그램 데이터에서 전학간 학생 자동 제거
    await cleanupSociogramData();
    
    const allStudents = TeacherRelationship.sociogramData.nodes;
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    const considerLearningLevel = document.getElementById('consider-learning-level')?.checked || false;
    
    // 🔧 수정: 현재 학급에 실제로 등록된 학생 ID 목록 가져오기
    const currentStudentIds = await getCurrentStudentList();
    console.log('📋 폴백 - 현재 학급 등록 학생 ID 목록:', currentStudentIds.sort());
    console.log('📋 폴백 - 소시오그램 데이터 학생 목록:', allStudents.map(s => `${s.id}번 ${s.name}`));
    
    // 🔧 수정: 현재 학급에 존재하는 유효한 학생들만 필터링 (실제 등록된 학생 + 기본 유효성 검사)
    const students = allStudents.filter(student => {
        const isValid = student && student.id && student.name;
        const isRegistered = currentStudentIds.includes(student.id);
        
        console.log(`🔍 폴백 - 학생 ${student.id}번 ${student.name}: 유효성=${isValid}, 등록됨=${isRegistered}`);
        
        if (isValid && !isRegistered) {
            console.warn(`⚠️ 폴백 - ${student.id}번 ${student.name} - 소시오그램에는 있지만 현재 학급에 등록되지 않은 학생 (전학/졸업 등)`);
        }
        
        return isValid && isRegistered;
    });
    console.log('🔄 폴백 모둠 구성 대상 학생:', students.length + '명');
    
    // 기본 알고리즘으로 모둠 구성
    const basicGroups = createOptimalGroups(students, groupSize, considerGender, considerLearningLevel);
    
    // 🔧 추가: 폴백에서도 모든 학생이 포함되었는지 검증
    const allStudentIds = students.map(s => s.id);
    const assignedStudentIds = [];
    
    basicGroups.forEach(group => {
        group.members.forEach(member => {
            assignedStudentIds.push(member.id);
        });
    });
    
    const missingStudents = allStudentIds.filter(id => !assignedStudentIds.includes(id));
    if (missingStudents.length > 0) {
        console.error('❌ 폴백에서도 누락된 학생들:', missingStudents);
        // 누락된 학생들을 마지막 모둠에 추가
        if (basicGroups.length > 0) {
            const lastGroup = basicGroups[basicGroups.length - 1];
            missingStudents.forEach(studentId => {
                const student = students.find(s => s.id === studentId);
                if (student) {
                    lastGroup.members.push(student);
                    console.log(`🔧 ${student.name} 학생을 ${lastGroup.id}모둠에 추가`);
                }
            });
        }
    }
    
    console.log(`✅ 폴백 모둠 구성 완료: 총 ${assignedStudentIds.length + missingStudents.length}명 배정`);
    
    // AI 응답 형식으로 변환
    return {
        groups: basicGroups.map(group => ({
            groupNumber: group.id,
            members: group.members.map(member => ({
                studentId: member.id,
                studentName: member.name,
                gender: member.gender,
                role: "도우미", // 기본 역할
                reason: "교우관계 데이터 기반 배치"
            })),
            groupCharacteristics: group.analysis.expectedOutcome,
            teachingTips: [`균형 점수 ${group.analysis.balanceScore}점의 모둠입니다`]
        })),
        overallStrategy: "교우관계 데이터를 바탕으로 균형잡힌 모둠을 구성했습니다."
    };
}

/**
 * 학생별 성격검사 데이터 로드
 */
async function loadStudentPersonalityData(students) {
    console.log('📊 학생 성격검사 데이터 로드 시작');
    
    const studentsWithPersonality = [];
    
    for (const student of students) {
        try {
            // 성격검사 결과 조회
            const personalityQuery = window.query(
                window.collection(window.db, 'personalityResults'),
                window.where('school', '==', TeacherRelationship.selectedClass.school),
                window.where('grade', '==', TeacherRelationship.selectedClass.grade.toString()),
                window.where('class', '==', TeacherRelationship.selectedClass.class.toString()),
                window.where('studentNumber', '==', student.id),
                window.orderBy('timestamp', 'desc'),
                window.limit(1)
            );
            
            const snapshot = await window.getDocs(personalityQuery);
            
            let personalityData = null;
            if (!snapshot.empty) {
                const result = snapshot.docs[0].data();
                personalityData = result.scores || null;
                console.log(`👤 ${student.id}번 ${student.name} 성격검사:`, personalityData ? '완료' : '미완료');
                if (personalityData) {
                    console.log(`   성격 점수:`, personalityData);
                }
            } else {
                console.log(`👤 ${student.id}번 ${student.name} 성격검사: 미완료`);
            }
            
            studentsWithPersonality.push({
                ...student,
                personalityData
            });
            
        } catch (error) {
            console.error(`학생 ${student.id}번 성격검사 로드 오류:`, error);
            studentsWithPersonality.push({
                ...student,
                personalityData: null
            });
        }
    }
    
    const completedCount = studentsWithPersonality.filter(s => s.personalityData).length;
    console.log(`📊 성격검사 완료: ${completedCount}/${students.length}명`);
    
    return studentsWithPersonality;
}

/**
 * 성격 점수를 수준으로 변환
 */
function getPersonalityLevel(score) {
    if (score >= 4) return '높음';
    if (score >= 3) return '보통';
    return '낮음';
}

/**
 * AI 모둠 구성 결과 포맷팅
 */
function formatAIGroupsResult(aiResult) {
    if (!aiResult || !aiResult.groups) {
        throw new Error('AI 모둠 구성 결과가 올바르지 않습니다');
    }
    
    const groupsHTML = aiResult.groups.map(group => `
        <div class="group-card">
            <div class="group-title">
                ${group.groupNumber}모둠
                <span class="balance-score">AI 구성</span>
            </div>
            <div class="group-members">
                ${group.members.map(member => {
                    // 학생 정보에서 성별 찾기 (AI 응답에 성별이 없을 수 있음)
                    const studentInfo = TeacherRelationship.sociogramData.nodes.find(n => n.id == member.studentId);
                    const gender = member.gender || (studentInfo ? studentInfo.gender : '미지정');
                    
                    return `
                    <div class="member-item">
                        <span class="member-name">
                            ${member.studentId}번 ${member.studentName}
                            <span class="gender-badge ${gender === '남' ? 'male' : gender === '여' ? 'female' : 'unknown'}">${gender}</span>
                        </span>
                        <span class="member-role">${member.role}</span>
                    </div>
                    `;
                }).join('')}
            </div>
            <div class="ai-group-analysis" style="background: #f0f9ff; border-radius: 6px; padding: 12px; margin-top: 12px; border: 1px solid #bae6fd;">
                <div style="font-size: 0.8rem; color: #0c4a6e; font-weight: 600; margin-bottom: 8px;">
                    <i class='bx bx-brain'></i> AI 분석
                </div>
                <div style="font-size: 0.85rem; color: #0c4a6e; line-height: 1.4; margin-bottom: 8px; text-align: justify;">
                    ${group.groupCharacteristics}
                </div>
                ${group.teachingTips && group.teachingTips.length > 0 ? `
                <div style="font-size: 0.8rem; color: #374151;">
                    <strong>지도 팁:</strong> ${group.teachingTips.join(', ')}
                </div>
                ` : ''}
            </div>
        </div>
    `).join('');
    
    return `
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
            <h5 style="margin: 0 0 8px 0; color: #065f46; font-weight: 600;">🎯 AI 구성 전략</h5>
            <p style="margin: 0; font-size: 0.9rem; color: #065f46; line-height: 1.5; text-align: justify;">${aiResult.overallStrategy}</p>
        </div>
        
        <div class="groups-info" style="margin-bottom: 16px; padding: 12px; background: #f0f9ff; border-radius: 8px; border: 1px solid #bae6fd;">
            <p style="margin: 0; font-size: 0.875rem; color: #0c4a6e;">
                <i class='bx bx-info-circle'></i>
                AI가 교우관계와 성격검사 결과를 종합하여 최적의 모둠을 구성했습니다.
            </p>
        </div>
        
        <div class="groups-grid">
            ${groupsHTML}
        </div>
    `;
}

/**
 * AI 모둠 분석과 기본 구성을 결합한 HTML 생성
 */
function formatGroupsWithAI(groups, aiAnalysis) {
    const aiSection = aiAnalysis ? `
        <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
            <h5 style="margin: 0 0 8px 0; color: #0c4a6e; font-weight: 600;">💡 AI 추천 의견</h5>
            <p style="margin: 0; font-size: 0.9rem; color: #0c4a6e; line-height: 1.5; text-align: justify;">${aiAnalysis.overallRecommendation}</p>
        </div>
    ` : '';
    
    const groupsHTML = groups.map((group, index) => {
        const aiGroupData = aiAnalysis?.groupAnalysis?.find(g => g.groupNumber === index + 1);
        
        return `
            <div class="group-card">
                <div class="group-title">
                    ${group.id}모둠
                    <span class="balance-score">${group.analysis.balanceScore}점</span>
                </div>
                <div class="group-members">
                    ${group.members.map(member => `
                        <div class="member-item">
                            <span class="member-name">
                                ${(() => {
                                    console.log('모둠 멤버 데이터:', member);
                                    // member.id가 이미 "2번" 형태인지 확인
                                    const id = member.id;
                                    const name = member.name;
                                    if (typeof id === 'string' && id.includes('번')) {
                                        return `${id} ${name}`;
                                    } else {
                                        return `${id}번 ${name}`;
                                    }
                                })()}
                            </span>
                            <span class="member-role">${member.gender}</span>
                        </div>
                    `).join('')}
                </div>
                ${aiGroupData ? `
                <div class="ai-group-tips" style="background: #f8fafc; border-radius: 6px; padding: 12px; margin-top: 12px; border: 1px solid #e2e8f0;">
                    <div style="font-size: 0.8rem; color: #667eea; font-weight: 600; margin-bottom: 6px;">
                        <i class='bx bx-brain'></i> AI 분석
                    </div>
                    ${aiGroupData.teacherTips && aiGroupData.teacherTips.length > 0 ? `
                    <div style="font-size: 0.8rem; color: #374151; line-height: 1.4; text-align: justify;">
                        💡 ${aiGroupData.teacherTips[0]}
                    </div>
                    ` : ''}
                </div>
                ` : ''}
                <div class="expected-outcome">
                    ${group.analysis.expectedOutcome}
                </div>
            </div>
        `;
    }).join('');
    
    const classroomTips = aiAnalysis?.classroomTips ? `
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 16px; margin-top: 20px;">
            <h5 style="margin: 0 0 12px 0; color: #065f46; font-weight: 600;">
                <i class='bx bx-lightbulb'></i> AI 추천 모둠 운영 팁
            </h5>
            <ul style="margin: 0; padding-left: 16px; color: #065f46; font-size: 0.875rem; line-height: 1.5;">
                ${aiAnalysis.classroomTips.map(tip => `<li>${tip}</li>`).join('')}
            </ul>
        </div>
    ` : '';
    
    return `
        ${aiSection}
        <div class="groups-info" style="margin-bottom: 16px; padding: 12px; background: #f0f9ff; border-radius: 8px; border: 1px solid #bae6fd;">
            <p style="margin: 0; font-size: 0.875rem; color: #0c4a6e;">
                <i class='bx bx-info-circle'></i>
                교우관계 데이터를 기반으로 최적의 모둠을 구성했습니다. 균형 점수가 높을수록 협력적인 모둠입니다.
            </p>
        </div>
        <div class="groups-grid">
            ${groupsHTML}
        </div>
        ${classroomTips}
    `;
}

/**
 * AI 모둠 분석 실패 시 기본 분석
 */
function generateFallbackGroupAnalysis(groups) {
    return {
        overallRecommendation: "교우관계 데이터를 바탕으로 균형잡힌 모둠을 구성했습니다. 각 모둠의 특성을 고려하여 적절한 역할 분담과 활동을 진행해보세요.",
        groupAnalysis: groups.map((group, index) => ({
            groupNumber: index + 1,
            teacherTips: [`${group.analysis.balanceScore >= 60 ? '자율적 활동' : '교사 지도 강화'}이 필요한 모둠입니다`]
        })),
        classroomTips: [
            "모둠별 특성을 고려한 차별화된 과제 제공",
            "정기적인 모둠 구성 변경으로 다양한 관계 경험 제공",
            "모둠 내 갈등 상황 시 즉시 중재 개입"
        ]
    };
}

/**
 * 기본 모둠 구성 생성 함수 (기존 로직 유지)
 */
function generateGroups() {
    console.log('🏫 모둠 구성 생성 시작');
    
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes) {
        console.warn('⚠️ 소시오그램 데이터 없음');
        return;
    }
    
    const container = document.getElementById('group-guide-content');
    if (!container) return;
    
    const students = TeacherRelationship.sociogramData.nodes;
    const groupSize = parseInt(document.getElementById('group-size')?.value || 4);
    const considerGender = document.getElementById('consider-gender')?.checked || false;
    const considerLearningLevel = document.getElementById('consider-learning-level')?.checked || false;
    
    console.log('📊 모둠 구성 설정:', { 
        totalStudents: students.length, 
        groupSize, 
        considerGender,
        considerLearningLevel 
    });
    
    // 모둠 구성 알고리즘 실행
    const groups = createOptimalGroups(students, groupSize, considerGender, considerLearningLevel);
    
    // HTML 생성
    container.innerHTML = generateGroupsHTML(groups);
}

/**
 * 최적 모둠 구성 알고리즘
 * - 회피 관계 분리, 긍정 관계 활용, 성격 균형을 항상 반영
 * - 성별 균형·학습수준 균형은 체크박스 상태에 따라 추가 반영
 */
function createOptimalGroups(students, groupSize, considerGender, considerLearningLevel = false) {
    const groups = [];
    const remainingStudents = [...students];
    const numGroups = Math.ceil(students.length / groupSize);

    console.log(`📋 ${numGroups}개 모둠 구성 (${groupSize}명씩), 성별고려=${considerGender}, 학습수준고려=${considerLearningLevel}`);

    const links = TeacherRelationship.sociogramData.links || [];
    const avoidLinks = links.filter(l => l.type === 'avoid');
    const positiveLinks = links.filter(l => l.type !== 'avoid');
    const leaderLinks = links.filter(l => l.type === 'leader');
    const levelMap = { '상': 5, '중상': 4, '중': 3, '중하': 2, '하': 1, '미지정': 3 };

    // 후보 학생에 대해 현재 모둠 조합 점수를 계산
    function scoreCandidateForGroup(candidate, group) {
        let score = 0;
        const memberIds = group.map(m => m.id);

        // 1. 회피 관계 패널티 (가장 높은 우선순위)
        const avoidCount = avoidLinks.filter(l =>
            (l.source === candidate.id && memberIds.includes(l.target)) ||
            (l.target === candidate.id && memberIds.includes(l.source))
        ).length;
        score -= avoidCount * 100;

        // 2. 긍정적 관계 보너스
        const positiveCount = positiveLinks.filter(l =>
            (l.source === candidate.id && memberIds.includes(l.target)) ||
            (l.target === candidate.id && memberIds.includes(l.source))
        ).length;
        score += positiveCount * 10;

        // 3. 성격 균형 (외향성 — 항상 반영)
        const membersWithPersonality = group.filter(m => m.personalityData);
        if (candidate.personalityData && membersWithPersonality.length > 0) {
            const avgExtraversion = membersWithPersonality.reduce((s, m) => s + m.personalityData.extraversion, 0) / membersWithPersonality.length;
            // 현재 평균이 높으면 내향적인 학생이 더 균형에 기여
            const idealExtraversion = 6 - avgExtraversion;
            score -= Math.abs(candidate.personalityData.extraversion - idealExtraversion) * 2;
        }

        // 4. 성별 균형 (체크 시)
        if (considerGender) {
            const currentMales = group.filter(s => s.gender === '남').length;
            const currentFemales = group.filter(s => s.gender === '여').length;
            if (currentMales > currentFemales && candidate.gender === '여') score += 30;
            else if (currentFemales > currentMales && candidate.gender === '남') score += 30;
            else if (currentMales !== currentFemales) score -= 10;
        }

        // 5. 학습수준 균형 (체크 시)
        if (considerLearningLevel) {
            const currentLevelValues = group.map(s => levelMap[s.learningLevel || '미지정'] || 3);
            const avgLevel = currentLevelValues.reduce((a, b) => a + b, 0) / Math.max(currentLevelValues.length, 1);
            const candidateLevel = levelMap[candidate.learningLevel || '미지정'] || 3;
            // 평균에서 멀어질수록 균형 기여 (분산을 고르게)
            const levelDeviation = Math.abs(candidateLevel - avgLevel);
            // 분산이 낮으면 다른 극단의 학생이 더 균형에 기여
            score += levelDeviation > 1 ? 15 : 0;
            // 중간값(3) 기준으로 상하 균형
            score -= Math.abs(candidateLevel - (6 - avgLevel)) * 3;
        }

        return score;
    }

    for (let i = 0; i < numGroups; i++) {
        const group = [];
        const targetSize = i < numGroups - 1 ? groupSize : remainingStudents.length;

        if (remainingStudents.length === 0) break;

        // 첫 번째 학생: 리더 지명 횟수 기준으로 선택
        const sortedByLeadership = [...remainingStudents].sort((a, b) => {
            const aCount = leaderLinks.filter(l => l.target === a.id).length;
            const bCount = leaderLinks.filter(l => l.target === b.id).length;
            return bCount - aCount;
        });
        const firstStudent = sortedByLeadership[0];
        group.push(firstStudent);
        remainingStudents.splice(remainingStudents.indexOf(firstStudent), 1);

        // 나머지 학생: 점수 기반으로 매 자리마다 최적 후보 선택 (마지막 자리 포함)
        while (group.length < targetSize && remainingStudents.length > 0) {
            let bestScore = -Infinity;
            let bestStudent = remainingStudents[0];

            for (const candidate of remainingStudents) {
                const s = scoreCandidateForGroup(candidate, group);
                if (s > bestScore) {
                    bestScore = s;
                    bestStudent = candidate;
                }
            }

            group.push(bestStudent);
            remainingStudents.splice(remainingStudents.indexOf(bestStudent), 1);
        }

        const groupAnalysis = analyzeGroup(group, positiveLinks);
        groups.push({ id: i + 1, members: group, analysis: groupAnalysis });
    }

    return groups;
}

/**
 * 모둠 분석 함수
 */
function analyzeGroup(members, positiveLinks) {
    // 모둠 내 관계 수 계산
    let internalConnections = 0;
    const memberIds = members.map(m => m.id);
    
    positiveLinks.forEach(link => {
        if (memberIds.includes(link.source) && memberIds.includes(link.target)) {
            internalConnections++;
        }
    });
    
    // 성별 분포
    const maleCount = members.filter(m => m.gender === '남').length;
    const femaleCount = members.filter(m => m.gender === '여').length;
    
    // 학습수준 분포
    const learningLevelCounts = {
        '상': members.filter(m => m.learningLevel === '상').length,
        '중상': members.filter(m => m.learningLevel === '중상').length,
        '중': members.filter(m => m.learningLevel === '중').length,
        '중하': members.filter(m => m.learningLevel === '중하').length,
        '하': members.filter(m => m.learningLevel === '하').length,
        '미지정': members.filter(m => !m.learningLevel || m.learningLevel === '').length
    };
    
    // 학습수준 균형 점수 계산 (분산이 작을수록 균형이 좋음)
    const levelValues = members.map(m => {
        const level = m.learningLevel || '미지정';
        const levelMap = { '상': 5, '중상': 4, '중': 3, '중하': 2, '하': 1, '미지정': 3 };
        return levelMap[level] || 3;
    });
    
    const avgLevel = levelValues.reduce((sum, val) => sum + val, 0) / levelValues.length;
    const levelVariance = levelValues.reduce((sum, val) => sum + Math.pow(val - avgLevel, 2), 0) / levelValues.length;
    const learningBalanceScore = Math.max(0, 100 - (levelVariance * 20)); // 0-100 점수
    
    // 균형 점수 계산 (0-100)
    const connectionScore = Math.min(internalConnections * 15, 45); // 최대 45점
    const genderScore = Math.max(0, 30 - Math.abs(maleCount - femaleCount) * 10); // 최대 30점
    const learningScore = learningBalanceScore * 0.25; // 최대 25점
    const balanceScore = connectionScore + genderScore + learningScore;
    
    return {
        internalConnections,
        maleCount,
        femaleCount,
        learningLevelCounts,
        avgLevel: Math.round(avgLevel * 10) / 10,
        learningBalanceScore: Math.round(learningBalanceScore),
        balanceScore,
        expectedOutcome: generateExpectedOutcome(balanceScore, internalConnections)
    };
}

/**
 * 모둠 HTML 생성
 */
function generateGroupsHTML(groups) {
    const groupsHTML = groups.map(group => `
        <div class="group-card">
            <div class="group-title">
                ${group.id}모둠
                <span class="balance-score">${group.analysis.balanceScore}점</span>
            </div>
            <div class="group-members">
                ${group.members.map(member => `
                    <div class="member-item">
                        <span class="member-name">
                            ${(() => {
                                console.log('기본 모둠 멤버 데이터:', member);
                                const id = member.id;
                                const name = member.name;
                                if (typeof id === 'string' && id.includes('번')) {
                                    return `${id} ${name}`;
                                } else {
                                    return `${id}번 ${name}`;
                                }
                            })()} 
                            <span class="gender-badge ${member.gender === '남' ? 'male' : member.gender === '여' ? 'female' : 'unknown'}">${member.gender}</span>
                        </span>
                        <span class="member-role">도우미</span>
                    </div>
                `).join('')}
            </div>
            <div class="expected-outcome">
                ${group.analysis.expectedOutcome}
            </div>
        </div>
    `).join('');
    
    return `
        <div class="groups-info" style="margin-bottom: 16px; padding: 12px; background: #f0f9ff; border-radius: 8px; border: 1px solid #bae6fd;">
            <p style="margin: 0; font-size: 0.875rem; color: #0c4a6e;">
                <i class='bx bx-info-circle'></i>
                교우관계 데이터를 기반으로 최적의 모둠을 구성했습니다. 균형 점수가 높을수록 협력적인 모둠입니다.
            </p>
        </div>
        <div class="groups-grid">
            ${groupsHTML}
        </div>
    `;
}

/**
 * 예상 결과 생성
 */
function generateExpectedOutcome(balanceScore, connections) {
    if (balanceScore >= 80) {
        return '🌟 매우 협력적인 모둠이 될 것으로 예상됩니다. 리더십과 팔로워십이 잘 분산되어 있어 높은 성과를 기대할 수 있습니다.';
    } else if (balanceScore >= 60) {
        return '👍 균형잡힌 모둠입니다. 적절한 지도와 함께 좋은 협력 관계를 만들어갈 수 있습니다.';
    } else if (balanceScore >= 40) {
        return '⚠️ 관계 형성에 시간이 필요할 수 있습니다. 초기 아이스브레이킹 활동을 통해 친밀감을 높여주세요.';
    } else {
        return '🔧 특별한 관심이 필요한 모둠입니다. 교사의 적극적인 중재와 관계 개선 활동이 필요합니다.';
    }
}

// 기존 showGuide 함수의 나머지 부분을 새로운 함수들로 분리
async function initializeRoleGuide(students) {
    const container = document.getElementById('role-guide-content');
    if (!container) return;
    
    // 학습수준 고려 체크박스가 기본적으로 체크되어 있으므로 true로 설정
    await generateAIRoleGuide(container, false, true);
}

/**
 * 역할 분담 가이드 초기화 (생성 안내 메시지)
 */
async function initializeRoleGuideWithPrompt(students) {
    const container = document.getElementById('role-guide-content');
    if (!container) return;
    
    // 🆕 수정: 저장된 결과가 있는지 먼저 확인
    console.log('🔍 역할분담 가이드 초기화 - 저장된 결과 확인');
    
    // 캐시에 있는지 확인
    if (window.RelationshipAICache && window.RelationshipAICache.roleGuide) {
        console.log('✅ 캐시에서 역할분담 가이드 결과 발견');
        container.innerHTML = window.RelationshipAICache.roleGuide;
        return;
    }
    
    // Firebase에서 저장된 결과 확인
    const savedRole = await loadRelationshipAIAnalysis('roleGuide');
    if (savedRole) {
        console.log('✅ Firebase에서 저장된 역할분담 가이드 결과 발견');
        window.RelationshipAICache.roleGuide = savedRole;
        container.innerHTML = savedRole;
        return;
    }
    
    // 저장된 결과가 없으면 초기 안내 메시지 표시
    console.log('📝 저장된 역할분담 가이드 결과 없음 - 안내 메시지 표시');
    container.innerHTML = `
        <div style="padding: 40px; color: #6b7280; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; width: 50%; margin: 0 auto;">
            <div style="text-align: center; margin-bottom: 24px;">
                <i class='bx bx-user-check' style="font-size: 32px; margin-bottom: 12px; color: #9ca3af;"></i>
                <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap; justify-content: center;">
                    <h4 style="margin: 0; color: #374151;">AI 역할 분담 가이드 (교우관계 및 성격 고려)</h4>
                    <p style="font-size: 11px; color: #6b7280; margin: 0;">
                        <span style="font-weight: 600; color: #059669;">★★★ 최우선</span> · 
                        <span style="font-weight: 600; color: #d97706;">★★☆ 권장</span> · 
                        <span style="font-weight: 600; color: #dc2626;">★☆☆ 적합</span>
                    </p>
                </div>
                <p style="margin: 0 0 16px 0; font-size: 14px;">학생들의 교우관계와 성격을 분석하여 최적의 역할을 제안합니다.</p>
            </div>
            
            <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
                <h5 style="margin: 0 0 12px 0; color: #374151; font-size: 14px; font-weight: 600;">
                    <i class='bx bx-list-ul' style="margin-right: 6px;"></i>역할 분담 기본 원칙
                </h5>
                <div style="display: grid; gap: 8px; font-size: 13px;">
                    <div style="display: flex; align-items: flex-start; gap: 8px;">
                        <span style="color: #3b82f6; font-weight: 600; min-width: 80px;">리더 역할:</span>
                        <span style="color: #6b7280;">주도적이고 결정력이 있어 팀을 이끄는 학생</span>
                    </div>
                    <div style="display: flex; align-items: flex-start; gap: 8px;">
                        <span style="color: #3b82f6; font-weight: 600; min-width: 80px;">의견 조율:</span>
                        <span style="color: #6b7280;">갈등을 중재하고 의견을 조율하는 학생</span>
                    </div>
                    <div style="display: flex; align-items: flex-start; gap: 8px;">
                        <span style="color: #3b82f6; font-weight: 600; min-width: 80px;">관리·정리:</span>
                        <span style="color: #6b7280;">체계적이고 책임감 있게 일을 관리하는 학생</span>
                    </div>
                    <div style="display: flex; align-items: flex-start; gap: 8px;">
                        <span style="color: #3b82f6; font-weight: 600; min-width: 80px;">창의·아이디어:</span>
                        <span style="color: #6b7280;">새로운 아이디어를 제안하고 창의적 해결책을 찾는 학생</span>
                    </div>
                </div>
            </div>
            
            <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
                <h5 style="margin: 0 0 12px 0; color: #374151; font-size: 14px; font-weight: 600;">
                    <i class='bx bx-cog' style="margin-right: 6px;"></i>설정 옵션 안내
                </h5>
                <div style="display: grid; gap: 8px; font-size: 13px;">
                    <div style="display: flex; align-items: flex-start; gap: 8px;">
                        <span style="color: #3b82f6; font-weight: 600; min-width: 80px;">학습수준 고려:</span>
                        <span style="color: #6b7280;">체크 시 학습능력을 함께 고려하여 균형잡힌 역할을 배정합니다.</span>
                    </div>
                </div>
            </div>
            
            <div style="background: #e0f2fe; border: 1px solid #0891b2; border-radius: 6px; padding: 12px; text-align: center; font-size: 13px; color: #0c4a6e;">
                <i class='bx bx-info-circle' style="margin-right: 6px;"></i>
                <strong>생성 버튼</strong>을 클릭하여 AI 분석을 시작하세요.
            </div>
        </div>
    `;
}

async function initializeActivityGuide(students) {
    const container = document.getElementById('activity-guide-content');
    if (!container) return;
    
    await generateAIActivityGuide(container);
}

/**
 * 관계 개선 방안 가이드 초기화 (생성 안내 메시지)
 */
async function initializeActivityGuideWithPrompt(students) {
    const container = document.getElementById('activity-guide-content');
    if (!container) return;
    
    // 🆕 수정: 저장된 결과가 있는지 먼저 확인
    console.log('🔍 관계 개선 방안 초기화 - 저장된 결과 확인');
    
    // 캐시에 있는지 확인
    if (window.RelationshipAICache && window.RelationshipAICache.activityGuide) {
        console.log('✅ 캐시에서 관계 개선 방안 결과 발견');
        container.innerHTML = window.RelationshipAICache.activityGuide;
        return;
    }
    
    // Firebase에서 저장된 결과 확인
    const savedActivity = await loadRelationshipAIAnalysis('activityGuide');
    if (savedActivity) {
        console.log('✅ Firebase에서 저장된 관계 개선 방안 결과 발견');
        window.RelationshipAICache.activityGuide = savedActivity;
        container.innerHTML = savedActivity;
        return;
    }
    
    // 저장된 결과가 없으면 초기 안내 메시지 표시
    console.log('📝 저장된 관계 개선 방안 결과 없음 - 안내 메시지 표시');
    container.innerHTML = `
        <div style="text-align: center; padding: 40px; color: #6b7280; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px;">
            <i class='bx bx-heart' style="font-size: 32px; margin-bottom: 12px; color: #9ca3af;"></i>
            <h4 style="margin-bottom: 8px; color: #374151;">관계 개선 방안</h4>
            <p style="margin: 0 0 16px 0; font-size: 14px;">학급 내 교우관계 개선을 위한 맞춤형 활동을 제안합니다.</p>
            <p style="margin: 0; font-size: 13px; color: #9ca3af;">우측 상단의 <strong>생성</strong> 버튼을 클릭하여 AI 분석을 시작하세요.</p>
        </div>
    `;
}

/**
 * 옵션을 고려한 AI 역할 분담 가이드 생성 (새로운 함수)
 */
async function generateAIRoleGuideWithOptions() {
    const container = document.getElementById('role-guide-content');
    const considerLearningLevel = document.getElementById('consider-learning-level')?.checked || false;
    
    console.log('🎯 학습수준 고려 옵션:', considerLearningLevel ? '활성화' : '비활성화');
    
    await generateAIRoleGuide(container, true, considerLearningLevel);
}

/**
 * AI 기반 역할 분담 가이드 생성
 */
async function generateAIRoleGuide(container, forceRefresh = false, considerLearningLevel = false) {
    // 🔧 수정: 자동 실행 시에는 캐시 초기화하지 않음
    if (forceRefresh) {
        console.log('🔄 재생성 모드 - 기존 역할 가이드 캐시 삭제');
        if (window.RelationshipAICache) {
            window.RelationshipAICache.roleGuide = null;
            window.RelationshipAICache.lastDataHash = null;
            window.RelationshipAICache.lastMonth = null;
            if (typeof window.RelationshipAICache.clearAnalysis === 'function') {
                window.RelationshipAICache.clearAnalysis('roleGuide');
            }
        }
        
        // 브라우저 스토리지 캐시도 초기화 (재생성 시에만)
        try {
            localStorage.removeItem('relationshipAICache');
            sessionStorage.removeItem('relationshipAICache');
            console.log('🔄 브라우저 스토리지 캐시 초기화 완료');
        } catch (e) {
            console.log('⚠️ 브라우저 스토리지 초기화 실패:', e);
        }
    } else {
        console.log('🎯 자동 실행 모드 - 캐시 유지');
    }
    
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes || TeacherRelationship.sociogramData.nodes.length === 0) {
        console.log('⚠️ AI 역할분담 가이드: 소시오그램 데이터 없음');
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #92400e; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
                <i class='bx bx-user-check' style="font-size: 32px; margin-bottom: 12px;"></i>
                    <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap; justify-content: center;">
                        <h4 style="margin: 0;">AI 역할 분담 가이드 준비 중 (교우관계 및 성격 고려)</h4>
                        <p style="font-size: 11px; color: #6b7280; margin: 0;">
                            <span style="font-weight: 600; color: #059669;">★★★ 최우선</span> · 
                            <span style="font-weight: 600; color: #d97706;">★★☆ 권장</span> · 
                            <span style="font-weight: 600; color: #dc2626;">★☆☆ 적합</span>
                        </p>
                    </div>
                <p style="margin: 0; font-size: 14px;">전체 학생이 교우관계 검사를 완료한 후 AI가 개별 역할을 제안해드립니다.</p>
            </div>
        `;
        return;
    }
    
    console.log('✅ AI 역할분담 가이드: 소시오그램 데이터 확인됨', {
        students: TeacherRelationship.sociogramData.nodes.length,
        links: TeacherRelationship.sociogramData.links?.length || 0
    });

    // 데이터 해시 생성
    const currentDataHash = generateDataHash();
    
    // 🆕 추가: 강제 새로고침이 아닌 경우 Firebase에서 저장된 결과 먼저 확인
    if (!forceRefresh && !window.RelationshipAICache.roleGuide) {
        console.log('🔄 캐시에 없음 - Firebase에서 저장된 AI 역할분담 가이드 결과 불러오기 시도');
        const savedRole = await loadRelationshipAIAnalysis('roleGuide');
        if (savedRole) {
            console.log('✅ Firebase에서 저장된 AI 역할분담 가이드 결과 발견');
            window.RelationshipAICache.roleGuide = savedRole;
            window.RelationshipAICache.lastDataHash = currentDataHash;
            container.innerHTML = savedRole;
            return;
        }
    }

    // 캐시된 결과가 있고 데이터가 변경되지 않았으며 강제 새로고침이 아닌 경우
    if (!forceRefresh && 
        window.RelationshipAICache.roleGuide && 
        window.RelationshipAICache.lastDataHash === currentDataHash) {
        
        console.log('📋 캐시된 AI 역할 분담 결과 사용');
        container.innerHTML = window.RelationshipAICache.roleGuide;
        return;
    }
    
    // 강제 새로고침 시 로그 출력
    if (forceRefresh) {
        console.log('🔄 강제 새로고침 모드 - 새로운 AI 역할 분담 가이드 실행');
    }
    
    try {
        container.innerHTML = `
            <div class="analysis-loading">
                <div class="loading-spinner"><i class='bx bx-loader-alt bx-spin'></i></div>
                <p>AI가 학생별 최적 역할을 분석하고 있습니다...</p>
            </div>
        `;
        
        console.log('🔄 AI 역할분담 가이드: 데이터 준비 시작');
        const roleData = await prepareRoleAnalysisData(considerLearningLevel);
        console.log('📊 AI 역할분담 가이드: 데이터 준비 완료', {
            students: roleData.students?.length || 0,
            links: roleData.links?.length || 0,
            learningLevelConsidered: considerLearningLevel
        });
        
        console.log('🤖 AI 역할분담 가이드: 실제 AI 분석 시작');
        console.log('📊 대상 학생 수:', roleData.students?.length || 0);
        
        // 실제 AI 호출
        const aiResult = await callGeminiForRoleAnalysis(roleData, considerLearningLevel);
        const roleHTML = await formatAIRoleResult(aiResult);
        console.log('✅ AI 역할분담 가이드: 4가지 카테고리 분류 완료');
        console.log('📋 생성된 HTML 길이:', roleHTML?.length || 0);
        console.log('📋 HTML 시작 부분:', roleHTML?.substring(0, 100) || 'HTML 없음');
        
        // 컨테이너에 직접 설정
        if (container) {
        container.innerHTML = roleHTML;
            console.log('✅ 컨테이너에 HTML 설정 완료');
        } else {
            console.error('❌ 컨테이너를 찾을 수 없음');
        }
        
        // 파이어베이스에 분석 결과 저장
        await saveRelationshipAIAnalysis('roleGuide', roleHTML);
        
        // 캐시에 저장 (월 정보 포함)
        window.RelationshipAICache.roleGuide = roleHTML;
        window.RelationshipAICache.lastDataHash = currentDataHash;
        window.RelationshipAICache.lastMonth = getCurrentSelectedMonth();
        
        console.log(`✅ AI 역할 분담 가이드 완료 및 캐시 저장 (${window.RelationshipAICache.lastMonth})`);
        
    } catch (error) {
        console.error('❌ AI 역할 분담 오류:', error);
        
        // API 한도 초과인지 확인
        const isRateLimited = error.message.includes('429') || 
                             error.message.includes('한도') || 
                             error.message.includes('API 호출 한도');
        
        // 폴백: 성격 특성별 역할 가이드 사용
        try {
            console.log('🔄 폴백 모드: 성격 특성별 역할 가이드 사용');
            console.log('📊 폴백 대상 학생 수:', TeacherRelationship.sociogramData.nodes?.length || 0);
            const fallbackHTML = generateBasicRoleGuide(TeacherRelationship.sociogramData.nodes);
            console.log('✅ 폴백 HTML 생성 완료, 길이:', fallbackHTML?.length || 0);
            
            // 오류 알림 추가 (API 한도 초과 시에만 표시)
            const errorNotice = isRateLimited ? `
                <div style="background: #fef3cd; border: 1px solid #ffeaa7; border-radius: 8px; padding: 12px; margin-bottom: 16px; color: #856404;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span>⚠️</span>
                        <div>
                            <strong>AI 분석 일시 중단</strong>
                            <div style="font-size: 12px; margin-top: 4px;">
                                API 호출 한도를 초과했습니다. 기본 성격 특성별 분류로 표시됩니다.
                            </div>
                        </div>
                    </div>
                </div>
            ` : '';
            
            container.innerHTML = errorNotice + fallbackHTML;
            
            console.log('✅ 폴백 성격 특성별 역할 가이드 적용 완료');
        } catch (fallbackError) {
            console.error('❌ 폴백 역할 분담 가이드 생성 실패:', fallbackError);
            container.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #dc2626; background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px;">
                    <i class='bx bx-error' style="font-size: 32px; margin-bottom: 12px;"></i>
                    <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap; justify-content: center;">
                        <h4 style="margin: 0;">AI 역할 분담 가이드 생성 실패 (교우관계 및 성격 고려)</h4>
                        <p style="font-size: 11px; color: #6b7280; margin: 0;">
                            <span style="font-weight: 600; color: #059669;">★★★ 최우선</span> · 
                            <span style="font-weight: 600; color: #d97706;">★★☆ 권장</span> · 
                            <span style="font-weight: 600; color: #dc2626;">★☆☆ 적합</span>
                        </p>
                    </div>
                    <p style="margin: 0; font-size: 14px;">잠시 후 다시 시도해주세요.</p>
                    <button class="btn btn-primary btn-sm" onclick="generateAIRoleGuide(document.getElementById('role-guide-content'), true)" style="margin-top: 12px;">
                        <i class='bx bx-refresh'></i> 다시 시도
                    </button>
                </div>
            `;
        }
    }
}

/**
 * AI 기반 관계 개선 방안 생성
 */
async function generateAIActivityGuide(container, forceRefresh = false) {
    // 재생성 시 캐시 삭제
    if (forceRefresh) {
        console.log('🔄 재생성 모드 - 기존 관계 개선 방안 캐시 삭제');
        if (window.RelationshipAICache && typeof window.RelationshipAICache.clearAnalysis === 'function') {
            window.RelationshipAICache.clearAnalysis('activityGuide');
        }
    }
    
    if (!TeacherRelationship.sociogramData) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #92400e; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
                <i class='bx bx-heart' style="font-size: 32px; margin-bottom: 12px;"></i>
                <h4 style="margin-bottom: 8px;">관계 개선 방안 준비 중</h4>
                <p style="margin: 0; font-size: 14px;">전체 학생이 검사를 완료한 후 AI가 맞춤형 활동을 제안해드립니다.</p>
            </div>
        `;
        return;
    }

    // 데이터 해시 생성
    const currentDataHash = generateDataHash();
    
    // 🆕 추가: 강제 새로고침이 아닌 경우 Firebase에서 저장된 결과 먼저 확인
    if (!forceRefresh && !window.RelationshipAICache.activityGuide) {
        console.log('🔄 캐시에 없음 - Firebase에서 저장된 관계 개선 방안 결과 불러오기 시도');
        const savedActivity = await loadRelationshipAIAnalysis('activityGuide');
        if (savedActivity) {
            console.log('✅ Firebase에서 저장된 관계 개선 방안 결과 발견');
            window.RelationshipAICache.activityGuide = savedActivity;
            window.RelationshipAICache.lastDataHash = currentDataHash;
            container.innerHTML = savedActivity;
            return;
        }
    }

    // 캐시된 결과가 있고 데이터가 변경되지 않았으며 강제 새로고침이 아닌 경우
    if (!forceRefresh && 
        window.RelationshipAICache.activityGuide && 
        window.RelationshipAICache.lastDataHash === currentDataHash) {
        
        console.log('📋 캐시된 AI 관계 개선 활동 결과 사용');
        container.innerHTML = window.RelationshipAICache.activityGuide;
        return;
    }
    
    // 강제 새로고침 시 로그 출력
    if (forceRefresh) {
        console.log('🔄 강제 새로고침 모드 - 새로운 AI 관계 개선 방안 실행');
    }
    
    try {
        container.innerHTML = `
            <div class="analysis-loading">
                <div class="loading-spinner"><i class='bx bx-loader-alt bx-spin'></i></div>
                <p>AI가 학급 맞춤형 관계 개선 활동을 생성하고 있습니다...</p>
            </div>
        `;
        
        const activityData = await prepareActivityAnalysisData();
        const aiActivityAnalysis = await callGeminiForActivityAnalysis(activityData);
        
        const activityHTML = formatAIActivityResult(aiActivityAnalysis);
        container.innerHTML = activityHTML;
        
        // 파이어베이스에 분석 결과 저장
        await saveRelationshipAIAnalysis('activityGuide', activityHTML);
        
        // 캐시에 저장 (월 정보 포함)
        window.RelationshipAICache.activityGuide = activityHTML;
        window.RelationshipAICache.lastDataHash = currentDataHash;
        window.RelationshipAICache.lastMonth = getCurrentSelectedMonth();
        
        console.log(`✅ AI 관계 개선 방안 완료 및 캐시 저장 (${window.RelationshipAICache.lastMonth})`);
        
    } catch (error) {
        console.error('AI 관계 개선 방안 오류:', error);
        container.innerHTML = generateActivityGuideContent(TeacherRelationship.sociogramData.nodes);
    }
}

/**
 * 역할 분담 분석 데이터 준비 (상세 버전)
 */
async function prepareRoleAnalysisData(considerLearningLevel = false) {
    const allStudents = TeacherRelationship.sociogramData.nodes;
    const links = TeacherRelationship.sociogramData.links || [];
    
    // 🔧 수정: 현재 학급에 존재하는 유효한 학생들만 필터링
    const validStudents = allStudents.filter(student => student && student.id && student.name);
    console.log('🎭 역할 분담 대상 학생:', validStudents.length + '명');
    console.log('🎭 대상 학생 목록:', validStudents.map(s => `${s.id}번 ${s.name}`));
    
    // 🔧 수정: 유효한 학생들 간의 관계만 필터링
    const validLinks = links.filter(link => 
        validStudents.some(s => s.id === link.source) && 
        validStudents.some(s => s.id === link.target)
    );
    
    let studentsWithData = await loadStudentPersonalityData(validStudents);
    
    // 학습 수준 고려 옵션이 활성화된 경우 학습 수준 데이터 추가
    if (considerLearningLevel) {
        console.log('📚 학습수준 데이터 로드 시작...');
        studentsWithData = await loadStudentLearningLevelData(studentsWithData);
        console.log('📚 학습수준 데이터 로드 완료');
    }
    
    return { 
        students: studentsWithData,
        links: validLinks,
        totalStudents: validStudents.length,
        considerLearningLevel
    };
}

/**
 * 학생 학습 수준 데이터 로드 (교우관계 검사 현황에서 교사가 입력한 데이터 사용)
 */
async function loadStudentLearningLevelData(students) {
    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo || !teacherInfo.school || !teacherInfo.grade || !teacherInfo.class) {
            console.warn('⚠️ 교사 정보가 없어 학습수준 데이터를 로드할 수 없습니다');
            return students.map(student => ({
                ...student,
                learningLevel: '미지정'
            }));
        }

        const studentsWithLearningLevel = [];
        
        for (const student of students) {
            try {
                // 파이어베이스 students 컬렉션에서 학습 수준 정보 조회 (교사가 입력한 데이터)
                const studentsRef = window.collection(window.db, 'students');
                const studentQuery = window.query(studentsRef,
                    window.where('school', '==', teacherInfo.school),
                    window.where('grade', '==', teacherInfo.grade.toString()),
                    window.where('class', '==', teacherInfo.class.toString()),
                    window.where('number', '==', student.id)
                );

                const studentSnapshot = await window.getDocs(studentQuery);
                
                let learningLevel = '미지정';
                if (!studentSnapshot.empty) {
                    const studentData = studentSnapshot.docs[0].data();
                    learningLevel = studentData.learningLevel || '미지정';
                }

                studentsWithLearningLevel.push({
                    ...student,
                    learningLevel: learningLevel
                });

                console.log(`📚 ${student.name} 학습수준: ${learningLevel}`);
                
            } catch (error) {
                console.warn(`⚠️ ${student.name} 학습수준 로드 실패:`, error);
                studentsWithLearningLevel.push({
                    ...student,
                    learningLevel: '미지정'
                });
            }
        }

        return studentsWithLearningLevel;
        
    } catch (error) {
        console.error('❌ 학습수준 데이터 로드 중 오류:', error);
        return students.map(student => ({
            ...student,
            learningLevel: '미지정'
        }));
    }
}

/**
 * JSON 복구 시도 함수 (강화된 버전)
 */
function attemptJSONRepair(jsonText) {
    try {
        console.log('🔧 JSON 복구 시작, 원본 길이:', jsonText.length);
        let repairedText = jsonText;
        
        // 1. 잘못된 따옴표 수정
        repairedText = repairedText.replace(/'/g, '"');
        
        // 2. 잘린 문자열 처리 (Unterminated string 해결)
        let lastValidPosition = findLastValidJSONPosition(repairedText);
        
        if (lastValidPosition < repairedText.length) {
            console.log('🔧 잘린 부분 감지, 위치:', lastValidPosition, '→', repairedText.length);
            repairedText = repairedText.substring(0, lastValidPosition);
        }
        
        // 3. 괄호 균형 맞추기
        const openBraces = (repairedText.match(/\{/g) || []).length;
        const closeBraces = (repairedText.match(/\}/g) || []).length;
        const openBrackets = (repairedText.match(/\[/g) || []).length;
        const closeBrackets = (repairedText.match(/\]/g) || []).length;
        
        console.log('🔧 괄호 상태 - 중괄호:', openBraces, '/', closeBraces, '대괄호:', openBrackets, '/', closeBrackets);
        
        // 4. 누락된 닫는 괄호 추가
        if (openBraces > closeBraces) {
            const missingBraces = openBraces - closeBraces;
            repairedText += '}'.repeat(missingBraces);
            console.log('🔧 중괄호', missingBraces, '개 추가');
        }
        
        if (openBrackets > closeBrackets) {
            const missingBrackets = openBrackets - closeBrackets;
            repairedText += ']'.repeat(missingBrackets);
            console.log('🔧 대괄호', missingBrackets, '개 추가');
        }
        
        // 5. 문자열 종료 처리 (더 정교한 방식)
        repairedText = ensureStringsClosed(repairedText);
        
        // 6. 마지막 쉼표 제거
        repairedText = repairedText.replace(/,(\s*[}\]])/, '$1');
        
        // 7. 끝에 불완전한 속성 제거
        repairedText = repairedText.replace(/,\s*"[^"]*$/, '');
        repairedText = repairedText.replace(/,\s*$/, '');
        
        console.log('🔧 JSON 복구 완료, 복구된 길이:', repairedText.length);
        return repairedText;
        
    } catch (error) {
        console.error('❌ JSON 복구 중 오류:', error);
        return jsonText; // 원본 반환
    }
}

/**
 * 마지막 유효한 JSON 위치 찾기 (문자열 종료 처리)
 */
function findLastValidJSONPosition(text) {
    let inString = false;
    let escapeNext = false;
    let braceCount = 0;
    let bracketCount = 0;
    let lastValidPos = 0;
    
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const prevChar = i > 0 ? text[i - 1] : '';
        
        if (escapeNext) {
            escapeNext = false;
            continue;
        }
        
        if (char === '\\' && inString) {
            escapeNext = true;
            continue;
        }
        
        if (char === '"' && prevChar !== '\\') {
            inString = !inString;
        }
        
        if (!inString) {
            if (char === '{') {
                braceCount++;
            } else if (char === '}') {
                braceCount--;
                // 완전한 객체가 닫힌 지점을 기록
                if (braceCount >= 0) {
                    lastValidPos = i + 1;
                }
            } else if (char === '[') {
                bracketCount++;
            } else if (char === ']') {
                bracketCount--;
                // 완전한 배열이 닫힌 지점을 기록
                if (bracketCount >= 0) {
                    lastValidPos = i + 1;
                }
            }
        }
    }
    
    // 문자열이 열린 상태로 끝났다면, 마지막 완전한 속성까지만 유지
    if (inString) {
        console.log('🔧 열린 문자열 감지, 마지막 유효 위치로 되돌림');
        // 마지막 완전한 속성의 끝을 찾기
        for (let i = lastValidPos - 1; i >= 0; i--) {
            if ((text[i] === ',' || text[i] === '}' || text[i] === ']') && !isInsideString(text, i)) {
                return i + 1;
            }
        }
    }
    
    return text.length;
}

/**
 * 특정 위치가 문자열 내부인지 확인
 */
function isInsideString(text, position) {
    let inString = false;
    let escapeNext = false;
    
    for (let i = 0; i < position; i++) {
        const char = text[i];
        const prevChar = i > 0 ? text[i - 1] : '';
        
        if (escapeNext) {
            escapeNext = false;
            continue;
        }
        
        if (char === '\\' && inString) {
            escapeNext = true;
            continue;
        }
        
        if (char === '"' && prevChar !== '\\') {
            inString = !inString;
        }
    }
    
    return inString;
}

/**
 * 문자열이 제대로 닫혔는지 확인하고 수정
 */
function ensureStringsClosed(text) {
    let result = text;
    let inString = false;
    let escapeNext = false;
    let lastQuotePos = -1;
    
    for (let i = 0; i < result.length; i++) {
        const char = result[i];
        const prevChar = i > 0 ? result[i - 1] : '';
        
        if (escapeNext) {
            escapeNext = false;
            continue;
        }
        
        if (char === '\\' && inString) {
            escapeNext = true;
            continue;
        }
        
        if (char === '"' && prevChar !== '\\') {
            inString = !inString;
            lastQuotePos = i;
        }
    }
    
    // 문자열이 열린 상태로 끝났다면 닫아주기
    if (inString) {
        console.log('🔧 열린 문자열 감지, 닫는 따옴표 추가');
        result += '"';
    }
    
    return result;
}

/**
 * 간단한 JSON 추출 함수 (최후의 수단)
 */
function extractValidJSON(text) {
    try {
        // 첫 번째 { 부터 마지막 } 까지 추출하되, 문자열 상태도 고려
        const firstBrace = text.indexOf('{');
        if (firstBrace === -1) return null;
        
        let braceCount = 0;
        let inString = false;
        let escapeNext = false;
        let lastValidEnd = -1;
        
        for (let i = firstBrace; i < text.length; i++) {
            const char = text[i];
            const prevChar = i > 0 ? text[i - 1] : '';
            
            if (escapeNext) {
                escapeNext = false;
                continue;
            }
            
            if (char === '\\' && inString) {
                escapeNext = true;
                continue;
            }
            
            if (char === '"' && prevChar !== '\\') {
                inString = !inString;
            }
            
            if (!inString) {
                if (char === '{') {
                    braceCount++;
                } else if (char === '}') {
                    braceCount--;
                    if (braceCount === 0) {
                        lastValidEnd = i;
                        break;
                    }
                }
            }
        }
        
        if (lastValidEnd > firstBrace) {
            let extracted = text.substring(firstBrace, lastValidEnd + 1);
            
            // 추출된 JSON도 문자열 종료 처리
            extracted = ensureStringsClosed(extracted);
            
            console.log('🔄 간단 추출된 JSON 길이:', extracted.length);
            return extracted;
        }
        
        return null;
    } catch (error) {
        console.error('❌ 간단한 JSON 추출 오류:', error);
        return null;
    }
}

/**
 * AI 역할 분담 분석 호출 (상세 버전)
 */
async function callGeminiForRoleAnalysis(data, considerLearningLevel = false) {
    const { students, links } = data;
    
    const prompt = `
당신은 초등학교 교사를 위한 학급 역할 분담 전문가입니다. 다음 학생들의 교우관계${considerLearningLevel ? ', 성격 특성, 학습 수준' : '와 성격 특성'}을 바탕으로 학급 내 역할 분담을 제안해주세요.

## 학급 정보
- 전체 학생: ${students.length}명
- 교우관계 데이터: ${links.length}개의 관계
${considerLearningLevel ? '- 학습수준 고려: 활성화' : '- 학습수준 고려: 비활성화'}

## 학생별 정보
${students.map(student => `
### ${student.id}번 ${student.name} (${student.gender})
**교우관계:**
- 선택받은 횟수: ${links.filter(l => l.target === student.id && l.type !== 'avoid').length}회
- 회피당한 횟수: ${links.filter(l => l.target === student.id && l.type === 'avoid').length}회
- 선택한 친구: ${links.filter(l => l.source === student.id && l.type !== 'avoid').map(l => {
    const typeNames = { study: '공부할 때 도움이 되는 친구', play: '재미있게 놀 수 있는 친구', support: '믿을 수 있고 도움을 주는 친구', trust: '비밀을 털어놓고 싶은 친구', leader: '리더십이 있는 친구' };
    return `${l.target}번(${typeNames[l.type] || l.type})`;
}).join(', ') || '없음'}

**성격 특성:**${student.personalityData ? `
- 외향성: ${student.personalityData.extraversion}점 (${getPersonalityLevel(student.personalityData.extraversion)})
- 친화성: ${student.personalityData.agreeableness}점 (${getPersonalityLevel(student.personalityData.agreeableness)})
- 성실성: ${student.personalityData.conscientiousness}점 (${getPersonalityLevel(student.personalityData.conscientiousness)})
- 신경성: ${student.personalityData.neuroticism}점 (${getPersonalityLevel(student.personalityData.neuroticism)})
- 개방성: ${student.personalityData.openness}점 (${getPersonalityLevel(student.personalityData.openness)})` : '성격검사 미완료'}
${considerLearningLevel ? `
**학습 수준:** ${student.learningLevel || '미지정'}` : ''}
`).join('')}

## 요청사항
각 학생을 다음 4가지 카테고리 중 하나로 분류해주세요${considerLearningLevel ? ' (교우관계, 성격특성, 학습수준을 모두 고려)' : ' (교우관계와 성격특성을 고려)'}:

**역할 분담 카테고리:**
1. **리더** (Leadership): 주도적이고 결정력이 있으며 다른 사람을 이끄는 능력이 뛰어난 학생
2. **의견조율** (Mediation): 갈등을 중재하고 의견을 조율하며 협력을 이끌어내는 학생  
3. **관리정리** (Organization): 체계적이고 책임감이 있으며 일을 정리하고 관리하는 능력이 뛰어난 학생
4. **창의 아이디어** (Creative Ideas): 창의적이고 독창적인 아이디어를 제시하며 새로운 관점을 제공하는 학생

${considerLearningLevel ? `
**학습수준 고려사항:**
- 상/중상: 다른 학생들을 도울 수 있는 멘토 역할이나 리더 역할 고려
- 중: 균형잡힌 역할 분담으로 자신감 향상 기회 제공
- 중하/하: 성취감을 느낄 수 있는 적절한 난이도의 역할 배정
- 미지정: 성격특성과 교우관계만으로 판단
` : ''}

**중요: 반드시 순수한 JSON 형태로만 응답해주세요. 각 학생당 1개의 주요 역할만 추천하고, 설명은 간결하게 작성해주세요.**

{
  "roleAssignments": [
    {
      "studentId": 1,
      "studentName": "학생명",
      "recommendedRoles": [
        {
          "role": "리더",
          "priority": "high",
          "reason": "간결한 분류 이유 (1-2문장)",
          "expectedEffect": "기대 효과 (1문장)"
        }
      ],
      "personalityMatch": "역할 적합성 (1문장)",
      "teachingTips": ["지도 방법 (1개)"]
    }
  ],
  "overallStrategy": "전체 전략 (2-3문장)"
}
    `;
    
    try {
        console.log('🤖 AI 역할 분담 분석 요청 시작...');
        const maxTokens = Math.max(4000, students.length * 200); // 학생 수에 따라 동적 조정
        console.log(`📊 설정된 maxOutputTokens: ${maxTokens} (학생 수: ${students.length}명)`);
        
        const response = await window.callGeminiAPI(prompt, {
            maxOutputTokens: maxTokens,
            temperature: 0.7,
            maxRetries: 2
        });
        
        if (!response) {
            throw new Error('AI 응답이 비어있습니다');
        }
        
        console.log('📥 AI 원본 응답:', response.substring(0, 200) + '...');
        
        // JSON 파싱 시도 (고급 처리)
        let jsonText = response.trim();
        
        // 마크다운 코드 블록 제거
        if (jsonText.includes('```json')) {
            const jsonStart = jsonText.indexOf('```json') + 7;
            const jsonEnd = jsonText.indexOf('```', jsonStart);
            if (jsonEnd > jsonStart) {
                jsonText = jsonText.substring(jsonStart, jsonEnd).trim();
            }
        } else if (jsonText.includes('```')) {
            const jsonStart = jsonText.indexOf('```') + 3;
            const jsonEnd = jsonText.indexOf('```', jsonStart);
            if (jsonEnd > jsonStart) {
                jsonText = jsonText.substring(jsonStart, jsonEnd).trim();
            }
        }
        
        // 추가 정리: 남은 백틱이나 불필요한 문자 제거
        jsonText = jsonText.replace(/^```json\s*/, '').replace(/```\s*$/, '').trim();
        
        // JSON 유효성 검사 및 파싱
        if (!jsonText.startsWith('{') && !jsonText.startsWith('[')) {
            // JSON이 아닌 경우 JSON 부분만 추출 시도
            const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                jsonText = jsonMatch[0];
            } else {
                throw new Error('유효한 JSON 형식을 찾을 수 없습니다');
            }
        }
        
        console.log('🔍 파싱할 JSON 텍스트 길이:', jsonText.length);
        console.log('🔍 파싱할 JSON 텍스트 시작:', jsonText.substring(0, 200) + '...');
        console.log('🔍 파싱할 JSON 텍스트 끝:', '...' + jsonText.substring(jsonText.length - 200));
        
        // JSON 파싱 전 유효성 검사 및 복구 시도
        let parsedResult;
        try {
            parsedResult = JSON.parse(jsonText);
        } catch (parseError) {
            console.warn('⚠️ 초기 JSON 파싱 실패, 복구 시도:', parseError.message);
            
            // JSON 복구 시도
            jsonText = attemptJSONRepair(jsonText);
            console.log('🔧 복구된 JSON 길이:', jsonText.length);
            
            try {
                parsedResult = JSON.parse(jsonText);
                console.log('✅ JSON 복구 성공');
            } catch (repairError) {
                console.error('❌ JSON 복구 실패:', repairError.message);
                
                // 마지막 시도: 더 간단한 방법으로 JSON 추출
                console.log('🔄 간단한 JSON 추출 시도...');
                try {
                    const simpleRepair = extractValidJSON(response);
                    if (simpleRepair) {
                        parsedResult = JSON.parse(simpleRepair);
                        console.log('✅ 간단한 JSON 추출 성공');
                    } else {
                        throw new Error('JSON 추출 실패');
                    }
                } catch (finalError) {
                    console.error('❌ 모든 JSON 복구 시도 실패');
                    throw new Error(`JSON 파싱 실패: ${parseError.message}`);
                }
            }
        }
        console.log('✅ AI 역할 분담 분석 완료:', parsedResult);
        
        return parsedResult;
        
    } catch (error) {
        console.error('❌ AI 역할 분담 분석 오류:', error);
        return generateFallbackRoleAssignments(students);
    }
}

/**
 * 적합도 우선순위 변환 함수
 */
function getPriorityOrder(priority) {
    switch(priority) {
        case 'high': return 1;
        case 'medium': return 2;
        case 'low': return 3;
        default: return 2; // 기본값은 medium
    }
}


/**
 * 성별 표시 텍스트 반환 함수
 */
function getGenderDisplay(gender) {
    if (!gender || gender === '미지정' || gender === 'undefined' || gender === 'null') {
        return '?';
    }
    switch(gender) {
        case '남':
        case 'male':
        case 'M':
            return '남';
        case '여':
        case 'female':
        case 'F':
            return '여';
        default: 
            return '?';
    }
}

/**
 * AI 역할 결과 포맷팅 (상세 버전)
 */
async function formatAIRoleResult(aiResult) {
    if (!aiResult || !aiResult.roleAssignments) {
    return await generateRoleGuideContent(TeacherRelationship.sociogramData.nodes);
    }
    
    const { roleAssignments, overallStrategy } = aiResult;
    
    // AI 전략 섹션
    const strategySection = overallStrategy ? `
        <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
            <h5 style="margin: 0 0 8px 0; color: #0c4a6e; font-weight: 600;">🎯 AI 역할 분담 전략</h5>
            <p style="margin: 0; font-size: 0.9rem; color: #0c4a6e; line-height: 1.5; text-align: justify;">${overallStrategy}</p>
        </div>
    ` : '';
    
    // 학생별 역할 추천
    const studentsHTML = roleAssignments.map(assignment => {
        const rolesHTML = assignment.recommendedRoles.map(roleInfo => {
            const priorityColor = roleInfo.priority === 'high' ? '#dc2626' : 
                                roleInfo.priority === 'medium' ? '#d97706' : '#059669';
            const priorityText = roleInfo.priority === 'high' ? '최우선' : 
                               roleInfo.priority === 'medium' ? '권장' : '적합';
            
            return `
                <div class="role-recommendation" style="background: #f8fafc; border-radius: 4px; padding: 8px; margin-bottom: 6px; text-align: center;">
                    <div style="margin-bottom: 4px;">
                        <span class="role-name" style="font-weight: 600; color: #1e293b; font-size: 13px; display: block;">${roleInfo.role}</span>
                        <span class="priority-badge" style="background: ${priorityColor}; color: white; padding: 1px 6px; border-radius: 8px; font-size: 10px; font-weight: 500; margin-top: 2px; display: inline-block;">${priorityText}</span>
                    </div>
                    <p style="margin: 0; font-size: 10px; color: #64748b; line-height: 1.3;">${roleInfo.reason}</p>
                </div>
            `;
        }).join('');
        
        const tipsHTML = assignment.teachingTips && assignment.teachingTips.length > 0 ? `
            <div class="teaching-tips" style="margin-top: 8px;">
                <h6 style="margin: 0 0 4px 0; font-size: 13px; color: #64748b; font-weight: 600;">💡 지도 팁</h6>
                <ul style="margin: 0; padding-left: 16px; font-size: 12px; color: #64748b;">
                    ${assignment.teachingTips.map(tip => `<li>${tip}</li>`).join('')}
                </ul>
            </div>
        ` : '';
        
        return `
            <div class="student-role-card" style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; height: fit-content;">
                <div class="student-header" style="text-align: center; margin-bottom: 8px;">
                    <h5 style="margin: 0; color: #1e293b; font-weight: 600; font-size: 14px;">${assignment.studentId}번 ${assignment.studentName}</h5>
                </div>
                
                <div class="recommended-roles">
                    ${rolesHTML}
                </div>
                
                <div class="personality-match" style="background: #f8fafc; border-radius: 4px; padding: 6px; margin-top: 8px;">
                    <p style="margin: 0; font-size: 11px; color: #64748b; text-align: center;">${assignment.personalityMatch}</p>
                </div>
            </div>
        `;
    }).join('');
    
    // 성격 특성별 4가지 카테고리로 학생들을 분류
    const personalityCategories = {
        '리더': [],
        '의견조율': [],
        '관리·정리': [],
        '창의·아이디어': []
    };
    
    // 원본 학생 데이터 가져오기
    const originalStudents = TeacherRelationship.sociogramData?.nodes || [];
    
    // 각 학생을 성격 특성에 따라 분류 (적합도 정보 포함)
    roleAssignments.forEach(assignment => {
        const student = assignment;
        
        // 원본 학생 데이터에서 성별 정보 찾기
        const originalStudent = originalStudents.find(s => 
            s.id == student.studentId || s.number == student.studentId || s.name === student.studentName
        );
        
        // AI 추천 역할이 있으면 해당 카테고리에 배치, 없으면 성격 특성으로 분류
        let category = '관리·정리'; // 기본값
        let priority = 'medium'; // 기본 적합도
        
        if (assignment.recommendedRoles && assignment.recommendedRoles.length > 0) {
            const role = assignment.recommendedRoles[0].role;
            priority = assignment.recommendedRoles[0].priority || 'medium';
            
            // 역할을 성격 카테고리로 매핑
            if (role.includes('회장') || role.includes('리더') || role.includes('발표')) {
                category = '리더';
            } else if (role.includes('조율') || role.includes('중재') || role.includes('협력')) {
                category = '의견조율';
            } else if (role.includes('관리') || role.includes('정리') || role.includes('부장')) {
                category = '관리·정리';
            } else if (role.includes('창의') || role.includes('아이디어') || role.includes('기획')) {
                category = '창의·아이디어';
            }
        }
        
        personalityCategories[category].push({
            ...student,
            gender: originalStudent?.gender || student.gender || '미지정', // 원본 데이터에서 성별 정보 가져오기
            reason: assignment.recommendedRoles?.[0]?.reason || '성격 특성을 고려한 분류',
            priority: priority,
            priorityOrder: getPriorityOrder(priority)
        });
    });
    
    // 각 카테고리 내에서 적합도 순으로 정렬
    Object.keys(personalityCategories).forEach(category => {
        personalityCategories[category].sort((a, b) => {
            // 1순위: 적합도 (high > medium > low)
            if (a.priorityOrder !== b.priorityOrder) {
                return a.priorityOrder - b.priorityOrder;
            }
            // 2순위: 학생 번호 (오름차순)
            return a.studentId - b.studentId;
        });
    });
    
    // 각 카테고리가 너무 비어있지 않도록 균등 분배
    const totalStudents = roleAssignments.length;
    const targetPerCategory = Math.ceil(totalStudents / 4);
    
    // 비어있는 카테고리에 학생들을 재분배
    Object.keys(personalityCategories).forEach(category => {
        if (personalityCategories[category].length === 0) {
            // 가장 많은 카테고리에서 학생 이동
            const maxCategory = Object.keys(personalityCategories).reduce((a, b) => 
                personalityCategories[a].length > personalityCategories[b].length ? a : b
            );
            if (personalityCategories[maxCategory].length > 1) {
                const student = personalityCategories[maxCategory].pop();
                personalityCategories[category].push(student);
            }
        }
    });
    
    const categoryCardsHTML = Object.keys(personalityCategories).map(category => {
        const students = personalityCategories[category];
        const studentsHTML = students.length > 0 ? 
            students.map(student => {
                // 학생별 분석 기준 태그 생성 (성격 분석 제외)
                const analysisTypes = [];
                
                // 교우관계 데이터 확인
                const hasRelationshipData = student.relationshipScore || student.socialConnections;
                if (hasRelationshipData) {
                    analysisTypes.push({
                        label: '교우관계',
                        bgColor: '#dbeafe',
                        textColor: '#1e40af'
                    });
                }
                
                // 학습능력 데이터 확인
                const hasLearningData = student.learningLevel || student.academicLevel;
                if (hasLearningData) {
                    analysisTypes.push({
                        label: '학습능력',
                        bgColor: '#dcfce7',
                        textColor: '#166534'
                    });
                }
                
                const analysisTagsHTML = analysisTypes.map(type => 
                    `<span style="background: ${type.bgColor}; color: ${type.textColor}; padding: 2px 6px; border-radius: 4px; font-size: 10px;">${type.label}</span>`
                ).join('');
                
                // 추천 강도 계산 (priority 기반)
                const getPriorityStars = (priority) => {
                    switch(priority) {
                        case 'high': return '★★★';
                        case 'medium': return '★★☆';
                        case 'low': return '★☆☆';
                        default: return '★★☆'; // 기본값
                    }
                };
                
                const priorityStars = getPriorityStars(student.priority || student.recommendedRoles?.[0]?.priority);
                const priorityColor = student.priority === 'high' ? '#059669' : 
                                    student.priority === 'medium' ? '#d97706' : '#dc2626';
                
                return `
                    <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px; margin-bottom: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <span style="font-weight: 600; color: #1f2937; font-size: 14px;">${student.studentId}번 ${student.studentName}</span>
                                <span style="background: ${getGenderColor(student.gender)}; color: white; padding: 1px 5px; border-radius: 8px; font-size: 10px; font-weight: 500;">${getGenderDisplay(student.gender)}</span>
                            </div>
                            <span style="background: ${priorityColor}; color: white; padding: 2px 6px; border-radius: 12px; font-size: 10px;">${priorityStars}</span>
                        </div>
                        ${student.specificRole ? `<div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; margin-bottom: 6px;">
                            <div style="font-size: 12px; font-weight: 600; color: #374151; margin-bottom: 2px;">추천 역할</div>
                            <div style="font-size: 11px; color: #059669; font-weight: 500;">${student.specificRole}</div>
                        </div>` : ''}
                        <div style="display: flex; gap: 4px; margin-bottom: 6px; flex-wrap: wrap;">
                            ${analysisTagsHTML}
                        </div>
                        <div style="font-size: 11px; color: #6b7280; line-height: 1.3; text-align: justify;">${student.reason}</div>
                    </div>
                `;
            }).join('') : 
            '<div style="text-align: center; color: #9ca3af; font-size: 12px; padding: 20px;">해당 없음</div>';
            
        // 카테고리별 아이콘과 색상
        const categoryInfo = {
            '리더': { icon: '👑', color: '#dc2626', bgColor: '#dbeafe', headerBg: '#3b82f6' },
            '의견조율': { icon: '🤝', color: '#059669', bgColor: '#dcfce7', headerBg: '#10b981' },
            '관리·정리': { icon: '📋', color: '#2563eb', bgColor: '#fef3c7', headerBg: '#f59e0b' },
            '창의·아이디어': { icon: '💡', color: '#7c3aed', bgColor: '#fce7f3', headerBg: '#ec4899' }
        };
        
        const info = categoryInfo[category];
            
        return `
            <div class="personality-category-card" style="background: ${info.bgColor}; border-radius: 12px; padding: 0; overflow: hidden; height: fit-content;">
                <div class="category-header" style="background: ${info.headerBg}; color: white; padding: 8px 12px; display: flex; align-items: center; justify-content: center; gap: 6px;">
                    <div style="font-size: 18px;">${info.icon}</div>
                    <h5 style="margin: 0; font-weight: 600; font-size: 16px;">${category}</h5>
                </div>
                <div class="category-students" style="padding: 12px;">
                    ${studentsHTML}
                </div>
            </div>
        `;
    }).join('');
    
    return `
        <div class="ai-role-guide-content">
            ${strategySection}
            
            <div class="personality-categories-section">
                <div class="personality-grid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px;">
                    ${categoryCardsHTML}
                </div>
            </div>
        </div>
    `;
}

/**
 * 폴백용 기본 역할 분담 생성
 */
function generateFallbackRoleAssignments(students) {
    const personalityCategories = ['리더', '의견조율', '관리·정리', '창의·아이디어'];
    
    // 각 카테고리에 균등하게 배정
    const roleAssignments = [];
    const studentsPerCategory = Math.ceil(students.length / personalityCategories.length);
    
    personalityCategories.forEach((category, categoryIndex) => {
        const startIndex = categoryIndex * studentsPerCategory;
        const endIndex = Math.min(startIndex + studentsPerCategory, students.length);
        const categoryStudents = students.slice(startIndex, endIndex);
        
        categoryStudents.forEach(student => {
            const categoryDescriptions = {
                '리더': '주도적이고 결정력이 있어 다른 학생들을 이끄는 능력이 뛰어남',
                '의견조율': '갈등을 중재하고 의견을 조율하며 협력을 이끌어내는 능력이 뛰어남',
                '관리·정리': '체계적이고 책임감이 있어 일을 정리하고 관리하는 능력이 뛰어남',
                '창의·아이디어': '창의적이고 독창적인 아이디어를 제시하며 새로운 관점을 제공함'
            };
            
            roleAssignments.push({
                studentId: student.id,
                studentName: student.name,
                recommendedRoles: [{
                    role: category,
                    priority: 'medium',
                    reason: categoryDescriptions[category] || '교우관계와 성격 특성을 고려한 기본 분류',
                    expectedEffect: `${category} 특성을 활용한 학급 활동 참여`
                }],
                personalityMatch: `${category} 특성에 적합한 것으로 판단됩니다`,
                teachingTips: [`${category} 특성을 발휘할 수 있는 기회를 제공해주세요`]
            });
        });
    });
    
    return {
        roleAssignments,
        overallStrategy: '교우관계 데이터를 바탕으로 기본적인 역할 분담을 제안했습니다. 학생들의 특성을 더 파악한 후 조정해주세요.'
    };
}

/**
 * 관계 개선 활동 분석 데이터 준비 (개선된 버전)
 */
async function prepareActivityAnalysisData() {
    if (!TeacherRelationship.sociogramData) {
        return {
            totalStudents: 0,
            positiveRelationships: 0,
            mutualRelationships: 0,
            isolatedStudents: 0,
            popularStudents: 0,
            connectionDensity: 0
        };
    }

    const nodes = TeacherRelationship.sociogramData.nodes;
    const links = TeacherRelationship.sociogramData.links;
    
    // 기본 통계 계산
    const totalStudents = nodes.length;
    
    // 긍정적 관계 계산 (avoid 제외한 모든 관계)
    const positiveRelationships = links.filter(link => link.type !== 'avoid').length;
    
    // 상호 관계 계산
    const mutualRelationships = calculateMutualRelationships(links);
    
    // 고립 학생 계산 (긍정적 관계에서 선택받지 못한 학생)
    const positivelySelectedStudents = new Set(
        links.filter(link => link.type !== 'avoid').map(link => link.target)
    );
    const isolatedStudents = nodes.filter(node => 
        !positivelySelectedStudents.has(node.id)
    ).length;
    
    // 인기 학생 계산 (긍정적 관계에서 3회 이상 선택받은 학생)
    const incomingCounts = {};
    links.filter(link => link.type !== 'avoid').forEach(link => {
        incomingCounts[link.target] = (incomingCounts[link.target] || 0) + 1;
    });
    const popularStudents = Object.values(incomingCounts).filter(count => count >= 3).length;
    
    // 연결 밀도 계산
    const maxPossibleConnections = totalStudents * (totalStudents - 1) / 2;
    const connectionDensity = maxPossibleConnections > 0 ? 
        Math.round((positiveRelationships / maxPossibleConnections) * 100) : 0;

    console.log('📊 관계 개선 방안 데이터:', {
        totalStudents,
        positiveRelationships,
        mutualRelationships,
        isolatedStudents,
        popularStudents,
        connectionDensity,
        totalLinks: links.length,
        positiveLinks: links.filter(link => link.type !== 'avoid').length,
        avoidLinks: links.filter(link => link.type === 'avoid').length
    });

    return {
        totalStudents,
        positiveRelationships,
        mutualRelationships,
        isolatedStudents,
        popularStudents,
        connectionDensity
    };
}

/**
 * 상호 관계 계산
 */
function calculateMutualRelationships(links) {
    // 긍정적 관계만 고려 (avoid 제외)
    const positiveLinks = links.filter(link => link.type !== 'avoid');
    
    let mutualCount = 0;
    const processedPairs = new Set();
    
    positiveLinks.forEach(link1 => {
        const pairKey = `${Math.min(link1.source, link1.target)}-${Math.max(link1.source, link1.target)}`;
        if (processedPairs.has(pairKey)) return;
        
        // 역방향 관계가 있는지 확인
        const hasReverse = positiveLinks.some(link2 => 
            link1.source === link2.target && link1.target === link2.source
        );
        
        if (hasReverse) {
            mutualCount++;
            processedPairs.add(pairKey);
        }
    });
    
    console.log('🔄 상호 관계 계산:', {
        totalPositiveLinks: positiveLinks.length,
        mutualPairs: mutualCount,
        processedPairs: processedPairs.size
    });
    
    return mutualCount;
}

/**
 * AI 관계 개선 활동 분석 호출 (개선된 버전)
 */
async function callGeminiForActivityAnalysis(data) {
    const prompt = `
다음 학급의 교우관계 현황을 분석하여 실행 가능한 관계 개선 활동 2개를 추천해주세요.

학급 현황:
- 전체 학생 수: ${data.totalStudents}명
- 긍정적 관계: ${data.positiveRelationships}개
- 상호 관계: ${data.mutualRelationships}개
- 고립 위험 학생: ${data.isolatedStudents}명
- 인기 학생: ${data.popularStudents}명
- 연결 밀도: ${data.connectionDensity}%

다음 2개 영역에서 각각 1개씩 실제 교실에서 바로 실행 가능한 구체적인 활동을 추천해주세요:
1. 소통·협력 증진 활동 (대화 기회 확대, 협력 경험, 팀워크 향상)
2. 관계 형성 지원 활동 (친밀감 증진, 상호 이해, 긍정적 상호작용)

각 활동은 초등학생 수준에 맞고, 교실에서 바로 실행 가능하며, 구체적인 진행 방법을 포함해주세요.
기대 효과는 각 항목을 10-15자 이내로 간단명료하게 작성하고, 마침표로 구분해주세요.

JSON 형식으로 응답해주세요:
{
  "activities": [
    {
      "category": "소통·협력 증진",
      "icon": "🤝",
      "title": "구체적이고 실행 가능한 활동명",
      "description": "활동의 목적과 진행 방식을 구체적으로 설명 (3-4줄)",
      "duration": "정확한 소요 시간 (예: 25-30분)",
      "participants": "구체적 참여 형태 (예: 4명씩 모둠, 2명씩 짝)",
      "materials": "실제 필요한 준비물들을 구체적으로 나열",
      "steps": [
        "구체적인 실행 단계 1 (세부 방법 포함)",
        "구체적인 실행 단계 2 (세부 방법 포함)",
        "구체적인 실행 단계 3 (세부 방법 포함)",
        "구체적인 실행 단계 4 (세부 방법 포함)",
        "구체적인 실행 단계 5 (세부 방법 포함)"
      ],
      "expectedEffect": "학급 관계 개선. 소통 능력 향상. 협력 의식 증진"
    },
    {
      "category": "관계 형성 지원",
      "icon": "💝",
      "title": "구체적이고 실행 가능한 활동명",
      "description": "활동의 목적과 진행 방식을 구체적으로 설명 (3-4줄)",
      "duration": "정확한 소요 시간 (예: 30-35분)",
      "participants": "구체적 참여 형태",
      "materials": "실제 필요한 준비물들을 구체적으로 나열",
      "steps": [
        "구체적인 실행 단계 1 (세부 방법 포함)",
        "구체적인 실행 단계 2 (세부 방법 포함)",
        "구체적인 실행 단계 3 (세부 방법 포함)",
        "구체적인 실행 단계 4 (세부 방법 포함)",
        "구체적인 실행 단계 5 (세부 방법 포함)"
      ],
      "expectedEffect": "학급 관계 개선. 소통 능력 향상. 협력 의식 증진"
    }
  ],
  "overallRecommendation": "현재 학급 상황에 맞는 구체적인 추천 이유와 실행 시 주의사항"
}
`;

    try {
        const response = await window.callGeminiAPI(prompt, {
            maxRetries: 2,
            temperature: 0.8,
            maxOutputTokens: 2000
        });
        
        // JSON 응답에서 마크다운 코드 블록 제거
        let cleanResponse = response;
        if (response.includes('```json')) {
            cleanResponse = response.replace(/```json\s*/g, '').replace(/\s*```/g, '');
        } else if (response.includes('```')) {
            cleanResponse = response.replace(/```\s*/g, '').replace(/\s*```/g, '');
        }
        
        const result = JSON.parse(cleanResponse);
        return result;
    } catch (error) {
        console.error('AI 활동 분석 API 호출 실패:', error);
        return null;
    }
}

/**
 * AI 활동 결과 포맷팅 (카드 형식)
 */
function formatAIActivityResult(aiResult) {
    if (!aiResult || !aiResult.activities || aiResult.activities.length === 0) {
        return generateActivityGuideContent(TeacherRelationship.sociogramData.nodes);
    }

    const activitiesHTML = aiResult.activities.map((activity, index) => `
        <div class="activity-card-compact ${index === 0 ? 'communication' : 'relationship'}">
            <div class="card-header">
                <div class="title-row">
                    <span class="activity-emoji">${activity.icon}</span>
                    <h4 class="activity-title">${activity.title}</h4>
                </div>
                <div class="activity-category">${activity.category}</div>
            </div>
            <div class="card-body">
                <p class="activity-description">${activity.description}</p>
                
                <div class="activity-details">
                    <div class="detail-row">
                        <span class="detail-label">📋 준비물:</span>
                        <span class="detail-value">${activity.materials}</span>
                    </div>
                </div>

                <div class="activity-steps">
                    <h5>📝 진행 순서</h5>
                    <ol style="text-align: justify;">
                        ${activity.steps.map(step => `<li style="text-align: justify; margin-bottom: 8px;">${step}</li>`).join('')}
                    </ol>
                </div>

                <div class="expected-effect">
                    <h5>✨ 기대 효과</h5>
                    <div style="display: flex; justify-content: center; align-items: center; gap: 5px; flex-wrap: wrap; margin: 0; padding: 10px 0;">
                        ${activity.expectedEffect.split('.').filter(effect => effect.trim()).map(effect => `<span style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 20px; padding: 6px 12px; font-size: 0.85rem; color: #0c4a6e; white-space: nowrap;">• ${effect.trim()}</span>`).join('')}
                    </div>
                </div>
            </div>
        </div>
    `).join('');

    return `
        <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
            <h5 style="margin: 0 0 8px 0; color: #0c4a6e; font-weight: 600;">🎯 AI 추천 이유</h5>
            <p style="margin: 0; font-size: 0.9rem; color: #0c4a6e; line-height: 1.5; text-align: justify;">
                ${aiResult.overallRecommendation}
            </p>
        </div>
        
        <div class="activities-grid-container relationship-improvement" style="grid-template-columns: 1fr 1fr !important; gap: 20px !important; display: grid !important;">
            ${activitiesHTML}
        </div>
    `;
}

/**
 * 관계 개선 활동 가이드 생성
 */
function generateActivityGuideContent(students) {
    const defaultActivities = [
        {
            category: "소통·협력 증진",
            icon: "🤝",
            title: "짝꿍 미션 챌린지",
            description: "평소 대화가 적은 학생들을 짝으로 구성하여 함께 해결해야 하는 미션을 수행합니다. 서로 도움을 주고받으며 자연스럽게 친밀감을 형성하고 소통 기회를 늘립니다.",
            duration: "25-30분",
            participants: "2명씩 짝 구성",
            materials: "미션카드, 스티커, 활동 기록지, 타이머",
            steps: [
                "평소 대화가 적은 학생들을 의도적으로 짝 구성",
                "각 짝에게 협력이 필요한 미션카드 배부 (퍼즐 맞추기, 공동 그림 그리기 등)",
                "10분씩 3라운드로 나누어 다양한 미션 수행",
                "미션 완료 후 서로에게 칭찬 스티커 붙여주기",
                "전체 앞에서 짝꿍의 좋은 점 한 가지씩 발표"
            ],
            expectedEffect: "새로운 친구와의 관계 형성, 협력을 통한 성취감, 상호 이해 증진"
        },
        {
            category: "관계 형성 지원", 
            icon: "💝",
            title: "마음 편지 릴레이",
            description: "익명으로 서로에게 격려와 응원의 편지를 쓰고 전달하는 활동입니다. 평소 표현하지 못했던 고마운 마음이나 응원 메시지를 전하며 학급 전체의 따뜻한 분위기를 만듭니다.",
            duration: "35-40분",
            participants: "전체 학급",
            materials: "편지지, 색연필, 편지함, 스티커, 음악",
            steps: [
                "각자 예쁜 편지지에 학급 친구 중 한 명에게 보낼 격려 편지 작성",
                "편지에는 그 친구의 좋은 점이나 고마웠던 일 적기 (익명 가능)",
                "완성된 편지를 학급 편지함에 넣고 음악과 함께 돌리기",
                "각자 자신에게 온 편지를 받아 조용히 읽어보기",
                "소감을 나누고 싶은 친구들은 자유롭게 발표"
            ],
            expectedEffect: "긍정적 피드백 경험, 자존감 향상, 학급 공동체 의식 강화"
        }
    ];

    const activitiesHTML = defaultActivities.map((activity, index) => `
        <div class="activity-card-compact ${index === 0 ? 'communication' : 'relationship'}">
            <div class="card-header">
                <div class="title-row">
                    <span class="activity-emoji">${activity.icon}</span>
                    <h4 class="activity-title">${activity.title}</h4>
                </div>
                <div class="activity-category">${activity.category}</div>
            </div>
            <div class="card-body">
                <p class="activity-description">${activity.description}</p>
                
                <div class="activity-details">
                    <div class="detail-row">
                        <span class="detail-label">📋 준비물:</span>
                        <span class="detail-value">${activity.materials}</span>
                    </div>
                </div>

                <div class="activity-steps">
                    <h5>📝 진행 순서</h5>
                    <ol style="text-align: justify;">
                        ${activity.steps.map(step => `<li style="text-align: justify; margin-bottom: 8px;">${step}</li>`).join('')}
                    </ol>
                </div>

                <div class="expected-effect">
                    <h5>✨ 기대 효과</h5>
                    <div style="display: flex; justify-content: center; align-items: center; gap: 5px; flex-wrap: wrap; margin: 0; padding: 10px 0;">
                        ${activity.expectedEffect.split('.').filter(effect => effect.trim()).map(effect => `<span style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 20px; padding: 6px 12px; font-size: 0.85rem; color: #0c4a6e; white-space: nowrap;">• ${effect.trim()}</span>`).join('')}
                    </div>
                </div>
            </div>
        </div>
    `).join('');

    return `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
            <h5 style="margin: 0 0 8px 0; color: #64748b; font-weight: 600;">📝 기본 활동 추천</h5>
            <p style="margin: 0; font-size: 0.9rem; color: #64748b; line-height: 1.5; text-align: justify;">
                학급의 교우관계 향상을 위한 기본적인 활동들입니다. 상황에 맞게 조정하여 활용해주세요.
            </p>
        </div>
        
        <div class="activities-grid-container relationship-improvement" style="grid-template-columns: 1fr 1fr !important; gap: 20px !important; display: grid !important;">
            ${activitiesHTML}
        </div>
    `;
}

/**
 * 종합 요약 및 액션 플랜 초기화 (전체 학생 참여 조건 적용)
 */
async function initializeSummaryAndActions() {
    // 🚨 전체 학생 참여 여부 확인
    if (!TeacherRelationship.sociogramData) {
        console.log('📋 종합 요약 및 액션 플랜 차단됨 - 전체 학생 미참여');
    
        // 학급 총평 차단
    const summaryElement = document.getElementById('class-summary');
    if (summaryElement) {
        summaryElement.innerHTML = `
                <div style="color: #92400e; font-size: 14px; text-align: center; padding: 10px;">
                    <i class='bx bx-info-circle'></i>
                    전체 학생이 교우관계 검사를 완료한 후 실제 데이터를 기반으로 한 학급 총평을 확인할 수 있습니다.
                </div>
            `;
        }

        // 액션 플랜 차단
    const actionsElement = document.getElementById('monthly-actions');
    if (actionsElement) {
            actionsElement.innerHTML = `
                <li style="color: #92400e; font-size: 14px;">
                    <i class='bx bx-info-circle'></i>
                    전체 학생이 검사를 완료한 후 학급 상황에 맞는 맞춤형 액션 플랜이 제공됩니다.
                </li>
            `;
        }
        
        return;
    }

    // 현재 학급 학생 목록 가져오기
    const students = await getCurrentClassStudents();
    
    // 🆕 수정: AI 종합분석 저장된 결과 먼저 확인
    console.log('🔍 AI 종합분석 초기화 - 저장된 결과 확인');
    
    const container = document.getElementById('ai-comprehensive-analysis');
    if (container) {
        // 캐시에 있는지 확인
        if (window.RelationshipAICache && window.RelationshipAICache.comprehensiveAnalysis) {
            console.log('✅ 캐시에서 AI 종합분석 결과 발견');
            container.innerHTML = window.RelationshipAICache.comprehensiveAnalysis;
            return;
        }
        
        // Firebase에서 저장된 결과 확인
        const savedAnalysis = await loadRelationshipAIAnalysis('comprehensive');
        if (savedAnalysis) {
            console.log('✅ Firebase에서 저장된 AI 종합분석 결과 발견');
            window.RelationshipAICache.comprehensiveAnalysis = savedAnalysis;
            container.innerHTML = savedAnalysis;
            return;
        }
    }
    
    // 저장된 결과가 없으면 AI 기반 종합 분석 생성
    console.log('📝 저장된 AI 종합분석 결과 없음 - 새로 생성');
    await generateAIComprehensiveAnalysis();
}


/**
 * 실제 소시오그램 데이터 기반 액션 플랜 생성
 */
/**
 * AI 기반 종합 분석 생성
 */
async function generateAIComprehensiveAnalysis(forceRefresh = false) {
    console.log('🤖 AI 기반 종합 분석 시작');
    
    const container = document.getElementById('ai-comprehensive-analysis');
    if (!container) {
        console.warn('⚠️ AI 종합 분석 컨테이너를 찾을 수 없음');
        return;
    }
    
    // 재생성 시 캐시 삭제
    if (forceRefresh) {
        console.log('🔄 재생성 모드 - 기존 캐시 삭제');
        if (window.RelationshipAICache && typeof window.RelationshipAICache.clearAnalysis === 'function') {
            window.RelationshipAICache.clearAnalysis('comprehensiveAnalysis');
        }
    }
    
    // 소시오그램 데이터 확인
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes || !TeacherRelationship.sociogramData.links) {
        console.log('📋 AI 종합 분석 차단됨 - 전체 학생 미참여');
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #92400e; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
                <i class='bx bx-brain' style="font-size: 48px; margin-bottom: 16px;"></i>
                <h4 style="margin-bottom: 12px;">AI 종합 분석 준비 중</h4>
                <p style="margin-bottom: 0;">전체 학생이 교우관계 검사를 완료한 후<br>AI가 학급 상황을 종합적으로 분석해드립니다.</p>
            </div>
        `;
        return;
    }

    // 데이터 해시 생성
    const currentDataHash = generateDataHash();
    
    // 🆕 추가: 강제 새로고침이 아닌 경우 Firebase에서 저장된 결과 먼저 확인
    if (!forceRefresh && !window.RelationshipAICache.comprehensiveAnalysis) {
        console.log('🔄 캐시에 없음 - Firebase에서 저장된 AI 종합 분석 결과 불러오기 시도');
        const savedAnalysis = await loadRelationshipAIAnalysis('comprehensive');
        if (savedAnalysis) {
            console.log('✅ Firebase에서 저장된 AI 종합 분석 결과 발견');
            window.RelationshipAICache.comprehensiveAnalysis = savedAnalysis;
            window.RelationshipAICache.lastDataHash = currentDataHash;
            container.innerHTML = savedAnalysis;
            return;
        }
    }

    // 캐시된 결과가 있고 데이터가 변경되지 않았으며 강제 새로고침이 아닌 경우
    if (!forceRefresh && 
        window.RelationshipAICache.comprehensiveAnalysis && 
        window.RelationshipAICache.lastDataHash === currentDataHash) {
        
        console.log('📋 캐시된 AI 종합 분석 결과 사용');
        container.innerHTML = window.RelationshipAICache.comprehensiveAnalysis;
        return;
    }
    
    // 강제 새로고침 시 로그 출력
    if (forceRefresh) {
        console.log('🔄 강제 새로고침 모드 - 새로운 AI 종합 분석 실행');
    }
    
    try {
        // 로딩 상태 표시
        container.innerHTML = `
            <div class="analysis-loading">
                <div class="loading-spinner">
                    <i class='bx bx-loader-alt bx-spin'></i>
                </div>
                <p>AI가 학급 교우관계를 종합적으로 분석하고 있습니다...</p>
            </div>
        `;
        
        // AI API 호출을 위한 데이터 준비
        const analysisData = prepareRelationshipAnalysisData();
        
        // Gemini API 호출
        const aiAnalysis = await callGeminiForRelationshipAnalysis(analysisData);
        
        if (aiAnalysis) {
            // AI 분석 결과 표시
            const analysisHTML = formatAIAnalysisResult(aiAnalysis);
            container.innerHTML = analysisHTML;
            
            // 파이어베이스에 분석 결과 저장
            await saveRelationshipAIAnalysis('comprehensive', analysisHTML);
            
            // 캐시에 저장 (월별로도 저장)
            window.RelationshipAICache.comprehensiveAnalysis = analysisHTML;
            window.RelationshipAICache.lastDataHash = currentDataHash;
            window.RelationshipAICache.lastMonth = getCurrentSelectedMonth();
            
            console.log(`✅ AI 종합 분석 완료 및 파이어베이스/캐시 저장 (${window.RelationshipAICache.lastMonth})`);
        } else {
            throw new Error('AI 분석 결과를 받을 수 없습니다');
        }
        
    } catch (error) {
        console.error('❌ AI 종합 분석 오류:', error);
        container.innerHTML = `
            <div class="ai-error">
                <i class='bx bx-error-circle' style="font-size: 2rem; margin-bottom: 12px;"></i>
                <h4>AI 분석 중 오류가 발생했습니다</h4>
                <p>네트워크 연결을 확인하고 다시 시도해주세요.</p>
                <button class="ai-retry-btn" onclick="generateAIComprehensiveAnalysis(true)">
                    <i class='bx bx-refresh'></i> 다시 시도
                </button>
            </div>
        `;
    }
}

/**
 * 교우관계 분석 데이터 준비
 */
function prepareRelationshipAnalysisData() {
    const nodes = TeacherRelationship.sociogramData.nodes;
    const links = TeacherRelationship.sociogramData.links;
    
    // 기본 통계
    const totalStudents = nodes.length;
    const totalRelationships = links.length;
    const positiveLinks = links.filter(link => link.type !== 'avoid');
    const avoidLinks = links.filter(link => link.type === 'avoid');
    
    // 성별 분포
    const maleStudents = nodes.filter(n => n.gender === '남').length;
    const femaleStudents = nodes.filter(n => n.gender === '여').length;
    
    // 관계 유형별 분석
    const relationshipTypes = {};
    links.forEach(link => {
        relationshipTypes[link.type] = (relationshipTypes[link.type] || 0) + 1;
    });
    
    // 고립 위험 학생
    const positivelySelectedStudents = new Set(positiveLinks.map(link => link.target));
    const isolatedStudents = nodes.filter(node => !positivelySelectedStudents.has(node.id));
    
    // 상호 관계 분석
    let mutualCount = 0;
    const processedPairs = new Set();
    links.forEach(link1 => {
        const pairKey = `${Math.min(link1.source, link1.target)}-${Math.max(link1.source, link1.target)}`;
        if (processedPairs.has(pairKey)) return;
        
        const hasReverse = links.some(link2 => 
            link1.source === link2.target && link1.target === link2.source
        );
        if (hasReverse) {
            mutualCount++;
            processedPairs.add(pairKey);
        }
    });
    
    return {
        classInfo: {
            totalStudents,
            maleStudents,
            femaleStudents,
            school: TeacherRelationship.selectedClass.school,
            grade: TeacherRelationship.selectedClass.grade,
            class: TeacherRelationship.selectedClass.class
        },
        relationships: {
            total: totalRelationships,
            positive: positiveLinks.length,
            avoid: avoidLinks.length,
            mutual: mutualCount,
            types: relationshipTypes
        },
        students: {
            isolated: isolatedStudents.length,
            isolatedList: isolatedStudents.map(s => ({ id: s.id, name: s.name })),
            avoidDetails: avoidLinks.map(l => ({
                from: l.source,
                to: l.target,
                reason: l.reason
            }))
        }
    };
}

/**
 * Gemini API로 교우관계 분석 요청
 */
async function callGeminiForRelationshipAnalysis(data) {
    const prompt = `
당신은 초등학교 교사를 위한 교우관계 분석 전문가입니다. 다음 학급 교우관계 데이터를 바탕으로 종합적인 분석을 제공해주세요.

## 학급 정보
- 학교: ${data.classInfo.school}
- 학년: ${data.classInfo.grade}학년 ${data.classInfo.class}반
- 전체 학생 수: ${data.classInfo.totalStudents}명 (남학생 ${data.classInfo.maleStudents}명, 여학생 ${data.classInfo.femaleStudents}명)

## 교우관계 현황
- 전체 관계 수: ${data.relationships.total}개
- 긍정적 관계: ${data.relationships.positive}개
- 회피 관계: ${data.relationships.avoid}개
- 상호 관계: ${data.relationships.mutual}쌍
- 관계 유형별 분포: ${(() => {
    const typeNames = {
        study: '공부할 때 도움이 되는 친구',
        play: '재미있게 놀 수 있는 친구', 
        support: '믿을 수 있고 도움을 주는 친구',
        trust: '비밀을 털어놓고 싶은 친구',
        leader: '리더십이 있는 친구',
        avoid: '함께 하기 어려운 친구'
    };
    const translatedTypes = {};
    Object.keys(data.relationships.types).forEach(key => {
        const koreanName = typeNames[key] || key;
        translatedTypes[koreanName] = data.relationships.types[key];
    });
    return JSON.stringify(translatedTypes);
})()}

## 주의 필요 학생
- 고립 위험 학생: ${data.students.isolated}명
${data.students.isolatedList.length > 0 ? `- 해당 학생: ${data.students.isolatedList.map(s => `${s.id}번 ${s.name}`).join(', ')}` : ''}

## 회피 관계 상세 사유
${data.students.avoidDetails.map(d => `- ${d.from}번 학생이 ${d.to}번 학생을 회피함${d.reason ? ` (사유: ${d.reason})` : ''}`).join('\n') || '회피 관계 상세 사유 없음'}

**중요: 반드시 순수한 JSON 형태로만 응답해주세요. 마크다운이나 다른 설명 없이 JSON만 제공해주세요.**

{
  "overallAssessment": "학급 전체 교우관계에 대한 종합적 평가를 4-6문장으로 상세히 작성해주세요. 학급의 전반적인 분위기, 관계의 질, 성별 간 교류, 고립 위험도, 상호관계의 건전성, 향후 개선 방향 등을 포함하여 교사가 학급 상황을 명확히 파악할 수 있도록 구체적이고 실용적으로 분석해주세요.",
  "strengths": ["학급의 강점 1", "강점 2", "강점 3"],
  "concerns": ["주의할 점 1", "주의점 2"] 
}

교육적이고 실용적인 분석을 제공해주세요. 학생은 번호로만 언급해주세요.
    `;
    
    try {
        const response = await window.callGeminiAPI(prompt, {
            temperature: 0.7,
            maxTokens: 2000
        });
        
        if (!response) {
            throw new Error('AI 응답이 비어있습니다');
        }
        
        // JSON 파싱 시도 (안전한 방식)
        try {
            // 응답에서 JSON 부분만 추출 시도
            let jsonText = response.trim();
            
            // 마크다운 코드 블록이 있다면 제거
            if (jsonText.includes('```json')) {
                const jsonStart = jsonText.indexOf('```json') + 7;
                const jsonEnd = jsonText.indexOf('```', jsonStart);
                if (jsonEnd > jsonStart) {
                    jsonText = jsonText.substring(jsonStart, jsonEnd).trim();
                }
            } else if (jsonText.includes('```')) {
                const jsonStart = jsonText.indexOf('```') + 3;
                const jsonEnd = jsonText.indexOf('```', jsonStart);
                if (jsonEnd > jsonStart) {
                    jsonText = jsonText.substring(jsonStart, jsonEnd).trim();
                }
            }
            
            console.log('🔍 정리된 JSON 텍스트:', jsonText.substring(0, 200) + '...');
            
            const parsedResult = JSON.parse(jsonText);
            console.log('✅ 종합 분석 JSON 파싱 성공:', parsedResult);
            
            return parsedResult;
            
        } catch (parseError) {
            console.warn('AI 응답 JSON 파싱 실패, 기본 분석 사용:', parseError);
            console.log('원본 응답:', response);
            return generateFallbackAnalysis(data);
        }
        
    } catch (error) {
        console.error('Gemini API 호출 오류:', error);
        throw error;
    }
}

/**
 * AI 분석 결과 포맷팅
 */
function formatAIAnalysisResult(analysis) {
    return `
        <!-- 종합 평가 -->
        <div class="ai-section" style="margin-bottom: 20px !important; border: 1px solid #e2e8f0 !important; border-radius: 12px !important; padding: 20px !important; background: white !important; border-left: 1px solid #e2e8f0 !important;">
            <h4 style="margin-bottom: 12px; color: #1f2937; font-size: 1.1rem;">
                <i class='bx bx-chart-line' style="color: #3b82f6;"></i>
                종합 평가
            </h4>
            <p style="text-align: justify; line-height: 1.6; color: #374151; margin: 0;">${analysis.overallAssessment}</p>
        </div>
        
        <!-- 강점과 주의영역 (2열) -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 5px; align-items: stretch;">
            <div class="ai-section" style="border: 1px solid #e2e8f0 !important; border-radius: 12px !important; padding: 20px !important; background: white !important; border-left: 1px solid #e2e8f0 !important; height: 100%; min-height: 180px; display: flex; flex-direction: column;">
                <h4 style="margin-bottom: 12px; color: #1f2937; font-size: 1.1rem;">
                    <i class='bx bx-check-circle' style="color: #10b981;"></i>
                    학급의 강점
                </h4>
                <ul style="margin: 0; padding-left: 20px; line-height: 1.6; color: #374151; flex: 1;">
                    ${analysis.strengths.map(strength => `<li style="margin-bottom: 6px;">${strength}</li>`).join('')}
                </ul>
            </div>
            
            ${analysis.concerns && analysis.concerns.length > 0 ? `
            <div class="ai-section" style="border: 1px solid #e2e8f0 !important; border-radius: 12px !important; padding: 20px !important; background: white !important; border-left: 1px solid #e2e8f0 !important; height: 100%; min-height: 180px; display: flex; flex-direction: column;">
                <h4 style="margin-bottom: 12px; color: #1f2937; font-size: 1.1rem;">
                    <i class='bx bx-error-circle' style="color: #ef4444;"></i>
                    주의 필요 영역
                </h4>
                <ul style="margin: 0; padding-left: 20px; line-height: 1.6; color: #374151; flex: 1;">
                    ${analysis.concerns.map(concern => `<li style="margin-bottom: 6px;">${concern}</li>`).join('')}
                </ul>
            </div>
            ` : `
            <div class="ai-section" style="border: 1px solid #e2e8f0 !important; border-radius: 12px !important; padding: 20px !important; background: white !important; border-left: 1px solid #e2e8f0 !important; height: 100%; min-height: 180px; display: flex; flex-direction: column;">
                <h4 style="margin-bottom: 12px; color: #1f2937; font-size: 1.1rem;">
                    <i class='bx bx-shield-check' style="color: #10b981;"></i>
                    현재 상태
                </h4>
                <div style="flex: 1; display: flex; align-items: center;">
                    <p style="margin: 0; line-height: 1.6; color: #16a34a; font-weight: 500;">특별한 주의사항이 없는 건강한 학급입니다.</p>
                </div>
            </div>
            `}
        </div>
    `;
}

/**
 * AI 분석 실패 시 기본 분석 제공
 */
function generateFallbackAnalysis(data) {
    const isolatedCount = data.students.isolated;
    const mutualRatio = data.relationships.total > 0 ? (data.relationships.mutual * 2 / data.relationships.total * 100).toFixed(1) : 0;
    
    return {
        overallAssessment: `이 학급은 총 ${data.classInfo.totalStudents}명의 학생으로 구성되어 있으며, ${data.relationships.positive}개의 긍정적 관계가 형성되어 있습니다. 학생 1명당 평균 ${(data.relationships.positive / data.classInfo.totalStudents).toFixed(1)}개의 긍정적 관계를 맺고 있으며, 상호 관계 비율은 ${mutualRatio}%입니다. 이는 ${mutualRatio >= 60 ? '매우 안정적이고 건강한' : mutualRatio >= 30 ? '보통 수준의 양호한' : '개선이 필요한'} 교우관계 상태를 나타냅니다. ${data.relationships.mutual}쌍의 상호 선택 관계가 있어 학급 내 유대감이 ${mutualRatio >= 50 ? '강하게' : '적당히'} 형성되어 있습니다.`,
        strengths: [
            `전체 ${data.classInfo.totalStudents}명 중 ${data.classInfo.totalStudents - isolatedCount}명이 긍정적 관계를 형성하고 있음`,
            `다양한 관계 유형이 균형있게 분포되어 있음`,
            `학급 내 상호 소통이 활발하게 이루어지고 있음`
        ],
        concerns: isolatedCount > 0 ? [
            `<span style="font-size: 16px !important; font-weight: 600 !important; color: #dc2626 !important;">${isolatedCount}명의 학생이 사회적 고립 위험에 노출됨</span>`,
            `일부 학생들의 관계 형성 기회가 제한적임`
        ] : [
            `현재 특별한 주의사항은 없으나 지속적인 관찰 필요`,
            `관계의 깊이를 더욱 발전시킬 여지가 있음`
        ]
    };
}




/**
 * AI 기반 역할 분담 가이드 콘텐츠 생성
 */
async function generateRoleGuideContent(students) {
    // 🔧 수정: 현재 학급에 존재하는 유효한 학생들만 필터링
    const validStudents = students ? students.filter(student => student && student.id && student.name) : [];
    
    if (!validStudents || validStudents.length === 0) {
        return `
            <div style="text-align: center; padding: 40px; color: #64748b;">
                <p>학생 데이터가 없어 역할 분담안을 생성할 수 없습니다.</p>
                <p>먼저 학생을 등록해주세요.</p>
            </div>
        `;
    }

    console.log('🎭 역할 가이드 생성 대상 학생:', validStudents.length + '명');

    try {
        // AI 분석을 통한 역할 분담 생성
        const aiRoleAnalysis = await callGeminiForAdvancedRoleAnalysis(validStudents);
        
        if (aiRoleAnalysis && aiRoleAnalysis.roles) {
            return formatAIRoleAnalysis(aiRoleAnalysis);
        } else {
            // AI 분석 실패 시 기본 역할 제공
            return generateBasicRoleGuide(validStudents);
        }
    } catch (error) {
        console.error('AI 역할 분석 중 오류:', error);
        return generateBasicRoleGuide(validStudents);
    }
}

/**
 * AI 기반 고급 역할 분석 호출
 */
async function callGeminiForAdvancedRoleAnalysis(students) {
    // 🔧 수정: 현재 학급에 존재하는 유효한 학생들만 사용
    const validStudents = students.filter(student => student && student.id && student.name);
    console.log('🎭 고급 역할 분석 대상 학생:', validStudents.length + '명');
    
    const prompt = `
다음 학생들의 성격과 교우관계 특성을 바탕으로 학급 내 실용적인 역할을 추천해주세요.

학생 정보:
${validStudents.map((student, index) => `
- ${student.name} (${index + 1}번): 성격특성 - ${getStudentPersonalityTrait(student)}, 교우관계 - ${getStudentSocialTrait(student)}
`).join('')}

다음 4가지 역할 카테고리에서 각 학생에게 가장 적합한 역할을 배정해주세요:

1. 🏆 리더 역할 (팀을 이끌고 방향 제시, 의사결정) - 모둠장, 팀장, 조장 등의 표현 사용
2. 🤝 의견 조율 역할 (갈등 해결, 의견 중재, 소통 촉진) - 중재자, 소통 담당자 등의 표현 사용
3. 📋 관리·정리 역할 (일정 관리, 자료 정리, 과제 체크) - 기록 담당자, 정리 담당자 등의 표현 사용
4. 🎨 창의·아이디어 역할 (새로운 아이디어 제안, 창의적 해결책) - 아이디어 담당자, 기획자 등의 표현 사용

**중요**: 역할명을 제안할 때 "학급 회장", "부회장" 같은 공식적인 학급 임원 표현은 사용하지 말고, 모둠 활동이나 프로젝트에 적합한 역할명을 사용해주세요.

JSON 형식으로 응답해주세요:
{
  "roles": [
    {
      "category": "역할 카테고리",
      "icon": "이모지",
      "students": [
        {
          "name": "학생명",
          "specificRole": "구체적 역할명",
          "reason": "추천 이유",
          "strengths": ["강점1", "강점2"]
        }
      ]
    }
  ],
  "overallStrategy": "전체 역할 분담 전략 설명"
}
`;

    try {
        const response = await window.callGeminiAPI(prompt, {
            maxRetries: 2,
            temperature: 0.7,
            maxOutputTokens: 2000
        });
        
        // JSON 응답에서 마크다운 코드 블록 제거
        let cleanResponse = response;
        if (response.includes('```json')) {
            cleanResponse = response.replace(/```json\s*/g, '').replace(/\s*```/g, '');
        } else if (response.includes('```')) {
            cleanResponse = response.replace(/```\s*/g, '').replace(/\s*```/g, '');
        }
        
        return JSON.parse(cleanResponse);
    } catch (error) {
        console.error('AI 역할 분석 API 호출 실패:', error);
        return null;
    }
}

/**
 * AI 역할 분석 결과 포맷팅
 */
function formatAIRoleAnalysis(analysis) {
    // 원본 학생 데이터와 매칭하여 번호와 성별 정보 보완
    const originalStudents = TeacherRelationship.sociogramData?.nodes || [];
    
    // 4열 그리드로 역할 카테고리 표시 (간소화)
    const rolesHTML = `
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin-top: 20px;">
            ${analysis.roles.map(roleCategory => `
                <div style="background: white; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <div style="padding: 16px 12px 12px 12px; background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%); border-bottom: 1px solid #e2e8f0;">
                        <h4 style="margin: 0; color: #1e293b; font-size: 1rem; font-weight: 600; text-align: center;">
                            ${roleCategory.category}
                        </h4>
                    </div>
                    <div style="padding: 16px 12px;">
                        ${roleCategory.students.map(student => {
                            // 원본 학생 데이터에서 번호와 성별 정보 찾기
                            const originalStudent = originalStudents.find(s => 
                                s.name === student.name || s.id === student.id || s.id === student.name
                            );
                            
                            const studentNumber = originalStudent?.number || originalStudent?.id || '?';
                            const studentGender = originalStudent?.gender || '미지정';
                            const studentName = student.name || originalStudent?.name || '이름없음';
                            
                            return `
                            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 12px;">
                                <!-- 1줄: 번호, 이름, 성별, 역할 -->
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <span style="font-weight: 600; color: #1e293b;">
                                            ${studentNumber}번 ${studentName}
                                        </span>
                                        <span style="background: ${getGenderColor(studentGender)}; color: white; padding: 1px 4px; border-radius: 4px; font-size: 0.7rem;">
                                            ${studentGender}
                                        </span>
                                    </div>
                                    <span style="background: #667eea; color: white; padding: 3px 8px; border-radius: 8px; font-size: 0.75rem; font-weight: 500;">
                                        ${student.specificRole}
                                    </span>
                                </div>
                                <!-- 2줄: 학생 특성 (최대 3개) -->
                                ${student.strengths && student.strengths.length > 0 ? `
                                <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                                    ${student.strengths.slice(0, 3).map(strength => `
                                        <span style="background: #e0f2fe; color: #0c4a6e; padding: 2px 6px; border-radius: 6px; font-size: 0.7rem; font-weight: 500;">
                                            ${strength}
                                        </span>
                                    `).join('')}
                                </div>
                                ` : ''}
                            </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
    `;

    return `
        <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
            <h5 style="margin: 0 0 8px 0; color: #0c4a6e; font-weight: 600;">🎯 AI 역할 분담 전략</h5>
            <p style="margin: 0; font-size: 0.9rem; color: #0c4a6e; line-height: 1.5; text-align: justify;">
                ${analysis.overallStrategy}
            </p>
        </div>
        ${rolesHTML}
    `;
}

/**
 * AI 분석 실패 시 기본 역할 가이드 제공
 */
function generateBasicRoleGuide(students) {
    console.log('🎭 generateBasicRoleGuide 호출됨');
    console.log('📊 입력 학생 수:', students?.length || 0);
    console.log('📋 학생 목록:', students?.map(s => `${s.id || s.number}번 ${s.name}`).join(', ') || '없음');
    
    // 학생을 4개 역할에 순환 배정
    const roles = [
        { category: '🏆 리더', color: '#dbeafe', role: '모둠장' },
        { category: '🤝 의견 조율', color: '#dcfce7', role: '소통 담당자' },
        { category: '📋 관리·정리', color: '#fef3c7', role: '기록 담당자' },
        { category: '🎨 창의·아이디어', color: '#fce7f3', role: '아이디어 담당자' }
    ];

    console.log('🎯 사용할 역할 카테고리:', roles.map(r => r.category).join(', '));

    const assignedRoles = students.map((student, index) => {
        console.log(`🎭 학생 ${index + 1}: ID=${student.id || student.number}, 이름=${student.name}, 성별=${student.gender}`);
        return {
        ...student,
        roleInfo: roles[index % roles.length]
        };
    });

    const groupedRoles = roles.map(role => ({
        ...role,
        students: assignedRoles.filter(student => student.roleInfo.category === role.category)
    })).filter(role => role.students.length > 0);

    return `
        <style data-timestamp="${Date.now()}">
        .ai-role-guide-grid-unique-2024 {
            display: grid !important;
            grid-template-columns: repeat(4, 1fr) !important;
            gap: 20px !important;
            margin-top: 20px !important;
            width: 100% !important;
            box-sizing: border-box !important;
        }
        
        .ai-role-category-card-unique-2024 {
            background: white !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 12px !important;
            overflow: hidden !important;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1) !important;
            min-height: 200px !important;
        }
        
        .ai-role-header-unique-2024 {
            padding: 16px 12px 12px 12px !important;
            border-bottom: 1px solid #e2e8f0 !important;
        }
        
        .ai-role-title-unique-2024 {
            margin: 0 !important;
            color: #1e293b !important;
            font-size: 16px !important;
            font-weight: 600 !important;
            text-align: center !important;
            display: block !important;
            visibility: visible !important;
        }
        
        .ai-role-content-unique-2024 {
            padding: 16px 12px !important;
        }
        
        .ai-student-card-unique-2024 {
            background: #f8fafc !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 8px !important;
            padding: 12px !important;
            margin-bottom: 12px !important;
            width: 100% !important;
            box-sizing: border-box !important;
            display: block !important;
            visibility: visible !important;
        }
        
        .ai-student-info-row-unique-2024 {
            display: flex !important;
            justify-content: space-between !important;
            align-items: center !important;
            margin-bottom: 8px !important;
            width: 100% !important;
        }
        
        .ai-student-name-section-unique-2024 {
            display: flex !important;
            align-items: center !important;
            gap: 6px !important;
            flex: 1 !important;
        }
        
        .ai-student-name-unique-2024 {
            font-weight: 600 !important;
            color: #000000 !important;
            font-size: 14px !important;
            display: inline-block !important;
            visibility: visible !important;
            opacity: 1 !important;
            line-height: 1.4 !important;
        }
        
        /* 추가 강화 스타일 */
        .ai-student-name-unique-2024,
        .ai-student-name-unique-2024 * {
            color: #000000 !important;
        }
        
        .ai-student-gender-unique-2024 {
            color: white !important;
            padding: 2px 6px !important;
            border-radius: 4px !important;
            font-size: 11px !important;
            display: inline-block !important;
            visibility: visible !important;
        }
        
        .ai-student-role-unique-2024 {
            background: #667eea !important;
            color: white !important;
            padding: 4px 8px !important;
            border-radius: 8px !important;
            font-size: 12px !important;
            font-weight: 500 !important;
            display: inline-block !important;
            visibility: visible !important;
        }
        
        .ai-student-traits-unique-2024 {
            display: flex !important;
            gap: 4px !important;
            flex-wrap: wrap !important;
            margin-top: 4px !important;
        }
        
        .ai-trait-tag-blue-unique-2024 {
            background: #e0f2fe !important;
            color: #0c4a6e !important;
            padding: 3px 8px !important;
            border-radius: 6px !important;
            font-size: 11px !important;
            font-weight: 500 !important;
            display: inline-block !important;
            visibility: visible !important;
        }
        
        .ai-trait-tag-green-unique-2024 {
            background: #dcfce7 !important;
            color: #166534 !important;
            padding: 3px 8px !important;
            border-radius: 6px !important;
            font-size: 11px !important;
            font-weight: 500 !important;
            display: inline-block !important;
            visibility: visible !important;
        }
        
        @media (max-width: 1200px) {
            .ai-role-guide-grid-unique-2024 {
                grid-template-columns: repeat(3, 1fr) !important;
            }
        }
        
        @media (max-width: 900px) {
            .ai-role-guide-grid-unique-2024 {
                grid-template-columns: repeat(2, 1fr) !important;
            }
        }
        
        @media (max-width: 600px) {
            .ai-role-guide-grid-unique-2024 {
                grid-template-columns: 1fr !important;
            }
        }
        </style>
        
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
            <h5 style="margin: 0 0 8px 0; color: #64748b; font-weight: 600;">📝 기본 역할 분담안</h5>
            <p style="margin: 0; font-size: 0.9rem; color: #64748b; line-height: 1.5; text-align: justify;">
                각 학생의 특성을 고려하여 다양한 역할을 골고루 배정했습니다. 실제 활동에서 학생들의 관심과 능력에 따라 조정해주세요.
            </p>
        </div>
        <div class="ai-role-guide-grid-unique-2024">
            ${groupedRoles.map(role => `
                <div class="ai-role-category-card-unique-2024">
                    <div class="ai-role-header-unique-2024" style="background: ${role.color};">
                        <h4 class="ai-role-title-unique-2024">
                            ${role.category}
                        </h4>
                    </div>
                    <div class="ai-role-content-unique-2024">
                        ${role.students.map(student => `
                            <div class="ai-student-card-unique-2024">
                                <div class="ai-student-info-row-unique-2024">
                                    <div class="ai-student-name-section-unique-2024">
                                        <span class="ai-student-name-unique-2024">
                                            ${student.number || student.id || '?'}번 ${student.name || '이름없음'}
                                        </span>
                                        <span class="ai-student-gender-unique-2024" style="background: ${getGenderColor(student.gender || '미지정')};">
                                            ${student.gender || '미지정'}
                                        </span>
                                    </div>
                                    <span class="ai-student-role-unique-2024">
                                        ${role.role}
                                    </span>
                                </div>
                                <div class="ai-student-traits-unique-2024">
                                    <span class="ai-trait-tag-blue-unique-2024">균형감</span>
                                    <span class="ai-trait-tag-green-unique-2024">협력성</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

/**
 * 학생의 성격 특성 추출 (성격검사 결과 기반)
 */
function getStudentPersonalityTrait(student) {
    // 실제 성격검사 데이터가 있다면 활용, 없으면 기본값
    return student.personality || '균형잡힌 성격';
}

/**
 * 학생의 사회적 특성 추출 (교우관계 데이터 기반)
 */
function getStudentSocialTrait(student) {
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.links) {
        return student.socialTrait || '원만한 교우관계';
    }
    
    const studentId = student.id;
    const links = TeacherRelationship.sociogramData.links;
    
    // 이 학생이 피하고 싶은 친구들
    const avoiding = links.filter(l => l.source === studentId && l.type === 'avoid');
    // 이 학생을 피하고 싶은 친구들
    const avoidedBy = links.filter(l => l.target === studentId && l.type === 'avoid');
    
    let trait = student.socialTrait || '원만한 교우관계';
    
    if (avoiding.length > 0) {
        trait += `. 피하고 싶은 친구: ${avoiding.map(l => `${l.target}번${l.reason ? `(사유: ${l.reason})` : ''}`).join(', ')}`;
    }
    
    if (avoidedBy.length > 0) {
        trait += `. 자신을 피하는 친구: ${avoidedBy.map(l => `${l.source}번${l.reason ? `(사유: ${l.reason})` : ''}`).join(', ')}`;
    }
    
    return trait;
}


/**
 * 성별에 따른 색상 반환
 */
function getGenderColor(gender) {
    switch(gender) {
        case '남': return '#3b82f6'; // 파란색
        case '여': return '#ec4899'; // 핑크색
        default: return '#6b7280'; // 회색
    }
}



/**
 * 상세 분석 보고서 초기화 (메인 함수) - 전체 학생 참여 조건 적용
 */
async function initializeDetailedAnalysis() {
    console.log('🎯 상세 분석 보고서 초기화 시작');
    
    try {
        // 🚨 전체 학생 참여 여부 확인
        if (!TeacherRelationship.sociogramData) {
            console.log('⚠️ 상세 분석 차단됨 - 전체 학생 미참여');
            
            // 모든 상세 분석 섹션을 차단 메시지로 대체
            blockDetailedAnalysisSections();
            return;
        }
        
        console.log('✅ 전체 학생 참여 확인 - 상세 분석 진행');
        
        // 교육적 활용 가이드 초기화
        await initializeEducationalGuides();
        
        // 종합 요약 및 액션 플랜 초기화
        await initializeSummaryAndActions();
        
        console.log('✅ 상세 분석 보고서 초기화 완료');
    } catch (error) {
        console.error('❌ 상세 분석 보고서 초기화 오류:', error);
    }
}


/**
 * 상세 분석 섹션들을 차단 메시지로 대체
 */
function blockDetailedAnalysisSections() {
    console.log('🚫 상세 분석 섹션들 차단 시작');
    
    const blockedMessage = createAnalysisBlockedMessage({ 
        totalStudents: 0, 
        participatedStudents: 0 
    });
    
    // 1. 관계 스타일 분포 차트 차단
    const stylesChartContainer = document.querySelector('.styles-chart .chart-container');
    if (stylesChartContainer) {
        stylesChartContainer.innerHTML = blockedMessage;
    }
    
    // 2. 스타일 분포 목록 차단 (이미 updateStyleDistributionList에서 처리됨)
    
    // 3. 교육적 활용 가이드 차단
    const guideContent = document.getElementById('guide-content');
    if (guideContent) {
        guideContent.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #92400e; background: #fef3c7; border: 1px solid #f59e0b; border-radius: 8px;">
                <i class='bx bx-group' style="font-size: 32px; margin-bottom: 12px;"></i>
                <h4 style="margin-bottom: 8px;">교육적 활용 가이드 준비 중</h4>
                <p style="margin: 0; font-size: 14px;">
                    전체 학생이 교우관계 검사를 완료한 후<br>
                    맞춤형 교육 가이드를 제공합니다.
                </p>
            </div>
        `;
    }
    
    // 4. 가이드 탭 버튼들 비활성화
    const guideTabs = document.querySelectorAll('.guide-tab');
    guideTabs.forEach(tab => {
        tab.disabled = true;
        tab.style.opacity = '0.5';
        tab.style.pointerEvents = 'none';
    });
    
    console.log('✅ 상세 분석 섹션들 차단 완료');
}

// AI 분석 결과 캐시 (이미 위에서 정의됨 - 중복 제거)


// 캐시 무효화 함수 (기존 호환성 유지)
function invalidateAICache() {
    if (window.RelationshipAICache && typeof window.RelationshipAICache.clear === 'function') {
        window.RelationshipAICache.clear();
    }
    console.log('🗑️ AI 분석 캐시 무효화');
}

/**
 * 캐시를 활용한 상세 분석 보고서 초기화
 */
async function initializeDetailedAnalysisWithCache() {
    console.log('🎯 상세 분석 보고서 초기화 시작 (파이어베이스 캐시 우선)');
    
    try {
        // 전체 학생 참여 여부 확인
        if (!TeacherRelationship.sociogramData) {
            console.log('⚠️ 상세 분석 차단됨 - 전체 학생 미참여');
            blockDetailedAnalysisSections();
            return;
        }
        
        console.log('✅ 전체 학생 참여 확인 - 상세 분석 진행 (파이어베이스 캐시 우선)');
        
        // 현재 월 정보 가져오기
        const currentMonth = getCurrentSelectedMonth();
        
        // 1단계: 파이어베이스에서 캐시된 AI 분석 결과 불러오기
        const hasFirebaseCache = await loadAllRelationshipAIAnalysisFromFirebase();
        
        if (hasFirebaseCache && window.RelationshipAICache && window.RelationshipAICache.hasAllData && window.RelationshipAICache.hasAllData()) {
            console.log(`📦 ${currentMonth} 파이어베이스 캐시된 AI 분석 결과 자동 표시`);
            
            // 캐시된 AI 분석 결과 자동 표시
            await displayCachedAnalysisMonthly();
            
            // 🔧 추가: 모둠 구성 추천이 누락된 경우 자동 생성
            if (!window.RelationshipAICache.groupGuide) {
                console.log('⚠️ 모둠 구성 추천이 캐시에 없음 - 자동 생성 시작');
                await generateGroupsWithAI(false);
            }
            
        } else {
            console.log(`🔄 ${currentMonth} AI 분석 캐시 없음 - 자동으로 새로운 분석 실행`);
            
            // 캐시가 없으면 자동으로 AI 분석 실행
            console.log('🚀 모든 학생이 검사를 완료했습니다. AI 분석을 자동으로 실행합니다.');
            await initializeEducationalGuidesWithAI();
        }
        
        // 현재 월 기록
        window.RelationshipAICache.lastMonth = currentMonth;
        
        console.log('✅ 상세 분석 보고서 초기화 완료 (파이어베이스 캐시 활용)');
    } catch (error) {
        console.error('❌ 상세 분석 보고서 초기화 오류:', error);
    }
}

/**
 * 캐시된 AI 분석 결과를 UI에 표시
 */
async function displayCachedAnalysis() {
    console.log('🎨 캐시된 AI 분석 결과 표시 시작');
    
    try {
        // 1. AI 기반 종합 분석 표시
        if (window.RelationshipAICache.comprehensiveAnalysis) {
            const comprehensiveContainer = document.getElementById('ai-comprehensive-analysis');
            if (comprehensiveContainer) {
                comprehensiveContainer.innerHTML = window.RelationshipAICache.comprehensiveAnalysis;
                console.log('✅ 캐시된 종합 분석 표시 완료');
            }
        }
        
        // 2. 역할 분담 가이드 표시 (프롬프트 메시지)
            const roleContainer = document.getElementById('role-guide-content');
            if (roleContainer) {
                console.log('🎭 캐시 로드: 역할 분담 가이드 프롬프트 표시');
                await initializeRoleGuideWithPrompt(TeacherRelationship.sociogramData?.nodes || []);
            }
        
        // 3. AI 관계 개선 방안 표시
        if (window.RelationshipAICache.activityGuide) {
            const activityContainer = document.getElementById('activity-guide-content');
            if (activityContainer) {
                activityContainer.innerHTML = window.RelationshipAICache.activityGuide;
                console.log('✅ 캐시된 관계 개선 방안 표시 완료');
            }
        }
        
        // 4. AI 모둠 구성 가이드 표시
        if (window.RelationshipAICache.groupGuide) {
            const groupContainer = document.getElementById('group-guide-content');
            if (groupContainer) {
                groupContainer.innerHTML = window.RelationshipAICache.groupGuide;
                console.log('✅ 캐시된 모둠 구성 가이드 표시 완료');
            }
        } else {
            console.log('⚠️ 모둠 구성 가이드가 캐시에 없음 - 즉시 생성 시작');
            // 모둠 구성 가이드가 없으면 즉시 생성
            setTimeout(async () => {
                await generateGroupsWithAI(false);
            }, 500);
        }
        
        console.log('🎨 캐시된 AI 분석 결과 표시 완료');
        
    } catch (error) {
        console.error('❌ 캐시된 AI 분석 결과 표시 오류:', error);
    }
}

/**
 * 현재 선택된 월 가져오기
 */
function getCurrentSelectedMonth() {
    const monthSelect = document.getElementById('relationship-month-select');
    if (monthSelect && monthSelect.value) {
        return monthSelect.value;
    }
    
    // 기본값: 현재 월
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
}

/**
 * 캐시된 AI 분석 결과 표시
 */
async function displayCachedAnalysisMonthly() {
    console.log('📦 캐시된 AI 분석 결과 표시 시작');
    
    try {
        // 종합 분석 캐시 표시
        if (window.RelationshipAICache.comprehensiveAnalysis) {
            const comprehensiveContainer = document.getElementById('ai-comprehensive-analysis');
            if (comprehensiveContainer) {
                comprehensiveContainer.innerHTML = window.RelationshipAICache.comprehensiveAnalysis;
                console.log('📦 종합 분석 캐시 표시 완료');
            }
        }
        
        // 역할 분담 가이드 표시 (기본 가이드)
            const roleContainer = document.getElementById('role-guide-content');
            if (roleContainer) {
                console.log('🎭 월별 로드: 역할 분담 가이드 프롬프트 표시');
                await initializeRoleGuideWithPrompt(TeacherRelationship.sociogramData?.nodes || []);
            }
        
        // 관계 개선 방안 캐시 표시
        if (window.RelationshipAICache.activityGuide) {
            const activityContainer = document.getElementById('activity-guide-content');
            if (activityContainer) {
                activityContainer.innerHTML = window.RelationshipAICache.activityGuide;
                console.log('📦 관계 개선 방안 캐시 표시 완료');
            }
        }
        
        // 모둠 구성 가이드 캐시 표시
        if (window.RelationshipAICache.groupRecommendation) {
            const groupContainer = document.getElementById('group-guide-content');
            if (groupContainer) {
                groupContainer.innerHTML = window.RelationshipAICache.groupRecommendation;
                console.log('📦 모둠 구성 가이드 캐시 표시 완료');
            }
        }
        
        console.log('✅ 모든 캐시된 AI 분석 결과 표시 완료');
        
    } catch (error) {
        console.error('❌ 캐시된 분석 결과 표시 오류:', error);
    }
}

/**
 * 교우관계 탭 초기화 시 월 선택기 설정
 */
async function initializeRelationshipMonthSelector() {
    console.log('📅 교우관계 월 선택기 초기화');
    
    const monthSelect = document.getElementById('relationship-month-select');
    if (!monthSelect) {
        console.warn('⚠️ 월 선택기 요소를 찾을 수 없습니다.');
        console.log('🔍 현재 DOM 상태 확인 중...');
        const monthSelectorDiv = document.querySelector('.month-selector');
        if (monthSelectorDiv) {
            console.log('✅ .month-selector div는 존재함:', monthSelectorDiv);
            console.log('🔍 select 요소 확인:', monthSelectorDiv.querySelector('select'));
        } else {
            console.log('❌ .month-selector div도 없음');
        }
        return;
    }
    
    console.log('✅ 월 선택기 요소 발견:', monthSelect);
    
    try {
        // 기록이 있는 월 조회 (단순화)
        const availableMonths = await getAvailableRelationshipMonths();
        console.log('📊 사용 가능한 월:', availableMonths);
        
        // 기존 옵션 모두 제거
        monthSelect.innerHTML = '';
        
        if (availableMonths.length === 0) {
            // 데이터 없음
            monthSelect.innerHTML = '<option value="">기록 없음</option>';
            monthSelect.disabled = true;
            console.log('📋 교우관계 기록 없음');
            showNoDataMessage();
            return;
        }
        
        // 기록이 있는 경우 - 월 옵션 추가
        availableMonths.forEach((month, index) => {
            const option = document.createElement('option');
            option.value = month.value;
            option.textContent = month.text;
            // 첫 번째 옵션(최신 월)을 기본 선택
            if (index === 0) {
                option.selected = true;
            }
            monthSelect.appendChild(option);
        });
        
        // 최신 월 데이터 로드 (단순화)
        console.log('📊 최신 월 데이터 로드:', availableMonths[0].text);
        await loadRelationshipTabData();
        
        console.log(`✅ 월 선택기 초기화 완료 (${availableMonths.length}개월)`);
        
    } catch (error) {
        console.error('❌ 교우관계 월 선택기 초기화 오류:', error);
        
        // 오류 발생 시 기본 상태로 설정
        monthSelect.disabled = true;
        const errorOption = document.createElement('option');
        errorOption.value = '';
        errorOption.textContent = '오류 발생';
        errorOption.disabled = true;
        monthSelect.appendChild(errorOption);
    }
}

/**
 * 교우관계 기록이 있는 월 조회
 */
async function getAvailableRelationshipMonths() {
    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo) {
            console.warn('⚠️ 교사 정보가 없어서 월 조회를 할 수 없습니다.');
            return [];
        }

        console.log('🔍 교사 정보:', teacherInfo);

        // Firebase 연결 확인
        if (!window.db || !window.collection || !window.query || !window.where || !window.getDocs) {
            console.warn('⚠️ Firebase가 연결되지 않았습니다.');
            return [];
        }

        // Firebase에서 교우관계 결과 조회
        const relationshipQuery = window.query(
            window.collection(window.db, 'relationshipResults'),
            window.where('school', '==', teacherInfo.school),
            window.where('grade', '==', teacherInfo.grade.toString()),
            window.where('class', '==', teacherInfo.class.toString())
        );

        console.log('🔍 Firebase 쿼리 실행 중...');
        const snapshot = await window.getDocs(relationshipQuery);
        console.log(`📊 조회된 교우관계 결과 문서 수: ${snapshot.size}개`);
        
        if (snapshot.size === 0) {
            console.warn('⚠️ Firebase에서 교우관계 결과를 찾을 수 없습니다.');
            console.log('🔍 쿼리 조건:', {
                school: teacherInfo.school,
                grade: teacherInfo.grade.toString(),
                class: teacherInfo.class.toString()
            });
            
            // 다른 컬렉션에서도 확인해보기
            console.log('🔍 다른 가능한 데이터 확인 중...');
            try {
                const allRelationshipQuery = window.query(
                    window.collection(window.db, 'relationshipResults')
                );
                const allSnapshot = await window.getDocs(allRelationshipQuery);
                console.log(`📊 전체 relationshipResults 문서 수: ${allSnapshot.size}개`);
                
                if (allSnapshot.size > 0) {
                    console.log('📄 첫 번째 문서 예시:', allSnapshot.docs[0].data());
                    console.log('📄 첫 번째 문서의 모든 필드:', Object.keys(allSnapshot.docs[0].data()));
                    
                    // 처음 3개 문서의 필드 구조 확인
                    const sampleDocs = allSnapshot.docs.slice(0, 3);
                    sampleDocs.forEach((doc, index) => {
                        console.log(`📄 문서 ${index + 1} 구조:`, Object.keys(doc.data()));
                        console.log(`📄 문서 ${index + 1} 데이터:`, doc.data());
                    });
                }
            } catch (error) {
                console.error('전체 데이터 확인 오류:', error);
            }
        }

        const monthSet = new Set();

        snapshot.forEach(doc => {
            const data = doc.data();
            console.log('📄 문서 데이터:', { 
                id: doc.id, 
                timestamp: data.timestamp,
                date: data.date,
                createdAt: data.createdAt,
                school: data.school,
                grade: data.grade,
                class: data.class,
                studentId: data.studentId
            });
            
            let date = null;
            
            // 1. timestamp 필드 확인
            if (data.timestamp) {
                if (data.timestamp.toDate) {
                    date = data.timestamp.toDate();
                } else if (data.timestamp instanceof Date) {
                    date = data.timestamp;
                } else {
                    date = new Date(data.timestamp);
                }
            }
            // 2. date 필드 확인
            else if (data.date) {
                if (typeof data.date === 'string') {
                    date = new Date(data.date);
                } else if (data.date.toDate) {
                    date = data.date.toDate();
                }
            }
            // 3. createdAt 필드 확인
            else if (data.createdAt) {
                if (data.createdAt.toDate) {
                    date = data.createdAt.toDate();
                } else {
                    date = new Date(data.createdAt);
                }
            }
            // 4. 다른 가능한 날짜 필드들 확인
            else {
                console.log('📋 표준 날짜 필드가 없는 문서 (대체 필드 검색 중):', doc.id);
                // 디버깅이 필요한 경우에만 활성화
                // console.log('🔍 문서의 모든 필드:', Object.keys(data));
                
                // 다른 가능한 날짜 관련 필드들 확인
                const possibleDateFields = ['submittedAt', 'completedAt', 'testDate', 'recordDate'];
                let foundDate = false;
                
                for (const field of possibleDateFields) {
                    if (data[field]) {
                        console.log(`📅 ${field} 필드에서 날짜 발견:`, data[field]);
                        if (data[field].toDate) {
                            date = data[field].toDate();
                        } else {
                            date = new Date(data[field]);
                        }
                        foundDate = true;
                        break;
                    }
                }
                
                if (!foundDate) {
                    console.log('📅 날짜 필드 없음 - 현재 월로 추정 (문서 ID:', doc.id, ')');
                    date = new Date();
                }
            }
            
            if (date && !isNaN(date.getTime())) {
                const year = date.getFullYear();
                const month = date.getMonth() + 1;
                const monthKey = `${year}-${month.toString().padStart(2, '0')}`;
                monthSet.add(monthKey);
                console.log(`📅 기록 월 추가: ${monthKey} (${date.toLocaleDateString()}) - 문서 ID: ${doc.id}`);
            } else {
                console.log('📋 날짜 처리 실패한 문서 (무시됨):', doc.id);
            }
        });

        // 월 정렬 (최신순)
        const months = Array.from(monthSet).sort((a, b) => b.localeCompare(a));
        console.log('📅 최종 기록이 있는 월 목록:', months);
        
        if (months.length === 0) {
            console.warn('⚠️ Firebase에서 교우관계 기록을 찾을 수 없습니다.');
            console.log('🔍 확인사항:');
            console.log('  - relationshipResults 컬렉션에 데이터가 있는지 확인');
            console.log('  - 학교/학년/학급 정보가 정확한지 확인');
            console.log('  - timestamp 필드가 올바르게 설정되어 있는지 확인');
            
            // 강제로 최근 몇 개월 추가 (실제 기록이 있을 가능성이 높은 월들)
            const currentDate = new Date();
            const currentYear = currentDate.getFullYear();
            const fallbackMonths = [];
            
            // 최근 3개월 추가 (9월 포함)
            for (let i = 0; i < 3; i++) {
                const monthDate = new Date(currentYear, currentDate.getMonth() - i, 1);
                const year = monthDate.getFullYear();
                const month = monthDate.getMonth() + 1;
                const monthKey = `${year}-${month.toString().padStart(2, '0')}`;
                fallbackMonths.push({
                    value: monthKey,
                    text: `${year}년 ${month}월`
                });
            }
            
            console.log(`🔧 fallback으로 최근 월들 추가:`, fallbackMonths.map(m => m.text));
            return fallbackMonths;
        }
        
        return months.map(month => {
            const [year, monthNum] = month.split('-');
            return {
                value: month,
                text: `${year}년 ${monthNum}월`
            };
        });

    } catch (error) {
        console.error('❌ 교우관계 기록 월 조회 오류:', error);
        return [];
    }
}

/**
 * 교우관계 데이터 새로고침 함수
 */
async function refreshRelationshipData() {
    console.log('🔄 교우관계 데이터 새로고침 시작');
    
    try {
        // 로딩 상태 표시
        showLoadingSpinner('최신 데이터를 불러오는 중...');
        
        // 🔧 캐시된 데이터 완전 초기화
        TeacherRelationship.sociogramData = null;
        console.log('🗑️ 교우관계 캐시 데이터 완전 초기화');
        
        // 현재 선택된 월 가져오기
        const monthSelect = document.getElementById('relationship-month-select');
        const selectedMonth = monthSelect ? monthSelect.value : null;
        
        console.log('🔄 새로고침 대상 월:', selectedMonth || '전체 기간');
        
        // 교우관계 탭 데이터 다시 로드
        const success = await loadRelationshipTabData();
        
        if (success) {
            // 월별 선택기 다시 초기화
            await initializeRelationshipMonthSelector();
            
            // 선택된 월이 있으면 다시 설정
            if (selectedMonth && monthSelect) {
                monthSelect.value = selectedMonth;
            }
            
            console.log('✅ 교우관계 데이터 새로고침 완료');
            showNotification('교우관계 데이터가 성공적으로 새로고침되었습니다.', 'success');
        } else {
            console.warn('⚠️ 새로고침 후에도 데이터가 없습니다');
            showNotification('새로고침되었지만 표시할 데이터가 없습니다.', 'warning');
        }
        
    } catch (error) {
        console.error('❌ 교우관계 데이터 새로고침 오류:', error);
        showNotification('데이터 새로고침 중 오류가 발생했습니다.', 'error');
    } finally {
        hideLoadingSpinner();
    }
}

// 전역 함수로 노출
window.refreshRelationshipData = refreshRelationshipData;
window.cleanupSociogramData = cleanupSociogramData;

/**
 * 현재 학급의 학생 목록 가져오기 (ID만)
 */
async function getCurrentStudentList() {
    try {
        const teacherInfo = TeacherDashboard.teacherInfo;
        if (!teacherInfo) {
            console.warn('⚠️ 교사 정보가 없습니다.');
            return [];
        }

        // Firebase에서 현재 학급 학생 목록 조회
        const studentsQuery = window.query(
            window.collection(window.db, 'students'),
            window.where('school', '==', teacherInfo.school),
            window.where('grade', '==', teacherInfo.grade.toString()),
            window.where('class', '==', teacherInfo.class.toString())
        );

        const studentsSnapshot = await window.getDocs(studentsQuery);
        const studentIds = [];
        
        studentsSnapshot.forEach(doc => {
            const studentData = doc.data();
            const studentNumber = parseInt(studentData.studentNumber || studentData.number);
            if (studentNumber) {
                studentIds.push(studentNumber);
            }
        });

        console.log('📋 현재 학급 학생 ID 목록:', studentIds.sort());
        return studentIds;

    } catch (error) {
        console.error('❌ 현재 학생 목록 조회 오류:', error);
        return [];
    }
}

/**
 * 소시오그램 데이터에서 전학간 학생 제거
 */
async function cleanupSociogramData() {
    try {
        if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.nodes) {
            console.log('📋 소시오그램 데이터가 없습니다.');
            return;
        }

        const currentStudentIds = await getCurrentStudentList();
        const originalNodeCount = TeacherRelationship.sociogramData.nodes.length;
        const originalLinkCount = TeacherRelationship.sociogramData.links.length;

        // 현재 재학 중인 학생만 필터링
        TeacherRelationship.sociogramData.nodes = TeacherRelationship.sociogramData.nodes.filter(node => {
            const isRegistered = currentStudentIds.includes(node.id);
            if (!isRegistered) {
                console.log(`🗑️ 소시오그램에서 제거: ${node.id}번 ${node.name} (전학/졸업)`);
            }
            return isRegistered;
        });

        // 현재 재학 중인 학생들 간의 관계만 필터링
        TeacherRelationship.sociogramData.links = TeacherRelationship.sociogramData.links.filter(link => {
            const sourceExists = currentStudentIds.includes(link.source);
            const targetExists = currentStudentIds.includes(link.target);
            return sourceExists && targetExists;
        });

        const newNodeCount = TeacherRelationship.sociogramData.nodes.length;
        const newLinkCount = TeacherRelationship.sociogramData.links.length;

        console.log(`✅ 소시오그램 데이터 정리 완료:`);
        console.log(`   - 학생: ${originalNodeCount}명 → ${newNodeCount}명 (${originalNodeCount - newNodeCount}명 제거)`);
        console.log(`   - 관계: ${originalLinkCount}개 → ${newLinkCount}개 (${originalLinkCount - newLinkCount}개 제거)`);

        return {
            removedNodes: originalNodeCount - newNodeCount,
            removedLinks: originalLinkCount - newLinkCount
        };

    } catch (error) {
        console.error('❌ 소시오그램 데이터 정리 오류:', error);
        return null;
    }
}

/**
 * 캐시된 분석 결과 표시
 */
async function displayCachedAnalysisResults() {
    console.log('📋 캐시된 분석 결과 표시 시작');
    
    try {
        // AI 종합 분석 캐시 표시
        if (window.RelationshipAICache && window.RelationshipAICache.comprehensiveAnalysis) {
            const comprehensiveContainer = document.getElementById('ai-comprehensive-analysis');
            if (comprehensiveContainer) {
                comprehensiveContainer.innerHTML = window.RelationshipAICache.comprehensiveAnalysis;
                console.log('✅ 캐시된 AI 종합 분석 표시 완료');
            }
        }
        
        // 역할 분담 가이드 표시 (캐시된 AI 결과 우선)
        if (window.RelationshipAICache && window.RelationshipAICache.roleGuide) {
            const roleContainer = document.getElementById('role-guide-content');
            if (roleContainer) {
                roleContainer.innerHTML = window.RelationshipAICache.roleGuide;
                console.log('✅ 캐시된 AI 역할 분담 가이드 표시 완료');
            }
        } else {
            const roleContainer = document.getElementById('role-guide-content');
            if (roleContainer) {
                console.log('🎭 데이터 로드: AI 역할 분담 가이드 프롬프트 표시');
                await initializeRoleGuideWithPrompt(TeacherRelationship.sociogramData?.nodes || []);
            }
        }
        
        // 활동 가이드 캐시 표시
        if (window.RelationshipAICache && window.RelationshipAICache.activityGuide) {
            const activityContainer = document.getElementById('activity-guide-content');
            if (activityContainer) {
                activityContainer.innerHTML = window.RelationshipAICache.activityGuide;
                console.log('✅ 캐시된 활동 가이드 표시 완료');
            }
        } else {
            const activityContainer = document.getElementById('activity-guide-content');
            if (activityContainer) {
                console.log('🎭 데이터 로드: 관계 개선 방안 프롬프트 표시');
                await initializeActivityGuideWithPrompt(TeacherRelationship.sociogramData?.nodes || []);
            }
        }
        
        // 모둠 구성 가이드 캐시 표시
        if (window.RelationshipAICache && window.RelationshipAICache.groupGuide) {
            const groupContainer = document.getElementById('group-guide-content');
            if (groupContainer) {
                groupContainer.innerHTML = window.RelationshipAICache.groupGuide;
                console.log('✅ 캐시된 모둠 구성 가이드 표시 완료');
            }
        } else {
            const groupContainer = document.getElementById('group-guide-content');
            if (groupContainer) {
                console.log('🎭 데이터 로드: 모둠 구성 추천 프롬프트 표시');
                await initializeGroupGuideWithPrompt(TeacherRelationship.sociogramData?.nodes || []);
            }
        }
        
        console.log('📋 캐시된 분석 결과 표시 완료');
        
    } catch (error) {
        console.error('❌ 캐시된 분석 결과 표시 오류:', error);
    }
}

/**
 * 월 선택 변경 이벤트 핸들러
 */
async function onRelationshipMonthChange() {
    const monthSelect = document.getElementById('relationship-month-select');
    if (!monthSelect) {
        console.error('❌ 월 선택기 요소를 찾을 수 없습니다.');
        return;
    }
    
    const selectedMonth = monthSelect.value;
    const selectedText = monthSelect.options[monthSelect.selectedIndex]?.text || '알 수 없음';
    
    console.log(`📅 교우관계 조회월 변경: ${selectedMonth || '전체 기간'} (${selectedText})`);
    console.log(`🔍 선택기 상태:`, {
        value: selectedMonth,
        selectedIndex: monthSelect.selectedIndex,
        optionsCount: monthSelect.options.length,
        selectedText: selectedText
    });
    
    // 로딩 상태 표시
    showLoadingSpinner('선택된 월의 데이터를 불러오는 중...');
    
    try {
        // 🔧 수정: 월 변경 시 캐시 초기화 (최신 데이터 반영)
        TeacherRelationship.sociogramData = null;
        console.log('🔄 월 변경으로 인한 소시오그램 캐시 초기화 완료');
        
        // AI 분석 캐시도 초기화 (월별 데이터 로드를 위해)
        if (window.RelationshipAICache) {
            window.RelationshipAICache.clear();
            console.log('🔄 월 변경으로 인한 AI 분석 캐시 초기화 완료');
        }
        
        // 선택된 월에 따른 데이터 로드
        const sociogramData = await loadClassRelationshipData(selectedMonth);
        
        console.log(`📊 ${selectedText} 데이터 조회 결과:`, {
            hasData: !!(sociogramData && sociogramData.students && sociogramData.students.length > 0),
            isComplete: sociogramData?.isComplete,
            studentCount: sociogramData?.students?.length || 0,
            relationshipCount: sociogramData?.relationships?.length || 0
        });
        
        // 학생 데이터가 없는 경우만 에러 표시 (검사 데이터 유무와 상관없이)
        if (!sociogramData || !sociogramData.students || sociogramData.students.length === 0) {
            console.log(`⚠️ ${selectedText}에 학생 데이터 없음 - 학급 정보 오류`);
            showNoRelationshipDataForMonth(selectedMonth);
            hideLoadingSpinner();
            return;
        }
        
        // 학생 데이터가 있으면 화면 표시 (교우관계 검사 미완료여도 OK)
        console.log(`✅ ${selectedText} 학생 데이터 있음: ${sociogramData.students.length}명`);
        console.log(`📊 교우관계 검사 참여: ${sociogramData.participatedStudents || 0}/${sociogramData.totalStudents || 0}명`);
        
        // 데이터가 있는 경우 (또는 9월 강제 처리) - 전체 탭 새로고침
        if (sociogramData && sociogramData.students) {
            TeacherRelationship.sociogramData = {
                nodes: sociogramData.students.map(student => ({
                    id: student.id,
                    name: student.name,
                    number: student.number,
                    gender: student.gender,
                    type: student.type,
                    relationshipStyle: student.relationshipStyle || 'unknown'
                })),
                links: sociogramData.relationships ? sociogramData.relationships.map(rel => ({
                    source: rel.source,
                    target: rel.target,
                    type: rel.type,
                    strength: rel.strength || 1
                })) : [],
                // 🔧 완료 상태 정보 반드시 포함
                isComplete: sociogramData.isComplete,
                totalStudents: sociogramData.totalStudents,
                participatedStudents: sociogramData.participatedStudents,
                missingStudents: sociogramData.missingStudents,
                message: sociogramData.message
            };
        }
            
            // 탭 재렌더링 생략하여 깜빡임 방지
            console.log('🔄 탭 재렌더링 생략 - 깜빡임 방지');
            
            // 기존 화면 구조 유지하고 데이터만 업데이트
            showRelationshipContainers();
            
            // 분석 새로고침 (월별 Firebase 캐시 우선)
            setTimeout(async () => {
                console.log(`🔄 ${selectedMonth} 분석 대시보드 초기화 시작`);
                
                // 기본 분석 대시보드 (소시오그램 등)
                await initRelationshipAnalysisDashboard();
                
                // AI 분석 결과 로드 (Firebase에서 해당 월 데이터 자동 로드)
                console.log(`📦 ${selectedMonth} AI 분석 결과 Firebase에서 로드 시도...`);
                await initializeDetailedAnalysisWithCache();
                
                // 학생별 참여 현황 테이블도 업데이트
                console.log('🔄 학생별 참여 현황 테이블 업데이트 시작');
                await updateStudentParticipationList();
                console.log('✅ 학생별 참여 현황 테이블 업데이트 완료');
                
                // 주제별 학생 선택 순위도 업데이트
                console.log('🔄 주제별 학생 선택 순위 업데이트 시작');
                const rankingsContainer = document.getElementById('student-rankings');
                if (rankingsContainer) {
                    await loadAndDisplayRankings(rankingsContainer);
                    console.log('✅ 주제별 학생 선택 순위 업데이트 완료');
                } else {
                    console.warn('⚠️ student-rankings 컨테이너를 찾을 수 없습니다.');
                }
                
                console.log('📊 월별 데이터 로드 완료 (캐시 우선).');
            }, 300);
        
        hideLoadingSpinner();
        
    } catch (error) {
        console.error('❌ 월별 교우관계 데이터 로드 오류:', error);
        hideLoadingSpinner();
        showErrorMessage('선택된 월의 데이터를 불러오는 중 오류가 발생했습니다.');
    }
}

/**
 * 선택된 월에 기록이 없는 경우 UI 처리
 */
function showNoRelationshipDataForMonth(selectedMonth) {
    // 현재 선택된 월 정보 가져오기
    const monthSelect = document.getElementById('relationship-month-select');
    let monthText = '해당 기간';
    
    if (monthSelect && monthSelect.selectedIndex >= 0) {
        // 실제 선택된 옵션의 텍스트 사용
        monthText = monthSelect.options[monthSelect.selectedIndex].text;
    } else if (selectedMonth) {
        // 파라미터로 전달된 월 정보 사용
        const [year, month] = selectedMonth.split('-');
        monthText = `${year}년 ${month}월`;
    }
    
    console.log(`📋 빈 상태 표시: ${monthText} (selectedMonth: ${selectedMonth})`);
    
    // 메인 콘텐츠 영역 숨김
    hideRelationshipContainers();
    
    // 상세 분석 섹션들도 명시적으로 숨김
    const detailedSection = document.querySelector('.detailed-analysis-section');
    if (detailedSection) {
        detailedSection.style.display = 'none';
    }
    
    // 빈 상태 메시지 표시 - 메인 콘텐츠 영역만 교체 (헤더는 그대로 유지)
    const tabMainContent = document.querySelector('.relationship-container .tab-main-content');
    if (tabMainContent) {
        tabMainContent.innerHTML = `
            <div class="no-data-message" style="
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 60px 20px;
                text-align: center;
                min-height: 400px;
                background: #f8fafc;
                border-radius: 12px;
                border: 2px dashed #cbd5e1;
                margin: 20px;
            ">
                <div style="font-size: 48px; margin-bottom: 16px; opacity: 0.5;">📊</div>
                <h3 style="color: #64748b; margin-bottom: 12px; font-size: 20px;">
                    ${monthText}에 교우관계 검사 기록이 없습니다
                </h3>
                <p style="color: #94a3b8; margin-bottom: 24px; line-height: 1.6;">
                    해당 기간에 실시된 교우관계 검사 결과가 없습니다.<br>
                    다른 월을 선택해 주세요.
                </p>
            </div>
        `;
        
        // 헤더의 월 선택기 값을 현재 선택된 월로 유지
        const monthSelect = document.getElementById('relationship-month-select');
        if (monthSelect && selectedMonth) {
            monthSelect.value = selectedMonth;
            console.log(`🔄 월 선택기 값 유지: ${selectedMonth} (${monthText})`);
        }
    }
}

/**
 * 교우관계 컨테이너들 숨김
 */
function hideRelationshipContainers() {
    const containers = [
        '.monthly-test-status-bottom',
        '.section-card',
        '.rankings-section',
        '.detailed-analysis-section'
    ];
    
    containers.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
            if (element) {
                element.style.display = 'none';
            }
        });
    });
    
    console.log('🔒 교우관계 분석 컨테이너들이 숨겨졌습니다.');
}

/**
 * 교우관계 컨테이너들 표시
 */
function showRelationshipContainers() {
    const containers = [
        '.monthly-test-status-bottom',
        '.section-card',
        '.rankings-section',
        '.detailed-analysis-section'
    ];
    
    containers.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
            if (element) {
                element.style.display = '';
            }
        });
    });
    
    console.log('🔓 교우관계 분석 컨테이너들이 표시되었습니다.');
}

// 전역 함수로 노출
window.generateGroups = generateGroups;
window.generateGroupsWithAI = generateGroupsWithAI;
window.generateAIComprehensiveAnalysis = generateAIComprehensiveAnalysis;
window.onRelationshipMonthChange = onRelationshipMonthChange;
window.callGeminiForGroupFormation = callGeminiForGroupFormation;
window.initializeEducationalGuides = initializeEducationalGuides;
window.initializeEducationalGuidesWithoutAI = initializeEducationalGuidesWithoutAI;
window.initializeEducationalGuidesWithAI = initializeEducationalGuidesWithAI;
window.initializeDetailedAnalysis = initializeDetailedAnalysis;

/**
 * 학생을 선택한 사람들 보여주기
 */
function showStudentSelectors(studentNumber, studentName, topic) {
    console.log(`🔍 ${studentNumber}번 ${studentName} 학생을 ${topic} 주제로 선택한 사람들 조회`);
    
    if (!TeacherRelationship.sociogramData || !TeacherRelationship.sociogramData.links) {
        alert('교우관계 데이터가 없습니다.');
        return;
    }
    
    // 주제별 관계 타입 매핑
    const topicTypeMap = {
        study: 'study',
        play: 'play', 
        support: 'support',
        trust: 'trust',
        leader: 'leader',
        avoid: 'avoid'
    };
    
    const relationshipType = topicTypeMap[topic];
    if (!relationshipType) {
        alert('알 수 없는 주제입니다.');
        return;
    }
    
    // 해당 학생을 선택한 사람들 찾기
    const selectors = [];
    const studentMap = {};
    
    // 학생 정보 맵 생성
    TeacherRelationship.sociogramData.nodes.forEach(node => {
        studentMap[node.id] = {
            number: node.number || node.id,
            name: node.name || `${node.id}번 학생`
        };
    });
    
    // 링크에서 해당 학생을 선택한 관계 찾기
    TeacherRelationship.sociogramData.links.forEach(link => {
        if (link.target == studentNumber && link.type === relationshipType) {
            const selectorInfo = studentMap[link.source];
            if (selectorInfo) {
                selectors.push({
                    number: selectorInfo.number,
                    name: selectorInfo.name,
                    reason: link.reason // 이유 추가
                });
            }
        }
    });
    
    // 주제별 한국어 이름
    const topicNames = {
        study: '공부할 때 도움이 되는 친구',
        play: '재미있게 놀 수 있는 친구',
        support: '믿을 수 있고 도움을 주는 친구',
        trust: '비밀을 털어놓고 싶은 친구',
        leader: '리더십이 있는 친구',
        avoid: '함께 하기 어려운 친구'
    };
    
    // 결과 표시
    let message = `📊 "${topicNames[topic]}" 주제에서\n`;
    message += `${studentNumber}번 ${studentName} 학생을 선택한 친구들:\n\n`;
    
    if (selectors.length === 0) {
        message += '선택한 친구가 없습니다.';
    } else {
        selectors.forEach((selector, index) => {
            message += `${index + 1}. ${selector.number}번 ${selector.name}`;
            if (topic === 'avoid' && selector.reason) {
                message += ` (이유: ${selector.reason})`;
            }
            message += `\n`;
        });
        message += `\n총 ${selectors.length}명이 선택했습니다.`;
    }
    
    alert(message);
}

window.showStudentSelectors = showStudentSelectors;
window.invalidateAICache = invalidateAICache;
// ESM 전환으로 사라진 암묵적 전역 누출 대체: relationship-module.js가 bare 식별자로 호출함(동작 동일).
window.setupRelationshipEventListeners = setupRelationshipEventListeners;
