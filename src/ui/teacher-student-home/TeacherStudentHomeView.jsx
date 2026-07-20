import React from 'react';
import { StudentHomeComposer } from '../teacher-settings/StudentHomeComposer.jsx';
import { ClassMissionsPanel } from '../teacher-today/ClassMissionsPanel.jsx';
import '../teacher-settings/teacher-settings.css';
import './teacher-student-home.css';

export function TeacherStudentHomeView({ classInfo = {} }) {
  return (
    <div className="teacher-student-home">
      <header className="teacher-header-unified app-shell__teacher-header teacher-student-home__header">
        <div className="header-content">
          <div className="title-section">
            <h2 className="page-title"><i className="bx bx-grid-alt" aria-hidden="true" /> 학생 화면 구성</h2>
            <p className="page-subtitle">학생 첫 화면의 활동 순서와 선생님이 보낼 활동을 관리합니다.</p>
          </div>
        </div>
      </header>

      <section className="teacher-student-home__section" aria-labelledby="student-home-layout-title">
        <h3 id="student-home-layout-title">첫 화면 활동 구성</h3>
        <p className="teacher-student-home__description">학생에게 보여 줄 활동을 고르고 원하는 순서로 배치하세요.</p>
        <div id="student-module-visibility">
          <StudentHomeComposer classInfo={classInfo} />
        </div>
      </section>

      <section className="teacher-student-home__section" aria-labelledby="student-home-missions-title">
        <h3 id="student-home-missions-title">마감일이 있는 활동 보내기</h3>
        <p className="teacher-student-home__description">특정 날짜까지 완료해야 하는 검사나 사이트를 학생 화면에 보냅니다.</p>
        <ClassMissionsPanel classInfo={classInfo} />
      </section>
    </div>
  );
}
