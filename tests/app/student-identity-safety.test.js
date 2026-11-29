import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// 학교 구분 없이 학생을 찾으면 다른 학교 학생으로 로그인되거나 다른 학생의 기록이 섞인다.
const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');

function functionBody(source, name) {
  const start = source.indexOf(`async function ${name}(`);
  expect(start, name).toBeGreaterThan(-1);
  return source.slice(start, source.indexOf('\n}\n', start));
}

describe('학생을 다른 학생과 혼동하지 않는다', () => {
  const app = read('src/app/app-classic.js');
  const teacherMain = read('src/ui/teacher-main/main-classic.js');

  it('로그인은 선택한 학교의 학생만 찾고 비밀번호를 콘솔에 남기지 않는다', () => {
    const queries = functionBody(app, 'studentLogin').split('window.query(studentsRef').slice(1);
    expect(queries.length).toBeGreaterThan(0);
    queries.forEach((query) => {
      expect(query.slice(0, query.indexOf(');'))).toContain('window.where("school", "==", school)');
    });
    const handler = functionBody(app, 'handleStudentLogin');
    expect(handler).not.toMatch(/console\.log\([^;]*password/);
    // 비밀번호를 확인한 바로 그 학생으로 로그인한다.
    expect(handler).not.toContain('window.query(');
  });

  it('로그인한 뒤에는 이름이나 번호로 본인을 다시 찾지 않는다', () => {
    ['src/ui/emotion-classic/emotion-module-classic.js', 'src/ui/worry-classic/worry-module-classic.js'].forEach((path) => {
      const source = read(path);
      expect(source, path).toContain('refreshStudentUser(');
      expect(source, path).not.toContain("['name', '==', userData.name]");
      expect(source, path).not.toContain('fetchStudentByNameNumber');
    });
    const rename = functionBody(read('src/ui/student-dashboard-classic/student-dashboard-classic.js'), 'saveUserName');
    expect(rename).toContain('renameStudent(AppState.currentUser.id');
    expect(rename).not.toContain('window.query(');
  });

  it('학급에 학생이 없어도 모든 학교의 학생을 읽지 않는다', () => {
    expect(functionBody(teacherMain, 'getStudentsByClass')).not.toContain('queryStudentsPreferRepo([])');
  });

  it('비밀번호와 화면 설정은 학생 문서 ID로만 저장한다', () => {
    const dashboard = read('src/ui/student-dashboard-classic/student-dashboard-classic.js');
    expect(dashboard.match(/doc\(window\.db, "students", AppState\.currentUser\.id\)/g)).toHaveLength(2);
    expect(dashboard).not.toContain('collection(window.db, "students")');
  });

  it('교우관계 완료를 확인할 때 관계없는 학교의 학생을 조회하지 않는다', () => {
    const dashboard = read('src/ui/student-dashboard-classic/student-dashboard-classic.js');
    const queries = dashboard.split("window.collection(window.db, 'students'),").slice(1);
    expect(queries.length).toBeGreaterThan(0);
    queries.forEach((query) => {
      expect(query.slice(0, query.indexOf(');'))).toContain("window.where('school', '==', currentUser.school)");
    });
  });

  it('관리자가 학교나 반을 바꾸면 이전 학교의 보고서 임시 저장값을 비운다', () => {
    expect(functionBody(teacherMain, 'applyAdminFilters')).toContain('clearReportCaches()');
  });

  it('번호만 같은 기록의 주인을 바꾸던 예전 함수가 없다', () => {
    expect(teacherMain).not.toContain('updateStudentRelatedData');
    expect(functionBody(teacherMain, 'updateAllCounselingRecordNames')).toContain('syncCounselingNames(');
    expect(functionBody(teacherMain, 'handleStudentReconnection')).toContain('commitReconnection(');
  });
});
