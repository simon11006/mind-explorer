import { describe, it, expect, beforeAll } from 'vitest';
import {
  buildDemoDataset, DEMO_SCHOOL, DEMO_GRADE, DEMO_CLASS, DEMO_TEACHER, DEMO_STUDENT_NUMBER, DEMO_STUDENT_PASSWORD,
} from '../../src/app/demo/demo-seed.js';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { EMOTION_CATALOG } from '../../src/data/emotion-catalog.js';
import { buildNetworkModel } from '../../src/data/relationship-network.js';
import { buildStudentEmotionProfiles } from '../../src/data/emotion-analysis-v2.js';
import { computeBig5Scores } from '../../src/data/personality-scoring.js';
import { PERSONALITY_ITEMS_V2 } from '../../src/data/personality-questions-bank.js';
import { classSettingsDocId } from '../../src/data/class-settings.js';

// 체험용 가상 학급이 앱의 실제 로직과 맞물리는지 확인한다. 여기서 어긋나면 체험 화면이
// 비거나 이야기(외로운 은우, 갈등 중인 하은·예준)가 교사 화면에 드러나지 않는다.

const NOW = Date.parse('2026-09-30T10:30:00+09:00');
const TODAY = '2026-09-30';
let data;
beforeAll(() => { data = buildDemoDataset({ now: NOW }); });

const values = (coll) => Object.values(data[coll]);

describe('실제 데이터와 섞이지 않는다', () => {
  it('가상 학교 이름만 쓴다', () => {
    const json = JSON.stringify(data);
    expect(json).not.toMatch(/처인초|행복초|한국초/);
    expect(values('students').every((s) => s.school === DEMO_SCHOOL)).toBe(true);
  });

  it('같은 시각이면 같은 학급이 나온다(고정 시드)', () => {
    expect(JSON.stringify(buildDemoDataset({ now: NOW }))).toBe(JSON.stringify(data));
  });
});

describe('로그인 — 앱의 실제 로그인 쿼리가 통과한다', () => {
  let fs;
  beforeAll(() => { fs = createFakeFirestore(); fs.seed(data); });

  it('교사: where id == "demo" 로 찾고 비밀번호가 맞는다', async () => {
    const snap = await fs.getDocs(fs.query(fs.collection(fs.db, 'teachers'), fs.where('id', '==', DEMO_TEACHER.id)));
    expect(snap.size).toBe(1);
    expect(snap.docs[0].data().password).toBe(DEMO_TEACHER.password);
  });

  it('학생: 번호를 문자열로 먼저 찾고(없음) 숫자로 다시 찾는 앱 흐름대로 찾아진다', async () => {
    const base = [fs.where('school', '==', DEMO_SCHOOL), fs.where('grade', '==', DEMO_GRADE), fs.where('class', '==', DEMO_CLASS)];
    const byString = await fs.getDocs(fs.query(fs.collection(fs.db, 'students'), ...base, fs.where('number', '==', String(DEMO_STUDENT_NUMBER))));
    expect(byString.empty).toBe(true);
    const byNumber = await fs.getDocs(fs.query(fs.collection(fs.db, 'students'), ...base, fs.where('number', '==', DEMO_STUDENT_NUMBER)));
    expect(byNumber.size).toBe(1);
    expect(byNumber.docs[0].data().password).toBe(DEMO_STUDENT_PASSWORD);
  });
});

describe('감정 기록', () => {
  it('모든 감정 이름이 감정 카탈로그에 있고 강도는 문자열이다(운영 스키마와 같게)', () => {
    const names = new Set(EMOTION_CATALOG.map((e) => e.name));
    for (const e of values('emotions')) {
      expect(names.has(e.emotion)).toBe(true);
      expect(typeof e.intensity).toBe('string');
      expect(e.grade).toBe(DEMO_GRADE);
    }
  });

  it('오늘 긴급 알림(부정 감정·강도 5)은 은우 한 명', () => {
    const alerts = values('emotions').filter((e) => e.date === TODAY && e.category === 'negative' && e.intensity === '5');
    expect(alerts.map((e) => e.studentName)).toEqual(['장은우']);
  });

  it('체험 학생은 오늘 아직 기록하지 않았다 — 체험자가 직접 기록해 볼 수 있게', () => {
    expect(values('emotions').some((e) => e.date === TODAY && e.studentNumber === DEMO_STUDENT_NUMBER)).toBe(false);
  });

  // 체험은 아무 날에나 열린다 — 평일·주말·월초·연초 어느 날이든 같은 이야기가 보여야 한다.
  it.each([
    '2026-09-30T10:30', '2026-09-26T08:10', '2026-09-27T20:00', '2026-10-01T09:00',
    '2026-11-14T10:00', '2027-01-01T12:00', '2027-03-02T09:00', '2027-06-30T23:30',
  ])("%s: 감정 분석의 '우선 확인'은 이야기의 주인공 4명뿐", (when) => {
    const now = Date.parse(`${when}:00+09:00`);
    const ds = buildDemoDataset({ now });
    const students = Object.values(ds.students).map((s) => ({ ...s, studentNumber: s.number }));
    const profiles = buildStudentEmotionProfiles(Object.values(ds.emotions), students, { endDate: new Date(now) });
    const priority = profiles.filter((p) => p.status.id === 'priority').map((p) => p.name).sort();
    expect(priority).toEqual(['강지아', '신하은', '장은우', '한예준'].sort());
  });
});

describe('교우관계', () => {
  it('이번 달 관계망에서 선택받지 못한 학생은 은우 한 명', () => {
    const month = '2026-09';
    const students = Object.entries(data.students).map(([id, s]) => ({ id, ...s }));
    const model = buildNetworkModel({ students, results: values('relationshipResults'), month });
    expect(model.stats.participatedCount).toBe(20);
    expect(model.stats.unchosen.map((s) => s.name)).toEqual(['장은우']);
  });

  it('하은(14)·예준(11)은 서로를 같이 놀고 싶지 않은 친구로 골랐다(상호 기피)', () => {
    const month = '2026-09';
    const students = Object.entries(data.students).map(([id, s]) => ({ id, ...s }));
    const model = buildNetworkModel({ students, results: values('relationshipResults'), month });
    const mutualAvoid = model.pairs.filter((p) => p.kind === 'avoid' && p.mutual).map((p) => [p.source, p.target].sort((a, b) => a - b).join('-'));
    expect(new Set(mutualAvoid)).toEqual(new Set(['11-14']));
  });

  it('지난달 자료도 있어 월별 비교가 된다', () => {
    const months = new Set(values('relationshipResults').map((r) => r.month));
    expect(months).toEqual(new Set(['2026-08', '2026-09']));
  });
});

describe('검사 결과', () => {
  it('성격검사 점수는 답안에서 앱의 채점 함수로 계산한 값', () => {
    for (const r of values('personalityResults')) {
      expect(r.answers).toHaveLength(60);
      const scores = computeBig5Scores(PERSONALITY_ITEMS_V2, r.answers);
      for (const [k, v] of Object.entries(scores)) expect(r.scores[k]).toBeCloseTo(v, 1);
    }
  });

  it('문장완성검사 판정값은 앱이 허용하는 4가지 중 하나', () => {
    const allowed = new Set(['excellent', 'good', 'needs_attention', 'needs_support']);
    for (const r of values('sct_tests')) {
      for (const status of Object.values(r.analysis.categoryStatus)) expect(allowed.has(status)).toBe(true);
    }
  });

  it('학생 화면 구성 문서 ID가 앱 규칙과 같다(다르면 학생 홈에 활동이 안 뜬다)', () => {
    expect(Object.keys(data.classSettings)).toEqual([classSettingsDocId(DEMO_SCHOOL, DEMO_GRADE, DEMO_CLASS)]);
  });
});

describe('크기', () => {
  it('탭 저장소(sessionStorage)에 여유 있게 들어간다', () => {
    const fs = createFakeFirestore();
    fs.seed(data);
    expect(fs.serialize().length).toBeLessThan(1024 * 1024);
  });
});
