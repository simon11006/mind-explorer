/**
 * 마음탐험대 - SCT 문장완성검사 전용 시스템 (네임스페이스 적용)
 * 파일: teacher/t-sct.js
 */

import { AppState } from '../app.js';

// ── Repository PreferRepo helpers ──────────────────────────────────────────
function sctRepoCacheDeps() {
    return { db: window.db, doc: window.doc, setDoc: window.setDoc, deleteDoc: window.deleteDoc };
}
async function saveSCTAnalysisCachePreferRepo(docId, data) {
    if (window.MaumData?.saveReportCacheDoc) {
        return window.MaumData.saveReportCacheDoc('ai_analysis_results', docId, data, sctRepoCacheDeps());
    }
    const ref = window.doc(window.db, 'ai_analysis_results', docId);
    await window.setDoc(ref, data);
}
async function deleteSCTAnalysisCachePreferRepo(docId) {
    if (window.MaumData?.deleteReportCacheDoc) {
        return window.MaumData.deleteReportCacheDoc('ai_analysis_results', docId, sctRepoCacheDeps());
    }
    const ref = window.doc(window.db, 'ai_analysis_results', docId);
    await window.deleteDoc(ref);
}
// ──────────────────────────────────────────────────────────────────────────

// SCT 모듈 네임스페이스 초기화
window.SCTModule = window.SCTModule || {};

// 모든 상수를 네임스페이스 안에 정의
window.SCTModule.constants = {
    GEMINI_API_KEY: 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg',
    GEMINI_API_URL: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',

    // 5단계 위험도 체계
    RiskLevels: {
        excellent: { name: '매우 건강함', range: [9, 10], color: '#00BCD4', description: '모든 영역에서 건강한 적응' },
        good: { name: '건강함', range: [7, 8], color: '#8BC34A', description: '대부분 영역에서 적절한 적응' },
        normal: { name: '성장중', range: [5, 6], color: '#F9A825', description: '자연스러운 발달 과정' },
        attention: { name: '관심 필요', range: [3, 4], color: '#F57C00', description: '세심한 관심과 지원이 필요' },
        danger: { name: '집중 지원', range: [1, 2], color: '#F44336', description: '전문적인 집중 지원 필요' }
    },

    // 초등학생 발달 단계별 기준
    DevelopmentalStandards: {
        3: {
            vocabulary: '기초적 어휘, 구체적 표현 위주',
            cognitive: '구체적 사고, 단순 인과관계 이해',
            emotional: '기본 감정 표현, 감정 조절 발달 중',
            social: '가족 중심, 또래 관계 시작',
            riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 }
        },
        4: {
            vocabulary: '어휘 확장, 감정 표현 다양화',
            cognitive: '논리적 사고 발달, 규칙 이해',
            emotional: '복합 감정 인식, 공감 능력 발달',
            social: '친구 관계 중요, 집단 의식 형성',
            riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 }
        },
        5: {
            vocabulary: '추상적 개념 이해, 비유 표현',
            cognitive: '분석적 사고, 다양한 관점 고려',
            emotional: '감정 조절 능력 향상, 내성적 성찰',
            social: '또래 집단 소속감, 경쟁 의식',
            riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 }
        },
        6: {
            vocabulary: '성숙한 어휘, 심리적 표현 가능',
            cognitive: '추상적 사고, 미래 계획',
            emotional: '복잡한 감정 처리, 자아 정체성 형성',
            social: '성인과의 관계, 사회적 역할 인식',
            riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 }
        }
    }
};

// 상태 관리
window.SCTModule.state = {
    selectedTest: null,
    aiResults: {}
};

// 유틸리티 함수들
window.SCTModule.utils = {
    scrollToTop: function() {
        window.scrollTo({
            top: 0,
            behavior: 'auto'
        });
    },

    getRiskLevelText: function(level) {
        return window.SCTModule.constants.RiskLevels[level]?.name || '알 수 없음';
    },

    getRiskLevelFromScore: function(score) {
        for (const [level, info] of Object.entries(window.SCTModule.constants.RiskLevels)) {
            if (score >= info.range[0] && score <= info.range[1]) {
                return level;
            }
        }
        return 'normal';
    },

    getScoreLevel: function(score) {
        return window.SCTModule.utils.getRiskLevelFromScore(score);
    },

    getRiskLevelColor: function(level) {
        return window.SCTModule.constants.RiskLevels[level]?.color || '#FFC107';
    },

    getRiskLevelDescription: function(level) {
        return window.SCTModule.constants.RiskLevels[level]?.description || '';
    },

    formatDateKorean: function(dateString) {
        const date = new Date(dateString);
        return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
    },

    formatHomeSupportSuggestions: function(suggestions) {
        if (!suggestions) {
            return `
                <div class="no-suggestions">
                    <p>🔄 개별 상담을 통해 구체적인 가정 지원방안을 제공할 예정입니다.</p>
                </div>
            `;
        }

        // 먼저 텍스트 내부의 숫자 패턴으로 분리 시도
        let processedText = suggestions;
        processedText = processedText.replace(/(\.)(\s*)(\d+)\./g, '$1\n$3.');
        
        const lines = processedText.split('\n').filter(line => line.trim());
        const formattedLines = [];

        lines.forEach(line => {
            const numberedMatch = line.match(/^(\d+)[.)]\s*(.+)$/);
            if (numberedMatch) {
                formattedLines.push(numberedMatch[2].trim());
            } else if (line.trim()) {
                formattedLines.push(line.trim());
            }
        });

        return `
            <div class="support-list">
                ${formattedLines.map((line) => `
                    <div class="support-item">
                        <span style="color: #ffc107; font-weight: bold; font-size: 0.8rem; margin-right: 8px;">▶</span>
                        <div class="support-text" style="display: inline;">${line}</div>
                    </div>
                `).join('')}
            </div>
        `;
    },

    analyzeResponseSentiment: function(response) {
        const positive = ['좋아', '행복', '즐거', '기쁘', '사랑', '희망'];
        const negative = ['싫어', '화나', '무서', '슬프', '외롭', '힘들'];
        const lowerResponse = response.toLowerCase();

        for (const word of positive) {
            if (lowerResponse.includes(word)) return 'positive';
        }
        for (const word of negative) {
            if (lowerResponse.includes(word)) return 'negative';
        }
        return 'neutral';
    },

    getSentimentIcon: function(sentiment) {
        const icons = {
            positive: '😊',
            negative: '😟',
            neutral: '😐'
        };
        return icons[sentiment] || '';
    }
};

// API 관련 함수들
window.SCTModule.api = {
    callGeminiAPI: async function(prompt, maxTokens = 2500, retryCount = 0) {
        const maxRetries = 3; // 최대 재시도 횟수
        const baseDelay = 2000; // 기본 지연 시간 (2초)
        
        try {
            // 🆕 통일된 API 키 관리 함수 사용
            let currentApiKey;
            try {
                currentApiKey = await window.getActiveApiKey();
                console.log('✅ 통일된 API 키 관리 시스템 사용 (SCT AI 분석):', currentApiKey.substring(0, 10) + '...');
            } catch (error) {
                console.warn('API 키 조회 실패, 기본 키 사용:', error);
                currentApiKey = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
            }
            
            const response = await fetch(`${window.SCTModule.constants.GEMINI_API_URL}?key=${currentApiKey}`, {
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
                        maxOutputTokens: maxTokens,
                        temperature: 0.7,
                        thinkingConfig: { thinkingBudget: 0 }
                    }
                })
            });

            if (!response.ok) {
                // 429 에러 (Too Many Requests)인 경우 관리자 API fallback 시도 후 재시도
                if (response.status === 429) {
                    // 🆕 교사 API 한도 초과 시 관리자 API로 fallback 시도
                    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                    if (currentUser.userType === 'teacher' && retryCount === 0) {
                        try {
                            console.log('🔄 교사 API 한도 초과 - 관리자 API로 fallback 시도 (t-sct)');
                            const adminApiKey = AppState?.apiKey || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
                            const adminResponse = await fetch(`${API_URL}?key=${adminApiKey}`, {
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
                                        maxOutputTokens: maxTokens,
                                        temperature: 0.7,
                                        topK: 40,
                                        topP: 0.95,
                                        thinkingConfig: { thinkingBudget: 0 }
                                    }
                                })
                            });
                            
                            if (adminResponse.ok) {
                                const adminData = await adminResponse.json();
                                if (adminData.candidates && adminData.candidates[0] && adminData.candidates[0].content) {
                                    console.log('✅ 관리자 API로 성공적으로 처리됨 (t-sct)');
                                    return adminData.candidates[0].content.parts[0].text;
                                }
                            } else {
                                console.warn('⚠️ 관리자 API도 한도 초과 또는 오류:', adminResponse.status);
                            }
                        } catch (adminError) {
                            console.warn('⚠️ 관리자 API fallback 실패 (t-sct):', adminError.message);
                        }
                    }
                    
                    if (retryCount < maxRetries) {
                        const delayTime = baseDelay * Math.pow(2, retryCount); // 지수적 백오프
                        console.log(`API 요청 한도 초과. ${delayTime/1000}초 후 재시도... (${retryCount + 1}/${maxRetries})`);
                        await new Promise(resolve => setTimeout(resolve, delayTime));
                        return await this.callGeminiAPI(prompt, maxTokens, retryCount + 1);
                    }
                }
                throw new Error(`Gemini API Error: ${response.status}`);
            }

            const data = await response.json();
            return data.candidates[0].content.parts[0].text;
        } catch (error) {
            console.error('Gemini API 호출 오류:', error);
            
            // 네트워크 오류나 기타 에러인 경우에도 재시도
            if (retryCount < maxRetries && !error.message.includes('Gemini API Error: 4')) {
                const delayTime = baseDelay * Math.pow(2, retryCount);
                console.log(`네트워크 오류 발생. ${delayTime/1000}초 후 재시도... (${retryCount + 1}/${maxRetries})`);
                await new Promise(resolve => setTimeout(resolve, delayTime));
                return await this.callGeminiAPI(prompt, maxTokens, retryCount + 1);
            }
            
            return null;
        }
    },

    saveAIAnalysisResult: async function(testId, testType, analysisResult, studentInfo = null) {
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
            
            await saveSCTAnalysisCachePreferRepo(docId, {
                testId: testId,
                testType: testType,
                analysisResult: analysisResult,
                studentInfo: studentInfo,
                createdAt: new Date().toISOString(),
                version: 1
            });

            console.log(`AI 분석 결과 저장 완료: ${docId}`);
            // 🔧 학교별 구분된 키로 캐시 저장
            window.SCTModule.state.aiResults[docId] = analysisResult;
            return true;
        } catch (error) {
            console.error('AI 분석 결과 저장 오류:', error);
            return false;
        }
    },

    loadAIAnalysisResult: async function(testId, testType, studentInfo = null) {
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
            if (window.SCTModule.state.aiResults[docId]) {
                console.log(`AI 분석 결과 캐시 사용: ${docId}`);
                return window.SCTModule.state.aiResults[docId];
            }
            
            // 🔧 레거시 호환성을 위한 기존 키 확인 (보안상 위험하므로 학교 정보가 있는 경우만 제한적 사용)
            const legacyKey = `${testId}_${testType}`;
            if (!studentInfo && window.SCTModule.state.aiResults[legacyKey]) {
                console.log(`AI 분석 결과 레거시 캐시 사용: ${legacyKey}`);
                return window.SCTModule.state.aiResults[legacyKey];
            }

            const docRef = doc(window.db, "ai_analysis_results", docId);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const data = docSnap.data();
                console.log(`AI 분석 결과 로드 완료: ${docId}`);
                // 🔧 학교별 구분된 키로 캐시 저장
                window.SCTModule.state.aiResults[docId] = data.analysisResult;
                return data.analysisResult;
                    } else {
            // 분석 결과가 없는 경우 - 로그 레벨을 낮춤
            return null;
        }
        } catch (error) {
            console.error('AI 분석 결과 로드 오류:', error);
            return null;
        }
    },

    deleteAIAnalysisResult: async function(testId, testType, studentInfo = null) {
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
            
            await deleteSCTAnalysisCachePreferRepo(docId);
            delete window.SCTModule.state.aiResults[docId];

            console.log(`AI 분석 결과 삭제 완료: ${docId}`);
            return true;
        } catch (error) {
            console.error('AI 분석 결과 삭제 오류:', error);
            return false;
        }
    }
};

// 분석 관련 함수들
window.SCTModule.analysis = {
    triggerSCTAutoAnalysis: async function(testId) {
        console.log(`SCT 자동 분석 시작: ${testId}`);

        try {
            const testRef = doc(window.db, "sct_tests", testId);
            const testSnap = await getDoc(testRef);

            if (!testSnap.exists()) {
                console.error(`SCT 검사 데이터 없음: ${testId}`);
                return false;
            }

            const testData = { id: testSnap.id, ...testSnap.data() };
            const analysisResult = await window.SCTModule.analysis.performAdvancedSCTAnalysis(testData);
            const saved = await window.SCTModule.api.saveAIAnalysisResult(testId, 'sct', analysisResult);

            if (saved) {
                console.log(`SCT 자동 분석 완료: ${testId}`);
                return true;
            } else {
                console.error(`SCT 분석 결과 저장 실패: ${testId}`);
                return false;
            }

        } catch (error) {
            console.error(`SCT 자동 분석 오류: ${testId}`, error);
            return false;
        }
    },

    performAdvancedSCTAnalysis: async function(test) {
        const student = test.student;
        const grade = parseInt(student.grade);

        const basicRisk = window.SCTModule.analysis.calculateBasicSCTRisk(test);
        console.log(`SCT 분석 - 학생: ${student.name}, 기본점수: ${basicRisk.score}점/${basicRisk.level}`);

        const analysis = {
            familyRelations: { score: basicRisk.score, analysis: '', recommendations: '' },
            socialRelations: { score: basicRisk.score, analysis: '', recommendations: '' },
            schoolLife: { score: basicRisk.score, analysis: '', recommendations: '' },
            selfConcept: { score: basicRisk.score, analysis: '', recommendations: '' },
            overallAssessment: '',
            observationPoints: [],
            homeSupportSuggestions: '',
            totalScore: basicRisk.score,
            riskLevel: basicRisk.level,
            analysisDate: new Date().toISOString(),
            studentInfo: {
                name: student.name,
                grade: student.grade,
                class: student.class,
                number: student.number
            }
        };

        const responses = Object.values(test.responses);
        const allAnswers = responses.map(r => `Q: ${r.question}\nA: ${r.answer}`).join(`\n\n`);

        const prompt = `
당신은 초등학교 ${grade}학년 학생의 SCT(문장완성검사) 결과를 분석하는 전문 아동심리상담사입니다.

학생 정보:
- 학년: ${grade}학년
- 기본 점수: ${basicRisk.score}/10점 (${basicRisk.level})

학생의 실제 SCT 응답:
${allAnswers}

다음 4개 영역에 대해 전문적으로 분석해주세요. **반드시 아래 형식을 정확히 지켜서 완전한 문장으로 작성해주세요:**

**1. 가족 관계 영역**
점수: [1-10점 숫자만]
분석: [학생의 구체적 응답 내용을 인용하며 2-3문장으로 완전히 작성]
권장사항: [교사가 할 수 있는 구체적 지도 방법을 완전한 문장으로 작성]

**2. 사회 관계 영역**
점수: [1-10점 숫자만]
분석: [학생의 구체적 응답 내용을 인용하며 2-3문장으로 완전히 작성]
권장사항: [교사가 할 수 있는 구체적 지도 방법을 완전한 문장으로 작성]

**3. 학교 생활 영역**
점수: [1-10점 숫자만]
분석: [학생의 구체적 응답 내용을 인용하며 2-3문장으로 완전히 작성]
권장사항: [교사가 할 수 있는 구체적 지도 방법을 완전한 문장으로 작성]

**4. 자기 개념 영역**
점수: [1-10점 숫자만]
분석: [학생의 구체적 응답 내용을 인용하며 2-3문장으로 완전히 작성]
권장사항: [교사가 할 수 있는 구체적 지도 방법을 완전한 문장으로 작성]

**5. 가정에서의 지원방안**
학부모님께서 가정에서 실천하실 수 있는 구체적인 지원 방법들을 제시해주세요. 각 방법마다 학생의 어떤 응답을 근거로 이런 방법을 추천하는지 설명해주세요:

1. [구체적 방법] - 학생이 "실제응답내용"이라고 답했기 때문에 이런 지원이 필요합니다.
2. [구체적 방법] - 학생의 "실제응답내용" 응답을 통해 이런 도움이 효과적일 것입니다.
3. [구체적 방법] - "실제응답내용"라는 표현에서 이런 가정 지원이 중요함을 알 수 있습니다.

**6. 종합 심리 건강 점수**
위 4개 영역의 점수를 다음 공식에 따라 정확히 계산해주세요:

📊 **기본 계산 공식**: 
종합점수 = (가족관계점수 + 사회관계점수 + 학교생활점수 + 자기개념점수) ÷ 4 (소수점 반올림)

📋 **학년별 발달특성 반영**:
- ${grade}학년은 ${grade <= 4 ? '저학년으로 언어발달 과정을 고려하여 그림검사(HTP) 결과와의 일관성을 중시합니다' : '고학년으로 추상적 사고능력이 발달하여 문장완성 능력을 더 신뢰할 수 있습니다'}
- 언어 표현의 한계나 발달 단계를 감안한 해석이 필요합니다

📋 **점수 조정 규칙**:
- 4개 영역 평균이 기본 점수입니다
- 모든 영역이 7점 이상이면 +0.5점 (일관성 보너스)
- 3개 이상 영역이 3점 이하면 -0.5점 (위험 신호 반영)
- 학년별 언어발달 수준을 고려한 추가 조정
- 최종 점수는 1-10점 범위 내에서 반올림

종합점수: [계산된 최종 점수 1개 숫자만]

**7. 종합 의견**
${student.name} 학생의 SCT 문장완성검사 응답을 종합적으로 분석한 결과를 제시해주세요.

[학생의 전반적인 심리적 특성과 강점을 2-3문장으로 구체적으로 서술]
[특히 주의 깊게 관찰하고 지원해야 할 영역과 그 이유를 2-3문장으로 설명]
[교사가 이 학생을 이해하고 지도하는 데 도움이 되는 핵심 포인트를 2-3문장으로 제시]
[향후 지도 방향에 대한 종합적인 제언을 2-3문장으로 제시]

* 점수나 영역별 평가 내용은 포함하지 말고, 순수하게 학생의 심리적 특성과 교육적 지원 방안에 대해서만 작성해주세요.

중요: 모든 문장을 끝까지 완성해서 작성해주세요. 문장이 중간에 끊어지지 않도록 주의해주세요.
`;

        try {
            const aiAnalysis = await window.SCTModule.api.callGeminiAPI(prompt, 2500);
            if (aiAnalysis) {
                const parsedAnalysis = window.SCTModule.analysis.parseSCTAnalysis(aiAnalysis, basicRisk);

                analysis.familyRelations = parsedAnalysis.familyRelations;
                analysis.socialRelations = parsedAnalysis.socialRelations;
                analysis.schoolLife = parsedAnalysis.schoolLife;
                analysis.selfConcept = parsedAnalysis.selfConcept;
                analysis.overallAssessment = parsedAnalysis.overallAssessment;
                analysis.homeSupportSuggestions = parsedAnalysis.homeSupportSuggestions;
                analysis.totalScore = parsedAnalysis.totalScore;
                analysis.riskLevel = parsedAnalysis.riskLevel;

                console.log(`SCT AI 분석 성공 - 최종: ${analysis.totalScore}점/${analysis.riskLevel}`);
            } else {
                console.log('SCT AI 분석 실패 - 기본 분석 사용');
                analysis.overallAssessment = `기본 분석 결과: ${basicRisk.details}. 지속적인 관찰과 지원이 필요합니다.`;
                analysis.homeSupportSuggestions = '개별 상담을 통해 구체적인 가정 지원방안을 제공할 예정입니다.';
            }

            return analysis;

        } catch (error) {
            console.error('SCT AI 분석 오류:', error);
            analysis.overallAssessment = `분석 중 오류가 발생했습니다. 기본 분석 결과: ${basicRisk.details}`;
            analysis.homeSupportSuggestions = '개별 상담을 통해 구체적인 가정 지원방안을 제공할 예정입니다.';
            return analysis;
        }
    },

    calculateBasicSCTRisk: function(test) {
        if (!test || !test.responses) return { level: 'normal', score: 5, details: '데이터 없음' };

        const responses = Object.values(test.responses);
        const allText = responses.map(r => r.answer || '').join(' ').toLowerCase();

        let baseScore = 4; 
        let scoreAdjustment = 0;
        let detectedKeywords = [];

        const negativeKeywords = {
            severe: { words: ['죽고싶', '자살', '죽어', '자해', '싫어'], weight: -6 },
            high: { words: ['우울', '무서워', '혼자', '외로', '무섭', '힘들어'], weight: -3 },
            medium: { words: ['화나', '슬프', '힘들', '걱정', '불안', '스트레스'], weight: -2 },
            mild: { words: ['귀찮', '짜증', '모르겠', '별로', '싫', '안'], weight: -1 }
        };

        const positiveKeywords = {
            excellent: { words: ['정말 행복해', '너무 좋아해', '완전 즐거워', '정말 사랑해'], weight: 2 },
            good: { words: ['행복', '좋아', '즐거', '재밌', '기뻐'], weight: 1.5 },
            mild: { words: ['괜찮', '좋', '친구'], weight: 0.5 }
        };

        Object.entries(negativeKeywords).forEach(([level, data]) => {
            data.words.forEach(word => {
                const count = (allText.match(new RegExp(word, 'g')) || []).length;
                if (count > 0) {
                    scoreAdjustment += count * data.weight;
                    detectedKeywords.push({ word, level: 'negative', count });
                }
            });
        });

        Object.entries(positiveKeywords).forEach(([level, data]) => {
            data.words.forEach(word => {
                const count = (allText.match(new RegExp(word, 'g')) || []).length;
                if (count > 0) {
                    scoreAdjustment += count * data.weight;
                    detectedKeywords.push({ word, level: 'positive', count });
                }
            });
        });

        const avgResponseLength = responses.reduce((sum, r) => sum + (r.answer || '').length, 0) / responses.length;
        const incompleteResponses = responses.filter(r => !r.answer || r.answer.trim().length < 5).length;
        const tooShortResponses = responses.filter(r => r.answer && r.answer.trim().length < 10).length;

        if (avgResponseLength < 15) scoreAdjustment -= 1;
        if (incompleteResponses > responses.length * 0.2) scoreAdjustment -= 1.5;
        if (tooShortResponses > responses.length * 0.3) scoreAdjustment -= 1;
        if (avgResponseLength > 40) scoreAdjustment += 0.5;

        const totalScore = Math.max(1, Math.min(10, Math.round(baseScore + scoreAdjustment)));
        const riskLevel = window.SCTModule.utils.getRiskLevelFromScore(totalScore);

        return {
            level: riskLevel,
            score: totalScore,
            details: detectedKeywords.length > 0 ? 
                `감지된 특징: ${detectedKeywords.map(k => k.word).join(', ')}` : 
                '일반적인 응답 패턴',
            keywordCount: detectedKeywords.length
        };
    },

    // AI 응답에서 프롬프트 관련 내용 제거
    cleanSCTResponse: function(text) {
        return text
            // 계산 공식 관련 제거
            .replace(/📊\s*\*\*계산\s*공식\*\*:[\s\S]*?(?=\n\n|\*\*|$)/gi, '')
            .replace(/📋\s*\*\*점수\s*조정\s*규칙\*\*:[\s\S]*?(?=\n\n|\*\*|$)/gi, '')
            .replace(/점수\s*기준\s*\(높을수록\s*좋음\):[\s\S]*?(?=\n\n|\*\*|$)/gi, '')
            // 프롬프트 지시문 제거
            .replace(/위\s*4개\s*영역의?\s*점수를\s*다음\s*공식에\s*따라[\s\S]*?반올림\)/gi, '')
            .replace(/중요:\s*모든\s*문장을.*?주의해주세요\.?/gi, '')
            .replace(/\*\s*점수나\s*영역별.*?작성해주세요\.?/gi, '')
            // 기타 불필요한 프롬프트 잔재 제거
            .replace(/\[계산된\s*최종\s*점수\s*1개\s*숫자만\]/gi, '')
            .replace(/\[.*?점.*?\]/gi, '') // [X점] 형태 제거
            .replace(/\[.*?문장으로.*?\]/gi, '') // [X문장으로...] 형태 제거
            // 과도한 학생 이름 반복 줄이기
            .replace(/(\w+)\s*학생은\s+/g, function(match, name) {
                // 첫 번째 등장은 유지, 이후는 "아이는" 또는 "이 학생은"으로 변경
                const alternatives = ['아이는 ', '이 학생은 ', '해당 학생은 ', ''];
                return alternatives[Math.floor(Math.random() * alternatives.length)];
            })
            // 연속된 공백이나 줄바꿈 정리
            .replace(/\n\s*\n\s*\n/g, '\n\n')
            .replace(/[^\S\r\n]+/g, ' ')
            .trim();
    },

    parseSCTAnalysis: function(analysisText, basicRisk) {
        // AI 응답 정리
        analysisText = this.cleanSCTResponse(analysisText);
        
        const analysis = {
            familyRelations: { score: basicRisk.score, analysis: '', recommendations: '' },
            socialRelations: { score: basicRisk.score, analysis: '', recommendations: '' },
            schoolLife: { score: basicRisk.score, analysis: '', recommendations: '' },
            selfConcept: { score: basicRisk.score, analysis: '', recommendations: '' },
            overallAssessment: '',
            homeSupportSuggestions: '',
            totalScore: 5,
            riskLevel: 'normal',
        };

        try {
            const sections = [
                { key: 'familyRelations', pattern: /\*\*1\.\s*가족\s*관계\s*영역\*\*([\s\S]*?)(?=\*\*2\.|$)/i },
                { key: 'socialRelations', pattern: /\*\*2\.\s*사회\s*관계\s*영역\*\*([\s\S]*?)(?=\*\*3\.|$)/i },
                { key: 'schoolLife', pattern: /\*\*3\.\s*학교\s*생활\s*영역\*\*([\s\S]*?)(?=\*\*4\.|$)/i },
                { key: 'selfConcept', pattern: /\*\*4\.\s*자기\s*개념\s*영역\*\*([\s\S]*?)(?=\*\*5\.|$)/i }
            ];

            let totalScore = 0;
            let validScores = 0;

            sections.forEach(({ key, pattern }) => {
                const match = analysisText.match(pattern);
                if (match) {
                    const sectionText = match[1];

                    const scoreMatch = sectionText.match(/점수:\s*(\d+)/i);
                    if (scoreMatch) {
                        const score = parseInt(scoreMatch[1]);
                        if (score >= 1 && score <= 10) {
                            analysis[key].score = score;
                            totalScore += score;
                            validScores++;
                        }
                    }

                    const analysisMatch = sectionText.match(/분석:\s*(.*?)(?=권장사항:|$)/is);
                    if (analysisMatch) {
                        analysis[key].analysis = analysisMatch[1].trim().replace(/\n/g, ' ');
                    }

                    const recommendationMatch = sectionText.match(/권장사항:\s*(.*?)$/is);
                    if (recommendationMatch) {
                        analysis[key].recommendations = recommendationMatch[1].trim().replace(/\n/g, ' ');
                    }
                }
            });

            // 1순위: AI가 제시한 종합점수 사용
            let finalScore = null;
            let scoreSource = '';

            console.log('=== AI 응답 전체 확인 ===');
            console.log('AI 응답 길이:', analysisText.length);
            console.log('종합 심리 건강 점수 섹션 포함 여부:', analysisText.includes('종합 심리 건강 점수'));

            // 더 유연한 패턴들로 시도 (AI 응답 형식에 맞게 개선)
            const patterns = [
                // 기존 패턴들 (별표로 감싸진 제목)
                /\*\*[^*]*종합[^*]*심리[^*]*건강[^*]*점수[^*]*\*\*([\s\S]*?)(?=\*\*|$)/i,
                /\*\*\s*6\.\s*종합[^*]*점수[^*]*\*\*([\s\S]*?)(?=\*\*|$)/i,
                /종합[^*\n]*심리[^*\n]*건강[^*\n]*점수[^*\n]*\*\*([\s\S]*?)(?=\*\*|$)/i,
                /##\s*종합[^#\n]*점수[^#\n]*([\s\S]*?)(?=##|$)/i,
                
                // 새로운 패턴들 (AI가 실제로 사용하는 형식)
                /종합\s*심리\s*건강\s*점수:\s*(\d+)/i,
                /종합점수:\s*(\d+)/i,
                /종합\s*점수:\s*(\d+)/i
            ];

            let comprehensiveScoreMatch = null;
            let directScoreMatch = null;
            
            for (const pattern of patterns) {
                const match = analysisText.match(pattern);
                if (match) {
                    console.log('매칭된 패턴:', pattern);
                    // 마지막 3개 패턴은 직접 점수를 추출하는 패턴
                    if (patterns.indexOf(pattern) >= 4) {
                        directScoreMatch = match;
                        console.log('SCT 직접 점수 추출:', match[1]);
                    } else {
                        comprehensiveScoreMatch = match;
                    }
                    break;
                }
            }

            // AI 응답 전체에서 "종합"이 포함된 부분들 모두 확인
            console.log('=== AI 응답에서 "종합" 포함 부분들 ===');
            const allComprehensiveMatches = analysisText.match(/[^\n]*종합[^\n]*/gi);
            if (allComprehensiveMatches) {
                allComprehensiveMatches.forEach((match, index) => {
                    console.log(`종합 관련 ${index + 1}:`, match);
                });
            }

            console.log('종합점수 섹션 매칭:', !!comprehensiveScoreMatch);
            console.log('SCT 직접 점수 매칭:', !!directScoreMatch);

            // 직접 점수를 추출한 경우 우선 처리
            if (directScoreMatch) {
                const comprehensiveScore = parseInt(directScoreMatch[1]);
                console.log('SCT 직접 추출된 종합점수:', comprehensiveScore);
                if (comprehensiveScore >= 1 && comprehensiveScore <= 10) {
                    finalScore = comprehensiveScore;
                    scoreSource = 'AI 직접 추출 종합점수';
                    console.log('✅ SCT finalScore 설정 완료:', finalScore, '(직접 추출된 AI 종합점수)');
                } else {
                    console.log('❌ SCT 직접 추출 점수가 범위를 벗어남:', comprehensiveScore);
                }
            } else if (comprehensiveScoreMatch) {
                const scoreSection = comprehensiveScoreMatch[1];
                console.log('=== AI가 생성한 종합점수 섹션 내용 ===');
                console.log(scoreSection);
                console.log('=== 종합점수 섹션 내용 끝 ===');

                const finalScoreMatch = scoreSection.match(/종합점수:\s*(\d+)/i);
                console.log('종합점수 숫자 매칭:', !!finalScoreMatch);

                if (finalScoreMatch) {
                    const comprehensiveScore = parseInt(finalScoreMatch[1]);
                    console.log('추출된 종합점수:', comprehensiveScore);
                    console.log('점수 범위 체크 (1-10):', comprehensiveScore >= 1 && comprehensiveScore <= 10);
                    if (comprehensiveScore >= 1 && comprehensiveScore <= 10) {
                        finalScore = comprehensiveScore;
                        scoreSource = 'AI 종합점수';
                        console.log('✅ finalScore 설정 완료:', finalScore, scoreSource);
                    } else {
                        console.log('❌ 점수가 범위를 벗어남:', comprehensiveScore);
                    }
                } else {
                    // 다른 패턴들도 시도해보기
                    const alternativePatterns = [
                        /^\s*(\d+)\s*$/,        // ← 새로 추가: 숫자만 있는 경우 (가장 우선)
                        /(\d+)점/,
                        /(\d+)\/10/,
                        /점수[:\s]*(\d+)/i,
                        /평가[:\s]*(\d+)/i
                    ];

                    for (const pattern of alternativePatterns) {
                        const match = scoreSection.match(pattern);
                        if (match) {
                            console.log('발견된 패턴:', pattern, '→ 점수:', match[1]);
                            const score = parseInt(match[1]);
                            if (score >= 1 && score <= 10) {
                                finalScore = score;
                                scoreSource = 'AI 종합점수 (대체패턴)';
                                break;
                            }
                        }
                    }
                }
            }

            // 2순위: 영역별 평균점수 사용
            if (!finalScore && validScores > 0) {
                finalScore = Math.round(totalScore / validScores);
                scoreSource = 'AI 영역별 평균점수';
            }

            // 3순위: basicRisk 점수 사용 (최종 백업)
            if (!finalScore) {
                finalScore = basicRisk.score;
                scoreSource = '키워드 기반 백업점수';
            }

            // 최종 점수 설정
            analysis.totalScore = finalScore;
            analysis.riskLevel = window.SCTModule.utils.getRiskLevelFromScore(finalScore);

            console.log(`✅ SCT 최종점수: ${finalScore}점 (${scoreSource})`);
            
            const homeSupportMatch = analysisText.match(/\*\*5\.\s*가정에서의\s*지원방안\*\*([\s\S]*?)(?=\*\*6\.|$)/i);
            if (homeSupportMatch) {
                let homeSupportText = homeSupportMatch[1].trim();

                // 불필요한 내용 제거
                homeSupportText = homeSupportText
                    .replace(/\*\*/g, '')
                    .replace(/\*/g, '')
                    .replace(/#{1,6}\s*/g, '')
                    .replace(/\n\s*\n/g, '\n')
                    .trim();

                // 번호가 매겨진 가정 지원방안 추출 (다양한 형식 허용)
                const lines = homeSupportText.split('\n');
                const validLines = [];

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed) continue;
                    // 1. / 1) / - / • / · 형태 모두 허용, 길이 제한 완화
                    if (trimmed.match(/^(\d+[.)]\s+|[-•·]\s*).{5,}/)) {
                        validLines.push(trimmed);
                    }
                }

                // 위 패턴으로 추출 실패 시 프롬프트 안내 문구를 제외한 전체 텍스트 사용
                if (validLines.length === 0 && homeSupportText.length > 10) {
                    const fallbackLines = lines.filter(l => {
                        const t = l.trim();
                        // 프롬프트 지시문 제외
                        return t.length > 5 && !t.startsWith('학부모님께서') && !t.startsWith('[') && !t.endsWith(']');
                    });
                    if (fallbackLines.length > 0) {
                        fallbackLines.forEach(l => validLines.push(l.trim()));
                    }
                }

                analysis.homeSupportSuggestions = validLines.join('\n');

                console.log('=== 가정 지원방안 정리 결과 ===');
                console.log('추출된 항목 수:', validLines.length);
                console.log('정리된 내용:', analysis.homeSupportSuggestions);
            }

            const overallMatch = analysisText.match(/\*\*7\.\s*종합\s*의견:?\*\*([\s\S]*?)$/i);
            if (overallMatch) {
                analysis.overallAssessment = overallMatch[1].trim();
            } else {
                analysis.overallAssessment = `총 ${analysis.totalScore}/10점으로 ${window.SCTModule.utils.getRiskLevelText(analysis.riskLevel)} 수준입니다. 지속적인 관찰과 지원이 필요합니다.`;
            }

        } catch (error) {
            console.error('SCT 파싱 오류:', error);
            analysis.overallAssessment = `기본 분석 결과: ${basicRisk.details}`;
            analysis.homeSupportSuggestions = '개별 상담을 통해 구체적인 가정 지원방안을 제공할 예정입니다.';
        }

        // AI가 종합 의견에서 실제 언급한 점수로 최종 점수 업데이트
        if (analysis.overallAssessment && typeof analysis.overallAssessment === 'string') {
            const scoreMatches = analysis.overallAssessment.match(/(\d+)\/10점/g);
            if (scoreMatches && scoreMatches.length > 0) {
                // 마지막으로 언급된 점수를 최종 점수로 사용
                const lastScoreMatch = scoreMatches[scoreMatches.length - 1].match(/(\d+)\/10점/);
                if (lastScoreMatch) {
                    const aiMentionedScore = parseInt(lastScoreMatch[1]);
                    console.log('AI가 최종 언급한 점수:', aiMentionedScore);

                    if (aiMentionedScore >= 1 && aiMentionedScore <= 10) {
                        analysis.totalScore = aiMentionedScore;
                        analysis.riskLevel = window.SCTModule.utils.getRiskLevelFromScore(aiMentionedScore);
                        console.log('✅ AI 언급 점수로 최종 업데이트:', aiMentionedScore);
                    }
                }
            }
        }
        
        return analysis;
    },

    processSCTBatchReports: async function(testsToProcess, testsState, updateProgressCallback) {
        const sctTests = testsToProcess.filter(item => item.type === 'sct');
        let processedCount = 0;

        for (const item of sctTests) {
            try {
                if (updateProgressCallback) {
                    updateProgressCallback(processedCount + 1, testsToProcess.length, 'SCT 분석 중...');
                }

                // 학생 정보 추출
                const studentInfo = item.student;
                
                let sctAnalysis = await window.SCTModule.api.loadAIAnalysisResult(item.test.id, 'sct', studentInfo);
                if (!sctAnalysis) {
                    sctAnalysis = await window.SCTModule.analysis.performAdvancedSCTAnalysis(item.test);
                    await window.SCTModule.api.saveAIAnalysisResult(item.test.id, 'sct', sctAnalysis, studentInfo);
                    
                    // API 요청 간격 조절을 위한 지연 (1.5초)
                    await new Promise(resolve => setTimeout(resolve, 1500));
                }

                if (testsState && testsState.aiResults) {
                    testsState.aiResults[`${item.test.id}_sct`] = sctAnalysis;
                }

                console.log(`${item.student.name} 학생 SCT 보고서 생성 완료`);
                processedCount++;

            } catch (error) {
                console.error(`${item.student.name} 학생 SCT 보고서 생성 오류:`, error);
                // 오류 발생 시에도 지연 시간 추가
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        return processedCount;
    },

    getNotableResponses: function(responses) {
        const notableResponses = [];
        const responseEntries = Object.entries(responses);

        responseEntries.forEach(([questionId, responseData]) => {
            const answer = (responseData.answer || '').toLowerCase().trim();

            const dangerKeywords = ['죽고싶', '자살', '죽어', '자해', '싫어', '무서워'];
            const concernKeywords = ['우울', '외로', '혼자', '힘들', '걱정', '불안'];

            for (const keyword of dangerKeywords) {
                if (answer.includes(keyword)) {
                    notableResponses.push({
                        ...responseData,
                        priority: 'high',
                        reason: `위험 신호: "${keyword}" 키워드 포함`
                    });
                    return;
                }
            }

            for (const keyword of concernKeywords) {
                if (answer.includes(keyword)) {
                    notableResponses.push({
                        ...responseData,
                        priority: 'medium',
                        reason: `정서적 어려움 표현: "${keyword}" 포함`
                    });
                    return;
                }
            }

            if (answer.length < 3 || answer === '...' || answer === '모르겠어' || answer === '없어') {
                notableResponses.push({
                    ...responseData,
                    priority: 'medium',
                    reason: '회피적 또는 불완전한 응답'
                });
                return;
            }

            if (answer.length > 100) {
                notableResponses.push({
                    ...responseData,
                    priority: 'low',
                    reason: '과도하게 상세한 응답 (불안 표현 가능성)'
                });
                return;
            }

            const familyKeywords = ['엄마', '아빠', '부모', '가족'];
            const schoolKeywords = ['학교', '선생님', '친구', '공부'];
            const negativeWords = ['싫', '화', '나쁘', '못'];

            for (const family of familyKeywords) {
                for (const negative of negativeWords) {
                    if (answer.includes(family) && answer.includes(negative)) {
                        notableResponses.push({
                            ...responseData,
                            priority: 'medium',
                            reason: '가족 관계에서 부정적 표현'
                        });
                        return;
                    }
                }
            }

            for (const school of schoolKeywords) {
                for (const negative of negativeWords) {
                    if (answer.includes(school) && answer.includes(negative)) {
                        notableResponses.push({
                            ...responseData,
                            priority: 'medium',
                            reason: '학교생활에서 부정적 표현'
                        });
                        return;
                    }
                }
            }
        });

        const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
        notableResponses.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);

        if (notableResponses.length === 0) {
            const positiveKeywords = ['행복', '좋아', '즐거', '재밌', '기뻐'];
            responseEntries.forEach(([questionId, responseData]) => {
                const answer = (responseData.answer || '').toLowerCase();
                for (const keyword of positiveKeywords) {
                    if (answer.includes(keyword) && notableResponses.length < 3) {
                        notableResponses.push({
                            ...responseData,
                            priority: 'low',
                            reason: '긍정적 표현 (건강한 반응)'
                        });
                        break;
                    }
                }
            });
        }

        return notableResponses.slice(0, 6);
    }
};

// UI 관련 함수들
window.SCTModule.ui = {
    showSCTDetail: async function(testId, forceReload = false) {
        const contentArea = document.getElementById('tab-content');
        // #tab-content는 React 공유 루트다. 이 함수가 직접 innerHTML로 보고서를 그리므로
        // 캐시된 루트를 무효화한다(5b10c05 참고).
        window.invalidateSharedRoot?.(contentArea);

        window.SCTModule.utils.scrollToTop();

        let test;
        try {
            const testRef = doc(window.db, "sct_tests", testId);
            const testSnap = await getDoc(testRef);
            if (testSnap.exists()) {
                test = { id: testSnap.id, ...testSnap.data() };
                
                // 🔒 교사 권한 검증: 현재 교사가 해당 학생의 검사 결과를 볼 권한이 있는지 확인
                const currentTeacher = window.TeacherDashboard?.teacherInfo || AppState?.currentUser;
                if (currentTeacher && !window.TeacherDashboard?.isAdminMode) {
                    const testStudent = test.student;
                    if (testStudent.school !== currentTeacher.school ||
                        testStudent.grade != currentTeacher.grade ||
                        testStudent.class != currentTeacher.class) {
                        
                        console.error('⚠️ 권한 없음: 다른 학교/학년/반 학생의 SCT 결과 접근 시도');
                        console.error('교사 정보:', {
                            school: currentTeacher.school,
                            grade: currentTeacher.grade,
                            class: currentTeacher.class
                        });
                        console.error('학생 정보:', {
                            school: testStudent.school,
                            grade: testStudent.grade,
                            class: testStudent.class,
                            number: testStudent.number,
                            name: testStudent.name
                        });
                        
                        alert('⚠️ 접근 권한이 없습니다.\n본인이 담당하는 학급의 학생 결과만 확인할 수 있습니다.');
                        if (typeof window.showTestsOverview === 'function') {
                            window.showTestsOverview();
                        }
                        return;
                    }
                }
            } else {
                alert('검사 결과를 찾을 수 없습니다.');
                return;
            }
        } catch (error) {
            console.error('SCT 검사 데이터 로드 오류:', error);
            alert('검사 결과를 불러오는 중 오류가 발생했습니다.');
            return;
        }

        // 학생 정보 추출
        const studentInfo = test.student;
        
        // 🔄 새로운 보고서 시스템 우선 사용
        let aiResult = null;
        if (window.TeacherReportManager && typeof window.TeacherReportManager.loadAnalysisReport === 'function') {
            console.log(`📋 새로운 시스템으로 SCT 보고서 표시: ${testId}${forceReload ? ' (강제 리로드)' : ''}`);
            aiResult = await window.TeacherReportManager.loadAnalysisReport(testId, 'sct', studentInfo, forceReload);
        }
        
        // 기존 시스템으로 fallback (호환성)
        if (!aiResult && !forceReload) {
            console.log(`⚠️ 새로운 시스템에서 SCT 분석 없음, 기존 시스템으로 시도: ${testId}`);
            aiResult = await window.SCTModule.api.loadAIAnalysisResult(testId, 'sct', studentInfo);
        }

        if (!aiResult) {
            contentArea.innerHTML = `
                <div class="test-analysis-loading sct-loading">
                    <div class="loading-container">
                        <div class="loading-animation">
                            <div class="test-icon rotating">📋</div>
                            <h3>AI SCT 검사 분석 중...</h3>
                            <p>${test.student.name} 학생의 문장완성검사 결과를<br>전문적으로 분석하고 있습니다.</p>
                            <div class="loading-progress">
                                <div class="progress-bar">
                                    <div class="progress-fill animated"></div>
                                </div>
                                <div class="progress-percentage">0%</div>
                            </div>
                            <div class="loading-steps">
                                <div class="step completed fade-in-step">✓ SCT 응답 데이터 수집</div>
                                <div class="step active pulse-step">⏳ AI 심리 분석 진행</div>
                                <div class="step pending">⏳ 영역별 위험도 평가</div>
                                <div class="step pending">⏳ 지도방안 생성</div>
                                <div class="step pending">⏳ 분석 결과 저장</div>
                            </div>
                            <div class="loading-info pulse-info">
                                <p><i class='bx bx-info-circle spinning'></i> 더 정확한 분석을 위해 약 30-60초가 소요됩니다.</p>
                            </div>
                            <div class="loading-dots">
                                <span class="dot"></span>
                                <span class="dot"></span>
                                <span class="dot"></span>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // 🔧 SCT 로딩 화면 표시 후 스크롤 방지 및 위치 고정
            setTimeout(() => {
                // 스크롤 방지
                document.body.style.overflow = 'hidden';
                
                // 로딩 화면 위치 강제 고정 (뷰포트 전체 덮기)
                const loadingElement = document.querySelector('.test-analysis-loading');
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
                        margin: 0 !important;
                        padding: 0 !important;
                        transform: none !important;
                        inset: 0 !important;
                    `;
                    
                    // 로딩 컨테이너 중앙 정렬 강화
                    const container = loadingElement.querySelector('.loading-container');
                    if (container) {
                        container.style.cssText = `
                            position: absolute !important;
                            top: 50% !important;
                            left: 50% !important;
                            transform: translate(-50%, -50%) !important;
                            margin: 0 !important;
                            width: 90% !important;
                            max-width: 600px !important;
                        `;
                    }
                }
            }, 50);

            // 동적 애니메이션 효과 추가
            setTimeout(() => {
                const progressFill = document.querySelector('.progress-fill');
                const progressPercentage = document.querySelector('.progress-percentage');
                const steps = document.querySelectorAll('.loading-steps .step');

                if (progressFill && progressPercentage) {
                    let progress = 0;
                    const progressInterval = setInterval(() => {
                        progress += Math.random() * 4;
                        if (progress > 85) progress = 85;

                        progressFill.style.width = progress + '%';
                        progressPercentage.textContent = Math.round(progress) + '%';

                        // 단계별 활성화
                        if (progress > 20 && steps[2]) {
                            steps[1].classList.remove('active', 'pulse-step');
                            steps[1].classList.add('completed', 'fade-in-step');
                            steps[2].classList.remove('pending');
                            steps[2].classList.add('active', 'pulse-step');
                        }
                        if (progress > 45 && steps[3]) {
                            steps[2].classList.remove('active', 'pulse-step');
                            steps[2].classList.add('completed', 'fade-in-step');
                            steps[3].classList.remove('pending');
                            steps[3].classList.add('active', 'pulse-step');
                        }
                        if (progress > 70 && steps[4]) {
                            steps[3].classList.remove('active', 'pulse-step');
                            steps[3].classList.add('completed', 'fade-in-step');
                            steps[4].classList.remove('pending');
                            steps[4].classList.add('active', 'pulse-step');
                        }

                        if (progress >= 85) {
                            clearInterval(progressInterval);
                        }
                    }, 600);

                    // 컴포넌트가 제거될 때 interval 정리
                    const cleanup = () => clearInterval(progressInterval);
                    setTimeout(cleanup, 120000);
                }
            }, 500);

            aiResult = await window.SCTModule.analysis.performAdvancedSCTAnalysis(test);
            await window.SCTModule.api.saveAIAnalysisResult(testId, 'sct', aiResult, studentInfo);
        }

        window.SCTModule.state.selectedTest = test;

        const riskLevel = window.SCTModule.utils.getRiskLevelFromScore(aiResult.totalScore);
        const riskText = window.SCTModule.utils.getRiskLevelText(riskLevel);
        const riskColor = window.SCTModule.utils.getRiskLevelColor(riskLevel);
        const riskDescription = window.SCTModule.utils.getRiskLevelDescription(riskLevel);

        contentArea.innerHTML = `
        <div class="sct-result-report enhanced-ui" id="sct-printable-area">
            <!-- 화면 헤더 -->
            <div class="compact-report-header screen-only" style="background: linear-gradient(135deg, #5E35B1 0%, #7986CB 100%); padding: 6px 30px !important; min-height: auto !important; height: auto !important; border-radius: 12px 12px 0 0;">
                <div class="compact-header-content" style="display: flex; justify-content: space-between; align-items: center; gap: 20px; min-height: auto !important;">
                    <div class="header-left">
                        <button class="btn btn-back" onclick="window.SCTModule.ui.goBackToOverview()" style="padding: 6px 12px !important; font-size: 0.85rem !important; height: auto !important; min-height: auto !important;">
                            <i class='bx bx-arrow-back'></i> 목록으로
                        </button>
                    </div>
                    <div class="compact-header-center" style="text-align: center; flex: 1;">
                        <h1 class="compact-report-title" style="margin: 0; font-size: 1.5rem; font-weight: 700; color: white; line-height: 1.3; white-space: nowrap;">📋 SCT 생각탐험수첩 결과 보고서 (교사용)</h1>
                        <div class="compact-student-info" style="margin: 10px 0 0 0; font-size: 1.1rem; font-weight: 600;">
                            <span class="student-name" style="color: #FFFFFF !important; font-size: 1.1rem !important; font-weight: 600 !important; text-shadow: 0 1px 3px rgba(0,0,0,0.3) !important;">${test.student.grade}학년 ${test.student.class}반 ${test.student.number}번 ${test.student.name}</span>
                        </div>
                        <div class="compact-test-dates" style="margin: 10px 0 0 0; font-size: 0.9rem; color: #FFFFFF !important; display: flex; justify-content: center; gap: 15px;">
                            <span style="color: #FFFFFF !important;">검사일: ${window.SCTModule.utils.formatDateKorean(test.date)}</span>
                            <span style="color: #FFFFFF !important;">분석일: ${window.SCTModule.utils.formatDateKorean(aiResult.analysisDate)}</span>
                        </div>
                    </div>
                    <div class="header-right">
                        <button class="btn btn-secondary" onclick="printSCTTeacherReport()" style="padding: 6px 12px !important; font-size: 0.85rem !important; height: auto !important; min-height: auto !important;">
                            <i class='bx bx-printer'></i> 인쇄
                        </button>
                        <button class="btn btn-success" onclick="window.SCTModule.ui.downloadSCTResponses('${testId}')" style="padding: 6px 12px !important; font-size: 0.85rem !important; height: auto !important; min-height: auto !important;">
                            <i class='bx bx-download'></i> 응답 다운로드
                        </button>
                        <button class="btn btn-info" onclick="window.SCTModule.ui.regenerateSCTAnalysis('${testId}')" style="background: #E1BEE7; color: #4A148C; border: none; padding: 6px 12px !important; font-size: 0.85rem !important; height: auto !important; min-height: auto !important;">
                            <i class='bx bx-refresh'></i> 재분석
                        </button>
                    </div>
                </div>
            </div>

            <!-- 인쇄용 헤더 (화면에서는 숨김) -->
            <div class="print-only-header" style="display: none;">
                <div style="text-align: center; margin-bottom: 30px; padding: 20px; border-bottom: 2px solid #333;">
                    <h1 style="margin: 0 0 10px 0; font-size: 24px; color: #333;">📋 SCT 생각탐험수첩 결과 보고서 (교사용)</h1>
                    <div style="font-size: 18px; font-weight: 600; color: #666; margin-bottom: 10px;">
                        ${test.student.school || ''} ${test.student.grade}학년 ${test.student.class}반 ${test.student.number}번
                    </div>
                    <div style="font-size: 20px; font-weight: 700; color: #333; margin-bottom: 15px;">
                        ${test.student.name}
                    </div>
                    <div style="font-size: 14px; color: #888;">
                        <span style="margin-right: 20px;">검사일: ${window.SCTModule.utils.formatDateKorean(test.date)}</span>
                        <span>분석일: ${window.SCTModule.utils.formatDateKorean(aiResult.analysisDate)}</span>
                    </div>
                </div>
            </div>

            <!-- 마음 건강 평가 -->
            <div class="risk-assessment-section">
                <div class="section-header">
                    <h2>💖 마음 건강 평가 
                        <span class="score-tooltip" data-tooltip="📊 SCT 종합점수 계산방식

각 영역별 25% + AI 조정">
                            <i class='bx bx-help-circle' style='color: #666; font-size: 0.8em; cursor: help;'></i>
                        </span>
                    </h2>
                </div>
                <div class="risk-content">
                    <div class="risk-score-display">
                        <div class="score-circle" style="border-color: ${riskColor};">
                            <span class="score-number-large" style="color: ${riskColor};">${aiResult.totalScore}</span>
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
                            <div class="scale-item excellent">
                                <span class="scale-color" style="background: #8BC34A;"></span>
                                <span>매우 건강함 (9-10점): 모든 영역에서 건강한 적응</span>
                            </div>
                            <div class="scale-item good">
                                <span class="scale-color" style="background: #AED581;"></span>
                                <span>건강함 (7-8점): 대부분 영역에서 적절한 적응</span>
                            </div>
                            <div class="scale-item normal">
                                <span class="scale-color" style="background: #FFC107;"></span>
                                <span>성장중 (5-6점): 자연스러운 발달 과정</span>
                            </div>
                            <div class="scale-item attention">
                                <span class="scale-color" style="background: #FF9800;"></span>
                                <span>관심 필요 (3-4점): 세심한 관심과 지원이 필요</span>
                            </div>
                            <div class="scale-item risk">
                                <span class="scale-color" style="background: #F44336;"></span>
                                <span>집중 지원 (1-2점): 전문적인 집중 지원 필요</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- AI 종합 분석 -->
            <div class="comprehensive-analysis-section">
                <div class="section-header">
                    <h2>🔍 AI 종합 분석</h2>
                </div>
                <div class="analysis-content">
                    <div class="overall-assessment">
                        ${(() => {
                            const analysis = aiResult.overallAssessment || `이 학생의 전반적인 심리적 적응 수준은 ${aiResult.totalScore}/10점으로 ${riskText} 수준입니다. ${riskDescription}`;
                            // AI 분석이 대기 메시지인 경우 특별한 스타일 적용
                            if (analysis.includes('AI가') || analysis.includes('분석하고 있습니다')) {
                                return `
                                    <div style="text-align: center; padding: 20px; background: #f8f9ff; border-radius: 8px; border: 2px dashed #667eea;">
                                        <i class='bx bx-brain' style="font-size: 2rem; color: #667eea; margin-bottom: 10px;"></i>
                                        <p style="margin: 0; color: #667eea; font-weight: 600;">${analysis}</p>
                                    </div>
                                `;
                            } else {
                                return `<p>${analysis.replace(/\n/g, '<br>')}</p>`;
                            }
                        })()}
                    </div>
                </div>
            </div>

                <!-- 영역별 분석 -->
                <div class="domain-analysis-section">
                    <div class="section-header">
                        <h3>📊 영역별 상세 분석</h3>
                    </div>
                    <div class="domain-grid">
                        <div class="domain-card family-domain">
                            <div class="domain-header">
                                <h4>🏠 가족 관계</h4>
                                <span class="domain-score" style="background: ${window.SCTModule.utils.getRiskLevelColor(window.SCTModule.utils.getScoreLevel(aiResult.familyRelations.score))};">
                                    ${aiResult.familyRelations.score}/10
                                </span>
                            </div>
                            <div class="domain-content">
                                <p class="domain-analysis">${aiResult.familyRelations.analysis || '분석 중입니다...'}</p>
                                <div class="domain-recommendations">
                                    <strong>💡 지도 방안:</strong>
                                    <p>${aiResult.familyRelations.recommendations || '개별 관찰이 필요합니다.'}</p>
                                </div>
                            </div>
                        </div>

                        <div class="domain-card social-domain">
                            <div class="domain-header">
                                <h4>👥 사회 관계</h4>
                                <span class="domain-score" style="background: ${window.SCTModule.utils.getRiskLevelColor(window.SCTModule.utils.getScoreLevel(aiResult.socialRelations.score))};">
                                    ${aiResult.socialRelations.score}/10
                                </span>
                            </div>
                            <div class="domain-content">
                                <p class="domain-analysis">${aiResult.socialRelations.analysis || '분석 중입니다...'}</p>
                                <div class="domain-recommendations">
                                    <strong>💡 지도 방안:</strong>
                                    <p>${aiResult.socialRelations.recommendations || '관계 관찰이 필요합니다.'}</p>
                                </div>
                            </div>
                        </div>

                        <div class="domain-card school-domain">
                            <div class="domain-header">
                                <h4>🏫 학교 생활</h4>
                                <span class="domain-score" style="background: ${window.SCTModule.utils.getRiskLevelColor(window.SCTModule.utils.getScoreLevel(aiResult.schoolLife.score))};">
                                    ${aiResult.schoolLife.score}/10
                                </span>
                            </div>
                            <div class="domain-content">
                                <p class="domain-analysis">${aiResult.schoolLife.analysis || '분석 중입니다...'}</p>
                                <div class="domain-recommendations">
                                    <strong>💡 지도 방안:</strong>
                                    <p>${aiResult.schoolLife.recommendations || '학교 적응 지원이 필요합니다.'}</p>
                                </div>
                            </div>
                        </div>

                        <div class="domain-card self-domain">
                            <div class="domain-header">
                                <h4>🪞 자기 개념</h4>
                                <span class="domain-score" style="background: ${window.SCTModule.utils.getRiskLevelColor(window.SCTModule.utils.getScoreLevel(aiResult.selfConcept.score))};">
                                    ${aiResult.selfConcept.score}/10
                                </span>
                            </div>
                            <div class="domain-content">
                                <p class="domain-analysis">${aiResult.selfConcept.analysis || '분석 중입니다...'}</p>
                                <div class="domain-recommendations">
                                    <strong>💡 지도 방안:</strong>
                                    <p>${aiResult.selfConcept.recommendations || '자아 지원이 필요합니다.'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 주목할 반응들 -->
                <div class="notable-responses-section">
                    <div class="section-header">
                        <h3>📝 주목할 반응들</h3>
                    </div>
                    <div class="comprehensive-content">
                        <div class="response-highlights">
                            ${window.SCTModule.analysis.getNotableResponses(test.responses).map((responseData) => {
                                const priority = responseData.priority;
                                const priorityClass = priority === 'high' ? 'negative' : priority === 'medium' ? 'attention' : 'positive';
                                const priorityIcon = priority === 'high' ? '🚨' : priority === 'medium' ? '⚠️' : '💡';

                                return `
                                    <div class="response-highlight ${priorityClass}">
                                        <div class="response-question">${responseData.question}</div>
                                        <div class="response-answer">"${responseData.answer}"</div>
                                        <div class="response-reason">
                                            <strong>${responseData.reason}</strong>
                                        </div>
                                        <div class="sentiment-indicator ${priorityClass}">
                                            ${priorityIcon}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </div>

                <!-- 가정에서의 지원방안 -->
                <div class="home-support-section">
                    <div class="section-header">
                        <h3>🏡 가정에서의 지원방안</h3>
                        <span class="section-badge">학부모 상담용</span>
                    </div>
                    <div class="home-support-content">
                        <div class="support-intro">
                            <p>👨‍👩‍👧‍👦 학부모님께서 가정에서 실천하실 수 있는 구체적인 지원 방법들입니다.</p>
                        </div>
                        <div class="support-suggestions">
                            ${window.SCTModule.utils.formatHomeSupportSuggestions(aiResult.homeSupportSuggestions)}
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

             <!-- 목록으로 돌아가기 버튼 -->
            <div style="text-align: center; margin: 30px 0; padding: 20px;">
                <button class="btn btn-primary" onclick="goBackToTestsTab()" style="padding: 12px 30px; font-size: 1.1rem;">
                    <i class='bx bx-arrow-back'></i> 목록으로 돌아가기
                </button>
            </div>
        </div>
    `;
        
        // 🔧 SCT 분석 결과 렌더링 완료 후 스크롤 복원 및 정리
        setTimeout(() => {
            // 스크롤 복원
            document.body.style.overflow = 'auto';
            
            // 맨 위로 스크롤
            window.SCTModule.utils.scrollToTop();
            
            console.log('✅ SCT 분석 결과 렌더링 완료 및 스크롤 복원');
        }, 100);
    },

    downloadSCTResponses: function(testId) {
        const test = window.SCTModule.state.selectedTest;
        if (!test) {
            alert('검사 데이터를 찾을 수 없습니다.');
            return;
        }

        const responses = Object.values(test.responses);
        let content = `SCT 문장완성검사 응답\n`;
        content += `학생: ${test.student.name} (${test.student.grade}학년 ${test.student.class}반)\n`;
        content += `검사일: ${window.SCTModule.utils.formatDateKorean(test.date)}\n\n`;
        content += `=========================\n\n`;

        responses.forEach((response, index) => {
            content += `${index + 1}. ${response.question}\n`;
            content += `답변: ${response.answer}\n\n`;
        });

        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SCT응답_${test.student.name}_${test.student.grade}학년${test.student.class}반.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    regenerateSCTAnalysis: async function(testId) {
        // 새로운 시스템 우선 사용
        if (typeof regenerateSCTAnalysisNew === 'function') {
            return await regenerateSCTAnalysisNew(testId);
        }
        
        // 기존 시스템 fallback
        if (!confirm('📋 생각탐험수첩 분석을 새로 생성하시겠습니까?\n\n⚠️ 주의사항:\n- 기존 분석 결과가 완전히 삭제됩니다\n- 종합분석보고서도 함께 삭제됩니다\n- 새로운 AI 분석이 진행됩니다\n- 몇 분 정도 소요될 수 있습니다')) {
            return;
        }

        try {
            console.log(`🔄 SCT 재분석 시작: ${testId}`);

            // 1. 학생 정보 찾기 (종합보고서 삭제를 위해)
            let studentNumber = null;
            let studentInfo = null;
            if (typeof window.OverviewModule !== 'undefined' && window.OverviewModule.state) {
                const sctTest = window.OverviewModule.state.sctTests.find(t => t.id === testId);
                if (sctTest && sctTest.student && sctTest.student.number) {
                    studentNumber = sctTest.student.number;
                    studentInfo = sctTest.student; // 🔧 전체 학생 정보 보존
                    console.log(`📋 학생 정보 확인: ${studentNumber}번 (${studentInfo.school} ${studentInfo.grade}학년 ${studentInfo.class}반)`);
                }
            }

            // 2. 기존 SCT 분석 결과 삭제 (학교별 고유 식별자 포함)
            if (typeof window.deleteAIAnalysisResult === 'function') {
                console.log(`🗑️ 기존 SCT 분석 결과 삭제 중: ${testId}`);

                const deleteSuccess = await window.deleteAIAnalysisResult(testId, 'sct', studentInfo);
                if (deleteSuccess) {
                    console.log(`✅ 기존 SCT 분석 결과 삭제 완료: ${testId}`);
                } else {
                    console.warn(`⚠️ 기존 SCT 분석 결과 삭제 실패 (계속 진행): ${testId}`);
                }
            }

            // 3. 캐시에서도 삭제
            delete window.SCTModule.state.aiResults[`${testId}_sct`];
            if (typeof window.OverviewModule !== 'undefined' && window.OverviewModule.state) {
                delete window.OverviewModule.state.aiResults[`${testId}_sct`];
                console.log(`🗑️ SCT 분석 결과 캐시 삭제 완료: ${testId}`);
            }

            // 4. 종합분석보고서 삭제 (학교별 고유 식별자 포함)
            if (studentNumber && typeof window.deleteComprehensiveReport === 'function') {
                console.log(`🗑️ 종합분석보고서 삭제 중: 학생 ${studentNumber}번`);

                const comprehensiveDeleted = await window.deleteComprehensiveReport(studentNumber, studentInfo);
                if (comprehensiveDeleted) {
                    console.log(`✅ 종합분석보고서 삭제 완료: 학생 ${studentNumber}번`);

                    // 캐시에서도 제거
                    if (window.OverviewModule && window.OverviewModule.state) {
                        delete window.OverviewModule.state.aiResults[`${studentNumber}_comprehensive`];
                        console.log(`🗑️ 종합분석보고서 캐시 삭제 완료: 학생 ${studentNumber}번`);
                    }
                } else {
                    console.warn(`⚠️ 종합분석보고서 삭제 실패: 학생 ${studentNumber}번`);
                }
            }

            // 5. 재분석 수행 (showSCTDetail 함수가 자동으로 분석 수행)
            console.log(`🔄 SCT 재분석 실행: ${testId}`);
            await window.SCTModule.ui.showSCTDetail(testId);

            console.log(`✅ SCT 재분석 완료: ${testId}`);

            // 성공 메시지 (약간의 지연 후)
            setTimeout(() => {
                // 저장 상태 재확인
                if (typeof window.loadAIAnalysisResult === 'function') {
                    window.loadAIAnalysisResult(testId, 'sct').then(result => {
                        if (result) {
                            alert('✅ 생각탐험수첩 (SCT 검사) 재분석이 완료되었습니다!\n새로운 AI 분석 결과가 저장되었습니다.\n\n📋 종합분석보고서가 삭제되었으므로, 검사 현황에서 다시 생성해주세요.');
                        } else {
                            alert('⚠️ SCT 재분석은 완료되었지만 저장 상태를 확인할 수 없습니다.\n결과가 표시되지 않으면 페이지를 새로고침해주세요.');
                        }
                    }).catch(error => {
                        console.error('재분석 결과 확인 오류:', error);
                        alert('✅ 생각탐험수첩 (SCT 검사) 재분석이 완료되었습니다!\n(저장 상태 확인 중 오류 발생)\n\n📋 종합분석보고서가 삭제되었으므로, 검사 현황에서 다시 생성해주세요.');
                    });
                } else {
                    alert('✅ 생각탐험수첩 (SCT 검사) 재분석이 완료되었습니다!\n\n📋 종합분석보고서가 삭제되었으므로, 검사 현황에서 다시 생성해주세요.');
                }
            }, 2000);

        } catch (error) {
            console.error(`❌ SCT 재분석 오류: ${testId}`, error);
            alert(`❌ 재분석 중 오류가 발생했습니다.\n\n오류 내용: ${error.message}\n\n다시 시도해주세요.`);
        }
    },


    goBackToOverview: function() {
        if (typeof window.goBackToTestsTab === 'function') {
            window.goBackToTestsTab();
        } else if (typeof window.showTestsOverview === 'function') {
            window.showTestsOverview();
        } else {
            alert('검사 현황 화면으로 돌아갑니다.');
        }
    }
};

// 전역 함수로 노출 (이전 버전과의 호환성 유지)
window.showSCTDetail = window.SCTModule.ui.showSCTDetail;
window.downloadSCTResponses = window.SCTModule.ui.downloadSCTResponses;
window.regenerateSCTAnalysis = window.SCTModule.ui.regenerateSCTAnalysis;
window.triggerSCTAutoAnalysis = window.SCTModule.analysis.triggerSCTAutoAnalysis;
window.goBackToOverview = window.SCTModule.ui.goBackToOverview;
window.performAdvancedSCTAnalysis = window.SCTModule.analysis.performAdvancedSCTAnalysis;
window.processSCTBatchReports = window.SCTModule.analysis.processSCTBatchReports;

// 공통 함수들도 노출 (다른 파일에서 사용할 수 있도록)
window.getRiskLevelText = window.SCTModule.utils.getRiskLevelText;
window.getRiskLevelFromScore = window.SCTModule.utils.getRiskLevelFromScore;
window.getRiskLevelColor = window.SCTModule.utils.getRiskLevelColor;
window.getRiskLevelDescription = window.SCTModule.utils.getRiskLevelDescription;
window.callGeminiAPI = window.SCTModule.api.callGeminiAPI;
window.saveAIAnalysisResult = window.SCTModule.api.saveAIAnalysisResult;
window.loadAIAnalysisResult = window.SCTModule.api.loadAIAnalysisResult;
window.deleteAIAnalysisResult = window.SCTModule.api.deleteAIAnalysisResult;

// SCT에서 HTP 호출을 위한 함수
function showSCTDetailFromHTP(testId) {
    if (typeof window.SCTModule.ui.showSCTDetail === 'function') {
        window.SCTModule.ui.showSCTDetail(testId);
    } else {
        alert('SCT 상세 보기 기능을 사용할 수 없습니다.');
    }
}

window.showSCTDetailFromHTP = showSCTDetailFromHTP;

/**
 * SCT 교사용 보고서 인쇄 (성격검사와 동일한 방식)
 */
function printSCTTeacherReport() {
    window.printReportBySelector('.sct-result-report');
}

window.printSCTTeacherReport = printSCTTeacherReport;
