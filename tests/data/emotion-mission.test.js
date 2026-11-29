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

  const missionOf = (emotion, random = () => 0.4) => buildEmotionMission({ emotion, level: emotion.unlockLevel, random });

  it('감정마다 행동 선택지와 도움말이 따로 있다(가족끼리 같은 문구를 나눠 쓰지 않는다)', () => {
    const missions = EMOTION_CATALOG.map((emotion) => missionOf(emotion));
    const helpful = missions.map((m) => m.actionOptions.find((option) => option.helpful).text);
    expect(new Set(helpful).size).toBe(EMOTION_CATALOG.length);
    expect(new Set(missions.map((m) => m.skill)).size).toBe(EMOTION_CATALOG.length);
    missions.forEach((m) => {
      expect(new Set(m.actionOptions.map((option) => option.text)).size, m.emotion.name).toBe(3);
    });
  });

  it('이야기와 정답 단서에 정답 감정 이름이 그대로 나오지 않는다', () => {
    const stems = { '화가 나': '화가 나', '실망했어': '실망', '신나': '신나', '눈물나': '눈물나', '설레': '설레', '기뻐': '기뻐', '슬퍼': '슬퍼' };
    EMOTION_CATALOG.forEach((emotion) => {
      const trimmed = stems[emotion.name] || emotion.name.replace(/(스러워|로워|해|돼|워|나|려|라|져)$/, '');
      // 한 글자만 남으면 다른 낱말까지 걸리므로 이름 전체로 검사한다.
      const stem = trimmed.length > 1 ? trimmed : emotion.name;
      const mission = missionOf(emotion);
      const clue = mission.clueOptions.find((option) => option.correct).text;
      expect(`${mission.story.join(' ')} ${clue}`, emotion.name).not.toContain(stem);
    });
  });

  it('주인공 이름과 조사가 자연스럽다', () => {
    EMOTION_CATALOG.forEach((emotion) => {
      const { character } = buildEmotionMission({ emotion, level: emotion.unlockLevel });
      const hasFinalConsonant = (character.charCodeAt(character.length - 1) - 0xac00) % 28 !== 0;
      expect(hasFinalConsonant, `${character}이는`).toBe(true);
    });
  });

  it('뜻이 많이 겹치는 감정은 오답 보기로 나오지 않는다', () => {
    const byName = (name) => EMOTION_CATALOG.find((item) => item.name === name);
    [['외로워', '쓸쓸해'], ['지루해', '심심해'], ['기대돼', '설레'], ['긴장돼', '떨려'], ['고민돼', '망설여져']].forEach(([name, similar]) => {
      for (let i = 0; i < 40; i += 1) {
        const names = buildEmotionMission({ emotion: byName(name), level: 8 }).labelOptions.map((option) => option.name);
        expect(names).toHaveLength(3);
        expect(names).toContain(name);
        expect(names).not.toContain(similar);
      }
    });
  });

  it('장면 그림은 원래 비율을 지킨다', () => {
    const ratio = (name) => missionOf(EMOTION_CATALOG.find((item) => item.name === name)).scene.style.aspectRatio;
    expect(ratio('행복해')).toBe('0.8');
    expect(ratio('즐거워')).toBe('1');
    expect(ratio('떨려')).toBe('0.75');
  });
});
