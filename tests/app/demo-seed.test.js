import { describe, it, expect, beforeAll } from 'vitest';
import {
  buildDemoDataset, DEMO_SCHOOL, DEMO_GRADE, DEMO_CLASS, DEMO_TEACHER, DEMO_STUDENT_NUMBER, DEMO_STUDENT_PASSWORD,
} from '../../src/app/demo/demo-seed.js';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { EMOTION_CATALOG } from '../../src/data/emotion-catalog.js';
import { buildNetworkModel } from '../../src/data/relationship-network.js';
import { buildStudentEmotionProfiles } from '../../src/data/emotion-analysis-v2.js';
import { getResearchPeriods, getMonthList } from '../../src/data/growth-trend-stats.js';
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
  it('요청한 학교명을 쓰되 학생과 기록은 가상 시드에서만 만든다', () => {
    const json = JSON.stringify(data);
    expect(DEMO_SCHOOL).toBe('처인초등학교');
    expect(json).not.toMatch(/체험초|행복초|한국초/);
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

  it('지난달·학년 초 자료도 있어 월별 비교가 된다', () => {
    const months = new Set(values('relationshipResults').map((r) => r.month));
    expect(months).toEqual(new Set(['2026-03', '2026-08', '2026-09']));
  });

  // 교우관계 탭은 지난 검사의 순위 문서(relationship_rankings)와 견줘 순위 변동을 보여 준다.
  // 체험에서는 지난달 화면을 연 적이 없으니 미리 넣어 둬야 "비교할 기록이 없다"고 나오지 않는다.
  it('지난달 순위가 저장돼 있어 이번 달 순위 변동이 보인다', () => {
    const doc = data.relationship_rankings['처인초등학교_4_2_2026-08'];
    expect(doc).toMatchObject({ school: DEMO_SCHOOL, grade: DEMO_GRADE, class: DEMO_CLASS, month: '2026-08' });
    expect(Object.keys(doc.rankings).sort()).toEqual(['avoid', 'leader', 'play', 'study', 'support', 'trust']);
    expect(doc.rankings.leader[4]).toBe(1); // 하윤이 리더 1위
    expect(doc.rankings.avoid).toEqual({ 14: 1, 17: 1 }); // 표가 같으면 같은 순위
    expect(doc.rankings.play[9]).toBeGreaterThan(1); // 지난달에는 은우를 고른 친구가 있었다
    expect(data.relationship_rankings['처인초등학교_4_2_2026-09']).toBeUndefined(); // 이번 달은 화면이 저장한다
  });
});

// 달 단위 화면은 '이번 달'이 기준이다. 성장 추이 분석은 기본으로 학년 초(3월)와 이번 달을 견준다.
describe('학년 초(3월) 기준 자료 — 성장 추이 분석', () => {
  it.each([
    ['2026-10-02T22:00', '2026-03', '2026-10'],
    ['2026-12-01T08:30', '2026-03', '2026-12'],
    ['2027-01-15T10:00', '2026-03', '2027-01'],
  ])('%s: 사전(%s)·사후(%s) 달 모두 감정 기록과 교우관계 검사가 있다', (when, preMonth, postMonth) => {
    const ds = buildDemoDataset({ now: Date.parse(`${when}:00+09:00`) });
    const periods = getResearchPeriods(getMonthList(preMonth, postMonth), {});
    expect(periods.preMonths).toEqual([preMonth]);
    expect(periods.postMonths).toEqual([postMonth]);
    const emotions = Object.values(ds.emotions);
    const studentsIn = (month) => new Set(emotions.filter((e) => e.date.startsWith(month)).map((e) => e.studentNumber)).size;
    expect(studentsIn(preMonth)).toBe(20);
    expect(studentsIn(postMonth)).toBeGreaterThanOrEqual(14);
    const relMonths = Object.values(ds.relationshipResults).map((r) => r.month);
    expect(relMonths.filter((m) => m === preMonth)).toHaveLength(20);
    expect(relMonths.filter((m) => m === postMonth)).toHaveLength(20);
  });

  it('학년 초 기록은 평일에만 있고, 최근 5주 기록과 날짜가 겹치지 않는다', () => {
    const start = Object.entries(data.emotions).filter(([id]) => id.startsWith('demo-emo-start-')).map(([, e]) => e);
    expect(start.length).toBeGreaterThan(200);
    start.forEach((e) => {
      expect(e.date.startsWith('2026-03-')).toBe(true);
      expect([0, 6]).not.toContain(new Date(`${e.date}T00:00:00Z`).getUTCDay());
    });
  });

  it('3~4월에 체험하면 학년 초가 곧 이번 달·지난달이라 따로 넣지 않는다', () => {
    for (const when of ['2027-03-10T09:00', '2027-04-06T09:00']) {
      const ds = buildDemoDataset({ now: Date.parse(`${when}:00+09:00`) });
      expect(new Set(Object.values(ds.relationshipResults).map((r) => r.month)).size).toBe(2);
      const dates = Object.values(ds.emotions).map((e) => `${e.studentNumber}/${e.date}`);
      expect(new Set(dates).size).toBe(dates.length); // 같은 날 두 번 기록한 학생이 없다
    }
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

// 교사 '검사 결과' 탭은 이번 분기(3~5·6~8·9~11·12~2월) 검사만 보여 준다. 분기가 막 바뀐 날에도
// 체험 학급의 검사가 이번 분기에 있어야 탭이 비지 않는다.
describe('검사 날짜는 이번 분기 안이다', () => {
  it.each([
    ['2026-10-02T22:00', [9, 10, 11]],
    ['2026-12-01T00:10', [12, 1, 2]],
    ['2026-12-05T09:00', [12, 1, 2]],
    ['2027-01-03T09:00', [12, 1, 2]],
    ['2027-03-02T09:00', [3, 4, 5]],
    ['2027-06-10T15:00', [6, 7, 8]],
  ])('%s', (when, months) => {
    const now = Date.parse(`${when}:00+09:00`);
    const ds = buildDemoDataset({ now });
    for (const coll of ['sct_tests', 'htp_tests', 'kfd_tests']) {
      const tests = Object.values(ds[coll]);
      expect(tests.length).toBeGreaterThan(0);
      tests.forEach((t) => {
        expect(months).toContain(Number(t.date.slice(5, 7)));
        expect(t.date <= new Date(now + 9 * 3600e3).toISOString().slice(0, 10)).toBe(true); // 미래 날짜가 아니다
      });
    }
  });
});

describe('크기', () => {
  it('탭 저장소(sessionStorage)에 여유 있게 들어간다', () => {
    const fs = createFakeFirestore();
    fs.seed(data);
    expect(fs.serialize().length).toBeLessThan(1024 * 1024);
  });
});
