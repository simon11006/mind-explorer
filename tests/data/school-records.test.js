import { describe, it, expect } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import { deleteSchoolRecords, renameSchoolRecords } from '../../src/data/school-records.js';

const DATE = '2026-11-30';

function schoolData(school, tag) {
  const place = { school, grade: '4', class: '1' };
  const who = { ...place, number: 3, name: '학생3' };
  const flat = { ...place, studentNumber: 3, studentName: '학생3' };
  return {
    teachers: { [`t-${tag}`]: { ...place, id: tag, name: '교사' } },
    students: { [`s-${tag}`]: who },
    emotions: { [`${school}_4_1_3_${DATE}`]: { ...flat, date: DATE } },
    sct_tests: { [`sct-${tag}`]: { student: who } },
    htp_tests: { [`htp-${tag}`]: { studentInfo: who, createdAt: new Date(0) } },
    pitr_tests: { [`pitr-${tag}`]: { student: who } },
    kfd_tests: { [`kfd-${tag}`]: { studentInfo: who } },
    personalityResults: { [`per-${tag}`]: flat },
    relationshipResults: { [`rel-${tag}`]: { ...flat, studentId: `${school}_4_1_3` } },
    personalityTeacherReports: { [`ptr-${tag}`]: { personalityResultId: `per-${tag}`, studentInfo: who } },
    relationshipTeacherReports: { [`rtr-${tag}`]: { relationshipResultId: `rel-${tag}`, studentId: `${school}_4_1_3` } },
    comprehensive_reports: { [`comprehensive_${school}_4_1_3`]: { studentNumber: 3 } },
    ai_analysis_results: { [`${school}_4_1_3_sct-${tag}_sct`]: { testId: `sct-${tag}`, analysisResult: `${school}에서 실시` } },
    counselingRecords: { [`c-${tag}`]: flat },
    counselingRequests: { [`${school}_4_1_3_111`]: flat },
    aiChatSessions: { [`chat-${tag}`]: { studentId: `${school}_4_1_3`, studentName: '학생3' } },
    worryPosts: { [`w-${tag}`]: { ...flat, authorId: `s-${tag}` } },
    student_badges: { [`b-${tag}`]: flat },
    emotionLearningProgress: { [`${school}_4_1_3_L1`]: { ...flat, level: 1 } },
    emotionWordProgress: { [`${school}_4_1_3`]: { ...flat, words: { 기뻐: DATE } } },
    studentDailyActivities: { [`a-${tag}`]: { ...flat, studentId: `s-${tag}` } },
    classSettings: { [`${school}_4_1`]: place },
    classMissions: { [`m-${tag}`]: place },
    relationship_ai_analysis: { [`${school}_4_1_2026-11_class`]: place },
    relationship_rankings: { [`${school}_4_1_2026-11`]: { ...place, rankings: { play: { 3: 1 } } } },
    explorer_ranking_snapshots: { [`${school}_4_1_daily_${DATE}`]: { ...place, ranks: { [`${school}_4_1_3`]: 1 } } },
  };
}

function setup(...seeds) {
  const fs = createFakeFirestore();
  seeds.forEach((seed) => fs.seed(seed));
  const all = () => Object.fromEntries(
    Object.entries(JSON.parse(fs.serialize())).filter(([, docs]) => Object.keys(docs).length > 0),
  );
  return { fs, all };
}

const plain = (data) => setup(data).all();

function failingBatch(fs, failAt) {
  let commits = 0;
  return () => {
    const batch = fs.writeBatch();
    const commit = batch.commit;
    batch.commit = async () => {
      commits += 1;
      if (commits >= failAt) throw new Error('network');
      await commit();
    };
    return batch;
  };
}

describe('학교 이름 변경', () => {
  it('학교의 모든 기록과 문서 ID가 새 이름으로 바뀌고 다른 학교는 그대로다', async () => {
    const { fs, all } = setup(schoolData('한국초', 'a'), schoolData('한국초등', 'b'));
    await renameSchoolRecords('한국초', '새봄초', fs);
    const expected = schoolData('새봄초', 'a');
    // 교사가 만든 보고서 본문처럼 글 안에 있는 학교 이름은 바꾸지 않는다.
    expected.ai_analysis_results['새봄초_4_1_3_sct-a_sct'].analysisResult = '한국초에서 실시';
    // 상담 요청은 필드로만 찾으므로 문서 ID는 그대로 둔다.
    expected.counselingRequests = { 한국초_4_1_3_111: expected.counselingRequests.새봄초_4_1_3_111 };
    const { fs: both } = setup(expected, schoolData('한국초등', 'b'));
    expect(all()).toEqual(JSON.parse(both.serialize()));
  });

  it('새 이름을 이미 쓰는 학교가 있으면 섞이지 않도록 막는다', async () => {
    const { fs, all } = setup(schoolData('한국초', 'a'), { teachers: { other: { school: '새봄초', id: 'x' } } });
    const before = all();
    await expect(renameSchoolRecords('한국초', '새봄초', fs))
      .rejects.toMatchObject({ userMessage: expect.stringContaining('이미') });
    expect(all()).toEqual(before);
  });

  it('새 이름으로 남은 기록이나 겹치는 문서 ID가 있어도 막는다', async () => {
    for (const left of [
      { aiChatSessions: { x: { studentId: '새봄초_4_1_9' } } },
      { sct_tests: { x: { student: { school: '새봄초' } } } },
      { emotionWordProgress: { 새봄초_4_1_3: { school: '다른초' } } },
    ]) {
      const { fs, all } = setup(schoolData('한국초', 'a'), left);
      const before = all();
      await expect(renameSchoolRecords('한국초', '새봄초', fs))
        .rejects.toMatchObject({ userMessage: expect.stringContaining('남아') });
      expect(all()).toEqual(before);
    }
  });

  it('나누어 저장하다 실패해도 같은 이름으로 다시 하면 끝난다', async () => {
    const many = {
      emotions: Object.fromEntries(Array.from({ length: 600 }, (_, i) => {
        const date = `d${i}`;
        return [`한국초_4_1_3_${date}`, { school: '한국초', grade: '4', class: '1', studentNumber: 3, date }];
      })),
    };
    const { fs, all } = setup(schoolData('한국초', 'a'), many);
    await expect(renameSchoolRecords('한국초', '새봄초', { ...fs, writeBatch: failingBatch(fs, 2) })).rejects.toThrow('network');
    expect(all().students['s-a'].school).toBe('한국초');
    await renameSchoolRecords('한국초', '새봄초', fs);
    expect(Object.keys(all().emotions)).toHaveLength(601);
    expect(Object.values(all().emotions).every(({ school }) => school === '새봄초')).toBe(true);
    expect(all().students['s-a'].school).toBe('새봄초');
    expect(all().comprehensive_reports).toEqual(plain(schoolData('새봄초', 'a')).comprehensive_reports);
    expect(all().schoolRenames).toBeUndefined();
  });

  it('조회가 실패하면 아무것도 바꾸지 않는다', async () => {
    const { fs, all } = setup(schoolData('한국초', 'a'));
    const before = all();
    const getDocs = async (q) => {
      if (q.path === 'student_badges') throw new Error('network');
      return fs.getDocs(q);
    };
    await expect(renameSchoolRecords('한국초', '새봄초', { ...fs, getDocs })).rejects.toThrow('network');
    expect(all()).toEqual(before);
  });
});

describe('학교 삭제', () => {
  it('학교의 기록을 빠짐없이 지우고 이름이 비슷한 다른 학교는 그대로 둔다', async () => {
    const { fs, all } = setup(schoolData('한국초', 'a'), schoolData('한국초등', 'b'));
    const counts = await deleteSchoolRecords('한국초', fs);
    expect(all()).toEqual(plain(schoolData('한국초등', 'b')));
    expect(counts).toMatchObject({ students: 1, teachers: 1, aiChatSessions: 1, kfd_tests: 1 });
  });

  it('다른 학교 글에 쓴 이 학교 교사의 댓글만 지운다', async () => {
    const comments = [{ authorId: 'a', isTeacher: true }, { authorId: 'b', isTeacher: true }];
    const { fs, all } = setup(schoolData('한국초', 'a'), { worryPosts: { other: { school: '다른초', comments } } });
    await deleteSchoolRecords('한국초', fs);
    expect(all().worryPosts.other.comments).toEqual([comments[1]]);
  });

  it('지우다 실패하면 학생과 교사가 남아 다시 삭제할 수 있다', async () => {
    const many = { emotions: Object.fromEntries(Array.from({ length: 600 }, (_, i) => [`e${i}`, { school: '한국초' }])) };
    const { fs, all } = setup(schoolData('한국초', 'a'), many);
    await expect(deleteSchoolRecords('한국초', { ...fs, writeBatch: failingBatch(fs, 2) })).rejects.toThrow('network');
    expect(all().students['s-a']).toBeDefined();
    expect(all().teachers['t-a']).toBeDefined();
    await deleteSchoolRecords('한국초', fs);
    expect(all()).toEqual({});
  });

  it('학교 이름이 비어 있으면 아무것도 지우지 않는다', async () => {
    const { fs, all } = setup(schoolData('한국초', 'a'));
    const before = all();
    await expect(deleteSchoolRecords('  ', fs)).rejects.toThrow();
    expect(all()).toEqual(before);
  });
});
