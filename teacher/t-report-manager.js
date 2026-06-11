// =================================================================
// 🔧 교사용 결과보고서 시스템 v2.0 - 완전 재구성
// =================================================================
// 
// 📋 핵심 원칙:
// 1. 모든 보고서는 Firestore에만 저장 (캐시 사용 금지)
// 2. 종합분석은 SCT+HTP 완료 시에만 자동 생성
// 3. 각 학교별 완전 분리된 데이터 관리
// 4. 명확한 생성/삭제/조회 API
// =================================================================

/**
 * 🏗️ 교사용 결과보고서 관리자 클래스
 */
class TeacherReportManager {
    constructor() {
        this.firebaseDB = window.db;
        // 📋 교사용 결과보고서 관리자 초기화 완료
    }

    /**
     * 🔑 학교별 고유 문서 ID 생성
     */
    generateUniqueDocId(studentInfo, testId = null, reportType) {
        const sanitizedSchool = studentInfo.school.replace(/[^a-zA-Z0-9가-힣]/g, '');
        
        if (reportType === 'comprehensive') {
            return `comprehensive_${sanitizedSchool}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}`;
        } else {
            return `${sanitizedSchool}_${studentInfo.grade}_${studentInfo.class}_${studentInfo.number}_${testId}_${reportType}`;
        }
    }

    /**
     * 📝 AI 분석 결과 저장 (SCT/HTP)
     */
    async saveAnalysisReport(testId, reportType, analysisResult, studentInfo) {
        try {
            const docId = this.generateUniqueDocId(studentInfo, testId, reportType);
            
            const reportData = {
                testId: testId,
                reportType: reportType,
                analysisResult: analysisResult,
                studentInfo: studentInfo,
                createdAt: new Date().toISOString(),
                lastUpdated: new Date().toISOString()
            };

            const docRef = doc(this.firebaseDB, "ai_analysis_results", docId);
            await setDoc(docRef, reportData);
            
            // ✅ 분석 보고서 저장 완료 (로그 제거)
            return true;
            
        } catch (error) {
            console.error(`❌ ${reportType.toUpperCase()} 분석 보고서 저장 실패:`, error);
            return false;
        }
    }

    /**
     * 📖 AI 분석 결과 조회 (SCT/HTP)
     */
    async loadAnalysisReport(testId, reportType, studentInfo, forceReload = false) {
        try {
            const docId = this.generateUniqueDocId(studentInfo, testId, reportType);
            
            if (forceReload) {
                console.log(`🔄 ${reportType.toUpperCase()} 분석 보고서 강제 리로드: ${docId}`);
            }
            
            const docRef = doc(this.firebaseDB, "ai_analysis_results", docId);
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
                const data = docSnap.data();
                if (forceReload) {
                    console.log(`✅ ${reportType.toUpperCase()} 분석 보고서 강제 로드 완료:`, {
                        docId,
                        hasReportDate: !!data.analysisResult?.reportDate,
                        hasRegenerationId: !!data.analysisResult?.regenerationId,
                        regeneratedAt: data.analysisResult?.regeneratedAt
                    });
                }
                return data.analysisResult;
            } else {
                if (forceReload) {
                    console.warn(`⚠️ ${reportType.toUpperCase()} 분석 보고서 없음 (강제 리로드): ${docId}`);
                }
                return null;
            }
            
        } catch (error) {
            console.error(`❌ ${reportType.toUpperCase()} 분석 보고서 로드 실패:`, error);
            return null;
        }
    }

    /**
     * 🗑️ AI 분석 결과 삭제 (SCT/HTP)
     */
    async deleteAnalysisReport(testId, reportType, studentInfo) {
        try {
            const docId = this.generateUniqueDocId(studentInfo, testId, reportType);
            const docRef = doc(this.firebaseDB, "ai_analysis_results", docId);
            await deleteDoc(docRef);
            
            // ✅ 분석 보고서 삭제 완료 (로그 제거)
            return true;
            
        } catch (error) {
            if (error.code === 'not-found') {
                console.log(`ℹ️ ${reportType.toUpperCase()} 분석 보고서 없음 (이미 삭제됨): ${studentInfo.name}`);
                return true;
            }
            console.error(`❌ ${reportType.toUpperCase()} 분석 보고서 삭제 실패:`, error);
            return false;
        }
    }

    /**
     * 📝 종합분석 보고서 저장
     */
    async saveComprehensiveReport(studentInfo, comprehensiveData) {
        try {
            const docId = this.generateUniqueDocId(studentInfo, null, 'comprehensive');
            
            const reportData = {
                studentInfo: studentInfo,
                comprehensiveData: comprehensiveData,
                createdAt: new Date().toISOString(),
                lastUpdated: new Date().toISOString()
            };

            const docRef = doc(this.firebaseDB, "comprehensive_reports", docId);
            await setDoc(docRef, reportData);
            
            console.log(`✅ 종합분석 보고서 저장 완료: ${studentInfo.name} (${docId})`);
            return true;
            
        } catch (error) {
            console.error(`❌ 종합분석 보고서 저장 실패:`, error);
            return false;
        }
    }

    /**
     * 📖 종합분석 보고서 조회
     */
    async loadComprehensiveReport(studentInfo) {
        try {
            const docId = this.generateUniqueDocId(studentInfo, null, 'comprehensive');
            const docRef = doc(this.firebaseDB, "comprehensive_reports", docId);
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
                const data = docSnap.data();
                // ✅ 종합분석 보고서 로드 완료 (로그 제거)
                return data.comprehensiveData;
            } else {
                // ℹ️ 종합분석 보고서 없음 (로그 제거)
                return null;
            }
            
        } catch (error) {
            console.error(`❌ 종합분석 보고서 로드 실패:`, error);
            return null;
        }
    }

    /**
     * 🗑️ 종합분석 보고서 삭제
     */
    async deleteComprehensiveReport(studentInfo) {
        try {
            const docId = this.generateUniqueDocId(studentInfo, null, 'comprehensive');
            const docRef = doc(this.firebaseDB, "comprehensive_reports", docId);
            await deleteDoc(docRef);
            
            // ✅ 종합분석 보고서 삭제 완료 (로그 제거)
            return true;
            
        } catch (error) {
            if (error.code === 'not-found') {
                console.log(`ℹ️ 종합분석 보고서 없음 (이미 삭제됨): ${studentInfo.name}`);
                return true;
            }
            console.error(`❌ 종합분석 보고서 삭제 실패:`, error);
            return false;
        }
    }

    /**
     * 🔄 학생의 모든 보고서 삭제
     */
    async deleteAllStudentReports(studentInfo) {
        try {
            console.log(`🗑️ ${studentInfo.name} 학생의 모든 보고서 삭제 시작`);
            
            let deleteCount = 0;
            
            // SCT 검사 결과들 삭제 (검사 기록 + AI 분석 결과)
            const sctTests = window.OverviewModule?.state?.sctTests?.filter(t => 
                (t.student?.number == studentInfo.number || String(t.student?.number) == String(studentInfo.number)) &&
                t.student?.school === studentInfo.school &&
                (t.student?.grade == studentInfo.grade || String(t.student?.grade) == String(studentInfo.grade)) &&
                t.student?.class === studentInfo.class
            ) || [];

            for (const sctTest of sctTests) {
                // SCT AI 분석 결과만 삭제 (검사 기록 자체는 유지)
                const deleted = await this.deleteAnalysisReport(sctTest.id, 'sct', studentInfo);
                if (deleted) deleteCount++;
            }

            // HTP 검사 결과들 삭제 (검사 기록 + AI 분석 결과)
            const htpTests = window.OverviewModule?.state?.htpTests?.filter(t => 
                (t.studentInfo?.number == studentInfo.number || String(t.studentInfo?.number) == String(studentInfo.number)) &&
                t.studentInfo?.school === studentInfo.school &&
                (t.studentInfo?.grade == studentInfo.grade || String(t.studentInfo?.grade) == String(studentInfo.grade)) &&
                t.studentInfo?.class === studentInfo.class
            ) || [];

            for (const htpTest of htpTests) {
                // HTP AI 분석 결과만 삭제 (검사 기록 자체는 유지)
                const deleted = await this.deleteAnalysisReport(htpTest.id, 'htp', studentInfo);
                if (deleted) deleteCount++;
            }

            // 종합분석 보고서 삭제
            const comprehensiveDeleted = await this.deleteComprehensiveReport(studentInfo);
            if (comprehensiveDeleted) deleteCount++;

            console.log(`✅ ${studentInfo.name} 학생 보고서 삭제 완료: ${deleteCount}개 문서 삭제됨`);
            return deleteCount;
            
        } catch (error) {
            console.error(`❌ ${studentInfo.name} 학생 보고서 삭제 실패:`, error);
            return 0;
        }
    }

    /**
     * 📊 학생의 보고서 상태 확인 (UI용)
     */
    async getStudentReportStatus(studentInfo) {
        try {
            const status = {
                sct: false,
                htp: false,
                comprehensive: false,
                sctReports: [],
                htpReports: []
            };

            // SCT 보고서 확인
            const sctTests = window.OverviewModule?.state?.sctTests?.filter(t => 
                t.student.number == studentInfo.number &&
                t.student.school === studentInfo.school &&
                t.student.grade == studentInfo.grade &&
                t.student.class == studentInfo.class
            ) || [];

            for (const sctTest of sctTests) {
                const analysis = await this.loadAnalysisReport(sctTest.id, 'sct', studentInfo);
                if (analysis) {
                    status.sct = true;
                    status.sctReports.push({
                        testId: sctTest.id,
                        analysis: analysis
                    });
                }
            }

            // HTP 보고서 확인
            const htpTests = window.OverviewModule?.state?.htpTests?.filter(t => 
                t.studentInfo.number == studentInfo.number &&
                t.studentInfo.school === studentInfo.school &&
                t.studentInfo.grade == studentInfo.grade &&
                t.studentInfo.class == studentInfo.class
            ) || [];

            for (const htpTest of htpTests) {
                const analysis = await this.loadAnalysisReport(htpTest.id, 'htp', studentInfo);
                if (analysis) {
                    status.htp = true;
                    status.htpReports.push({
                        testId: htpTest.id,
                        analysis: analysis
                    });
                }
            }

            // 종합분석 보고서 확인
            const comprehensive = await this.loadComprehensiveReport(studentInfo);
            if (comprehensive) {
                status.comprehensive = true;
                status.comprehensiveReport = comprehensive;
            }

            return status;
            
        } catch (error) {
            console.error(`❌ ${studentInfo.name} 학생 보고서 상태 확인 실패:`, error);
            return {
                sct: false,
                htp: false,
                comprehensive: false,
                sctReports: [],
                htpReports: []
            };
        }
    }

    /**
     * 🤖 개별 분석 보고서 생성 (SCT/HTP)
     */
    async generateAnalysisReport(testId, reportType, studentInfo) {
        try {
            // 🔄 분석 보고서 생성 시작 (로그 간소화)
            
            // 기존 분석 결과가 있는지 확인
            const existingReport = await this.loadAnalysisReport(testId, reportType, studentInfo);
            if (existingReport) {
                // ✅ 분석 보고서 이미 존재 (로그 간소화)
                return existingReport;
            }
            
            // 검사 데이터 찾기
            let testData = null;
            if (reportType === 'sct') {
                testData = window.OverviewModule?.state?.sctTests?.find(t => t.id === testId);
            } else if (reportType === 'htp') {
                testData = window.OverviewModule?.state?.htpTests?.find(t => t.id === testId);
            }
            
            if (!testData) {
                throw new Error(`${reportType.toUpperCase()} 검사 데이터를 찾을 수 없습니다: ${testId}`);
            }
            
            // AI 분석 수행
            let analysisResult = null;
            if (reportType === 'sct') {
                if (window.SCTModule && window.SCTModule.analysis && typeof window.SCTModule.analysis.performAdvancedSCTAnalysis === 'function') {
                    analysisResult = await window.SCTModule.analysis.performAdvancedSCTAnalysis(testData);
                } else if (typeof window.performAdvancedSCTAnalysis === 'function') {
                    analysisResult = await window.performAdvancedSCTAnalysis(testData);
                } else if (typeof window.performSCTAnalysis === 'function') {
                    analysisResult = await window.performSCTAnalysis(testData);
                } else {
                    throw new Error('SCT 분석 함수를 찾을 수 없습니다');
                }
            } else if (reportType === 'htp') {
                if (typeof window.performAdvancedHTPAnalysis === 'function') {
                    analysisResult = await window.performAdvancedHTPAnalysis(testData);
                } else if (window.HTPModule && typeof window.HTPModule.performAdvancedHTPAnalysis === 'function') {
                    analysisResult = await window.HTPModule.performAdvancedHTPAnalysis(testData);
                } else {
                    throw new Error('HTP 분석 함수를 찾을 수 없습니다');
                }
            } else {
                throw new Error(`알 수 없는 분석 타입: ${reportType}`);
            }
            
            if (analysisResult) {
                // 결과 저장
                await this.saveAnalysisReport(testId, reportType, analysisResult, studentInfo);
                // ✅ 분석 보고서 생성 완료 (로그 간소화)
                return analysisResult;
            }
            
            return null;
            
        } catch (error) {
            console.error(`❌ ${reportType.toUpperCase()} 분석 보고서 생성 실패:`, error);
            throw error;
        }
    }

    /**
     * 🔄 개별 학생 보고서 생성 (SCT, HTP, 종합분석)
     */
    async generateIndividualReport(studentNumber, reportType) {
        try {
            const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
            if (!student) {
                console.warn(`❌ 학생 번호 ${studentNumber}을 찾을 수 없습니다.`);
                return null;
            }

            if (reportType === 'sct') {
                // SCT 검사 찾기
                const sctTest = window.OverviewModule.state.sctTests?.find(test => 
                    test.student.number == studentNumber && 
                    test.student.school == student.school &&
                    test.student.grade == student.grade &&
                    test.student.class == student.class
                );
                
                if (!sctTest) {
                    console.warn(`❌ ${student.name} 학생의 SCT 검사 결과를 찾을 수 없습니다.`);
                    return null;
                }

                // 기존 SCT 분석 확인
                const existingSCT = await this.loadAnalysisReport(sctTest.id, 'sct', student);
                if (existingSCT) {
                    return existingSCT; // 이미 존재하면 반환
                }

                // 새로운 SCT 분석 생성
                return await this.generateAnalysisReport(sctTest.id, 'sct', student);

            } else if (reportType === 'htp') {
                // HTP 검사 찾기
                const htpTest = window.OverviewModule.state.htpTests?.find(test => 
                    test.studentInfo.number == studentNumber && 
                    test.studentInfo.school == student.school &&
                    test.studentInfo.grade == student.grade &&
                    test.studentInfo.class == student.class
                );
                
                if (!htpTest) {
                    console.warn(`❌ ${student.name} 학생의 HTP 검사 결과를 찾을 수 없습니다.`);
                    return null;
                }

                // 기존 HTP 분석 확인
                const existingHTP = await this.loadAnalysisReport(htpTest.id, 'htp', student);
                if (existingHTP) {
                    return existingHTP; // 이미 존재하면 반환
                }

                // 새로운 HTP 분석 생성
                return await this.generateAnalysisReport(htpTest.id, 'htp', student);

            } else if (reportType === 'comprehensive') {
                // 기존 종합분석 확인
                const existingComprehensive = await this.loadComprehensiveReport(student);
                if (existingComprehensive) {
                    return existingComprehensive; // 이미 존재하면 반환
                }

                // 새로운 종합분석 생성 (SCT, HTP가 모두 있어야 함)
                return await this.generateComprehensiveReportIfReady(student);

            } else {
                console.error(`❌ 알 수 없는 보고서 타입: ${reportType}`);
                return null;
            }

        } catch (error) {
            console.error(`❌ ${reportType} 개별 보고서 생성 오류:`, error);
            return null;
        }
    }

    /**
     * 🤖 종합분석 보고서 자동 생성
     */
    async generateComprehensiveReportIfReady(studentInfo) {
        try {
            console.log(`🔍 ${studentInfo.name} 학생 종합분석 가능 여부 확인`);
            
            // SCT 결과 확인
            const sctTests = window.OverviewModule?.state?.sctTests?.filter(t => 
                t.student.number == studentInfo.number &&
                t.student.school === studentInfo.school &&
                t.student.grade == studentInfo.grade &&
                t.student.class == studentInfo.class
            ) || [];

            // HTP 결과 확인
            const htpTests = window.OverviewModule?.state?.htpTests?.filter(t => 
                t.studentInfo.number == studentInfo.number &&
                t.studentInfo.school === studentInfo.school &&
                t.studentInfo.grade == studentInfo.grade &&
                t.studentInfo.class == studentInfo.class
            ) || [];

            if (sctTests.length === 0 || htpTests.length === 0) {
                console.log(`⚠️ ${studentInfo.name} 학생: SCT 또는 HTP 검사 미완료 (SCT: ${sctTests.length}, HTP: ${htpTests.length})`);
                return false;
            }

            // 최신 검사들의 AI 분석 결과 확인
            const latestSctTest = sctTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];
            const latestHtpTest = htpTests.sort((a, b) => new Date(b.date) - new Date(a.date))[0];

            const sctAnalysis = await this.loadAnalysisReport(latestSctTest.id, 'sct', studentInfo);
            const htpAnalysis = await this.loadAnalysisReport(latestHtpTest.id, 'htp', studentInfo);

            if (!sctAnalysis || !htpAnalysis) {
                console.log(`⚠️ ${studentInfo.name} 학생: SCT 또는 HTP AI 분석 미완료`);
                return false;
            }

            // 종합분석 생성
            console.log(`🤖 ${studentInfo.name} 학생 종합분석 생성 시작`);
            const comprehensiveData = await this.createComprehensiveAnalysis(studentInfo, sctAnalysis, htpAnalysis);
            
            if (comprehensiveData) {
                await this.saveComprehensiveReport(studentInfo, comprehensiveData);
                console.log(`✅ ${studentInfo.name} 학생 종합분석 보고서 자동 생성 완료`);
                return true;
            }

            return false;
            
        } catch (error) {
            console.error(`❌ ${studentInfo.name} 학생 종합분석 생성 실패:`, error);
            return false;
        }
    }

    /**
     * 🧠 종합분석 데이터 생성
     */
    async createComprehensiveAnalysis(studentInfo, sctAnalysis, htpAnalysis) {
        try {
            // 🔧 메인 종합분석 생성 함수 사용 (t-overview.js)
            return await generateComprehensiveReport(studentInfo, sctAnalysis, htpAnalysis);
        } catch (error) {
            console.error('❌ 종합분석 데이터 생성 실패:', error);
            return null;
        }
    }
}

// 🌍 전역 인스턴스 생성
window.TeacherReportManager = new TeacherReportManager();

// =================================================================
// 🎯 새로운 보고서 관리 API 함수들
// =================================================================

/**
 * 📝 개별 학생 보고서 생성 (SCT/HTP/종합분석)
 */
async function generateIndividualReportNew(studentNumber, reportType) {
    console.log(`🚀 개별 ${reportType.toUpperCase()} 보고서 생성 시작: ${studentNumber}번 학생`);

    try {
        // 학생 정보 찾기
        const student = window.OverviewModule.state.students.find(s => s.number == studentNumber);
        if (!student) {
            throw new Error(`학생 번호 ${studentNumber}을 찾을 수 없습니다.`);
        }

        // 버튼 상태 변경
        const generateBtn = document.querySelector(`button[onclick*="generateIndividualReport('${studentNumber}', '${reportType}')"]`);
        if (generateBtn) {
            generateBtn.disabled = true;
            generateBtn.innerHTML = '<i class="bx bx-loader-alt bx-spin"></i> 생성중...';
        }

        if (reportType === 'sct') {
            await generateCleanSCTReport(student);
        } else if (reportType === 'htp') {
            await generateCleanHTPReport(student);
        } else if (reportType === 'comprehensive') {
            await generateCleanComprehensiveReport(student);
        } else {
            throw new Error(`지원하지 않는 보고서 타입: ${reportType}`);
        }

        // UI 새로고침
        showTestsOverview();
        
        console.log(`✅ ${student.name} 학생 ${reportType.toUpperCase()} 보고서 생성 완료`);

    } catch (error) {
        console.error(`❌ 개별 ${reportType.toUpperCase()} 보고서 생성 실패:`, error);
        alert(`보고서 생성 중 오류가 발생했습니다: ${error.message}`);
    } finally {
        // 버튼 상태 복구
        const generateBtn = document.querySelector(`button[onclick*="generateIndividualReport('${studentNumber}', '${reportType}')"]`);
        if (generateBtn) {
            generateBtn.disabled = false;
            const iconMap = {
                'sct': '<i class="bx bx-brain"></i> 생성',
                'htp': '<i class="bx bx-brain"></i> 생성',
                'comprehensive': '<i class="bx bx-analyze"></i> 생성'
            };
            generateBtn.innerHTML = iconMap[reportType] || '<i class="bx bx-brain"></i> 생성';
        }
    }
}

/**
 * 📝 깨끗한 SCT 보고서 생성
 */
async function generateCleanSCTReport(student) {
    console.log(`🔍 ${student.name} 학생 SCT 보고서 새로 생성 시작`);
    
    // SCT 검사 데이터 찾기
    const sctTest = window.OverviewModule.state.sctTests.find(t => 
        t.student.number == student.number &&
        t.student.school == student.school &&
        t.student.grade == student.grade &&
        t.student.class == student.class
    );
    
    if (!sctTest) {
        throw new Error('SCT 검사 결과를 찾을 수 없습니다.');
    }

    // 기존 보고서 삭제
    await window.TeacherReportManager.deleteAnalysisReport(sctTest.id, 'sct', student);

    // 새로운 AI 분석 수행
    let sctAnalysis = null;
    
    if (typeof window.processSCTBatchReports === 'function') {
        // processSCTBatchReports 함수 사용 (내부에서 저장까지 처리)
        const testsToProcess = [{
            type: 'sct',
            student: student,
            test: sctTest
        }];
        
        await window.processSCTBatchReports(testsToProcess, null); // state 전달하지 않음 (캐시 방지)
        
        // 분석 결과 확인
        sctAnalysis = await window.TeacherReportManager.loadAnalysisReport(sctTest.id, 'sct', student);
        
    } else if (window.SCTModule?.analysis?.performAdvancedSCTAnalysis) {
        // 직접 분석 후 저장
        sctAnalysis = await window.SCTModule.analysis.performAdvancedSCTAnalysis(sctTest);
        
        if (sctAnalysis) {
            await window.TeacherReportManager.saveAnalysisReport(sctTest.id, 'sct', sctAnalysis, student);
        }
    } else {
        throw new Error('SCT 분석 함수를 찾을 수 없습니다.');
    }

    if (!sctAnalysis) {
        throw new Error('SCT 분석 결과 생성에 실패했습니다.');
    }

    // 종합분석 자동 생성 시도
    await window.TeacherReportManager.generateComprehensiveReportIfReady(student);
    
    console.log(`✅ ${student.name} 학생 SCT 보고서 생성 완료`);
}

/**
 * 📝 깨끗한 HTP 보고서 생성
 */
async function generateCleanHTPReport(student) {
    console.log(`🎨 ${student.name} 학생 HTP 보고서 새로 생성 시작`);
    
    // HTP 검사 데이터 찾기
    const htpTest = window.OverviewModule.state.htpTests.find(t => 
        t.studentInfo.number == student.number &&
        t.studentInfo.school == student.school &&
        t.studentInfo.grade == student.grade &&
        t.studentInfo.class == student.class
    );
    
    if (!htpTest) {
        throw new Error('HTP 검사 결과를 찾을 수 없습니다.');
    }

    // 기존 보고서 삭제
    await window.TeacherReportManager.deleteAnalysisReport(htpTest.id, 'htp', htpTest.studentInfo);

    // 새로운 AI 분석 수행
    let htpAnalysis = null;
    
    if (typeof window.performAdvancedHTPAnalysis === 'function') {
        htpAnalysis = await window.performAdvancedHTPAnalysis(htpTest);
    } else if (window.HTPModule?.performAdvancedHTPAnalysis) {
        htpAnalysis = await window.HTPModule.performAdvancedHTPAnalysis(htpTest);
    } else {
        throw new Error('HTP 분석 함수를 찾을 수 없습니다.');
    }

    if (!htpAnalysis) {
        throw new Error('HTP 분석 결과 생성에 실패했습니다.');
    }

    // Firestore에 저장
    await window.TeacherReportManager.saveAnalysisReport(htpTest.id, 'htp', htpAnalysis, htpTest.studentInfo);

    // 종합분석 자동 생성 시도
    await window.TeacherReportManager.generateComprehensiveReportIfReady(student);
    
    console.log(`✅ ${student.name} 학생 HTP 보고서 생성 완료`);
}

/**
 * 📝 깨끗한 종합분석 보고서 생성
 */
async function generateCleanComprehensiveReport(student) {
    console.log(`📊 ${student.name} 학생 종합분석 보고서 새로 생성 시작`);
    
    // 기존 종합분석 보고서 삭제
    await window.TeacherReportManager.deleteComprehensiveReport(student);

    // 새로운 종합분석 생성
    const success = await window.TeacherReportManager.generateComprehensiveReportIfReady(student);
    
    if (!success) {
        throw new Error('종합분석 보고서 생성에 실패했습니다. SCT와 HTP 분석이 모두 완료되었는지 확인해주세요.');
    }
    
    console.log(`✅ ${student.name} 학생 종합분석 보고서 생성 완료`);
}

/**
 * 🗑️ 선택된 학생들의 모든 보고서 삭제 (새 버전)
 */
async function deleteBulkTestsSelectedNew() {
    const selectedStudents = getSelectedTestStudents();
    
    if (selectedStudents.length === 0) {
        alert('삭제할 학생을 선택해주세요.');
        return;
    }

    const studentNames = selectedStudents.map(s => s.name).join(', ');
    
    if (!confirm(`⚠️ 정말로 선택된 ${selectedStudents.length}명의 학생 AI 분석 결과를 삭제하시겠습니까?\n\n삭제될 학생: ${studentNames}\n\n삭제될 보고서:\n• SCT(생각탐험수첩) AI 분석\n• HTP(마음그림여행) AI 분석\n• AI 종합분석 보고서\n\n⚠️ 이 작업은 되돌릴 수 없습니다.`)) {
        return;
    }

    try {
        let totalDeleted = 0;
        
        for (const student of selectedStudents) {
            const deleteCount = await window.TeacherReportManager.deleteAllStudentReports(student);
            totalDeleted += deleteCount;
        }

        // 선택 해제
        const selectAllCheckbox = document.getElementById('select-all-tests');
        if (selectAllCheckbox) selectAllCheckbox.checked = false;
        
        // UI 새로고침
        showTestsOverview();
        
        alert(`✅ ${selectedStudents.length}명의 학생 AI 분석 결과가 성공적으로 삭제되었습니다.\n총 ${totalDeleted}개 문서가 삭제되었습니다.`);
        
    } catch (error) {
        console.error('❌ 일괄 삭제 실패:', error);
        alert('일괄 삭제 중 오류가 발생했습니다.');
    }
}

/**
 * 🔧 기존 디자인으로 SCT 보고서 표시
 */
async function showSCTDetailNew(testId) {
    // 📋 새로운 시스템으로 SCT 보고서 표시
    
    try {
        // SCT 테스트 데이터 찾기
        const test = window.OverviewModule.state.sctTests.find(t => t.id === testId);
        if (!test) {
            alert('SCT 검사 결과를 찾을 수 없습니다.');
            return;
        }

        // AI 분석 결과 로드
        const aiResult = await window.TeacherReportManager.loadAnalysisReport(testId, 'sct', test.student);
        
        if (!aiResult) {
            alert('SCT AI 분석 결과를 찾을 수 없습니다.\n먼저 AI 분석을 생성해주세요.');
            return;
        }

        // 기존 SCT 모듈의 showSCTDetail 함수 호출
        if (window.SCTModule && window.SCTModule.ui && window.SCTModule.ui.showSCTDetail) {
            window.SCTModule.ui.showSCTDetail(testId);
        } else {
            console.error('❌ SCT 모듈을 찾을 수 없음');
            alert('SCT 보고서 표시 기능을 찾을 수 없습니다.');
        }

    } catch (error) {
        console.error(`❌ SCT 보고서 표시 실패:`, error);
        alert('SCT 보고서를 불러오는 중 오류가 발생했습니다.');
    }
}

/**
 * 🔧 기존 디자인으로 HTP 보고서 표시  
 */
async function showHTPDetailNew(testId) {
    // 🎨 새로운 시스템으로 HTP 보고서 표시
    
    try {
        // HTP 테스트 데이터 찾기
        const test = window.OverviewModule.state.htpTests.find(t => t.id === testId);
        if (!test) {
            alert('HTP 검사 결과를 찾을 수 없습니다.');
            return;
        }

        // AI 분석 결과 로드
        const aiResult = await window.TeacherReportManager.loadAnalysisReport(testId, 'htp', test.studentInfo);
        
        if (!aiResult) {
            alert('HTP AI 분석 결과를 찾을 수 없습니다.\n먼저 AI 분석을 생성해주세요.');
            return;
        }

        // 기존 HTP 모듈의 showHTPDetail 함수 호출
        if (window.showHTPDetail) {
            window.showHTPDetail(testId);
        } else {
            console.error('❌ HTP 모듈을 찾을 수 없음');
            alert('HTP 보고서 표시 기능을 찾을 수 없습니다.');
        }

    } catch (error) {
        console.error(`❌ HTP 보고서 표시 실패:`, error);
        alert('HTP 보고서를 불러오는 중 오류가 발생했습니다.');
    }
}

/**
 * 🔄 새로운 시스템 - SCT 재분석 버튼 연결
 */
async function regenerateSCTAnalysisNew(testId) {
    if (!confirm('📋 생각탐험수첩 분석을 새로 생성하시겠습니까?\n\n⚠️ 주의사항:\n- 기존 분석 결과가 완전히 삭제됩니다\n- 종합분석보고서도 함께 삭제됩니다\n- 새로운 AI 분석이 진행됩니다\n- 몇 분 정도 소요될 수 있습니다')) {
        return;
    }

    try {
        // 학생 정보 찾기
        const test = window.OverviewModule.state.sctTests.find(t => t.id === testId);
        if (!test) {
            alert('SCT 검사 결과를 찾을 수 없습니다.');
            return;
        }

        const student = test.student;
        
        // 기존 SCT 분석 결과 삭제
        await window.TeacherReportManager.deleteAnalysisReport(testId, 'sct', student);
        
        // 기존 종합분석 보고서도 삭제  
        await window.TeacherReportManager.deleteComprehensiveReport(student);
        
        // 🎨 간단한 재분석 진행 화면 표시
        const contentArea = document.getElementById('tab-content');
        contentArea.innerHTML = `
            <div class="simple-loading-overlay">
                <div class="simple-loading-container">
                    <div class="loading-spinner rotating"></div>
                    <h3>📋 SCT 분석 재생성 중...</h3>
                    <p>${student.name} 학생의 새로운 분석을 생성하고 있습니다.</p>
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
                    background: rgba(255, 255, 255, 0.95) !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                `;
                
                const container = loadingElement.querySelector('.simple-loading-container');
                if (container) {
                    container.style.cssText = `
                        text-align: center !important;
                        background: white !important;
                        padding: 40px !important;
                        border-radius: 12px !important;
                        box-shadow: 0 4px 20px rgba(0,0,0,0.1) !important;
                        max-width: 400px !important;
                        margin: 0 20px !important;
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
                    const style = document.createElement('style');
                    style.textContent = `
                        @keyframes spin {
                            0% { transform: rotate(0deg); }
                            100% { transform: rotate(360deg); }
                        }
                    `;
                    document.head.appendChild(style);
                }
            }
        }, 50);
        
        // 🔄 새로운 SCT 분석 재생성 (즉시 시작)
        let analysisResult = null;
        
        // 여러 가지 SCT 분석 함수 시도
        console.log(`🔍 SCT 재분석 시작 - testId: ${testId}, student: ${student.name}`);
        console.log('🔍 사용 가능한 SCT 분석 함수 확인:');
        console.log('- window.SCTModule.analysis.performAdvancedSCTAnalysis:', !!(window.SCTModule && window.SCTModule.analysis && window.SCTModule.analysis.performAdvancedSCTAnalysis));
        console.log('- window.performAdvancedSCTAnalysis:', typeof window.performAdvancedSCTAnalysis);
        console.log('- window.performSCTAnalysis:', typeof window.performSCTAnalysis);
        
        if (window.SCTModule && window.SCTModule.analysis && typeof window.SCTModule.analysis.performAdvancedSCTAnalysis === 'function') {
            console.log('🔄 SCT AI 분석 재생성 시작 (SCTModule.analysis)...');
            console.log('📋 입력 테스트 데이터:', { testId: test.id, studentName: test.student.name, responses: test.responses?.length || 0 });
            analysisResult = await window.SCTModule.analysis.performAdvancedSCTAnalysis(test);
            console.log('📊 분석 결과 생성 완료:', !!analysisResult, analysisResult ? Object.keys(analysisResult) : 'null');
        } else if (typeof window.performAdvancedSCTAnalysis === 'function') {
            console.log('🔄 SCT AI 분석 재생성 시작 (전역 함수)...');
            console.log('📋 입력 테스트 데이터:', { testId: test.id, studentName: test.student.name, responses: test.responses?.length || 0 });
            analysisResult = await window.performAdvancedSCTAnalysis(test);
            console.log('📊 분석 결과 생성 완료:', !!analysisResult, analysisResult ? Object.keys(analysisResult) : 'null');
        } else if (typeof window.performSCTAnalysis === 'function') {
            console.log('🔄 SCT AI 분석 재생성 시작 (기본 함수)...');
            console.log('📋 입력 테스트 데이터:', { testId: test.id, studentName: test.student.name, responses: test.responses?.length || 0 });
            analysisResult = await window.performSCTAnalysis(test);
            console.log('📊 분석 결과 생성 완료:', !!analysisResult, analysisResult ? Object.keys(analysisResult) : 'null');
        } else {
            console.error('❌ SCT 분석 함수를 찾을 수 없습니다!');
            throw new Error('SCT 분석 함수를 찾을 수 없습니다. 페이지를 새로고침 후 다시 시도해주세요.');
        }
        
        if (analysisResult) {
            console.log('💾 SCT AI 분석 결과 저장 중...', {
                testId,
                studentName: student.name,
                resultKeys: Object.keys(analysisResult),
                hasOverallRiskLevel: !!analysisResult.overallRiskLevel,
                hasReportDate: !!analysisResult.reportDate
            });
            
            // 타임스탬프 강제 추가 (새로운 분석임을 보장)
            const timestampedResult = {
                ...analysisResult,
                reportDate: new Date().toISOString(),
                regeneratedAt: new Date().toISOString(),
                regenerationId: Date.now().toString() // 고유 식별자
            };
            
            await window.TeacherReportManager.saveAnalysisReport(testId, 'sct', timestampedResult, student);
            console.log('✅ SCT AI 분석 재생성 및 저장 완료');
        } else {
            console.error('❌ SCT AI 분석 결과가 null입니다!');
            throw new Error('SCT AI 분석 결과가 생성되지 않았습니다.');
        }
        
        // 🔍 분석 결과가 정상적으로 생성되었는지 확인 (강제 리로드)
        console.log('🔍 저장된 SCT 분석 결과 확인 중...');
        
        // 캐시를 무시하고 Firebase에서 직접 가져오기
        const savedResult = await window.TeacherReportManager.loadAnalysisReport(testId, 'sct', student, true); // forceReload
        
        if (!savedResult) {
            console.error('❌ 저장된 SCT 분석 결과를 찾을 수 없습니다!');
            throw new Error('생성된 SCT 분석 결과를 로드할 수 없습니다.');
        }
        
        // 새로 생성된 분석인지 확인
        if (savedResult.regeneratedAt && savedResult.regenerationId) {
            console.log('✅ 새로 생성된 SCT 분석 확인됨:', {
                regeneratedAt: savedResult.regeneratedAt,
                regenerationId: savedResult.regenerationId,
                reportDate: savedResult.reportDate
            });
        } else {
            console.warn('⚠️ 재생성 마커가 없습니다. 이전 분석일 수 있습니다.');
        }
        
        // 성공 메시지 먼저 표시
        // 스크롤 복원
        document.body.style.overflow = '';
        
        // 🔄 캐시 완전 클리어 (새로운 보고서 강제 표시)
        if (window.OverviewModule && window.OverviewModule.state && window.OverviewModule.state.aiResults) {
            // SCT 관련 모든 캐시 삭제
            const keysToDelete = Object.keys(window.OverviewModule.state.aiResults).filter(key => 
                key.includes(testId) || key.includes('sct') || key.includes(student.name) || 
                key.includes(`${student.school}_${student.grade}_${student.class}_${student.number}`)
            );
            keysToDelete.forEach(key => delete window.OverviewModule.state.aiResults[key]);
            console.log(`🗑️ OverviewModule SCT 캐시 삭제 완료: ${keysToDelete.length}개 항목`);
        }
        
        // SCTModule 캐시도 클리어
        if (window.SCTModule && window.SCTModule.state && window.SCTModule.state.aiResults) {
            const sctKeysToDelete = Object.keys(window.SCTModule.state.aiResults).filter(key => 
                key.includes(testId) || key.includes('sct') || key.includes(student.name) || 
                key.includes(`${student.school}_${student.grade}_${student.class}_${student.number}`)
            );
            sctKeysToDelete.forEach(key => delete window.SCTModule.state.aiResults[key]);
            console.log(`🗑️ SCTModule 캐시 삭제 완료: ${sctKeysToDelete.length}개 항목`);
        }
        
        // 브라우저 임시 저장소에서도 관련 데이터 삭제
        try {
            const localKeys = Object.keys(localStorage).filter(key => 
                key.includes(testId) || key.includes('sct') || key.includes(student.name)
            );
            localKeys.forEach(key => localStorage.removeItem(key));
            
            const sessionKeys = Object.keys(sessionStorage).filter(key => 
                key.includes(testId) || key.includes('sct') || key.includes(student.name)
            );
            sessionKeys.forEach(key => sessionStorage.removeItem(key));
        } catch(e) {}
        
        alert(`✅ 생각탐험수첩 AI 분석이 새로 생성되었습니다!\n\n📋 테스트 ID: ${testId}\n👤 학생: ${student.name}\n🔄 재생성 ID: ${savedResult.regenerationId}\n⏰ 생성 시간: ${new Date(savedResult.regeneratedAt).toLocaleString()}\n\n새로운 분석 결과를 확인해주세요.`);
        
        // 화면 새로고침 - 완전한 새로운 데이터 로드 보장
        console.log('🔄 SCT 재분석 완료 - 화면 새로고침 시작');
        
        if (typeof window.SCTModule?.ui?.showSCTDetail === 'function') {
            // 캐시 클리어 후 충분한 대기 시간
            setTimeout(async () => {
                console.log(`🔄 SCT 상세 화면 새로고침: testId=${testId}`);
                
                // 새로운 분석 결과 강제 로드
                try {
                    await window.SCTModule.ui.showSCTDetail(testId, true); // force reload 파라미터
                    console.log('✅ SCT 상세 화면 새로고침 완료');
                } catch (error) {
                    console.error('❌ SCT 상세 화면 새로고침 실패:', error);
                    // fallback으로 전체 새로고침
                    window.location.reload();
                }
            }, 1000);
        } else {
            console.log('🔄 SCT 상세 화면 함수 없음 - 전체 페이지 새로고침');
            // fallback: 페이지 전체 새로고침
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        }

    } catch (error) {
        // 스크롤 복원
        document.body.style.overflow = '';
        
        console.error('❌ SCT 재분석 오류:', error);
        alert(`❌ SCT 재분석 중 오류가 발생했습니다.\n\n오류 내용: ${error.message}\n\n다시 시도해주세요.`);
        
        // 검사 결과 목록으로 돌아가기
        if (typeof showTestsOverview === 'function') {
            showTestsOverview();
        }
    }
}

/**
 * 🔄 새로운 시스템 - HTP 재분석 버튼 연결
 */
async function regenerateHTPAnalysisNew(testId) {
    if (!confirm('🎨 마음그림여행 분석을 새로 생성하시겠습니까?\n\n⚠️ 주의사항:\n- 기존 분석 결과가 완전히 삭제됩니다\n- 종합분석보고서도 함께 삭제됩니다\n- 새로운 AI 분석이 진행됩니다\n- 몇 분 정도 소요될 수 있습니다')) {
        return;
    }

    try {
        // 학생 정보 찾기
        const test = window.OverviewModule.state.htpTests.find(t => t.id === testId);
        if (!test) {
            alert('HTP 검사 결과를 찾을 수 없습니다.');
            return;
        }

        const student = test.studentInfo;
        
        // 기존 HTP 분석 결과 삭제
        await window.TeacherReportManager.deleteAnalysisReport(testId, 'htp', student);
        
        // 기존 종합분석 보고서도 삭제
        await window.TeacherReportManager.deleteComprehensiveReport(student);
        
        // 🎨 간단한 재분석 진행 화면 표시
        const contentArea = document.getElementById('tab-content');
        contentArea.innerHTML = `
            <div class="simple-loading-overlay">
                <div class="simple-loading-container">
                    <div class="loading-spinner rotating"></div>
                    <h3>🎨 HTP 분석 재생성 중...</h3>
                    <p>${student.name} 학생의 새로운 분석을 생성하고 있습니다.</p>
                    <p style="color: #666; font-size: 0.9em;">잠시만 기다려주세요...</p>
                </div>
            </div>
        `;

        // 🔧 간단한 로딩 화면 스타일링 (SCT와 동일한 함수 재사용)
        setTimeout(() => {
            document.body.style.overflow = 'hidden';
            const loadingElement = document.querySelector('.simple-loading-overlay');
            if (loadingElement) {
                loadingElement.style.cssText = `
                    position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important;
                    width: 100% !important; height: 100% !important; z-index: 999999 !important; background: rgba(255, 255, 255, 0.95) !important;
                    display: flex !important; align-items: center !important; justify-content: center !important;
                `;
                const container = loadingElement.querySelector('.simple-loading-container');
                if (container) {
                    container.style.cssText = `text-align: center !important; background: white !important; padding: 40px !important;
                        border-radius: 12px !important; box-shadow: 0 4px 20px rgba(0,0,0,0.1) !important; max-width: 400px !important; margin: 0 20px !important;`;
                }
                const spinner = loadingElement.querySelector('.loading-spinner');
                if (spinner) {
                    spinner.style.cssText = `width: 40px !important; height: 40px !important; border: 4px solid #f3f3f3 !important;
                        border-top: 4px solid #007bff !important; border-radius: 50% !important; margin: 0 auto 20px !important; animation: spin 1s linear infinite !important;`;
                }
            }
        }, 50);
        
        // 🔄 새로운 HTP 분석 재생성 (즉시 시작)
        let analysisResult = null;
        
        // 여러 가지 HTP 분석 함수 시도
        if (typeof window.performAdvancedHTPAnalysis === 'function') {
            console.log('🔄 HTP AI 분석 재생성 시작 (전역 함수)...');
            analysisResult = await window.performAdvancedHTPAnalysis(test);
        } else if (window.HTPModule && typeof window.HTPModule.performAdvancedHTPAnalysis === 'function') {
            console.log('🔄 HTP AI 분석 재생성 시작 (HTPModule)...');
            analysisResult = await window.HTPModule.performAdvancedHTPAnalysis(test);
        } else {
            console.error('❌ 사용 가능한 HTP 분석 함수 확인:');
            console.log('- window.performAdvancedHTPAnalysis:', typeof window.performAdvancedHTPAnalysis);
            console.log('- window.HTPModule.performAdvancedHTPAnalysis:', !!(window.HTPModule && typeof window.HTPModule.performAdvancedHTPAnalysis === 'function'));
            throw new Error('HTP 분석 함수를 찾을 수 없습니다. 페이지를 새로고침 후 다시 시도해주세요.');
        }
        
        if (analysisResult) {
            console.log('💾 HTP AI 분석 결과 저장 중...');
            await window.TeacherReportManager.saveAnalysisReport(testId, 'htp', analysisResult, student);
            console.log('✅ HTP AI 분석 재생성 완료');
        } else {
            throw new Error('HTP AI 분석 결과가 생성되지 않았습니다.');
        }
        
        // 분석 결과가 정상적으로 생성되었는지 확인
        const savedResult = await window.TeacherReportManager.loadAnalysisReport(testId, 'htp', student);
        if (!savedResult) {
            throw new Error('생성된 HTP 분석 결과를 로드할 수 없습니다.');
        }
        
        // 스크롤 복원
        document.body.style.overflow = '';
        
        // 🔄 캐시 완전 클리어 (새로운 보고서 강제 표시)
        if (window.OverviewModule && window.OverviewModule.state && window.OverviewModule.state.aiResults) {
            // HTP 관련 모든 캐시 삭제
            const keysToDelete = Object.keys(window.OverviewModule.state.aiResults).filter(key => 
                key.includes(testId) || key.includes('htp') || key.includes(student.name) || 
                key.includes(`${student.school}_${student.grade}_${student.class}_${student.number}`)
            );
            keysToDelete.forEach(key => delete window.OverviewModule.state.aiResults[key]);
            console.log(`🗑️ HTP 캐시 삭제 완료: ${keysToDelete.length}개 항목`);
        }
        
        // 브라우저 임시 저장소에서도 관련 데이터 삭제
        try {
            const localKeys = Object.keys(localStorage).filter(key => 
                key.includes(testId) || key.includes('htp') || key.includes(student.name)
            );
            localKeys.forEach(key => localStorage.removeItem(key));
            
            const sessionKeys = Object.keys(sessionStorage).filter(key => 
                key.includes(testId) || key.includes('htp') || key.includes(student.name)
            );
            sessionKeys.forEach(key => sessionStorage.removeItem(key));
        } catch(e) {}
        
        // 성공 메시지 먼저 표시
        alert('✅ 마음그림여행 AI 분석이 새로 생성되었습니다!\n새로운 분석 결과를 확인해주세요.');
        
        // 화면 새로고침 - 완전한 새로운 데이터 로드 보장
        if (typeof window.showHTPDetail === 'function') {
            // 캐시 클리어 후 충분한 대기 시간
            setTimeout(async () => {
                // 새로운 분석 결과 강제 로드
                await window.showHTPDetail(testId, true); // force reload 파라미터
            }, 1000);
        } else {
            // fallback: 페이지 전체 새로고침
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        }

    } catch (error) {
        // 스크롤 복원
        document.body.style.overflow = '';
        
        console.error('❌ HTP 재분석 오류:', error);
        alert(`❌ HTP 재분석 중 오류가 발생했습니다.\n\n오류 내용: ${error.message}\n\n다시 시도해주세요.`);
        
        // 검사 결과 목록으로 돌아가기
        if (typeof showTestsOverview === 'function') {
            showTestsOverview();
        }
    }
}

console.log('🎯 새로운 교사용 결과보고서 관리 시스템 로드 완료'); 