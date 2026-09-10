import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { RELATIONSHIP_QUESTIONS } from '../../src/data/relationship-questions-bank.js';

/*
 * 교우관계 문항 "단일 출처" 계약.
 *
 * 왜 필요한가 (2026-09-10에 실제로 두 번 걸려 넘어질 뻔한 것):
 *  1) 문항 목록이 relationship-questions-bank.js와 relationship-module-classic.js에
 *     똑같이 두 벌 있었다. 한쪽만 고치면 학생 화면과 검증/스타일 분석이 어긋난다.
 *  2) lang/translations.js에 같은 문항의 번역이 또 있고, 화면은 t(key, fallback)로
 *     번역을 우선한다. 즉 문항 은행만 고치면 학생 화면은 그대로다.
 * 두 경로 모두 조용히 어긋나므로 소스 자체를 검사한다.
 */

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf-8');

describe('교우관계 문항 단일 출처', () => {
  it('클래식 모듈은 문항 목록을 자체 선언하지 않고 문항 은행에서 가져온다', () => {
    const classic = read('src/ui/relationship-classic/relationship-module-classic.js');
    expect(classic).not.toMatch(/const RELATIONSHIP_QUESTIONS\s*=\s*\[/);
    expect(classic).toMatch(/import\s*\{\s*RELATIONSHIP_QUESTIONS\s*\}\s*from\s*'\.\.\/\.\.\/data\/relationship-questions-bank\.js'/);
  });

  // 번역이 있으면 화면은 번역을 쓴다(t(key, fallback)). 은행만 고치고 번역을 두면
  // 학생 화면은 그대로다. 2026-09-10에 avoid 문구를 바꾸며 실제로 놓칠 뻔했고,
  // trust는 이 방식으로 오래 어긋나 있었다(은행 '비밀을 털어놓고 싶은 친구' /
  // 번역 '가장 신뢰하는 친구' → 학생은 번역을 봤다).
  const koQuestions = (() => {
    const translations = read('lang/translations.js');
    const anchor = translations.indexOf('"avoid": {');
    const start = translations.lastIndexOf('"questions"', anchor);
    const koBlock = translations.slice(start, anchor + 600);
    const re = /"(study|play|support|leader|trust|avoid)":\s*\{\s*"title":\s*"([^"]*)",\s*"description":\s*"([^"]*)",\s*"instruction":\s*"([^"]*)"/g;
    const found = new Map();
    for (const m of koBlock.matchAll(re)) {
      found.set(m[1], { title: m[2], description: m[3], instruction: m[4] });
    }
    return found;
  })();

  it('한국어 번역이 6문항을 모두 담고 있다', () => {
    expect([...koQuestions.keys()].sort()).toEqual(RELATIONSHIP_QUESTIONS.map((q) => q.id).sort());
  });

  it.each(RELATIONSHIP_QUESTIONS.map((q) => [q.id, q]))(
    '%s 문항의 한국어 번역이 문항 은행과 글자까지 같다',
    (id, question) => {
      const translated = koQuestions.get(id);
      expect(translated).toBeDefined();
      expect(translated.title).toBe(question.title);
      expect(translated.description).toBe(question.description);
      expect(translated.instruction).toBe(question.instruction);
    },
  );
});

describe('avoid 문항은 선호를 묻는다', () => {
  const avoid = RELATIONSHIP_QUESTIONS.find((q) => q.id === 'avoid');

  it('"어렵다"가 아니라 "하고 싶지 않다"로 묻는다', () => {
    // '어렵다'는 능력·상황에 대한 객관적 판단을 물어, 특수학급 학생처럼 실제로 함께
    // 활동하기 어려운 친구가 또래 거부로 잘못 집계됐다. 재려는 것은 정서적 거부다.
    expect(avoid.title).not.toMatch(/어려운|어렵/);
    expect(avoid.description).not.toMatch(/어려운|어렵/);
    expect(avoid.title).toMatch(/싶지 않은/);
  });

  it('2번(놀이) 문항과 같은 기준이라 사회적 선호도를 같은 잣대로 계산할 수 있다', () => {
    const play = RELATIONSHIP_QUESTIONS.find((q) => q.id === 'play');
    expect(play.title).toContain('놀');
    expect(avoid.title).toContain('놀');
  });
});

describe('문항 문구 규칙', () => {
  // 2명 이상 고르게 하면서 "가장 ~한 친구"라고 물으면 문항 안에서 모순이 생긴다.
  // trust 문항이 실제로 '가장 신뢰하는 친구'(최대 2명)여서 바로잡았다.
  it.each(RELATIONSHIP_QUESTIONS.filter((q) => q.maxSelections > 1).map((q) => [q.id, q]))(
    '%s: 여러 명을 고르는 문항은 최상급("가장")으로 묻지 않는다',
    (id, question) => {
      expect(question.title).not.toMatch(/가장/);
    },
  );
});
