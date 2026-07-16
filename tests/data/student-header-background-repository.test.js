import { describe, expect, it, vi } from 'vitest';
import { saveStudentHeaderBackground } from '../../src/data/student-header-background-repository.js';

function depsWithStudent() {
  return {
    db: {},
    collection: vi.fn(() => ({})),
    query: vi.fn(() => ({})),
    where: vi.fn((...args) => args),
    getDocs: vi.fn(async () => ({
      forEach: (callback) => callback({ id: 'student-1', data: () => ({ name: '권율' }) }),
    })),
    doc: vi.fn((...args) => args),
    updateDoc: vi.fn(async () => undefined),
  };
}

describe('student header background repository', () => {
  it('saves a validated background id to the matched student document', async () => {
    const deps = depsWithStudent();
    await expect(saveStudentHeaderBackground(
      { school: 'A초', grade: '4', class: '1', number: '2' }, 'space', deps,
    )).resolves.toBe('space');
    expect(deps.updateDoc).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ headerBackground: 'space', updatedAt: expect.any(Date) }),
    );
  });
});
