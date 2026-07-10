import { describe, it, expect, vi } from 'vitest';
import {
  wordProgressDocId,
  normalizeWordMap,
  learnedNames,
  wordsLearnedOn,
  nextWordToLearn,
  buildWordProgressPayload,
} from '../../src/data/emotion-word-progress.js';
import {
  EMOTION_WORD_PROGRESS_COLLECTION,
  fetchStudentWordProgress,
  saveLearnedWord,
} from '../../src/data/emotion-word-progress-repository.js';

const STUDENT = { school: '한국초', grade: '4', class: '1', number: '1', name: '권율' };

describe('emotion-word-progress (pure)', () => {
  it('docId는 학교_학년_반_번호(특수문자 제거)', () => {
    expect(wordProgressDocId('한국초', '4', '1', '1')).toBe('한국초_4_1_1');
    expect(wordProgressDocId('한국 초!', 4, 1, 12)).toBe('한국초_4_1_12');
  });

  it('normalizeWordMap: 객체가 아니면 빈 맵, 문자열 날짜만 유지', () => {
    expect(normalizeWordMap(null)).toEqual({});
    expect(normalizeWordMap({ '기뻐': '2026-07-10', '슬퍼': 123, '화가 나': '2026-07-09' }))
      .toEqual({ '기뻐': '2026-07-10', '화가 나': '2026-07-09' });
  });

  it('learnedNames / wordsLearnedOn', () => {
    const words = { '기뻐': '2026-07-10', '슬퍼': '2026-07-09' };
    expect(learnedNames(words).sort()).toEqual(['기뻐', '슬퍼']);
    expect(wordsLearnedOn(words, '2026-07-10')).toEqual(['기뻐']);
    expect(wordsLearnedOn(words, '2026-07-08')).toEqual([]);
  });

  it('nextWordToLearn: 풀 순서대로 아직 안 배운 첫 단어', () => {
    const pool = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];
    expect(nextWordToLearn(pool, { A: '2026-07-01' })?.name).toBe('B');
    expect(nextWordToLearn(pool, { A: '2026-07-01', B: '2026-07-02', C: '2026-07-03' })).toBeNull();
    expect(nextWordToLearn([], {})).toBeNull();
  });

  it('buildWordProgressPayload: 병합용 payload', () => {
    const payload = buildWordProgressPayload({
      student: STUDENT, emotionName: '기뻐', ymd: '2026-07-10', now: 'NOW',
    });
    expect(payload).toEqual({
      school: '한국초', grade: '4', class: '1',
      studentNumber: '1', studentName: '권율',
      words: { '기뻐': '2026-07-10' },
      updatedAt: 'NOW',
    });
  });
});

describe('emotion-word-progress-repository', () => {
  function makeDeps(docData) {
    return {
      db: {},
      doc: vi.fn((db, coll, id) => ({ coll, id })),
      getDoc: vi.fn(async () => ({ exists: () => !!docData, data: () => docData })),
      setDoc: vi.fn(async () => {}),
    };
  }

  it('fetchStudentWordProgress: 문서 없으면 빈 맵', async () => {
    const deps = makeDeps(null);
    const words = await fetchStudentWordProgress(STUDENT, deps);
    expect(words).toEqual({});
    expect(deps.doc).toHaveBeenCalledWith(deps.db, EMOTION_WORD_PROGRESS_COLLECTION, '한국초_4_1_1');
  });

  it('fetchStudentWordProgress: words 맵 정규화 반환', async () => {
    const deps = makeDeps({ words: { '기뻐': '2026-07-10', bad: 5 } });
    expect(await fetchStudentWordProgress(STUDENT, deps)).toEqual({ '기뻐': '2026-07-10' });
  });

  it('saveLearnedWord: setDoc merge로 단어 1개 병합', async () => {
    const deps = makeDeps(null);
    await saveLearnedWord({ student: STUDENT, emotionName: '기뻐', ymd: '2026-07-10', now: 'NOW' }, deps);
    const [ref, payload, opts] = deps.setDoc.mock.calls[0];
    expect(ref).toEqual({ coll: EMOTION_WORD_PROGRESS_COLLECTION, id: '한국초_4_1_1' });
    expect(payload.words).toEqual({ '기뻐': '2026-07-10' });
    expect(opts).toEqual({ merge: true });
  });
});
