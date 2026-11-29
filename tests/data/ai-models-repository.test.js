import { describe, it, expect, vi } from 'vitest';
import { createFakeFirestore } from '../../src/app/demo/fake-firestore.js';
import {
  DEFAULT_AI_MODELS, createAiModelLoader, fetchAiModels, isValidModelName, saveAiModels,
} from '../../src/data/ai-models-repository.js';

describe('관리자가 정한 AI 모델', () => {
  it('저장한 적이 없으면 기본 모델을 쓴다', async () => {
    expect(await fetchAiModels(createFakeFirestore())).toEqual(DEFAULT_AI_MODELS);
  });

  it('두 서비스의 모델을 함께 저장하고 관리자 계정 문서는 건드리지 않는다', async () => {
    const fs = createFakeFirestore();
    fs.seed({ system: { admin: { name: '관리자' } } });
    await saveAiModels({ gemini: ' gemini-3.8-flash ', openai: 'gpt-6-luna' }, fs);
    expect(await fetchAiModels(fs)).toEqual({ gemini: 'gemini-3.8-flash', openai: 'gpt-6-luna' });
    expect(JSON.parse(fs.serialize()).system.admin).toEqual({ name: '관리자' });
  });

  it('주소를 바꿀 수 있는 잘못된 모델 이름은 저장하지도 쓰지도 않는다', async () => {
    const fs = createFakeFirestore();
    for (const gemini of ['', 'a b', '../x', 'model?key=1', 'a'.repeat(200)]) {
      expect(isValidModelName(gemini)).toBe(false);
      await expect(saveAiModels({ gemini, openai: 'gpt-6-luna' }, fs)).rejects.toThrow('모델 이름');
    }
    expect(JSON.parse(fs.serialize()).system || {}).toEqual({});
    fs.seed({ system: { aiModels: { gemini: '../x', openai: 'gpt-6-luna' } } });
    expect(await fetchAiModels(fs)).toEqual({ gemini: DEFAULT_AI_MODELS.gemini, openai: 'gpt-6-luna' });
  });
});

describe('모델 설정 불러오기', () => {
  const saved = { gemini: 'gemini-a', openai: 'gpt-a' };

  it('요청마다 DB를 읽지 않고, 시간이 지나면 새 설정을 다시 읽는다', async () => {
    let time = 0;
    const load = vi.fn().mockResolvedValueOnce(saved).mockResolvedValueOnce({ ...saved, openai: 'gpt-b' });
    const loader = createAiModelLoader({ load, now: () => time, ttl: 1000 });
    expect(await Promise.all([loader.get(), loader.get()])).toEqual([saved, saved]);
    expect(load).toHaveBeenCalledTimes(1);
    time = 1001;
    expect((await loader.get()).openai).toBe('gpt-b');
  });

  it('관리자가 저장하면 바로 새 모델을 쓴다', async () => {
    const loader = createAiModelLoader({ load: vi.fn().mockResolvedValue(saved) });
    await loader.get();
    loader.set({ gemini: 'gemini-b', openai: 'gpt-b' });
    expect(await loader.get()).toEqual({ gemini: 'gemini-b', openai: 'gpt-b' });
  });

  it('불러오지 못하면 마지막 설정이나 기본 모델로 계속 작동하고 다음에 다시 시도한다', async () => {
    let time = 0;
    const load = vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(saved)
      .mockRejectedValueOnce(new Error('network'));
    const loader = createAiModelLoader({ load, now: () => time, ttl: 1000 });
    expect(await loader.get()).toEqual(DEFAULT_AI_MODELS);
    expect(await loader.get()).toEqual(saved);
    time = 1001;
    expect(await loader.get()).toEqual(saved);
  });
});
