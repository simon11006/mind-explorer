import { describe, expect, it } from 'vitest';
import { buildEmotionMission } from '../../src/data/emotion-mission.js';
import { EMOTION_CATALOG, emotionsAtLevel, nextLevelEmotions } from '../../src/data/emotion-catalog.js';

describe('emotion detective missions', () => {
  it('builds elementary-level clues, labels, actions, and a situation illustration', () => {
    const emotion = nextLevelEmotions(1)[0];
    const mission = buildEmotionMission({ emotion, level: 1, random: () => 0.4 });
    expect(mission.scene?.src).toContain('level-2-scenes.png');
    expect(mission.story).toHaveLength(3);
    expect(mission.story.join(' ')).toContain('하진');
    expect(mission.clueOptions).toHaveLength(3);
    expect(mission.clueOptions.filter((option) => option.correct)).toHaveLength(1);
    expect(mission.labelOptions.map((option) => option.name)).toContain(emotion.name);
    expect(mission.actionOptions.filter((option) => option.helpful)).toHaveLength(1);
    expect(mission.sentence).toContain(emotion.name);
  });

  it('maps every learnable emotion to generated situation art', () => {
    for (let level = 1; level < 8; level++) {
      nextLevelEmotions(level).forEach((emotion) => {
        const mission = buildEmotionMission({ emotion, level });
        expect(mission.scene, emotion.name).toBeTruthy();
        expect(mission.story, emotion.name).toHaveLength(3);
        expect(mission.story.join(' '), emotion.name).not.toContain('{name}');
      });
    }
  });

  it('gives every level-one preparation emotion a three-sentence story', () => {
    emotionsAtLevel(1).forEach((emotion) => {
      const mission = buildEmotionMission({ emotion, level: 1 });
      expect(mission.scene?.src, emotion.name).toContain('level-1-scenes.png');
      expect(mission.story, emotion.name).toHaveLength(3);
      expect(mission.story.join(' '), emotion.name).not.toContain('{name}');
    });
  });

  it('keeps story and situation art for every catalog emotion', () => {
    EMOTION_CATALOG.forEach((emotion) => {
      const mission = buildEmotionMission({ emotion, level: emotion.unlockLevel });
      expect(mission.scene, emotion.name).toBeTruthy();
      expect(mission.story, emotion.name).toHaveLength(3);
      expect(mission.story.every((line) => line.length >= 18), emotion.name).toBe(true);
    });
  });

  it('uses a unique, visible scene clue for every catalog emotion', () => {
    const correctClues = EMOTION_CATALOG.map((emotion) => {
      const mission = buildEmotionMission({ emotion, level: emotion.unlockLevel, random: () => 0.4 });
      return mission.clueOptions.find((option) => option.correct)?.text;
    });

    expect(correctClues.every(Boolean)).toBe(true);
    expect(new Set(correctClues).size).toBe(EMOTION_CATALOG.length);
  });

  it('describes the supportive friend shown in the 든든해 scene', () => {
    const emotion = EMOTION_CATALOG.find((item) => item.name === '든든해');
    const mission = buildEmotionMission({ emotion, level: emotion.unlockLevel, random: () => 0.4 });
    const clue = mission.clueOptions.find((option) => option.correct)?.text;

    expect(clue).toContain('친구가 어깨에 손을 얹고');
    expect(clue).not.toContain('몸의 힘이 풀려요');
  });
});
