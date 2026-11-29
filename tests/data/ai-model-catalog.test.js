import { describe, it, expect } from 'vitest';
import { AI_MODEL_CATALOG, formatPrice, getModelPrice } from '../../src/data/ai-model-catalog.js';
import { DEFAULT_AI_MODELS, isValidModelName } from '../../src/data/ai-models-repository.js';
import { AI_PROVIDERS } from '../../src/services/ai-gateway.js';

const NOW = new Date('2026-11-30T00:00:00Z');

describe('AI 모델과 요금 목록', () => {
  it('두 서비스의 모델마다 이름과 입력·출력 요금이 있고 이름이 겹치지 않는다', () => {
    expect(Object.keys(AI_MODEL_CATALOG)).toEqual(Object.keys(AI_PROVIDERS));
    Object.values(AI_MODEL_CATALOG).forEach(({ priceUrl, models }) => {
      expect(priceUrl).toMatch(/^https:\/\//);
      expect(new Set(models.map(({ id }) => id)).size).toBe(models.length);
      models.forEach((model) => {
        expect(isValidModelName(model.id), model.id).toBe(true);
        const { input, output } = getModelPrice(model, NOW);
        expect(input, model.id).toBeGreaterThan(0);
        expect(output, model.id).toBeGreaterThan(0);
      });
    });
  });

  it('OpenAI 모델을 다섯 개 이상 고를 수 있다', () => {
    expect(AI_MODEL_CATALOG.openai.models.length).toBeGreaterThanOrEqual(5);
  });

  it.each(Object.keys(AI_MODEL_CATALOG))('%s의 기본 모델은 목록에서 가장 저렴하고, 목록은 저렴한 순서다', (provider) => {
    const { models } = AI_MODEL_CATALOG[provider];
    const prices = models.map((model) => getModelPrice(model, NOW));
    expect(DEFAULT_AI_MODELS[provider]).toBe(models[0].id);
    prices.slice(1).forEach((price, index) => {
      expect(price.input).toBeGreaterThanOrEqual(prices[index].input);
      expect(price.output).toBeGreaterThanOrEqual(prices[index].output);
    });
  });

  it('요금이 바뀌는 날부터 새 요금을 보여 준다', () => {
    const model = AI_MODEL_CATALOG.gemini.models.find(({ id }) => id === 'gemini-3.8-flash');
    expect(getModelPrice(model, new Date('2026-12-31T12:00:00Z'))).toEqual({ input: 0.75, output: 3.75 });
    expect(getModelPrice(model, new Date('2027-01-01T12:00:00Z'))).toEqual({ input: 1.5, output: 7.5 });
  });

  it('요금을 달러 소수 둘째 자리까지 보여 준다', () => {
    expect(formatPrice(0.1)).toBe('$0.10');
    expect(formatPrice(2)).toBe('$2.00');
  });
});
