import fs from 'node:fs';

const html = fs.readFileSync('index.html', 'utf8');
const failures = [];

const allowedClassicAppScripts = new Set([
  'shared/legacy-utils.js',
  'lang/translations.js',
  'lang/i18n.js',
  'lang/sct-questions.js',
  'lang/module-integration.js',
  'app.js',
  'student-dashboard.js',
  'emotion-module.js',
  'sct-module.js',
  'htp-module.js',
  'worry-module.js',
  'personality-module.js?v=20241228154000',
  'relationship-module.js',
  'teacher/t-main.js',
  'teacher/t-today.js',
  'teacher/t-screenshot-module.js',
  'teacher/t-students-main.js',
  'teacher/t-students-detail.js',
  'teacher/t-teacher-management.js',
  'teacher/t-analysis.js',
  'teacher/t-sct.js',
  'teacher/t-htp.js',
  'teacher/t-report-manager.js',
  'teacher/t-overview.js',
  'teacher/t-counseling.js',
  'teacher/t-resource-share.js',
  'relationship-report.js',
  'teacher/t-relationship.js',
  'teacher/t-growth-trend.js',
  'class-emotion-level.js',
  'emotion-learning-progress.js',
]);

function expect(condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

expect(
  html.includes('<script type="module" src="src/app/firebase-bootstrap.js"></script>'),
  'Firebase bootstrap must be loaded from src/app/firebase-bootstrap.js.'
);
expect(
  html.includes('<script type="module" src="src/app/main.js"></script>'),
  'App ESM bootstrap must be loaded from src/app/main.js.'
);
expect(
  !html.includes('import { initializeApp }'),
  'Firebase initializeApp import must not be inline in index.html.'
);
expect(
  !html.includes('https://unpkg.com/xlsx@0.18.5/dist/xlsx.full.min.js'),
  'Duplicate late SheetJS script must stay removed.'
);
expect(
  !html.includes('<script type="module" src="src/shell/app-shell.js"></script>'),
  'App shell bootstrap must be routed through src/app/main.js.'
);
expect(
  !html.includes('<script type="module" src="src/data/index.js"></script>'),
  'Data bridge bootstrap must be routed through src/app/main.js.'
);
expect(
  !html.includes("window.addEventListener('load', function ()"),
  'Late initApp load fallback must stay in src/app/legacy-init-fallback.js, not inline in index.html.'
);
expect(
  !html.includes('<script src="src/shell/app-shell.js" defer></script>'),
  'App shell bootstrap must not regress to a classic script.'
);

const htmlCloseCount = (html.match(/<\/html>/g) || []).length;
expect(htmlCloseCount === 1, `index.html must have exactly one closing </html>; found ${htmlCloseCount}.`);

const scriptTags = [...html.matchAll(/<script\b([^>]*)>/g)].map((match) => match[1]);
const classicAppScripts = scriptTags
  .map((attrs) => {
    const srcMatch = attrs.match(/\bsrc="([^"]+)"/);
    const typeMatch = attrs.match(/\btype="([^"]+)"/);
    return {
      src: srcMatch?.[1] || '',
      type: typeMatch?.[1] || '',
    };
  })
  .filter(({ src, type }) => src && type !== 'module' && !/^https?:\/\//.test(src))
  .map(({ src }) => src);

const unknownClassicAppScripts = classicAppScripts.filter((src) => !allowedClassicAppScripts.has(src));
expect(
  unknownClassicAppScripts.length === 0,
  `Unexpected classic app scripts added: ${unknownClassicAppScripts.join(', ')}`
);

if (failures.length) {
  console.error('React migration checks failed:');
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(
  `OK - React migration bootstrap checks passed (${classicAppScripts.length} known classic app scripts remain)`
);
