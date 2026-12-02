import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildDemoDataset } from '../../src/app/demo/demo-seed.js';
import { DEMO_COMPLETED_STUDENTS, DEMO_FAMILY_SCENES } from '../../src/app/demo/demo-drawings.js';
import { refreshDemoDrawingSamples } from '../../src/app/demo/demo-dataset-upgrade.js';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { queryPitrTestsByStudent } from '../../src/data/pitr-repository.js';
import { prepareDemoReportHtml } from '../../src/ui/demo/demo-report-html.js';

const now = Date.parse('2026-10-19T10:00:00+09:00');
// 이 파일은 창작 입력·그림 원본의 정합성을 검증한다. 실제 AI 출력 형식은 demo-real-reports에서 별도 검증한다.
const data = buildDemoDataset({ now, useAiReports: false });
const values = (name) => Object.values(data[name]);

describe('학생별 흑백 그림과 완성된 보고서', () => {
  it('같은 14명(70%)이 6종 검사를 모두 마쳤고 종합 보고서도 있다', () => {
    for (const coll of ['sct_tests', 'htp_tests', 'kfd_tests', 'pitr_tests']) {
      const numbers = values(coll).map((t) => (t.studentInfo || t.student).number).sort((a, b) => a - b);
      expect(numbers).toEqual(DEMO_COMPLETED_STUDENTS);
    }
    expect(values('comprehensive_reports')).toHaveLength(14);
    for (const n of DEMO_COMPLETED_STUDENTS) {
      expect(values('personalityResults').some((r) => r.studentNumber === n)).toBe(true);
      expect(values('relationshipResults').some((r) => r.studentNumber === n && r.month === '2026-10')).toBe(true);
    }
  });

  it('70장 모두 실제 존재하고, 서로 다른 흑백 PNG 파일이다', () => {
    const urls = [
      ...values('htp_tests').flatMap((t) => Object.values(t.drawings)),
      ...values('kfd_tests').map((t) => t.drawing),
      ...values('pitr_tests').map((t) => t.drawing.pitr),
    ];
    expect(new Set(urls).size).toBe(70);
    const hashes = urls.map((url) => {
      const bytes = readFileSync(new URL(`../../public${url}`, import.meta.url));
      expect(bytes.subarray(1, 4).toString()).toBe('PNG');
      expect([0, 4]).toContain(bytes[25]); // PNG grayscale / grayscale with alpha
      expect(bytes.readUInt32BE(16)).toBeGreaterThan(300);
      return createHash('sha256').update(bytes).digest('hex');
    });
    expect(new Set(hashes).size).toBe(70);
  });

  it('가족 그림의 구성과 행동이 학생별 답변에 그대로 반영된다', () => {
    const tests = values('kfd_tests');
    expect(new Set(DEMO_FAMILY_SCENES.map((s) => s.who)).size).toBeGreaterThan(9);
    expect(new Set(DEMO_FAMILY_SCENES.map((s) => s.doing)).size).toBe(14);
    tests.forEach((t, i) => {
      expect(t.answers).toHaveLength(10);
      expect(t.answers.find((a) => a.id === 'who').answer).toBe(DEMO_FAMILY_SCENES[i].who);
      expect(t.answers.find((a) => a.id === 'doing').answer).toBe(DEMO_FAMILY_SCENES[i].doing);
      expect(t.teacherAnalysis.areas.actions.observed).toContain(DEMO_FAMILY_SCENES[i].observed);
    });
  });

  it('PITR 원본을 실제 학생 조회 경로로 찾고 완성된 5영역 보고서를 표시할 수 있다', async () => {
    const fs = createFakeFirestore();
    fs.seed(data);
    for (const n of DEMO_COMPLETED_STUDENTS) {
      const student = values('students').find((s) => s.number === n);
      const [test] = await queryPitrTestsByStudent(student, fs);
      expect(test.responses).toHaveLength(10);
      expect(test.analysis.studentReport.nextSteps).toHaveLength(3);
      expect(Object.keys(test.teacherAnalysis.areas)).toEqual(['stress', 'resources', 'selfImage', 'additionalStressors', 'pdi']);
      for (const area of Object.values(test.teacherAnalysis.areas)) {
        for (const field of ['observed', 'interpretation', 'note']) expect(area[field].length).toBeGreaterThan(15);
      }
      expect(test.teacherAnalysis.supportPlan.length).toBeGreaterThanOrEqual(2);
      expect(Date.parse(test.teacherReportGeneratedAt)).toBeGreaterThanOrEqual(Date.parse(test.completedAt));
    }
  });

  it('급하게 그린 아이와 불안·외로움·갈등 사례의 설명을 구분한다', () => {
    const kfd = (n) => values('kfd_tests').find((t) => t.studentInfo.number === n);
    const pitr = (n) => values('pitr_tests').find((t) => t.student.number === n);
    expect(kfd(3).answers.find((a) => a.id === 'doing').answer).toContain('빨리');
    expect(pitr(6).teacherAnalysis.summary).toContain('시험');
    expect(pitr(9).teacherAnalysis.summary).toContain('쓸쓸');
    expect(pitr(11).teacherAnalysis.summary).toContain('다퉈');
    expect(pitr(11).teacherAnalysis.areas.resources.observed).toContain('직접 보호물은 그리지 않았습니다');
    expect(pitr(18).teacherAnalysis.areas.resources.observed).toContain('우산 대신 우비와 장화');
    expect(kfd(3).teacherAnalysis.riskLevel).toBe('good');
    expect(kfd(18).teacherAnalysis.riskLevel).toBe('good'); // 조모·손자녀 2인 가족도 형태로 판정하지 않음
    expect(JSON.stringify(values('htp_tests'))).not.toContain('밝은 색');
  });

  it.each(['2026-12-01T00:10:00+09:00', '2027-03-01T00:00:00+09:00'])('분기 첫날 %s에도 14명의 그림검사를 조회한다', (when) => {
    const date = when.slice(0, 10);
    const ds = buildDemoDataset({ now: Date.parse(when) });
    for (const coll of ['htp_tests', 'kfd_tests', 'pitr_tests']) {
      expect(Object.values(ds[coll])).toHaveLength(14);
      expect(Object.values(ds[coll]).every((t) => t.date === date)).toBe(true);
    }
  });
});

describe('이전 체험 탭 갱신', () => {
  it('구버전 샘플만 한 번 갱신하며 새로 쓴 기록과 설정을 유지한다', async () => {
    const fs = createFakeFirestore();
    fs.seed({
      htp_tests: { 'demo-htp-02': { drawings: { house: 'data:image/svg+xml,old' } }, 'written-by-user': { drawing: 'my drawing' } },
      emotions: { mine: { emotion: '행복해' } },
      classSettings: { mine: { enabled: false } },
    });
    expect(refreshDemoDrawingSamples(fs, { now })).toBe(true);
    const saved = JSON.parse(fs.serialize());
    expect(saved.htp_tests['demo-htp-02'].drawings.house).toMatch(/\.png$/);
    expect(saved.htp_tests['written-by-user'].drawing).toBe('my drawing');
    expect(saved.emotions.mine.emotion).toBe('행복해');
    expect(saved.classSettings.mine.enabled).toBe(false);
    await fs.updateDoc(fs.doc(fs.db, 'pitr_tests', 'demo-pitr-02'), { studentReflection: '내가 더 적은 이야기' });
    expect(refreshDemoDrawingSamples(fs, { now })).toBe(false);
    expect(JSON.parse(fs.serialize()).pitr_tests['demo-pitr-02'].studentReflection).toBe('내가 더 적은 이야기');
  });
});

describe('체험 HTP 보고서의 해석', () => {
  const html = '<div id="htp-printable-area"><p>친구를 기다린다고 설명했습니다.<br>💡 학생 답변 분석: 대인관계가 긍정적입니다.</p><p>지원 제안은 유지합니다.</p></div>';
  it('맞춤 해석과 지원 제안을 남기고 단어 매칭으로 덧붙인 문장만 제외한다', () => {
    const shown = prepareDemoReportHtml(html, true);
    expect(shown).toContain('친구를 기다린다고 설명했습니다.');
    expect(shown).toContain('지원 제안은 유지합니다.');
    expect(shown).not.toContain('대인관계가 긍정적');
  });
  it('운영 보고서와 다른 종류의 체험 보고서는 바꾸지 않는다', () => {
    expect(prepareDemoReportHtml(html, false)).toBe(html);
    const other = html.replace('htp-printable-area', 'other-report');
    expect(prepareDemoReportHtml(other, true)).toBe(other);
  });
});
