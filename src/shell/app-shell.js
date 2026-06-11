/*
 * App Shell 마운트 스크립트 (Task B3)
 *
 * - classic <script> 로 로드됨 (ES module 아님, 기존 36개 스크립트와 동일 방식).
 * - 활성화 조건: localStorage.getItem('useNewShell') === 'true' 이거나
 *   URL 쿼리스트링에 ?shell=new 가 있을 때만 동작.
 * - 활성화되면:
 *     1) <html> 요소에 'app-shell' 클래스를 추가하고
 *     2) src/shell/app-shell.css 를 동적으로 <link>로 삽입한다.
 * - 비활성 상태(기본값)에서는 아무 것도 하지 않는다 (완전 무동작, 기존 동작/외관 100% 동일).
 * - 디버깅을 위해 콘솔에 플래그 상태를 1줄 로그로 남긴다.
 */
(function () {
    'use strict';

    function isNewShellEnabled() {
        try {
            if (localStorage.getItem('useNewShell') === 'true') {
                return true;
            }
        } catch (e) {
            // localStorage 접근 불가 환경(예: 일부 임베드/프라이빗 모드) - 무시하고 계속 진행
        }

        try {
            var params = new URLSearchParams(window.location.search);
            if (params.get('shell') === 'new') {
                return true;
            }
        } catch (e) {
            // URL 파싱 불가 - 무시
        }

        return false;
    }

    var enabled = isNewShellEnabled();

    if (!enabled) {
        console.log('[app-shell] useNewShell flag OFF - app shell not applied (기존 화면 그대로)');
        return;
    }

    console.log('[app-shell] useNewShell flag ON - applying scoped app-shell CSS');

    document.documentElement.classList.add('app-shell');

    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'src/shell/app-shell.css';
    document.head.appendChild(link);
})();
