import { describe, it, expect } from 'vitest';
import {
  gradeTagInfo, subjectTagInfo, moduleTagInfo, buildResourcePostRowViewModel, sortPostsByType,
} from '../../src/data/resource-post-view-model.js';

describe('gradeTagInfo', () => {
  it('returns null for missing/placeholder input', () => {
    expect(gradeTagInfo(null)).toBeNull();
    expect(gradeTagInfo('-')).toBeNull();
  });

  it('builds a label/className pair from "N학년"', () => {
    expect(gradeTagInfo('4학년')).toEqual({ label: '4학년', className: 'grade-tag grade-4' });
  });
});

describe('subjectTagInfo', () => {
  it('returns null for missing/placeholder input', () => {
    expect(subjectTagInfo(null)).toBeNull();
    expect(subjectTagInfo('-')).toBeNull();
  });

  it('maps a known subject to its class', () => {
    expect(subjectTagInfo('수학')).toEqual({ label: '수학', className: 'subject-tag subject-math' });
  });

  it('falls back to subject-creative for an unknown subject', () => {
    expect(subjectTagInfo('알수없음')).toEqual({ label: '알수없음', className: 'subject-tag subject-creative' });
  });
});

describe('moduleTagInfo', () => {
  it('returns null for missing/placeholder input', () => {
    expect(moduleTagInfo(null)).toBeNull();
    expect(moduleTagInfo('-')).toBeNull();
  });

  it('strips "HTP "/"SCT " prefixes and maps to the right class', () => {
    expect(moduleTagInfo('HTP 마음그림여행')).toEqual({ label: '마음그림여행', className: 'module-tag module-drawing' });
  });

  it('falls back to module-comprehensive for an unknown module', () => {
    expect(moduleTagInfo('알수없음')).toEqual({ label: '알수없음', className: 'module-tag module-comprehensive' });
  });
});

describe('buildResourcePostRowViewModel', () => {
  const formatDate = (d) => `포맷:${d}`;

  it('builds grades from the grades array when present', () => {
    const post = { id: 'p1', grades: ['3학년', '4학년'] };
    const vm = buildResourcePostRowViewModel(post, 5, formatDate);
    expect(vm.grades).toEqual([
      { label: '3학년', className: 'grade-tag grade-3' },
      { label: '4학년', className: 'grade-tag grade-4' },
    ]);
  });

  it('falls back to a single grade field, appending "학년" when missing', () => {
    const post = { id: 'p1', grade: '5' };
    const vm = buildResourcePostRowViewModel(post, 1, formatDate);
    expect(vm.grades).toEqual([{ label: '5학년', className: 'grade-tag grade-5' }]);
  });

  it('treats "공통" as a complete grade label without appending 학년', () => {
    const post = { id: 'p1', grade: '공통' };
    const vm = buildResourcePostRowViewModel(post, 1, formatDate);
    expect(vm.grades).toEqual([{ label: '공통', className: 'grade-tag grade-공통' }]);
  });

  it('counts likes, comments, and detects file attachments', () => {
    const post = { id: 'p1', likes: ['a', 'b'], comments: [{}, {}, {}], files: [{}] };
    const vm = buildResourcePostRowViewModel(post, 1, formatDate);
    expect(vm.likeCount).toBe(2);
    expect(vm.commentCount).toBe(3);
    expect(vm.hasFiles).toBe(true);
  });

  it('defaults likeCount/commentCount/views/hasFiles when absent', () => {
    const post = { id: 'p1' };
    const vm = buildResourcePostRowViewModel(post, 1, formatDate);
    expect(vm.likeCount).toBe(0);
    expect(vm.commentCount).toBe(0);
    expect(vm.views).toBe(0);
    expect(vm.hasFiles).toBe(false);
  });

  it('formats the date via the injected formatDate function', () => {
    const post = { id: 'p1', createdAt: '2026-06-15' };
    const vm = buildResourcePostRowViewModel(post, 1, formatDate);
    expect(vm.dateLabel).toBe('포맷:2026-06-15');
  });
});

describe('sortPostsByType', () => {
  const posts = [
    { id: 'a', createdAt: '2026-06-01', likes: ['1'], views: 30 },
    { id: 'b', createdAt: '2026-06-15', likes: ['1', '2', '3'], views: 10 },
    { id: 'c', createdAt: '2026-06-10', likes: [], views: 50 },
  ];

  it('sorts by latest createdAt descending', () => {
    expect(sortPostsByType(posts, 'latest').map((p) => p.id)).toEqual(['b', 'c', 'a']);
  });

  it('sorts by like count descending', () => {
    expect(sortPostsByType(posts, 'popular').map((p) => p.id)).toEqual(['b', 'a', 'c']);
  });

  it('sorts by views descending', () => {
    expect(sortPostsByType(posts, 'views').map((p) => p.id)).toEqual(['c', 'a', 'b']);
  });

  it('does not mutate the original array', () => {
    const original = [...posts];
    sortPostsByType(posts, 'latest');
    expect(posts).toEqual(original);
  });

  it('returns posts in original order for an unrecognized sort type', () => {
    expect(sortPostsByType(posts, 'unknown').map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });
});
