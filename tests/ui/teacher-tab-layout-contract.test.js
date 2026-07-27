import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/*
 * 교사 탭 레이아웃 계약 — CLAUDE.md "교사 탭 추가 절차"를 자동으로 강제한다.
 *
 * 왜 필요한가: 탭마다 헤더와 본문 폭이 어긋나면 탭을 옮길 때 내용이 덜컥 움직인다.
 * 2026-07-26 검사 안내서 탭이 자체 그라디언트 헤더 + max-width: 1180px를 써서 실제로
 * 이 문제가 났고, 렌더 테스트는 전부 통과했는데도 잡히지 않았다(jsdom은 외부 CSS를
 * 적용하지 않아 폭을 계산하지 못한다). 그래서 소스 자체를 검사한다.
 *
 * ⚠️ 교사 탭을 새로 추가하면 아래 TAB_VIEWS에 항목을 추가할 것.
 */

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf-8');

// { 탭 이름, 뷰 JSX, 루트 클래스, 그 클래스를 정의한 CSS }
const TAB_VIEWS = [
  {
    tab: '검사 안내서',
    jsx: 'src/ui/teacher-guide/TeacherGuideView.jsx',
    rootClass: 'tg-page',
    css: 'src/ui/teacher-guide/teacher-guide.css',
  },
  {
    tab: '성장 시스템 안내',
    jsx: 'src/ui/teacher-growth-system/TeacherGrowthSystemView.jsx',
    rootClass: 'teacher-growth-system',
    css: 'src/ui/teacher-growth-system/teacher-growth-system.css',
  },
  {
    tab: '학생 화면 구성',
    jsx: 'src/ui/teacher-student-home/TeacherStudentHomeView.jsx',
    rootClass: 'teacher-student-home',
    css: 'src/ui/teacher-student-home/teacher-student-home.css',
  },
];

// 루트 클래스의 첫 번째 규칙 블록만 잘라낸다(미디어쿼리·자손 선택자는 제외).
function rootRuleBlock(css, rootClass) {
  const re = new RegExp(`(^|\\})\\s*\\.${rootClass}\\s*\\{([^}]*)\\}`, 'm');
  const match = css.match(re);
  return match ? match[2] : null;
}

describe('교사 탭 레이아웃 계약', () => {
  TAB_VIEWS.forEach(({ tab, jsx, rootClass, css }) => {
    describe(tab, () => {
      it('공용 헤더 클래스를 쓴다(자체 헤더 금지)', () => {
        const source = read(jsx);
        expect(source, `${jsx}에 teacher-header-unified가 없음`).toContain('teacher-header-unified');
        expect(source, `${jsx}에 app-shell__teacher-header가 없음`).toContain('app-shell__teacher-header');
      });

      it('공용 헤더 안에 page-title / page-subtitle 구조를 갖춘다', () => {
        const source = read(jsx);
        expect(source).toContain('header-content');
        expect(source).toContain('title-section');
        expect(source).toContain('page-title');
      });

      it('루트 컨테이너에 max-width / margin auto / 좌우 padding을 두지 않는다', () => {
        const block = rootRuleBlock(read(css), rootClass);
        expect(block, `${css}에서 .${rootClass} 규칙을 찾지 못함`).not.toBeNull();

        expect(block, '루트에 max-width를 주면 이 탭만 본문이 좁아진다').not.toMatch(/max-width\s*:/);
        expect(block, '좌우 여백은 #tab-content가 담당한다').not.toMatch(/margin\s*:\s*0\s+auto/);
        // padding-bottom은 허용, 좌우 padding(축약형 padding 포함)은 금지.
        expect(block).not.toMatch(/(^|[;\s])padding\s*:/);
        expect(block).not.toMatch(/padding-(left|right|inline)/);

        expect(block, '루트는 width:100%로 #tab-content를 그대로 채운다').toMatch(/width\s*:\s*100%/);
      });

      it('프로젝트 규칙대로 !important를 쓰지 않는다', () => {
        const withoutComments = read(css).replace(/\/\*[\s\S]*?\*\//g, '');
        expect(withoutComments).not.toContain('!important');
      });
    });
  });

  it('새 탭은 관리자·교사 두 모드 모두에 버튼이 등록된다', () => {
    const main = read('src/ui/teacher-main/main-classic.js');
    const occurrences = (main.match(/data-tab="assessment-guide"/g) || []).length;
    expect(occurrences, '검사 안내서 탭 버튼이 두 모드에 모두 있어야 한다').toBe(2);
    expect(main).toContain("case 'assessment-guide':");
    expect(main).toContain("'assessment-guide': '검사 안내서를 불러오는 중'");
  });

  it('탭 mount는 공유 루트 레지스트리를 쓴다(createRoot 직접 호출 금지)', () => {
    ['src/ui/teacher-guide/mount.js', 'src/ui/teacher-growth-system/mount.js', 'src/ui/teacher-student-home/mount.js'].forEach((rel) => {
      const source = read(rel);
      expect(source, `${rel}`).toContain('getOrCreateSharedRoot');
      expect(source, `${rel}에서 createRoot를 직접 부르면 안 된다`).not.toMatch(/\bcreateRoot\s*\(/);
    });
  });
});
