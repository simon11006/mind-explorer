import { describe, expect, it } from 'vitest';
import {
  buildEmotionInfo,
  buildEmotionRecordPayload,
} from '../../src/ui/emotion-flow/emotion-record-state.js';

describe('emotion record state', () => {
  it('builds the Firestore emotion record payload', () => {
    expect(buildEmotionRecordPayload({
      user: { school: 'alpha', grade: 3, class: '2', number: 5, name: 'Student' },
      selectedEmotion: { name: 'happy', icon: ':)', category: 'positive' },
      intensity: 4,
      reason: 'because',
      date: '2026-06-20',
      dateTime: '2026-06-20T10:00:00+09:00',
    })).toEqual({
      school: 'alpha',
      grade: 3,
      class: '2',
      studentNumber: 5,
      studentName: 'Student',
      date: '2026-06-20',
      dateTime: '2026-06-20T10:00:00+09:00',
      emotion: 'happy',
      intensity: 4,
      reason: 'because',
      category: 'positive',
    });
  });

  it('builds reusable emotion info for recommendation screens', () => {
    expect(buildEmotionInfo({
      selectedEmotion: { name: 'happy', icon: ':)', category: 'positive' },
      intensity: 4,
      reason: 'because',
      date: '2026-06-20',
      timestamp: '2026-06-20T10:00:00+09:00',
    })).toEqual({
      emotion: 'happy',
      icon: ':)',
      intensity: 4,
      reason: 'because',
      date: '2026-06-20',
      timestamp: '2026-06-20T10:00:00+09:00',
      category: 'positive',
    });
  });
});
