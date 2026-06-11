// 5단계 위험도 체계 (높은 점수가 우수)
// teacher/t-overview.js 의 RiskLevels / getRiskLevelFromScore 와 동일한 동작을 고정한
// 순수 모듈입니다. (현재 t-overview.js는 classic <script>로 로드되어 직접 import할 수
// 없으므로, 이 파일은 회귀 테스트로 동작을 고정하는 "사양 문서" 역할을 합니다.)

export const RiskLevels = {
  excellent: { name: '매우 건강함', range: [9, 10], color: '#00BCD4', description: '모든 영역에서 건강한 적응' },
  good:      { name: '건강함',     range: [7, 8],  color: '#8BC34A', description: '대부분 영역에서 적절한 적응' },
  normal:    { name: '성장중',     range: [5, 6],  color: '#F9A825', description: '자연스러운 발달 과정' },
  attention: { name: '관심 필요',  range: [3, 4],  color: '#F57C00', description: '세심한 관심과 지원이 필요' },
  danger:    { name: '집중 지원',  range: [1, 2],  color: '#F44336', description: '전문적인 집중 지원 필요' },
};

export function getRiskLevelFromScore(score) {
  for (const [level, info] of Object.entries(RiskLevels)) {
    if (score >= info.range[0] && score <= info.range[1]) return level;
  }
  return 'normal';
}
