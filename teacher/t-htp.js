/**
 * 마음탐험대 - HTP 그림검사 전용 시스템
 * 파일: teacher/t-htp.js
 * 
 * 주요 기능:
 * - HTP AI 분석 시스템
 * - HTP 교사용 결과지 (전문 양식)
 * - 그림 모달 및 다운로드
 * - HTP 전용 기능들
 */

import { AppState } from '../app.js';

// Gemini API 설정 (HTP용) - 동적 설정 지원
let HTP_GEMINI_API_KEY = window.HTP_GEMINI_API_KEY || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
const HTP_GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

// API 키 유효성 검증
function validateAPIKey() {
    if (!HTP_GEMINI_API_KEY || HTP_GEMINI_API_KEY.trim() === '' || HTP_GEMINI_API_KEY === 'your-api-key-here') {
        console.error('❌ Gemini API 키가 설정되지 않았습니다!');
        console.error('현재 API 키:', HTP_GEMINI_API_KEY ? HTP_GEMINI_API_KEY.substring(0, 10) + '...' : '없음');
        return false;
    }

    if (!HTP_GEMINI_API_KEY.startsWith('AIza')) {
        console.error('❌ Gemini API 키 형식이 올바르지 않습니다!');
        console.error('API 키는 "AIza"로 시작해야 합니다. 현재:', HTP_GEMINI_API_KEY.substring(0, 10));
        return false;
    }

    console.log('✅ API 키 형식 검증 통과');
    return true;
}

// 페이지 로드 시 API 키 검증
document.addEventListener('DOMContentLoaded', function() {
    validateAPIKey();
});

/**
 * Gemini API 호출 함수 (토큰 수 증가) - 재시도 로직 포함
 */
async function callHTPGeminiAPI(prompt, maxTokens = 4000, drawingImages = [], retryCount = 0) {
    const maxRetries = 3; // 최대 재시도 횟수
    const baseDelay = 2000; // 기본 지연 시간 (2초)
    
    console.log('=== HTP Gemini API 호출 시작 ===');
    
    // 🆕 통일된 API 키 관리 함수 사용
    try {
        HTP_GEMINI_API_KEY = await window.getActiveApiKey();
        console.log('✅ 통일된 API 키 관리 시스템 사용 (HTP AI 분석):', HTP_GEMINI_API_KEY.substring(0, 10) + '...');
    } catch (error) {
        console.warn('API 키 조회 실패, 기본 키 사용:', error);
        HTP_GEMINI_API_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
    }
    
    console.log('API URL:', HTP_GEMINI_API_URL);
    console.log('API Key 존재:', !!HTP_GEMINI_API_KEY);
    console.log('사용 API Key:', HTP_GEMINI_API_KEY.substring(0, 10) + '...');
    console.log('프롬프트 길이:', prompt.length);
    console.log('전달된 그림 수:', drawingImages.length);

    try {
        // 요청 parts 구성
        const parts = [{ text: prompt }];

        // 그림 이미지들 추가
        drawingImages.forEach(image => {
            parts.push({
                inline_data: {
                    mime_type: "image/png",
                    data: image.data
                }
            });
            console.log(`${image.type} 그림 이미지 추가됨`);
        });

        const requestBody = {
            contents: [{
                parts: parts
            }],
            generationConfig: {
                maxOutputTokens: maxTokens,
                temperature: 0.7,
                thinkingConfig: { thinkingBudget: 0 }
            }
        };

        console.log('요청 parts 수:', parts.length);

        const response = await fetch(`${HTP_GEMINI_API_URL}?key=${HTP_GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        console.log('응답 상태:', response.status);
        console.log('응답 헤더:', [...response.headers.entries()]);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('API 에러 응답:', errorText);
            
            // 429 에러 (Too Many Requests)인 경우 관리자 API fallback 시도 후 재시도
            if (response.status === 429) {
                // 🆕 교사 API 한도 초과 시 관리자 API로 fallback 시도
                const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                if (currentUser.userType === 'teacher' && retryCount === 0) {
                    try {
                        console.log('🔄 교사 API 한도 초과 - 관리자 API로 fallback 시도 (t-htp)');
                        const adminApiKey = AppState?.apiKey || 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';
                        const adminResponse = await fetch(`${HTP_GEMINI_API_URL}?key=${adminApiKey}`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify(requestBody)
                        });
                        
                        if (adminResponse.ok) {
                            const adminData = await adminResponse.json();
                            if (adminData.candidates && adminData.candidates[0] && adminData.candidates[0].content && adminData.candidates[0].content.parts && adminData.candidates[0].content.parts[0]) {
                                console.log('✅ 관리자 API로 성공적으로 처리됨 (t-htp)');
                                return adminData.candidates[0].content.parts[0].text;
                            }
                        } else {
                            console.warn('⚠️ 관리자 API도 한도 초과 또는 오류:', adminResponse.status);
                        }
                    } catch (adminError) {
                        console.warn('⚠️ 관리자 API fallback 실패 (t-htp):', adminError.message);
                    }
                }
                
                if (retryCount < maxRetries) {
                    const delayTime = baseDelay * Math.pow(2, retryCount); // 지수적 백오프
                    console.log(`HTP API 요청 한도 초과. ${delayTime/1000}초 후 재시도... (${retryCount + 1}/${maxRetries})`);
                    await new Promise(resolve => setTimeout(resolve, delayTime));
                    return await callHTPGeminiAPI(prompt, maxTokens, drawingImages, retryCount + 1);
                }
            }
            
            throw new Error(`Gemini API Error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        console.log('API 응답 데이터:', JSON.stringify(data, null, 2));

        if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
            const resultText = data.candidates[0].content.parts[0].text;
            console.log('✅ API 호출 성공, 응답 길이:', resultText.length);
            return resultText;
        } else {
            console.error('❌ API 응답 구조가 예상과 다름:', data);
            return null;
        }
    } catch (error) {
        console.error('❌ Gemini API 호출 오류:', error);
        console.error('오류 스택:', error.stack);
        
        // 네트워크 오류나 기타 에러인 경우에도 재시도
        if (retryCount < maxRetries && !error.message.includes('Gemini API Error: 4')) {
            const delayTime = baseDelay * Math.pow(2, retryCount);
            console.log(`HTP 네트워크 오류 발생. ${delayTime/1000}초 후 재시도... (${retryCount + 1}/${maxRetries})`);
            await new Promise(resolve => setTimeout(resolve, delayTime));
            return await callHTPGeminiAPI(prompt, maxTokens, drawingImages, retryCount + 1);
        }
        
        return null;
    }
}

// =================================================================
// HTP 자동 AI 분석 시스템
// =================================================================

/**
 * HTP 검사 완료 시 자동 AI 분석 트리거
 */
async function triggerHTPAutoAnalysis(testId) {
    console.log(`HTP 자동 분석 시작: ${testId}`);

    try {
        const testRef = doc(window.db, "htp_tests", testId);
        const testSnap = await getDoc(testRef);

        if (!testSnap.exists()) {
            console.error(`HTP 검사 데이터 없음: ${testId}`);
            return false;
        }

        const testData = { id: testSnap.id, ...testSnap.data() };
        const analysisResult = await performAdvancedHTPAnalysis(testData);

        if (!analysisResult) {
            console.error(`HTP 분석 결과 생성 실패: ${testId}`);
            return false;
        }

        // 저장 시도 (여러 번 재시도)
        const maxRetries = 3;
        let saved = false;
        
        // 학생 정보 추출
        const studentInfo = testData.studentInfo;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            console.log(`HTP 분석 결과 저장 시도 ${attempt}/${maxRetries}: ${testId}`);

            if (typeof window.saveAIAnalysisResult === 'function') {
                saved = await window.saveAIAnalysisResult(testId, 'htp', analysisResult, studentInfo);

                if (saved) {
                    console.log(`✅ HTP 분석 결과 저장 성공 (${attempt}번째 시도): ${testId}`);

                    // 저장 성공 확인
                    const verification = await window.loadAIAnalysisResult(testId, 'htp', studentInfo);
                    if (verification) {
                        console.log(`✅ HTP 분석 결과 저장 검증 완료: ${testId}`);
                        return true;
                    } else {
                        console.warn(`⚠️ HTP 분석 결과 저장 검증 실패, 재시도: ${testId}`);
                        saved = false;
                    }
                } else {
                    console.warn(`⚠️ HTP 분석 결과 저장 실패 (${attempt}번째 시도): ${testId}`);
                }
            } else {
                console.error('saveAIAnalysisResult 함수를 찾을 수 없습니다.');
                return false;
            }

            // 재시도 전 잠시 대기
            if (!saved && attempt < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            }
        }

        if (!saved) {
            console.error(`❌ HTP 분석 결과 저장 최종 실패 (${maxRetries}번 시도): ${testId}`);
            return false;
        }

        return true;

    } catch (error) {
        console.error(`HTP 자동 분석 오류: ${testId}`, error);
        return false;
    }
}

// =================================================================
// HTP AI 분석 함수들
// =================================================================

/**
 * 고도화된 HTP 분석 수행 (저장용) - 질문/답변 데이터 포함
 */
async function performAdvancedHTPAnalysis(test) {
    const student = test.studentInfo;
    const grade = parseInt(student.grade);

    // 기본 위험도 계산
    const basicRisk = calculateBasicHTPRisk(test);
    console.log(`HTP 분석 - 학생: ${student.name}, 기본점수: ${basicRisk.score}점/${basicRisk.level}`);

    // HTP 분석 데이터 구조 정의 (기본값으로 초기화)
    const htpAnalysisData = {
        developmentalLevel: { score: basicRisk.score, analysis: '', recommendations: '' },
        emotionalExpression: { score: basicRisk.score, analysis: '', recommendations: '' },
        environmentalPerception: { score: basicRisk.score, analysis: '', recommendations: '' },
        selfProjection: { score: basicRisk.score, analysis: '', recommendations: '' },
        formalAnalysis: {
            house: { size: '', position: '', pressure: '', lineQuality: '', details: '' },
            tree: { size: '', position: '', pressure: '', lineQuality: '', details: '' },
            person: { size: '', position: '', pressure: '', lineQuality: '', details: '' }
        },
        contentAnalysis: {
            house: { roof: '', walls: '', doors: '', windows: '', chimney: '', other: '' },
            tree: { roots: '', trunk: '', branches: '', leaves: '', fruit: '', other: '' },
            person: { head: '', face: '', body: '', limbs: '', clothing: '', other: '' }
        },
        overallAssessment: '',
        homeSupport: [],
        homeSupportSuggestions: '',
        schoolSupportSuggestions: '',
        houseInterpretation: '', // 기본값 보장
        treeInterpretation: '', // 기본값 보장
        personInterpretation: '', // 기본값 보장
        totalScore: basicRisk.score,
        riskLevel: basicRisk.level,
        analysisDate: new Date().toISOString(),
        studentInfo: {
            name: student.name || '',
            grade: student.grade || '',
            class: student.class || '',
            number: student.number || 0
        },
        drawings: {
            house: test.houseDrawing || test.drawings?.house || '',
            tree: test.treeDrawing || test.drawings?.tree || '',
            person: test.personDrawing || test.drawings?.person || ''
        },
        responses: test.responses || test.answers || {}
    };

    // 질문과 답변 데이터 추출
    const questionsAndAnswers = extractQuestionsAndAnswers(test);

    // 질문/답변 데이터를 포함한 향상된 프롬프트
    const prompt = `
당신은 초등학교 ${grade}학년 ${student.name} 학생의 HTP(집-나무-사람) 그림검사를 분석하는 전문 아동심리상담사입니다.

학생 정보:
- 이름: ${student.name} (${student.grade}학년 ${student.class}반 ${student.number}번)
- 기존 분석: ${test.analysis || '기본 분석 없음'}

**학생의 그림에 대한 질문과 답변:**
${questionsAndAnswers}

위의 질문과 답변을 바탕으로 다음 형식으로 분석해주세요:

**1. 발달 수준 평가**
점수: [1-10점]
분석: 이 아동의 HTP 그림들(집, 나무, 사람)의 형식적 특징(크기, 위치, 비례, 선의 질감, 세부표현 등)과 답변을 종합하여 인지 발달 수준과 특성을 3~4문장으로 분석해주세요.
권장사항: 교사가 인지적 측면에서 관찰하고 지원할 방법을 제시해주세요.

**2. 정서 표현 분석**
점수: [1-10점]
분석: HTP 그림들의 표현 방식(선의 강도, 색채감, 전체적 분위기, 감정적 요소)과 답변을 종합하여 정서적 안정성과 감정 표현 특성을 3~4문장으로 분석해주세요.
권장사항: 교사가 정서적 측면에서 관찰하고 지원할 방법을 제시해주세요.

**3. 환경 인식**
점수: [1-10점]
분석: 집과 나무 그림의 환경적 요소(주변 배경, 공간 활용, 환경과의 관계)와 답변을 종합하여 가정환경과 사회적 관계 인식을 3~4문장으로 분석해주세요.
권장사항: 교사가 사회적 측면에서 관찰하고 지원할 방법을 제시해주세요.

**4. 자아상 투영**
점수: [1-10점]
분석: 사람 그림의 신체상 표현(신체 비례, 얼굴 표현, 자세, 옷차림 등)과 전체 그림들의 자아 투영적 요소, 답변을 종합하여 자아개념과 자존감 형성 상태를 3~4문장으로 분석해주세요.
권장사항: 교사가 자아개념 발달을 도울 방법을 제시해주세요.

**5. 그림별 해석**
집 그림: 형식적 특징(크기, 위치, 선의 질감, 압박감 등)과 내용적 요소(지붕, 벽, 문, 창문, 굴뚝, 기타 세부사항)를 종합하여 가정환경과 정서적 안정감, 소속감에 대해 답변을 근거로 3-5문장으로 구체적이고 전문적으로 분석해주세요.
나무 그림: 형식적 특징(크기, 위치, 선의 질감, 압박감 등)과 내용적 요소(뿌리, 줄기, 가지, 잎, 열매, 기타 세부사항)를 종합하여 성장욕구, 생명력, 환경적응력에 대해 답변을 근거로 3-5문장으로 구체적이고 전문적으로 분석해주세요.
사람 그림: 형식적 특징(크기, 위치, 선의 질감, 압박감 등)과 내용적 요소(머리, 얼굴, 몸통, 팔다리, 옷차림, 기타 세부사항)를 종합하여 자아상, 대인관계, 신체상에 대해 답변을 근거로 3-5문장으로 구체적이고 전문적으로 분석해주세요.

**6. 가정에서의 지원방안**
1. [HTP 심리분석 내용을 바탕으로 학부모가 가정에서 실천할 수 있는 구체적인 방법을 완전한 문장으로]
2. [HTP 심리분석 내용을 바탕으로 학부모가 가정에서 실천할 수 있는 구체적인 방법과 이유를 완전한 문장으로]

**7. 학교에서의 지원방안**
1. [교사가 학교에서 실천할 수 있는 구체적인 방법을 완전한 문장으로]
2. [교사가 학교에서 실천할 수 있는 구체적인 방법을 완전한 문장으로]

**8. 종합 의견**
${student.name} 학생의 전반적인 심리상태와 발달 수준을 그림과 답변을 종합하여 4-5문장으로 평가해주세요. 주요 강점, 관심이 필요한 영역, 교사가 특별히 주의깊게 관찰해야 할 포인트를 포함해서 작성해주세요.

점수 기준 (높을수록 좋음): 9-10점(매우 건강함), 7-8점(건강함), 5-6점(성장중), 3-4점(관심 필요), 1-2점(집중 지원)

**종합 심리 건강 점수**
위 4개 영역의 점수를 다음 공식에 따라 정확히 계산해주세요:

📊 **기본 계산 공식**: 
종합점수 = (발달수준점수 + 정서표현점수 + 환경인식점수 + 자아상점수) ÷ 4 (소수점 반올림)

📋 **학년별 발달특성 반영**:
- ${student.grade}학년은 ${parseInt(student.grade) <= 4 ? '저학년으로 그림을 통한 자연스러운 표현이 언어보다 정확할 수 있습니다' : '고학년으로 상징적 표현과 세부묘사 능력이 발달하여 더 복합적 해석이 가능합니다'}
- 연령별 그림 발달 단계와 인지능력을 고려한 해석이 중요합니다

📋 **점수 조정 규칙**:
- 4개 영역 평균이 기본 점수입니다
- 모든 영역이 7점 이상이면 +0.5점 (일관성 보너스)
- 3개 이상 영역이 3점 이하면 -0.5점 (위험 신호 반영)
- 학년별 그림 발달 수준을 고려한 추가 조정
- 최종 점수는 1-10점 범위 내에서 반올림

종합점수: [계산된 최종 점수 1개 숫자만]

모든 섹션 제목(**1. 발달 수준 평가**, **2. 정서 표현 분석** 등)을 정확히 사용하고, 모든 문장을 완성해서 작성해주세요.
`;
    try {
        console.log('=== HTP AI 분석 시작 ===');
        console.log('학생:', student.name);
        console.log('기본 점수:', basicRisk.score);
        console.log('질문/답변 데이터 포함됨:', !!questionsAndAnswers);
        console.log('프롬프트 전송 중...');

        // 그림 데이터 준비
        const drawingImages = [];
        if (test.drawings?.house || test.houseDrawing) {
            const houseImage = test.drawings?.house || test.houseDrawing;
            if (houseImage && houseImage.includes('data:image')) {
                drawingImages.push({
                    type: 'house',
                    data: houseImage.split(',')[1]
                });
            }
        }
        if (test.drawings?.tree || test.treeDrawing) {
            const treeImage = test.drawings?.tree || test.treeDrawing;
            if (treeImage && treeImage.includes('data:image')) {
                drawingImages.push({
                    type: 'tree', 
                    data: treeImage.split(',')[1]
                });
            }
        }
        if (test.drawings?.person || test.personDrawing) {
            const personImage = test.drawings?.person || test.personDrawing;
            if (personImage && personImage.includes('data:image')) {
                drawingImages.push({
                    type: 'person',
                    data: personImage.split(',')[1]
                });
            }
        }

        const aiAnalysis = await callHTPGeminiAPI(prompt, 4000, drawingImages);

        console.log('=== AI 분석 결과 확인 ===');
        console.log('AI 응답 존재:', !!aiAnalysis);
        console.log('AI 응답 타입:', typeof aiAnalysis);
        console.log('AI 응답 길이:', aiAnalysis?.length || 0);

        if (aiAnalysis && aiAnalysis.trim() && aiAnalysis.length > 100) {
            console.log('✅ 유효한 AI 분석 응답 받음');
            console.log('AI 응답 미리보기:', aiAnalysis.substring(0, 200) + '...');
            console.log('가정 지원방안 섹션 확인:', aiAnalysis.includes('가정에서의 지원방안') ? '있음' : '없음');
            console.log('학교 지원방안 섹션 확인:', aiAnalysis.includes('학교에서의 지원방안') ? '있음' : '없음');

            // AI 응답 전체 내용 디버깅
            console.log('=== AI 응답 전체 내용 ===');
            console.log(aiAnalysis);
            console.log('=== AI 응답 끝 ===');

            const parsedHTPAnalysis = parseHTPAnalysis(aiAnalysis, basicRisk);
            console.log('파싱 완료. 종합평가:', parsedHTPAnalysis.overallAssessment?.substring(0, 50));
            console.log('파싱된 가정 지원방안:', parsedHTPAnalysis.homeSupportSuggestions?.substring(0, 100));
            console.log('파싱된 학교 지원방안:', parsedHTPAnalysis.schoolSupportSuggestions?.substring(0, 100));

            htpAnalysisData.developmentalLevel = parsedHTPAnalysis.developmentalLevel || htpAnalysisData.developmentalLevel;
            htpAnalysisData.emotionalExpression = parsedHTPAnalysis.emotionalExpression || htpAnalysisData.emotionalExpression;
            htpAnalysisData.environmentalPerception = parsedHTPAnalysis.environmentalPerception || htpAnalysisData.environmentalPerception;
            htpAnalysisData.selfProjection = parsedHTPAnalysis.selfProjection || htpAnalysisData.selfProjection;
            htpAnalysisData.formalAnalysis = parsedHTPAnalysis.formalAnalysis || htpAnalysisData.formalAnalysis;
            htpAnalysisData.contentAnalysis = parsedHTPAnalysis.contentAnalysis || htpAnalysisData.contentAnalysis;
            htpAnalysisData.overallAssessment = parsedHTPAnalysis.overallAssessment || htpAnalysisData.overallAssessment;
            htpAnalysisData.homeSupportSuggestions = parsedHTPAnalysis.homeSupportSuggestions || htpAnalysisData.homeSupportSuggestions;
            htpAnalysisData.schoolSupportSuggestions = parsedHTPAnalysis.schoolSupportSuggestions || htpAnalysisData.schoolSupportSuggestions;
            htpAnalysisData.houseInterpretation = parsedHTPAnalysis.houseInterpretation || 'AI가 집 그림을 분석하고 있습니다.';
            htpAnalysisData.treeInterpretation = parsedHTPAnalysis.treeInterpretation || 'AI가 나무 그림을 분석하고 있습니다.';
            htpAnalysisData.personInterpretation = parsedHTPAnalysis.personInterpretation || 'AI가 사람 그림을 분석하고 있습니다.';
            htpAnalysisData.totalScore = parsedHTPAnalysis.totalScore || htpAnalysisData.totalScore;
            htpAnalysisData.riskLevel = parsedHTPAnalysis.riskLevel || htpAnalysisData.riskLevel;

            console.log(`✅ HTP AI 분석 성공 - 최종: ${htpAnalysisData.totalScore}점/${htpAnalysisData.riskLevel}`);
            console.log('종합평가 설정됨:', !!htpAnalysisData.overallAssessment);
            console.log('가정지원방안 설정됨:', !!htpAnalysisData.homeSupportSuggestions);
            console.log('학교지원방안 설정됨:', !!htpAnalysisData.schoolSupportSuggestions);
        } else {
            console.log('❌ AI 분석 응답이 없거나 너무 짧음');
            console.log('응답 내용:', aiAnalysis);

            htpAnalysisData.overallAssessment = `${student.name} 학생의 HTP 검사 결과를 AI가 분석하고 있습니다. 그림을 통해 드러나는 심리적 특성과 발달 상태를 종합적으로 평가하여 곧 상세한 분석 결과를 제공하겠습니다.`;
            htpAnalysisData.homeSupportSuggestions = `${student.name} 학생을 위한 가정에서의 구체적인 지원방안을 AI가 작성하고 있습니다. 학부모님이 실천할 수 있는 방법들을 곧 제시해드리겠습니다.`;
            htpAnalysisData.schoolSupportSuggestions = `${student.name} 학생을 위한 학교에서의 구체적인 지원방안을 AI가 작성하고 있습니다. 교사가 실천할 수 있는 방법들을 곧 제시해드리겠습니다.`;
        }

        return htpAnalysisData;

    } catch (error) {
        console.error('❌ HTP AI 분석 중 오류 발생:', error);
        console.error('오류 스택:', error.stack);

        htpAnalysisData.overallAssessment = `${student.name} 학생의 분석 중 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해주세요.`;
        htpAnalysisData.homeSupportSuggestions = 'AI 분석 서비스에 일시적인 문제가 발생했습니다. 잠시 후 재분석을 시도해주세요.';
        htpAnalysisData.schoolSupportSuggestions = 'AI 분석 서비스에 일시적인 문제가 발생했습니다. 잠시 후 재분석을 시도해주세요.';
        return htpAnalysisData;
    }
}

/**
 * 테스트 데이터에서 질문과 답변 추출
 */
function extractQuestionsAndAnswers(test) {
    let questionsAndAnswers = '';

    try {
        // 답변 데이터 확인
        if (test.answers || test.questionsAndAnswers) {
            const answersData = test.answers || test.questionsAndAnswers;

            // 각 그림 타입별로 질문/답변 추출
            ['house', 'tree', 'person'].forEach(type => {
                const typeLabel = type === 'house' ? '집' : type === 'tree' ? '나무' : '사람';

                if (answersData[type]) {
                    questionsAndAnswers += `\n**${typeLabel} 그림 관련 질문과 답변:**\n`;

                    Object.entries(answersData[type]).forEach(([index, data]) => {
                        if (typeof data === 'object' && data.question && data.answer) {
                            questionsAndAnswers += `Q: ${data.question}\nA: ${data.answer}\n\n`;
                        } else if (typeof data === 'string') {
                            questionsAndAnswers += `답변 ${parseInt(index) + 1}: ${data}\n`;
                        }
                    });
                }
            });
        }

        // responses 필드도 확인 (구버전 호환성)
        if (test.responses && questionsAndAnswers === '') {
            questionsAndAnswers += '\n**추가 응답 정보:**\n';
            Object.entries(test.responses).forEach(([key, value]) => {
                questionsAndAnswers += `${key}: ${value}\n`;
            });
        }

        // 질문/답변이 없으면 기본 메시지
        if (questionsAndAnswers.trim() === '') {
            questionsAndAnswers = '\n**질문과 답변:**\n학생의 구체적인 질문/답변 데이터가 저장되지 않았습니다. 그림의 시각적 특성을 중심으로 분석해주세요.\n';
        }

        console.log('추출된 질문/답변 데이터:', questionsAndAnswers);

    } catch (error) {
        console.error('질문/답변 추출 오류:', error);
        questionsAndAnswers = '\n**질문과 답변:**\n데이터 추출 중 오류가 발생했습니다. 그림의 시각적 특성을 중심으로 분석해주세요.\n';
    }

    return questionsAndAnswers;
}

// =================================================================
// HTP 기본 위험도 계산 함수들
// =================================================================

/**
 * HTP 기본 위험도 계산 (적절한 점수 체계)
 */
function calculateBasicHTPRisk(test) {
    if (!test || !test.analysis) return { level: 'excellent', score: 7, details: '분석 데이터 없음' };

    const analysisText = typeof test.analysis === 'string' ? test.analysis : JSON.stringify(test.analysis);
    const lowerText = analysisText.toLowerCase();

    let baseScore = 6; // 기본 점수
    let scoreAdjustment = 0;
    let detectedIndicators = [];

    // 부정적 지표 (점수 감소)
    const negativeIndicators = {
        severe: { indicators: ['심각한 우울', '자해', '폭력적', '해리'], weight: -3 },
        high: { indicators: ['우울', '불안', '위축', '공격적', '고립'], weight: -2 },
        medium: { indicators: ['스트레스', '긴장', '예민', '소극적', '위축적'], weight: -1 },
        mild: { indicators: ['조심스러운', '내성적', '수줍은'], weight: -0.5 }
    };

    // 긍정적 지표 (점수 증가)
    const positiveIndicators = {
        excellent: { indicators: ['창의적', '안정적', '균형잡힌', '건강한'], weight: 1.5 },
        good: { indicators: ['적절한', '발달적', '정상적'], weight: 1 }
    };

    // 부정적 지표 점수 계산
    Object.entries(negativeIndicators).forEach(([level, data]) => {
        data.indicators.forEach(indicator => {
            if (lowerText.includes(indicator)) {
                scoreAdjustment += data.weight;
                detectedIndicators.push({ indicator, level: 'negative' });
            }
        });
    });

    // 긍정적 지표 점수 계산
    Object.entries(positiveIndicators).forEach(([level, data]) => {
        data.indicators.forEach(indicator => {
            if (lowerText.includes(indicator)) {
                scoreAdjustment += data.weight;
                detectedIndicators.push({ indicator, level: 'positive' });
            }
        });
    });

    // 추가 분석 요소
    const drawingConcerns = ['비례 부족', '세부 생략', '압박감', '불안정'];
    drawingConcerns.forEach(concern => {
        if (lowerText.includes(concern)) scoreAdjustment -= 0.5;
    });

    const drawingStrengths = ['세밀한 표현', '창의적', '균형잡힌'];
    drawingStrengths.forEach(strength => {
        if (lowerText.includes(strength)) scoreAdjustment += 0.5;
    });

    // 최종 점수 계산 (공통 함수 사용)
    const totalScore = Math.max(1, Math.min(10, Math.round(baseScore + scoreAdjustment)));
    const riskLevel = typeof window.getRiskLevelFromScore === 'function' ? 
        window.getRiskLevelFromScore(totalScore) : 'normal';

    return {
        level: riskLevel,
        score: totalScore,
        details: detectedIndicators.length > 0 ? 
            `발견된 특성: ${detectedIndicators.map(i => i.indicator).join(', ')}` : 
            '정상 발달 범위',
        indicatorCount: detectedIndicators.length
    };
}

// =================================================================
// HTP AI 분석 결과 파싱 함수들 (개선된 버전)
// =================================================================

/**
 * AI 응답에서 프롬프트 관련 내용 제거
 */
function cleanAIResponse(text) {
    return text
        // 계산 공식 관련 제거
        .replace(/📊\s*\*\*계산\s*공식\*\*:[\s\S]*?(?=\n\n|\*\*|$)/gi, '')
        .replace(/📋\s*\*\*점수\s*조정\s*규칙\*\*:[\s\S]*?(?=\n\n|\*\*|$)/gi, '')
        .replace(/점수\s*기준\s*\(높을수록\s*좋음\):[\s\S]*?(?=\n\n|\*\*|$)/gi, '')
        // 프롬프트 지시문 제거
        .replace(/모든\s*섹션\s*제목.*?완성해서\s*작성해주세요\.?/gi, '')
        .replace(/위\s*4개\s*영역의?\s*점수를\s*다음\s*공식에\s*따라[\s\S]*?반올림\)/gi, '')
        // 기타 불필요한 프롬프트 잔재 제거
        .replace(/\[계산된\s*최종\s*점수\s*1개\s*숫자만\]/gi, '')
        .replace(/\[(.*?점.*?)\]/gi, '') // [X점] 형태 제거
        // 과도한 학생 이름 반복만 줄이기 (종합 의견은 유지)
        .replace(/(?!\*\*8\. 종합 의견\*\*[\s\S]*?)(\w+)\s*학생은\s+/g, function(match, name, offset, string) {
            // 종합 의견 섹션이 아닌 곳에서만 변경
            const beforeText = string.substring(0, offset);
            const isInSummarySection = /\*\*8\.\s*종합\s*의견\*\*/.test(beforeText.split(/\*\*\d+\./).pop());
            
            if (isInSummarySection) {
                return match; // 종합 의견에서는 원본 유지
            }
            
            // 다른 섹션에서는 자연스러운 표현으로 변경
            const alternatives = ['아이는 ', '이 학생은 ', '해당 아동은 ', ''];
            return alternatives[Math.floor(Math.random() * alternatives.length)];
        })
        // 연속된 공백이나 줄바꿈 정리
        .replace(/\n\s*\n\s*\n/g, '\n\n')
        .replace(/[^\S\r\n]+/g, ' ')
        .trim();
}

/**
 * HTP AI 분석 결과 파싱 (가정 지원방안 파싱 개선)
 */
function parseHTPAnalysis(analysisText, basicRisk) {
    // AI 응답 정리
    analysisText = cleanAIResponse(analysisText);
    const htpAnalysisResult = {
        developmentalLevel: { score: basicRisk.score, analysis: '', recommendations: '' },
        emotionalExpression: { score: basicRisk.score, analysis: '', recommendations: '' },
        environmentalPerception: { score: basicRisk.score, analysis: '', recommendations: '' },
        selfProjection: { score: basicRisk.score, analysis: '', recommendations: '' },
        formalAnalysis: {
            house: { size: '', position: '', pressure: '', lineQuality: '', details: '' },
            tree: { size: '', position: '', pressure: '', lineQuality: '', details: '' },
            person: { size: '', position: '', pressure: '', lineQuality: '', details: '' }
        },
        contentAnalysis: {
            house: { roof: '', walls: '', doors: '', windows: '', chimney: '', other: '' },
            tree: { roots: '', trunk: '', branches: '', leaves: '', fruit: '', other: '' },
            person: { head: '', face: '', body: '', limbs: '', clothing: '', other: '' }
        },
        overallAssessment: '',
        homeSupportSuggestions: '', // 새로 추가
        totalScore: basicRisk.score,
        riskLevel: basicRisk.level
    };

    try {
        const sections = [
            { key: 'developmentalLevel', pattern: /\*\*1\.\s*발달\s*수준\s*평가\*\*([\s\S]*?)(?=\*\*2\.|$)/i },
            { key: 'emotionalExpression', pattern: /\*\*2\.\s*정서\s*표현\s*분석\*\*([\s\S]*?)(?=\*\*3\.|$)/i },
            { key: 'environmentalPerception', pattern: /\*\*3\.\s*환경\s*인식\*\*([\s\S]*?)(?=\*\*4\.|$)/i },
            { key: 'selfProjection', pattern: /\*\*4\.\s*자아상\s*투영\*\*([\s\S]*?)(?=\*\*5\.|$)/i }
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
                        htpAnalysisResult[key].score = score;
                        totalScore += score;
                        validScores++;
                    }
                }

                const analysisMatch = sectionText.match(/분석:\s*(.*?)(?=권장사항:|$)/is);
                if (analysisMatch) {
                    let analysisContent = analysisMatch[1].trim()
                        .replace(/\*\*/g, '') // ** 제거
                        .replace(/\*/g, '') // * 제거
                        .replace(/[^\S\r\n]+/g, ' '); // 여러 공백을 하나로

                    // 의미있는 내용인지 확인 (최소 길이 체크)
                    if (analysisContent.length > 20) {
                        htpAnalysisResult[key].analysis = analysisContent;
                    }
                }

                const recommendationMatch = sectionText.match(/권장사항:\s*(.*?)$/is);
                if (recommendationMatch) {
                    let recommendationContent = recommendationMatch[1].trim()
                        .replace(/\*\*/g, '') // ** 제거
                        .replace(/\*/g, '') // * 제거
                        .replace(/[^\S\r\n]+/g, ' '); // 여러 공백을 하나로

                    if (recommendationContent.length > 15) {
                        htpAnalysisResult[key].recommendations = recommendationContent;
                    }
                }
            }
        });

        // AI가 제시한 종합점수 우선 사용
        console.log('=== HTP AI 응답 전체 확인 ===');
        console.log('AI 응답 길이:', analysisText.length);
        console.log('종합 심리 건강 점수 섹션 포함 여부:', analysisText.includes('종합 심리 건강 점수'));

        // 더 유연한 패턴들로 시도 (AI 응답 형식에 맞게 개선)
        const patterns = [
            // 기존 패턴들 (별표로 감싸진 제목)
            /\*\*[^*]*종합[^*]*심리[^*]*건강[^*]*점수[^*]*\*\*([\s\S]*?)(?=\*\*|$)/i,
            /\*\*\s*종합[^*]*점수[^*]*\*\*([\s\S]*?)(?=\*\*|$)/i,
            /종합[^*\n]*심리[^*\n]*건강[^*\n]*점수[^*\n]*\*\*([\s\S]*?)(?=\*\*|$)/i,
            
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
                console.log('HTP 매칭된 패턴:', pattern);
                // 마지막 3개 패턴은 직접 점수를 추출하는 패턴
                if (patterns.indexOf(pattern) >= 3) {
                    directScoreMatch = match;
                    console.log('HTP 직접 점수 추출:', match[1]);
                } else {
                    comprehensiveScoreMatch = match;
                }
                break;
            }
        }

        // AI 응답 전체에서 "종합" 포함 부분들 모두 확인
        console.log('=== HTP AI 응답에서 "종합" 포함 부분들 ===');
        const allComprehensiveMatches = analysisText.match(/[^\n]*종합[^\n]*/gi);
        if (allComprehensiveMatches) {
            allComprehensiveMatches.forEach((match, index) => {
                console.log(`HTP 종합 관련 ${index + 1}:`, match);
            });
        }

        console.log('HTP 종합점수 섹션 매칭:', !!comprehensiveScoreMatch);
        console.log('HTP 직접 점수 매칭:', !!directScoreMatch);

        // 직접 점수를 추출한 경우 우선 처리
        if (directScoreMatch) {
            const comprehensiveScore = parseInt(directScoreMatch[1]);
            console.log('HTP 직접 추출된 종합점수:', comprehensiveScore);
            if (comprehensiveScore >= 1 && comprehensiveScore <= 10) {
                htpAnalysisResult.totalScore = comprehensiveScore;
                htpAnalysisResult.riskLevel = typeof window.getRiskLevelFromScore === 'function' ? 
                    window.getRiskLevelFromScore(comprehensiveScore) : 'normal';
                console.log('✅ HTP finalScore 설정 완료:', comprehensiveScore, '(직접 추출된 AI 종합점수)');
            } else {
                console.log('❌ HTP 직접 추출 점수가 범위를 벗어남:', comprehensiveScore);
            }
        } else if (comprehensiveScoreMatch) {
            const scoreSection = comprehensiveScoreMatch[1];
            console.log('=== HTP AI가 생성한 종합점수 섹션 내용 ===');
            console.log(scoreSection);
            console.log('=== HTP 종합점수 섹션 내용 끝 ===');

            const finalScoreMatch = scoreSection.match(/종합점수:\s*(\d+)/i);
            console.log('HTP 종합점수 숫자 매칭:', !!finalScoreMatch);

            if (finalScoreMatch) {
                const comprehensiveScore = parseInt(finalScoreMatch[1]);
                console.log('HTP 추출된 종합점수:', comprehensiveScore);
                console.log('HTP 점수 범위 체크 (1-10):', comprehensiveScore >= 1 && comprehensiveScore <= 10);
                if (comprehensiveScore >= 1 && comprehensiveScore <= 10) {
                    htpAnalysisResult.totalScore = comprehensiveScore;
                    htpAnalysisResult.riskLevel = typeof window.getRiskLevelFromScore === 'function' ? 
                        window.getRiskLevelFromScore(comprehensiveScore) : 'normal';
                    console.log('✅ HTP finalScore 설정 완료:', comprehensiveScore, 'AI 종합점수');
                } else {
                    console.log('❌ HTP 점수가 범위를 벗어남:', comprehensiveScore);
                }
            } else {
                // 다른 패턴들도 시도해보기
                console.log('=== HTP 다른 점수 패턴 찾기 시도 ===');
                const alternativePatterns = [
                    /^\s*(\d+)\s*$/,
                    /(\d+)점/,
                    /(\d+)\/10/,
                    /점수[:\s]*(\d+)/i,
                    /평가[:\s]*(\d+)/i
                ];

                for (const pattern of alternativePatterns) {
                    const match = scoreSection.match(pattern);
                    if (match) {
                        console.log('HTP 발견된 패턴:', pattern, '→ 점수:', match[1]);
                        const score = parseInt(match[1]);
                        if (score >= 1 && score <= 10) {
                            htpAnalysisResult.totalScore = score;
                            htpAnalysisResult.riskLevel = typeof window.getRiskLevelFromScore === 'function' ? 
                                window.getRiskLevelFromScore(score) : 'normal';
                            console.log('✅ HTP finalScore 설정 완료:', score, 'AI 종합점수');
                            break;
                        }
                    }
                }
            }
        }

        // 최종 점수 확인
        console.log('✅ HTP 최종점수:', htpAnalysisResult.totalScore, `(${htpAnalysisResult.riskLevel})`);

        // 종합점수가 없으면 영역별 평균 사용 (백업)
        if (!htpAnalysisResult.totalScore && validScores > 0) {
            htpAnalysisResult.totalScore = Math.round(totalScore / validScores);
            htpAnalysisResult.riskLevel = typeof window.getRiskLevelFromScore === 'function' ? 
                window.getRiskLevelFromScore(htpAnalysisResult.totalScore) : 'normal';
            console.log('⚠️ HTP 영역별 평균점수 사용:', htpAnalysisResult.totalScore);
        }

        // 그림별 해석 파싱 (5번) - 개선된 버전
        const drawingMatch = analysisText.match(/\*\*5\.\s*그림별\s*해석\*\*([\s\S]*?)(?=\*\*6\.|$)/i);
        if (drawingMatch) {
            const drawingText = drawingMatch[1];
            console.log('=== 그림별 해석 파싱 시작 ===');
            console.log('원본 텍스트:', drawingText);

            // 더 견고한 패턴으로 각 그림별 해석 추출
            const houseMatch = drawingText.match(/집\s*그림:\s*([\s\S]*?)(?=나무\s*그림:|$)/i);
            const treeMatch = drawingText.match(/나무\s*그림:\s*([\s\S]*?)(?=사람\s*그림:|$)/i);
            const personMatch = drawingText.match(/사람\s*그림:\s*([\s\S]*?)$/i);

            // 집 그림 해석 처리
            if (houseMatch && houseMatch[1] && houseMatch[1].trim()) {
                let houseInterpretation = houseMatch[1].trim()
                    .replace(/\*\*/g, '')  // ** 제거
                    .replace(/\*/g, '')    // * 제거
                    .replace(/[^\S\r\n]+/g, ' ')  // 여러 공백을 하나로
                    .trim();
                
                if (houseInterpretation.length > 20) {
                    htpAnalysisResult.houseInterpretation = houseInterpretation;
                    console.log('✅ 집 그림 해석 성공:', houseInterpretation.substring(0, 50) + '...');
                } else {
                    htpAnalysisResult.houseInterpretation = 'AI가 집 그림을 분석하고 있습니다.';
                    console.log('⚠️ 집 그림 해석이 너무 짧음:', houseInterpretation);
                }
            } else {
                htpAnalysisResult.houseInterpretation = 'AI가 집 그림을 분석하고 있습니다.';
                console.log('❌ 집 그림 해석 매칭 실패');
            }

            // 나무 그림 해석 처리
            if (treeMatch && treeMatch[1] && treeMatch[1].trim()) {
                let treeInterpretation = treeMatch[1].trim()
                    .replace(/\*\*/g, '')  // ** 제거
                    .replace(/\*/g, '')    // * 제거
                    .replace(/[^\S\r\n]+/g, ' ')  // 여러 공백을 하나로
                    .trim();
                
                if (treeInterpretation.length > 20) {
                    htpAnalysisResult.treeInterpretation = treeInterpretation;
                    console.log('✅ 나무 그림 해석 성공:', treeInterpretation.substring(0, 50) + '...');
                } else {
                    htpAnalysisResult.treeInterpretation = 'AI가 나무 그림을 분석하고 있습니다.';
                    console.log('⚠️ 나무 그림 해석이 너무 짧음:', treeInterpretation);
                }
            } else {
                htpAnalysisResult.treeInterpretation = 'AI가 나무 그림을 분석하고 있습니다.';
                console.log('❌ 나무 그림 해석 매칭 실패');
            }

            // 사람 그림 해석 처리
            if (personMatch && personMatch[1] && personMatch[1].trim()) {
                let personInterpretation = personMatch[1].trim()
                    .replace(/\*\*/g, '')  // ** 제거
                    .replace(/\*/g, '')    // * 제거
                    .replace(/[^\S\r\n]+/g, ' ')  // 여러 공백을 하나로
                    .trim();
                
                if (personInterpretation.length > 20) {
                    htpAnalysisResult.personInterpretation = personInterpretation;
                    console.log('✅ 사람 그림 해석 성공:', personInterpretation.substring(0, 50) + '...');
                } else {
                    htpAnalysisResult.personInterpretation = 'AI가 사람 그림을 분석하고 있습니다.';
                    console.log('⚠️ 사람 그림 해석이 너무 짧음:', personInterpretation);
                }
            } else {
                htpAnalysisResult.personInterpretation = 'AI가 사람 그림을 분석하고 있습니다.';
                console.log('❌ 사람 그림 해석 매칭 실패');
            }

            console.log('=== 그림별 해석 파싱 완료 ===');
        } else {
            console.log('❌ 그림별 해석 섹션을 찾을 수 없음');
            htpAnalysisResult.houseInterpretation = 'AI가 집 그림을 분석하고 있습니다.';
            htpAnalysisResult.treeInterpretation = 'AI가 나무 그림을 분석하고 있습니다.';
            htpAnalysisResult.personInterpretation = 'AI가 사람 그림을 분석하고 있습니다.';
        }

        // 가정 지원방안 추출 (6번으로 변경)
        console.log('=== 가정 지원방안 파싱 시작 ===');
        const homeSupportMatch = analysisText.match(/\*\*6\.\s*가정에서의\s*지원방안\*\*([\s\S]*?)(?=\*\*7\.|$)/i);

        if (homeSupportMatch && homeSupportMatch[1].trim()) {
            let supportText = homeSupportMatch[1].trim();
            console.log('원본 가정 지원방안 텍스트:', supportText);

            supportText = supportText
                .replace(/\*\*/g, '')
                .replace(/\*/g, '')
                .replace(/#{1,6}\s*/g, '')
                .replace(/다음과 같이.*?제시하세요[:.]/gi, '')
                .replace(/다음과 같은.*?제시해주세요[:.]/gi, '')
                .replace(/구체적인.*?제시해주세요[:.]/gi, '')
                .replace(/예시 형태[:.]/gi, '')
                .trim();

            console.log('정리된 텍스트:', supportText);

            const lines = supportText.split('\n').filter(line => line.trim());
            const supportItems = [];

            lines.forEach(line => {
                const trimmed = line.trim();
                const patterns = [
                    /^(\d+)\.\s*(.+)$/,
                    /^(\d+)\)\s*(.+)$/,
                    /^(\d+):\s*(.+)$/,
                    /^(\d+)-\s*(.+)$/,
                    /^[•◦▪▫]\s*(.+)$/,
                    /^[-*]\s*(.+)$/
                ];

                let matched = false;
                patterns.forEach(pattern => {
                    if (!matched) {
                        const patternMatch = trimmed.match(pattern);
                        if (patternMatch) {
                            const content = patternMatch[2] || patternMatch[1];
                            if (content && content.trim().length > 10) {
                                supportItems.push(content.trim());
                                matched = true;
                                console.log(`가정 지원방안 추가: ${content.trim()}`);
                            }
                        }
                    }
                });

                if (!matched && trimmed.length > 20) {
                    const hasActionWord = ['해주세요', '도와주세요', '격려', '지원', '관심', '대화'].some(word => trimmed.includes(word));
                    if (hasActionWord && !trimmed.includes('예시') && !trimmed.includes('형태')) {
                        supportItems.push(trimmed);
                        console.log(`패턴 없는 가정 지원방안 추가: ${trimmed}`);
                    }
                }
            });

            if (supportItems.length > 0) {
                htpAnalysisResult.homeSupportSuggestions = supportItems
                    .map((item) => item)
                    .join('\n');
                console.log('✅ 가정 지원방안 파싱 성공:', htpAnalysisResult.homeSupportSuggestions);
            } else {
                console.log('❌ 번호가 있는 지원방안을 찾을 수 없음');
                if (supportText.length > 30 && supportText.includes('해주세요')) {
                    htpAnalysisResult.homeSupportSuggestions = supportText;
                    console.log('✅ 원본 텍스트 직접 사용');
                } else {
                    htpAnalysisResult.homeSupportSuggestions = 'AI가 가정 지원방안을 분석하고 있습니다.';
                    console.log('❌ 대기 메시지 사용');
                }
            }
        } else {
            console.log('❌ 가정 지원방안 섹션을 찾을 수 없음');
            htpAnalysisResult.homeSupportSuggestions = 'AI가 가정 지원방안을 분석하고 있습니다.';
        }

        // 학교 지원방안 추출 (7번 - 새로 추가)
        console.log('=== 학교 지원방안 파싱 시작 ===');
        const schoolSupportMatch = analysisText.match(/\*\*7\.\s*학교에서의\s*지원방안\*\*([\s\S]*?)(?=\*\*8\.|$)/i);

        if (schoolSupportMatch && schoolSupportMatch[1].trim()) {
            let schoolSupportText = schoolSupportMatch[1].trim();
            console.log('원본 학교 지원방안 텍스트:', schoolSupportText);

            schoolSupportText = schoolSupportText
                .replace(/\*\*/g, '')
                .replace(/\*/g, '')
                .replace(/#{1,6}\s*/g, '')
                .replace(/다음과 같이.*?제시하세요[:.]/gi, '')
                .replace(/다음과 같은.*?제시해주세요[:.]/gi, '')
                .replace(/구체적인.*?제시해주세요[:.]/gi, '')
                .replace(/예시 형태[:.]/gi, '')
                .trim();

            console.log('정리된 학교 지원방안 텍스트:', schoolSupportText);

            const schoolLines = schoolSupportText.split('\n').filter(line => line.trim());
            const schoolSupportItems = [];

            schoolLines.forEach(line => {
                const trimmed = line.trim();
                const patterns = [
                    /^(\d+)\.\s*(.+)$/,
                    /^(\d+)\)\s*(.+)$/,
                    /^(\d+):\s*(.+)$/,
                    /^(\d+)-\s*(.+)$/,
                    /^[•◦▪▫]\s*(.+)$/,
                    /^[-*]\s*(.+)$/
                ];

                let matched = false;
                patterns.forEach(pattern => {
                    if (!matched) {
                        const patternMatch = trimmed.match(pattern);
                        if (patternMatch) {
                            const content = patternMatch[2] || patternMatch[1];
                            if (content && content.trim().length > 10) {
                                schoolSupportItems.push(content.trim());
                                matched = true;
                                console.log(`학교 지원방안 추가: ${content.trim()}`);
                            }
                        }
                    }
                });

                if (!matched && trimmed.length > 20) {
                    const hasActionWord = ['관찰', '지원', '격려', '도움', '지도', '상담'].some(word => trimmed.includes(word));
                    if (hasActionWord && !trimmed.includes('예시') && !trimmed.includes('형태')) {
                        schoolSupportItems.push(trimmed);
                        console.log(`패턴 없는 학교 지원방안 추가: ${trimmed}`);
                    }
                }
            });

            if (schoolSupportItems.length > 0) {
                htpAnalysisResult.schoolSupportSuggestions = schoolSupportItems
                    .map((item) => item)
                    .join('\n');
                console.log('✅ 학교 지원방안 파싱 성공:', htpAnalysisResult.schoolSupportSuggestions);
            } else {
                console.log('❌ 번호가 있는 학교 지원방안을 찾을 수 없음');
                if (schoolSupportText.length > 30 && (schoolSupportText.includes('관찰') || schoolSupportText.includes('지원'))) {
                    htpAnalysisResult.schoolSupportSuggestions = schoolSupportText;
                    console.log('✅ 원본 학교 지원방안 텍스트 직접 사용');
                } else {
                    htpAnalysisResult.schoolSupportSuggestions = 'AI가 학교에서의 지원방안을 분석하고 있습니다.';
                    console.log('❌ 학교 지원방안 대기 메시지 사용');
                }
            }
        } else {
            console.log('❌ 학교 지원방안 섹션을 찾을 수 없음');
            htpAnalysisResult.schoolSupportSuggestions = 'AI가 학교에서의 지원방안을 분석하고 있습니다.';
        }

        // 종합 의견 추출 (여러 패턴으로 시도)
        console.log('=== 종합 의견 추출 시작 ===');
        console.log('분석 텍스트 전체 길이:', analysisText.length);
        console.log('분석 텍스트 미리보기:', analysisText.substring(0, 300));

        let overallText = '';

        // 패턴 1: **8. 종합 의견**
        let overallMatch = analysisText.match(/\*\*8?\.\s*종합\s*의견:?\*\*([\s\S]*?)$/i);
        console.log('패턴 1 (8. 종합 의견) 매칭:', !!overallMatch);

        // 패턴 2: **종합 의견** (번호 없이)
        if (!overallMatch) {
            overallMatch = analysisText.match(/\*\*종합\s*의견:?\*\*([\s\S]*?)$/i);
            console.log('패턴 2 (종합 의견) 매칭:', !!overallMatch);
        }

        // 패턴 3: **종합 분석** 또는 **종합 평가**
        if (!overallMatch) {
            overallMatch = analysisText.match(/\*\*(?:종합\s*(?:분석|평가)|전체적?인?\s*평가):?\*\*([\s\S]*?)$/i);
            console.log('패턴 3 (종합 분석/평가) 매칭:', !!overallMatch);
        }

        // 패턴 4: 마지막 섹션이 종합 의견일 가능성이 높으므로 전체 텍스트의 마지막 부분 확인
        if (!overallMatch && analysisText.length > 500) {
            const lastPart = analysisText.substring(analysisText.length - 500);
            console.log('마지막 500자 확인:', lastPart);

            // 마지막 문단이 종합적인 내용인지 확인
            const comprehensiveKeywords = ['전반적으로', '종합적으로', '전체적으로', '학생은', '보입니다', '나타냅니다'];
            const hasComprehensiveKeywords = comprehensiveKeywords.some(keyword => lastPart.includes(keyword));

            if (hasComprehensiveKeywords) {
                overallMatch = [null, lastPart];
                console.log('패턴 4 (마지막 문단) 사용');
            }
        }

        if (overallMatch && overallMatch[1] && overallMatch[1].trim()) {
            overallText = overallMatch[1].trim()
                .replace(/\*\*/g, '') // ** 제거
                .replace(/\*/g, '') // * 제거
                .replace(/#{1,6}\s*/g, '') // # 제거
                .replace(/\[.*?\]/g, '') // [괄호 안의 지침] 제거
                .replace(/[^\S\r\n]+/g, ' ') // 여러 공백을 하나로
                .trim();

            console.log('추출된 종합 의견 원본:', overallText);

            // 의미있는 분석인지 확인 (조건 완화)
            const excludePhrases = [
                'AI가 종합 분석을 진행하고 있습니다',
                '분석을 진행하고 있습니다',
                '곧 결과를 제공하겠습니다',
                '잠시만 기다려주세요'
            ];

            const hasExcludePhrase = excludePhrases.some(phrase => overallText.includes(phrase));

            if (overallText.length > 30 && !hasExcludePhrase) { // 길이 조건 완화: 50 -> 30
                // 끊어진 문장 완성 처리
                if (!overallText.endsWith('.') && !overallText.endsWith('다') && !overallText.endsWith('요')) {
                    // 일반적인 문장 완성 패턴들
                    if (overallText.endsWith('보이고 있어')) {
                        overallText += ' 지속적인 관찰과 지원이 도움이 될 것입니다.';
                    } else if (overallText.endsWith('나타내고 있어')) {
                        overallText += ' 앞으로의 성장이 기대됩니다.';
                    } else if (overallText.endsWith('중요합니다') || overallText.endsWith('필요합니다')) {
                        overallText += '.';
                    } else if (overallText.endsWith('학생')) {
                        overallText += '입니다.';
                    } else {
                        overallText += '.';
                    }
                }
                htpAnalysisResult.overallAssessment = overallText;
                console.log('✅ 종합 의견 추출 성공:', overallText.substring(0, 100));
            } else {
                console.log('❌ 종합 의견이 너무 짧거나 제외 문구 포함:', overallText);
                htpAnalysisResult.overallAssessment = 'AI가 종합 분석을 진행하고 있습니다. 곧 결과를 제공하겠습니다.';
            }
        } else {
            console.log('❌ 모든 패턴에서 종합 의견을 찾을 수 없음');

            // 백업 방법: 전체 텍스트에서 학생 관련 종합적인 문장 찾기
            const sentences = analysisText.split(/[.!?]\s+/);
            const comprehensiveSentences = sentences.filter(sentence => {
                const s = sentence.trim();
                return s.length > 50 && 
                       (s.includes('전반적으로') || s.includes('종합적으로') || s.includes('학생은') || s.includes('보입니다')) &&
                       !s.includes('점수:') && !s.includes('분석:') && !s.includes('권장사항:');
            });

            if (comprehensiveSentences.length > 0) {
                overallText = comprehensiveSentences[comprehensiveSentences.length - 1].trim() + '.';
                htpAnalysisResult.overallAssessment = overallText;
                console.log('✅ 백업 방법으로 종합 의견 추출:', overallText.substring(0, 100));
            } else {
                htpAnalysisResult.overallAssessment = 'AI가 종합 분석을 진행하고 있습니다. 곧 결과를 제공하겠습니다.';
                console.log('❌ 백업 방법도 실패, 대기 메시지 사용');
            }
        }

    } catch (error) {
        console.error('HTP 파싱 오류:', error);
        htpAnalysisResult.overallAssessment = 'AI가 종합 분석을 진행하고 있습니다. 곧 결과를 제공하겠습니다.';
        htpAnalysisResult.homeSupportSuggestions = 'AI가 가정 지원방안을 분석하고 있습니다.';
    }

    console.log('=== HTP 파싱 완료 - 최종 결과 확인 ===');
    console.log('총 점수:', htpAnalysisResult.totalScore);
    console.log('위험도:', htpAnalysisResult.riskLevel);
    console.log('종합 평가 있음:', !!htpAnalysisResult.overallAssessment);
    console.log('가정 지원방안 있음:', !!htpAnalysisResult.homeSupportSuggestions);
    console.log('가정 지원방안 내용:', htpAnalysisResult.homeSupportSuggestions);

    return htpAnalysisResult;
}

// =================================================================
// HTP 상세 화면 및 UI 함수들
// =================================================================

/**
 * HTP 상세 결과 표시 (새로운 교사용 전문 보고서)
 */
async function showHTPDetail(testId) {
    const contentArea = document.getElementById('tab-content');
    // #tab-content는 React 공유 루트다. 이 함수가 직접 innerHTML로 로딩/에러 화면을
    // 그리므로 캐시된 루트를 무효화한다(5b10c05 참고).
    window.invalidateSharedRoot?.(contentArea);

    // 페이지 맨 위로 스크롤
    if (typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'auto' });
    }

    const test = typeof window.OverviewModule !== 'undefined' ? 
        window.OverviewModule.state.htpTests.find(t => t.id === testId) : null;

    if (!test) {
        alert('검사 결과를 찾을 수 없습니다.');
        if (typeof window.showTestsOverview === 'function') {
            window.showTestsOverview();
        }
        return;
    }

    // 🔒 교사 권한 검증: 현재 교사가 해당 학생의 검사 결과를 볼 권한이 있는지 확인
    const currentTeacher = window.TeacherDashboard?.teacherInfo || AppState?.currentUser;
    if (currentTeacher && !window.TeacherDashboard?.isAdminMode) {
        const testStudent = test.studentInfo;
        if (testStudent.school !== currentTeacher.school ||
            testStudent.grade != currentTeacher.grade ||
            testStudent.class != currentTeacher.class) {
            
            console.error('⚠️ 권한 없음: 다른 학교/학년/반 학생의 HTP 결과 접근 시도');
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

    // 기존 AI 분석 결과 확인
    let aiResult = null;
    
    // 학생 정보 추출
    const studentInfo = test.studentInfo;

    if (typeof window.loadAIAnalysisResult === 'function') {
        aiResult = await window.loadAIAnalysisResult(testId, 'htp', studentInfo);

        if (aiResult) {
            console.log(`✅ 기존 HTP 분석 결과 로드 완료: ${testId}`);
        }
    }

    if (!aiResult) {
        contentArea.innerHTML = `
            <div class="test-analysis-loading htp-loading">
                <div class="loading-container">
                    <div class="loading-animation">
                        <div class="test-icon rotating">🎨</div>
                        <h3>AI HTP 검사 분석 중...</h3>
                        <p>${test.studentInfo.name} 학생의 그림검사 결과를<br>전문적으로 분석하고 있습니다.</p>
                        <div class="loading-progress">
                            <div class="progress-bar">
                                <div class="progress-fill animated"></div>
                            </div>
                            <div class="progress-percentage">0%</div>
                        </div>
                        <div class="loading-steps">
                            <div class="step completed fade-in-step">✓ 그림 데이터 수집</div>
                            <div class="step completed fade-in-step">✓ 형식적 분석 진행</div>
                            <div class="step active pulse-step">⏳ 내용적 분석 진행</div>
                            <div class="step pending">⏳ 종합 해석 생성</div>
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

        // 🔧 HTP 로딩 화면 표시 후 스크롤 방지 및 위치 고정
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
                    progress += Math.random() * 3.5;
                    if (progress > 85) progress = 85;

                    progressFill.style.width = progress + '%';
                    progressPercentage.textContent = Math.round(progress) + '%';

                    // 단계별 활성화
                    if (progress > 25 && steps[3]) {
                        steps[2].classList.remove('active', 'pulse-step');
                        steps[2].classList.add('completed', 'fade-in-step');
                        steps[3].classList.remove('pending');
                        steps[3].classList.add('active', 'pulse-step');
                    }
                    if (progress > 65 && steps[4]) {
                        steps[3].classList.remove('active', 'pulse-step');
                        steps[3].classList.add('completed', 'fade-in-step');
                        steps[4].classList.remove('pending');
                        steps[4].classList.add('active', 'pulse-step');
                    }

                    if (progress >= 85) {
                        clearInterval(progressInterval);
                    }
                }, 700);

                // 컴포넌트가 제거될 때 interval 정리
                const cleanup = () => clearInterval(progressInterval);
                setTimeout(cleanup, 120000);
            }
        }, 500);

        try {
            console.log(`🔄 새로운 HTP 분석 시작: ${testId}`);
            aiResult = await performAdvancedHTPAnalysis(test);

            if (!aiResult) {
                throw new Error('HTP 분석 결과 생성에 실패했습니다.');
            }

            console.log(`✅ HTP 분석 완료: ${testId}`);

            // 강화된 저장 로직
            if (typeof window.saveAIAnalysisResult === 'function') {
                console.log(`💾 HTP 분석 결과 저장 시작: ${testId}`);

                const maxSaveRetries = 3;
                let saveSuccess = false;

                for (let attempt = 1; attempt <= maxSaveRetries; attempt++) {
                    console.log(`💾 저장 시도 ${attempt}/${maxSaveRetries}: ${testId}`);

                    const saved = await window.saveAIAnalysisResult(testId, 'htp', aiResult, studentInfo);

                    if (saved) {
                        // 저장 검증
                        console.log(`🔍 저장 검증 중: ${testId}`);
                        const verification = await window.loadAIAnalysisResult(testId, 'htp', studentInfo);

                        if (verification && verification.totalScore) {
                            console.log(`✅ HTP 분석 결과 저장 및 검증 완료: ${testId}`);
                            saveSuccess = true;
                            break;
                        } else {
                            console.warn(`⚠️ 저장 검증 실패, 재시도: ${testId}`);
                        }
                    } else {
                        console.warn(`⚠️ 저장 실패 (${attempt}번째 시도): ${testId}`);
                    }

                    // 재시도 전 대기
                    if (attempt < maxSaveRetries) {
                        await new Promise(resolve => setTimeout(resolve, 1500 * attempt));
                    }
                }

                if (!saveSuccess) {
                    console.error(`❌ HTP 분석 결과 저장 최종 실패: ${testId}`);
                    // 저장 실패해도 분석 결과는 표시
                    alert('⚠️ 분석 결과 저장에 실패했습니다. 새로고침 후 다시 분석이 필요할 수 있습니다.');
                } else {
                    console.log(`🎉 HTP 분석 및 저장 전체 완료: ${testId}`);
                }
            } else {
                console.error('saveAIAnalysisResult 함수를 찾을 수 없습니다.');
                alert('⚠️ 저장 함수를 찾을 수 없습니다. 분석 결과가 저장되지 않을 수 있습니다.');
            }

        } catch (error) {
            console.error(`❌ HTP 분석 중 오류 발생: ${testId}`, error);

            contentArea.innerHTML = `
                <div class="htp-analysis-error">
                    <div class="error-container">
                        <i class='bx bx-error-circle'></i>
                        <h3>HTP 분석 중 오류가 발생했습니다</h3>
                        <p>${error.message}</p>
                        <div class="error-actions">
                            <button class="btn btn-primary" onclick="showHTPDetail('${testId}')">다시 분석</button>
                            <button class="btn btn-secondary" onclick="showTestsOverview()">돌아가기</button>
                        </div>
                    </div>
                </div>
            `;
            return;
        }
    }

    console.log('=== HTP 상세 결과 표시 - 테스트 데이터 구조 확인 ===');
    console.log('전체 test 객체:', JSON.stringify(test, null, 2));

    // 새로운 전문 보고서 렌더링
    renderNewHTPDetailReport(test, aiResult);
}

/**
 * 새로운 HTP 상세 보고서 렌더링 (AI 분석 완전 의존 버전) - 레이아웃 개선
 */
function renderNewHTPDetailReport(test, aiResult) {
    const contentArea = document.getElementById('tab-content');
    // #tab-content는 React 공유 루트다. 이 함수가 직접 innerHTML로 전체화면 보고서를
    // 그리므로, 캐시된 루트를 무효화해 다음 탭 복귀 시 mountTeacherXxxView()가 안전하게
    // 새 루트로 다시 그리게 한다(분석 탭 멈춤 버그와 동일 원인 — 5b10c05 참고).
    window.invalidateSharedRoot?.(contentArea);
    const student = test.studentInfo;

    // 공통 함수 사용
    const riskLevel = typeof window.getRiskLevelFromScore === 'function' ? 
        window.getRiskLevelFromScore(aiResult.totalScore) : 'normal';
    const riskText = typeof window.getRiskLevelText === 'function' ? 
        window.getRiskLevelText(riskLevel) : '알 수 없음';
    const riskColor = typeof window.getRiskLevelColor === 'function' ? 
        window.getRiskLevelColor(riskLevel) : '#FFC107';
    const riskDescription = typeof window.getRiskLevelDescription === 'function' ? 
        window.getRiskLevelDescription(riskLevel) : '';

    // 그림 데이터 접근 방식 개선
    const getDrawingData = (drawingType) => {
        const possibleKeys = {
            house: ['drawings.house', 'houseDrawing', 'house', 'houseImage', 'houseImg', 'house_drawing'],
            tree: ['drawings.tree', 'treeDrawing', 'tree', 'treeImage', 'treeImg', 'tree_drawing'],
            person: ['drawings.person', 'personDrawing', 'person', 'personImage', 'personImg', 'person_drawing']
        };

        for (const key of possibleKeys[drawingType]) {
            if (key.includes('.')) {
                const [parent, child] = key.split('.');
                if (test[parent] && test[parent][child]) {
                    return test[parent][child];
                }
            } else {
                if (test[key]) {
                    return test[key];
                }
            }
        }
        return null;
    };

    /**
     * 텍스트 정리 함수 (HTML 이스케이프 및 특수문자 처리)
     */
    const cleanText = (text) => {
        if (!text) return '';
        return text
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;')
            .replace(/>/g, '&gt;')
            .replace(/</g, '&lt;')
            .replace(/[^\S\r\n]+/g, ' ')
            .trim();
    };

    const houseDrawing = getDrawingData('house');
    const treeDrawing = getDrawingData('tree');
    const personDrawing = getDrawingData('person');

    contentArea.innerHTML = `
        <div class="htp-professional-report" id="htp-printable-area">
            <!-- 화면 헤더 -->
            <div class="compact-report-header screen-only" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 6px 30px !important; min-height: auto !important; height: auto !important; border-radius: 12px 12px 0 0;">
                <div class="compact-header-content" style="display: flex; justify-content: space-between; align-items: center; gap: 20px; min-height: auto !important;">
                    <div class="header-left">
                        <button class="btn btn-back" onclick="goBackToTestsTab()" style="padding: 6px 12px !important; font-size: 0.85rem !important; height: auto !important; min-height: auto !important;">
                            <i class='bx bx-arrow-back'></i> 목록으로
                        </button>
                    </div>
                    <div class="compact-header-center" style="text-align: center; flex: 1;">
                        <h1 class="compact-report-title" style="margin: 0; font-size: 1.5rem; font-weight: 700; color: white; line-height: 1.3; white-space: nowrap;">🎨 HTP 마음그림여행 결과 보고서 (교사용)</h1>
                        <div class="compact-student-info" style="margin: 10px 0 0 0; font-size: 1.1rem; font-weight: 600;">
                            <span class="student-name" style="color: #FFFFFF !important; font-size: 1.1rem !important; font-weight: 600 !important; text-shadow: 0 1px 3px rgba(0,0,0,0.3) !important;">${student.grade}학년 ${student.class}반 ${student.number}번 ${student.name}</span>
                        </div>
                        <div class="compact-test-dates" style="margin: 10px 0 0 0; font-size: 0.9rem; color: #FFFFFF !important; display: flex; justify-content: center; gap: 15px;">
                            <span style="color: #FFFFFF !important;">검사일: ${formatDateKorean(test.date)}</span>
                            <span style="color: #FFFFFF !important;">분석일: ${formatDateKorean(aiResult.analysisDate)}</span>
                        </div>
                    </div>
                    <div class="header-right">
                        <button class="btn btn-secondary" onclick="printHTPTeacherReport()">
                            <i class='bx bx-printer'></i> 인쇄
                        </button>
                        <button class="btn btn-success" onclick="downloadHTPData('${test.id}')">
                            <i class='bx bx-download'></i> 원본 다운로드
                        </button>
                        <button class="btn btn-warning" onclick="regenerateHTPAnalysis('${test.id}')">
                            <i class='bx bx-refresh'></i> 재분석
                        </button>
                    </div>
                </div>
            </div>

            <!-- 인쇄용 헤더 (화면에서는 숨김) -->
            <div class="print-only-header" style="display: none;">
                <div style="text-align: center; margin-bottom: 30px; padding: 20px; border-bottom: 2px solid #333;">
                    <h1 style="margin: 0 0 10px 0; font-size: 24px; color: #333;">🎨 HTP 마음그림여행 결과 보고서(교사용)</h1>
                    <div style="font-size: 18px; font-weight: 600; color: #666; margin-bottom: 10px;">
                        ${student.school || ''} ${student.grade}학년 ${student.class}반 ${student.number}번
                    </div>
                    <div style="font-size: 20px; font-weight: 700; color: #333; margin-bottom: 15px;">
                        ${student.name}
                    </div>
                    <div style="font-size: 14px; color: #888;">
                        <span style="margin-right: 20px;">검사일: ${formatDateKorean(test.date)}</span>
                        <span>분석일: ${formatDateKorean(aiResult.analysisDate)}</span>
                    </div>
                </div>
            </div>

            <!-- 마음 건강 평가 -->
            <div class="risk-assessment-section">
                <div class="section-header">
                    <h2>💖 마음 건강 평가 
                        <span class="score-tooltip" data-tooltip="🎨 HTP 종합점수 계산방식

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
                            const analysis = generateComprehensiveAnalysis(aiResult, test);
                            // AI 분석이 대기 메시지인 경우 특별한 스타일 적용
                            if (analysis.includes('🤖')) {
                                return `
                                    <div style="text-align: center; padding: 20px; background: #f8f9ff; border-radius: 8px; border: 2px dashed #667eea;">
                                        <i class='bx bx-brain' style="font-size: 2rem; color: #667eea; margin-bottom: 10px;"></i>
                                        <p style="margin: 0; color: #667eea; font-weight: 600;">${analysis}</p>
                                    </div>
                                `;
                            } else {
                                return `<p>${analysis}</p>`;
                            }
                        })()}
                    </div>

                    <!-- 영역별 심리적 특성 및 지도방안 -->
                    <div class="psychological-characteristics">
                        <h3>🧠 영역별 심리적 특성 및 지도방안</h3>

                        <div class="characteristics-grid">
                            <div class="characteristic-card emotional">
                                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
                                    <div style="display: flex; align-items: center; gap: 8px;">
                                        <i class='bx bx-heart'></i>
                                        <h4 style="margin: 0;">정서적 측면</h4>
                                    </div>
                                    <span class="domain-score" style="background-color: ${typeof window.getRiskLevelColor === 'function' ? window.getRiskLevelColor(typeof window.getRiskLevelFromScore === 'function' ? window.getRiskLevelFromScore(aiResult.emotionalExpression?.score || 5) : 'normal') : '#FFC107'}; color: white; padding: 6px 14px; border-radius: 20px; font-size: 0.9rem; font-weight: 700; min-width: 60px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
                                        ${aiResult.emotionalExpression?.score || 5}/10
                                    </span>
                                </div>
                                <div class="domain-content">
                                    <p class="domain-analysis">${cleanText(aiResult.emotionalExpression?.analysis && aiResult.emotionalExpression.analysis.trim() && aiResult.emotionalExpression.analysis.length > 20 ? 
                                        aiResult.emotionalExpression.analysis : 
                                        'AI가 정서적 측면을 분석하고 있습니다. 곧 결과를 제공하겠습니다.')}</p>
                                    <div class="domain-recommendations">
                                        <strong>💡 지도 방안:</strong>
                                        <p>${cleanText(generateEmotionalGuidance(aiResult.emotionalExpression))}</p>
                                    </div>
                                </div>
                            </div>
                            <div class="characteristic-card cognitive">
                                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
                                    <div style="display: flex; align-items: center; gap: 8px;">
                                        <i class='bx bx-brain'></i>
                                        <h4 style="margin: 0;">인지적 측면</h4>
                                    </div>
                                    <span class="domain-score" style="background-color: ${typeof window.getRiskLevelColor === 'function' ? window.getRiskLevelColor(typeof window.getRiskLevelFromScore === 'function' ? window.getRiskLevelFromScore(aiResult.developmentalLevel?.score || 5) : 'normal') : '#FFC107'}; color: white; padding: 6px 14px; border-radius: 20px; font-size: 0.9rem; font-weight: 700; min-width: 60px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
                                        ${aiResult.developmentalLevel?.score || 5}/10
                                    </span>
                                </div>
                                <div class="domain-content">
                                    <p class="domain-analysis">${cleanText(aiResult.developmentalLevel?.analysis && aiResult.developmentalLevel.analysis.trim() && aiResult.developmentalLevel.analysis.length > 20 ? 
                                        aiResult.developmentalLevel.analysis : 
                                        'AI가 인지적 측면을 분석하고 있습니다. 곧 결과를 제공하겠습니다.')}</p>
                                    <div class="domain-recommendations">
                                        <strong>💡 지도 방안:</strong>
                                        <p>${cleanText(generateCognitiveGuidance(aiResult.developmentalLevel))}</p>
                                    </div>
                                </div>
                            </div>
                            <div class="characteristic-card social">
                                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
                                    <div style="display: flex; align-items: center; gap: 8px;">
                                        <i class='bx bx-group'></i>
                                        <h4 style="margin: 0;">사회적 측면</h4>
                                    </div>
                                    <span class="domain-score" style="background-color: ${typeof window.getRiskLevelColor === 'function' ? window.getRiskLevelColor(typeof window.getRiskLevelFromScore === 'function' ? window.getRiskLevelFromScore(aiResult.environmentalPerception?.score || 5) : 'normal') : '#FFC107'}; color: white; padding: 6px 14px; border-radius: 20px; font-size: 0.9rem; font-weight: 700; min-width: 60px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
                                        ${aiResult.environmentalPerception?.score || 5}/10
                                    </span>
                                </div>
                                <div class="domain-content">
                                    <p class="domain-analysis">${cleanText(aiResult.environmentalPerception?.analysis && aiResult.environmentalPerception.analysis.trim() && aiResult.environmentalPerception.analysis.length > 20 ? 
                                        aiResult.environmentalPerception.analysis : 
                                        'AI가 사회적 측면을 분석하고 있습니다. 곧 결과를 제공하겠습니다.')}</p>
                                    <div class="domain-recommendations">
                                        <strong>💡 지도 방안:</strong>
                                        <p>${cleanText(generateSocialGuidance(aiResult.environmentalPerception))}</p>
                                    </div>
                                </div>
                            </div>
                            <div class="characteristic-card self-concept">
                                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
                                    <div style="display: flex; align-items: center; gap: 8px;">
                                        <i class='bx bx-user'></i>
                                        <h4 style="margin: 0;">자아개념</h4>
                                    </div>
                                    <span class="domain-score" style="background-color: ${typeof window.getRiskLevelColor === 'function' ? window.getRiskLevelColor(typeof window.getRiskLevelFromScore === 'function' ? window.getRiskLevelFromScore(aiResult.selfProjection?.score || 5) : 'normal') : '#FFC107'}; color: white; padding: 6px 14px; border-radius: 20px; font-size: 0.9rem; font-weight: 700; min-width: 60px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
                                        ${aiResult.selfProjection?.score || 5}/10
                                    </span>
                                </div>
                                <div class="domain-content">
                                    <p class="domain-analysis">${cleanText(aiResult.selfProjection?.analysis && aiResult.selfProjection.analysis.trim() && aiResult.selfProjection.analysis.length > 20 ? 
                                        aiResult.selfProjection.analysis : 
                                        'AI가 자아개념 측면을 분석하고 있습니다. 곧 결과를 제공하겠습니다.')}</p>
                                    <div class="domain-recommendations">
                                        <strong>💡 지도 방안:</strong>
                                        <p>${cleanText(generateSelfConceptGuidance(aiResult.selfProjection))}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

           <!-- 그림 분석 결과 -->
           <div class="drawings-section">
               <div class="section-header">
                   <h2>🎨 그림 분석 결과</h2>
               </div>

               <!-- 집 그림 분석 카드 -->
               <div class="drawing-analysis-card house-card">
                   <div class="drawing-header">
                       <h3>🏠 집 그림 분석</h3>
                   </div>
                   <div class="drawing-content">
                       <div class="drawing-display">
                           ${houseDrawing && houseDrawing.trim() && houseDrawing !== 'undefined' && houseDrawing !== 'null' ? `
                               <div class="drawing-image-container">
                                   <img src="${houseDrawing}" alt="집 그림" class="drawing-image" 
                                        onclick="showDrawingModal('${cleanText(houseDrawing)}', '집 그림')"
                                        onload="console.log('집 그림 로드 성공')">
                                   <div class="image-overlay">
                                       <i class='bx bx-zoom-in'></i>
                                       <span>클릭하여 확대</span>
                                   </div>
                               </div>
                           ` : `
                               <div class="no-drawing">
                                   <i class='bx bx-image-alt'></i>
                                   <p>집 그림이 업로드되지 않았습니다</p>
                               </div>
                           `}
                       </div>
                       <div class="drawing-analysis">
                           <div class="analysis-item interpretation">
                               ${(() => {
                                   const interpretation = generateDetailedHouseInterpretation(aiResult, test);
                                   if (interpretation.includes('🤖')) {
                                       return `
                                           <div style="text-align: center; padding: 15px; background: #f8f9ff; border-radius: 8px; border: 2px dashed #667eea;">
                                               <i class='bx bx-brain' style="font-size: 1.5rem; color: #667eea; margin-bottom: 8px;"></i>
                                               <p style="margin: 0; color: #667eea; font-weight: 600;">${interpretation.replace(/\n/g, '<br>')}</p>
                                           </div>
                                       `;
                                   } else {
                                       return `<p>${interpretation.replace(/\n/g, '<br>')}</p>`;
                                   }
                               })()}
                           </div>
                       </div>
                   </div>
               </div>

               <!-- 나무 그림 분석 카드 -->
               <div class="drawing-analysis-card tree-card">
                   <div class="drawing-header">
                       <h3>🌳 나무 그림 분석</h3>
                   </div>
                   <div class="drawing-content">
                       <div class="drawing-display">
                           ${treeDrawing && treeDrawing.trim() && treeDrawing !== 'undefined' && treeDrawing !== 'null' ? `
                               <div class="drawing-image-container">
                                   <img src="${treeDrawing}" alt="나무 그림" class="drawing-image" 
                                        onclick="showDrawingModal('${cleanText(treeDrawing)}', '나무 그림')"
                                        onload="console.log('나무 그림 로드 성공')">
                                   <div class="image-overlay">
                                       <i class='bx bx-zoom-in'></i>
                                       <span>클릭하여 확대</span>
                                   </div>
                               </div>
                           ` : `
                               <div class="no-drawing">
                                   <i class='bx bx-image-alt'></i>
                                   <p>나무 그림이 업로드되지 않았습니다</p>
                               </div>
                           `}
                       </div>
                       <div class="drawing-analysis">
                           <div class="analysis-item interpretation">
                               ${(() => {
                                   const interpretation = generateDetailedTreeInterpretation(aiResult, test);
                                   if (interpretation.includes('🤖')) {
                                       return `
                                           <div style="text-align: center; padding: 15px; background: #f8f9ff; border-radius: 8px; border: 2px dashed #667eea;">
                                               <i class='bx bx-brain' style="font-size: 1.5rem; color: #667eea; margin-bottom: 8px;"></i>
                                               <p style="margin: 0; color: #667eea; font-weight: 600;">${interpretation.replace(/\n/g, '<br>')}</p>
                                           </div>
                                       `;
                                   } else {
                                       return `<p>${interpretation.replace(/\n/g, '<br>')}</p>`;
                                   }
                               })()}
                           </div>
                       </div>
                   </div>
               </div>

               <!-- 사람 그림 분석 카드 -->
               <div class="drawing-analysis-card person-card">
                   <div class="drawing-header">
                       <h3>👤 사람 그림 분석</h3>
                   </div>
                   <div class="drawing-content">
                       <div class="drawing-display">
                           ${personDrawing && personDrawing.trim() && personDrawing !== 'undefined' && personDrawing !== 'null' ? `
                               <div class="drawing-image-container">
                                   <img src="${personDrawing}" alt="사람 그림" class="drawing-image" 
                                        onclick="showDrawingModal('${cleanText(personDrawing)}', '사람 그림')"
                                        onload="console.log('사람 그림 로드 성공')">
                                   <div class="image-overlay">
                                       <i class='bx bx-zoom-in'></i>
                                       <span>클릭하여 확대</span>
                                   </div>
                               </div>
                           ` : `
                               <div class="no-drawing">
                                   <i class='bx bx-image-alt'></i>
                                   <p>사람 그림이 업로드되지 않았습니다</p>
                               </div>
                           `}
                       </div>
                       <div class="drawing-analysis">
                           <div class="analysis-item interpretation">
                               ${(() => {
                                   const interpretation = generateDetailedPersonInterpretation(aiResult, test);
                                   if (interpretation.includes('🤖')) {
                                       return `
                                           <div style="text-align: center; padding: 15px; background: #f8f9ff; border-radius: 8px; border: 2px dashed #667eea;">
                                               <i class='bx bx-brain' style="font-size: 1.5rem; color: #667eea; margin-bottom: 8px;"></i>
                                               <p style="margin: 0; color: #667eea; font-weight: 600;">${interpretation.replace(/\n/g, '<br>')}</p>
                                           </div>
                                       `;
                                   } else {
                                       return `<p>${interpretation.replace(/\n/g, '<br>')}</p>`;
                                   }
                               })()}
                           </div>
                       </div>
                   </div>
               </div>
           </div>

            <!-- 지원방안 -->
            <div class="support-recommendations-section">
                <div class="section-header">
                    <h2>💡 지원방안</h2>
                </div>
                <div class="support-content">
                    <div class="support-plans-grid">
                        <div class="support-plan-card home-support">
                            <div class="support-card-header">
                                <span style="font-size: 1.5rem; margin-right: 10px; color: #FF6B9D;">🏠</span>
                                <h3 style="margin: 0;">가정에서의 지원방안</h3>
                            </div>
                            <div class="support-list" id="home-support-content">
                                <!-- 가정 지원방안이 여기에 동적으로 삽입됩니다 -->
                            </div>
                        </div>
                        <div class="support-plan-card school-support">
                            <div class="support-card-header">
                                <span style="font-size: 1.5rem; margin-right: 10px; color: #4ECDC4;">🏫</span>
                                <h3 style="margin: 0;">학교에서의 지원방안</h3>
                            </div>
                            <div class="support-list" id="school-support-content">
                                <!-- 학교 지원방안이 여기에 동적으로 삽입됩니다 -->
                            </div>
                        </div>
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

        <!-- 그림 확대 모달 -->
        <div id="drawing-modal" class="drawing-modal hidden" onclick="closeDrawingModal()">
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3 id="modal-title"></h3>
                    <button class="close-btn" onclick="closeDrawingModal()">
                        <i class='bx bx-x'></i>
                    </button>
                </div>
                <div class="modal-body">
                    <img id="modal-image" src="" alt="">
                </div>
            </div>
        </div>
    `;

    // HTML 렌더링 후 지원방안 동적 삽입
    setTimeout(() => {
        // 가정 지원방안 삽입
        const homeSupportElement = document.getElementById('home-support-content');
        if (homeSupportElement) {
            const homeSupportHtml = generateHomeSupportList(aiResult, test);
            // AI 분석이 대기 메시지인 경우 특별한 스타일 적용
            if (homeSupportHtml.includes('🤖')) {
                homeSupportElement.innerHTML = `
                    <div style="text-align: center; padding: 20px; background: #f8f9ff; border-radius: 8px; border: 2px dashed #667eea;">
                        <i class='bx bx-brain' style="font-size: 2rem; color: #667eea; margin-bottom: 10px;"></i>
                        <p style="margin: 0; color: #667eea; font-weight: 600;">${homeSupportHtml}</p>
                    </div>
                `;
            } else {
                homeSupportElement.innerHTML = homeSupportHtml;
            }
            console.log('✅ 가정 지원방안 동적 삽입 완료');
        }

        // 학교 지원방안 삽입
        const schoolSupportElement = document.getElementById('school-support-content');
        if (schoolSupportElement) {
            const schoolSupportHtml = generateSchoolSupportList(aiResult, test);
            // AI 분석이 대기 메시지인 경우 특별한 스타일 적용
            if (schoolSupportHtml.includes('🤖')) {
                schoolSupportElement.innerHTML = `
                    <div style="text-align: center; padding: 20px; background: #f8f9ff; border-radius: 8px; border: 2px dashed #667eea;">
                        <i class='bx bx-brain' style="font-size: 2rem; color: #667eea; margin-bottom: 10px;"></i>
                        <p style="margin: 0; color: #667eea; font-weight: 600;">${schoolSupportHtml}</p>
                    </div>
                `;
            } else {
                schoolSupportElement.innerHTML = schoolSupportHtml;
            }
            console.log('✅ 학교 지원방안 동적 삽입 완료');
        }

        // 🔧 HTP 분석 결과 렌더링 완료 후 스크롤 복원 및 정리
        // 스크롤 복원
        document.body.style.overflow = 'auto';
        
        // 스크롤 최상단으로
        if (typeof window.scrollTo === 'function') {
            window.scrollTo({ top: 0, behavior: 'auto' });
        }
        
        console.log('✅ HTP 분석 결과 렌더링 완료 및 스크롤 복원');
    }, 100);
}

// =================================================================
// HTP 전용 지원방안 생성 함수들
// =================================================================

/**
 * 정서적 측면 지도방안 생성 (AI 분석 우선)
 */
function generateEmotionalGuidance(emotionalData) {
    if (!emotionalData || !emotionalData.analysis || emotionalData.analysis.trim().length < 20) {
        return 'AI가 정서적 측면을 분석하고 있습니다. 잠시만 기다려주세요.';
    }

    // AI 권장사항이 있으면 우선 사용
    if (emotionalData.recommendations && emotionalData.recommendations.trim() && emotionalData.recommendations.length > 20) {
        return emotionalData.recommendations;
    }

    return 'AI 분석을 통해 더 정확한 지도방안을 제공하겠습니다. 분석을 진행 중입니다.';
}

/**
 * 인지적 측면 지도방안 생성 (AI 분석 우선)
 */
function generateCognitiveGuidance(cognitiveData) {
    if (!cognitiveData || !cognitiveData.analysis || cognitiveData.analysis.trim().length < 20) {
        return 'AI가 인지적 측면을 분석하고 있습니다. 잠시만 기다려주세요.';
    }

    // AI 권장사항이 있으면 우선 사용
    if (cognitiveData.recommendations && cognitiveData.recommendations.trim() && cognitiveData.recommendations.length > 20) {
        return cognitiveData.recommendations;
    }

    return 'AI 분석을 통해 더 정확한 지도방안을 제공하겠습니다. 분석을 진행 중입니다.';
}

/**
 * 사회적 측면 지도방안 생성 (AI 분석 우선)
 */
function generateSocialGuidance(socialData) {
    if (!socialData || !socialData.analysis || socialData.analysis.trim().length < 20) {
        return 'AI가 사회적 측면을 분석하고 있습니다. 잠시만 기다려주세요.';
    }

    // AI 권장사항이 있으면 우선 사용
    if (socialData.recommendations && socialData.recommendations.trim() && socialData.recommendations.length > 20) {
        return socialData.recommendations;
    }

    return 'AI 분석을 통해 더 정확한 지도방안을 제공하겠습니다. 분석을 진행 중입니다.';
}

/**
 * 자아개념 측면 지도방안 생성 (AI 분석 우선)
 */
function generateSelfConceptGuidance(selfData) {
    if (!selfData || !selfData.analysis || selfData.analysis.trim().length < 20) {
        return 'AI가 자아개념 측면을 분석하고 있습니다. 잠시만 기다려주세요.';
    }

    // AI 권장사항이 있으면 우선 사용
    if (selfData.recommendations && selfData.recommendations.trim() && selfData.recommendations.length > 20) {
        return selfData.recommendations;
    }

    return 'AI 분석을 통해 더 정확한 지도방안을 제공하겠습니다. 분석을 진행 중입니다.';
}

/**
 * AI 기반 강점 목록 생성
 */
function generateAIBasedStrengthsList(aiResult, test) {
    const strengths = [];

    // AI 분석 결과에서 강점 추출
    if (aiResult.developmentalLevel?.analysis) {
        const devAnalysis = aiResult.developmentalLevel.analysis.toLowerCase();
        if (devAnalysis.includes('적절') || devAnalysis.includes('양호') || devAnalysis.includes('발달') || aiResult.developmentalLevel.score >= 7) {
            strengths.push('연령에 적합한 인지적 발달 수준을 보입니다');
        }
    }

    if (aiResult.emotionalExpression?.analysis) {
        const emotAnalysis = aiResult.emotionalExpression.analysis.toLowerCase();
        if (emotAnalysis.includes('안정') || emotAnalysis.includes('적절') || emotAnalysis.includes('자연') || aiResult.emotionalExpression.score >= 7) {
            strengths.push('정서 표현이 자연스럽고 건강합니다');
        }
    }

    if (aiResult.environmentalPerception?.analysis) {
        const envAnalysis = aiResult.environmentalPerception.analysis.toLowerCase();
        if (envAnalysis.includes('긍정') || envAnalysis.includes('적응') || envAnalysis.includes('안정') || aiResult.environmentalPerception.score >= 7) {
            strengths.push('환경에 대한 긍정적 인식과 적응력을 가지고 있습니다');
        }
    }

    if (aiResult.selfProjection?.analysis) {
        const selfAnalysis = aiResult.selfProjection.analysis.toLowerCase();
        if (selfAnalysis.includes('긍정') || selfAnalysis.includes('건강') || selfAnalysis.includes('형성') || aiResult.selfProjection.score >= 7) {
            strengths.push('자아상이 긍정적으로 형성되어 있습니다');
        }
    }

    // 전반적 강점
    if (aiResult.totalScore >= 8) {
        strengths.push('전반적으로 매우 건강한 심리적 적응 상태를 보입니다');
    } else if (aiResult.totalScore >= 7) {
        strengths.push('대부분 영역에서 적절한 발달 수준을 나타냅니다');
    }

    if (strengths.length === 0) {
        strengths.push('AI가 학생의 강점을 분석하고 있습니다. 곧 결과를 제공하겠습니다.');
    }

    return strengths.map(strength => `<li>${strength}</li>`).join('');
}

/**
 * AI 기반 관심 영역 목록 생성
 */
function generateAIBasedAttentionList(aiResult, test) {
    const areas = [];

    // AI 분석 결과에서 관심 영역 추출
    if (aiResult.developmentalLevel?.analysis) {
        const devAnalysis = aiResult.developmentalLevel.analysis.toLowerCase();
        if (devAnalysis.includes('어려움') || devAnalysis.includes('지연') || devAnalysis.includes('부족') || aiResult.developmentalLevel.score <= 4) {
            areas.push('인지적 발달 영역에서 추가적인 지원과 관심이 필요합니다');
        }
    }

    if (aiResult.emotionalExpression?.analysis) {
        const emotAnalysis = aiResult.emotionalExpression.analysis.toLowerCase();
        if (emotAnalysis.includes('불안') || emotAnalysis.includes('위축') || emotAnalysis.includes('어려움') || aiResult.emotionalExpression.score <= 4) {
            areas.push('정서적 안정감 제공과 감정 표현 지원이 필요합니다');
        }
    }

    if (aiResult.environmentalPerception?.analysis) {
        const envAnalysis = aiResult.environmentalPerception.analysis.toLowerCase();
        if (envAnalysis.includes('불안') || envAnalysis.includes('적응') || envAnalysis.includes('어려움') || aiResult.environmentalPerception.score <= 4) {
            areas.push('환경 적응과 사회적 관계 형성에 도움이 필요합니다');
        }
    }

    if (aiResult.selfProjection?.analysis) {
        const selfAnalysis = aiResult.selfProjection.analysis.toLowerCase();
        if (selfAnalysis.includes('낮') || selfAnalysis.includes('부정') || selfAnalysis.includes('어려움') || aiResult.selfProjection.score <= 4) {
            areas.push('자아상 형성과 자신감 증진을 위한 지원이 필요합니다');
        }
    }

    // 전반적 관심 영역
    if (aiResult.totalScore <= 3) {
        areas.push('전반적인 심리적 적응에 전문적 개입이 필요합니다');
    } else if (aiResult.totalScore <= 5) {
        areas.push('여러 영역에서 체계적이고 지속적인 관심이 필요합니다');
    }

    if (areas.length === 0) {
        areas.push('AI가 관심 영역을 분석하고 있습니다. 곧 결과를 제공하겠습니다.');
    }

    return areas.map(area => `<li>${area}</li>`).join('');
}

/**
 * AI 기반 가정 지원방안 포맷팅 (완전 AI 의존 버전 - 강화)
 */
function formatAIHomeSupportSuggestions(suggestions) {
    console.log('=== formatAIHomeSupportSuggestions 강화 버전 ===');
    console.log('입력 데이터 전체:', suggestions);
    console.log('입력 데이터 타입:', typeof suggestions);
    console.log('입력 데이터 길이:', suggestions?.length);

    // AI 분석이 없거나 불충분한 경우
    if (!suggestions || suggestions.trim() === '' || suggestions.length < 20 || 
        suggestions.includes('개별 상담을 통해') || suggestions.includes('분석을 진행 중') ||
        suggestions.includes('AI가 가정 지원방안을 분석하고 있습니다')) {
        console.log('❌ AI 지원방안 없음 또는 불충분 - 대기 메시지 표시');
        return '🤖 AI가 가정에서의 구체적인 지원방안을 분석하고 있습니다. 잠시만 기다려주세요.';
    }

    // 먼저 텍스트 내부의 숫자 패턴으로 분리 시도
    let processedText = suggestions;
    
    // 문장 중간에 있는 "2.", "3." 등을 줄바꿈으로 분리
    processedText = processedText.replace(/(\.)(\s*)(\d+)\./g, '$1\n$3.');
    
    // 모든 라인을 분석
    const allLines = processedText.split('\n').filter(line => line.trim());
    console.log('전체 라인 수:', allLines.length);

    const extractedLines = [];

    // 더 관대한 패턴 매칭
    allLines.forEach((line, index) => {
        const trimmed = line.trim();
        console.log(`라인 ${index + 1}: "${trimmed}"`);

        // 다양한 패턴으로 매칭 시도
        const patterns = [
            /^(\d+)[.)]\s*(.+)$/,           // 1. 또는 1)
            /^(\d+)[-:]\s*(.+)$/,           // 1- 또는 1:
            /^(\d+)\s+(.+)$/,               // 1 (공백 후 내용)
            /^[•◦▪▫]\s*(.+)$/,              // 불릿 포인트
            /^[-*]\s*(.+)$/                 // - 또는 *
        ];

        let matched = false;
        patterns.forEach((pattern, patternIndex) => {
            if (!matched) {
                const match = trimmed.match(pattern);
                if (match) {
                    let content = match[2] || match[1]; // 두 번째 그룹이 없으면 첫 번째 사용
                    if (content && content.trim().length > 5) {
                        content = content.trim();
                        console.log(`✅ 패턴 ${patternIndex + 1} 매칭 성공 - 내용: "${content}"`);

                        // 필터링 조건을 더 관대하게
                        if (!content.includes('부모님이') && 
                            !content.includes('제시하세요') && 
                            !content.includes('작성하세요') &&
                            !content.includes('반드시') &&
                            !content.includes('프롬프트')) {
                            extractedLines.push(content);
                            matched = true;
                            console.log(`✅ 지원방안 추가됨: "${content}"`);
                        } else {
                            console.log(`❌ 필터링됨: "${content}"`);
                        }
                    }
                }
            }
        });

        // 패턴 매칭 실패 시 의미있는 문장인지 확인
        if (!matched && trimmed.length > 15) {
            // 지원방안 관련 키워드가 있는지 확인
            const supportKeywords = [
                '해주세요', '도와주세요', '격려', '관심', '대화', '소통', 
                '지원', '도움', '배려', '이해', '존중', '칭찬', '응원'
            ];

            const hasKeyword = supportKeywords.some(keyword => trimmed.includes(keyword));

            if (hasKeyword && 
                !trimmed.includes('부모님이') && 
                !trimmed.includes('제시하세요') &&
                !trimmed.includes('프롬프트') &&
                !trimmed.includes('분석')) {
                extractedLines.push(trimmed);
                console.log(`✅ 키워드 기반 지원방안 추가: "${trimmed}"`);
            }
        }
    });

    console.log(`최종 추출된 지원방안 개수: ${extractedLines.length}`);
    extractedLines.forEach((line, index) => {
        console.log(`지원방안 ${index + 1}: ${line}`);
    });

    // AI 분석으로 추출된 지원방안이 부족하면
    if (extractedLines.length < 1) {
        console.log('❌ 추출 실패 - 원본 텍스트에서 직접 사용 시도');

        // 원본 텍스트가 의미있는 지원방안인지 마지막 확인
        const cleanSuggestions = suggestions
            .replace(/\*\*/g, '')
            .replace(/\*/g, '')
            .replace(/#{1,6}\s*/g, '')
            .replace(/^\d+[.)]\s*/gm, '')
            .replace(/^[•◦▪▫]\s*/gm, '')
            .replace(/^[-*]\s*/gm, '')
            .trim();

        if (cleanSuggestions.length > 30 && 
            (cleanSuggestions.includes('해주세요') || 
             cleanSuggestions.includes('도와주세요') ||
             cleanSuggestions.includes('격려') ||
             cleanSuggestions.includes('지원'))) {
            console.log('✅ 원본 텍스트 직접 사용');
            return `<div style="padding: 10px; background: #f9f9f9; border-radius: 8px;">${cleanSuggestions}</div>`;
        }

        console.log('❌ 최종 추출 실패 - 대기 메시지 표시');
        return '🤖 AI가 가정에서의 구체적인 지원방안을 분석하고 있습니다. 잠시만 기다려주세요.';
    }

    console.log('✅ 최종 표시할 지원방안:', extractedLines);

    return `<ul class="support-list">${extractedLines.map(line => `<li>${line}</li>`).join('')}</ul>`;
}

/**
 * 종합 분석 생성 (AI 우선 버전 - 디버깅 강화)
 */
function generateComprehensiveAnalysis(aiResult, test) {
    console.log('=== generateComprehensiveAnalysis 디버깅 강화 ===');
    console.log('aiResult 전체:', aiResult);
    console.log('aiResult.overallAssessment:', aiResult.overallAssessment);
    console.log('overallAssessment 타입:', typeof aiResult.overallAssessment);
    console.log('overallAssessment 길이:', aiResult.overallAssessment?.length);

    // 조건을 크게 완화하여 더 많은 경우에 AI 분석을 사용
    if (aiResult.overallAssessment && 
        typeof aiResult.overallAssessment === 'string' &&
        aiResult.overallAssessment.trim() && 
        aiResult.overallAssessment.length > 10) { // 길이 조건 완화: 20 -> 10

        // 제외할 문구들을 더 구체적으로 체크
        const excludePhrases = [
            'AI가 종합 분석을 진행하고 있습니다',
            '분석을 진행하고 있습니다',
            '곧 결과를 제공하겠습니다',
            '잠시만 기다려주세요'
        ];

        const hasExcludePhrase = excludePhrases.some(phrase => 
            aiResult.overallAssessment.includes(phrase)
        );

        if (!hasExcludePhrase) {
            console.log('✅ AI 종합분석 사용 (조건 완화):', aiResult.overallAssessment.substring(0, 100));

            // 점수 관련 텍스트 제거
            let cleanedAssessment = aiResult.overallAssessment;

            // 점수 관련 패턴들을 제거 (마침표 포함)
            const scorePatterns = [
                /\*\*[^*]*종합[^*]*심리[^*]*건강[^*]*점수[^*]*\*\*[^]*?(?=\*\*|$)/gi,
                /\*\*[^*]*종합[^*]*점수[^*]*\*\*[^]*?(?=\*\*|$)/gi,
                /종합[^]*?심리[^]*?건강[^]*?점수[^]*?:\s*\d+\.?/gi,
                /종합점수[^]*?:\s*\d+\.?/gi,
                /종합\s*심리\s*건강\s*점수\s*\d+\.?/gi,
                /총\s*점수[^]*?:\s*\d+\.?/gi,
                /\d+\/10점\.?/gi,
                /점수\s*\d+\.?/gi,
                /\d+점\.?/gi,
                // 추가: 문장 끝에 남은 여러 마침표 정리
                /\.{2,}/g // 연속된 마침표 2개 이상을 하나로
            ];

            scorePatterns.forEach(pattern => {
                cleanedAssessment = cleanedAssessment.replace(pattern, '');
            });

            // 여러 줄바꿈이나 공백 정리
            cleanedAssessment = cleanedAssessment
                .replace(/\n\s*\n\s*\n/g, '\n\n') // 3개 이상의 줄바꿈을 2개로
                .replace(/[^\S\r\n]+/g, ' ') // 여러 공백을 하나로 (줄바꿈 보존)
                .replace(/\.\s*\./g, '.') // 연속된 마침표 정리
                .replace(/\s+\./g, '.') // 마침표 앞 공백 제거
                .trim();

            // 정리된 텍스트가 너무 짧으면 원본 사용
            if (cleanedAssessment.length < 20) {
                console.log('⚠️ 점수 제거 후 텍스트가 너무 짧아서 원본 사용');
                return aiResult.overallAssessment;
            }

            console.log('✅ 점수 정보 제거 완료:', cleanedAssessment.substring(0, 100));
            return cleanedAssessment;
        } else {
            console.log('⚠️ 대기 메시지 문구 감지됨:', excludePhrases.find(phrase => 
                aiResult.overallAssessment.includes(phrase)
            ));
        }
    }

    console.log('❌ AI 종합분석 사용 불가 - 대기 메시지 표시');

    // 학생 정보가 있으면 개인화된 메시지 제공
    const studentName = test?.studentInfo?.name || aiResult?.studentInfo?.name || '학생';

    return `🤖 ${studentName}의 HTP 검사 결과를 AI가 종합 분석하고 있습니다. 그림에 나타난 심리적 특성과 발달 상태를 정확히 평가하여 곧 상세한 분석을 제공하겠습니다.`;
}

/**
 * 상세한 집 그림 해석 생성 (AI 그림별 해석 사용)
 */
function generateDetailedHouseInterpretation(aiResult, test) {
    console.log('🏠 집 그림 해석 생성 시작');
    console.log('aiResult.houseInterpretation:', aiResult.houseInterpretation?.substring(0, 100) + '...');
    
    // 집 그림 전용 해석 데이터 우선 사용
    if (aiResult.houseInterpretation && 
        aiResult.houseInterpretation.trim() && 
        aiResult.houseInterpretation.length > 30 &&
        !aiResult.houseInterpretation.includes('AI가 집 그림을 분석하고 있습니다')) {

        console.log('✅ 집 그림 전용 해석 사용');
        
        // 학생 답변 데이터 추가 분석
        let interpretation = aiResult.houseInterpretation;
        
        // 집 그림 관련 학생 답변 추가 분석
        if (test.answers?.house || test.questionsAndAnswers?.house) {
            const houseAnswers = test.answers?.house || test.questionsAndAnswers?.house;
            console.log('🏠 집 그림 관련 학생 답변 확인:', Object.keys(houseAnswers).length);
            
            // 집에 대한 감정적 반응 분석
            const answersText = Object.values(houseAnswers).map(item => 
                typeof item === 'object' ? item.answer : item
            ).join(' ').toLowerCase();
            
            if (answersText.includes('행복') || answersText.includes('좋') || answersText.includes('따뜻')) {
                interpretation += '\n💡 학생 답변 분석: 집에 대한 긍정적인 감정이 드러나며, 가정환경을 안전하고 편안한 공간으로 인식하고 있습니다.';
            } else if (answersText.includes('외로') || answersText.includes('무서') || answersText.includes('슬프')) {
                interpretation += '\n💡 학생 답변 분석: 집에 대한 불안감이나 외로움이 드러나며, 가정에서의 정서적 지원이 필요할 수 있습니다.';
            } else if (answersText) {
                interpretation += '\n💡 학생 답변 분석: 집에 대한 학생의 개인적인 경험과 인식이 그림에 반영되어 있습니다.';
            }
        }
        
        return interpretation;
    }

    // 백업: 정서 표현 분석을 집 그림 맥락으로 변환
    if (aiResult.emotionalExpression?.analysis && 
        aiResult.emotionalExpression.analysis.trim() && 
        aiResult.emotionalExpression.analysis.length > 30) {

        console.log('🔄 정서 표현 분석을 집 그림 맥락으로 변환');
        
        // 집 그림 맥락에 맞게 해석 추가
        let interpretation = '집 그림은 가족관계와 정서적 안정감을 나타냅니다. ';
        interpretation += aiResult.emotionalExpression.analysis;

        // 가정환경 관련 해석 추가
        const score = aiResult.emotionalExpression?.score || 5;
        if (score >= 7) {
            interpretation += ' 가정환경에 대한 인식이 긍정적이며, 가족과의 유대감이 잘 형성되어 있는 것으로 보입니다.';
        } else if (score >= 5) {
            interpretation += ' 가정에 대한 기본적인 애착은 있으나, 가족 관계에서 일부 성장이 필요할 수 있습니다.';
        } else {
            interpretation += ' 가정환경에 대한 지원과 가족 간의 소통 증진이 도움이 될 것으로 보입니다.';
        }

        return interpretation;
    }

    // AI 분석이 없으면 대기 메시지 (텍스트만)
    console.log('⚠️ 집 그림 분석 데이터 없음 - 대기 메시지 표시');
    return '🤖 AI가 집 그림을 분석하고 있습니다. 가족관계와 정서적 안정감에 대한 상세한 분석을 곧 제공하겠습니다.';
}

/**
 * 상세한 나무 그림 해석 생성 (AI 그림별 해석 사용)
 */
function generateDetailedTreeInterpretation(aiResult, test) {
    console.log('🌳 나무 그림 해석 생성 시작');
    console.log('aiResult.treeInterpretation:', aiResult.treeInterpretation?.substring(0, 100) + '...');
    
    // 나무 그림 전용 해석 데이터 우선 사용
    if (aiResult.treeInterpretation && 
        aiResult.treeInterpretation.trim() && 
        aiResult.treeInterpretation.length > 30 &&
        !aiResult.treeInterpretation.includes('AI가 나무 그림을 분석하고 있습니다')) {

        console.log('✅ 나무 그림 전용 해석 사용');
        
        // 학생 답변 데이터 추가 분석
        let interpretation = aiResult.treeInterpretation;
        
        // 나무 그림 관련 학생 답변 추가 분석
        if (test.answers?.tree || test.questionsAndAnswers?.tree) {
            const treeAnswers = test.answers?.tree || test.questionsAndAnswers?.tree;
            console.log('🌳 나무 그림 관련 학생 답변 확인:', Object.keys(treeAnswers).length);
            
            // 나무에 대한 성장/생명 관련 반응 분석
            const answersText = Object.values(treeAnswers).map(item => 
                typeof item === 'object' ? item.answer : item
            ).join(' ').toLowerCase();
            
            if (answersText.includes('크고') || answersText.includes('튼튼') || answersText.includes('건강') || answersText.includes('싱싱')) {
                interpretation += '\n💡 학생 답변 분석: 나무에 대한 생명력과 성장력에 대한 긍정적 인식이 드러나며, 자신의 발전 가능성에 대한 신뢰를 보입니다.';
            } else if (answersText.includes('작은') || answersText.includes('시든') || answersText.includes('외로운') || answersText.includes('약한')) {
                interpretation += '\n💡 학생 답변 분석: 성장에 대한 불안감이나 위축감이 드러나며, 자신감 회복을 위한 지원이 필요할 수 있습니다.';
            } else if (answersText.includes('꽃') || answersText.includes('열매') || answersText.includes('잎')) {
                interpretation += '\n💡 학생 답변 분석: 나무의 세부적인 특징에 주목하며, 성장과 변화에 대한 관심을 나타냅니다.';
            } else if (answersText) {
                interpretation += '\n💡 학생 답변 분석: 나무에 대한 학생만의 독특한 관점과 경험이 그림에 반영되어 있습니다.';
            }
        }
        
        return interpretation;
    }

    // 백업: 환경 인식 분석을 나무 그림 맥락으로 변환
    if (aiResult.environmentalPerception?.analysis && 
        aiResult.environmentalPerception.analysis.trim() && 
        aiResult.environmentalPerception.analysis.length > 30) {

        console.log('🔄 환경 인식 분석을 나무 그림 맥락으로 변환');
        
        // 나무 그림 맥락에 맞게 해석 추가
        let interpretation = '나무 그림은 성장 욕구와 생명력을 나타냅니다. ';
        interpretation += aiResult.environmentalPerception.analysis;

        // 성장 관련 해석 추가
        const score = aiResult.environmentalPerception?.score || 5;
        if (score >= 7) {
            interpretation += ' 건강한 성장 욕구와 환경 적응력을 보이고 있으며, 미래에 대한 긍정적인 기대감을 가지고 있습니다.';
        } else if (score >= 5) {
            interpretation += ' 성장하려는 의지가 있으며, 환경과 조화를 이루려고 노력하는 모습을 보입니다.';
        } else {
            interpretation += ' 성장 동력 회복을 위한 안정적인 환경 제공과 격려가 필요합니다.';
        }

        return interpretation;
    }

    // AI 분석이 없으면 대기 메시지 (텍스트만)
    console.log('⚠️ 나무 그림 분석 데이터 없음 - 대기 메시지 표시');
    return '🤖 AI가 나무 그림을 분석하고 있습니다. 성장 욕구와 생명력에 대한 상세한 분석을 곧 제공하겠습니다.';
}

/**
 * 상세한 사람 그림 해석 생성 (AI 그림별 해석 사용)
 */
function generateDetailedPersonInterpretation(aiResult, test) {
    console.log('👤 사람 그림 해석 생성 시작');
    console.log('aiResult.personInterpretation:', aiResult.personInterpretation?.substring(0, 100) + '...');
    
    // 사람 그림 전용 해석 데이터 우선 사용
    if (aiResult.personInterpretation && 
        aiResult.personInterpretation.trim() && 
        aiResult.personInterpretation.length > 30 &&
        !aiResult.personInterpretation.includes('AI가 사람 그림을 분석하고 있습니다')) {

        console.log('✅ 사람 그림 전용 해석 사용');
        
        // 학생 답변 데이터 추가 분석
        let interpretation = aiResult.personInterpretation;
        
        // 사람 그림 관련 학생 답변 추가 분석
        if (test.answers?.person || test.questionsAndAnswers?.person) {
            const personAnswers = test.answers?.person || test.questionsAndAnswers?.person;
            console.log('👤 사람 그림 관련 학생 답변 확인:', Object.keys(personAnswers).length);
            
            // 사람에 대한 감정/관계 관련 반응 분석
            const answersText = Object.values(personAnswers).map(item => 
                typeof item === 'object' ? item.answer : item
            ).join(' ').toLowerCase();
            
            if (answersText.includes('친구') || answersText.includes('가족') || answersText.includes('좋아하는')) {
                interpretation += '\n💡 학생 답변 분석: 대인관계에 대한 긍정적 인식이 드러나며, 타인과의 유대감 형성에 관심을 보입니다.';
            } else if (answersText.includes('혼자') || answersText.includes('외로운') || answersText.includes('무서운')) {
                interpretation += '\n💡 학생 답변 분석: 관계에 대한 불안감이나 고립감이 드러나며, 사회적 지원과 관계 기술 향상이 도움이 될 수 있습니다.';
            } else if (answersText.includes('나') || answersText.includes('자신') || answersText.includes('자기')) {
                interpretation += '\n💡 학생 답변 분석: 자아에 대한 인식과 자기 정체성 형성에 관심을 보이며, 자기 이해가 깊어지고 있습니다.';
            } else if (answersText.includes('도움') || answersText.includes('돕는') || answersText.includes('착한')) {
                interpretation += '\n💡 학생 답변 분석: 타인에 대한 배려심과 도덕적 가치관이 잘 형성되어 있으며, 친사회적 행동에 대한 관심을 보입니다.';
            } else if (answersText) {
                interpretation += '\n💡 학생 답변 분석: 사람에 대한 학생의 개인적인 경험과 관계관이 그림에 반영되어 있습니다.';
            }
        }
        
        return interpretation;
    }

    // 백업: 자아 투영 분석을 사람 그림 맥락으로 변환
    if (aiResult.selfProjection?.analysis && 
        aiResult.selfProjection.analysis.trim() && 
        aiResult.selfProjection.analysis.length > 30) {

        console.log('🔄 자아 투영 분석을 사람 그림 맥락으로 변환');
        
        // 사람 그림 맥락에 맞게 해석 추가
        let interpretation = '사람 그림은 자아상과 대인관계를 나타냅니다. ';
        interpretation += aiResult.selfProjection.analysis;

        // 자아상 관련 해석 추가
        const score = aiResult.selfProjection?.score || 5;
        if (score >= 7) {
            interpretation += ' 자아상이 긍정적으로 형성되어 있으며, 대인관계에서도 건강한 상호작용을 보입니다.';
        } else if (score >= 5) {
            interpretation += ' 자아 정체성 형성 과정에 있으며, 지지와 격려를 통해 자신감을 키워나가고 있습니다.';
        } else {
            interpretation += ' 자존감 증진을 위한 성공 경험과 무조건적인 수용이 필요합니다.';
        }

        return interpretation;
    }

    // AI 분석이 없으면 대기 메시지 (텍스트만)
    console.log('⚠️ 사람 그림 분석 데이터 없음 - 대기 메시지 표시');
    return '🤖 AI가 사람 그림을 분석하고 있습니다. 자아상과 대인관계에 대한 상세한 분석을 곧 제공하겠습니다.';
}

/**
 * 학교 지원방안 목록 생성 (AI 우선)
 */
function generateSchoolSupportList(aiResult, test) {
    console.log('=== generateSchoolSupportList 호출 ===');
    console.log('aiResult.schoolSupportSuggestions:', aiResult.schoolSupportSuggestions);
    console.log('schoolSupportSuggestions 타입:', typeof aiResult.schoolSupportSuggestions);

    // AI에서 추출된 학교 지원방안 사용 (우선순위 1)
    if (aiResult.schoolSupportSuggestions && 
        !aiResult.schoolSupportSuggestions.includes?.('AI가 학교에서의 지원방안을 분석하고 있습니다')) {
        
        console.log('✅ AI 학교 지원방안 사용');
        
        // 문자열인 경우 리스트 형태로 변환
        if (typeof aiResult.schoolSupportSuggestions === 'string') {
            // 먼저 텍스트 내부의 숫자 패턴으로 분리 시도
            let processedText = aiResult.schoolSupportSuggestions;
            processedText = processedText.replace(/(\.)(\s*)(\d+)\./g, '$1\n$3.');
            
            const suggestions = processedText
                .split('\n')
                .filter(line => line.trim() && !line.includes('**') && line.length > 10)
                .map(line => line.replace(/^[-*•]\s*/, '').replace(/^\d+\.\s*/, '').trim()) // 🔧 숫자 제거
                .slice(0, 4); // 최대 4개까지
                
            if (suggestions.length > 0) {
                return `<ul class="support-list">${suggestions.map(support => `<li>${support}</li>`).join('')}</ul>`;
            }
        }
        
        // 배열인 경우 그대로 사용
        if (Array.isArray(aiResult.schoolSupportSuggestions) && aiResult.schoolSupportSuggestions.length > 0) {
            return `<ul class="support-list">${aiResult.schoolSupportSuggestions.slice(0, 4).map(support => `<li>${support}</li>`).join('')}</ul>`;
        }
        
        // 기타 형태인 경우 그대로 표시
        return aiResult.schoolSupportSuggestions;
    }

    // 대안: 다른 분석 영역에서 학교 관련 권장사항 추출 (우선순위 2)
    const supports = [];

    if (aiResult.developmentalLevel?.recommendations && aiResult.developmentalLevel.recommendations.trim() && aiResult.developmentalLevel.recommendations.length > 20) {
        supports.push(aiResult.developmentalLevel.recommendations);
    } 

    if (aiResult.emotionalExpression?.recommendations && aiResult.emotionalExpression.recommendations.trim() && aiResult.emotionalExpression.recommendations.length > 20) {
        supports.push(aiResult.emotionalExpression.recommendations);
    } 

    if (aiResult.selfProjection?.recommendations && aiResult.selfProjection.recommendations.trim() && aiResult.selfProjection.recommendations.length > 20) {
        supports.push(aiResult.selfProjection.recommendations);
    } 

    if (aiResult.environmentalPerception?.recommendations && aiResult.environmentalPerception.recommendations.trim() && aiResult.environmentalPerception.recommendations.length > 20) {
        supports.push(aiResult.environmentalPerception.recommendations);
    }

    // 대안 지원방안이 있으면 사용
    if (supports.length > 0) {
        console.log('✅ 대안 지원방안 사용');
        const finalSupports = supports.slice(0, 3); // 최대 3개
        return `<ul class="support-list">${finalSupports.map(support => `<li>${support}</li>`).join('')}</ul>`;
    }

    // AI 분석이 없으면 대기 메시지 (텍스트만)
    console.log('⚠️ AI 학교 지원방안 없음 - 대기 메시지 표시');
    return '🤖 AI가 학교에서의 구체적인 지도방안을 분석하고 있습니다. 교실에서 어떤 지원을 해주셔야 하는지 곧 제공하겠습니다.';
}

/**
 * 가정 지원방안 목록 생성 (AI 완전 의존 버전)
 */
function generateHomeSupportList(aiResult, test) {
    console.log('=== generateHomeSupportList 호출 ===');
    console.log('aiResult.homeSupportSuggestions:', aiResult.homeSupportSuggestions);
    console.log('homeSupportSuggestions 타입:', typeof aiResult.homeSupportSuggestions);

    // AI에서 추출된 가정 지원방안 사용
    if (aiResult.homeSupportSuggestions && 
        !aiResult.homeSupportSuggestions.includes?.('AI가 가정 지원방안을 분석하고 있습니다')) {

        console.log('AI 지원방안 사용');
        return formatAIHomeSupportSuggestions(aiResult.homeSupportSuggestions);
    }

    // AI 분석이 없으면 대기 메시지 (텍스트만)
    console.log('AI 지원방안 없음 - 대기 메시지 표시');
    return '🤖 AI가 가정에서의 구체적인 지원방안을 분석하고 있습니다. 학부모님이 어떤 지원을 해주셔야 하는지 곧 제공하겠습니다.';
}

/**
 * 질문과 답변 표시 생성 함수
 */
function generateQuestionsAnswersDisplay(test) {
    let html = '';

    try {
        // 답변 데이터 확인
        if (test.answers || test.questionsAndAnswers) {
            const answersData = test.answers || test.questionsAndAnswers;

            // 각 그림 타입별로 질문/답변 표시
            const drawingTypes = [
                { key: 'house', title: '집 그림', icon: '🏠' },
                { key: 'tree', title: '나무 그림', icon: '🌳' },
                { key: 'person', title: '사람 그림', icon: '👤' }
            ];

            drawingTypes.forEach(drawing => {
                if (answersData[drawing.key]) {
                    html += `
                        <div class="qa-section">
                            <h5>${drawing.icon} ${drawing.title} 관련 질문과 답변</h5>
                            <div class="qa-items">
                    `;

                    Object.entries(answersData[drawing.key]).forEach(([index, data]) => {
                        if (typeof data === 'object' && data.question && data.answer) {
                            html += `
                                <div class="qa-item">
                                    <div class="question">
                                        <span class="q-label">Q:</span>
                                        <span class="q-text">${data.question}</span>
                                    </div>
                                    <div class="answer">
                                        <span class="a-label">A:</span>
                                        <span class="a-text">${data.answer}</span>
                                    </div>
                                </div>
                            `;
                        } else if (typeof data === 'string') {
                            html += `
                                <div class="qa-item">
                                    <div class="answer">
                                        <span class="a-label">답변 ${parseInt(index) + 1}:</span>
                                        <span class="a-text">${data}</span>
                                    </div>
                                </div>
                            `;
                        }
                    });

                    html += `
                            </div>
                        </div>
                    `;
                }
            });
        } else {
            html = `
                <div class="no-qa-data">
                    <i class='bx bx-info-circle'></i>
                    <p>저장된 질문과 답변 데이터가 없습니다.</p>
                </div>
            `;
        }

        if (html === '') {
            html = `
                <div class="no-qa-data">
                    <i class='bx bx-info-circle'></i>
                    <p>질문과 답변 데이터를 불러올 수 없습니다.</p>
                </div>
            `;
        }

    } catch (error) {
        console.error('질문/답변 표시 생성 오류:', error);
        html = `
            <div class="no-qa-data">
                <i class='bx bx-error'></i>
                <p>질문과 답변 데이터 처리 중 오류가 발생했습니다.</p>
            </div>
        `;
    }

    return html;
}

// =================================================================
// 그림 모달 및 다운로드 함수들
// =================================================================

/**
 * 그림 모달 표시 함수 (개선된 버전)
 */
function showDrawingModal(imageSrc, title) {
    console.log('그림 모달 표시:', title, imageSrc?.substring(0, 50));

    // 기존 모달이 있으면 제거
    const existingModal = document.getElementById('drawing-modal');
    if (existingModal) {
        existingModal.remove();
    }

    // 이미지 소스 정리 (HTML 디코딩)
    const cleanImageSrc = imageSrc
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&gt;/g, '>')
        .replace(/&lt;/g, '<');

    // 새 모달 생성
    const modal = document.createElement('div');
    modal.id = 'drawing-modal';
    modal.className = 'drawing-modal';
    modal.onclick = closeDrawingModal;
    
    // 현재 스크롤 위치를 고려한 절대 위치 설정 (교사용 모달 방식 적용)
    const currentScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const currentScrollLeft = window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    console.log('교사용 그림 모달 표시 - 현재 스크롤 위치:', { currentScrollTop, currentScrollLeft, viewportWidth, viewportHeight });
    
    // position: absolute로 현재 뷰포트 위치에 모달 배치
    modal.style.cssText = `
        position: absolute !important;
        top: ${currentScrollTop}px !important;
        left: ${currentScrollLeft}px !important;
        width: ${viewportWidth}px !important;
        height: ${viewportHeight}px !important;
        background: rgba(0, 0, 0, 0.8) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        z-index: 10000 !important;
        padding: 20px !important;
        box-sizing: border-box !important;
        margin: 0 !important;
        border: none !important;
        outline: none !important;
    `;

    modal.innerHTML = `
        <div class="modal-content" onclick="event.stopPropagation()">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="close-btn" onclick="closeDrawingModal()">
                    <i class='bx bx-x'></i>
                </button>
            </div>
            <div class="modal-body">
                <img src="${cleanImageSrc}" alt="${title}" 
                     style="max-width: 100%; max-height: 80vh; object-fit: contain;"
                     onerror="this.parentElement.innerHTML='<p>그림을 불러올 수 없습니다.</p>'">
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    
    // 모달 표시 시 body 스크롤 막기
    document.body.style.overflow = 'hidden';
}

/**
 * 그림 모달 닫기 함수 (개선된 버전)
 */
function closeDrawingModal() {
    const modal = document.getElementById('drawing-modal');
    if (modal) {
        // 모달 닫힘 시 body 스크롤 복원
        document.body.style.overflow = '';
        modal.remove();
    }
}

/**
 * HTP 질문과 답변을 txt 파일로 다운로드 (개선된 버전)
 */
function downloadHTPData(testId) {
    const test = typeof window.OverviewModule !== 'undefined' ? 
        window.OverviewModule.state.htpTests.find(t => t.id === testId) : null;

    if (!test) {
        alert('검사 데이터를 찾을 수 없습니다.');
        return;
    }

    const student = test.studentInfo;

    // 질문과 답변을 포함하는 텍스트 생성
    let content = `HTP 검사 질문과 답변\n`;
    content += `=============================================\n\n`;

    content += `학생: ${student.grade}학년 ${student.class}반 ${student.number}번 ${student.name}\n`;
    content += `검사일: ${formatDateKorean(test.date)}\n\n`;

    // 실제 응답이 있는지 확인 (여러 위치에서 검색)
    let answersData = null;
    let hasResponses = false;

    // 1. test.answers 또는 test.questionsAndAnswers에서 검색
    if (test.answers || test.questionsAndAnswers) {
        answersData = test.answers || test.questionsAndAnswers;
        hasResponses = true;
    }
    // 2. test.responses에서도 검색 (구버전 호환성)
    else if (test.responses && Object.keys(test.responses).length > 0) {
        answersData = test.responses;
        hasResponses = true;
    }

    if (hasResponses && answersData) {
        // 각 그림 타입별로 질문과 답변 정리
        const drawingTypes = [
            { key: 'house', title: '집 그림', icon: '🏠' },
            { key: 'tree', title: '나무 그림', icon: '🌳' },
            { key: 'person', title: '사람 그림', icon: '👤' }
        ];

        let questionCount = 1;

        drawingTypes.forEach(drawing => {
            if (answersData[drawing.key]) {
                content += `\n=== ${drawing.icon} ${drawing.title} 관련 질문과 답변 ===\n`;

                Object.entries(answersData[drawing.key]).forEach(([index, data]) => {
                    if (typeof data === 'object' && data.question && data.answer) {
                        content += `${questionCount}. ${data.question}\n`;
                        content += `답변: ${data.answer}\n\n`;
                        questionCount++;
                    } else if (typeof data === 'string' && data.trim()) {
                        content += `${questionCount}. (질문 정보 없음)\n`;
                        content += `답변: ${data}\n\n`;
                        questionCount++;
                    }
                });
            }
        });

        // test.responses 타입 (구버전)인 경우
        if (!answersData.house && !answersData.tree && !answersData.person) {
            Object.entries(answersData).forEach(([question, answer], index) => {
                content += `${index + 1}. ${question}\n`;
                content += `답변: ${answer || '(답변 없음)'}\n\n`;
            });
        }

        // 질문이 하나도 없으면 기본 질문 사용
        if (questionCount === 1) {
            content += `※ 주의: 구조화된 질문/답변 데이터가 없어 원본 데이터를 표시합니다.\n\n`;
            content += `원본 데이터:\n${JSON.stringify(answersData, null, 2)}\n\n`;
        }
    } else {
        // 저장된 응답이 없는 경우 기본 질문들 제시
        content += `※ 주의: 저장된 응답 데이터가 없어 기본 HTP 질문들을 제시합니다.\n`;
        content += `※ 실제 학생 응답은 검사 시 별도로 기록해주세요.\n\n`;

        // 그림별로 기본 질문 정리
        const defaultQuestionsByType = {
            house: [
                "집을 그릴 때 어떤 기분이었나요?",
                "이 집에는 누가 살고 있나요?",
                "이 집에서 가장 좋아하는 곳은 어디인가요?",
                "이 집은 행복한 집인가요?",
                "누구의 집인가요?"
            ],
            tree: [
                "나무를 그릴 때 어떤 기분이었나요?",
                "이 나무는 몇 살 정도일까요?",
                "이 나무가 사람이라면 남자일까요, 여자일까요?",
                "이 나무는 어떤 계절인가요?",
                "이 나무는 살아있나요?",
                "이 나무가 느끼는 기분은 어떨까요?"
            ],
            person: [
                "사람을 그릴 때 어떤 기분이었나요?",
                "이 사람은 누구인가요?",
                "이 사람은 몇 살 정도인가요?",
                "이 사람은 지금 무엇을 하고 있나요?",
                "이 사람의 기분은 어떤가요?",
                "이 사람은 남자인가요, 여자인가요?"
            ]
        };

        let questionNumber = 1;
        Object.entries(defaultQuestionsByType).forEach(([type, questions]) => {
            const typeLabel = type === 'house' ? '🏠 집 그림' : type === 'tree' ? '🌳 나무 그림' : '👤 사람 그림';
            content += `\n=== ${typeLabel} 관련 질문 ===\n`;

            questions.forEach(question => {
                content += `${questionNumber}. ${question}\n`;
                content += `답변: (학생 응답을 기록해주세요)\n\n`;
                questionNumber++;
            });
        });

        // 추가 정보가 있다면 포함
        if (test.analysis) {
            content += `\n--- 기존 분석 정보 ---\n`;
            content += `${test.analysis}\n`;
        }
    }

    // 파일 다운로드
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HTP질문답변_${student.grade}${student.class}반_${student.number}번_${student.name}_${formatDateKorean(test.date).replace(/[년월일\s]/g, '')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log('HTP 질문답변 txt 다운로드 완료 - 응답 데이터:', hasResponses ? '있음' : '없음');
}

/**
 * HTP 재분석 기능 (개선된 버전)
 */
            async function regenerateHTPAnalysis(testId) {
                // 새로운 시스템 우선 사용
                if (typeof regenerateHTPAnalysisNew === 'function') {
                    return await regenerateHTPAnalysisNew(testId);
                }
                
                // 기존 시스템 fallback
                if (!confirm('🎨 마음그림여행 분석을 새로 생성하시겠습니까?\n\n⚠️ 주의사항:\n- 기존 분석 결과가 완전히 삭제됩니다\n- 종합분석보고서도 함께 삭제됩니다\n- 새로운 AI 분석이 진행됩니다\n- 몇 분 정도 소요될 수 있습니다')) {
                    return;
                }

                try {
                    console.log(`🔄 HTP 재분석 시작: ${testId}`);

                    // 1. 학생 정보 찾기 (종합보고서 삭제를 위해)
                    let studentNumber = null;
                    let studentInfo = null;
                    if (typeof window.OverviewModule !== 'undefined' && window.OverviewModule.state) {
                        const htpTest = window.OverviewModule.state.htpTests.find(t => t.id === testId);
                        if (htpTest && htpTest.studentInfo && htpTest.studentInfo.number) {
                            studentNumber = htpTest.studentInfo.number;
                            studentInfo = htpTest.studentInfo; // 🔧 전체 학생 정보 보존
                            console.log(`📋 학생 정보 확인: ${studentNumber}번 (${studentInfo.school} ${studentInfo.grade}학년 ${studentInfo.class}반)`);
                        }
                    }

                    // 2. 기존 HTP 분석 결과 삭제 (학교별 고유 식별자 포함)
                    if (typeof window.deleteAIAnalysisResult === 'function') {
                        console.log(`🗑️ 기존 HTP 분석 결과 삭제 중: ${testId}`);

                        const deleteSuccess = await window.deleteAIAnalysisResult(testId, 'htp', studentInfo);
                        if (deleteSuccess) {
                            console.log(`✅ 기존 HTP 분석 결과 삭제 완료: ${testId}`);
                        } else {
                            console.warn(`⚠️ 기존 HTP 분석 결과 삭제 실패 (계속 진행): ${testId}`);
                        }
                    }

                    // 3. 캐시에서도 삭제
                    if (typeof window.OverviewModule !== 'undefined' && window.OverviewModule.state) {
                        delete window.OverviewModule.state.aiResults[`${testId}_htp`];
                        console.log(`🗑️ HTP 분석 결과 캐시 삭제 완료: ${testId}`);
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

                    // 5. 재분석 수행 (showHTPDetail 함수가 자동으로 분석 수행)
                    console.log(`🔄 HTP 재분석 실행: ${testId}`);
                    await showHTPDetail(testId);

                    console.log(`✅ HTP 재분석 완료: ${testId}`);

                    // 성공 메시지 (약간의 지연 후)
                    setTimeout(() => {
                        // 저장 상태 재확인
                        if (typeof window.loadAIAnalysisResult === 'function') {
                            window.loadAIAnalysisResult(testId, 'htp').then(result => {
                                if (result) {
                                                                         alert('✅ 마음그림여행 (HTP 검사) 재분석이 완료되었습니다!\n새로운 AI 분석 결과가 저장되었습니다.\n\n📋 종합분석보고서가 삭제되었으므로, 검사 현황에서 다시 생성해주세요.');
                                } else {
                                    alert('⚠️ HTP 재분석은 완료되었지만 저장 상태를 확인할 수 없습니다.\n결과가 표시되지 않으면 페이지를 새로고침해주세요.');
                                }
                            }).catch(error => {
                                console.error('재분석 결과 확인 오류:', error);
                                                                 alert('✅ 마음그림여행 (HTP 검사) 재분석이 완료되었습니다!\n(저장 상태 확인 중 오류 발생)\n\n📋 종합분석보고서가 삭제되었으므로, 검사 현황에서 다시 생성해주세요.');
                            });
                        } else {
                                                         alert('✅ 마음그림여행 (HTP 검사) 재분석이 완료되었습니다!\n\n📋 종합분석보고서가 삭제되었으므로, 검사 현황에서 다시 생성해주세요.');
                        }
                    }, 2000);

                } catch (error) {
                    console.error(`❌ HTP 재분석 오류: ${testId}`, error);
                    alert(`❌ 재분석 중 오류가 발생했습니다.\n\n오류 내용: ${error.message}\n\n다시 시도해주세요.`);
                }
            }
            
// =================================================================
// 유틸리티 함수들
// =================================================================


// =================================================================
// 전역 함수로 노출 (HTP 전용)
// =================================================================

window.showHTPDetail = showHTPDetail;
window.regenerateHTPAnalysis = regenerateHTPAnalysis;
window.downloadHTPData = downloadHTPData;
window.showDrawingModal = showDrawingModal;
window.closeDrawingModal = closeDrawingModal;
window.triggerHTPAutoAnalysis = triggerHTPAutoAnalysis;
window.performAdvancedHTPAnalysis = performAdvancedHTPAnalysis;

// HTP 전용 지원 함수들도 노출
window.generateEmotionalGuidance = generateEmotionalGuidance;
window.generateCognitiveGuidance = generateCognitiveGuidance;
window.generateSocialGuidance = generateSocialGuidance;
window.generateSelfConceptGuidance = generateSelfConceptGuidance;
window.generateAIBasedStrengthsList = generateAIBasedStrengthsList;
window.generateAIBasedAttentionList = generateAIBasedAttentionList;
window.formatAIHomeSupportSuggestions = formatAIHomeSupportSuggestions;
window.generateComprehensiveAnalysis = generateComprehensiveAnalysis;
window.generateHomeSupportList = generateHomeSupportList;
window.generateSchoolSupportList = generateSchoolSupportList;
window.generateDetailedHouseInterpretation = generateDetailedHouseInterpretation;
window.generateDetailedTreeInterpretation = generateDetailedTreeInterpretation;
window.generateDetailedPersonInterpretation = generateDetailedPersonInterpretation;
window.generateQuestionsAnswersDisplay = generateQuestionsAnswersDisplay;


/**
 * HTP 교사용 보고서 인쇄 (성격검사와 동일한 방식)
 */
function printHTPTeacherReport() {
    window.printReportBySelector('.htp-professional-report');
}

window.printHTPTeacherReport = printHTPTeacherReport;

console.log('✅ t-htp.js 파일 로드 완료 - HTP 검사 전용 기능들');