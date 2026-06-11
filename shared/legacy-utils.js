/*
 * 공용 레거시 유틸 (클래식 <script>, index.html에서 "맨 처음" 로드).
 *
 * 배경: 같은 이름의 top-level 함수가 여러 파일에 복붙돼 있었다. 클래식 스크립트에서는
 *       전역 함수가 "마지막에 로드된 정의"로 덮어써지므로, 실제로는 그 마지막 로드본(승자)
 *       하나만 모든 호출에서 쓰이고 있었다(나머지는 죽은 코드).
 * 정책: 그 "승자" 본문을 여기 한 곳에 두고 각 파일의 사본을 제거한다. 이 파일이 가장 먼저
 *       로드되므로 모든 후속 스크립트(로드시점·상호작용시점 모두)에서 항상 사용 가능하다.
 * 동작 보존: 통합 전에도 전역에서 쓰이던 값이 바로 이 승자 버전이다 → 동작 변화 없음.
 *
 * 각 함수 옆에 원래 "승자" 출처 파일을 적어둔다.
 */

// formatDate — 승자 출처: teacher/t-resource-share.js (가장 늦게 로드되던 정의)
function formatDate(date) {
    if (!date) return '-';

    try {
        let d;

        // Firestore Timestamp인 경우
        if (date && typeof date.toDate === 'function') {
            d = date.toDate();
        }
        // 이미 Date 객체인 경우
        else if (date instanceof Date) {
            d = date;
        }
        // 문자열이나 숫자인 경우
        else {
            d = new Date(date);
        }

        // 유효하지 않은 날짜인지 확인
        if (isNaN(d.getTime())) {
            console.warn('Invalid date:', date);
            return '-';
        }

        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    } catch (error) {
        console.error('Date formatting error:', error, date);
        return '-';
    }
}
