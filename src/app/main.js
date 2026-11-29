// 0. 체험 모드 — 앱의 어떤 코드보다 먼저: localStorage 격리와 가짜 DB 선택이 여기서 끝난다.
//    (체험이 아니면 아무것도 하지 않는다.) src/app/demo 참고.
import './demo/demo-runtime.js';

// 1. Firebase must initialise first — classic scripts read window.db
import './firebase-bootstrap.js';
// 모든 AI 요청이 공용 코드를 거치게 한다(Gemini·OpenAI)
import './ai-gateway-setup.js';

// 2. Shared utilities and language layer
import './legacy-utils-classic.js';
import '../../lang/translations.js';
import '../../lang/i18n.js';
import '../../lang/sct-questions.js';
import '../../lang/module-integration.js';

// 3. Core app (defines AppState, showScreen, login/logout)
import './app-classic.js';
import './student-session-watch.js';
import './ai-consent-watch.js';

// 4. Student feature modules
import '../ui/student-dashboard-classic/student-dashboard-classic.js';
import '../ui/emotion-classic/emotion-module-classic.js';
import '../ui/sct-classic/sct-module-classic.js';
import '../ui/htp-classic/htp-module-classic.js';
import '../ui/worry-classic/worry-module-classic.js';
import '../ui/personality-classic/personality-module-classic.js';
import '../ui/relationship-classic/relationship-module-classic.js';

// 5. Teacher feature modules
import '../ui/teacher-main/main-classic.js';
import '../ui/teacher-today-classic/today-classic.js';
// t-screenshot-module.js Phase P 완료(2026-07-05) — src/ui/teacher-today/screenshot.js로 이전, 삭제.
// t-students-main.js Phase P 완료(2026-07-05) — src/ui/teacher-students/로 전체 이전, 삭제.
import '../ui/teacher-students-detail/students-detail-classic.js';
// t-teacher-management.js Phase P 완료(2026-07-05) — src/ui/teacher-management/로 전체 이전, 삭제.
import '../ui/teacher-analysis/index.js';
import '../ui/teacher-sct/sct-classic.js';
import '../ui/teacher-htp/htp-classic.js';
import '../ui/teacher-report-manager/report-manager-classic.js';
import '../ui/teacher-overview/overview-classic.js';
import '../ui/teacher-counseling/counseling-classic.js';
import '../ui/teacher-resource-share/resource-share-classic.js';
import '../../relationship-report.js';
import '../ui/teacher-relationship/relationship-classic.js';
// t-growth-trend.js Phase P 완료(2026-07-05) — src/ui/growth-trend/로 전체 이전, 삭제.

// 6. Cross-cutting class/level utilities
import '../ui/class-emotion-level-classic/class-emotion-level-classic.js';
import '../ui/emotion-learning-progress-classic/emotion-learning-progress-classic.js';

// 7. React shell (app host, login, data bridge, init fallback)
import '../shell/app-shell.js';
import '../ui/login/mount.js';
import '../ui/demo/mount.js';
import '../data/index.js';
import './app-host.jsx';
import './legacy-init-fallback.js';

// 8. Legacy global helpers (modal, gemini API, action delegation) — must be last
import './legacy-globals.js';
