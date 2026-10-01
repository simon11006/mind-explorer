// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { resolveActiveApiKey } from '../../src/data/active-api-key.js';

afterEach(() => { delete window.getActiveApiKey; });

describe('resolveActiveApiKey', () => {
  it('학생은 반 선생님 키(getActiveApiKey, 비동기)를 기다려서 쓴다 — Promise가 키 자리에 들어가면 안 된다', async () => {
    window.getActiveApiKey = vi.fn().mockResolvedValue('AIza-teacher-key ');
    const key = await resolveActiveApiKey({ apiKey: 'AIza-system-key' });
    expect(key).toBe('AIza-teacher-key');
  });

  it('찾는 함수가 없거나 실패하면 시스템 키로 돌아간다', async () => {
    expect(await resolveActiveApiKey({ apiKey: 'AIza-system-key' })).toBe('AIza-system-key');
    window.getActiveApiKey = vi.fn().mockRejectedValue(new Error('x'));
    expect(await resolveActiveApiKey({ apiKey: 'AIza-system-key' })).toBe('AIza-system-key');
  });

  it('아무 키도 없으면 빈 문자열(호출부가 기본 문구로 처리)', async () => {
    window.getActiveApiKey = vi.fn().mockResolvedValue('');
    expect(await resolveActiveApiKey({})).toBe('');
    expect(await resolveActiveApiKey(null)).toBe('');
  });
});
