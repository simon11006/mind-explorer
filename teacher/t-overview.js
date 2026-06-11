/**
 * 마음탐험대 - 검사 현황 개요 및 통합 관리 시스템
 * 파일: teacher/t-overview.js
 * 
 * 주요 기능:
 * - 검사 현황 개요 메인 화면
 * - 종합 전문 보고서 (SCT + HTP 통합)
 * - 일괄 보고서 생성/삭제
 * - 통계 및 위험도 분석
 * - AI 결과 통합 관리
 */

// Gemini API 설정 (공통) - 담임교사 API 키 우선 사용
let OVERVIEW_GEMINI_API_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
const OVERVIEW_GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

// 통합 관리용 상태 - 네임스페이스로 감싸기
window.OverviewModule = window.OverviewModule || {};
window.OverviewModule.state = {
    students: [],
    sctTests: [],
    htpTests: [],
    aiResults: {},
    selectedStudent: null,
    selectedTest: null,
    currentQuarter: getCurrentQuarter(),
    viewMode: 'overview'
};

// 분기 정보
const QuarterInfo = {
    1: { name: '1분기 (3-5월)', months: [3, 4, 5] },
    2: { name: '2분기 (6-8월)', months: [6, 7, 8] },
    3: { name: '3분기 (9-11월)', months: [9, 10, 11] },
    4: { name: '4분기 (12-2월)', months: [12, 1, 2] }
};

// 5단계 위험도 체계 (높은 점수가 우수)
const RiskLevels = {
    excellent: { name: '매우 건강함', range: [9, 10], color: '#00BCD4', description: '모든 영역에서 건강한 적응' },
    good: { name: '건강함', range: [7, 8], color: '#8BC34A', description: '대부분 영역에서 적절한 적응' },
    normal: { name: '성장중', range: [5, 6], color: '#F9A825', description: '자연스러운 발달 과정' },
    attention: { name: '관심 필요', range: [3, 4], color: '#F57C00', description: '세심한 관심과 지원이 필요' },
    danger: { name: '집중 지원', range: [1, 2], color: '#F44336', description: '전문적인 집중 지원 필요' }
};

// 초등학생 발달 단계별 기준
const DevelopmentalStandards = {
    3: {
        vocabulary: '기초적 어휘, 구체적 표현 위주',
        cognitive: '구체적 사고, 단순 인과관계 이해',
        emotional: '기본 감정 표현, 감정 조절 발달 중',
        social: '가족 중심, 또래 관계 시작',
        drawing: '도식적 표현, 기본 형태',
        riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 }
    },
    4: {
        vocabulary: '어휘 확장, 감정 표현 다양화',
        cognitive: '논리적 사고 발달, 규칙 이해',
        emotional: '복합 감정 인식, 공감 능력 발달',
        social: '친구 관계 중요, 집단 의식 형성',
        drawing: '세부 표현 증가, 비례 감각 발달',
        riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 }
    },
    5: {
        vocabulary: '추상적 개념 이해, 비유 표현',
        cognitive: '분석적 사고, 다양한 관점 고려',
        emotional: '감정 조절 능력 향상, 내성적 성찰',
        social: '또래 집단 소속감, 경쟁 의식',
        drawing: '입체감 표현, 개성 있는 스타일',
        riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 }
    },
    6: {
        vocabulary: '성숙한 어휘, 심리적 표현 가능',
        cognitive: '추상적 사고, 미래 계획',
        emotional: '복잡한 감정 처리, 자아 정체성 형성',
        social: '성인과의 관계, 사회적 역할 인식',
        drawing: '사실적 표현 시도, 창의적 구성',
        riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 }
    }
};

// =================================================================
// 공통 유틸리티 함수들
// =================================================================

/**
 * 현재 분기 계산
 */
function getCurrentQuarter() {
    const month = new Date().getMonth() + 1;
    if (month >= 3 && month <= 5) return 1;
    if (month >= 6 && month <= 8) return 2;
    if (month >= 9 && month <= 11) return 3;
    return 4;
}

/**
 * 분기별 데이터 필터링
 */
function filterDataByQuarter(data, quarter) {
    if (quarter === 'all') return data;
    const quarterMonths = QuarterInfo[quarter].months;
    return data.filter(item => {
        const itemDate = new Date(item.date || item.completedAt);
        const itemMonth = itemDate.getMonth() + 1;
        return quarterMonths.includes(itemMonth);
    });
}

/**
 * 페이지 맨 위로 스크롤 (즉시)
 */
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'auto'
    });
}

/**
 * 5단계 위험도 함수들
 */
function getRiskLevelText(level) {
    return RiskLevels[level]?.name || '알 수 없음';
}

function getRiskLevelFromScore(score) {
    for (const [level, info] of Object.entries(RiskLevels)) {
        if (score >= info.range[0] && score <= info.range[1]) {
            return level;
        }
    }
    return 'normal';
}

function getScoreLevel(score) {
    return getRiskLevelFromScore(score);
}

function getRiskLevelColor(level) {
    return RiskLevels[level]?.color || '#FFC107';
}

function getRiskLevelDescription(level) {
    return RiskLevels[level]?.description || '';
}

/**
 * 🎯 아동심리상담가 관점의 종합 점수 계산 (개선된 버전)
 * HTP와 SCT 검사를 종합하여 아동의 전반적 적응 수준을 평가
 */
function calculateComprehensiveScore(student, sctAnalysis, htpAnalysis) {

    const grade = parseInt(student.grade);
    const standards = DevelopmentalStandards[grade] || DevelopmentalStandards[4]; // 기본값 4학년

    // 기본 점수들
    const sctScore = sctAnalysis?.totalScore || 5;
    const htpScore = htpAnalysis?.totalScore || 5;


    // 1단계: 기본 평균 계산
    let baseScore = (sctScore + htpScore) / 2;

    // 2단계: 검사 간 일관성 평가 (가중치 적용)
    const scoreDifference = Math.abs(sctScore - htpScore);
    let consistencyWeight = 1.0;

    if (scoreDifference <= 1) {
        consistencyWeight = 1.1; // 일관성 높음 - 점수 상향
        console.log(`✅ 검사 일관성 높음 (차이: ${scoreDifference}점) - 가중치 1.1`);
    } else if (scoreDifference >= 4) {
        consistencyWeight = 0.9; // 일관성 낮음 - 점수 하향
        console.log(`⚠️ 검사 일관성 낮음 (차이: ${scoreDifference}점) - 가중치 0.9`);
    } else {
        console.log(`📊 검사 일관성 보통 (차이: ${scoreDifference}점) - 가중치 1.0`);
    }

    // 3단계: 발달 단계별 가중치 적용
    let developmentalWeight = 1.0;

    // 저학년(3-4학년)은 HTP 중시, 고학년(5-6학년)은 SCT 중시
    if (grade <= 4) {
        // 저학년: HTP 비중 60%, SCT 비중 40%
        baseScore = (htpScore * 0.6) + (sctScore * 0.4);
        console.log(`🎨 저학년 (${grade}학년): HTP 중심 평가 (HTP 60%, SCT 40%)`);
    } else {
        // 고학년: SCT 비중 60%, HTP 비중 40%
        baseScore = (sctScore * 0.6) + (htpScore * 0.4);
        console.log(`📝 고학년 (${grade}학년): SCT 중심 평가 (SCT 60%, HTP 40%)`);
    }

    // 4단계: 심리적 위험 신호 탐지 (안전장치)
    const sctRiskLevel = sctAnalysis?.riskLevel || 'normal';
    const htpRiskLevel = htpAnalysis?.riskLevel || 'normal';

    // 어느 한 검사라도 위험 신호가 있으면 최대 점수 제한
    if (sctRiskLevel === 'danger' || htpRiskLevel === 'danger') {
        baseScore = Math.min(baseScore, 3); // 위험 신호 시 최대 3점
        console.log(`🚨 위험 신호 감지 - 점수 상한 3점으로 제한`);
    } else if (sctRiskLevel === 'attention' || htpRiskLevel === 'attention') {
        baseScore = Math.min(baseScore, 5); // 주의 신호 시 최대 5점
        console.log(`⚠️ 주의 신호 감지 - 점수 상한 5점으로 제한`);
    }

    // 5단계: 일관성 가중치 적용
    let finalScore = baseScore * consistencyWeight;

    // 6단계: 최종 점수 범위 조정 (1-10점)
    finalScore = Math.max(1, Math.min(10, Math.round(finalScore)));

    console.log(`🎯 최종 종합 점수: ${finalScore}점 (기본: ${baseScore.toFixed(1)}점 × 일관성: ${consistencyWeight})`);

    // 점수 계산 과정 설명 생성
    const scoreExplanation = generateScoreExplanation(
        grade, sctScore, htpScore, scoreDifference, 
        sctRiskLevel, htpRiskLevel, consistencyWeight, finalScore
    );

    return {
        score: finalScore,
        explanation: scoreExplanation,
        breakdown: {
            sctScore: sctScore,
            htpScore: htpScore,
            baseScore: Math.round(baseScore * 10) / 10,
            consistencyWeight: consistencyWeight,
            finalScore: finalScore,
            grade: grade,
            evaluationMethod: grade <= 4 ? 'HTP 중심 평가' : 'SCT 중심 평가'
        }
    };
}

/**
 * 🎯 점수 계산 과정 설명 생성
 */
function generateScoreExplanation(grade, sctScore, htpScore, scoreDifference, sctRisk, htpRisk, consistencyWeight, finalScore) {
    let explanation = `📊 **아동심리상담가 관점의 종합 평가**\n\n`;

    // 1. 개별 검사 결과
    explanation += `**🔍 개별 검사 결과:**\n`;
    explanation += `• SCT(문장완성검사): ${sctScore}점 (${getRiskLevelText(sctRisk)})\n`;
    explanation += `• HTP(그림검사): ${htpScore}점 (${getRiskLevelText(htpRisk)})\n\n`;

    // 2. 발달 단계별 평가 방식
    explanation += `**📚 ${grade}학년 발달 특성 반영:**\n`;
    if (grade <= 4) {
        explanation += `• 저학년 특성: 언어 표현보다 그림 표현이 더 자연스러운 시기\n`;
        explanation += `• 평가 비중: HTP 60% + SCT 40%\n`;
    } else {
        explanation += `• 고학년 특성: 언어 표현 능력이 발달하여 내면 표현이 풍부한 시기\n`;
        explanation += `• 평가 비중: SCT 60% + HTP 40%\n`;
    }
    explanation += `\n`;

    // 3. 일관성 평가
    explanation += `**🔗 검사 간 일관성:**\n`;
    if (scoreDifference <= 1) {
        explanation += `• 두 검사 결과가 매우 일관됨 (차이: ${scoreDifference}점)\n`;
        explanation += `• 평가 신뢰도가 높아 점수에 긍정적 가산점 적용\n`;
    } else if (scoreDifference >= 4) {
        explanation += `• 두 검사 결과에 큰 차이 있음 (차이: ${scoreDifference}점)\n`;
        explanation += `• 상황별 적응 차이 또는 검사 당일 컨디션 고려 필요\n`;
    } else {
        explanation += `• 두 검사 결과가 전반적으로 일치함 (차이: ${scoreDifference}점)\n`;
    }
    explanation += `\n`;

    // 4. 위험 신호 점검
    if (sctRisk === 'danger' || htpRisk === 'danger') {
        explanation += `**🚨 중요 알림:**\n`;
        explanation += `• 심리적 위험 신호가 감지되어 전문적 관심이 필요합니다\n`;
        explanation += `• 담임교사와 학부모, 전문 상담사의 협력적 지원이 권장됩니다\n\n`;
    } else if (sctRisk === 'attention' || htpRisk === 'attention') {
        explanation += `**⚠️ 주의사항:**\n`;
        explanation += `• 일부 영역에서 관심과 지원이 필요한 상태입니다\n`;
        explanation += `• 지속적인 관찰과 적절한 개입이 도움이 될 것입니다\n\n`;
    }

    // 5. 최종 해석
    const riskLevel = getRiskLevelFromScore(finalScore);
    explanation += `**🎯 최종 종합 점수: ${finalScore}점 (${getRiskLevelText(riskLevel)})**\n`;
    explanation += `${getRiskLevelDescription(riskLevel)}`;

    return explanation;
}

/**
 * Gemini API 호출 함수 (개선된 에러 처리)
 */
async function callGeminiAPI(prompt, options = {}) {
    // 파라미터 처리 - 이전 버전과 호환성 유지
    let maxTokens, temperature, topK, topP;
    
    if (typeof options === 'number') {
        // 이전 방식: callGeminiAPI(prompt, maxTokens)
        maxTokens = options;
        temperature = 0.7;
        topK = 40;
        topP = 0.95;
    } else {
        // 새로운 방식: callGeminiAPI(prompt, {maxOutputTokens, temperature, ...})
        maxTokens = options.maxOutputTokens || options.maxTokens || 6000;
        temperature = options.temperature || 0.7;
        topK = options.topK || 40;
        topP = options.topP || 0.95;
    }
    
    // 🆕 통일된 API 키 사용 (로그인 시 결정됨)
    let API_KEY = window.OVERVIEW_GEMINI_API_KEY || await window.getActiveApiKey();
    
    // 3단계: API URL 설정 (올바른 모델 사용)
    const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
    
    // 4단계: API 키 최종 검증
    if (!API_KEY || API_KEY.trim() === '' || API_KEY === 'undefined') {

        throw new Error('API 키가 설정되지 않았습니다. 관리자에게 문의하세요.');
    }
    
    console.log('API URL:', API_URL);
    console.log('API Key 존재:', !!API_KEY);
    console.log('API Key 앞 10자:', API_KEY ? API_KEY.substring(0, 10) + '...' : 'null');
    console.log('프롬프트 길이:', prompt.length);
    console.log('프롬프트 내용 (처음 500자):', prompt.substring(0, 500));
    console.log('설정된 maxOutputTokens:', maxTokens);

    try {
        const requestBody = {
            contents: [{
                parts: [{
                    text: prompt
                }]
            }],
            generationConfig: {
                maxOutputTokens: maxTokens,
                temperature: temperature,
                topK: topK,
                topP: topP,
                thinkingConfig: { thinkingBudget: 0 }
            }
        };

        console.log('요청 시작...');
        console.log('요청 바디 크기:', JSON.stringify(requestBody).length);

        // 글로벌 API 큐 시스템 사용 (429 오류 방지)
        await window.GeminiAPIQueue.waitForTurn();

        const response = await fetch(`${API_URL}?key=${API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        console.log('응답 상태:', response.status);
        console.log('응답 헤더:', response.headers.get('content-type'));

        if (!response.ok) {
            const errorText = await response.text();
            console.error('API 에러 응답:', errorText);
            
            // 🆕 개선된 오류 처리 (관리자 API fallback 포함)
            if (response.status === 403 || response.status === 401) {
                throw new Error(`API 키 인증 오류: ${response.status} - API 키를 확인해주세요.`);
            } else if (response.status === 429) {
                console.error('❌ API 호출 한도 초과 - 관리자 API로 fallback 시도');
                
                // 교사 API 한도 초과 시 관리자 API로 fallback
                const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                if (currentUser.userType === 'teacher') {
                    try {
                        const adminApiKey = window.AppState?.apiKey || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
                        const adminResponse = await fetch(`${API_URL}?key=${adminApiKey}`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify(requestBody)
                        });
                        
                        if (adminResponse.ok) {
                            const adminData = await adminResponse.json();
                            if (adminData.candidates && adminData.candidates[0] && adminData.candidates[0].content) {
                                console.log('✅ 관리자 API로 성공적으로 처리됨 (t-overview)');
                                return adminData.candidates[0].content.parts[0].text;
                            }
                        }
                    } catch (adminError) {
                        console.warn('⚠️ 관리자 API fallback 실패 (t-overview):', adminError.message);
                    }
                }
                
                throw new Error('API 호출 한도를 초과했습니다. 잠시 후 다시 시도해주세요');
            } else {
                throw new Error(`Gemini API Error: ${response.status} - ${errorText}`);
            }
        }

        const data = await response.json();
        console.log('API 응답 구조:', {
            hasCandidates: !!data.candidates,
            candidatesLength: data.candidates?.length || 0,
            firstCandidate: data.candidates?.[0] ? 'exists' : 'missing',
            hasError: !!data.error
        });

        // 오류 응답 확인
        if (data.error) {
            console.error('❌ API 응답에 오류 포함:', data.error);
            throw new Error(`API 오류: ${data.error.message || 'Unknown error'}`);
        }

        if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
            const resultText = data.candidates[0].content.parts[0].text;
            console.log('✅ API 호출 성공, 응답 길이:', resultText.length);
            console.log('응답 내용 (처음 500자):', resultText.substring(0, 500));
            return resultText;
        } else {
            console.error('❌ API 응답 구조가 예상과 다름:', JSON.stringify(data, null, 2));
            throw new Error('API 응답 구조가 올바르지 않습니다. 잠시 후 다시 시도해주세요.');
        }
    } catch (error) {
        console.error('❌ Gemini API 호출 오류:', error);
        console.error('오류 스택:', error.stack);
        
        // 사용자 친화적인 오류 메시지
        if (error.message.includes('Failed to fetch') || error.message.includes('network')) {
            throw new Error('네트워크 연결을 확인하고 다시 시도해주세요.');
        } else if (error.message.includes('API 키')) {
            throw new Error('API 키 설정에 문제가 있습니다. 관리자에게 문의하세요.');
        } else {
            throw error;
        }
    }
}

/**
 * 기본 API 키로 재시도하는 함수
 */
async function callGeminiAPIWithFallback(prompt, maxTokens = 4000) {
    console.log('=== 통일된 API 키 우선순위 사용 (종합분석) ===');
    
    // 🆕 통일된 API 키 관리 함수 사용
    let apiKey;
    try {
        apiKey = await window.getActiveApiKey();
        console.log('✅ 통일된 API 키 관리 시스템 사용 (종합분석):', apiKey.substring(0, 10) + '...');
    } catch (error) {
        console.warn('API 키 조회 실패, 기본 키 사용:', error);
        apiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    }
    
    const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

    try {
        const requestBody = {
            contents: [{
                parts: [{
                    text: prompt
                }]
            }],
            generationConfig: {
                maxOutputTokens: maxTokens,
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                thinkingConfig: { thinkingBudget: 0 }
            }
        };

        console.log('요청 시작 (Fallback)...');

        const response = await fetch(`${API_URL}?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        console.log('응답 상태 (Fallback):', response.status);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('API 에러 응답 (Fallback):', errorText);
            throw new Error(`Fallback API Error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        
        if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
            const resultText = data.candidates[0].content.parts[0].text;
            console.log('✅ Fallback API 호출 성공, 응답 길이:', resultText.length);
            return resultText;
        } else {
            console.error('❌ Fallback API 응답 구조가 예상과 다름:', JSON.stringify(data, null, 2));
            throw new Error('Fallback API 응답 구조가 올바르지 않습니다.');
        }
    } catch (error) {
        console.error('❌ Fallback API 호출 오류:', error);
        throw new Error('모든 API 키가 실패했습니다. 관리자에게 문의하세요.');
    }
}

// =================================================================
// AI 분석 결과 저장 및 조회 시스템
// =================================================================

/**
 * AI 분석 결과 저장 (학교별 구분 개선)
 * @param {string} testId - 테스트 ID
 * @param {string} testType - 테스트 유형 (htp, sct)
 * @param {Object} analysisResult - 분석 결과 데이터
 * @param {Object} studentInfo - 학생 정보 (school, grade, class, number 포함)
 */
async function saveAIAnalysisResult(testId, testType, analysisResult, studentInfo = null) {
    try {
        // 학생 정보가 제공된 경우 고유 식별자에 포함
        let docId;
        if (studentInfo && studentInfo.school) {
            // 학교, 학년, 반, 번호를 포함한 고유 식별자 생성
            const sanitizedSchool = studentInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
            docId = `${sanitizedSchool}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}_${testId}_${testType}`;
        } else {
            // 기존 방식 유지 (호환성)
            docId = `${testId}_${testType}`;
        }
        
        const docRef = doc(window.db, "ai_analysis_results", docId);

        // 입력 데이터 검증
        if (!analysisResult || typeof analysisResult !== 'object') {
            console.error('AI 분석 결과가 유효하지 않음:', analysisResult);
            return false;
        }

        // undefined 값 제거 및 정리 (HTP 전용 처리 포함)
        const cleanedAnalysisResult = cleanObjectForFirebaseEnhanced(analysisResult);

        // HTP 특수 처리: interpretation 필드들 기본값 보장
        if (testType === 'htp') {
            if (!cleanedAnalysisResult.houseInterpretation) {
                cleanedAnalysisResult.houseInterpretation = 'AI가 집 그림을 분석하고 있습니다.';
            }
            if (!cleanedAnalysisResult.treeInterpretation) {
                cleanedAnalysisResult.treeInterpretation = 'AI가 나무 그림을 분석하고 있습니다.';
            }
            if (!cleanedAnalysisResult.personInterpretation) {
                cleanedAnalysisResult.personInterpretation = 'AI가 사람 그림을 분석하고 있습니다.';
            }
            if (!cleanedAnalysisResult.overallAssessment) {
                cleanedAnalysisResult.overallAssessment = 'AI가 종합 분석을 진행하고 있습니다.';
            }
            if (!cleanedAnalysisResult.homeSupportSuggestions) {
                cleanedAnalysisResult.homeSupportSuggestions = 'AI가 가정 지원방안을 분석하고 있습니다.';
            }
            if (!cleanedAnalysisResult.schoolSupportSuggestions) {
                cleanedAnalysisResult.schoolSupportSuggestions = 'AI가 학교 지원방안을 분석하고 있습니다.';
            }
        }

        // SCT 특수 처리
        if (testType === 'sct') {
            if (!cleanedAnalysisResult.overallAssessment) {
                cleanedAnalysisResult.overallAssessment = 'AI가 SCT 분석을 진행하고 있습니다.';
            }
            if (!cleanedAnalysisResult.homeSupportSuggestions) {
                cleanedAnalysisResult.homeSupportSuggestions = 'AI가 가정 지원방안을 분석하고 있습니다.';
            }
        }

        console.log(`AI 분석 결과 저장 시도: ${docId}`, {
            testType,
            dataKeys: Object.keys(cleanedAnalysisResult),
            hasOverallAssessment: !!cleanedAnalysisResult.overallAssessment,
            hasHouseInterpretation: !!cleanedAnalysisResult.houseInterpretation,
            dataSize: JSON.stringify(cleanedAnalysisResult).length
        });

        // 저장할 데이터 구조
        const saveData = {
            testId: testId,
            testType: testType,
            analysisResult: cleanedAnalysisResult,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            version: 2
        };

        // Firebase에 저장
        await setDoc(docRef, saveData, { merge: false });

        console.log(`✅ AI 분석 결과 저장 완료: ${docId}`);

        // 캐시에도 저장
        window.OverviewModule.state.aiResults[docId] = cleanedAnalysisResult;
        
        // 🔧 기존 키 형식으로도 저장 (UI 호환성)
        const legacyKey = `${testId}_${testType}`;
        window.OverviewModule.state.aiResults[legacyKey] = cleanedAnalysisResult;

        // 저장 직후 검증
        const verification = await getDoc(docRef);
        if (verification.exists()) {
            const savedData = verification.data();
            if (savedData.analysisResult && typeof savedData.analysisResult === 'object') {
                console.log(`✅ AI 분석 결과 저장 검증 성공: ${docId}`);
                return true;
            } else {
                console.error(`❌ AI 분석 결과 저장 검증 실패 - 데이터 불완전: ${docId}`);
                return false;
            }
        } else {
            console.error(`❌ AI 분석 결과 저장 검증 실패 - 문서 없음: ${docId}`);
            return false;
        }

    } catch (error) {
        console.error(`❌ AI 분석 결과 저장 오류 (${testId}_${testType}):`, error);
        console.error('오류 상세:', {
            testId,
            testType,
            errorMessage: error.message,
            errorCode: error.code,
            analysisResultType: typeof analysisResult
        });
        return false;
    }
}

/**
 * AI 분석 결과 조회 (학교별 구분 개선)
 * @param {string} testId - 테스트 ID
 * @param {string} testType - 테스트 유형 (htp, sct)
 * @param {Object} studentInfo - 학생 정보 (school, grade, class, number 포함)
 */
async function loadAIAnalysisResult(testId, testType, studentInfo = null) {
    try {
        // 학생 정보가 제공된 경우 고유 식별자에 포함
        let docId;
        if (studentInfo && studentInfo.school) {
            // 학교, 학년, 반, 번호를 포함한 고유 식별자 생성
            const sanitizedSchool = studentInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
            docId = `${sanitizedSchool}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}_${testId}_${testType}`;
        } else {
            // 기존 방식 유지 (호환성)
            docId = `${testId}_${testType}`;
        }

        // 🔧 학교별 구분된 캐시 먼저 확인
        if (window.OverviewModule.state.aiResults[docId]) {
            console.log(`AI 분석 결과 캐시 사용: ${docId}`);
            return window.OverviewModule.state.aiResults[docId];
        }
        
        // 🔧 레거시 호환성을 위한 기존 키 확인 (보안상 위험하므로 학교 정보가 있는 경우만 제한적 사용)
        const legacyKey = `${testId}_${testType}`;
        if (!studentInfo && window.OverviewModule.state.aiResults[legacyKey]) {
            console.log(`AI 분석 결과 레거시 캐시 사용: ${legacyKey}`);
            return window.OverviewModule.state.aiResults[legacyKey];
        }

        const docRef = doc(window.db, "ai_analysis_results", docId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            console.log(`AI 분석 결과 로드 완료: ${docId}`);
            // 🔧 학교별 구분된 키로 캐시 저장
            window.OverviewModule.state.aiResults[docId] = data.analysisResult;
            return data.analysisResult;
        } else {
            // 분석 결과가 없는 경우 - 로그 레벨을 낮춤
            return null;
        }
    } catch (error) {
        console.error('AI 분석 결과 로드 오류:', error);
        return null;
    }
}
/**
 * AI 분석 결과 삭제 (학교별 구분 개선)
 * @param {string} testId - 테스트 ID
 * @param {string} testType - 테스트 유형 (htp, sct)
 * @param {Object} studentInfo - 학생 정보 (school, grade, class, number 포함)
 */
async function deleteAIAnalysisResult(testId, testType, studentInfo = null) {
    try {
        let deletedCount = 0;
        
        // 🔧 새 방식과 기존 방식 모두 삭제 (완전한 호환성)
        const docIdsToDelete = [];
        
        // 1. 새로운 학교별 고유 식별자로 삭제 시도
        if (studentInfo && studentInfo.school) {
            const sanitizedSchool = studentInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
            const newDocId = `${sanitizedSchool}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}_${testId}_${testType}`;
            docIdsToDelete.push(newDocId);
        }
        
        // 2. 기존 방식으로도 삭제 시도 (호환성)
        const oldDocId = `${testId}_${testType}`;
        docIdsToDelete.push(oldDocId);
        
        // 중복 제거
        const uniqueDocIds = [...new Set(docIdsToDelete)];
        
        for (const docId of uniqueDocIds) {
            try {
                const docRef = doc(window.db, "ai_analysis_results", docId);
                await deleteDoc(docRef);
                
                // 로컬 상태에서도 삭제
                delete window.OverviewModule.state.aiResults[docId];
                delete window.OverviewModule.state.aiResults[`${testId}_${testType}`]; // 레거시 키도 삭제
                
                console.log(`✅ AI 분석 결과 삭제 완료: ${docId}`);
                deletedCount++;
            } catch (error) {
                if (error.code === 'not-found') {
                    console.log(`ℹ️ 문서 없음 (이미 삭제됨): ${docId}`);
                } else {
                    console.warn(`⚠️ 삭제 실패: ${docId}`, error);
                }
            }
        }
        
        console.log(`🗑️ AI 분석 결과 삭제 완료: ${deletedCount}개 문서 삭제됨 (${testId}_${testType})`);
        return deletedCount > 0;
    } catch (error) {
        console.error('AI 분석 결과 삭제 오류:', error);
        return false;
    }
}

/**
 * 종합 보고서 저장 (학교별 구분 개선)
 * @param {string|number} studentNumber - 학생 번호
 * @param {Object} report - 종합 보고서 데이터
 * @param {Object} studentInfo - 학생 정보 (school, grade, class, number 포함)
 */
async function saveComprehensiveReport(studentNumber, report, studentInfo = null) {
    try {
        // 학생 정보가 제공된 경우 고유 식별자에 포함
        let docId;
        if (studentInfo && studentInfo.school) {
            // 학교, 학년, 반, 번호를 포함한 고유 식별자 생성
            const sanitizedSchool = studentInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
            docId = `comprehensive_${sanitizedSchool}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}`;
        } else {
            // 기존 방식 유지 (호환성)
            docId = `comprehensive_${studentNumber}`;
        }
        
        const docRef = doc(window.db, "comprehensive_reports", docId);

        // 입력 데이터 검증
        if (!report || typeof report !== 'object') {
            console.error('종합 보고서 데이터가 유효하지 않음:', report);
            return false;
        }

        // 필수 필드 검증
        const requiredFields = ['overallRiskLevel', 'overallScore', 'reportDate'];
        const missingFields = requiredFields.filter(field => report[field] === undefined || report[field] === null);

        if (missingFields.length > 0) {
            console.error('종합 보고서 필수 필드 누락:', missingFields);
            // 누락된 필드에 기본값 설정
            if (report.overallRiskLevel === undefined) report.overallRiskLevel = 'normal';
            if (report.overallScore === undefined) report.overallScore = 5;
            if (report.reportDate === undefined) report.reportDate = new Date().toISOString();
        }

        // undefined 값 제거 및 검증 (강화된 버전)
        const cleanReport = cleanObjectForFirebaseEnhanced(report);

        console.log('종합 보고서 저장 시도:', {
            studentNumber,
            docId,
            reportKeys: Object.keys(cleanReport),
            hasOverallScore: cleanReport.overallScore !== undefined,
            hasRiskLevel: cleanReport.overallRiskLevel !== undefined,
            dataSize: JSON.stringify(cleanReport).length
        });

        // 저장할 데이터 구조
        const saveData = {
            studentNumber: parseInt(studentNumber),
            report: cleanReport,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            version: 2, // 버전 업데이트
            dataChecksum: generateSimpleChecksum(cleanReport) // 데이터 무결성 검증용
        };

        // Firestore에 저장
        await setDoc(docRef, saveData, { merge: false }); // merge: false로 완전 덮어쓰기

        console.log(`✅ 종합 보고서 저장 완료: 학생 ${studentNumber}`);
        
        // 🔧 로컬 상태에도 저장 (UI 호환성) - 이전 프로젝트와 동일한 구조로 저장
        const legacyKey = `${studentNumber}_comprehensive`;
        window.OverviewModule.state.aiResults[legacyKey] = {
            riskLevel: cleanReport.overallRiskLevel,
            totalScore: cleanReport.overallScore,
            report: cleanReport
        };
        console.log(`💾 종합분석 결과 캐시 저장 완료: 학생 ${studentNumber} (구조화된 형태)`);

        // 저장 직후 즉시 검증
        const verification = await getDoc(docRef);
        if (verification.exists()) {
            const savedData = verification.data();
            if (savedData.report && savedData.report.overallScore !== undefined) {
                console.log(`✅ 종합 보고서 저장 검증 성공: 학생 ${studentNumber}`);
                return true;
            } else {
                console.error(`❌ 종합 보고서 저장 검증 실패 - 데이터 불완전: 학생 ${studentNumber}`);
                return false;
            }
        } else {
            console.error(`❌ 종합 보고서 저장 검증 실패 - 문서 없음: 학생 ${studentNumber}`);
            return false;
        }

    } catch (error) {
        console.error(`❌ 종합 보고서 저장 오류 (학생 ${studentNumber}):`, error);
        console.error('오류 상세:', {
            studentNumber,
            reportType: typeof report,
            reportKeys: report ? Object.keys(report) : 'null',
            errorMessage: error.message,
            errorCode: error.code
        });
        return false;
    }
}
/**
 * 종합 보고서 조회 (학교별 구분 개선)
 * @param {string|number} studentNumber - 학생 번호
 * @param {Object} studentInfo - 학생 정보 (school, grade, class, number 포함)
 */
async function loadComprehensiveReport(studentNumber, studentInfo = null) {
    try {
        // 학생 정보가 제공된 경우 고유 식별자에 포함
        let docId;
        if (studentInfo && studentInfo.school) {
            // 학교, 학년, 반, 번호를 포함한 고유 식별자 생성
            const sanitizedSchool = studentInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
            docId = `comprehensive_${sanitizedSchool}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}`;
        } else {
            // 기존 방식 유지 (호환성)
            docId = `comprehensive_${studentNumber}`;
        }
        
        const docRef = doc(window.db, "comprehensive_reports", docId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            
            // 빈 문서나 유효하지 않은 데이터 체크
            if (!data || Object.keys(data).length === 0) {
                console.log(`ℹ️ 종합보고서 빈 문서 (학생 ${studentNumber})`);
                return null;
            }
            
            // 🔍 디버깅: Firebase 데이터 구조 확인 (간소화)
            console.log(`🔍 종합보고서 로드 (학생 ${studentNumber}):`, {
                hasReport: !!data?.report,
                reportType: typeof data?.report,
                otherKeys: Object.keys(data).filter(key => key !== 'report'),
                version: data.version || 'unknown'
            });
            
            // 다양한 데이터 구조 지원
            let report = data.report;
            
            // data.report가 없는 경우, data 자체가 보고서일 수 있음
            if (!report && data && typeof data === 'object') {
                // data 객체에 보고서 필드가 직접 있는지 확인
                const hasDirectFields = data.overallScore !== undefined || 
                                      data.overallRiskLevel !== undefined || 
                                      data.totalScore !== undefined ||
                                      data.riskLevel !== undefined;
                
                console.log(`🔍 종합보고서 직접 필드 확인 (학생 ${studentNumber}):`, {
                    hasOverallScore: data.overallScore !== undefined,
                    hasOverallRiskLevel: data.overallRiskLevel !== undefined,
                    hasTotalScore: data.totalScore !== undefined,
                    hasRiskLevel: data.riskLevel !== undefined,
                    hasDirectFields: hasDirectFields,
                    availableKeys: Object.keys(data)
                });
                
                if (hasDirectFields) {
                    console.log(`📝 종합보고서 직접 구조 감지 (학생 ${studentNumber})`);
                    report = data;
                } else {
                    // 🔧 추가: 다른 가능한 필드명들도 확인
                    const hasAlternativeFields = data.comprehensiveData !== undefined ||
                                               data.analysisResult !== undefined ||
                                               data.reportData !== undefined;
                    
                    if (hasAlternativeFields) {
                        console.log(`📝 종합보고서 대안 구조 감지 (학생 ${studentNumber})`);
                        report = data.comprehensiveData || data.analysisResult || data.reportData || data;
                    }
                }
            }

            // 데이터 무결성 검증 (더 관대하게)
            if (report && typeof report === 'object') {
                // 필수 필드 확인 (여러 가능한 필드명 고려)
                const hasOverallScore = report.overallScore !== undefined || report.totalScore !== undefined;
                const hasRiskLevel = report.overallRiskLevel !== undefined || report.riskLevel !== undefined;
                const hasReportDate = report.reportDate !== undefined || report.createdAt !== undefined || report.timestamp !== undefined;

                if (hasOverallScore || hasRiskLevel || hasReportDate) {
                    // 최소한 하나의 필드라도 있으면 유효한 보고서로 간주
                        return report;
}


                // report가 undefined/null인 경우 처리
                console.log(`📊 종합보고서 데이터 있지만 report 필드 없음 (학생 ${studentNumber}):`, {
                    availableKeys: Object.keys(data),
                    hasStudentNumber: 'studentNumber' in data,
                    hasCreatedAt: 'createdAt' in data,
                    hasVersion: 'version' in data
                });
                
                // 🔧 빈 문서 정리: report 필드가 없는 잘못된 문서 감지
                if (data.studentNumber && !data.report) {
                    console.log(`🧹 잘못된 종합보고서 문서 감지 - 자동 정리 예정 (학생 ${studentNumber})`);
                    // 향후 자동 정리 로직 추가 가능
                }
                
                return null;
            }
        } else {
            console.log(`ℹ️ 종합 보고서 없음: 학생 ${studentNumber}`);
            return null;
        }
    } catch (error) {
        console.error(`❌ 종합 보고서 로드 오류 (학생 ${studentNumber}):`, error);
        return null;
    }
}

/**
 * 특정 학생의 특정 검사에 대한 AI 분석 보고서만 안전하게 삭제
 * @param {string} testId - 검사 ID
 * @param {string} testType - 검사 타입 ('sct' 또는 'htp')
 * @param {Object} studentInfo - 학생 정보 (school, grade, class, number, name 포함)
 * @param {number} quarter - 삭제할 분기 (기본값: 현재 분기)
 */
async function deleteSingleStudentTestReport(testId, testType, studentInfo, quarter = null) {
    try {
        console.log(`🗑️ ${studentInfo.name} 학생의 ${testType.toUpperCase()} 검사(${testId}) AI 분석 보고서 삭제 시작`);
        console.log(`⚠️ 중요: 오직 이 학생의 이 검사에 대한 AI 분석 보고서만 삭제됩니다.`);
        
        // 1. 분기 확인 (항상 현재 분기만 삭제)
        const currentQuarter = quarter || getCurrentQuarter();
        const quarterMonths = QuarterInfo[currentQuarter].months;
        console.log(`🔍 현재 분기: ${currentQuarter} (${quarterMonths.join(',')}월)`);
        
        // 2. AI 분석 보고서 강제 삭제 (분기 검사 없이 일단 삭제 시도)
        console.log(`🗑️ AI 분석 보고서 삭제 시도: ${testId}_${testType}`);
        let deleteSuccess = false;
        
        try {
            deleteSuccess = await deleteAIAnalysisResult(testId, testType, studentInfo);
            console.log(`🗑️ deleteAIAnalysisResult 결과: ${deleteSuccess}`);
        } catch (deleteError) {
            console.error(`❌ deleteAIAnalysisResult 오류:`, deleteError);
        }
        
        // 3. 모든 가능한 캐시 키 패턴으로 강제 삭제
        const allPossibleKeys = [
            `${testId}_${testType}`,
            `${studentInfo.school?.replace(/[^a-zA-Z0-9가-힣]/g, '')}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}_${testId}_${testType}`,
            // 추가 패턴들
            `${studentInfo.number}_${testType}`,
            `student_${studentInfo.number}_${testType}`,
            `${testType}_${testId}`,
            `${testType}_${studentInfo.number}`
        ];
        
        let totalDeletedCache = 0;
        
        // OverviewModule 캐시 강제 삭제
        if (window.OverviewModule?.state?.aiResults) {
            console.log(`🔍 OverviewModule 캐시 확인 중...`);
            Object.keys(window.OverviewModule.state.aiResults).forEach(key => {
                // 해당 학생과 관련된 모든 키 찾기
                if (key.includes(testId) || 
                    (key.includes(studentInfo.number.toString()) && key.includes(testType)) ||
                    allPossibleKeys.includes(key)) {
                    delete window.OverviewModule.state.aiResults[key];
                    totalDeletedCache++;
                    console.log(`🗑️ OverviewModule 캐시 삭제: ${key}`);
                }
            });
        }
        
        // SCT 모듈 캐시 강제 삭제
        if (testType === 'sct' && window.SCTModule?.state?.aiResults) {
            console.log(`🔍 SCT 모듈 캐시 확인 중...`);
            Object.keys(window.SCTModule.state.aiResults).forEach(key => {
                if (key.includes(testId) || allPossibleKeys.includes(key)) {
                    delete window.SCTModule.state.aiResults[key];
                    totalDeletedCache++;
                    console.log(`🗑️ SCT 모듈 캐시 삭제: ${key}`);
                }
            });
        }
        
        // HTP 모듈 캐시 강제 삭제
        if (testType === 'htp' && window.HTPModule?.state?.aiResults) {
            console.log(`🔍 HTP 모듈 캐시 확인 중...`);
            Object.keys(window.HTPModule.state.aiResults).forEach(key => {
                if (key.includes(testId) || allPossibleKeys.includes(key)) {
                    delete window.HTPModule.state.aiResults[key];
                    totalDeletedCache++;
                    console.log(`🗑️ HTP 모듈 캐시 삭제: ${key}`);
                }
            });
        }
        
        console.log(`🗑️ ${studentInfo.name} 학생의 ${testType.toUpperCase()} 검사 AI 분석 보고서 삭제 완료`);
        console.log(`📊 총 ${totalDeletedCache}개 캐시 항목 삭제됨`);
        console.log(`✅ 다른 학생들의 보고서는 영향받지 않았습니다.`);
        
        return true; // 캐시 삭제는 성공했으므로 true 반환
        
    } catch (error) {
        console.error(`❌ ${studentInfo.name} 학생의 ${testType} 검사 AI 분석 보고서 삭제 오류:`, error);
        return false;
    }
}

/**
 * 특정 학생의 종합분석 보고서만 안전하게 삭제
 * @param {Object} studentInfo - 학생 정보 (school, grade, class, number, name 포함)
 */
async function deleteSingleStudentComprehensiveReport(studentInfo) {
    try {
        console.log(`🔥 === 종합분석 보고서 삭제 함수 진입 ===`);
        console.log(`🗑️ ${studentInfo.name} 학생의 종합분석 보고서 삭제 시작`);
        console.log(`📋 학생 정보:`, studentInfo);
        
        const deleteSuccess = await deleteComprehensiveReport(studentInfo.number, studentInfo);
        console.log(`🔥 deleteComprehensiveReport 결과: ${deleteSuccess}`);
        
        if (deleteSuccess) {
            console.log(`✅ ${studentInfo.name} 학생의 종합분석 보고서 Firestore 삭제 완료`);
            
            // 로컬 캐시에서도 해당 학생의 종합분석만 삭제
            const comprehensiveKeys = [
                `${studentInfo.number}_comprehensive`,
                `comprehensive_${studentInfo.number}`,
                `comprehensive_${studentInfo.school?.replace(/[^a-zA-Z0-9가-힣]/g, '')}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}`
            ];
            
            console.log(`🔍 종합분석 캐시 삭제 시도 키들:`, comprehensiveKeys);
            
            if (window.OverviewModule.state.aiResults) {
                let deletedCacheCount = 0;
                comprehensiveKeys.forEach(key => {
                    if (window.OverviewModule.state.aiResults[key]) {
                        delete window.OverviewModule.state.aiResults[key];
                        deletedCacheCount++;
                        console.log(`🗑️ 종합분석 캐시 삭제: ${key}`);
                    }
                });
                console.log(`📊 총 ${deletedCacheCount}개 종합분석 캐시 삭제됨`);
            } else {
                console.log(`⚠️ OverviewModule.state.aiResults가 없음`);
            }
        } else {
            console.warn(`❌ ${studentInfo.name} 학생의 종합분석 보고서 삭제 실패`);
        }
        
        console.log(`🔥 === 종합분석 보고서 삭제 함수 종료: ${deleteSuccess} ===`);
        return deleteSuccess;
        
    } catch (error) {
        console.error(`❌ ${studentInfo.name} 학생의 종합분석 보고서 삭제 오류:`, error);
        return false;
    }
}

/**
 * 교사 대시보드 UI 강제 새로고침
 */
async function forceRefreshTeacherDashboard() {
    try {
        console.log(`🔄 교사 대시보드 UI 강제 새로고침 시작`);
        
        // 1. 모든 캐시 완전 초기화
        if (window.OverviewModule?.state?.aiResults) {
            window.OverviewModule.state.aiResults = {};
            console.log(`🗑️ OverviewModule aiResults 캐시 초기화 완료`);
        }
        
        if (window.SCTModule?.state?.aiResults) {
            window.SCTModule.state.aiResults = {};
            console.log(`🗑️ SCTModule aiResults 캐시 초기화 완료`);
        }
        
        if (window.HTPModule?.state?.aiResults) {
            window.HTPModule.state.aiResults = {};
            console.log(`🗑️ HTPModule aiResults 캐시 초기화 완료`);
        }
        
        // 2. localStorage와 sessionStorage도 관련 항목 삭제
        try {
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && (key.includes('aiResults') || key.includes('comprehensive'))) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(key => localStorage.removeItem(key));
            console.log(`🗑️ localStorage 관련 항목 ${keysToRemove.length}개 삭제`);
        } catch (e) {
            console.warn('localStorage 정리 중 오류:', e);
        }
        
        // 3. 교사 대시보드가 현재 활성화되어 있는지 확인
        const contentArea = document.getElementById('tab-content');
        const currentTab = document.querySelector('.teacher-tabs .tab-btn.active')?.dataset?.tab;
        
        if (contentArea && currentTab === 'tests') {
            console.log(`🔄 검사 결과 탭 강제 새로고침 중...`);
            await renderTestsTab();
        } else {
            console.log(`ℹ️ 교사 대시보드가 활성화되어 있지 않음. 캐시만 초기화함.`);
        }
        
        // 4. 검사 결과 탭 버튼이 있다면 클릭하여 새로고침
        const testsTabBtn = document.querySelector('.teacher-tabs .tab-btn[data-tab="tests"]');
        if (testsTabBtn && contentArea) {
            console.log(`🔄 검사 결과 탭 버튼 다시 클릭`);
            testsTabBtn.click();
        }
        
        console.log(`✅ 교사 대시보드 UI 강제 새로고침 완료`);
    } catch (error) {
        console.error(`❌ 교사 대시보드 UI 새로고침 오류:`, error);
        console.log(`ℹ️ 오류 무시하고 캐시 초기화는 완료됨`);
    }
}

// 전역 함수로 등록
window.deleteSingleStudentTestReport = deleteSingleStudentTestReport;
window.deleteSingleStudentComprehensiveReport = deleteSingleStudentComprehensiveReport;
window.forceRefreshTeacherDashboard = forceRefreshTeacherDashboard;

/**
 * 종합 보고서 삭제 (학교별 구분 개선)
 * @param {string|number} studentNumber - 학생 번호
 * @param {Object} studentInfo - 학생 정보 (school, grade, class, number 포함)
 */
async function deleteComprehensiveReport(studentNumber, studentInfo = null) {
    try {
        let deletedCount = 0;
        
        console.log(`🔍 ${studentInfo?.name || studentNumber} 학생의 모든 종합분석 보고서 Firestore에서 조회 중...`);
        
        // 🔧 Firestore에서 해당 학생의 모든 종합분석 보고서 직접 조회
        const comprehensiveReportsRef = collection(window.db, "comprehensive_reports");
        
        // 다양한 패턴으로 조회 (기존 방식과 새 방식 모두 호환)
        const queryPatterns = [];
        
        if (studentInfo) {
            // 1. 새로운 방식: studentInfo 기반 조회
            const q1 = query(comprehensiveReportsRef, 
                where("studentInfo.number", "==", studentInfo.number),
                where("studentInfo.school", "==", studentInfo.school),
                where("studentInfo.grade", "==", studentInfo.grade),
                where("studentInfo.class", "==", studentInfo.class)
            );
            queryPatterns.push(q1);
            
            // 2. 기존 방식: studentNumber 기반 조회
            const q2 = query(comprehensiveReportsRef, 
                where("studentNumber", "==", studentInfo.number)
            );
            queryPatterns.push(q2);
        } else {
            // studentInfo가 없는 경우 studentNumber로만 조회
            const q = query(comprehensiveReportsRef, 
                where("studentNumber", "==", studentNumber)
            );
            queryPatterns.push(q);
        }
        
        // 모든 패턴으로 조회하여 종합분석 보고서 수집
        const allComprehensiveReports = [];
        const foundDocIds = new Set();
        
        for (const queryPattern of queryPatterns) {
            try {
                const querySnapshot = await getDocs(queryPattern);
                querySnapshot.forEach((doc) => {
                    if (!foundDocIds.has(doc.id)) {
                        const reportData = {
                            id: doc.id,
                            ...doc.data()
                        };
                        allComprehensiveReports.push(reportData);
                        foundDocIds.add(doc.id);
                        console.log(`📝 발견된 종합분석 보고서:`, doc.id, reportData.date || reportData.createdAt);
                    }
                });
            } catch (queryError) {
                console.warn(`⚠️ 종합분석 보고서 조회 중 오류:`, queryError);
            }
        }
        
        console.log(`🔍 ${studentInfo?.name || studentNumber} 학생의 종합분석 보고서 ${allComprehensiveReports.length}개 발견`);
        
        // 발견된 모든 종합분석 보고서 삭제
        if (allComprehensiveReports.length === 0) {
            console.log(`ℹ️ 삭제할 종합분석 보고서가 없습니다.`);
        } else {
            console.log(`🗑️ 모든 종합분석 보고서 삭제 시작 (총 ${allComprehensiveReports.length}개)`);
            
            for (const report of allComprehensiveReports) {
                try {
                    console.log(`🗑️ 종합분석 보고서 삭제 중: ${report.id}`);
                    const docRef = doc(window.db, "comprehensive_reports", report.id);
                    await deleteDoc(docRef);
                    
                    console.log(`✅ 종합 보고서 삭제 완료: ${report.id}`);
                    deletedCount++;
                } catch (deleteError) {
                    if (deleteError.code === 'not-found') {
                        console.log(`ℹ️ 문서 없음 (이미 삭제됨): ${report.id}`);
                    } else {
                        console.warn(`⚠️ 삭제 실패: ${report.id}`, deleteError);
                    }
                }
            }
        }
        
        // 로컬 캐시에서도 관련 항목 모두 삭제
        if (window.OverviewModule?.state?.aiResults) {
            const cacheKeysToDelete = [
                `${studentNumber}_comprehensive`,
                `comprehensive_${studentNumber}`,
            ];
            
            if (studentInfo) {
                const sanitizedSchool = studentInfo.school?.replace(/[^a-zA-Z0-9가-힣]/g, '') || '';
                cacheKeysToDelete.push(`comprehensive_${sanitizedSchool}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}`);
            }
            
            cacheKeysToDelete.forEach(key => {
                if (window.OverviewModule.state.aiResults[key]) {
                    delete window.OverviewModule.state.aiResults[key];
                    console.log(`🗑️ 종합분석 캐시 삭제: ${key}`);
                }
            });
        }
        
        console.log(`🗑️ 종합 보고서 삭제 완료: ${deletedCount}개 문서 삭제됨 (학생 ${studentNumber})`);
        return deletedCount > 0;
    } catch (error) {
        console.error('종합 보고서 삭제 오류:', error);
        return false;
    }
}

// =================================================================
// 메인 UI 렌더링 함수들 (검사 현황 개요)
// =================================================================

/**
 * 검사 결과 탭 렌더링 (수정된 버전)
 */
async function renderTestsTab() {
    const contentArea = document.getElementById('tab-content');

    // DOM 요소 존재 확인
    if (!contentArea) {
        console.warn('⚠️ tab-content 요소를 찾을 수 없음. 교사 대시보드가 활성화되어 있지 않습니다.');
        return;
    }

    try {
        // 콘텐츠 영역 최소 높이 유지
        contentArea.style.minHeight = 'calc(100vh - 200px)';
        
        // 🔧 페이지 로드 시 기존 보고서들을 백그라운드에서 로컬 상태에 로드
        loadExistingReportsToLocalState().then(async () => {
            // 로드 완료 후 UI 새로고침 (버튼 상태 업데이트)
            const statsRefresh = await calculateQuarterlyTestStats();
            const tableContainer = document.querySelector('.student-status-table tbody');
            if (tableContainer) {
                tableContainer.innerHTML = generateAIStudentStatusRows(statsRefresh);
            }
            console.log('🔄 보고서 상태에 따른 UI 새로고침 완료');
        }).catch(error => {
            console.error('❌ 백그라운드 보고서 로드 실패:', error);
        });
        
        // 🔧 관리자 모드가 아닌 경우 필터 무시하고 교사 본인 정보만 사용
        const filters = TeacherDashboard.isAdminMode ? (TeacherDashboard.filters || {}) : {};
        const school = TeacherDashboard.isAdminMode ? (filters.school || TeacherDashboard.teacherInfo.school || '') : (TeacherDashboard.teacherInfo.school || '');
        const grade = TeacherDashboard.isAdminMode ? (filters.grade || TeacherDashboard.teacherInfo.grade || '') : (TeacherDashboard.teacherInfo.grade || '');
        const classNum = TeacherDashboard.isAdminMode ? (filters.class || TeacherDashboard.teacherInfo.class || '') : (TeacherDashboard.teacherInfo.class || '');

        // 관리자 모드에서 필터가 완전하지 않은 경우 안내 화면 표시
        if (TeacherDashboard.isAdminMode && (!school || !grade || !classNum)) {
            contentArea.innerHTML = `
                <div class="tests-overview-container" style="min-height: calc(100vh - 250px);">
                    <div class="analysis-header">
                        <div class="header-content">
                            <div class="title-section">
                                <h2 class="page-title">
                                    <i class='bx bx-clipboard-check'></i> 검사 결과
                                </h2>
                                <p class="page-subtitle">우리 반 학생들의 검사 결과를 확인해보세요</p>
                            </div>
                        </div>
                    </div>
                    <div style="display: flex; justify-content: center; align-items: center; min-height: 300px;">
                        <div style="text-align: center; background: #f8f9fa; padding: 40px 60px; border-radius: 12px; border: 2px solid #e9ecef;">
                            <div style="color: #495057; font-size: 1.4rem; font-weight: 600; margin-bottom: 8px;">
                                학교, 학년, 반을 선택해주세요
                            </div>
                            <div style="color: #6c757d; font-size: 1rem;">
                                상단 필터에서 조건을 선택하시면 학생 목록이 표시됩니다
                            </div>
                        </div>
                    </div>
                </div>
`;
            return;
        }

        window.OverviewModule.state.students = await getStudentsByClass(school, grade, classNum);
        window.OverviewModule.state.sctTests = await getAllSCTTests(school, grade, classNum);
        window.OverviewModule.state.htpTests = await getAllHTPTests(school, grade, classNum);

        await preloadAIResults();

        if (window.selectedTest) {
            if (window.selectedTest.type === 'sct' && typeof window.showSCTDetail === 'function') {
                await window.showSCTDetail(window.selectedTest.id);
            } else if (window.selectedTest.type === 'htp' && typeof window.showHTPDetail === 'function') {
                await window.showHTPDetail(window.selectedTest.id);
            }
            window.selectedTest = null;
            return;
        }

        showTestsOverview();

    } catch (error) {
        console.error('검사 결과 탭 로드 오류:', error);
        if (contentArea) {
            contentArea.innerHTML = `
                <div class="error-container" style="min-height: calc(100vh - 250px);">
                    <i class='bx bx-error-circle'></i>
                    <p>검사 결과를 불러오는 중 오류가 발생했습니다.</p>
                    <button class="btn btn-primary" onclick="renderTestsTab()">다시 시도</button>
                </div>
            `;
        } else {
            console.warn('⚠️ contentArea가 null이어서 오류 메시지를 표시할 수 없음');
        }
    }
}

/**
 * 검사 현황 개요 표시 (AI 결과 기반)
 */
async function showTestsOverview() {
    const contentArea = document.getElementById('tab-content');
    window.OverviewModule.state.viewMode = 'overview';

    // 🔧 새로운 시스템에서는 캐시 로드 불필요 (Firestore 직접 조회)
    // 🔄 새로운 보고서 시스템으로 UI 렌더링 시작

    const stats = await calculateQuarterlyTestStats();
    
    // 현재 선택된 분기에 따른 버튼 텍스트 결정
    const currentQuarter = window.OverviewModule.state.currentQuarter;
    const quarterName = currentQuarter === 'all' ? '전체' : QuarterInfo[currentQuarter]?.name || `${currentQuarter}분기`;

    contentArea.innerHTML = `
    <div class="tests-overview" style="min-height: calc(100vh - 250px);">
        <div class="analysis-header teacher-header-unified app-shell__teacher-header">
            <div class="header-content">
                <div class="title-section">
                    <h2 class="page-title">
                        <i class='bx bx-clipboard'></i> AI 검사 분석 시스템
                    </h2>
                    <p class="page-subtitle">학생들의 심리검사 결과를 종합적으로 분석하고 관리합니다</p>
                </div>
            </div>
            <div class="quarter-selector" style="display: flex; align-items: center; gap: 10px;">
                <label for="quarter-select" style="margin: 0; white-space: nowrap;">조회기간 선택 :</label>
                <select id="quarter-select" onchange="changeQuarter(this.value)">
                    <option value="all">전체 보기</option>
                    <option value="1" ${window.OverviewModule.state.currentQuarter === 1 ? 'selected' : ''}>1분기 (3-5월)</option>
                    <option value="2" ${window.OverviewModule.state.currentQuarter === 2 ? 'selected' : ''}>2분기 (6-8월)</option>
                    <option value="3" ${window.OverviewModule.state.currentQuarter === 3 ? 'selected' : ''}>3분기 (9-11월)</option>
                    <option value="4" ${window.OverviewModule.state.currentQuarter === 4 ? 'selected' : ''}>4분기 (12-2월)</option>
                </select>
            </div>
        </div>

            <!-- 검사 현황 요약 -->
            <div class="test-summary-cards">
                <div class="summary-card total">
                    <div class="card-icon">
                        <i class='bx bx-group'></i>
                    </div>  
                    <div class="card-content">
                        <h3>전체 학생</h3>
                        <div class="card-value">${stats.totalStudents}</div>
                        <div class="card-subtext">명</div>
                    </div>
                </div>

                <div class="summary-card sct">
                    <div class="card-icon">
                        <i class='bx bx-edit'></i>
                    </div>
                    <div class="card-content">
                        <h3>SCT 완료</h3>
                        <div class="card-value">${stats.sctCompleted}/${stats.totalStudents}</div>
                        <div class="card-subtext">${stats.sctCompletionRate}% 완료</div>
                    </div>
                </div>

                <div class="summary-card htp">
                    <div class="card-icon">
                        <i class='bx bx-paint'></i>
                    </div>
                    <div class="card-content">
                        <h3>HTP 완료</h3>
                        <div class="card-value">${stats.htpCompleted}/${stats.totalStudents}</div>
                        <div class="card-subtext">${stats.htpCompletionRate}% 완료</div>
                    </div>
                </div>

                <div class="summary-card personality">
                    <div class="card-icon">
                        <i class='bx bx-search'></i>
                    </div>
                    <div class="card-content">
                        <h3>성격검사 완료</h3>
                        <div class="card-value">${stats.personalityCompleted || 0}/${stats.totalStudents}</div>
                        <div class="card-subtext">${stats.personalityCompletionRate || 0}% 완료</div>
                    </div>
                </div>

                <div class="summary-card attention">
                    <div class="card-icon">
                        <i class='bx bx-brain'></i>
                    </div>
                    <div class="card-content">
                        <h3>AI 위험도 분석</h3>
                        <div class="card-value">${stats.highRiskStudents}</div>
                        <div class="card-subtext">명 주의 / 위험</div>
                    </div>
                </div>
            </div>

            <!-- AI 위험 감지 알림 -->
            <div class="risk-detection-section">
                <h3 class="section-title">
                    <i class='bx bx-bell'></i> AI 통합 위험 감지 알림
                    <span class="risk-count">${stats.priorityStudents.length}</span>
                </h3>
                <div class="risk-list">
                    ${generateAIRiskStudentsList(stats.priorityStudents)}
                </div>
            </div>

            <!-- 학급 검사 현황 테이블 -->
            <div class="test-status-section">
                <h3 class="section-title">
                    <i class='bx bx-list-ul'></i> 학급 검사 현황 (AI 분석 기반)
                    <div class="section-title-buttons">
                        <div class="normal-test-actions" id="normal-test-actions">
                            <button class="btn btn-success" onclick="generateBatchReports()" id="batch-report-btn">
                                <i class='bx bx-brain'></i> 일괄 보고서 생성하기
                            </button>
                        </div>
                        <div class="bulk-actions" id="bulk-test-actions" style="display: none;">
                            <span class="selected-count" id="selected-test-count">0명 선택됨</span>
                            <button class="btn btn-success" onclick="generateBatchReportsForSelectedTests()">
                                <i class='bx bx-file-text'></i> 선택 학생 보고서 생성
                            </button>
                            <button class="btn btn-danger" onclick="deleteBulkTestsSelected()">
                                <i class='bx bx-trash'></i> 선택 학생 결과 삭제
                            </button>
                        </div>
                        <button class="btn btn-danger" onclick="deleteAllReports()" id="delete-all-btn">
                            <i class='bx bx-trash'></i> ${quarterName} 보고서 삭제하기
                        </button>
                    </div>
                </h3>
                <div class="test-status-table-container">
                    <table class="test-status-table">
                        <thead>
                            <tr>
                                <th class="checkbox-column">
                                    <label class="checkbox-container">
                                        <input type="checkbox" id="select-all-tests" onchange="toggleSelectAllTests()">
                                        <span class="checkmark"></span>
                                    </label>
                                </th>
                                <th>번호</th>
                                <th>이름</th>
                                <th>생각탐험수첩<br>(SCT 검사)</th>
                                <th>위험도<br>(SCT)</th>
                                <th>마음그림여행<br>(HTP 검사)</th>
                                <th>위험도<br>(HTP)</th>
                                <th>종합분석<br>(SCT, HTP)</th>
                                <th>위험도<br>(종합)</th>
                                <th class="personality-separator">성격돋보기<br>(성격검사)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${generateAIStudentStatusRows(stats)}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

// =================================================================
// 종합 보고서 생성 시스템 (대폭 개선)
// =================================================================

/**
 * 🎯 종합 전문 보고서 생성 (개선된 SCT+HTP 통합 분석 + 아동심리상담가 관점)
 */
async function generateComprehensiveReport(student, sctAnalysis, htpAnalysis) {


    const grade = parseInt(student.grade);

    console.log('종합분석 보고서 생성 시작: 학생 ' + student.name);

    // 🎯 개선된 종합 점수 계산 (아동심리상담가 관점)
    const comprehensiveScoreResult = calculateComprehensiveScore(student, sctAnalysis, htpAnalysis);
    const overallScore = comprehensiveScoreResult.score;
    const overallRiskLevel = getRiskLevelFromScore(overallScore);

    console.log(`✅ 아동심리상담가 관점 종합 점수: ${overallScore}점 (${getRiskLevelText(overallRiskLevel)})`);

    // 단순화된 종합 분석 프롬프트
    const comprehensivePrompt = `
당신은 초등학교 전문 교육심리상담사입니다. ${grade}학년 ${student.class}반 ${student.number}번 ${student.name} 학생의 SCT(문장완성검사)와 HTP(그림검사) 결과를 종합분석해주세요.

**검사 결과:**
- SCT 점수: ${sctAnalysis.totalScore}/10점 (${getRiskLevelText(sctAnalysis.riskLevel)})
- HTP 점수: ${htpAnalysis.totalScore}/10점 (${getRiskLevelText(htpAnalysis.riskLevel)})
- 종합 점수: ${overallScore}/10점 (${getRiskLevelText(overallRiskLevel)}) ← 아동심리상담가 관점으로 계산됨

**SCT 분석결과:**
${sctAnalysis.overallAssessment || 'SCT 분석 결과 없음'}

**HTP 분석결과:**
${htpAnalysis.overallAssessment || 'HTP 분석 결과 없음'}

다음 3개 섹션으로 나누어 작성해주세요:

===핵심인사이트===
SCT와 HTP 검사를 종합했을 때 이 학생의 가장 중요한 특징 3가지를 구체적으로 설명해주세요.
===학생프로필===
이 학생의 심리적 특성을 다음 4개 영역으로 나누어 분석해주세요. 각 영역마다 **[영역명]** 구분자와 점수를 반드시 사용해주세요:
**[인지적특성]**
점수: [1-10점 숫자만]
SCT와 HTP 결과를 바탕으로 이 학생의 학습능력, 사고방식, 문제해결 접근법을 3-4문장으로 구체적으로 분석해주세요.
**[정서적특성]**
점수: [1-10점 숫자만]
SCT와 HTP 결과를 바탕으로 이 학생의 감정표현, 감정조절, 정서적 안정성을 3-4문장으로 구체적으로 분석해주세요.
**[사회적특성]**
점수: [1-10점 숫자만]
SCT와 HTP 결과를 바탕으로 이 학생의 또래관계, 소통방식, 집단 내 역할을 3-4문장으로 구체적으로 분석해주세요.
**[자아개념]**
점수: [1-10점 숫자만]
SCT와 HTP 결과를 바탕으로 이 학생의 자존감, 자기인식, 미래에 대한 태도를 3-4문장으로 구체적으로 분석해주세요.

각 영역마다 **[영역명]** 표시와 점수를 정확히 사용하고, 3-4문장으로 완전히 작성해주세요.

**중요: 점수 계산 과정이나 수식은 절대 포함하지 말고, 순수한 심리적 특성 분석만 작성해주세요.**

===교실전략===
담임교사가 수업시간과 일상에서 이 학생을 효과적으로 지도할 수 있는 구체적인 방법을 정확히 4가지만 제시해주세요.

각 섹션은 === 구분자로 명확히 나누어서 작성해주세요.
`;

    try {
        console.log('🤖 AI 종합분석 요청 시작...');
        console.log('프롬프트 길이:', comprehensivePrompt.length);
        
        // API 키 확인
        if (typeof callGeminiAPI !== 'function') {
            throw new Error('AI API 함수가 로드되지 않았습니다. 페이지를 새로고침해주세요.');
        }
        
        const comprehensiveReport = await callGeminiAPI(comprehensivePrompt, 6000);

        console.log('🤖 AI 응답 받음:', {
            responseExists: !!comprehensiveReport,
            responseLength: comprehensiveReport ? comprehensiveReport.length : 0,
            responsePreview: comprehensiveReport ? comprehensiveReport.substring(0, 200) + '...' : 'null'
        });

        if (!comprehensiveReport || comprehensiveReport.trim() === '') {
            console.error('❌ AI 응답이 비어있음');
            throw new Error('AI 응답이 비어있습니다. 잠시 후 다시 시도해주세요.');
        }

        // 응답 내용 검증
        if (!comprehensiveReport.includes('핵심인사이트') && !comprehensiveReport.includes('학생프로필') && !comprehensiveReport.includes('교실전략')) {
            console.warn('⚠️ AI 응답이 예상 형식과 다름. 원본 응답 사용');
        }

        // 안전한 섹션 추출 (기본값 보장)
        console.log('📊 섹션 추출 시작...');
        const keyInsights = extractSectionImproved(comprehensiveReport, '핵심인사이트') || '이 학생의 SCT와 HTP 검사 결과를 종합한 주요 특징을 분석하고 있습니다.';
        const studentProfile = extractSectionImproved(comprehensiveReport, '학생프로필') || '학생의 인지적, 정서적, 사회적, 자아개념 측면을 종합적으로 분석하고 있습니다.';
        const classroomStrategy = extractSectionImproved(comprehensiveReport, '교실전략') || '담임교사가 활용할 수 있는 구체적인 지도 전략을 준비하고 있습니다.';
        
        // 영역별 점수 추출
        const domainScores = extractDomainScores(comprehensiveReport);
        
        // 영역별 점수를 기반으로 종합점수 재계산
        const recalculatedScore = calculateComprehensiveScoreFromDomains(domainScores, student.grade);
        const finalOverallScore = recalculatedScore.score;
        const finalOverallRiskLevel = getRiskLevelFromScore(finalOverallScore);

        console.log('📊 섹션 및 점수 추출 완료:', {
            keyInsightsLength: keyInsights.length,
            studentProfileLength: studentProfile.length,
            classroomStrategyLength: classroomStrategy.length,
            originalScore: overallScore,
            recalculatedScore: finalOverallScore,
            domainScores: domainScores
        });

        const result = {
            keyInsights: keyInsights,
            studentProfile: studentProfile,
            classroomStrategy: classroomStrategy,
            overallRiskLevel: finalOverallRiskLevel,
            overallScore: finalOverallScore,
            fullReport: comprehensiveReport,
            reportDate: new Date().toISOString(),
            sctAnalysis: sctAnalysis || {},
            htpAnalysis: htpAnalysis || {},
            // 🎯 점수 계산 설명 추가 (재계산된 점수 기반)
            scoreExplanation: recalculatedScore.explanation,
            scoreBreakdown: recalculatedScore.breakdown,
            // 영역별 점수 추가
            domainScores: domainScores
        };

        console.log('✅ 종합 보고서 생성 완료:', {
            studentName: student.name,
            overallScore: result.overallScore,
            overallRiskLevel: result.overallRiskLevel,
            hasAllSections: !!(result.keyInsights && result.studentProfile && result.classroomStrategy),
            resultKeys: Object.keys(result)
        });
        
        return result;
    } catch (error) {
        console.error('❌ 종합 보고서 생성 오류:', error);
        console.error('❌ 오류 세부사항:', {
            errorMessage: error.message,
            errorStack: error.stack,
            studentName: student.name,
            studentNumber: student.number,
            sctAnalysisExists: !!sctAnalysis,
            htpAnalysisExists: !!htpAnalysis
        });
        

        
        // 사용자에게 구체적인 오류 전달
        if (error.message.includes('API 키') || error.message.includes('인증')) {
            throw new Error(`AI 분석 중 인증 오류가 발생했습니다: ${error.message}`);
        } else if (error.message.includes('한도') || error.message.includes('429')) {
            throw new Error(`AI 분석 한도를 초과했습니다: ${error.message}`);
        } else if (error.message.includes('네트워크') || error.message.includes('fetch')) {
            throw new Error(`네트워크 연결 오류가 발생했습니다: ${error.message}`);
        } else {
            throw new Error(`AI 종합분석 중 오류가 발생했습니다: ${error.message}`);
        }
    }
}
/**
 * 종합 전문 보고서 표시 (수정된 UI + 점수 계산 설명 추가)
 */
async function showProfessionalReport(studentNumber, forceRegenerate = false) {
    // 🔧 종합분석 보고서 표시
    console.log(`종합 전문 보고서 표시 시작: 학생 번호 ${studentNumber}${forceRegenerate ? ' (강제 재생성)' : ''}`);

    const contentArea = document.getElementById('tab-content');
    window.OverviewModule.state.viewMode = 'comprehensive-report';

    scrollToTop();

    // 학생 정보 찾기
    const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
    if (!student) {
        alert('학생 정보를 찾을 수 없습니다.');
        showTestsOverview();
        return;
    }

    // 🔒 교사 권한 검증: 현재 교사가 해당 학생의 종합분석 결과를 볼 권한이 있는지 확인
    const currentTeacher = window.TeacherDashboard?.teacherInfo || window.AppState?.currentUser;
    if (currentTeacher && !window.TeacherDashboard?.isAdminMode) {
        if (student.school !== currentTeacher.school ||
            student.grade != currentTeacher.grade ||
            student.class != currentTeacher.class) {
            
            console.error('⚠️ 권한 없음: 다른 학교/학년/반 학생의 종합분석 결과 접근 시도');
            console.error('교사 정보:', {
                school: currentTeacher.school,
                grade: currentTeacher.grade,
                class: currentTeacher.class
            });
            console.error('학생 정보:', {
                school: student.school,
                grade: student.grade,
                class: student.class,
                number: student.number,
                name: student.name
            });
            
            alert('⚠️ 접근 권한이 없습니다.\n본인이 담당하는 학급의 학생 결과만 확인할 수 있습니다.');
            showTestsOverview();
            return;
        }
    }

    // 🔧 디버깅: 학생 정보 확인
    console.log(`🔍 종합분석 대상 학생 정보:`, {
        number: studentNumber,
        school: student.school,
        grade: student.grade,
        class: student.class,
        name: student.name
    });

    // 🔧 디버깅: 사용 가능한 검사 데이터 확인
    const availableSCTs = window.OverviewModule.state.sctTests.filter(t => t.student.number == studentNumber);
    const availableHTPs = window.OverviewModule.state.htpTests.filter(t => t.studentInfo.number == studentNumber);
    
    console.log(`🔍 학생 ${studentNumber}번의 사용 가능한 검사:`, {
        sctTests: availableSCTs.map(t => ({ 
            id: t.id, 
            school: t.student.school, 
            grade: t.student.grade, 
            class: t.student.class,
            date: t.date 
        })),
        htpTests: availableHTPs.map(t => ({ 
            id: t.id, 
            school: t.studentInfo.school, 
            grade: t.studentInfo.grade, 
            class: t.studentInfo.class,
            date: t.date 
        }))
    });

    // 🔧 학교별 고유성을 고려한 SCT 및 HTP 검사 찾기 (완화된 조건)
    let sctTest = window.OverviewModule.state.sctTests.find(t => 
        t.student.number == studentNumber &&
        t.student.school == student.school &&
        t.student.grade == student.grade &&
        t.student.class == student.class
    );
    let htpTest = window.OverviewModule.state.htpTests.find(t => 
        t.studentInfo.number == studentNumber &&
        t.studentInfo.school == student.school &&
        t.studentInfo.grade == student.grade &&
        t.studentInfo.class == student.class
    );

    // 🔧 엄격한 조건으로 찾지 못하면 학생 번호만으로 찾기 (호환성)
    if (!sctTest && availableSCTs.length > 0) {
        console.log(`⚠️ 엄격한 조건으로 SCT 검사를 찾지 못함. 학생 번호만으로 검색 시도...`);
        sctTest = availableSCTs.sort((a, b) => new Date(b.date) - new Date(a.date))[0]; // 가장 최근 검사
        console.log(`✅ SCT 검사 발견 (호환성 모드):`, {
            id: sctTest.id,
            school: sctTest.student.school,
            grade: sctTest.student.grade,
            class: sctTest.student.class
        });
    }

    if (!htpTest && availableHTPs.length > 0) {
        console.log(`⚠️ 엄격한 조건으로 HTP 검사를 찾지 못함. 학생 번호만으로 검색 시도...`);
        htpTest = availableHTPs.sort((a, b) => new Date(b.date) - new Date(a.date))[0]; // 가장 최근 검사
        console.log(`✅ HTP 검사 발견 (호환성 모드):`, {
            id: htpTest.id,
            school: htpTest.studentInfo.school,
            grade: htpTest.studentInfo.grade,
            class: htpTest.studentInfo.class
        });
    }

    if (!sctTest || !htpTest) {
        alert('해당 학생의 생각탐험수첩(SCT) 또는 마음그림여행(HTP) 검사가 완료되지 않았습니다.');
        showTestsOverview();
        return;
    }

    // 🔧 학교별 고유 식별자로 기존 종합 보고서 확인
    const sanitizedSchool = student.school ? student.school.replace(/[^a-zA-Z0-9가-힣]/g, '') : '';
    const comprehensiveKey = sanitizedSchool ? `${sanitizedSchool}_${student.grade}_${student.class}_${student.number}_comprehensive` : `${studentNumber}_comprehensive`;
    let comprehensiveResult = window.OverviewModule.state.aiResults[comprehensiveKey];
    
    // 🔧 디버깅: 로컬 상태 키 및 데이터 확인
    console.log(`🔍 종합 보고서 로컬 상태 확인:`, {
        searchKey: comprehensiveKey,
        found: !!comprehensiveResult,
        allKeys: Object.keys(window.OverviewModule.state.aiResults).filter(k => k.includes('comprehensive')),
        aiResultsSize: Object.keys(window.OverviewModule.state.aiResults).length
    });

    // 강제 재생성이 요청된 경우 기존 결과 무시
    if (forceRegenerate) {
        console.log(`🔄 강제 재생성 요청: 기존 캐시 무시하고 새로 생성`);
        comprehensiveResult = null;
    }
    
    // 로컬 상태에 없거나 강제 재생성인 경우 Firestore에서 로드 시도 (새 방식 + 호환성 모드)
    if (!comprehensiveResult && !forceRegenerate) {
        console.log(`🔍 종합 보고서 Firestore에서 로드 시도: 학생 ${studentNumber}`);
        
        // 1. 새로운 학교별 고유 식별자로 시도
        let existingReport = await loadComprehensiveReport(studentNumber, student);
        
        // 2. 찾지 못하면 기존 방식으로 시도 (호환성)
        if (!existingReport) {
            console.log(`⚠️ 새 방식으로 종합 보고서를 찾지 못함. 기존 방식으로 재시도...`);
            existingReport = await loadComprehensiveReport(studentNumber, null); // studentInfo 없이 기존 방식
            if (existingReport) {
                console.log(`✅ 기존 방식으로 종합 보고서 발견 (호환성 모드)`);
            }
        }
        
        if (existingReport) {
            comprehensiveResult = {
                riskLevel: existingReport.overallRiskLevel,
                totalScore: existingReport.overallScore,
                report: existingReport
            };
            // 로컬 상태에도 저장
            window.OverviewModule.state.aiResults[comprehensiveKey] = comprehensiveResult;
            console.log(`✅ 기존 종합 보고서 로드 완료: 학생 ${studentNumber}`);
        } else {
            console.log(`❌ 기존 종합 보고서를 찾을 수 없음: 학생 ${studentNumber} (새로 생성 필요)`);
        }
    }

    if (!comprehensiveResult) {
        // 🎨 간단한 종합분석 진행 화면 표시 (SCT/HTP와 동일한 스타일)
        contentArea.innerHTML = `
            <div class="simple-loading-overlay">
                <div class="simple-loading-container">
                    <div class="loading-spinner rotating"></div>
                    <h3>🧠 AI 종합분석 생성 중...</h3>
                    <p>${student.name} 학생의 새로운 종합분석을 생성하고 있습니다.</p>
                    <p style="color: #666; font-size: 0.9em;">잠시만 기다려주세요...</p>
                </div>
            </div>
        `;

        // 🔧 간단한 로딩 화면 스타일링
        setTimeout(() => {
            // 스크롤 방지
            document.body.style.overflow = 'hidden';
            
            const loadingElement = document.querySelector('.simple-loading-overlay');
            if (loadingElement) {
                loadingElement.style.cssText = `
                    position: fixed !important;
                    top: 0 !important;
                    left: 0 !important;
                    right: 0 !important;
                    bottom: 0 !important;
                    width: 100% !important;
                    height: 100% !important;
                    z-index: 999999 !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    background: rgba(255, 255, 255, 0.95) !important;
                    backdrop-filter: blur(5px) !important;
                `;
                
                const container = loadingElement.querySelector('.simple-loading-container');
                if (container) {
                    container.style.cssText = `
                        text-align: center !important;
                        padding: 40px !important;
                        background: white !important;
                        border-radius: 15px !important;
                        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1) !important;
                        max-width: 400px !important;
                        width: 90% !important;
                    `;
                }
                
                const spinner = loadingElement.querySelector('.loading-spinner');
                if (spinner) {
                    spinner.style.cssText = `
                        width: 40px !important;
                        height: 40px !important;
                        border: 4px solid #f3f3f3 !important;
                        border-top: 4px solid #007bff !important;
                        border-radius: 50% !important;
                        margin: 0 auto 20px !important;
                        animation: spin 1s linear infinite !important;
                    `;
                    
                    // CSS 애니메이션 추가
                    if (!document.querySelector('#spin-animation-style')) {
                        const style = document.createElement('style');
                        style.id = 'spin-animation-style';
                        style.textContent = `
                            @keyframes spin {
                                0% { transform: rotate(0deg); }
                                100% { transform: rotate(360deg); }
                            }
                        `;
                        document.head.appendChild(style);
                    }
                }
            }
        }, 50);

        // 종합 보고서 생성 (오류 처리 강화)
        console.log(`🔄 종합 보고서 생성 시작: 학생 ${studentNumber}`);
        let comprehensiveReport;
        
        // SCT와 HTP 분석 결과 로드
        console.log(`🔍 SCT와 HTP 분석 결과 로드 시작: 학생 ${studentNumber}`);
            // 🔧 학교별 구분을 위한 고유 키 생성
    const sanitizedSchool = student.school ? student.school.replace(/[^a-zA-Z0-9가-힣]/g, '') : '';
    const sctKey = sanitizedSchool ? `${sanitizedSchool}_${student.grade}_${student.class}_${student.number}_${sctTest.id}_sct` : `${sctTest.id}_sct`;
    const htpKey = sanitizedSchool ? `${sanitizedSchool}_${student.grade}_${student.class}_${student.number}_${htpTest.id}_htp` : `${htpTest.id}_htp`;
    
    const sctAnalysis = window.OverviewModule.state.aiResults[sctKey] ||
        await loadAIAnalysisResult(sctTest.id, 'sct', student);
    const htpAnalysis = window.OverviewModule.state.aiResults[htpKey] ||
        await loadAIAnalysisResult(htpTest.id, 'htp', student);
        
        if (!sctAnalysis || !htpAnalysis) {
            throw new Error(`분석 결과를 찾을 수 없습니다. SCT=${!!sctAnalysis}, HTP=${!!htpAnalysis}`);
        }
        
        console.log(`✅ 분석 결과 로드 완료: SCT=${!!sctAnalysis}, HTP=${!!htpAnalysis}`);
        
        try {
            comprehensiveReport = await generateComprehensiveReport(student, sctAnalysis, htpAnalysis);
            
            if (!comprehensiveReport || !comprehensiveReport.overallScore) {
                throw new Error('종합 보고서 생성 결과가 올바르지 않습니다.');
            }
            
            console.log(`✅ 종합 보고서 생성 성공: 학생 ${studentNumber}, 점수: ${comprehensiveReport.overallScore}`);
            
        } catch (error) {
            console.error(`❌ 종합 보고서 생성 오류: 학생 ${studentNumber}`, error);
            
            // 스크롤 복원
            document.body.style.overflow = 'auto';
            
            alert(`⚠️ AI 종합분석 생성 중 오류가 발생했습니다.\n\n오류 내용: ${error.message}\n\n잠시 후 다시 시도해주세요.`);
            showTestsOverview();
            return;
        }

        console.log(`✅ 종합 보고서 생성 완료: 학생 ${studentNumber}`);

        // 강화된 저장 로직
        const maxSaveRetries = 3;
        let saveSuccess = false;

        for (let attempt = 1; attempt <= maxSaveRetries; attempt++) {
            console.log(`💾 종합 보고서 저장 시도 ${attempt}/${maxSaveRetries}: 학생 ${studentNumber}`);

            const saved = await saveComprehensiveReport(studentNumber, comprehensiveReport, student);

            if (saved) {
                // 저장 검증
                console.log(`🔍 종합 보고서 저장 검증 중: 학생 ${studentNumber}`);
                const verification = await loadComprehensiveReport(studentNumber, student);

                if (verification && verification.overallScore !== undefined) {
                    console.log(`✅ 종합 보고서 저장 및 검증 완료: 학생 ${studentNumber}`);
                    saveSuccess = true;
                    break;
                } else {
                    console.warn(`⚠️ 종합 보고서 저장 검증 실패, 재시도: 학생 ${studentNumber}`);
                }
            } else {
                console.warn(`⚠️ 종합 보고서 저장 실패 (${attempt}번째 시도): 학생 ${studentNumber}`);
            }

            // 재시도 전 대기
            if (attempt < maxSaveRetries) {
                await new Promise(resolve => setTimeout(resolve, 1500 * attempt));
            }
        }

        if (!saveSuccess) {
            console.error(`❌ 종합 보고서 저장 최종 실패: 학생 ${studentNumber}`);
            alert('⚠️ 종합 보고서 저장에 실패했습니다. 새로고침 후 다시 생성이 필요할 수 있습니다.');
        } else {
            console.log(`🎉 종합 보고서 생성 및 저장 전체 완료: 학생 ${studentNumber}`);
        }

        comprehensiveResult = {
            riskLevel: comprehensiveReport.overallRiskLevel,
            totalScore: comprehensiveReport.overallScore,
            report: comprehensiveReport
        };

        window.OverviewModule.state.aiResults[comprehensiveKey] = comprehensiveResult;
    }

    // 🔧 종합 결과 안전성 검증
    if (!comprehensiveResult || !comprehensiveResult.report) {
        console.error(`❌ 종합 보고서 데이터 없음: 학생 ${studentNumber}`);
        alert('⚠️ 종합 보고서 데이터를 찾을 수 없습니다. 다시 생성해주세요.');
        return;
    }

    const report = comprehensiveResult.report;
    const overallScore = comprehensiveResult.totalScore || 5;
    const overallRisk = comprehensiveResult.riskLevel || 'normal';
    const riskColor = getRiskLevelColor(overallRisk);
    const riskText = getRiskLevelText(overallRisk);
    const riskDescription = getRiskLevelDescription(overallRisk);

    // 🎯 점수 계산 설명 (방어적 코딩)
    const scoreExplanation = (report && report.scoreExplanation) || '점수 계산 설명이 준비되고 있습니다.';
    // 수정된 종합 보고서 UI 렌더링
    contentArea.innerHTML = `
        <div class="comprehensive-report-enhanced" id="comprehensive-printable-area">
            <!-- 프린트 헤더 -->
            <div class="print-header print-only">
                <h1>📊 AI 종합 심리 분석 보고서</h1>
                <div class="print-student-info">
                    <div>
                        <p><strong>👤 학생:</strong> ${student.grade}학년 ${student.class}반 ${student.number}번 ${student.name}</p>
                        <p><strong>🏫 학교:</strong> ${student.school}</p>
                    </div>
                    <div>
                        <p><strong>📚 학급:</strong> ${student.grade}학년 ${student.class}반</p>
                        <p><strong>📅 보고서 작성일:</strong> ${formatDateKorean(report.reportDate)}</p>
                    </div>
                </div>
            </div>

            <!-- AI 종합 분석 헤더 (보라-파랑 그라데이션) -->
            <div class="compact-report-header screen-only" style="background: linear-gradient(135deg, #5E35B1 0%, #7986CB 100%); padding: 6px 30px !important; min-height: auto !important; height: auto !important; border-radius: 12px 12px 0 0;">
                <div class="compact-header-content" style="display: flex; justify-content: space-between; align-items: center; gap: 20px; min-height: auto !important;">
                    <div class="header-left">
                        <button class="btn-back" onclick="showTestsOverview()" style="padding: 6px 12px !important; font-size: 0.85rem !important; height: auto !important; min-height: auto !important;">
                            <i class='bx bx-arrow-back'></i> 목록으로
                        </button>
                    </div>
                    <div class="compact-header-center" style="text-align: center; flex: 1;">
                        <h1 class="compact-report-title" style="margin: 0; font-size: 1.6rem; font-weight: 700; color: white; line-height: 1.3; white-space: nowrap;">📊 AI 종합 심리 분석 보고서</h1>
                        <div class="compact-student-info" style="margin: 12px 0 0 0; font-size: 1.1rem; font-weight: 600;">
                            <span class="student-name" style="color: #FFFFFF !important; font-size: 1.1rem !important; font-weight: 600 !important; text-shadow: 0 1px 3px rgba(0,0,0,0.3) !important;">${student.grade}학년 ${student.class}반 ${student.number}번 ${student.name}</span>
                        </div>
                        <div class="compact-test-dates" style="margin: 12px 0 0 0; font-size: 0.9rem; color: #FFFFFF !important; display: flex; justify-content: center; gap: 15px;">
                            <span style="color: #FFFFFF !important;">📅 분석일: ${formatDateKorean(report.reportDate)}</span>
                        </div>
                    </div>
                    <div class="header-right">
                        <button class="btn btn-secondary" onclick="printComprehensiveReport()">
                            <i class='bx bx-printer'></i> 인쇄
                        </button>
                        <button class="btn btn-info" onclick="regenerateComprehensiveReport('${studentNumber}')" style="background: #E1BEE7; color: #4A148C; border: none;">
                            <i class='bx bx-refresh'></i> 재생성
                        </button>
                    </div>
                </div>
            </div>

            <!-- 종합 위험도 평가 섹션 (수정됨) -->
            <div class="risk-assessment-section">
                <div class="section-header">
                    <h2><i class='bx bx-target-lock'></i> 종합 심리 적응 수준 
                        <span class="score-tooltip comprehensive-tooltip" data-tooltip="🧠 AI 종합점수 계산방식

3, 4학년: 정서, 사회적 특성 각 30%, 인지, 자아개념 각 20%
5, 6학년: 정서, 사회적 특성 각 20%, 인지, 자아개념 각 30%">
                            <i class='bx bx-help-circle' style='color: #666; font-size: 0.8em; cursor: help;'></i>
                        </span>
                    </h2>
                </div>
                <div class="risk-content">
                    <div class="risk-score-display">
                        <div class="score-circle" style="border-color: ${riskColor};">
                            <span class="score-number-large" style="color: ${riskColor};">${overallScore}</span>
                            <span class="score-denominator">/10점</span>
                        </div>
                        <div class="risk-info">
                            <div class="risk-level-badge" style="background-color: ${riskColor};">
                                ${riskText}
                            </div>
                            <p class="risk-description">${riskDescription}</p>
                        </div>
                    </div>
                    <div class="risk-scale">
                    <div class="scale-items">
                        <div class="scale-item">
                            <div class="scale-color" style="background-color: #8BC34A;"></div>
                            <span><strong>매우 건강함 (9-10점):</strong> 모든 영역에서 건강한 적응</span>
                        </div>
                        <div class="scale-item">
                            <div class="scale-color" style="background-color: #AED581;"></div>
                            <span><strong>건강함 (7-8점):</strong> 대부분 영역에서 적절한 적응</span>
                        </div>
                        <div class="scale-item">
                            <div class="scale-color" style="background-color: #FFC107;"></div>
                            <span><strong>성장중 (5-6점):</strong> 일부 영역에서 관심 필요</span>
                        </div>
                        <div class="scale-item">
                            <div class="scale-color" style="background-color: #FF9800;"></div>
                            <span><strong>관심 필요 (3-4점):</strong> 여러 영역에서 적극적 개입 필요</span>
                        </div>
                        <div class="scale-item">
                            <div class="scale-color" style="background-color: #F44336;"></div>
                            <span><strong>집중 지원 (1-2점):</strong> 즉시 전문적 도움 필요</span>
                        </div>
                    </div>
                </div>
                </div>
            </div>

            <!-- 핵심 인사이트 섹션 -->
            <div class="comprehensive-analysis-section">
                <div class="section-header">
                    <h2><i class='bx bx-brain'></i> 핵심 인사이트 (SCT+HTP 통합 분석)</h2>
                </div>
                <div class="analysis-content-simple" style="padding: 0 20px; margin: 0 10px;">
                    ${formatGuideContent((report && report.keyInsights) || '핵심 인사이트를 분석하고 있습니다.')}
                </div>
            </div>

            <!-- 교사용 실용 가이드 섹션들 -->
            <div class="practical-guides">

                <!-- 1. 학생 심리 프로필 -->
                <div class="guide-section profile-section">
                    <div class="guide-header">
                        <h3>🎯 학생 심리 종합 프로필</h3>
                    </div>
                    <div class="guide-content profile-content">
                        ${formatStudentProfile((report && report.studentProfile) || '학생 심리 프로필을 분석하고 있습니다.', report && report.domainScores)}
                    </div>
                </div>

                <!-- 2. 교실 지도 전략 -->
                <div class="guide-section classroom-section">
                    <div class="guide-header">
                        <h3>📚 교실 수업 중 지도 전략 (4가지)</h3>
                    </div>
                    <div class="guide-content">
                        ${formatGuideContent((report && report.classroomStrategy) || '교실 지도 전략을 분석하고 있습니다.')}
                    </div>
                </div>
            </div>

                         <!-- 검사 결과 활용 안내 -->
             <div class="teacher-disclaimer">
                 <div class="disclaimer-header">
                     <span>⚠️ 검사 결과 활용 시 주의사항</span>
                 </div>
                 <div class="disclaimer-content">
                     <ul>
                         <li>본 AI 분석 결과는 학생 이해를 위한 보조자료로만 활용해주시기 바랍니다</li>
                         <li>정확한 심리진단은 자격을 갖춘 전문상담사의 직접 검사가 필요합니다</li>
                         <li>학생에게 우려사항이 발견될 경우 학교 전문상담교사나 외부 전문기관 연계를 권장합니다</li>
                         <li>검사 결과는 학급 지도 참고용으로만 사용하시고, 학생 낙인효과 방지에 주의해주세요</li>
                     </ul>
                 </div>
             </div>

            <!-- 목록으로 돌아가기 -->
            <div style="text-align: center; margin: 40px 0; padding: 30px;">
                <button class="btn btn-primary btn-large" onclick="showTestsOverview()" style="padding: 15px 40px; font-size: 1.2rem;">
                    <i class='bx bx-arrow-back'></i> 목록으로 돌아가기
                </button>
            </div>
        </div>
    `;

    // 🔧 보고서 렌더링 완료 후 스크롤 복원 및 정리
    setTimeout(() => {
        // 스크롤 복원
        document.body.style.overflow = 'auto';
        
        // 맨 위로 스크롤
        scrollToTop();
        
        console.log('✅ 종합 분석 보고서 렌더링 완료 및 스크롤 복원');
    }, 100);
}
// =================================================================
// UI 도우미 함수들
// =================================================================
/**
 * 가이드 내용 포맷팅 (** 표시 제거)
 */
function formatGuideContent(content) {
    if (!content || content.length < 20) {
        return `
            <div class="content-loading">
                <i class='bx bx-brain'></i>
                <p>AI가 상세한 가이드를 분석하고 있습니다.</p>
            </div>
        `;
    }

    // ** 표시 제거
    const cleanContent = content.replace(/\*\*/g, '');

    // 번호나 불릿 포인트로 구분된 내용을 카드 형태로 변환
    const lines = cleanContent.split('\n').filter(line => line.trim());
    const formattedLines = lines.map(line => {
        const trimmed = line.trim();

        // 번호 형태 (1. 2. 3. 4.) 감지
        const numberMatch = trimmed.match(/^(\d+)\.\s*(.+)$/);
        if (numberMatch) {
            return `
                <div class="guide-item numbered">
                    <div class="guide-number">${numberMatch[1]}</div>
                    <div class="guide-text">${numberMatch[2]}</div>
                </div>
            `;
        }

        // 불릿 포인트 (- * •) 감지
        const bulletMatch = trimmed.match(/^[-*•]\s*(.+)$/);
        if (bulletMatch) {
            return `
                <div class="guide-item bulleted">
                    <div class="guide-bullet">•</div>
                    <div class="guide-text">${bulletMatch[1]}</div>
                </div>
            `;
        }

        // 일반 텍스트
        if (trimmed.length > 10) {
            return `<div class="guide-item text"><p>${trimmed}</p></div>`;
        }

        return '';
    }).filter(item => item);

    return formattedLines.join('');
}

/**
 * 학생 프로필 전용 포맷팅 (2x2 그리드 레이아웃) - CSS 분리 버전
 */
function formatStudentProfile(content, domainScores) {
    console.log('=== formatStudentProfile 호출 ===');
    console.log('입력 content:', content);
    console.log('content 길이:', content?.length);
    console.log('영역별 점수:', domainScores);

    if (!content || content.length < 20) {
        console.log('❌ content 부족 - 대기 메시지 표시');
        return `
            <div class="content-loading">
                <i class='bx bx-brain'></i>
                <p>AI가 학생의 심리적 특성을 분석하고 있습니다.</p>
            </div>
        `;
    }

    // ** 표시 및 기타 마크다운 제거
    const cleanContent = content
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/#{1,6}\s*/g, '');

    console.log('정리된 content:', cleanContent);

    // 4개 영역으로 나누기
    const profileAreas = [
        { key: '인지적', icon: '🧠', color: '#4ECDC4', name: '인지적 특성' },
        { key: '정서적', icon: '💙', color: '#FF6B9D', name: '정서적 특성' },
        { key: '사회적', icon: '👥', color: '#FFA726', name: '사회적 특성' },
        { key: '자아', icon: '⭐', color: '#BA68C8', name: '자아개념' }
    ];

    let profileHTML = '<div class="profile-areas-grid">';

    profileAreas.forEach((area, index) => {
        console.log(`${area.name} 영역 분석 시작`);

        // 새로운 구분자 기반 패턴 매칭
        let areaContent = '';

        // 패턴 1: **[영역명]** 구분자 사용
        const bracketPatterns = {
            '인지적': /\[인지적특성\]([\s\S]*?)(?=\[|$)/i,
            '정서적': /\[정서적특성\]([\s\S]*?)(?=\[|$)/i,
            '사회적': /\[사회적특성\]([\s\S]*?)(?=\[|$)/i,
            '자아': /\[자아개념\]([\s\S]*?)(?=\[|$)/i
        };

        const bracketMatch = cleanContent.match(bracketPatterns[area.key]);

        if (bracketMatch && bracketMatch[1] && bracketMatch[1].trim().length > 15) {
            areaContent = bracketMatch[1].trim();
            console.log(`✅ ${area.name} 구분자 매칭 성공:`, areaContent.substring(0, 100));
        } else {
            // 패턴 2: 기존 방식 (백업용) - 더 관대한 매칭
            const fallbackPatterns = {
                '인지적': /인지적[^:]*특성[^:]*:([\s\S]*?)(?=정서적[^:]*특성[^:]*:|사회적[^:]*특성[^:]*:|자아[^:]*개념[^:]*:|$)/i,
                '정서적': /정서적[^:]*특성[^:]*:([\s\S]*?)(?=사회적[^:]*특성[^:]*:|자아[^:]*개념[^:]*:|인지적[^:]*특성[^:]*:|$)/i,
                '사회적': /사회적[^:]*특성[^:]*:([\s\S]*?)(?=자아[^:]*개념[^:]*:|인지적[^:]*특성[^:]*:|정서적[^:]*특성[^:]*:|$)/i,
                '자아': /자아[^:]*개념[^:]*:([\s\S]*?)(?=인지적[^:]*특성[^:]*:|정서적[^:]*특성[^:]*:|사회적[^:]*특성[^:]*:|$)/i
            };

            const fallbackMatch = cleanContent.match(fallbackPatterns[area.key]);

            if (fallbackMatch && fallbackMatch[1] && fallbackMatch[1].trim().length > 15) {
                areaContent = fallbackMatch[1].trim();
                console.log(`✅ ${area.name} 백업 패턴 매칭 성공:`, areaContent.substring(0, 100));
            } else {
                // 패턴 3: 간단한 키워드 매칭
                const simplePatterns = {
                    '인지적': /인지적[^:]*:([\s\S]*?)(?=정서적|사회적|자아|$)/i,
                    '정서적': /정서적[^:]*:([\s\S]*?)(?=사회적|자아|인지적|$)/i,
                    '사회적': /사회적[^:]*:([\s\S]*?)(?=자아|인지적|정서적|$)/i,
                    '자아': /자아[^:]*:([\s\S]*?)(?=인지적|정서적|사회적|$)/i
                };

                const simpleMatch = cleanContent.match(simplePatterns[area.key]);

                if (simpleMatch && simpleMatch[1] && simpleMatch[1].trim().length > 15) {
                    areaContent = simpleMatch[1].trim();
                    console.log(`✅ ${area.name} 간단 패턴 매칭 성공:`, areaContent.substring(0, 100));
                } else {
                    // 패턴 4: 키워드 기반 추출 (최후 수단)
                    const sentences = cleanContent.split(/[.!?]\s+/);
                    const areaKeywords = {
                        '인지적': ['학습', '사고', '인지', '이해', '분석', '논리', '추론', '문제해결', '기억', '집중'],
                        '정서적': ['감정', '정서', '기분', '불안', '행복', '슬픔', '화남', '안정', '조절', '표현'],
                        '사회적': ['친구', '관계', '소통', '협력', '사회', '또래', '집단', '상호작용', '사귐', '어울림'],
                        '자아': ['자신', '자아', '자존감', '정체성', '자신감', '자기', '미래', '꿈', '목표', '가치']
                    };

                    const keywords = areaKeywords[area.key] || [];
                    const relevantSentences = sentences.filter(sentence => {
                        const lowerSentence = sentence.toLowerCase();
                        return keywords.some(keyword => lowerSentence.includes(keyword));
                    });

                    if (relevantSentences.length > 0) {
                        areaContent = relevantSentences.slice(0, 3).join('. ') + '.';
                        console.log(`✅ ${area.name} 키워드 기반 추출:`, areaContent.substring(0, 100));
                    } else {
                        areaContent = `AI가 ${area.name} 영역을 상세히 분석하고 있습니다. 학생의 ${area.name.replace('특성', '').replace('개념', '')} 측면에 대한 전문적인 분석 결과를 곧 제공하겠습니다.`;
                        console.log(`❌ ${area.name} 모든 패턴 실패 - 대기 메시지 사용`);
                    }
                }
            }
        }

        // 내용 정리 및 검증
        areaContent = areaContent
            .replace(/\*\*/g, '')
            .replace(/\*/g, '')
            .replace(/\[.*?\]/g, '')
            .replace(/점수:\s*\d+/g, '')
            .replace(/점수\s*:\s*\d+/g, '')
            .replace(/^\s*점수.*?\d+.*?$/gm, '')
            .replace(/[^\S\r\n]+/g, ' ')
            .trim();

        // 너무 짧거나 의미없는 내용 체크
        if (areaContent.length < 20 || areaContent.includes('분석하고 있습니다')) {
            areaContent = `AI가 ${area.name} 영역을 종합적으로 분석하고 있습니다. SCT와 HTP 검사 결과를 바탕으로 한 ${area.name.replace('특성', '').replace('개념', '')} 측면의 상세한 분석을 곧 제공하겠습니다.`;
        }

        console.log(`최종 ${area.name} 내용 (${areaContent.length}자):`, areaContent);

        // 영역별 점수 가져오기
        const scoreMap = {
            '인지적': 'cognitive',
            '정서적': 'emotional', 
            '사회적': 'social',
            '자아': 'selfConcept'
        };
        
        const scoreKey = scoreMap[area.key];
        const areaScore = domainScores && domainScores[scoreKey] ? domainScores[scoreKey].score : 5;
        const scoreColor = getScoreColor(areaScore);
        
        // domainScores에서 정리된 내용이 있으면 우선 사용
        if (domainScores && domainScores[scoreKey] && domainScores[scoreKey].content && domainScores[scoreKey].content.length > 20) {
            areaContent = domainScores[scoreKey].content;
            console.log(`✅ ${area.name} domainScores에서 정리된 내용 사용:`, areaContent.substring(0, 100));
        }

        profileHTML += `
            <div class="profile-area-card" style="border-left-color: ${area.color};">
                <div class="area-header" style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="area-icon">${area.icon}</span>
                        <h4 style="color: ${area.color}; margin: 0;">${area.name}</h4>
                    </div>
                    <span class="domain-score" style="background: ${scoreColor}; color: white; padding: 4px 8px; border-radius: 12px; font-size: 0.85rem; font-weight: bold;">
                        ${areaScore}/10
                    </span>
                </div>
                <div class="area-content">
                    <p>${areaContent}</p>
                </div>
            </div>
        `;
    });

    profileHTML += '</div>';

    console.log('✅ formatStudentProfile 완료 (2x2 그리드)');
    return profileHTML;
}
// =================================================================
// 새로고침 시 AI 분석 결과 로드 시스템
// =================================================================
/**
 * 페이지 로드/새로고침 시 기존 AI 분석 결과들을 Firestore에서 로드
 * @param {boolean} enableCaching - 로컬 캐시에 저장할지 여부 (기본값: true)
 */
async function loadExistingAIResults(enableCaching = true) {
    if (!window.OverviewModule.state.students) {
        console.warn('⚠️ 학생 데이터가 없어 AI 결과 로드를 건너뜁니다.');
        return;
    }

    const students = window.OverviewModule.state.students;
    let loadedCount = 0;

    console.log(`🔍 ${students.length}명 학생의 기존 AI 분석 결과 로드 시도...`);

    for (const student of students) {
        try {
            const studentNumber = student.number;

            // 1. SCT 분석 결과 로드
            const sctTests = window.OverviewModule.state.sctTests?.filter(t => 
                t.student.number == studentNumber &&
                t.student.school == student.school &&
                t.student.grade == student.grade &&
                t.student.class == student.class
            ) || [];

            for (const sctTest of sctTests) {
                const sctKey = `${sctTest.id}_sct`;
                if (!window.OverviewModule.state.aiResults[sctKey]) {
                    const sctAnalysis = await loadAIAnalysisResult(sctTest.id, 'sct', student) ||
                                      await loadAIAnalysisResult(sctTest.id, 'sct', null); // 호환성
                    if (sctAnalysis && enableCaching) {
                        window.OverviewModule.state.aiResults[sctKey] = sctAnalysis;
                        loadedCount++;
                    } else if (sctAnalysis) {
                        loadedCount++; // 카운트만 증가, 캐시 저장 안함
                    }
                }
            }

            // 2. HTP 분석 결과 로드
            const htpTests = window.OverviewModule.state.htpTests?.filter(t => 
                t.studentInfo.number == studentNumber &&
                t.studentInfo.school == student.school &&
                t.studentInfo.grade == student.grade &&
                t.studentInfo.class == student.class
            ) || [];

            for (const htpTest of htpTests) {
                const htpKey = `${htpTest.id}_htp`;
                if (!window.OverviewModule.state.aiResults[htpKey]) {
                    const htpAnalysis = await loadAIAnalysisResult(htpTest.id, 'htp', student) ||
                                      await loadAIAnalysisResult(htpTest.id, 'htp', null); // 호환성
                    if (htpAnalysis && enableCaching) {
                        window.OverviewModule.state.aiResults[htpKey] = htpAnalysis;
                        loadedCount++;
                    } else if (htpAnalysis) {
                        loadedCount++; // 카운트만 증가, 캐시 저장 안함
                    }
                }
            }

            // 3. 종합분석 보고서 로드
            const comprehensiveKey = `${studentNumber}_comprehensive`;
            if (!window.OverviewModule.state.aiResults[comprehensiveKey]) {
                const comprehensiveReport = await loadComprehensiveReport(studentNumber, student) ||
                                          await loadComprehensiveReport(studentNumber, null); // 호환성
                if (comprehensiveReport && enableCaching) {
                    window.OverviewModule.state.aiResults[comprehensiveKey] = {
                        riskLevel: comprehensiveReport.overallRiskLevel,
                        totalScore: comprehensiveReport.overallScore,
                        report: comprehensiveReport
                    };
                    loadedCount++;
                } else if (comprehensiveReport) {
                    loadedCount++; // 카운트만 증가, 캐시 저장 안함
                }
            }

        } catch (error) {
            console.warn(`⚠️ ${student.name} 학생 AI 결과 로드 오류:`, error);
        }
    }

    console.log(`✅ 기존 AI 분석 결과 로드 완료: ${loadedCount}개 결과 로드됨`);
}

/**
 * AI 분석 결과 로드 완료 후 UI 업데이트
 */
async function updateTestsOverviewAfterLoad() {
    // 현재 보기가 overview 모드일 때만 업데이트
    if (window.OverviewModule.state.viewMode === 'overview') {
        // 통계 다시 계산
        const stats = await calculateQuarterlyTestStats();
        
        // 테이블 부분만 다시 렌더링
        const tableContainer = document.querySelector('.quarter-students-table');
        if (tableContainer) {
            tableContainer.innerHTML = generateAIStudentStatusRows(stats);
            console.log('🔄 검사 결과 테이블 업데이트 완료');
        }
    }
}
// =================================================================
// 통계 및 일괄 처리 시스템 (기존 유지)
// =================================================================

/**
 * 분기별 검사 통계 계산
 */
async function calculateQuarterlyTestStats() {
    console.log('🔍 calculateQuarterlyTestStats 시작 - 현재 분기:', window.OverviewModule.state.currentQuarter);
    
    // 필수 데이터 확인
    if (!window.OverviewModule.state.students || !Array.isArray(window.OverviewModule.state.students)) {
        console.error('❌ 학생 데이터가 없거나 배열이 아닙니다:', window.OverviewModule.state.students);
            return {
        totalStudents: 0,
        sctCompleted: 0,
        htpCompleted: 0,
        personalityCompleted: 0,
        sctCompletionRate: 0,
        htpCompletionRate: 0,
        personalityCompletionRate: 0,
        highRiskStudents: 0,
        priorityStudents: [],
        studentTestStatus: {}
    };
    }
    
    const totalStudents = window.OverviewModule.state.students.length;
    const quarterSctTests = filterDataByQuarter(window.OverviewModule.state.sctTests || [], window.OverviewModule.state.currentQuarter);
    const quarterHtpTests = filterDataByQuarter(window.OverviewModule.state.htpTests || [], window.OverviewModule.state.currentQuarter);
    
    // 성격검사 결과 조회 (분기별 필터링은 하지 않음 - 성격은 상시 유효)
    let personalityResults = [];
    if (window.db) {
        try {
            // Firebase에서 성격검사 결과 조회
            const personalitySnapshot = await window.getDocs(window.collection(window.db, 'personalityResults'));
            personalityResults = personalitySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.warn('성격검사 결과 조회 실패:', error);
        }
    }

    const studentTestStatus = {};
    window.OverviewModule.state.students.forEach(student => {
        studentTestStatus[student.number] = {
            sct: false,
            htp: false,
            personalityCompleted: false,
            student: student,
            sctTest: null,
            htpTest: null,
            personalityTest: null,
            sctReportGenerated: false,
            htpReportGenerated: false,
            personalityReportGenerated: false,
            comprehensiveReportGenerated: false,
            sctRiskLevel: null,
            htpRiskLevel: null,
            comprehensiveRiskLevel: null
        };
    });

    // 🔧 수정: 학생별로 SCT 검사들을 그룹화하여 최신 검사 선택
    const sctTestsByStudent = {};
    quarterSctTests.forEach(test => {
        // 1. 엄격한 조건으로 먼저 매칭 시도
        let matchingStudent = window.OverviewModule.state.students.find(student => 
            student.number == test.student.number &&
            student.school == test.student.school &&
            student.grade == test.student.grade &&
            student.class == test.student.class
        );
        
        // 2. 엄격한 조건으로 찾지 못하면 학생 번호만으로 매칭 (호환성)
        if (!matchingStudent) {
            matchingStudent = window.OverviewModule.state.students.find(student => 
                student.number == test.student.number
            );
            if (matchingStudent) {
                console.log(`🔄 SCT 호환성 매칭: 학생 ${test.student.number}번 (${test.student.school} → ${matchingStudent.school})`);
            }
        }
        
        if (matchingStudent && studentTestStatus[matchingStudent.number]) {
            const studentNumber = matchingStudent.number;
            if (!sctTestsByStudent[studentNumber]) {
                sctTestsByStudent[studentNumber] = [];
            }
            sctTestsByStudent[studentNumber].push(test);
        } else if (test.student.number) {
            console.warn(`🔍 SCT 테스트 매칭 실패: 테스트 학생 정보 ${test.student.school} ${test.student.grade}학년 ${test.student.class}반 ${test.student.number}번`);
        }
    });
    
    // 각 학생의 가장 최근 SCT 검사 선택
    Object.keys(sctTestsByStudent).forEach(studentNumber => {
        const tests = sctTestsByStudent[studentNumber];
        if (tests && tests.length > 0) {
            // 날짜순으로 정렬하여 가장 최근 검사 선택
            const latestTest = tests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
            studentTestStatus[studentNumber].sct = true;
            studentTestStatus[studentNumber].sctTest = latestTest;
            
            if (tests.length > 1) {
                console.log(`📋 학생 ${studentNumber}: ${tests.length}개 SCT 검사 중 최신 선택 (${latestTest.id}, ${latestTest.date})`);
            }
        }
    });

    // 🔧 수정: 학생별로 HTP 검사들을 그룹화하여 최신 검사 선택 (분기 필터링 후)
    console.log(`📊 분기별 HTP 검사 필터링 결과: ${quarterHtpTests.length}개 (전체: ${window.OverviewModule.state.htpTests.length}개)`);
    const htpTestsByStudent = {};
    quarterHtpTests.forEach(test => {
        // 1. 엄격한 조건으로 먼저 매칭 시도
        let matchingStudent = window.OverviewModule.state.students.find(student => 
            student.number == test.studentInfo.number &&
            student.school == test.studentInfo.school &&
            student.grade == test.studentInfo.grade &&
            student.class == test.studentInfo.class
        );
        
        // 2. 엄격한 조건으로 찾지 못하면 학생 번호만으로 매칭 (호환성)
        if (!matchingStudent) {
            matchingStudent = window.OverviewModule.state.students.find(student => 
                student.number == test.studentInfo.number
            );
            if (matchingStudent) {
                console.log(`🔄 HTP 호환성 매칭: 학생 ${test.studentInfo.number}번 (${test.studentInfo.school} → ${matchingStudent.school})`);
            }
        }
        
        if (matchingStudent && studentTestStatus[matchingStudent.number]) {
            const studentNumber = matchingStudent.number;
            if (!htpTestsByStudent[studentNumber]) {
                htpTestsByStudent[studentNumber] = [];
            }
            htpTestsByStudent[studentNumber].push(test);
        } else if (test.studentInfo.number) {
            console.warn(`🔍 HTP 테스트 매칭 실패: 테스트 학생 정보 ${test.studentInfo.school} ${test.studentInfo.grade}학년 ${test.studentInfo.class}반 ${test.studentInfo.number}번`);
        }
    });
    
    // 각 학생의 가장 최근 HTP 검사 선택
    Object.keys(htpTestsByStudent).forEach(studentNumber => {
        const tests = htpTestsByStudent[studentNumber];
        if (tests && tests.length > 0) {
            // 날짜순으로 정렬하여 가장 최근 검사 선택
            const latestTest = tests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
            studentTestStatus[studentNumber].htp = true;
            studentTestStatus[studentNumber].htpTest = latestTest;
            
            // 🔍 디버깅: 모든 학생의 HTP 검사 선택 과정 로그
            console.log(`🎨 학생 ${studentNumber} HTP 검사 선택:`, {
                totalTests: tests.length,
                selectedTestId: latestTest.id,
                selectedDate: latestTest.date,
                allTests: tests.map(t => ({ id: t.id, date: t.date }))
            });
        }
    });

    // 성격검사 결과 처리
    personalityResults.forEach(result => {
        const student = window.OverviewModule.state.students.find(s => 
            s.school === result.school &&
            s.grade === result.grade &&
            s.class === result.class &&
            s.number === result.studentNumber
        );
        
        if (student && studentTestStatus[student.number]) {
            studentTestStatus[student.number].personalityCompleted = true;
            studentTestStatus[student.number].personalityTest = result;
            
            console.log(`🔍 학생 ${student.number} 성격검사 결과 확인됨:`, {
                resultId: result.id,
                timestamp: result.timestamp
            });
        }
    });

    // 교사용 성격검사 분석 보고서 상태 확인
    if (window.db) {
        try {
            const teacherReportsSnapshot = await window.getDocs(window.collection(window.db, 'personalityTeacherReports'));
            const teacherReports = teacherReportsSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            teacherReports.forEach(report => {
                const student = window.OverviewModule.state.students.find(s => 
                    s.school === report.studentInfo?.school &&
                    s.grade === report.studentInfo?.grade &&
                    s.class === report.studentInfo?.class &&
                    s.number === report.studentInfo?.number
                );
                
                if (student && studentTestStatus[student.number]) {
                    studentTestStatus[student.number].personalityTeacherReportGenerated = true;
                    studentTestStatus[student.number].personalityTeacherReport = report;
                    
                    console.log(`📋 학생 ${student.number} 교사용 성격분석 보고서 확인됨:`, {
                        reportId: report.id,
                        timestamp: report.timestamp
                    });
                }
            });
        } catch (error) {
            console.warn('교사용 성격검사 분석 보고서 조회 실패:', error);
        }
    }

    let sctCompleted = 0;
    let htpCompleted = 0;
    let personalityCompleted = 0;
    let highRiskStudents = 0;
    const priorityStudents = [];

    // 🔧 수정: AI 분석 결과 확인 시 실제 저장된 결과도 로드하여 확인
    for (const status of Object.values(studentTestStatus)) {
        if (status.sct) {
            sctCompleted++;
            let sctResult = window.OverviewModule.state.aiResults[`${status.sctTest.id}_sct`];
            
            // 캐시에 없으면 실제 저장된 결과 로드 시도
            if (!sctResult && typeof window.loadAIAnalysisResult === 'function') {
                try {
                    sctResult = await window.loadAIAnalysisResult(status.sctTest.id, 'sct', status.sctTest.student);
                    if (sctResult) {
                        // 캐시에 저장
                        window.OverviewModule.state.aiResults[`${status.sctTest.id}_sct`] = sctResult;
                        console.log(`📥 SCT 분석 결과 로드 완료: 학생 ${status.student.number}, 테스트 ${status.sctTest.id}`);
                    }
                } catch (error) {
                    console.warn(`⚠️ SCT 분석 결과 로드 실패: 학생 ${status.student.number}, 테스트 ${status.sctTest.id}`, error);
                }
            }
            
            if (sctResult) {
                status.sctReportGenerated = true;
                status.sctRiskLevel = sctResult.riskLevel;
            }
        }

        if (status.htp) {
            htpCompleted++;
            let htpResult = window.OverviewModule.state.aiResults[`${status.htpTest.id}_htp`];
            
            // 🔍 디버깅: HTP 결과 확인 과정 상세 로그
            console.log(`🔍 학생 ${status.student.number} HTP 결과 확인:`, {
                studentName: status.student.name,
                selectedTestId: status.htpTest.id,
                selectedTestDate: status.htpTest.date,
                cacheKey: `${status.htpTest.id}_htp`,
                hasCachedResult: !!htpResult,
                cachedResultKeys: htpResult ? Object.keys(htpResult) : null
            });
            
            // 캐시에 없으면 실제 저장된 결과 로드 시도
            if (!htpResult && typeof window.loadAIAnalysisResult === 'function') {
                try {
                    console.log(`📥 학생 ${status.student.number} HTP 결과 로드 시도: ${status.htpTest.id}`);
                    htpResult = await window.loadAIAnalysisResult(status.htpTest.id, 'htp', status.htpTest.studentInfo);
                    if (htpResult) {
                        // 캐시에 저장
                        window.OverviewModule.state.aiResults[`${status.htpTest.id}_htp`] = htpResult;
                        console.log(`✅ HTP 분석 결과 로드 완료: 학생 ${status.student.number}, 테스트 ${status.htpTest.id}`);
                    } else {
                        console.log(`❌ HTP 분석 결과 없음: 학생 ${status.student.number}, 테스트 ${status.htpTest.id}`);
                        
                        // 🔍 추가 디버깅: 해당 학생의 다른 테스트들도 확인
                        if (htpTestsByStudent[status.student.number]) {
                            console.log(`🔍 학생 ${status.student.number}의 모든 HTP 테스트 확인:`, htpTestsByStudent[status.student.number].map(t => t.id));
                            
                            // 다른 테스트들의 분석 결과도 확인
                            for (const test of htpTestsByStudent[status.student.number]) {
                                const otherResult = window.OverviewModule.state.aiResults[`${test.id}_htp`];
                                if (otherResult) {
                                    console.log(`💡 학생 ${status.student.number}의 다른 HTP 테스트에 결과 있음: ${test.id} (${test.date})`);
                                } else {
                                    console.log(`🔍 학생 ${status.student.number}의 HTP 테스트 ${test.id} 결과 없음`);
                                }
                            }
                        }
                    }
                } catch (error) {
                    console.warn(`⚠️ HTP 분석 결과 로드 실패: 학생 ${status.student.number}, 테스트 ${status.htpTest.id}`, error);
                }
            }
            
            if (htpResult) {
                status.htpReportGenerated = true;
                status.htpRiskLevel = htpResult.riskLevel;
                console.log(`🎯 학생 ${status.student.number} HTP 보고서 생성 상태: TRUE`);
            } else {
                console.log(`❌ 학생 ${status.student.number} HTP 보고서 생성 상태: FALSE (결과 없음)`);
            }
        }
        
        // 종합분석 결과 확인
        // 🔧 수정: SCT와 HTP 검사가 완료되면 종합분석 존재 여부 확인 (개별 보고서 생성 여부와 무관)
        if (status.sct && status.htp) {
            const comprehensiveKey = `${status.student.number}_comprehensive`;
            let comprehensiveResult = window.OverviewModule.state.aiResults[comprehensiveKey];
            
            // 캐시에 없으면 실제 저장된 종합분석 결과 로드 시도
            if (!comprehensiveResult) {
                try {
                    // 🔧 수정: TeacherReportManager의 loadComprehensiveReport 사용 (더 정확함)
                    let loadedReport = null;
                    if (window.TeacherReportManager && typeof window.TeacherReportManager.loadComprehensiveReport === 'function') {
                        loadedReport = await window.TeacherReportManager.loadComprehensiveReport(status.student);
                        console.log(`🔍 TeacherReportManager로 종합분석 로드 시도: 학생 ${status.student.number}`);
                    } else if (typeof window.loadComprehensiveReport === 'function') {
                        loadedReport = await window.loadComprehensiveReport(status.student.number, status.student);
                        console.log(`🔍 기존 방식으로 종합분석 로드 시도: 학생 ${status.student.number}`);
                    }
                    if (loadedReport && (loadedReport.overallScore || loadedReport.totalScore)) {
                        // 올바른 형식으로 캐시에 저장
                        comprehensiveResult = {
                            riskLevel: loadedReport.overallRiskLevel || loadedReport.riskLevel,
                            totalScore: loadedReport.overallScore || loadedReport.totalScore,
                            report: loadedReport
                        };
                        window.OverviewModule.state.aiResults[comprehensiveKey] = comprehensiveResult;
                        console.log(`📥 종합분석 결과 로드 완료: 학생 ${status.student.number} (점수: ${comprehensiveResult.totalScore})`);
                    } else {
                        console.log(`❌ 학생 ${status.student.number}: 종합분석 보고서 없음 또는 유효하지 않음`);
                        
                        // 🔧 중요: Firestore에 없다면 로컬 캐시에서도 완전 삭제
                        if (window.OverviewModule.state.aiResults[comprehensiveKey]) {
                            delete window.OverviewModule.state.aiResults[comprehensiveKey];
                            console.log(`🗑️ 로컬 캐시에서 잘못된 종합분석 데이터 삭제: ${comprehensiveKey}`);
                        }
                        
                        // 다른 가능한 키 패턴도 삭제
                        const additionalKeys = [
                            `${status.student.number}_comprehensive`,
                            `comprehensive_${status.student.number}`,
                            `comprehensive_${status.student.school?.replace(/[^a-zA-Z0-9가-힣]/g, '')}_${status.student.grade}_${status.student.class}_${status.student.number}`
                        ];
                        
                        additionalKeys.forEach(key => {
                            if (window.OverviewModule.state.aiResults[key]) {
                                delete window.OverviewModule.state.aiResults[key];
                                console.log(`🗑️ 로컬 캐시에서 추가 종합분석 데이터 삭제: ${key}`);
                            }
                        });
                    }
                } catch (error) {
                    console.warn(`⚠️ 종합분석 결과 로드 실패: 학생 ${status.student.number}`, error);
                }
            }
            
            if (comprehensiveResult) {
                status.comprehensiveReportGenerated = true;
                status.comprehensiveRiskLevel = comprehensiveResult.overallRiskLevel || comprehensiveResult.riskLevel;
                console.log(`✅ 학생 ${status.student.number}: 종합분석 이미 존재, 생성 상태: TRUE (점수: ${comprehensiveResult.totalScore})`);

                // 📊 종합분석 보고서 기준 위험 학생 감지 및 AI 위험도 분석에 표시
                if (status.comprehensiveRiskLevel === 'attention' || status.comprehensiveRiskLevel === 'danger') {
                    console.log(`⚠️ 종합분석 위험 학생 감지: ${status.student.number}번 ${status.student.name} (위험도: ${status.comprehensiveRiskLevel})`);

                    priorityStudents.push({
                        ...status.student,
                        comprehensiveRisk: {
                            level: status.comprehensiveRiskLevel,
                            score: comprehensiveResult.overallScore || comprehensiveResult.totalScore || 3
                        },
                        sctRisk: {
                            level: status.sctRiskLevel,
                            score: window.OverviewModule.state.aiResults[`${status.sctTest.id}_sct`]?.totalScore || 5
                        },
                        htpRisk: {
                            level: status.htpRiskLevel, 
                            score: window.OverviewModule.state.aiResults[`${status.htpTest.id}_htp`]?.totalScore || 5
                        }
                    });

                    // 위험 학생 수 증가 (priorityStudents와 일치)
                    highRiskStudents++;
                    console.log(`📊 AI 위험도 분석 학생수 증가: ${highRiskStudents}명 (${status.student.name} 추가)`);
                }
            } else {
                console.log(`❌ 학생 ${status.student.number}: 종합분석 없음, 생성 상태: FALSE`);
            }
        }

        // 📝 개별 검사 위험도 감지 제거됨 - 종합분석 보고서 기준으로만 AI 위험도 분석 학생수 계산
        
        // 성격검사 완료 수 카운트
        if (status.personalityCompleted) {
            personalityCompleted++;
        }

        // 🔍 최종 상태 디버깅
        console.log(`🎯 학생 ${status.student.number} (${status.student.name}) 최종 상태:`, {
            sct: status.sct,
            htp: status.htp,
            personalityCompleted: status.personalityCompleted,
            sctReportGenerated: status.sctReportGenerated,
            htpReportGenerated: status.htpReportGenerated,
            comprehensiveReportGenerated: status.comprehensiveReportGenerated,
            selectedSctTest: status.sctTest ? status.sctTest.id : null,
            selectedHtpTest: status.htpTest ? status.htpTest.id : null
        });
    }

    // 📊 최종 통계 디버깅 로그
    console.log('=== AI 위험도 분석 통계 확인 ===');
    console.log(`총 학생 수: ${totalStudents}`);
    console.log(`SCT 완료: ${sctCompleted}`);
    console.log(`HTP 완료: ${htpCompleted}`);
    console.log(`성격검사 완료: ${personalityCompleted}`);
    console.log(`AI 위험도 분석 학생수 (highRiskStudents): ${highRiskStudents}`);
    console.log(`AI 통합 위험 감지 알림 학생수 (priorityStudents): ${priorityStudents.length}`);
    console.log(`위험 학생 목록:`, priorityStudents.map(s => `${s.number}번 ${s.name} (${s.comprehensiveRisk.level})`));
    console.log('===============================');

    return {
        totalStudents,
        sctCompleted,
        htpCompleted,
        personalityCompleted,
        sctCompletionRate: totalStudents > 0 ? Math.round((sctCompleted / totalStudents) * 100) : 0,
        htpCompletionRate: totalStudents > 0 ? Math.round((htpCompleted / totalStudents) * 100) : 0,
        personalityCompletionRate: totalStudents > 0 ? Math.round((personalityCompleted / totalStudents) * 100) : 0,
        highRiskStudents,
        priorityStudents,
        studentTestStatus
    };
}
/**
 * AI 학생 상태 행 생성
 */
function generateAIStudentStatusRows(stats) {
    // 🔧 안전한 처리 추가
    if (!stats || !stats.studentTestStatus) {
        console.error('❌ generateAIStudentStatusRows: stats 또는 studentTestStatus가 없습니다:', stats);
        return '<tr><td colspan="10">데이터를 불러오는 중...</td></tr>';
    }

    const sortedStudents = [...window.OverviewModule.state.students].sort((a, b) => a.number - b.number);

    return sortedStudents.map(student => {
        const status = stats.studentTestStatus[student.number];
        
        // 🔧 status가 없는 경우 안전한 처리
        if (!status) {
            console.warn(`⚠️ 학생 ${student.number}번의 상태 정보가 없습니다.`);
            return `
                <tr data-student-id="${student.id}" data-student-number="${student.number}">
                    <td class="checkbox-column">
                        <label class="checkbox-container">
                            <input type="checkbox" class="test-checkbox" value="${student.id}" onchange="updateSelectAllTestsState()">
                            <span class="checkmark"></span>
                        </label>
                    </td>
                    <td>${student.number}</td>
                    <td>${student.name}</td>
                    <td><span class="incomplete-status">상태 확인 중</span></td>
                    <td><span class="not-available">-</span></td>
                    <td><span class="incomplete-status">상태 확인 중</span></td>
                    <td><span class="not-available">-</span></td>
                    <td><span class="incomplete-status">상태 확인 중</span></td>
                    <td><span class="not-available">-</span></td>
                    <td><span class="incomplete-status">상태 확인 중</span></td>
                    <td><span class="not-available">-</span></td>
                </tr>
            `;
        }

        const sctCompleted = status.sct;
        const htpCompleted = status.htp;
        const sctReportGenerated = status.sctReportGenerated;
        const htpReportGenerated = status.htpReportGenerated;
        const comprehensiveReportGenerated = status.comprehensiveReportGenerated;

        return `
            <tr data-student-id="${student.id}" data-student-number="${student.number}">
                <td class="checkbox-column">
                    <label class="checkbox-container">
                        <input type="checkbox" class="test-checkbox" value="${student.id}" onchange="updateSelectAllTestsState()">
                        <span class="checkmark"></span>
                    </label>
                </td>
                <td>${student.number}</td>
                <td>${student.name}</td>
                <td>
                    ${sctCompleted ? `
                        ${sctReportGenerated ? `
                            <button class="btn btn-xs btn-primary" onclick="showSCTDetailFromOverview('${status.sctTest.id}')">
                                결과보기
                            </button>
                        ` : `
                            <button class="btn btn-xs btn-info" onclick="generateIndividualReport('${student.number}', 'sct')" title="SCT 분석 생성">
                                <i class="bx bx-brain"></i> 생성
                            </button>
                        `}
                    ` : `
                        <span class="incomplete-status">미완료</span>
                    `}
                </td>
                <td>
                    ${sctCompleted && sctReportGenerated ? `
                        <span class="urgency-badge ${status.sctRiskLevel || 'excellent'}" style="background-color: ${getRiskLevelColor(status.sctRiskLevel || 'excellent')}; color: white;">
                            ${getRiskLevelText(status.sctRiskLevel || 'excellent')}
                        </span>
                    ` : `<span class="not-available">-</span>`}
                </td>
                <td>
                    ${htpCompleted ? `
                        ${htpReportGenerated ? `
                            <button class="btn btn-xs btn-secondary" onclick="showHTPDetailFromOverview('${status.htpTest.id}')">
                                결과보기
                            </button>
                        ` : `
                            <button class="btn btn-xs btn-warning" onclick="generateIndividualReport('${student.number}', 'htp')" title="HTP 분석 생성">
                                <i class="bx bx-brain"></i> 생성
                            </button>
                        `}
                    ` : `
                        <span class="incomplete-status">미완료</span>
                    `}
                </td>
                <td>
                    ${htpCompleted && htpReportGenerated ? `
                        <span class="urgency-badge ${status.htpRiskLevel || 'excellent'}" style="background-color: ${getRiskLevelColor(status.htpRiskLevel || 'excellent')}; color: white;">
                            ${getRiskLevelText(status.htpRiskLevel || 'excellent')}
                        </span>
                    ` : `<span class="not-available">-</span>`}
                </td>
                <td>
                    ${(sctCompleted && htpCompleted && sctReportGenerated && htpReportGenerated) ? `
                        ${comprehensiveReportGenerated ? `
                            <button class="btn btn-xs btn-success" onclick="showProfessionalReport('${student.number}')">
                                결과보기
                            </button>
                        ` : `
                            <button class="btn btn-xs btn-success" onclick="generateIndividualReport('${student.number}', 'comprehensive')" title="종합분석 생성">
                                <i class="bx bx-analyze"></i> 생성
                            </button>
                        `}
                    ` : (sctCompleted && htpCompleted) ? `
                        <span class="status-pending">개별분석 대기중</span>
                    ` : `<span class="not-available">-</span>`}
                </td>
                <td>
                    ${(sctCompleted && htpCompleted && comprehensiveReportGenerated) ? `
                        <span class="urgency-badge comprehensive-risk ${status.comprehensiveRiskLevel || 'excellent'}" style="background-color: ${getRiskLevelColor(status.comprehensiveRiskLevel || 'excellent')};">
                            ${getRiskLevelText(status.comprehensiveRiskLevel || 'excellent')}
                        </span>
                    ` : `<span class="not-available">-</span>`}
                </td>
                <td class="personality-separator">
                    ${status.personalityCompleted ? `
                        <div class="personality-buttons">
                            ${status.personalityTeacherReportGenerated ? `
                                <button class="btn btn-xs btn-info" onclick="viewPersonalityTeacherReport('${status.personalityTest?.id}')" title="교사용 전문보고서 보기">
                                    📋 결과보기
                                </button>
                            ` : `
                                <button class="btn btn-xs btn-success" onclick="generatePersonalityTeacherReport('${status.personalityTest?.id}')" title="교사용 전문보고서 생성">
                                    📋 생성
                                </button>
                            `}
                        </div>
                    ` : `
                        <span class="incomplete-status">미완료</span>
                    `}
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * AI 위험 학생 목록 생성
 */
function generateAIRiskStudentsList(priorityStudents) {
    if (priorityStudents.length === 0) {
        return `
            <div class="no-risk" style="text-align: center;">
                <i class='bx bx-check-circle'></i>
                <p style="text-align: center; margin: 10px 0;">AI 분석 결과 현재 고위험 학생이 없습니다.</p>
                <p class="ai-confidence" style="text-align: center; margin: 5px 0;">분석 신뢰도: 높음</p>
            </div>
        `;
    }

    return priorityStudents.map(student => {
        const riskClass = student.comprehensiveRisk.level;
        const riskIcon = riskClass === 'danger' ? '🚨' : '⚠️';

        return `
            <div class="risk-item ${riskClass} ai-enhanced">
                <div class="risk-student-info">
                    <div class="student-name">${student.number}번 ${student.name}</div>
                    <div class="ai-risk-summary">
                        <span class="risk-icon">${riskIcon}</span>
                        <span class="risk-text">AI 종합 위험도: ${getRiskLevelText(riskClass)}</span>
                        <span class="risk-score">(${student.comprehensiveRisk.score}점)</span>
                    </div>
                    <div class="ai-recommendation-preview">
                        전문적 상담과 지속적 관찰이 필요한 학생입니다
                    </div>
                </div>
           </div>
        `;
    }).join('');
}
/**
 * 일괄 보고서 생성
 */
async function generateBatchReports() {
    const batchBtn = document.getElementById('batch-report-btn');

    if (!confirm('아직 생성되지 않은 AI 보고서를 생성하시겠습니까?\n\n생성될 보고서:\n• SCT(생각탐험수첩) AI 분석\n• HTP(마음그림여행) AI 분석\n• 성격돋보기 교사용 전문분석 보고서\n• AI 종합분석 보고서\n\n⚠️ 시간이 다소 소요될 수 있습니다.')) {
        return;
    }

    // 데이터 초기화 상태 확인
    if (!window.OverviewModule.state.students || window.OverviewModule.state.students.length === 0) {
        console.error('❌ 학생 데이터가 없습니다. 먼저 학생 관리에서 학생을 등록해주세요.');
        alert('학생 데이터가 없습니다. 먼저 학생 관리에서 학생을 등록해주세요.');
        return;
    }

    console.log('📊 일괄 보고서 생성 시작 - 데이터 상태:', {
        studentsCount: window.OverviewModule.state.students?.length || 0,
        sctTestsCount: window.OverviewModule.state.sctTests?.length || 0,
        htpTestsCount: window.OverviewModule.state.htpTests?.length || 0,
        currentQuarter: window.OverviewModule.state.currentQuarter
    });

    batchBtn.disabled = true;
    batchBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 보고서 생성 중...';

    try {
        const stats = await calculateQuarterlyTestStats();
        const testsToProcess = [];
        const comprehensiveToProcess = [];

        // stats 객체가 올바르게 반환되었는지 확인
        if (!stats || !stats.studentTestStatus) {
            console.error('❌ calculateQuarterlyTestStats가 올바르지 않은 결과를 반환했습니다:', stats);
            alert('통계 계산 중 오류가 발생했습니다. 페이지를 새로고침 후 다시 시도해주세요.');
            return;
        }

        Object.values(stats.studentTestStatus).forEach(status => {
            // 🔍 디버깅: 각 학생의 상태 로그
            console.log(`🔍 학생 ${status.student.number} 상태 체크:`, {
                sct: status.sct,
                htp: status.htp,
                personality: status.personalityCompleted,
                sctReportGenerated: status.sctReportGenerated,
                htpReportGenerated: status.htpReportGenerated,
                personalityTeacherReportGenerated: status.personalityTeacherReportGenerated,
                comprehensiveReportGenerated: status.comprehensiveReportGenerated
            });
            
            if (status.sct && !status.sctReportGenerated) {
                testsToProcess.push({
                    type: 'sct',
                    student: status.student,
                    test: status.sctTest
                });
            }

            if (status.htp && !status.htpReportGenerated) {
                testsToProcess.push({
                    type: 'htp',
                    student: status.student,
                    test: status.htpTest
                });
            }

            // 🔍 성격돋보기 교사용 보고서 생성 체크
            if (status.personalityCompleted && !status.personalityTeacherReportGenerated) {
                testsToProcess.push({
                    type: 'personality',
                    student: status.student,
                    test: status.personalityTest
                });
            }

            // 🔧 수정: SCT와 HTP 검사만 완료되면 종합분석 생성 (개별 보고서 생성 여부와 무관)
            if (status.sct && status.htp && !status.comprehensiveReportGenerated) {
                console.log(`🔍 종합분석 대상 확인: 학생 ${status.student.number} - 종합분석 생성됨: ${status.comprehensiveReportGenerated}`);
                
                comprehensiveToProcess.push({
                    student: status.student,
                    sctTest: status.sctTest,
                    htpTest: status.htpTest,
                    needsSctAnalysis: !status.sctReportGenerated,
                    needsHtpAnalysis: !status.htpReportGenerated
                });
            } else if (status.sct && status.htp && status.comprehensiveReportGenerated) {
                console.log(`✅ 종합분석 이미 생성됨: 학생 ${status.student.number} - 스킵`);
            }
        });

        const totalCount = testsToProcess.length + comprehensiveToProcess.length;

        if (totalCount === 0) {
            alert('생성할 보고서가 없습니다. 모든 보고서가 이미 생성되었거나 완료된 검사가 없습니다.');
            return;
        }

        let processedCount = 0;
        let actualComprehensiveProcessed = 0;
        let actualPersonalityProcessed = 0;

        // SCT 보고서 일괄 처리 (t-sct.js 함수 호출)
        if (typeof window.processSCTBatchReports === 'function') {
            const sctProcessed = await window.processSCTBatchReports(
                testsToProcess,
                window.OverviewModule.state, // OverviewModule.state를 매개변수로 전달
                (current, total, message) => {
                    batchBtn.innerHTML = `<i class="bx bx-loader-alt bx-spin"></i> ${message} (${current}/${total})`;
                }
            );
            processedCount += sctProcessed;
        }

        // HTP 보고서 처리 (t-htp.js 함수 호출)
        if (typeof window.performAdvancedHTPAnalysis === 'function') {
            const htpTests = testsToProcess.filter(item => item.type === 'htp');
            for (const item of htpTests) {
                try {
                    processedCount++;
                    batchBtn.innerHTML = `<i class="bx bx-loader-alt bx-spin"></i> HTP 분석 중... (${processedCount}/${totalCount})`;

                    // 학생 정보 추출
                    const studentInfo = item.student;
                    
                    let htpAnalysis = await loadAIAnalysisResult(item.test.id, 'htp', studentInfo);
                    if (!htpAnalysis) {
                        htpAnalysis = await window.performAdvancedHTPAnalysis(item.test);
                        await saveAIAnalysisResult(item.test.id, 'htp', htpAnalysis, studentInfo);
                        
                        // API 요청 간격 조절을 위한 지연 (1.5초)
                        await new Promise(resolve => setTimeout(resolve, 1500));
                    }

                    window.OverviewModule.state.aiResults[`${item.test.id}_htp`] = htpAnalysis;
                    console.log(`${item.student.name} 학생 HTP 보고서 생성 완료`);

                } catch (error) {
                    console.error(`${item.student.name} 학생 HTP 보고서 생성 오류:`, error);
                    // 오류 발생 시에도 지연 시간 추가
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }
        }

        // 성격돋보기 교사용 보고서 처리
        if (typeof window.processPersonalityBatchReports === 'function') {
            const personalityTests = testsToProcess.filter(item => item.type === 'personality');
            if (personalityTests.length > 0) {
                console.log(`🔍 성격돋보기 교사용 보고서 ${personalityTests.length}개 처리 시작`);
                
                const personalityProcessed = await window.processPersonalityBatchReports(
                    personalityTests,
                    window.OverviewModule.state,
                    (current, total, message) => {
                        batchBtn.innerHTML = `<i class="bx bx-loader-alt bx-spin"></i> ${message} (${current}/${total})`;
                    }
                );
                processedCount += personalityProcessed;
                actualPersonalityProcessed = personalityProcessed;
                console.log(`✅ 성격돋보기 교사용 보고서 ${personalityProcessed}개 생성 완료`);
            }
        } else {
            console.warn('⚠️ window.processPersonalityBatchReports 함수를 찾을 수 없습니다.');
        }

        // 종합 분석 처리 (개별 분석이 없는 경우 먼저 생성)
        for (const item of comprehensiveToProcess) {
            try {
                processedCount++;
                batchBtn.innerHTML = `<i class="bx bx-loader-alt bx-spin"></i> 종합분석 중... (${processedCount}/${totalCount})`;

                // 🔧 추가: 종합분석 보고서가 이미 존재하는지 다시 한 번 확인
                let existingComprehensive = null;
                if (window.TeacherReportManager && typeof window.TeacherReportManager.loadComprehensiveReport === 'function') {
                    existingComprehensive = await window.TeacherReportManager.loadComprehensiveReport(item.student);
                } else {
                    existingComprehensive = await loadComprehensiveReport(item.student.number, item.student);
                }
                if (existingComprehensive && (existingComprehensive.overallScore || existingComprehensive.totalScore)) {
                    console.log(`✅ ${item.student.name} 학생 종합분석 이미 존재 - 스킵 (점수: ${existingComprehensive.overallScore || existingComprehensive.totalScore})`);
                    continue;
                }

                console.log(`🔄 ${item.student.name} 학생 종합분석 시작 - 기존 보고서 없음, 새로 생성 (SCT 필요: ${item.needsSctAnalysis}, HTP 필요: ${item.needsHtpAnalysis})`);

                let sctAnalysis = window.OverviewModule.state.aiResults[`${item.sctTest.id}_sct`];
                let htpAnalysis = window.OverviewModule.state.aiResults[`${item.htpTest.id}_htp`];

                // SCT 분석이 없는 경우 생성
                if (!sctAnalysis) {
                    sctAnalysis = await loadAIAnalysisResult(item.sctTest.id, 'sct', item.student);
                    
                    if (!sctAnalysis && item.needsSctAnalysis) {
                        console.log(`🔄 ${item.student.name} 학생 SCT 분석 생성 중...`);
                        batchBtn.innerHTML = `<i class="bx bx-loader-alt bx-spin"></i> ${item.student.name} SCT 분석 중... (${processedCount}/${totalCount})`;
                        
                        if (typeof window.performAdvancedSCTAnalysis === 'function') {
                            sctAnalysis = await window.performAdvancedSCTAnalysis(item.sctTest);
                            await saveAIAnalysisResult(item.sctTest.id, 'sct', sctAnalysis, item.student);
                            window.OverviewModule.state.aiResults[sctKey] = sctAnalysis;
                            console.log(`✅ ${item.student.name} 학생 SCT 분석 생성 완료`);
                            
                            // API 요청 간격 조절
                            await new Promise(resolve => setTimeout(resolve, 1500));
                        }
                    }
                }

                // HTP 분석이 없는 경우 생성
                if (!htpAnalysis) {
                    htpAnalysis = await loadAIAnalysisResult(item.htpTest.id, 'htp', item.student);
                    
                    if (!htpAnalysis && item.needsHtpAnalysis) {
                        console.log(`🔄 ${item.student.name} 학생 HTP 분석 생성 중...`);
                        batchBtn.innerHTML = `<i class="bx bx-loader-alt bx-spin"></i> ${item.student.name} HTP 분석 중... (${processedCount}/${totalCount})`;
                        
                        if (typeof window.performAdvancedHTPAnalysis === 'function') {
                            htpAnalysis = await window.performAdvancedHTPAnalysis(item.htpTest);
                            await saveAIAnalysisResult(item.htpTest.id, 'htp', htpAnalysis, item.student);
                            window.OverviewModule.state.aiResults[htpKey] = htpAnalysis;
                            console.log(`✅ ${item.student.name} 학생 HTP 분석 생성 완료`);
                            
                            // API 요청 간격 조절
                            await new Promise(resolve => setTimeout(resolve, 1500));
                        }
                    }
                }

                // 두 분석이 모두 준비되면 종합분석 생성
                if (sctAnalysis && htpAnalysis) {
                    console.log(`🔄 ${item.student.name} 학생 종합분석 생성 시작`);
                    batchBtn.innerHTML = `<i class="bx bx-loader-alt bx-spin"></i> ${item.student.name} 종합분석 중... (${processedCount}/${totalCount})`;
                    
                    const comprehensiveReport = await generateComprehensiveReport(item.student, sctAnalysis, htpAnalysis);

                    if (comprehensiveReport && comprehensiveReport.overallScore) {
                        // 학교명 정리
                        const sanitizedSchool = item.student.school ? item.student.school.replace(/[^a-zA-Z0-9가-힣]/g, '') : '';
                        const comprehensiveKey = sanitizedSchool ? `${sanitizedSchool}_${item.student.grade}_${item.student.class}_${item.student.number}_comprehensive` : `${item.student.number}_comprehensive`;
                        window.OverviewModule.state.aiResults[comprehensiveKey] = {
                            riskLevel: comprehensiveReport.overallRiskLevel,
                            totalScore: comprehensiveReport.overallScore,
                            report: comprehensiveReport
                        };

                        await saveComprehensiveReport(item.student.number, comprehensiveReport, item.student);
                        actualComprehensiveProcessed++;
                        console.log(`✅ ${item.student.name} 학생 종합분석 보고서 생성 완료`);
                    } else {
                        console.error(`❌ ${item.student.name} 학생 종합분석 보고서 생성 실패 - 유효하지 않은 결과`);
                    }
                } else {
                    console.error(`❌ ${item.student.name} 학생 종합분석 보고서 생성 실패 - 개별 분석 누락 (SCT: ${!!sctAnalysis}, HTP: ${!!htpAnalysis})`);
                }

                // API 요청 간격 조절
                await new Promise(resolve => setTimeout(resolve, 2000));

            } catch (error) {
                console.error(`❌ ${item.student.name} 학생 종합분석 보고서 생성 오류:`, error);
                // 오류 발생 시에도 지연 시간 추가
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        // 최종 결과 메시지
        const sctCount = testsToProcess.filter(item => item.type === 'sct').length;
        const htpCount = testsToProcess.filter(item => item.type === 'htp').length;
        const comprehensiveCandidates = comprehensiveToProcess.length;
        
        let resultMessage = `보고서 생성이 완료되었습니다!\n\n`;
        if (sctCount > 0) resultMessage += `📝 SCT 보고서: ${sctCount}개\n`;
        if (htpCount > 0) resultMessage += `🎨 HTP 보고서: ${htpCount}개\n`;
        if (actualPersonalityProcessed > 0) resultMessage += `🔍 성격돋보기 교사용 보고서: ${actualPersonalityProcessed}개\n`;
        if (actualComprehensiveProcessed > 0) {
            resultMessage += `📊 종합분석 보고서: ${actualComprehensiveProcessed}개\n`;
        }
        if (comprehensiveCandidates > actualComprehensiveProcessed) {
            resultMessage += `✅ 이미 생성된 종합분석: ${comprehensiveCandidates - actualComprehensiveProcessed}개 (스킵)\n`;
        }
        
        const totalNewReports = sctCount + htpCount + actualPersonalityProcessed + actualComprehensiveProcessed;
        resultMessage += `\n새로 생성된 보고서: ${totalNewReports}개`;
        
        if (totalNewReports === 0) {
            resultMessage = `모든 보고서가 이미 생성되어 있습니다!\n\n처리 대상이 없었습니다.`;
        }
        
        alert(resultMessage);
        
        // 🔧 수정: 데이터 변경사항이 완전히 반영되도록 지연 시간 후 화면 새로고침
        setTimeout(() => {
            showTestsOverview();
        }, 1000); // 1초로 증가

    } catch (error) {
        console.error('일괄 보고서 생성 오류:', error);
        alert('보고서 생성 중 오류가 발생했습니다.');
    } finally {
        batchBtn.disabled = false;
        batchBtn.innerHTML = '<i class="bx bx-brain"></i> 일괄 보고서 생성하기';
    }
}

/**
 * 현재 분기 보고서 삭제
 */
async function deleteAllReports() {
    const deleteBtn = document.getElementById('delete-all-btn');
    const currentQuarter = window.OverviewModule.state.currentQuarter;
    const quarterName = currentQuarter === 'all' ? '전체' : QuarterInfo[currentQuarter]?.name || `${currentQuarter}분기`;

    if (!confirm(`${quarterName}의 생성된 AI 보고서를 삭제하시겠습니까?\n\n삭제될 보고서:\n• SCT(생각탐험수첩) AI 분석\n• HTP(마음그림여행) AI 분석\n• 성격돋보기 교사용 전문분석 보고서\n• AI 종합분석 보고서\n\n※ 학생이 작성한 검사 기록은 유지됩니다.\n※ 삭제된 보고서는 복구할 수 없습니다.`)) {
        return;
    }

    deleteBtn.disabled = true;
    deleteBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin" style="color: white;"></i> 삭제 중...';

    try {
        let deletedCount = 0;

        // 현재 분기의 SCT 검사만 필터링
        const quarterSctTests = filterDataByQuarter(window.OverviewModule.state.sctTests, currentQuarter);
        
        for (const sctTest of quarterSctTests) {
            try {
                const sctResult = await loadAIAnalysisResult(sctTest.id, 'sct', sctTest.student);
                if (sctResult) {
                    await deleteAIAnalysisResult(sctTest.id, 'sct', sctTest.student);
                    delete window.OverviewModule.state.aiResults[`${sctTest.id}_sct`];
                    deletedCount++;
                    console.log(`SCT 보고서 삭제 (${quarterName}): ${sctTest.student.name}`);
                }
            } catch (error) {
                console.error(`SCT 보고서 삭제 오류 (${sctTest.student.name}):`, error);
            }
        }

        // 현재 분기의 HTP 검사만 필터링
        const quarterHtpTests = filterDataByQuarter(window.OverviewModule.state.htpTests, currentQuarter);
        
        for (const htpTest of quarterHtpTests) {
            try {
                const htpResult = await loadAIAnalysisResult(htpTest.id, 'htp', htpTest.studentInfo);
                if (htpResult) {
                    await deleteAIAnalysisResult(htpTest.id, 'htp', htpTest.studentInfo);
                    delete window.OverviewModule.state.aiResults[`${htpTest.id}_htp`];
                    deletedCount++;
                    console.log(`HTP 보고서 삭제 (${quarterName}): ${htpTest.studentInfo.name}`);
                }
            } catch (error) {
                console.error(`HTP 보고서 삭제 오류 (${htpTest.studentInfo.name}):`, error);
            }
        }

        // 현재 분기에 검사가 있는 학생들의 종합 보고서만 삭제
        const quarterStudents = new Set();
        quarterSctTests.forEach(test => quarterStudents.add(test.student.number));
        quarterHtpTests.forEach(test => quarterStudents.add(test.studentInfo.number));

        for (const studentNumber of quarterStudents) {
            try {
                const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
                if (!student) continue;

                // 종합 보고서 삭제
                const comprehensiveResult = await loadComprehensiveReport(student.number, student);
                if (comprehensiveResult) {
                    await deleteComprehensiveReport(student.number, student);
                    delete window.OverviewModule.state.aiResults[`${student.number}_comprehensive`];
                    deletedCount++;
                    console.log(`종합 보고서 삭제 (${quarterName}): ${student.name}`);
                }

                // 성격돋보기 교사용 보고서 삭제 (검사 기록은 유지)
                try {
                    const teacherReportsQuery = window.query(
                        window.collection(window.db, "personalityTeacherReports"),
                        window.where("studentInfo.school", "==", student.school),
                        window.where("studentInfo.grade", "==", student.grade),
                        window.where("studentInfo.class", "==", student.class),
                        window.where("studentInfo.number", "==", student.number)
                    );
                    const teacherReportsSnapshot = await window.getDocs(teacherReportsQuery);
                    
                    for (const teacherReportDoc of teacherReportsSnapshot.docs) {
                        await window.deleteDoc(teacherReportDoc.ref);
                        deletedCount++;
                        console.log(`성격돋보기 교사용 보고서 삭제 (${quarterName}): ${student.name}`);
                    }
                    
                    // 로컬 상태 업데이트
                    if (window.OverviewModule?.state?.studentTestStatus?.[student.number]) {
                        window.OverviewModule.state.studentTestStatus[student.number].personalityTeacherReportGenerated = false;
                        window.OverviewModule.state.studentTestStatus[student.number].personalityTeacherReport = null;
                    }
                } catch (personalityError) {
                    console.error(`성격돋보기 교사용 보고서 삭제 실패 (학생: ${student.name}):`, personalityError);
                }
            } catch (error) {
                console.error(`보고서 삭제 오류 (학생번호: ${studentNumber}):`, error);
            }
        }

        // 🔧 삭제 후 캐시 비활성화로 로드하여 완전한 삭제 확인
        await loadExistingAIResults(false); // 캐시에 저장하지 않음
        
        alert(`${quarterName}의 총 ${deletedCount}개 보고서가 삭제되었습니다.\n\n삭제된 보고서:\n• SCT(생각탐험수첩) AI 분석\n• HTP(마음그림여행) AI 분석\n• 성격돋보기 교사용 전문분석 보고서\n• AI 종합분석 보고서\n\n※ 학생이 작성한 검사 기록은 유지되었습니다.`);
        showTestsOverview();

    } catch (error) {
        console.error('분기별 보고서 삭제 오류:', error);
        alert('보고서 삭제 중 오류가 발생했습니다.');
    } finally {
        deleteBtn.disabled = false;
        deleteBtn.innerHTML = `<i class="bx bx-trash"></i> ${quarterName} 보고서 삭제하기`;
    }
}

/**
 * 페이지 로드 시 AI 결과 미리 로드
 */
async function preloadAIResults() {
    const loadPromises = [];

    window.OverviewModule.state.sctTests.forEach(test => {
        loadPromises.push(
            loadAIAnalysisResult(test.id, 'sct').then(result => {
                if (result) {
                    window.OverviewModule.state.aiResults[`${test.id}_sct`] = result;
                }
            })
        );
    });

    window.OverviewModule.state.htpTests.forEach(test => {
        loadPromises.push(
            loadAIAnalysisResult(test.id, 'htp').then(result => {
                if (result) {
                    window.OverviewModule.state.aiResults[`${test.id}_htp`] = result;
                }
            })
        );
    });

    window.OverviewModule.state.students.forEach(student => {
        loadPromises.push(
            loadComprehensiveReport(student.number, student).then(report => {
                if (report) {
                    const comprehensiveKey = `${student.number}_comprehensive`;

                    let totalScore = 0;
                    try {
                        const sctScore = report.sctAnalysis?.totalScore || 0;
                        const htpScore = report.htpAnalysis?.totalScore || 0;
                        totalScore = Math.round((sctScore + htpScore) / 2);
                    } catch (error) {
                        console.warn(`학생 ${student.number} totalScore 계산 오류:`, error);
                        totalScore = report.overallScore || 0;
                    }

                    window.OverviewModule.state.aiResults[comprehensiveKey] = {
                        riskLevel: report.overallRiskLevel || 'excellent',
                        totalScore: totalScore,
                        report: report,
                        generatedAt: report.reportDate || new Date().toISOString()
                    };
                    console.log(`종합보고서 미리 로드: 학생 ${student.number}`);
                }
            }).catch(error => {
                console.error(`학생 ${student.number} 종합보고서 로드 오류:`, error);
            })
        );
    });

    await Promise.all(loadPromises);
    console.log('모든 AI 결과 및 종합보고서 로드 완료');
}

// =================================================================
// 데이터베이스 조회 함수들
// =================================================================

async function getAllSCTTests(school, grade, classNum) {
    try {
        const testsRef = collection(window.db, "sct_tests");
        let q = testsRef;

        // 🔧 문자열 통일 후 수정: 타입 변환 처리
        if (school) q = query(q, where("student.school", "==", String(school)));
        if (grade) {
            // 문자열로 먼저 시도
            q = query(q, where("student.grade", "==", String(grade)));
        }
        if (classNum) {
            q = query(q, where("student.class", "==", String(classNum)));
        }

        q = query(q, orderBy("date", "desc"));

        let snapshot = await getDocs(q);
        let tests = [];

        snapshot.forEach(doc => {
            tests.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // 🔍 문자열 검색으로 찾지 못했으면 숫자로 재시도 (혹시 남은 데이터를 위해)
        if (tests.length === 0 && (grade || classNum)) {
            console.log('🔍 SCT 검사 문자열 검색 실패, 숫자로 재시도');
            
            q = testsRef;
            if (school) q = query(q, where("student.school", "==", String(school)));
            if (grade) q = query(q, where("student.grade", "==", parseInt(grade)));
            if (classNum) q = query(q, where("student.class", "==", parseInt(classNum)));
            
            q = query(q, orderBy("date", "desc"));
            
            snapshot = await getDocs(q);
            tests = [];
            
            snapshot.forEach(doc => {
                tests.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            console.log('🔍 SCT 검사 숫자 검색 결과:', tests.length);
        }

        console.log('🔍 SCT 검사 조회 완료:', tests.length, '개');
        return tests;
    } catch (error) {
        console.error('SCT 검사 조회 오류:', error);
        return [];
    }
}
async function getAllHTPTests(school, grade, classNum) {
    try {
        const testsRef = collection(window.db, "htp_tests");
        let q = testsRef;

        // 🔧 문자열 통일 후 수정: 타입 변환 처리
        if (school) q = query(q, where("studentInfo.school", "==", String(school)));
        if (grade) {
            // 문자열로 먼저 시도
            q = query(q, where("studentInfo.grade", "==", String(grade)));
        }
        if (classNum) {
            q = query(q, where("studentInfo.class", "==", String(classNum)));
        }

        q = query(q, orderBy("date", "desc"));

        let snapshot = await getDocs(q);
        let tests = [];

        snapshot.forEach(doc => {
            tests.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // 🔧 문자열 검색으로 찾지 못했으면 숫자로 재시도 (혹시 남은 데이터를 위해)
        if (tests.length === 0 && (grade || classNum)) {
            console.log('🔍 HTP 검사 문자열 검색 실패, 숫자로 재시도');
            
            q = testsRef;
            if (school) q = query(q, where("studentInfo.school", "==", String(school)));
            if (grade) q = query(q, where("studentInfo.grade", "==", parseInt(grade)));
            if (classNum) q = query(q, where("studentInfo.class", "==", parseInt(classNum)));
            
            q = query(q, orderBy("date", "desc"));
            
            snapshot = await getDocs(q);
            tests = [];
            
            snapshot.forEach(doc => {
                tests.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            console.log('🔍 HTP 검사 숫자 검색 결과:', tests.length);
        }

        console.log('🔍 HTP 검사 조회 완료:', tests.length, '개');
        return tests;
    } catch (error) {
        console.error('HTP 검사 조회 오류:', error);
        return [];
    }
}

// =================================================================
// 유틸리티 함수들
// =================================================================

/**
 * Firebase 저장을 위한 객체 정리 (undefined 제거)
 */
function cleanObjectForFirebase(obj) {
    if (obj === null || obj === undefined) {
        return null;
    }

    if (typeof obj !== 'object') {
        return obj;
    }

    if (Array.isArray(obj)) {
        return obj.map(item => cleanObjectForFirebase(item)).filter(item => item !== undefined);
    }

    const cleaned = {};
    for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
            const value = obj[key];
            if (value !== undefined) {
                if (typeof value === 'object' && value !== null) {
                    const cleanedValue = cleanObjectForFirebase(value);
                    if (cleanedValue !== null && cleanedValue !== undefined) {
                        cleaned[key] = cleanedValue;
                    }
                } else {
                    cleaned[key] = value;
                }
            }
        }
    }
    return cleaned;
}

/**
 * Firebase 저장을 위한 객체 정리 (강화된 버전)
 */
function cleanObjectForFirebaseEnhanced(obj) {
    if (obj === null || obj === undefined) {
        return null;
    }

    if (typeof obj === 'boolean' || typeof obj === 'number' || typeof obj === 'string') {
        return obj;
    }

    if (obj instanceof Date) {
        return obj.toISOString();
    }

    if (Array.isArray(obj)) {
        const cleanedArray = obj
            .map(item => cleanObjectForFirebaseEnhanced(item))
            .filter(item => item !== undefined && item !== null);
        return cleanedArray.length > 0 ? cleanedArray : [];
    }

    if (typeof obj === 'object') {
        const cleaned = {};
        let hasValidFields = false;

        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                const value = obj[key];

                // undefined, null, 빈 문자열 제외
                if (value !== undefined && value !== null && value !== '') {
                    const cleanedValue = cleanObjectForFirebaseEnhanced(value);

                    if (cleanedValue !== undefined && cleanedValue !== null) {
                        cleaned[key] = cleanedValue;
                        hasValidFields = true;
                    }
                }
            }
        }

        return hasValidFields ? cleaned : {};
    }

    return obj;
}

/**
 * 간단한 체크섬 생성 (데이터 무결성 검증용)
 */
function generateSimpleChecksum(obj) {
    try {
        const str = JSON.stringify(obj, Object.keys(obj).sort());
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // 32비트 정수로 변환
        }
        return Math.abs(hash).toString(16);
    } catch (error) {
        console.error('체크섬 생성 오류:', error);
        return 'error';
    }
}
/**
 * 개선된 섹션 추출 함수
 */
/**
 * 🧹 계산 내용 제거 함수
 */
function cleanCalculationContent(text) {
    return text
        // 📊 종합점수 계산 패턴 제거
        .replace(/📊\s*\*\*종합점수\s*계산\s*결과\*\*[\s\S]*?(?=\*\*|\n\n|$)/gi, '')
        .replace(/📊\s*\*\*종합점수\s*계산[\s\S]*?(?=\*\*|\n\n|$)/gi, '')
        // 계산식 패턴 제거
        .replace(/\([가-힣\w\s]*특성\s*\d+\s*[×*]\s*[\d.%]+\)\s*\+[\s\S]*?=\s*[\d.]+/gi, '')
        .replace(/\(인지적\s*특성\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
        .replace(/\(정서적\s*특성\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
        .replace(/\(사회적\s*특성\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
        .replace(/\(자아개념\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
        // 반올림 설명 제거
        .replace(/\([^)]*반올림[^)]*\)/gi, '')
        .replace(/반올림하여\s*\d+/gi, '')
        // 기타 계산 관련 제거
        .replace(/[\d.]+\s*\+\s*[\d.]+\s*\+\s*[\d.]+\s*\+\s*[\d.]+\s*=\s*[\d.]+/gi, '')
        .replace(/\d+\s*\*\s*[\d.%]+\s*=\s*[\d.]+/gi, '')
        // 여러 줄바꿈 정리
        .replace(/\n\s*\n\s*\n/g, '\n\n')
        // 연속된 공백 정리 (줄바꿈 제외)
        .replace(/[^\S\r\n]+/g, ' ')
        .trim();
}

function extractSectionImproved(text, sectionName) {
    if (!text) return '';

    console.log('섹션 추출 시도:', sectionName);
    console.log('전체 텍스트:', text.substring(0, 500) + '...');

    // === 구분자로 섹션을 나누어 찾기
    const sections = text.split('===');

    for (let i = 0; i < sections.length; i++) {
        const section = sections[i].trim();
        if (section.includes(sectionName)) {
            // 다음 섹션의 내용을 반환
            if (i + 1 < sections.length) {
                let content = sections[i + 1].trim();
                
                // 🔧 계산 내용 제거 (학생프로필 섹션에만 적용)
                if (sectionName === '학생프로필') {
                    content = cleanCalculationContent(content);
                }
                
                console.log(`${sectionName} 섹션 추출 성공:`, content.substring(0, 200) + '...');
                return content;
            }
        }
    }

    console.log(`${sectionName} 섹션 추출 실패`);
    return '';
}

function extractSection(text, sectionName) {
    if (!text) return '';
    const regex = new RegExp(`\\*\\*\\d+\\.\\s*${sectionName}[^*]*\\*\\*([\\s\\S]*?)(?=\\*\\*\\d+\\.|$)`, 'i');
    const match = text.match(regex);
    return match ? match[1].trim() : '';
}

function formatDateKorean(dateString) {
    const date = new Date(dateString);
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}

function calculateOverallRisk(sctAnalysis, htpAnalysis) {
    const sctScore = sctAnalysis?.totalScore || 5;
    const htpScore = htpAnalysis?.totalScore || 5;
    const avgScore = Math.round((sctScore + htpScore) / 2);

    console.log(`종합 위험도 계산: SCT ${sctScore}점 + HTP ${htpScore}점 = 평균 ${avgScore}점`);

    return getRiskLevelFromScore(avgScore);
}

function getBasicComprehensiveReport(student, sctAnalysis, htpAnalysis) {
    // 🎯 개선된 종합 점수 계산 적용
    const comprehensiveScoreResult = calculateComprehensiveScore(student, sctAnalysis, htpAnalysis);

    return {
        keyInsights: `AI가 ${student.grade}학년 ${student.class}반 ${student.number}번 ${student.name} 학생의 SCT와 HTP 검사 결과를 종합 분석하고 있습니다. 잠시만 기다려주세요.`,
        studentProfile: `AI가 학생의 인지적, 정서적, 사회적, 자아개념 측면을 분석하고 있습니다.`,
        classroomStrategy: `AI가 담임교사가 수업시간과 일상에서 활용할 수 있는 구체적인 지도 전략을 분석하고 있습니다.`,
        sctAnalysis: sctAnalysis || {},
        htpAnalysis: htpAnalysis || {},
        overallRiskLevel: getRiskLevelFromScore(comprehensiveScoreResult.score),
        overallScore: comprehensiveScoreResult.score,
        fullReport: 'AI가 종합 보고서를 생성하고 있습니다.',
        reportDate: new Date().toISOString(),
        scoreExplanation: comprehensiveScoreResult.explanation,
        scoreBreakdown: comprehensiveScoreResult.breakdown
    };
}

// =================================================================
// 액션 함수들
// =================================================================

function changeQuarter(quarter) {
    window.OverviewModule.state.currentQuarter = quarter === 'all' ? 'all' : parseInt(quarter);
    showTestsOverview();
}

function exportQuarterlyReport() {
    const quarter = window.OverviewModule.state.currentQuarter;
    const quarterName = quarter === 'all' ? '전체' : QuarterInfo[quarter]?.name;
    alert(`${quarterName} AI 분석 리포트를 내보냅니다.`);
}

/**
 * 📄 종합분석 보고서 인쇄
 */
function printComprehensiveReport() {
    window.printReportBySelector('.comprehensive-report-enhanced');
}

/**
 * 종합 보고서 재생성 (개선된 에러 처리)
 */
async function regenerateComprehensiveReport(studentNumber) {
    // 🔧 종합 보고서 재생성
    
    // 기존 시스템 fallback
    if (!confirm('📊 AI 종합 심리 분석 보고서를 새로 생성하시겠습니까?\n\n⚠️ 주의사항:\n- 기존 분석 결과가 완전히 삭제됩니다\n- 새로운 AI 분석이 진행됩니다\n- 몇 분 정도 소요될 수 있습니다')) {
        return;
    }

    try {
        console.log(`🔄 종합 보고서 재생성 시작: 학생 ${studentNumber}`);

        // 학생 정보 찾기
        const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
        if (!student) {
            throw new Error(`학생 번호 ${studentNumber}을 찾을 수 없습니다.`);
        }

        // 기존 보고서 삭제 (학교별 고유 식별자 포함)
        console.log(`🗑️ 기존 종합 보고서 삭제 중: 학생 ${studentNumber}`);

        // 기존 보고서 삭제 시도 (실패해도 계속 진행)
        try {
            const deleteSuccess = await deleteComprehensiveReport(studentNumber, student);
            if (deleteSuccess) {
                console.log(`✅ 기존 종합 보고서 삭제 완료: 학생 ${studentNumber}`);
            } else {
                console.warn(`⚠️ 기존 종합 보고서 삭제 실패 (계속 진행): 학생 ${studentNumber}`);
            }
        } catch (deleteError) {
            console.warn(`⚠️ 종합 보고서 삭제 중 오류 발생 (계속 진행):`, deleteError);
        }

        // 캐시에서도 삭제 (에러가 발생해도 계속 진행)
        try {
            if (window.OverviewModule && window.OverviewModule.state) {
                // 다양한 캐시 키 패턴으로 삭제
                const cacheKeys = [
                    `${studentNumber}_comprehensive`,
                    `${student.school}_${student.grade}_${student.class}_${studentNumber}_comprehensive`,
                    `${student.school}_${student.grade}_${student.class}_${student.number}_comprehensive`
                ];
                
                cacheKeys.forEach(key => {
                    if (window.OverviewModule.state.aiResults[key]) {
                        delete window.OverviewModule.state.aiResults[key];
                        console.log(`🗑️ 캐시 삭제: ${key}`);
                    }
                });
                
                console.log(`🗑️ 종합 보고서 캐시 삭제 완료: 학생 ${studentNumber}`);
            }
        } catch (cacheError) {
            console.warn(`⚠️ 캐시 삭제 중 오류 발생 (계속 진행):`, cacheError);
        }

        // 새 보고서 생성
        console.log(`🔄 새로운 종합 보고서 생성 시작: 학생 ${studentNumber}`);
        
        // 강제로 새로운 보고서 생성
        await showProfessionalReport(studentNumber, true); // 두 번째 매개변수로 강제 재생성 표시

        console.log(`✅ 종합 보고서 재생성 완료: 학생 ${studentNumber}`);

        // 성공 메시지 (약간의 지연 후)
        setTimeout(() => {
            // 저장 상태 재확인
            const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
            loadComprehensiveReport(studentNumber, student).then(result => {
                if (result && result.overallScore !== undefined) {
                    alert('✅ AI 종합 심리 분석 재생성이 완료되었습니다!\n새로운 AI 분석 결과가 저장되었습니다.');
                } else {
                    alert('⚠️ 종합 보고서 재생성은 완료되었지만 저장 상태를 확인할 수 없습니다.\n결과가 표시되지 않으면 페이지를 새로고침해주세요.');
                }
            }).catch(error => {
                console.error('재생성 결과 확인 오류:', error);
                alert('✅ AI 종합 심리 분석 재생성이 완료되었습니다!\n(저장 상태 확인 중 오류 발생)');
            });
        }, 2000);

    } catch (error) {
        console.error(`❌ 종합 보고서 재생성 오류: 학생 ${studentNumber}`, error);
        alert(`❌ 재분석 중 오류가 발생했습니다.\n\n오류 내용: ${error.message}\n\n다시 시도해주세요.`);

        // 오류 발생 시 목록으로 돌아가기
        showTestsOverview();
    }
}
// SCT, HTP 상세 보기 호출을 위한 함수들 (다른 모듈과 연동)
function showSCTDetailFromOverview(testId) {
    if (typeof window.showSCTDetail === 'function') {
        window.showSCTDetail(testId);
    } else {
        alert('SCT 상세 보기 기능을 사용할 수 없습니다.');
    }
}

function showHTPDetailFromOverview(testId) {
    if (typeof window.showHTPDetail === 'function') {
        window.showHTPDetail(testId);
    } else {
        alert('HTP 상세 보기 기능을 사용할 수 없습니다.');
    }
}

/**
 * 개별 학생 보고서 생성 함수
 */
async function generateIndividualReport(studentNumber, reportType) {
    // 🔧 기존 로직 사용 (버튼 상태 관리 포함)
    console.log(`🚀 개별 보고서 생성: ${studentNumber}번 학생, 타입: ${reportType}`);

    // 필수 의존성 확인
    if (!window.OverviewModule || !window.OverviewModule.state) {
        console.error('❌ OverviewModule.state가 정의되지 않음');
        alert('시스템이 초기화되지 않았습니다. 페이지를 새로고침 해주세요.');
        return;
    }

    const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
    if (!student) {
        console.error(`❌ 학생 정보를 찾을 수 없음: ${studentNumber}`);
        alert('학생 정보를 찾을 수 없습니다.');
        return;
    }

    console.log(`✅ 학생 정보 확인: ${student.name}`);

    // 버튼 찾기 및 상태 변경 (더 유연한 선택자 사용)
    const generateBtn = document.querySelector(`button[onclick*="generateIndividualReport('${studentNumber}', '${reportType}')"]`);
    console.log(`🔍 버튼 찾기 결과:`, generateBtn);

    if (generateBtn) {
        generateBtn.disabled = true;
        generateBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 생성중...';
        console.log(`🔄 버튼 상태 변경 완료`);
    } else {
        console.warn(`⚠️ 버튼을 찾을 수 없음: ${studentNumber}, ${reportType}`);
    }

    let sctSuccess = false; // 🔧 추가: SCT 성공 여부 추적
    let htpSuccess = false; // 🔧 추가: HTP 성공 여부 추적
    let comprehensiveSuccess = false; // 🔧 추가: 종합분석 성공 여부 추적

    try {
        console.log(`📋 보고서 타입별 처리 시작: ${reportType}`);

        if (reportType === 'sct') {
            console.log(`🔍 SCT 보고서 생성 시작`);
            await generateIndividualSCTReport(student);
            sctSuccess = true; // 🔧 추가: SCT 성공 플래그 설정
            
            // 🔧 추가: 버튼을 즉시 최종 상태로 변경
            if (generateBtn) {
                generateBtn.disabled = false;
                generateBtn.innerHTML = '<i class="bx bx-file-text"></i> SCT분석';
                console.log(`✅ SCT 버튼을 분석 상태로 즉시 변경`);
            }
            
            // 성공 메시지 및 UI 업데이트
            alert(`${student.name} 학생의 SCT 보고서가 생성되었습니다.`);
            setTimeout(() => {
                showTestsOverview();
            }, 1000);
            return; // 🔧 추가: finally 블록 우회
        } else if (reportType === 'htp') {
            console.log(`🎨 HTP 보고서 생성 시작`);
            await generateIndividualHTPReport(student);
            htpSuccess = true; // 🔧 추가: HTP 성공 플래그 설정
            
            // 🔧 추가: 버튼을 즉시 최종 상태로 변경
            if (generateBtn) {
                generateBtn.disabled = false;
                generateBtn.innerHTML = '<i class="bx bx-palette"></i> HTP분석';
                console.log(`✅ HTP 버튼을 분석 상태로 즉시 변경`);
            }
            
            // 성공 메시지 및 UI 업데이트
            alert(`${student.name} 학생의 HTP 보고서가 생성되었습니다.`);
            setTimeout(() => {
                showTestsOverview();
            }, 1000);
            return; // 🔧 추가: finally 블록 우회
        } else if (reportType === 'comprehensive') {
            console.log(`📊 종합분석 보고서 생성 시작`);
            try {
                await generateIndividualComprehensiveReport(student);
                console.log(`✅ 종합분석 보고서 생성 성공: ${student.name}`);
                
                comprehensiveSuccess = true; // 🔧 수정: 종합분석 성공 플래그 설정
                
                // 🔧 추가: 버튼을 즉시 최종 상태로 변경
                            if (generateBtn) {
                generateBtn.disabled = false;
                generateBtn.innerHTML = '<i class="bx bx-file-text"></i> 결과보기';
                console.log(`✅ 버튼을 결과보기 상태로 즉시 변경`);
            }
                
                // 🔧 수정: 종합분석은 별도의 성공 메시지
                alert(`${student.name} 학생의 종합분석 보고서가 성공적으로 생성되었습니다.`);
                
                // 🔧 수정: 데이터 변경사항이 완전히 반영되도록 충분한 지연 시간 후 화면 새로고침
                setTimeout(() => {
                    showTestsOverview();
                }, 500);
                return; // 🔧 수정: 성공 시 바로 리턴하여 중복 처리 방지
                
            } catch (comprehensiveError) {
                console.error(`❌ 종합분석 생성 실패:`, comprehensiveError);
                throw new Error(`종합분석 생성 중 오류: ${comprehensiveError.message}`);
            }
        } else {
            throw new Error(`알 수 없는 보고서 타입: ${reportType}`);
        }

        // 🔧 참고: 이 지점에는 더 이상 SCT/HTP가 도달하지 않음 (return으로 조기 종료)
        console.log(`✅ ${reportType} 보고서 생성 완료`);

        // 성공 메시지 및 UI 업데이트 (현재는 기타 타입만 해당)
        alert(`${student.name} 학생의 ${reportType.toUpperCase()} 보고서가 생성되었습니다.`);
        
        // 🔧 수정: 자동 종합분석 체크 제거 - 이제 수동으로만 생성
        // 대신 종합분석 버튼 활성화 여부만 체크
        if (reportType === 'sct' || reportType === 'htp') {
            console.log(`🔄 종합분석 버튼 활성화 체크`);
            checkComprehensiveButtonStatus(studentNumber);
        }
        
        // 🔧 수정: 보고서 타입에 따라 적절한 화면 표시
        if (reportType === 'htp') {
            // HTP의 경우 생성된 결과 상세 화면으로 이동
            console.log(`🎨 HTP 결과 상세 화면으로 이동: ${student.name}`);
            const htpTests = window.OverviewModule.state.htpTests.filter(t => 
                t.studentInfo.number == student.number &&
                t.studentInfo.school == student.school &&
                t.studentInfo.grade == student.grade &&
                t.studentInfo.class == student.class
            );
            const htpTest = htpTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
            
            if (htpTest && typeof window.showHTPDetail === 'function') {
                console.log(`📋 HTP 상세 화면 표시: ${htpTest.id} (${htpTest.date})`);
                await window.showHTPDetail(htpTest.id);
            } else {
                console.warn('⚠️ HTP 테스트를 찾을 수 없거나 showHTPDetail 함수가 없음');
                showTestsOverview();
            }
        } else if (reportType === 'sct') {
            // SCT의 경우 생성된 결과 상세 화면으로 이동
            console.log(`🔍 SCT 결과 상세 화면으로 이동: ${student.name}`);
            const sctTests = window.OverviewModule.state.sctTests.filter(t => 
                t.student.number == student.number &&
                t.student.school == student.school &&
                t.student.grade == student.grade &&
                t.student.class == student.class
            );
            const sctTest = sctTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
            
            if (sctTest && typeof window.showSCTDetail === 'function') {
                console.log(`📋 SCT 상세 화면 표시: ${sctTest.id} (${sctTest.date})`);
                await window.showSCTDetail(sctTest.id);
            } else {
                console.warn('⚠️ SCT 테스트를 찾을 수 없거나 showSCTDetail 함수가 없음');
                showTestsOverview();
            }
        } else {
            // 기타의 경우 개요 화면으로 이동
            console.log(`🔄 테이블 업데이트 시작`);
            showTestsOverview();
        }
        
    } catch (error) {
        console.error('❌ 개별 보고서 생성 오류:', error);
        console.error('❌ 오류 스택:', error.stack);
        
        // 🔧 수정: 실패 시에만 버튼 상태 복구
        if (generateBtn) {
            generateBtn.disabled = false;
            const iconMap = {
                'sct': '<i class="bx bx-brain"></i> 생성',
                'htp': '<i class="bx bx-brain"></i> 생성', 
                'comprehensive': '<i class="bx bx-analyze"></i> 생성'
            };
            generateBtn.innerHTML = iconMap[reportType] || '<i class="bx bx-brain"></i> 생성';
            console.log(`🔄 버튼 상태 복구 완료 (실패 시)`);
        }
        
        alert(`보고서 생성 중 오류가 발생했습니다: ${error.message}`);
    }
}

/**
 * 개별 SCT 보고서 생성
 */
async function generateIndividualSCTReport(student) {
    console.log(`🔍 개별 SCT 보고서 생성 시작: ${student.name}`);
    
    // 🔧 수정: 같은 학생의 모든 SCT 검사 결과를 찾아서 가장 최근 것 선택
    const sctTests = window.OverviewModule.state.sctTests.filter(t => 
        t.student.number == student.number &&
        t.student.school == student.school &&
        t.student.grade == student.grade &&
        t.student.class == student.class
    );
    
    if (!sctTests || sctTests.length === 0) {
        console.error(`❌ SCT 검사 결과를 찾을 수 없음: ${student.number}번 ${student.name}`);
        throw new Error('SCT 검사 결과를 찾을 수 없습니다.');
    }
    
    // 🔧 수정: 날짜순으로 정렬하여 가장 최근 검사 선택
    const sctTest = sctTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    
    console.log(`✅ SCT 검사 데이터 확인: ${sctTest.id} (총 ${sctTests.length}개 중 최신)`);
    console.log(`📅 선택된 검사 날짜: ${sctTest.date}`);
    if (sctTests.length > 1) {
        console.log(`📋 동일 학생의 다른 SCT 검사들:`, sctTests.map(t => `${t.id} (${t.date})`));
    }
    console.log(`🔍 SCT 검사 응답 수: ${Object.keys(sctTest.responses || {}).length}`);
    
    // 🔧 개별 보고서 생성 시 기존 분석 결과 삭제 후 새로 생성
    console.log(`🔍 기존 SCT 분석 결과 확인 및 삭제`);
    
    const existingSctAnalysis = await loadAIAnalysisResult(sctTest.id, 'sct', student);
    if (existingSctAnalysis) {
        console.log(`🗑️ 기존 SCT 분석 결과 삭제 중: ${sctTest.id}`);
        await deleteAIAnalysisResult(sctTest.id, 'sct', student);
        
        // 로컬 캐시에서도 삭제
        delete window.OverviewModule.state.aiResults[`${sctTest.id}_sct`];
        console.log(`✅ 기존 SCT 분석 결과 삭제 완료`);
    }
    
    console.log(`🔄 새로운 SCT 분석 시작 (개별 보고서 생성)`);
    
    let sctAnalysis = null;
    
    try {
        // 🔧 수정: 더 안전한 SCT 분석 함수 호출 (개별 학생만 처리)
        if (typeof window.processSCTBatchReports === 'function') {
            console.log(`🤖 processSCTBatchReports 함수로 개별 분석 시작: ${student.name}`);
            
            // 🔧 중요: 해당 학생만 포함된 배열 생성
            const testsToProcess = [{
                type: 'sct',
                student: student,
                test: sctTest
            }];
            
            console.log(`📋 처리할 테스트 개수: ${testsToProcess.length}개 (${student.name}만)`);
            
            await window.processSCTBatchReports(
                testsToProcess,
                window.OverviewModule.state,
                (current, total, message) => {
                    console.log(`📊 SCT 개별 분석 진행: ${message} (${current}/${total}) - ${student.name}`);
                }
            );
            
            // 🔧 processSCTBatchReports 완료 후 로컬 캐시 확인 및 저장 보장
            const sctKey = `${sctTest.id}_sct`;
            if (window.OverviewModule.state.aiResults[sctKey]) {
                console.log(`✅ SCT 분석 결과가 로컬 캐시에 저장됨: ${sctKey}`);
            } else {
                console.log(`🔍 SCT 분석 결과를 Firestore에서 다시 로드하여 캐시에 저장`);
                const freshAnalysis = await loadAIAnalysisResult(sctTest.id, 'sct', student);
                if (freshAnalysis) {
                    window.OverviewModule.state.aiResults[sctKey] = freshAnalysis;
                    console.log(`✅ SCT 분석 결과 캐시 저장 완료: ${sctKey}`);
                }
            }
            
        } else if (window.SCTModule && window.SCTModule.analysis && typeof window.SCTModule.analysis.performAdvancedSCTAnalysis === 'function') {
            console.log(`🤖 SCTModule.analysis.performAdvancedSCTAnalysis 함수로 분석 시작`);
            
            sctAnalysis = await window.SCTModule.analysis.performAdvancedSCTAnalysis(sctTest);
            
            if (sctAnalysis) {
                console.log(`💾 SCT 분석 결과 저장`);
                await saveAIAnalysisResult(sctTest.id, 'sct', sctAnalysis, student);
                window.OverviewModule.state.aiResults[`${sctTest.id}_sct`] = sctAnalysis;
                
                // API 요청 간격 조절을 위한 지연 (1.5초)
                await new Promise(resolve => setTimeout(resolve, 1500));
            }
            
        } else if (typeof window.performAdvancedSCTAnalysis === 'function') {
            console.log(`🤖 performAdvancedSCTAnalysis 전역 함수로 분석 시작`);
            
            sctAnalysis = await window.performAdvancedSCTAnalysis(sctTest);
            
            if (sctAnalysis) {
                console.log(`💾 SCT 분석 결과 저장`);
                await saveAIAnalysisResult(sctTest.id, 'sct', sctAnalysis, student);
                window.OverviewModule.state.aiResults[`${sctTest.id}_sct`] = sctAnalysis;
            }
            
        } else {
            console.error(`❌ 사용 가능한 SCT 분석 함수를 찾을 수 없음`);
            console.log(`🔍 현재 사용 가능한 함수들:`);
            console.log(`- window.processSCTBatchReports:`, typeof window.processSCTBatchReports);
            console.log(`- window.SCTModule:`, !!window.SCTModule);
            console.log(`- window.SCTModule.analysis:`, !!(window.SCTModule && window.SCTModule.analysis));
            console.log(`- window.performAdvancedSCTAnalysis:`, typeof window.performAdvancedSCTAnalysis);
            
            throw new Error('SCT 분석 함수를 찾을 수 없습니다. 페이지를 새로고침 후 다시 시도해주세요.');
        }
        
        console.log(`✅ ${student.name} 학생 SCT 분석 완료`);
        
    } catch (error) {
        console.error(`❌ SCT 분석 중 오류 발생:`, error);
        throw new Error(`SCT 분석 중 오류가 발생했습니다: ${error.message}`);
    }
}
/**
 * 개별 HTP 보고서 생성
 */
async function generateIndividualHTPReport(student) {
    console.log(`🎨 개별 HTP 보고서 생성 시작: ${student.name}`);
    
    // 🔧 수정: 같은 학생의 모든 HTP 검사 결과를 찾아서 가장 최근 것 선택
    const htpTests = window.OverviewModule.state.htpTests.filter(t => 
        t.studentInfo.number == student.number &&
        t.studentInfo.school == student.school &&
        t.studentInfo.grade == student.grade &&
        t.studentInfo.class == student.class
    );
    
    if (!htpTests || htpTests.length === 0) {
        console.error(`❌ HTP 검사 결과를 찾을 수 없음: ${student.number}번 ${student.name}`);
        throw new Error('HTP 검사 결과를 찾을 수 없습니다.');
    }
    
    // 🔧 수정: 날짜순으로 정렬하여 가장 최근 검사 선택
    const htpTest = htpTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];

    console.log(`✅ HTP 검사 데이터 확인: ${htpTest.id} (총 ${htpTests.length}개 중 최신)`);
    console.log(`📅 선택된 검사 날짜: ${htpTest.date}`);
    if (htpTests.length > 1) {
        console.log(`📋 동일 학생의 다른 HTP 검사들:`, htpTests.map(t => `${t.id} (${t.date})`));
    }
    console.log(`🔍 HTP 그림 데이터 존재 여부:`, {
        house: !!htpTest.houseDrawing,
        tree: !!htpTest.treeDrawing, 
        person: !!htpTest.personDrawing
    });
    
    // 🔧 개별 보고서 생성 시 기존 분석 결과 삭제 후 새로 생성
    console.log(`🔍 기존 HTP 분석 결과 확인 및 삭제`);
    
    const existingHtpAnalysis = await loadAIAnalysisResult(htpTest.id, 'htp', htpTest.studentInfo);
    if (existingHtpAnalysis) {
        console.log(`🗑️ 기존 HTP 분석 결과 삭제 중: ${htpTest.id}`);
        await deleteAIAnalysisResult(htpTest.id, 'htp', htpTest.studentInfo);
        
        // 로컬 캐시에서도 삭제
        delete window.OverviewModule.state.aiResults[`${htpTest.id}_htp`];
        console.log(`✅ 기존 HTP 분석 결과 삭제 완료`);
    }
    
    console.log(`🔄 새로운 HTP 분석 시작 (개별 보고서 생성)`);
    
    let htpAnalysis = null;
    
    try {
        // 🔧 수정: 더 안전한 HTP 분석 함수 호출
        if (typeof window.performAdvancedHTPAnalysis === 'function') {
            console.log(`🤖 performAdvancedHTPAnalysis 함수로 분석 시작`);
            htpAnalysis = await window.performAdvancedHTPAnalysis(htpTest);
            // API 요청 간격 조절을 위한 지연 (1.5초)
            await new Promise(resolve => setTimeout(resolve, 1500));
            
        } else if (window.HTPModule && typeof window.HTPModule.performAdvancedHTPAnalysis === 'function') {
            console.log(`🤖 HTPModule.performAdvancedHTPAnalysis 함수로 분석 시작`);
            htpAnalysis = await window.HTPModule.performAdvancedHTPAnalysis(htpTest);
            // API 요청 간격 조절을 위한 지연 (1.5초)
            await new Promise(resolve => setTimeout(resolve, 1500));
            
        } else {
            console.warn(`⚠️ 고급 HTP 분석 함수를 찾을 수 없음. 기본 분석 실행`);
            console.log(`🔍 현재 사용 가능한 함수들:`);
            console.log(`- window.performAdvancedHTPAnalysis:`, typeof window.performAdvancedHTPAnalysis);
            console.log(`- window.HTPModule:`, !!window.HTPModule);
            console.log(`- window.HTPModule.performAdvancedHTPAnalysis:`, !!(window.HTPModule && typeof window.HTPModule.performAdvancedHTPAnalysis === 'function'));
            
            // 기본 HTP 분석 실행
            htpAnalysis = await performBasicHTPAnalysis(htpTest);
        }
        
        if (htpAnalysis) {
            console.log(`💾 HTP 분석 결과 저장`);
            const saveSuccess = await saveAIAnalysisResult(htpTest.id, 'htp', htpAnalysis, htpTest.studentInfo);
            if (saveSuccess) {
                window.OverviewModule.state.aiResults[`${htpTest.id}_htp`] = htpAnalysis;
                console.log(`✅ HTP 분석 결과 저장 및 캐싱 완료`);
            } else {
                console.error(`❌ HTP 분석 결과 저장 실패`);
                throw new Error('HTP 분석 결과 저장에 실패했습니다.');
            }
        } else {
            throw new Error('HTP 분석에 실패했습니다.');
        }
        
        console.log(`✅ ${student.name} 학생 HTP 분석 완료`);
        
    } catch (error) {
        console.error(`❌ HTP 분석 중 오류 발생:`, error);
        throw new Error(`HTP 분석 중 오류가 발생했습니다: ${error.message}`);
    }
}

/**
 * 기본 HTP 분석 (고급 분석 함수를 찾을 수 없을 때 사용)
 */
async function performBasicHTPAnalysis(htpTest) {
    console.log(`🔄 기본 HTP 분석 시작: ${htpTest.id}`);
    
    const student = htpTest.studentInfo;
    const grade = parseInt(student.grade);
    
    // 기본 분석 프롬프트
    const basicPrompt = `
당신은 초등학교 전문 아동심리상담사입니다. ${grade}학년 ${student.class}반 ${student.number}번 ${student.name} 학생의 HTP(집-나무-사람) 그림검사를 분석해주세요.

**검사 정보:**
- 학생: ${student.name} (${grade}학년 ${student.class}반)
- 검사일: ${htpTest.completedAt ? new Date(htpTest.completedAt).toLocaleDateString() : '날짜 미상'}

**그림 완료 상황:**
- 집 그림: ${htpTest.houseDrawing ? '완료' : '미완료'}
- 나무 그림: ${htpTest.treeDrawing ? '완료' : '미완료'}  
- 사람 그림: ${htpTest.personDrawing ? '완료' : '미완료'}

**질문 응답:**
${htpTest.responses ? Object.entries(htpTest.responses).map(([key, value]) => `${key}: ${value}`).join('\n') : '응답 없음'}

다음 형식으로 분석해주세요:
**집 그림 분석**
이 학생의 집 그림에서 나타나는 심리적 특성과 가정환경에 대한 인식을 3-4문장으로 분석해주세요.

**나무 그림 분석**  
이 학생의 나무 그림에서 나타나는 성장욕구, 생명력, 자아상을 3-4문장으로 분석해주세요.

**사람 그림 분석**
이 학생의 사람 그림에서 나타나는 자기 인식, 타인과의 관계, 정서 상태를 3-4문장으로 분석해주세요.

**종합 평가**
세 그림을 종합했을 때 이 학생의 전반적인 심리 상태와 특성을 4-5문장으로 평가해주세요.

**가정 지원방안**
가정에서 이 학생을 도울 수 있는 구체적인 방법 3가지를 제시해주세요.

**학교 지원방안**
학교에서 이 학생을 도울 수 있는 구체적인 방법 3가지를 제시해주세요.

1-10점 척도로 위험도를 평가하여 마지막에 "위험도: X점"으로 표시해주세요.
`;

    try {
        const analysisResult = await callGeminiAPI(basicPrompt, 4000);
        
        if (!analysisResult) {
            throw new Error('기본 HTP 분석 응답이 없습니다.');
        }

        // 위험도 추출
        const riskMatch = analysisResult.match(/위험도[:\s]*(\d+)점?/i);
        const riskScore = riskMatch ? parseInt(riskMatch[1]) : 5;
        const riskLevel = getRiskLevelFromScore(riskScore);

        // 섹션별 분석 추출 (간단한 방식)
        const sections = analysisResult.split('**');
        
        const result = {
            houseInterpretation: extractSectionFromText(analysisResult, '집 그림 분석') || '집 그림을 통해 가정환경에 대한 학생의 인식을 분석하고 있습니다.',
            treeInterpretation: extractSectionFromText(analysisResult, '나무 그림 분석') || '나무 그림을 통해 학생의 성장욕구와 생명력을 분석하고 있습니다.',
            personInterpretation: extractSectionFromText(analysisResult, '사람 그림 분석') || '사람 그림을 통해 학생의 자기 인식과 타인과의 관계를 분석하고 있습니다.',
            overallAssessment: extractSectionFromText(analysisResult, '종합 평가') || '세 그림을 종합하여 학생의 전반적인 심리 상태를 분석하고 있습니다.',
            homeSupportSuggestions: extractSectionFromText(analysisResult, '가정 지원방안') || '가정에서 학생을 도울 수 있는 방안을 제시하고 있습니다.',
            schoolSupportSuggestions: extractSectionFromText(analysisResult, '학교 지원방안') || '학교에서 학생을 도울 수 있는 방안을 제시하고 있습니다.',
            totalScore: riskScore,
            riskLevel: riskLevel,
            detailedAnalysis: analysisResult,
            analysisDate: new Date().toISOString(),
            analysisType: 'basic_htp_analysis'
        };

        console.log(`✅ 기본 HTP 분석 완료: 위험도 ${riskScore}점 (${getRiskLevelText(riskLevel)})`);
        return result;

    } catch (error) {
        console.error(`❌ 기본 HTP 분석 오류:`, error);
        
        // 최소한의 기본값 반환
        return {
            houseInterpretation: '집 그림 분석이 진행 중입니다.',
            treeInterpretation: '나무 그림 분석이 진행 중입니다.',
            personInterpretation: '사람 그림 분석이 진행 중입니다.',
            overallAssessment: '종합 분석이 진행 중입니다.',
            homeSupportSuggestions: '가정 지원방안을 준비하고 있습니다.',
            schoolSupportSuggestions: '학교 지원방안을 준비하고 있습니다.',
            totalScore: 5,
            riskLevel: 'normal',
            detailedAnalysis: '기본 분석 진행 중입니다.',
            analysisDate: new Date().toISOString(),
            analysisType: 'basic_htp_analysis',
            error: error.message
        };
    }
}

/**
 * 텍스트에서 특정 섹션 추출 (기본 방식)
 */
function extractSectionFromText(text, sectionName) {
    const sectionRegex = new RegExp(`\\*\\*${sectionName}\\*\\*([\\s\\S]*?)(?=\\*\\*|$)`, 'i');
    const match = text.match(sectionRegex);
    return match ? match[1].trim() : null;
}

/**
 * 개별 종합분석 보고서 생성
 */
async function generateIndividualComprehensiveReport(student) {
    console.log(`📊 개별 종합분석 보고서 생성 시작: ${student.name} (${student.school} ${student.grade}학년 ${student.class}반 ${student.number}번)`);
    
    // 🔧 수정: 학교, 학년, 반, 번호를 모두 확인하여 정확한 학생의 데이터만 매칭하고 가장 최근 것 선택
    const sctTests = window.OverviewModule.state.sctTests.filter(t => 
        t.student.number == student.number &&
        t.student.school == student.school &&
        t.student.grade == student.grade &&
        t.student.class == student.class
    );
    
    const htpTests = window.OverviewModule.state.htpTests.filter(t => 
        t.studentInfo.number == student.number &&
        t.studentInfo.school == student.school &&
        t.studentInfo.grade == student.grade &&
        t.studentInfo.class == student.class
    );
    
    if (!sctTests || sctTests.length === 0 || !htpTests || htpTests.length === 0) {
        console.error(`❌ 검사 결과를 찾을 수 없음: SCT=${sctTests?.length || 0}개, HTP=${htpTests?.length || 0}개`);
        if (!sctTests || sctTests.length === 0) {
            console.error(`❌ SCT 검사 데이터 매칭 실패 - 대상 학생: ${student.school} ${student.grade}학년 ${student.class}반 ${student.number}번`);
        }
        if (!htpTests || htpTests.length === 0) {
            console.error(`❌ HTP 검사 데이터 매칭 실패 - 대상 학생: ${student.school} ${student.grade}학년 ${student.class}반 ${student.number}번`);
        }
        throw new Error('SCT 또는 HTP 검사 결과를 찾을 수 없습니다.');
    }
    
    // 🔧 수정: 날짜순으로 정렬하여 가장 최근 검사 선택
    const sctTest = sctTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    const htpTest = htpTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];

    // 🔧 추가: 매칭된 데이터가 정확한지 검증
    console.log(`✅ 검사 데이터 확인: SCT=${sctTest.id} (총 ${sctTests.length}개 중 최신, ${sctTest.date})`);
    console.log(`✅ 검사 데이터 확인: HTP=${htpTest.id} (총 ${htpTests.length}개 중 최신, ${htpTest.date})`);
    if (sctTests.length > 1) {
        console.log(`📋 동일 학생의 다른 SCT 검사들:`, sctTests.map(t => `${t.id} (${t.date})`));
    }
    if (htpTests.length > 1) {
        console.log(`📋 동일 학생의 다른 HTP 검사들:`, htpTests.map(t => `${t.id} (${t.date})`));
    }

    // SCT, HTP 분석 결과 가져오기
    console.log(`🔍 분석 결과 확인 중...`);
    let sctAnalysis = window.OverviewModule.state.aiResults[`${sctTest.id}_sct`];
    let htpAnalysis = window.OverviewModule.state.aiResults[`${htpTest.id}_htp`];

    if (!sctAnalysis) {
        console.log(`📥 SCT 분석 결과 로드 중...`);
        sctAnalysis = await loadAIAnalysisResult(sctTest.id, 'sct');
        if (sctAnalysis) {
            window.OverviewModule.state.aiResults[`${sctTest.id}_sct`] = sctAnalysis;
        }
    }
    if (!htpAnalysis) {
        console.log(`📥 HTP 분석 결과 로드 중...`);
        htpAnalysis = await loadAIAnalysisResult(htpTest.id, 'htp');
        if (htpAnalysis) {
            window.OverviewModule.state.aiResults[`${htpTest.id}_htp`] = htpAnalysis;
        }
    }

    if (!sctAnalysis || !htpAnalysis) {
        console.error(`❌ 분석 결과 부족: SCT=${!!sctAnalysis}, HTP=${!!htpAnalysis}`);
        
        // 누락된 분석을 자동으로 생성
        if (!sctAnalysis) {
            console.log(`🔄 SCT 분석 결과 자동 생성 시작...`);
            try {
                await generateIndividualSCTReport(student);
                sctAnalysis = window.OverviewModule.state.aiResults[`${sctTest.id}_sct`];
                if (!sctAnalysis) {
                    sctAnalysis = await loadAIAnalysisResult(sctTest.id, 'sct');
                }
                console.log(`✅ SCT 분석 결과 자동 생성 완료`);
            } catch (error) {
                console.error(`❌ SCT 분석 자동 생성 실패:`, error);
                throw new Error(`SCT 분석 결과가 없습니다. SCT 분석을 먼저 생성해주세요: ${error.message}`);
            }
        }
        
        if (!htpAnalysis) {
            console.log(`🔄 HTP 분석 결과 자동 생성 시작...`);
            try {
                await generateIndividualHTPReport(student);
                htpAnalysis = window.OverviewModule.state.aiResults[`${htpTest.id}_htp`];
                if (!htpAnalysis) {
                    htpAnalysis = await loadAIAnalysisResult(htpTest.id, 'htp');
                }
                console.log(`✅ HTP 분석 결과 자동 생성 완료`);
            } catch (error) {
                console.error(`❌ HTP 분석 자동 생성 실패:`, error);
                throw new Error(`HTP 분석 결과가 없습니다. HTP 분석을 먼저 생성해주세요: ${error.message}`);
            }
        }
        
        // 재검증
        if (!sctAnalysis || !htpAnalysis) {
            throw new Error(`분석 결과 생성에 실패했습니다. SCT=${!!sctAnalysis}, HTP=${!!htpAnalysis}`);
        }
    }

    console.log(`✅ 분석 결과 확인 완료: SCT=${!!sctAnalysis}, HTP=${!!htpAnalysis}`);
    console.log(`🔄 ${student.name} 학생 종합분석 시작`);

    // 종합분석 생성
    const comprehensiveReport = await generateComprehensiveReport(student, sctAnalysis, htpAnalysis);
    
    console.log(`✅ 종합분석 보고서 생성 완료:`, {
        overallScore: comprehensiveReport.overallScore,
        overallRiskLevel: comprehensiveReport.overallRiskLevel,
        hasKeyInsights: !!comprehensiveReport.keyInsights,
        hasStudentProfile: !!comprehensiveReport.studentProfile,
        hasClassroomStrategy: !!comprehensiveReport.classroomStrategy
    });
    
    // 결과 저장 (다른 함수들과 동일한 형식으로 저장)
    const comprehensiveKey = `${student.number}_comprehensive`;
    const comprehensiveResult = {
        riskLevel: comprehensiveReport.overallRiskLevel,
        totalScore: comprehensiveReport.overallScore,
        report: comprehensiveReport
    };
    
    window.OverviewModule.state.aiResults[comprehensiveKey] = comprehensiveResult;
    
    console.log(`💾 종합분석 결과 Firebase 저장 중...`);
    const saveSuccess = await saveComprehensiveReport(student.number, comprehensiveReport, student);
    
    if (!saveSuccess) {
        console.error(`❌ 종합분석 결과 저장 실패: ${student.name}`);
        throw new Error('종합분석 결과 저장에 실패했습니다.');
    }

    console.log(`✅ ${student.name} 학생 종합분석 완료 및 저장 성공`);
}

/**
 * 🆕 종합분석 버튼 활성화 상태 체크 함수 (자동 생성하지 않음)
 */

// =================================================================
// 성격돋보기 관련 함수들
// =================================================================

/**
 * 성격검사 상세 결과 보기
 */
function showPersonalityDetailFromOverview(personalityId) {
    console.log('성격검사 상세 결과 보기:', personalityId);
    
    // 성격검사 결과 조회 및 표시 로직
    alert('성격검사 상세 결과 기능을 준비 중입니다.');
}

/**
 * 성격검사 분석 보고서 보기
 */
function showPersonalityReportFromOverview(studentNumber) {
    console.log('성격검사 분석 보고서 보기:', studentNumber);
    
    // 성격검사 분석 보고서 조회 및 표시 로직
    alert('성격검사 분석 보고서 기능을 준비 중입니다.');
}

/**
 * 성격검사 분석 보고서 생성
 */
async function generatePersonalityReport(studentNumber) {
    console.log('성격검사 분석 보고서 생성 시작:', studentNumber);
    
    try {
        // 학생 정보 찾기
        const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
        if (!student) {
            alert('학생 정보를 찾을 수 없습니다.');
            return;
        }
        
        // 버튼 상태 변경
        const generateBtn = document.querySelector(`button[onclick*="generatePersonalityReport('${studentNumber}')"]`);
        if (generateBtn) {
            generateBtn.disabled = true;
            generateBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 생성중...';
        }
        
        // 성격검사 결과 조회
        const personalityResults = await getPersonalityResults(student);
        
        if (!personalityResults || personalityResults.length === 0) {
            alert('성격검사 결과를 찾을 수 없습니다.');
            return;
        }
        
        // 가장 최근 결과 선택
        const latestResult = personalityResults.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
        
        // AI 분석 보고서 생성
        const analysisReport = await generatePersonalityAnalysisForTeacher(latestResult, student);
        
        // 결과 저장
        await savePersonalityAnalysisReport(student, latestResult, analysisReport);
        
        // UI 새로고침
        showTestsOverview();
        
        alert('성격검사 분석 보고서가 생성되었습니다.');
        
    } catch (error) {
        console.error('성격검사 보고서 생성 오류:', error);
        alert('보고서 생성 중 오류가 발생했습니다: ' + error.message);
    } finally {
        // 버튼 상태 복구
        const generateBtn = document.querySelector(`button[onclick*="generatePersonalityReport('${studentNumber}')"]`);
        if (generateBtn) {
            generateBtn.disabled = false;
            generateBtn.innerHTML = '<i class="bx bx-brain"></i> 생성';
        }
    }
}

/**
 * 성격검사 결과 조회
 */
async function getPersonalityResults(student) {
    try {
        if (!window.db) {
            console.error('Firebase 데이터베이스가 초기화되지 않았습니다.');
            return [];
        }
        
        const q = window.query(
            window.collection(window.db, 'personalityResults'),
            window.where('school', '==', student.school),
            window.where('grade', '==', student.grade),
            window.where('class', '==', student.class),
            window.where('studentNumber', '==', student.number),
            window.orderBy('timestamp', 'desc')
        );
        
        const querySnapshot = await window.getDocs(q);
        const results = [];
        
        querySnapshot.forEach((doc) => {
            results.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        return results;
        
    } catch (error) {
        console.error('성격검사 결과 조회 오류:', error);
        return [];
    }
}

/**
 * 교사용 성격검사 분석 보고서 생성
 */
async function generatePersonalityAnalysisForTeacher(personalityResult, student) {
    const prompt = `
다음은 초등학교 학생의 Big 5 성격검사 결과입니다:

학생 정보: ${student.school} ${student.grade}학년 ${student.class}반 ${student.number}번

성격 검사 점수 (1-5점 척도):
외향성: ${personalityResult.scores.extraversion.toFixed(1)}점
성실성: ${personalityResult.scores.conscientiousness.toFixed(1)}점  
호감성: ${personalityResult.scores.agreeableness.toFixed(1)}점
신경성: ${personalityResult.scores.neuroticism.toFixed(1)}점
개방성: ${personalityResult.scores.openness.toFixed(1)}점

교사용 전문적 성격분석 보고서를 작성해주세요.

요구사항:
1. 각 성격 차원별 상세 분석
2. 학급 운영 시 고려사항
3. 학습 지도 방법 제안
4. 교우관계 지도 방안
5. 주의 깊게 관찰해야 할 영역
6. 학부모 상담 시 활용 포인트
7. 전문적이고 객관적인 분석 톤

형식:
# ${student.name} 학생 성격검사 분석 보고서

## 1. 성격 특성 종합 분석
[각 차원별 상세 분석]

## 2. 학급 지도 전략
[교실에서의 효과적인 지도 방법]

## 3. 학습 지원 방안
[성격 특성을 고려한 학습 지도]

## 4. 교우관계 지도
[친구 관계 형성 및 갈등 해결 지원]

## 5. 관찰 포인트
[지속적으로 관찰해야 할 행동 패턴]

## 6. 학부모 상담 가이드
[학부모와 공유할 내용과 가정에서의 지도 방법]
`;

    const analysis = await window.callGeminiAPI(prompt, {
        temperature: 0.7,
        maxOutputTokens: 2000
    });
    
    return analysis;
}

/**
 * 성격검사 분석 보고서 저장
 */
async function savePersonalityAnalysisReport(student, personalityResult, analysisReport) {
    try {
        if (!window.db) {
            throw new Error('Firebase 데이터베이스가 초기화되지 않았습니다.');
        }
        
        const reportData = {
            studentInfo: {
                school: student.school,
                grade: student.grade,
                class: student.class,
                number: student.number,
                name: student.name
            },
            personalityResultId: personalityResult.id,
            scores: personalityResult.scores,
            analysisReport: analysisReport,
            timestamp: new Date().toISOString(),
            createdBy: window.TeacherDashboard?.teacherInfo?.name || 'Unknown'
        };
        
        const docRef = await window.addDoc(
            window.collection(window.db, 'personalityAnalysisReports'),
            reportData
        );
        
        console.log('성격검사 분석 보고서 저장 완료:', docRef.id);
        return docRef.id;
        
    } catch (error) {
        console.error('성격검사 분석 보고서 저장 오류:', error);
        throw error;
    }
}
function checkComprehensiveButtonStatus(studentNumber) {
    console.log(`🔍 ${studentNumber}번 학생 종합분석 버튼 상태 체크`);
    
    const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
    if (!student) return;

    const sctTest = window.OverviewModule.state.sctTests.find(t => t.student.number == studentNumber);
    const htpTest = window.OverviewModule.state.htpTests.find(t => t.studentInfo.number == studentNumber);

    if (!sctTest || !htpTest) {
        console.log(`❌ 검사 데이터 부족: SCT=${!!sctTest}, HTP=${!!htpTest}`);
        return;
    }

    // SCT, HTP 분석 결과 확인 (비동기 호출 없이 캐시된 결과만 확인)
    const sctAnalysis = window.OverviewModule.state.aiResults[`${sctTest.id}_sct`];
    const htpAnalysis = window.OverviewModule.state.aiResults[`${htpTest.id}_htp`];

    if (sctAnalysis && htpAnalysis) {
        console.log(`✅ ${student.name} 학생의 SCT, HTP 분석이 모두 완료되었습니다. 종합분석 버튼을 활성화할 수 있습니다.`);
        
        // 종합분석 이미 있는지 확인
        const comprehensiveKey = `${studentNumber}_comprehensive`;
        const existingComprehensive = window.OverviewModule.state.aiResults[comprehensiveKey];

        if (!existingComprehensive) {
            // 🔧 수정: 자동 알림 제거, 로그만 남김
            console.log(`💡 ${student.name} 학생의 종합분석 생성이 가능합니다. 테이블에서 '생성' 버튼을 클릭하여 수동으로 생성할 수 있습니다.`);
            
            // 🔧 수정: 자동 confirm 알림 제거
            /*
            setTimeout(() => {
                if (confirm(`${student.name} 학생의 SCT, HTP 분석이 모두 완료되었습니다.\n종합분석을 지금 생성하시겠습니까?`)) {
                    generateIndividualReport(studentNumber, 'comprehensive');
                }
            }, 500);
            */
        } else {
            console.log(`✅ ${student.name} 학생의 종합분석이 이미 완료되었습니다.`);
        }
    } else {
        console.log(`⏳ ${student.name} 학생의 분석 완료 대기 중: SCT=${!!sctAnalysis}, HTP=${!!htpAnalysis}`);
    }
}

/**
 * 🔧 수정된 자동 종합분석 체크 함수 (이제 자동 생성하지 않음, 확인만 함)
 */
async function checkAndGenerateComprehensiveReport(studentNumber) {
    // 🔧 수정: 이 함수는 더 이상 자동으로 종합분석을 생성하지 않습니다.
    // 대신 상태만 확인하고 사용자에게 알림만 제공합니다.
    
    console.log(`🔍 ${studentNumber}번 학생 종합분석 상태 확인 (자동 생성 안함)`);
    
    const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
    if (!student) return;

    const sctTest = window.OverviewModule.state.sctTests.find(t => t.student.number == studentNumber);
    const htpTest = window.OverviewModule.state.htpTests.find(t => t.studentInfo.number == studentNumber);

    if (!sctTest || !htpTest) return;

    // SCT, HTP 분석 결과 확인
    const sctAnalysis = window.OverviewModule.state.aiResults[`${sctTest.id}_sct`] || await loadAIAnalysisResult(sctTest.id, 'sct');
    const htpAnalysis = window.OverviewModule.state.aiResults[`${htpTest.id}_htp`] || await loadAIAnalysisResult(htpTest.id, 'htp');

    if (!sctAnalysis || !htpAnalysis) return;

    // 종합분석 이미 있는지 확인
    const comprehensiveKey = `${studentNumber}_comprehensive`;
    const existingComprehensive = window.OverviewModule.state.aiResults[comprehensiveKey] || await loadComprehensiveReport(studentNumber, student);

    if (existingComprehensive) return;

    // 🔧 수정: 자동 생성하지 않고 로그만 남김
    console.log(`💡 ${student.name} 학생의 종합분석 생성이 가능합니다. (수동 생성 필요)`);
    
    // 🔧 수정: 자동 생성 및 알림 제거
    /*
    try {
        console.log(`${student.name} 학생 자동 종합분석 생성 시작`);
        
        // 자동으로 종합분석 생성
        const comprehensiveResult = await generateComprehensiveReport(student, sctAnalysis, htpAnalysis);
        
        // 결과 저장
        window.OverviewModule.state.aiResults[comprehensiveKey] = comprehensiveResult;
        await saveComprehensiveReport(studentNumber, comprehensiveResult, student);

        console.log(`${student.name} 학생 자동 종합분석 완료`);
        
        // 사용자에게 알림
        alert(`🎉 ${student.name} 학생의 SCT, HTP 분석이 모두 완료되어 종합분석 보고서가 자동으로 생성되었습니다!`);
        
    } catch (error) {
        console.error('자동 종합분석 생성 오류:', error);
    }
    */
}
// =================================================================
// 전역 함수로 노출 (통합 관리 및 종합 보고서)
// =================================================================
// 디버깅 및 테스트 함수 추가
window.testIndividualReport = function(studentNumber, reportType) {
    console.log(`🧪 개별 보고서 생성 테스트 시작`);
    console.log(`📋 매개변수: 학생번호=${studentNumber}, 타입=${reportType}`);
    
    // 의존성 확인
    console.log(`🔍 의존성 확인:`);
    console.log(`- window.OverviewModule:`, !!window.OverviewModule);
    console.log(`- window.OverviewModule.state:`, !!window.OverviewModule?.state);
    console.log(`- window.generateIndividualReport:`, typeof window.generateIndividualReport);
    console.log(`- window.processSCTBatchReports:`, typeof window.processSCTBatchReports);
    console.log(`- window.performAdvancedHTPAnalysis:`, typeof window.performAdvancedHTPAnalysis);
    
    if (window.OverviewModule?.state) {
        const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
        console.log(`📝 학생 정보:`, student);
        
        if (reportType === 'sct') {
            const sctTest = window.OverviewModule.state.sctTests.find(t => t.student.number == studentNumber);
            console.log(`📋 SCT 검사:`, sctTest);
        } else if (reportType === 'htp') {
            const htpTest = window.OverviewModule.state.htpTests.find(t => t.studentInfo.number == studentNumber);
            console.log(`🎨 HTP 검사:`, htpTest);
        }
    }
    
    // 실제 함수 호출 시도
    if (typeof window.generateIndividualReport === 'function') {
        console.log(`🚀 실제 함수 호출 시도`);
        return window.generateIndividualReport(studentNumber, reportType);
    } else {
        console.error(`❌ generateIndividualReport 함수를 찾을 수 없음`);
        return false;
    }
};

window.renderTestsTab = renderTestsTab;
window.showTestsOverview = showTestsOverview;
window.changeQuarter = changeQuarter;
window.exportQuarterlyReport = exportQuarterlyReport;
window.showProfessionalReport = showProfessionalReport;
window.regenerateComprehensiveReport = regenerateComprehensiveReport;
window.printComprehensiveReport = printComprehensiveReport;
window.generateBatchReports = generateBatchReports;
window.deleteAllReports = deleteAllReports;
window.showSCTDetailFromOverview = showSCTDetailFromOverview;
window.showHTPDetailFromOverview = showHTPDetailFromOverview;
window.generateIndividualReport = generateIndividualReport;
window.checkComprehensiveButtonStatus = checkComprehensiveButtonStatus; // 🆕 추가
window.OverviewModule = window.OverviewModule;
// 공통 함수들도 노출
window.getRiskLevelText = getRiskLevelText;
window.getRiskLevelFromScore = getRiskLevelFromScore;
window.getRiskLevelColor = getRiskLevelColor;
window.getRiskLevelDescription = getRiskLevelDescription;
window.callGeminiAPI = callGeminiAPI;
window.saveAIAnalysisResult = saveAIAnalysisResult;
window.loadAIAnalysisResult = loadAIAnalysisResult;
window.deleteAIAnalysisResult = deleteAIAnalysisResult;
window.saveComprehensiveReport = saveComprehensiveReport;
window.loadComprehensiveReport = loadComprehensiveReport;
window.deleteComprehensiveReport = deleteComprehensiveReport;
window.cleanObjectForFirebase = cleanObjectForFirebase;
window.formatStudentProfile = formatStudentProfile;
// 🎯 새로 추가된 함수들도 노출
window.calculateComprehensiveScore = calculateComprehensiveScore;
window.generateScoreExplanation = generateScoreExplanation;
// =================================================================
// 선택된 학생들을 위한 일괄 보고서 생성 기능
// =================================================================
/**
 * 선택된 학생들에 대한 일괄 보고서 생성
 * @param {Array} selectedStudents - 선택된 학생들 배열
 */
async function generateBulkReportsForStudents(selectedStudents) {
    console.log(`선택된 ${selectedStudents.length}명 학생에 대한 일괄 보고서 생성 시작`);
    
    try {
        // 1. 선택된 학생들의 검사 결과 조회
        const testsToProcess = [];
        const comprehensiveToProcess = [];
        
        const studentsWithoutTests = [];
        
        for (const student of selectedStudents) {
            // SCT 검사 결과 확인
            const sctTests = window.OverviewModule?.state?.sctTests?.filter(test => 
                test.student?.number == student.number &&
                test.student?.school == student.school &&
                test.student?.grade == student.grade &&
                test.student?.class == student.class
            ) || [];
            
            // HTP 검사 결과 확인
            const htpTests = window.OverviewModule?.state?.htpTests?.filter(test => 
                test.studentInfo?.number == student.number &&
                test.studentInfo?.school == student.school &&
                test.studentInfo?.grade == student.grade &&
                test.studentInfo?.class == student.class
            ) || [];
            
            // 가장 최근 검사 결과 사용
            const latestSctTest = sctTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
            const latestHtpTest = htpTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
            
            // 검사를 완료하지 않은 학생 체크
            if (!latestSctTest || !latestHtpTest) {
                studentsWithoutTests.push({
                    name: student.name,
                    missing: [
                        !latestSctTest ? 'SCT' : null,
                        !latestHtpTest ? 'HTP' : null
                    ].filter(Boolean)
                });
                continue;
            }
            
            // 선택된 학생들의 모든 보고서를 강제로 재생성
            if (latestSctTest) {
                // 기존 SCT 분석 결과 삭제 후 재생성
                await deleteAIAnalysisResult(latestSctTest.id, 'sct', student);
                testsToProcess.push({
                    type: 'sct',
                    student: student,
                    test: latestSctTest
                });
            }
            
            if (latestHtpTest) {
                // 기존 HTP 분석 결과 삭제 후 재생성
                await deleteAIAnalysisResult(latestHtpTest.id, 'htp', student);
                testsToProcess.push({
                    type: 'htp',
                    student: student,
                    test: latestHtpTest
                });
            }
            
            // 종합분석 강제 재생성
            if (latestSctTest && latestHtpTest) {
                // 기존 종합 보고서 삭제 후 재생성
                await deleteComprehensiveReport(student.number, student);
                comprehensiveToProcess.push({
                    student: student,
                    sctTest: latestSctTest,
                    htpTest: latestHtpTest
                });
            }
        }
        
        // 검사를 완료하지 않은 학생 알림
        if (studentsWithoutTests.length > 0) {
            const missingInfo = studentsWithoutTests.map(s => 
                `${s.name}: ${s.missing.join(', ')} 미완료`
            ).join('\n');
            
            if (studentsWithoutTests.length === selectedStudents.length) {
                alert(`⚠️ 선택된 모든 학생이 검사를 완료하지 않았습니다.\n\n${missingInfo}\n\n먼저 검사를 완료해주세요.`);
                return;
            } else {
                const willProcess = selectedStudents.length - studentsWithoutTests.length;
                if (!confirm(`⚠️ 일부 학생이 검사를 완료하지 않았습니다.\n\n미완료 학생:\n${missingInfo}\n\n검사를 완료한 ${willProcess}명의 학생만 보고서를 생성하시겠습니까?`)) {
                    return;
                }
            }
        }
        
        const totalCount = testsToProcess.length + comprehensiveToProcess.length;
        
        if (totalCount === 0) {
            alert('처리할 보고서가 없습니다.');
            return;
        }
        
        let processedCount = 0;
        
        // 2. SCT 보고서 처리 (일괄 보고서 생성과 동일한 방식)
        if (typeof window.processSCTBatchReports === 'function') {
            const sctProcessed = await window.processSCTBatchReports(
                testsToProcess,
                window.OverviewModule.state,
                (current, total, message) => {
                    console.log(`SCT 처리 진행: ${current}/${total} - ${message}`);
                }
            );
            processedCount += sctProcessed;
        }
        
        // 3. HTP 보고서 처리 (일괄 보고서 생성과 동일한 방식)
        if (typeof window.performAdvancedHTPAnalysis === 'function') {
            const htpTests = testsToProcess.filter(item => item.type === 'htp');
            for (const item of htpTests) {
                try {
                    processedCount++;
                    console.log(`HTP 분석 중: ${item.student.name} (${processedCount}/${totalCount})`);
                    
                    // 학생 정보 추출
                    const studentInfo = item.student;
                    
                    let htpAnalysis = await loadAIAnalysisResult(item.test.id, 'htp', studentInfo);
                    if (!htpAnalysis) {
                        htpAnalysis = await window.performAdvancedHTPAnalysis(item.test);
                        await saveAIAnalysisResult(item.test.id, 'htp', htpAnalysis, studentInfo);
                        
                        // API 요청 간격 조절
                        await new Promise(resolve => setTimeout(resolve, 1500));
                    }
                    
                    // 🔧 학교별 구분을 위한 고유 키로 로컬 상태 업데이트
                    const sanitizedSchool = studentInfo.school ? studentInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '') : '';
                    const htpKey = sanitizedSchool ? `${sanitizedSchool}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}_${item.test.id}_htp` : `${item.test.id}_htp`;
                    window.OverviewModule.state.aiResults[htpKey] = htpAnalysis;
                    console.log(`${item.student.name} 학생 HTP 보고서 생성 완료`);
                    
                } catch (error) {
                    console.error(`${item.student.name} 학생 HTP 보고서 생성 오류:`, error);
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }
        }
        
        // 4. 종합분석 처리 (일괄 보고서 생성과 동일한 방식)
        for (const item of comprehensiveToProcess) {
            try {
                processedCount++;
                console.log(`종합분석 중: ${item.student.name} (${processedCount}/${totalCount})`);
                
                let sctAnalysis = window.OverviewModule.state.aiResults[`${item.sctTest.id}_sct`];
                let htpAnalysis = window.OverviewModule.state.aiResults[`${item.htpTest.id}_htp`];
                
                if (!sctAnalysis) {
                    sctAnalysis = await loadAIAnalysisResult(item.sctTest.id, 'sct', item.student);
                }
                if (!htpAnalysis) {
                    htpAnalysis = await loadAIAnalysisResult(item.htpTest.id, 'htp', item.student);
                }
                
                if (sctAnalysis && htpAnalysis) {
                    const comprehensiveReport = await generateComprehensiveReport(item.student, sctAnalysis, htpAnalysis);
                    
                    // 🔧 일괄 보고서와 동일하게 로컬 상태 업데이트
                    const comprehensiveKey = `${item.student.number}_comprehensive`;
                    window.OverviewModule.state.aiResults[comprehensiveKey] = {
                        riskLevel: comprehensiveReport.overallRiskLevel,
                        totalScore: comprehensiveReport.overallScore,
                        report: comprehensiveReport
                    };
                    
                    await saveComprehensiveReport(item.student.number, comprehensiveReport, item.student);
                    
                    console.log(`${item.student.name} 학생 종합분석 보고서 생성 완료`);
                }
                
            } catch (error) {
                console.error(`${item.student.name} 학생 종합분석 보고서 생성 오류:`, error);
            }
        }
        
        console.log(`선택된 학생 일괄 보고서 생성 완료: 총 ${processedCount}개 처리`);
        return processedCount;
        
    } catch (error) {
        console.error('선택된 학생 일괄 보고서 생성 오류:', error);
        throw error;
    }
}
/**
 * 진행 표시가 있는 선택된 학생들에 대한 일괄 보고서 생성
 * @param {Array} selectedStudents - 선택된 학생들 배열
 * @param {Function} progressCallback - 진행 상황 콜백 함수
 */
async function generateBulkReportsForStudentsWithProgress(selectedStudents, progressCallback = null) {
    console.log(`진행 표시와 함께 선택된 ${selectedStudents.length}명 학생에 대한 일괄 보고서 생성 시작`);
    
    try {
        // 1. 선택된 학생들의 검사 결과 조회
        const testsToProcess = [];
        const comprehensiveToProcess = [];
        
        const studentsWithoutTests = [];
        
        for (const student of selectedStudents) {
            // SCT 검사 결과 확인
            const sctTests = window.OverviewModule?.state?.sctTests?.filter(test => 
                test.student?.number == student.number &&
                test.student?.school == student.school &&
                test.student?.grade == student.grade &&
                test.student?.class == student.class
            ) || [];
            
            // HTP 검사 결과 확인
            const htpTests = window.OverviewModule?.state?.htpTests?.filter(test => 
                test.studentInfo?.number == student.number &&
                test.studentInfo?.school == student.school &&
                test.studentInfo?.grade == student.grade &&
                test.studentInfo?.class == student.class
            ) || [];

            // 성격돋보기 검사 결과 확인
            let personalityTest = null;
            if (window.db) {
                try {
                    const personalitySnapshot = await window.getDocs(window.query(
                        window.collection(window.db, 'personalityResults'),
                        window.where('school', '==', student.school),
                        window.where('grade', '==', student.grade),
                        window.where('class', '==', student.class),
                        window.where('studentNumber', '==', student.number)
                    ));
                    
                    if (!personalitySnapshot.empty) {
                        // 가장 최근 성격돋보기 검사 선택
                        const personalityResults = personalitySnapshot.docs.map(doc => ({
                            id: doc.id,
                            ...doc.data()
                        }));
                        personalityTest = personalityResults.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
                    }
                } catch (error) {
                    console.warn(`학생 ${student.name} 성격돋보기 검사 조회 실패:`, error);
                }
            }
            
            // 가장 최근 검사 결과 사용
            const latestSctTest = sctTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
            const latestHtpTest = htpTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
            
            // 검사를 완료하지 않은 학생 체크
            if (!latestSctTest || !latestHtpTest) {
                studentsWithoutTests.push({
                    name: student.name,
                    missing: [
                        !latestSctTest ? 'SCT' : null,
                        !latestHtpTest ? 'HTP' : null
                    ].filter(Boolean)
                });
                continue;
            }
            
            // 선택된 학생들의 모든 보고서를 강제로 재생성
            if (latestSctTest) {
                // 기존 SCT 분석 결과 삭제 후 재생성
                await deleteAIAnalysisResult(latestSctTest.id, 'sct', student);
                testsToProcess.push({
                    type: 'sct',
                    student: student,
                    test: latestSctTest
                });
            }
            
            if (latestHtpTest) {
                // 기존 HTP 분석 결과 삭제 후 재생성
                await deleteAIAnalysisResult(latestHtpTest.id, 'htp', student);
                testsToProcess.push({
                    type: 'htp',
                    student: student,
                    test: latestHtpTest
                });
            }

            // 성격돋보기 교사용 보고서 강제 재생성
            if (personalityTest) {
                // 기존 성격돋보기 교사용 보고서 삭제 후 재생성
                try {
                    const reportsRef = window.collection(window.db, "personalityTeacherReports");
                    const reportQuery = window.query(reportsRef, 
                        window.where("personalityResultId", "==", personalityTest.id));
                    const reportSnapshot = await window.getDocs(reportQuery);
                    
                    for (const doc of reportSnapshot.docs) {
                        await window.deleteDoc(doc.ref);
                    }
                } catch (error) {
                    console.warn(`학생 ${student.name} 성격돋보기 기존 보고서 삭제 실패:`, error);
                }

                testsToProcess.push({
                    type: 'personality',
                    student: student,
                    test: personalityTest
                });
            }
            
            // 종합분석 강제 재생성
            if (latestSctTest && latestHtpTest) {
                // 기존 종합 보고서 삭제 후 재생성
                await deleteComprehensiveReport(student.number, student);
                comprehensiveToProcess.push({
                    student: student,
                    sctTest: latestSctTest,
                    htpTest: latestHtpTest
                });
            }
        }
        
        // 검사를 완료하지 않은 학생 알림
        if (studentsWithoutTests.length > 0) {
            const missingInfo = studentsWithoutTests.map(s => 
                `${s.name}: ${s.missing.join(', ')} 미완료`
            ).join('\n');
            
            if (studentsWithoutTests.length === selectedStudents.length) {
                alert(`⚠️ 선택된 모든 학생이 검사를 완료하지 않았습니다.\n\n${missingInfo}\n\n먼저 검사를 완료해주세요.`);
                return 0;
            } else {
                const willProcess = selectedStudents.length - studentsWithoutTests.length;
                if (!confirm(`⚠️ 일부 학생이 검사를 완료하지 않았습니다.\n\n미완료 학생:\n${missingInfo}\n\n검사를 완료한 ${willProcess}명의 학생만 보고서를 생성하시겠습니까?`)) {
                    return 0;
                }
            }
        }
        
        const totalCount = testsToProcess.length + comprehensiveToProcess.length;
        
        if (totalCount === 0) {
            alert('처리할 보고서가 없습니다.');
            return 0;
        }
        
        let processedCount = 0;
        
        // 2. SCT 보고서 처리 (일괄 보고서 생성과 동일한 방식)
        if (typeof window.processSCTBatchReports === 'function') {
            if (progressCallback) progressCallback(processedCount, totalCount, 'SCT 분석 중...');
            
            const sctProcessed = await window.processSCTBatchReports(
                testsToProcess,
                window.OverviewModule.state,
                (current, total, message) => {
                    if (progressCallback) progressCallback(processedCount + current, totalCount, message);
                }
            );
            processedCount += sctProcessed;
        }
        
        // 3. HTP 보고서 처리 (일괄 보고서 생성과 동일한 방식)
        if (typeof window.performAdvancedHTPAnalysis === 'function') {
            const htpTests = testsToProcess.filter(item => item.type === 'htp');
            for (const item of htpTests) {
                try {
                    processedCount++;
                    if (progressCallback) progressCallback(processedCount, totalCount, `HTP 분석 중: ${item.student.name}`);
                    
                    // 학생 정보 추출
                    const studentInfo = item.student;
                    
                    let htpAnalysis = await loadAIAnalysisResult(item.test.id, 'htp', studentInfo);
                    if (!htpAnalysis) {
                        htpAnalysis = await window.performAdvancedHTPAnalysis(item.test);
                        await saveAIAnalysisResult(item.test.id, 'htp', htpAnalysis, studentInfo);
                        
                        // API 요청 간격 조절
                        await new Promise(resolve => setTimeout(resolve, 1500));
                    }
                    
                    // 🔧 일괄 보고서와 동일하게 로컬 상태 업데이트
                    window.OverviewModule.state.aiResults[`${item.test.id}_htp`] = htpAnalysis;
                    console.log(`${item.student.name} 학생 HTP 보고서 생성 완료`);
                    
                } catch (error) {
                    console.error(`${item.student.name} 학생 HTP 보고서 생성 오류:`, error);
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }
        }
        
        // 4. 성격돋보기 교사용 보고서 처리
        if (typeof window.processPersonalityBatchReports === 'function') {
            const personalityTests = testsToProcess.filter(item => item.type === 'personality');
            if (personalityTests.length > 0) {
                if (progressCallback) progressCallback(processedCount, totalCount, '성격돋보기 교사용 보고서 생성 중...');
                
                const personalityProcessed = await window.processPersonalityBatchReports(
                    personalityTests,
                    window.OverviewModule.state,
                    (current, total, message) => {
                        if (progressCallback) progressCallback(processedCount + current, totalCount, message);
                    }
                );
                processedCount += personalityProcessed;
                console.log(`✅ 성격돋보기 교사용 보고서 ${personalityProcessed}개 생성 완료`);
            }
        } else {
            console.warn('⚠️ window.processPersonalityBatchReports 함수를 찾을 수 없습니다.');
        }
        
        // 5. 종합분석 처리 (일괄 보고서 생성과 동일한 방식)
        for (const item of comprehensiveToProcess) {
            try {
                processedCount++;
                if (progressCallback) progressCallback(processedCount, totalCount, `종합분석 중: ${item.student.name}`);
                
                let sctAnalysis = window.OverviewModule.state.aiResults[`${item.sctTest.id}_sct`];
                let htpAnalysis = window.OverviewModule.state.aiResults[`${item.htpTest.id}_htp`];
                
                if (!sctAnalysis) {
                    sctAnalysis = await loadAIAnalysisResult(item.sctTest.id, 'sct', item.student);
                }
                if (!htpAnalysis) {
                    htpAnalysis = await loadAIAnalysisResult(item.htpTest.id, 'htp', item.student);
                }
                
                if (sctAnalysis && htpAnalysis) {
                    const comprehensiveReport = await generateComprehensiveReport(item.student, sctAnalysis, htpAnalysis);
                    
                    // 🔧 일괄 보고서와 동일하게 로컬 상태 업데이트
                    const comprehensiveKey = `${item.student.number}_comprehensive`;
                    window.OverviewModule.state.aiResults[comprehensiveKey] = {
                        riskLevel: comprehensiveReport.overallRiskLevel,
                        totalScore: comprehensiveReport.overallScore,
                        report: comprehensiveReport
                    };
                    
                    await saveComprehensiveReport(item.student.number, comprehensiveReport, item.student);
                    
                    console.log(`${item.student.name} 학생 종합분석 보고서 생성 완료`);
                }
                
            } catch (error) {
                console.error(`${item.student.name} 학생 종합분석 보고서 생성 오류:`, error);
            }
        }
        
        console.log(`진행 표시와 함께 선택된 학생 일괄 보고서 생성 완료: 총 ${processedCount}개 처리`);
        return processedCount;
        
    } catch (error) {
        console.error('진행 표시와 함께 선택된 학생 일괄 보고서 생성 오류:', error);
        throw error;
    }
}

// 전역에서 접근 가능하도록 함수 노출
window.generateBulkReportsForStudents = generateBulkReportsForStudents;
window.generateBulkReportsForStudentsWithProgress = generateBulkReportsForStudentsWithProgress;

console.log('✅ t-overview.js 파일 로드 완료 - 검사 현황 개요 및 통합 관리 시스템 (API 키 개선 및 fallback 처리 완료)');

// =================================================================
// 기존 보고서 로컬 상태 로드 기능
// =================================================================

/**
 * 기존 보고서들을 로컬 상태에 로드 (UI 버튼 상태 업데이트를 위함)
 */
async function loadExistingReportsToLocalState() {
    try {
        console.log('🔄 기존 보고서들을 로컬 상태에 로딩 중...');
        
        for (const student of window.OverviewModule.state.students) {
            // SCT 검사 결과 확인
            const sctTests = window.OverviewModule.state.sctTests.filter(test => 
                test.student?.number == student.number &&
                test.student?.school == student.school &&
                test.student?.grade == student.grade &&
                test.student?.class == student.class
            );
            
            for (const sctTest of sctTests) {
                const legacyKey = `${sctTest.id}_sct`;
                if (!window.OverviewModule.state.aiResults[legacyKey]) {
                    const sctResult = await loadAIAnalysisResult(sctTest.id, 'sct', student);
                    if (sctResult) {
                        window.OverviewModule.state.aiResults[legacyKey] = sctResult;
                    }
                }
            }
            
            // HTP 검사 결과 확인
            const htpTests = window.OverviewModule.state.htpTests.filter(test => 
                test.studentInfo?.number == student.number &&
                test.studentInfo?.school == student.school &&
                test.studentInfo?.grade == student.grade &&
                test.studentInfo?.class == student.class
            );
            
            for (const htpTest of htpTests) {
                const legacyKey = `${htpTest.id}_htp`;
                if (!window.OverviewModule.state.aiResults[legacyKey]) {
                    const htpResult = await loadAIAnalysisResult(htpTest.id, 'htp', student);
                    if (htpResult) {
                        window.OverviewModule.state.aiResults[legacyKey] = htpResult;
                    }
                }
            }
            
            // 종합 보고서 확인
            const comprehensiveKey = `${student.number}_comprehensive`;
            if (!window.OverviewModule.state.aiResults[comprehensiveKey]) {
                const comprehensiveResult = await loadComprehensiveReport(student.number, student);
                if (comprehensiveResult) {
                    window.OverviewModule.state.aiResults[comprehensiveKey] = comprehensiveResult;
                }
            }
        }
        
        console.log('✅ 기존 보고서 로컬 상태 로드 완료');
    } catch (error) {
        console.error('❌ 기존 보고서 로드 중 오류:', error);
    }
}

// =================================================================
// 검사 결과 탭 - 학생 선택 및 일괄 작업 기능
// =================================================================

/**
 * 전체 선택/해제 토글 (검사 결과 탭)
 */
function toggleSelectAllTests() {
    const selectAllCheckbox = document.getElementById('select-all-tests');
    const testCheckboxes = document.querySelectorAll('.test-checkbox');
    
    testCheckboxes.forEach(checkbox => {
        checkbox.checked = selectAllCheckbox.checked;
    });
    
    updateBulkTestActionUI();
}

/**
 * 개별 체크박스 변경 시 전체 선택 상태 업데이트 (검사 결과 탭)
 */
function updateSelectAllTestsState() {
    const selectAllCheckbox = document.getElementById('select-all-tests');
    const testCheckboxes = document.querySelectorAll('.test-checkbox');
    const checkedCheckboxes = document.querySelectorAll('.test-checkbox:checked');
    
    if (checkedCheckboxes.length === 0) {
        selectAllCheckbox.indeterminate = false;
        selectAllCheckbox.checked = false;
    } else if (checkedCheckboxes.length === testCheckboxes.length) {
        selectAllCheckbox.indeterminate = false;
        selectAllCheckbox.checked = true;
    } else {
        selectAllCheckbox.indeterminate = true;
        selectAllCheckbox.checked = false;
    }
    
    updateBulkTestActionUI();
}

/**
 * 선택된 학생 수에 따라 일괄 작업 UI 업데이트 (검사 결과 탭)
 */
function updateBulkTestActionUI() {
    const checkedCheckboxes = document.querySelectorAll('.test-checkbox:checked');
    const selectedCount = checkedCheckboxes.length;
    
    const bulkActionsDiv = document.getElementById('bulk-test-actions');
    const normalActionsDiv = document.getElementById('normal-test-actions');
    const deleteAllBtn = document.getElementById('delete-all-btn');
    const selectedCountSpan = document.getElementById('selected-test-count');
    
    if (selectedCount > 0) {
        // 선택된 학생이 있을 때: 선택 작업 버튼들 표시, 일반 버튼들 숨김
        bulkActionsDiv.style.display = 'flex';
        normalActionsDiv.style.display = 'none';
        if (deleteAllBtn) deleteAllBtn.style.display = 'none';
        selectedCountSpan.textContent = `${selectedCount}명 선택됨`;
    } else {
        // 선택된 학생이 없을 때: 일반 버튼들 표시, 선택 작업 버튼들 숨김
        bulkActionsDiv.style.display = 'none';
        normalActionsDiv.style.display = 'flex';
        if (deleteAllBtn) deleteAllBtn.style.display = 'inline-block';
    }
}

/**
 * 선택된 학생들의 정보 가져오기 (검사 결과 탭)
 */
function getSelectedTestStudents() {
    const checkedCheckboxes = document.querySelectorAll('.test-checkbox:checked');
    const selectedStudents = [];
    
    checkedCheckboxes.forEach(checkbox => {
        const studentRow = checkbox.closest('tr');
        const studentId = studentRow.getAttribute('data-student-id');
        const studentNumber = parseInt(studentRow.getAttribute('data-student-number'));
        
        // OverviewModule.state.students에서 해당 학생 찾기
        const student = window.OverviewModule.state.students.find(s => s.id === studentId);
        if (student) {
            selectedStudents.push(student);
        }
    });
    
    return selectedStudents;
}

/**
 * 선택된 학생들에 대한 일괄 보고서 생성 (검사 결과 탭) - 새로운 시스템 활용
 */
async function generateBatchReportsForSelectedTests() {
    // 🔧 선택된 학생들에 대한 일괄 보고서 생성
    
    // 기존 시스템 fallback
    const selectedStudents = getSelectedTestStudents();
    
    if (selectedStudents.length === 0) {
        alert('보고서를 생성할 학생을 선택해주세요.');
        return;
    }
    
    if (!confirm(`선택된 ${selectedStudents.length}명의 학생에 대한 AI 보고서를 생성하시겠습니까?\n\n생성될 보고서:\n• SCT(생각탐험수첩) AI 분석\n• HTP(마음그림여행) AI 분석\n• 성격돋보기 교사용 전문분석 보고서\n• AI 종합분석 보고서\n\n⚠️ 기존 보고서가 있다면 새로 생성됩니다.\n시간이 다소 소요될 수 있습니다.`)) {
        return;
    }
    
    // 🔧 진행 표시를 위한 버튼 찾기
    const generateBtn = document.querySelector('[onclick="generateBatchReportsForSelectedTests()"]');
    const originalBtnText = generateBtn ? generateBtn.innerHTML : '';
    
    try {
        // 🔧 진행 표시 시작
        if (generateBtn) {
            generateBtn.disabled = true;
            generateBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 보고서 생성 중...';
        }
        
        // 기존 generateBulkReportsForStudents 함수 활용 (진행 표시 콜백 추가)
        const processedCount = await generateBulkReportsForStudentsWithProgress(selectedStudents, (current, total, message) => {
            if (generateBtn) {
                generateBtn.innerHTML = `<i class="bx bx-loader-alt bx-spin"></i> ${message} (${current}/${total})`;
            }
        });
        
        // ✅ 일괄 보고서 생성과 동일한 방식으로 로컬 상태는 각 단계에서 자동 업데이트됨
        
        // 선택 해제
        const selectAllCheckbox = document.getElementById('select-all-tests');
        selectAllCheckbox.checked = false;
        toggleSelectAllTests();
        
        // 🔧 일괄 보고서 생성과 동일한 방식으로 화면 새로고침
        showTestsOverview();
        
        alert(`${selectedStudents.length}명의 학생에 대한 AI 보고서 생성이 완료되었습니다!\n\n생성된 보고서:\n• SCT(생각탐험수첩) AI 분석\n• HTP(마음그림여행) AI 분석\n• 성격돋보기 교사용 전문분석 보고서\n• AI 종합분석 보고서\n\n총 ${processedCount}개의 분석이 처리되었습니다.`);
        
    } catch (error) {
        console.error('선택 학생 일괄 보고서 생성 오류:', error);
        alert('보고서 생성 중 오류가 발생했습니다.');
    } finally {
        // 🔧 버튼 상태 복원
        if (generateBtn) {
            generateBtn.disabled = false;
            generateBtn.innerHTML = originalBtnText || '<i class="bx bx-brain"></i> 선택 학생 보고서 생성';
        }
    }
}
/**
 * 선택된 학생들의 검사 결과 일괄 삭제 (검사 결과 탭)
 */
async function deleteBulkTestsSelected() {
    // 🔧 선택된 학생들의 검사 결과 일괄 삭제
    
    // 선택된 학생들 가져오기
    const selectedStudents = getSelectedTestStudents();
    
    if (selectedStudents.length === 0) {
        alert('삭제할 학생을 선택해주세요.');
        return;
    }
    
    if (!confirm(`선택된 ${selectedStudents.length}명의 학생에 대한 AI 분석 결과를 삭제하시겠습니까?\n\n⚠️ 삭제될 항목:\n- SCT AI 분석 결과\n- HTP AI 분석 결과\n- 성격돋보기 교사용 보고서\n- AI 종합분석 보고서\n\n※ 검사 기록 자체는 유지되어 다시 분석 가능합니다.\n\n삭제된 분석 결과는 복구할 수 없습니다.`)) {
        return;
    }
    
    try {
        let successCount = 0;
        let failCount = 0;
        
        for (const student of selectedStudents) {
            try {
                // 개별 보고서 삭제 함수 활용
                await deleteIndividualReports(student.number);
                successCount++;
            } catch (error) {
                console.error(`학생 ${student.name} 검사 결과 삭제 실패:`, error);
                failCount++;
            }
        }
        
        // 선택 해제
        const selectAllCheckbox = document.getElementById('select-all-tests');
        selectAllCheckbox.checked = false;
        
        // 🔧 삭제 후 캐시 비활성화로 로드하여 완전한 삭제 확인
        await loadExistingAIResults(false); // 캐시에 저장하지 않음
        
        // 🔧 통계 재계산 및 화면 새로고침 (성격돋보기 상태 업데이트 포함)
        await calculateQuarterlyTestStats(); // 성격돋보기 교사용 보고서 상태 재확인
        showTestsOverview();
        
        if (failCount === 0) {
            alert(`${successCount}명의 학생 AI 분석 결과가 성공적으로 삭제되었습니다.\n\n삭제된 보고서:\n• SCT AI 분석\n• HTP AI 분석\n• 성격돋보기 교사용 보고서\n• AI 종합분석 보고서`);
        } else {
            alert(`${successCount}명 삭제 성공, ${failCount}명 삭제 실패\n\n삭제된 보고서:\n• SCT AI 분석\n• HTP AI 분석\n• 성격돋보기 교사용 보고서\n• AI 종합분석 보고서`);
        }
        
    } catch (error) {
        console.error('일괄 삭제 오류:', error);
        alert('검사 결과 삭제 중 오류가 발생했습니다.');
    }
}

/**
 * 개별 학생의 모든 보고서 삭제
 */
async function deleteIndividualReports(studentNumber) {
    try {
        // 해당 학생의 검사 결과 찾기
        const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
        if (!student) {
            throw new Error(`학생 번호 ${studentNumber}을 찾을 수 없습니다.`);
        }
        
        // SCT 검사 결과 삭제 (검사 기록 + AI 분석 결과)
        const sctTests = window.OverviewModule.state.sctTests.filter(test => 
            (test.student?.number == student.number || String(test.student?.number) == String(student.number)) &&
            test.student?.school === student.school &&
            (test.student?.grade == student.grade || String(test.student?.grade) == String(student.grade)) &&
            test.student?.class === student.class
        );
        

        
        for (const sctTest of sctTests) {
            // SCT AI 분석 결과만 삭제 (검사 기록 자체는 유지)
            await deleteAIAnalysisResult(sctTest.id, 'sct', student);
        }
        
        // HTP 검사 결과 삭제 (검사 기록 + AI 분석 결과)
        const htpTests = window.OverviewModule.state.htpTests.filter(test => 
            (test.studentInfo?.number == student.number || String(test.studentInfo?.number) == String(student.number)) &&
            test.studentInfo?.school === student.school &&
            (test.studentInfo?.grade == student.grade || String(test.studentInfo?.grade) == String(student.grade)) &&
            test.studentInfo?.class === student.class
        );
        

        
        for (const htpTest of htpTests) {
            // HTP AI 분석 결과만 삭제 (검사 기록 자체는 유지)
            await deleteAIAnalysisResult(htpTest.id, 'htp', student);
        }
        
        // 성격돋보기(Big Five) 교사용 보고서 삭제 (검사 기록은 유지)
        try {
            // 해당 학생의 모든 성격돋보기 교사용 보고서 찾기 (학생 정보로 직접 쿼리)
            const teacherReportsQuery = query(
                collection(window.db, "personalityTeacherReports"),
                where("studentInfo.school", "==", student.school),
                where("studentInfo.grade", "==", student.grade),
                where("studentInfo.class", "==", student.class),
                where("studentInfo.number", "==", student.number)
            );
            const teacherReportsSnapshot = await getDocs(teacherReportsQuery);
            
            for (const teacherReportDoc of teacherReportsSnapshot.docs) {
                await deleteDoc(teacherReportDoc.ref);
                console.log(`성격돋보기 교사용 보고서 삭제 완료: ${teacherReportDoc.id} (학생: ${student.name})`);
            }
            
            // 로컬 상태 업데이트: personalityTeacherReportGenerated를 false로 설정
            if (window.OverviewModule?.state?.studentTestStatus?.[student.number]) {
                window.OverviewModule.state.studentTestStatus[student.number].personalityTeacherReportGenerated = false;
                window.OverviewModule.state.studentTestStatus[student.number].personalityTeacherReport = null;
                console.log(`학생 ${student.name}의 성격돋보기 교사용 보고서 상태를 false로 업데이트`);
            }
            
        } catch (error) {
            console.error(`성격돋보기 교사용 보고서 삭제 실패 (학생: ${student.name})`, error);
        }
        
        // 종합 보고서 삭제
        await deleteComprehensiveReport(student.number, student);
        
        console.log(`학생 ${student.name}의 모든 AI 분석 결과 삭제 완료 (SCT, HTP, 성격돋보기 교사용 보고서, 종합분석)`);
        
    } catch (error) {
        console.error(`학생 ${studentNumber} 보고서 삭제 오류:`, error);
        throw error;
    }
}

/**
 * 📊 점수에 따른 색상 반환 함수
 */
function getScoreColor(score) {
    if (score >= 9) return '#8BC34A';      // 매우 건강함 (녹색)
    if (score >= 7) return '#AED581';      // 건강함 (연한 녹색)
    if (score >= 5) return '#FFC107';      // 성장중 (노란색)
    if (score >= 3) return '#FF9800';      // 관심 필요 (주황색)
    return '#F44336';                      // 집중 지원 (빨간색)
}

/**
 * 📊 영역별 점수를 기반으로 종합점수 계산
 */
function calculateComprehensiveScoreFromDomains(domainScores, grade) {
    console.log('📊 영역별 점수 기반 종합점수 계산 시작:', domainScores);
    
    // 기본값 처리
    const cognitive = domainScores?.cognitive?.score || 5;
    const emotional = domainScores?.emotional?.score || 5;
    const social = domainScores?.social?.score || 5;
    const selfConcept = domainScores?.selfConcept?.score || 5;
    
    console.log(`📊 영역별 점수: 인지적 ${cognitive}, 정서적 ${emotional}, 사회적 ${social}, 자아개념 ${selfConcept}`);
    
    // 1단계: 4개 영역 평균 계산
    let baseScore = (cognitive + emotional + social + selfConcept) / 4;
    
    // 2단계: 학년별 가중치 적용 (기존 로직과 유사하게)
    const parsedGrade = parseInt(grade);
    if (parsedGrade <= 4) {
        // 저학년: 정서적 30%, 사회적 30%, 인지적 20%, 자아개념 20%
        baseScore = (emotional * 0.3) + (social * 0.3) + (cognitive * 0.2) + (selfConcept * 0.2);
        console.log(`🎨 저학년 (${parsedGrade}학년): 정서적·사회적 중심 평가`);
    } else {
        // 고학년: 인지적 30%, 자아개념 30%, 정서적 20%, 사회적 20%
        baseScore = (cognitive * 0.3) + (selfConcept * 0.3) + (emotional * 0.2) + (social * 0.2);
        console.log(`📝 고학년 (${parsedGrade}학년): 인지적·자아개념 중심 평가`);
    }
    
    // 3단계: 일관성 검사
    const scores = [cognitive, emotional, social, selfConcept];
    const maxScore = Math.max(...scores);
    const minScore = Math.min(...scores);
    const scoreDifference = maxScore - minScore;
    
    let consistencyWeight = 1.0;
    if (scoreDifference <= 1) {
        consistencyWeight = 1.1; // 일관성 높음
        console.log(`✅ 영역 간 일관성 높음 (차이: ${scoreDifference}점) - 가중치 1.1`);
    } else if (scoreDifference >= 4) {
        consistencyWeight = 0.9; // 일관성 낮음
        console.log(`⚠️ 영역 간 일관성 낮음 (차이: ${scoreDifference}점) - 가중치 0.9`);
    }
    
    // 4단계: 위험 신호 검사
    const lowScoreCount = scores.filter(score => score <= 3).length;
    if (lowScoreCount >= 2) {
        baseScore = Math.min(baseScore, 4); // 2개 이상 영역에서 위험 신호 시 최대 4점
        console.log(`🚨 ${lowScoreCount}개 영역에서 위험 신호 - 점수 상한 4점으로 제한`);
    } else if (lowScoreCount >= 1) {
        baseScore = Math.min(baseScore, 6); // 1개 영역에서 위험 신호 시 최대 6점
        console.log(`⚠️ ${lowScoreCount}개 영역에서 위험 신호 - 점수 상한 6점으로 제한`);
    }
    
    // 5단계: 최종 점수 계산
    let finalScore = baseScore * consistencyWeight;
    finalScore = Math.max(1, Math.min(10, Math.round(finalScore)));
    
    console.log(`🎯 최종 종합 점수: ${finalScore}점 (기본: ${baseScore.toFixed(1)}점 × 일관성: ${consistencyWeight})`);
    
    // 점수 계산 설명 생성
    const explanation = `영역별 점수를 바탕으로 계산: 인지적 ${cognitive}점, 정서적 ${emotional}점, 사회적 ${social}점, 자아개념 ${selfConcept}점. ${parsedGrade <= 4 ? '저학년 특성을 고려한' : '고학년 특성을 고려한'} 가중치 적용 후 최종 ${finalScore}점.`;
    
    return {
        score: finalScore,
        explanation: explanation,
        breakdown: {
            cognitive: cognitive,
            emotional: emotional,
            social: social,
            selfConcept: selfConcept,
            baseScore: Math.round(baseScore * 10) / 10,
            consistencyWeight: consistencyWeight,
            finalScore: finalScore,
            grade: parsedGrade,
            evaluationMethod: parsedGrade <= 4 ? '정서적·사회적 중심 평가' : '인지적·자아개념 중심 평가'
        }
    };
}

/**
 * 📊 영역별 점수 추출 함수
 */
function extractDomainScores(comprehensiveReport) {
    console.log('📊 영역별 점수 추출 시작...');
    
    const defaultScores = {
        cognitive: { score: 5, content: '인지적 특성을 분석하고 있습니다.' },
        emotional: { score: 5, content: '정서적 특성을 분석하고 있습니다.' },
        social: { score: 5, content: '사회적 특성을 분석하고 있습니다.' },
        selfConcept: { score: 5, content: '자아개념을 분석하고 있습니다.' }
    };
    
    try {
        // 학생프로필 섹션 추출
        const profileMatch = comprehensiveReport.match(/===학생프로필===([\s\S]*?)(?====|$)/i);
        if (!profileMatch) {
            console.warn('학생프로필 섹션을 찾을 수 없음');
            return defaultScores;
        }
        
        const profileContent = profileMatch[1];
        
        // 각 영역별 점수와 내용 추출
        const domains = [
            { key: 'cognitive', pattern: /\*\*\[인지적특성\]\*\*[\s\S]*?점수:\s*(\d+)[\s\S]*?(?=\*\*\[|$)/i },
            { key: 'emotional', pattern: /\*\*\[정서적특성\]\*\*[\s\S]*?점수:\s*(\d+)[\s\S]*?(?=\*\*\[|$)/i },
            { key: 'social', pattern: /\*\*\[사회적특성\]\*\*[\s\S]*?점수:\s*(\d+)[\s\S]*?(?=\*\*\[|$)/i },
            { key: 'selfConcept', pattern: /\*\*\[자아개념\]\*\*[\s\S]*?점수:\s*(\d+)[\s\S]*?(?=\*\*\[|$)/i }
        ];
        
        const extractedScores = { ...defaultScores };
        
        domains.forEach(domain => {
            const match = profileContent.match(domain.pattern);
            if (match) {
                const score = parseInt(match[1]);
                const content = match[0]
                    .replace(/\*\*\[.*?\]\*\*/, '')
                    .replace(/점수:\s*\d+/g, '')
                    .replace(/^\s*점수.*?\d+.*?\n?/gm, '')
                    .replace(/\n\s*\n/g, '\n')
                    .trim();
                
                if (score >= 1 && score <= 10) {
                    extractedScores[domain.key] = {
                        score: score,
                        content: content || defaultScores[domain.key].content
                    };
                    console.log(`✅ ${domain.key} 점수 추출: ${score}점`);
                } else {
                    console.warn(`⚠️ ${domain.key} 점수 범위 초과: ${score}`);
                }
            } else {
                console.warn(`⚠️ ${domain.key} 영역 점수를 찾을 수 없음`);
            }
        });
        
        console.log('📊 영역별 점수 추출 완료:', extractedScores);
        return extractedScores;
        
    } catch (error) {
        console.error('영역별 점수 추출 오류:', error);
        return defaultScores;
    }
}

// 전역에서 접근 가능하도록 함수 노출
window.toggleSelectAllTests = toggleSelectAllTests;
window.updateSelectAllTestsState = updateSelectAllTestsState;
window.generateBatchReportsForSelectedTests = generateBatchReportsForSelectedTests;
window.deleteBulkTestsSelected = deleteBulkTestsSelected;

