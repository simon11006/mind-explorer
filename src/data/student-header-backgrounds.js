export const DEFAULT_STUDENT_HEADER_BACKGROUND = 'garden';

export const STUDENT_HEADER_BACKGROUNDS = [
  { id: 'garden', name: '옥상 정원', description: '맑고 편안한 아침', image: '/assets/student-header-garden.png' },
  { id: 'map', name: '탐험 지도', description: '상상력이 자라는 여행', image: '/assets/student-header-map.png' },
  { id: 'coast', name: '바닷가 탐험', description: '시원한 바다와 등대', image: '/assets/student-header-coast.png' },
  { id: 'space', name: '별빛 우주', description: '별을 찾는 관측소', image: '/assets/student-header-space.png' },
  { id: 'forest', name: '숲속 오솔길', description: '자연을 만나는 길', image: '/assets/student-header-forest.png' },
  { id: 'sunset', name: '노을 언덕', description: '포근한 방과 후', image: '/assets/student-header-sunset.png' },
];

export function resolveStudentHeaderBackground(id) {
  return STUDENT_HEADER_BACKGROUNDS.find((background) => background.id === id)
    || STUDENT_HEADER_BACKGROUNDS.find((background) => background.id === DEFAULT_STUDENT_HEADER_BACKGROUND);
}
