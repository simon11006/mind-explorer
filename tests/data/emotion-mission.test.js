import { describe, expect, it } from 'vitest';
import { buildEmotionMission } from '../../src/data/emotion-mission.js';
import { emotionsAtLevel, nextLevelEmotions } from '../../src/data/emotion-catalog.js';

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
      expect(mission.story, emotion.name).toHaveLength(3);
      expect(mission.story.join(' '), emotion.name).not.toContain('{name}');
    });
  });
});
