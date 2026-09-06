/*
 * "일괄 보고서 생성하기" 버튼(overview-classic.js의 generateBatchReports())이 SCT/HTP/성격/
 * 종합분석만 처리하고 PITR·KFD 교사 분석은 빠뜨리고 있었다(2026-09-06 교사 피드백). PITR/KFD의
 * 실제 생성 로직(생성 있으면 재사용, 없으면 AI 호출 후 저장)은 이미 teacher-pitr/teacher-kfd의
 * generateXTeacherAnalysis()가 갖고 있으므로, 여기서는 그 함수들을 "학급 전체 대상 반복"으로
 * 감싸기만 한다 — usePitrStatuses.js/useKfdStatuses.js(React 훅, 화면 표시용)와 같은 Firestore
 * 조회 패턴을 훅이 아닌 순수 함수로 재사용해, classic(overview-classic.js)에서도 직접 호출한다.
 */
import { queryTestResults } from '../../data/test-results-repository.js';
import { generatePitrTeacherAnalysis } from '../teacher-pitr/pitr-teacher-analysis.js';
import { callPitrGemini } from '../pitr-module/pitr-flow-logic.js';
import { generateKfdTeacherAnalysis } from '../teacher-kfd/kfd-teacher-analysis.js';
import { callKfdGemini } from '../kfd-module/kfd-flow-logic.js';

function toTime(value) {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

async function fetchLatestTestsByNumber(type, schoolField, { school, grade, classNum }, deps) {
  const stringConditions = [];
  if (school) stringConditions.push([`${schoolField}.school`, '==', String(school)]);
  if (grade) stringConditions.push([`${schoolField}.grade`, '==', String(grade)]);
  if (classNum) stringConditions.push([`${schoolField}.class`, '==', String(classNum)]);
  let tests = await queryTestResults(type, stringConditions, deps);

  if (!tests.length && (grade || classNum)) {
    const numericConditions = [];
    if (school) numericConditions.push([`${schoolField}.school`, '==', String(school)]);
    if (grade) numericConditions.push([`${schoolField}.grade`, '==', parseInt(grade, 10)]);
    if (classNum) numericConditions.push([`${schoolField}.class`, '==', parseInt(classNum, 10)]);
    tests = await queryTestResults(type, numericConditions, deps);
  }
  return tests;
}

function latestPitrTestsByNumber(tests) {
  const byNumber = {};
  tests.forEach((test) => {
    const num = test.student?.number;
    if (num === undefined || num === null) return;
    if (!test.drawing?.pitr && !test.drawings?.pitr) return;
    const key = String(num);
    if (!byNumber[key] || toTime(test.testDate || test.createdAt) >= toTime(byNumber[key].testDate || byNumber[key].createdAt)) {
      byNumber[key] = test;
    }
  });
  return Object.values(byNumber);
}

function latestKfdTestsByNumber(tests) {
  const byNumber = {};
  tests.forEach((test) => {
    const num = test.studentInfo?.number;
    if (num === undefined || num === null) return;
    if (!test.drawing) return;
    const key = String(num);
    if (!byNumber[key] || new Date(test.timestamp) > new Date(byNumber[key].timestamp)) {
      byNumber[key] = test;
    }
  });
  return Object.values(byNumber);
}

// deps: { db, collection, query, where, getDocs, doc, updateDoc } — Firestore 조회+저장 겸용.
export async function processPitrBatchReports(classIdentity, deps, onProgress) {
  const tests = latestPitrTestsByNumber(await fetchLatestTestsByNumber('pitr', 'student', classIdentity, deps));
  const pending = tests.filter((test) => !test.teacherAnalysis);
  let processed = 0;
  for (const test of pending) {
    onProgress?.(processed + 1, pending.length, `PITR(${test.student?.name || ''}) 분석 중`);
    try {
      await generatePitrTeacherAnalysis(test, callPitrGemini, deps);
      processed += 1;
      await new Promise((resolve) => setTimeout(resolve, 1500));
    } catch (error) {
      console.error(`PITR 교사용 보고서 일괄 생성 오류(${test.student?.name}):`, error);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  return processed;
}

export async function processKfdBatchReports(classIdentity, deps, onProgress) {
  const tests = latestKfdTestsByNumber(await fetchLatestTestsByNumber('kfd', 'studentInfo', classIdentity, deps));
  const pending = tests.filter((test) => !test.teacherAnalysis);
  let processed = 0;
  for (const test of pending) {
    onProgress?.(processed + 1, pending.length, `KFD(${test.studentInfo?.name || ''}) 분석 중`);
    try {
      const analysis = await generateKfdTeacherAnalysis(test, callKfdGemini, deps);
      if (analysis) processed += 1;
      await new Promise((resolve) => setTimeout(resolve, 1500));
    } catch (error) {
      console.error(`KFD 교사용 보고서 일괄 생성 오류(${test.studentInfo?.name}):`, error);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  return processed;
}
