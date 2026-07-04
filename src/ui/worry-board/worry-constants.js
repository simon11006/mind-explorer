// Emotion tag / reaction catalogs for the worry board (고민 망원경).
// Moved from worry-module.js so both the student flow and the teacher/admin
// view can import the same source of truth.

export const emotionTags = [
  { id: 'worried', name: '걱정', icon: '😰', color: '#708090' },
  { id: 'anxious', name: '불안', icon: '😟', color: '#9370DB' },
  { id: 'angry', name: '화남', icon: '😠', color: '#FF6347' },
  { id: 'frustrated', name: '답답함', icon: '😤', color: '#8B0000' },
  { id: 'lonely', name: '외로움', icon: '😔', color: '#696969' },
  { id: 'scared', name: '두려움', icon: '😨', color: '#9932CC' },
  { id: 'sad', name: '슬픔', icon: '😢', color: '#4169E1' },
  { id: 'disappointed', name: '실망', icon: '😞', color: '#4682B4' },
  { id: 'other', name: '기타', icon: '🤷', color: '#A0A0A0' },
];

export const emotionReactions = [
  { id: 'like', name: '공감해요', icon: '💙' },
  { id: 'cheer', name: '응원해요', icon: '👍' },
  { id: 'hug', name: '안아줄게요', icon: '🤗' },
  { id: 'idea', name: '좋은 생각이에요', icon: '💡' },
];
