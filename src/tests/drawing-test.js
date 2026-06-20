/*
 * 그림 기반 투사검사 공용 팩토리 (PITR·KFD 등).
 * 흐름(인트로→그리기→질문→저장→완료)·캔버스·저장 스키마·교사 결과 렌더가 동일하므로,
 * 검사별로 다른 부분만 config로 받아 한 번 구현한다. 새 그림검사 = config 1개.
 *
 * 마크업 클래스는 공용 `.dtest-*` (css/30-drawing-test.css). 모듈 화면(screenId)에 자기 DOM을 렌더.
 */
import { attachDrawingCanvas } from '../ui/drawing-canvas.js';
import { mountDrawingTestScreen } from '../ui/drawing-test/mount.js';

const PEN_COLORS = ['#222222', '#2e86de', '#27ae60', '#e74c3c', '#f1c40f', '#8e44ad', '#7f8c8d'];

function pad2(n) { return String(n).padStart(2, '0'); }
function localYMD(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/**
 * @param {Object} config
 * @param {string} config.testType        저장 testType + drawings 키
 * @param {string} config.saveCollection  Firestore 컬렉션명
 * @param {string} config.screenId        모듈 화면 div id
 * @param {string} config.emoji
 * @param {string} config.title
 * @param {string} config.introLead       (HTML 허용 — 고정 문자열)
 * @param {string[]} config.introGuide    (HTML 허용 — 고정 문자열들)
 * @param {string} config.stepTitle       그리기 화면 제목
 * @param {string} config.questionsTitle  질문 화면 제목
 * @param {string} config.completeLead    완료 화면 문구 (HTML 허용)
 * @param {string} config.emptyDrawAlert  빈 그림 제출 시 안내
 * @param {{id:string,text:string}[]} config.questions
 */
export function createDrawingTest(config) {
  const drawingKey = config.testType;
  let _canvas = null;
  const root = () => document.getElementById(config.screenId);

  function mountScreen(el, view, opts = {}) {
    try {
      return !!mountDrawingTestScreen(el, { view, config, ...opts });
    } catch (error) {
      console.error(`${config.testType} React 그림검사 화면 마운트 실패, 기존 렌더러로 전환:`, error);
      return false;
    }
  }

  function currentStudent() {
    const u = (window.AppState && window.AppState.currentUser) || {};
    return {
      school: u.school ?? null,
      grade: u.grade ?? null,
      class: u.class ?? null,
      number: u.number ?? null,
      name: u.name ?? '',
    };
  }

  // ---- 순수: 저장 페이로드 (htp_tests 골격) ----
  // askedQuestions: 실제로 학생에게 보인 질문들 [{id, text, source}] (표준 + AI 추가).
  // analysis: 제출 시 생성된 종합 해석 객체(없으면 null). (now 뒤에 둬서 기존 호출 호환)
  function buildPayload(student, drawingDataUrl, askedQuestions, answers = {}, now = new Date(), analysis = null) {
    const responses = {};
    for (const q of askedQuestions) {
      responses[q.id] = {
        question: q.text,
        answer: (answers[q.id] || '').trim(),
        source: q.source || 'standard', // 'standard' | 'ai'
      };
    }
    const iso = now.toISOString();
    return {
      student,
      testType: config.testType,
      drawings: { [drawingKey]: drawingDataUrl },
      responses,
      analysis: analysis || null, // 그림+문답 종합 AI 해석(교사 열람용)
      date: localYMD(now),
      createdAt: iso,
      completedAt: iso,
      timestamp: iso,
      shared: true,
    };
  }

  // ---- 순수: 분석 섹션 HTML(doc.analysis가 있을 때만) ----
  function renderAnalysisHTML(analysis) {
    if (!analysis || typeof analysis !== 'object') return '';
    const levelMap = { '높음': 'high', '보통': 'mid', '낮음': 'low' };
    const levelCls = levelMap[analysis.level] || 'mid';
    const obs = Array.isArray(analysis.observations) ? analysis.observations : [];
    const obsHtml = obs.length
      ? `<ul class="dtest-analysis-obs">${obs.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>` : '';
    return `<div class="dtest-analysis">
      <div class="dtest-analysis-head">🔎 AI 종합 해석${analysis.level ? ` <span class="dtest-analysis-level dtest-lv-${levelCls}">관심도 ${escapeHtml(analysis.level)}</span>` : ''}</div>
      ${analysis.summary ? `<p class="dtest-analysis-summary">${escapeHtml(analysis.summary)}</p>` : ''}
      ${obsHtml}
      ${analysis.suggestion ? `<div class="dtest-analysis-suggestion"><b>지원 제안</b> ${escapeHtml(analysis.suggestion)}</div>` : ''}
      <div class="dtest-analysis-note">※ AI 참고 의견입니다. 교사의 관찰과 함께 판단하세요.</div>
    </div>`;
  }

  // ---- 순수: 교사 열람용 결과 렌더 ----
  // 저장된 responses를 그대로 순회한다(질문이 검사/문서마다 다를 수 있으므로 — AI 추가질문 포함).
  function renderResultHTML(doc = {}) {
    const drawing = doc.drawings && doc.drawings[drawingKey];
    const date = doc.date || (doc.createdAt ? String(doc.createdAt).slice(0, 10) : '');
    const responses = doc.responses || {};
    const imgHtml = drawing
      ? `<div class="dtest-result-image"><img src="${escapeHtml(drawing)}" alt="${escapeHtml(config.title)} 그림"></div>`
      : `<div class="dtest-result-image dtest-result-noimg">🖼️ 그림 없음</div>`;
    const qaHtml = Object.values(responses).map((r, i) => {
      const answer = (r.answer || '').trim();
      // AI 출처는 화면에 표시하지 않는다(데이터에는 source가 남아있음). 질문은 번호로 제시.
      return `<div class="dtest-result-qa">
        <div class="dtest-result-q"><span class="dtest-q-num">${i + 1}</span> ${escapeHtml(r.question || '')}</div>
        <div class="dtest-result-a${answer ? '' : ' dtest-result-empty'}">${answer ? escapeHtml(answer) : '(응답 없음)'}</div>
      </div>`;
    }).join('');
    return `<div class="dtest-result">
      <div class="dtest-result-head">${config.emoji} ${escapeHtml(config.title)}${date ? ` <span class="dtest-result-date">${escapeHtml(date)}</span>` : ''}</div>
      ${imgHtml}
      <div class="dtest-result-qalist">${qaHtml}</div>
      ${renderAnalysisHTML(doc.analysis)}
    </div>`;
  }

  // ---- DOM 렌더링 ----
  function renderIntro() {
    const el = root();
    if (!el) return;
    _canvas = null;
    if (!mountScreen(el, 'intro')) {
      el.innerHTML = `
      <div class="module-content dtest-content">
        <div class="dtest-intro">
          <div class="dtest-emoji">${config.emoji}</div>
          <h1 class="dtest-title">${escapeHtml(config.title)}</h1>
          <p class="dtest-lead">${config.introLead}</p>
          <ul class="dtest-guide">${config.introGuide.map((g) => `<li>${g}</li>`).join('')}</ul>
          <button class="dtest-btn dtest-btn-primary" id="dtest-start">탐험 시작하기</button>
          <button class="dtest-btn dtest-btn-ghost" id="dtest-back-intro">대시보드로</button>
        </div>
      </div>`;
    }
    el.querySelector('#dtest-start').addEventListener('click', renderDrawing);
    el.querySelector('#dtest-back-intro').addEventListener('click', goBackToDashboard);
  }

  function renderDrawing() {
    const el = root();
    if (!el) return;
    if (!mountScreen(el, 'drawing', { penColors: PEN_COLORS })) {
      el.innerHTML = `
      <div class="module-content dtest-content">
        <h2 class="dtest-step-title">${escapeHtml(config.stepTitle)}</h2>
        <div class="dtest-toolbar">
          <div class="dtest-colors" id="dtest-colors">
            ${PEN_COLORS.map((c, i) => `<button class="dtest-color${i === 0 ? ' active' : ''}" data-color="${c}" style="background:${c}" aria-label="색 ${c}"></button>`).join('')}
          </div>
          <label class="dtest-width">굵기 <input type="range" id="dtest-width" min="1" max="14" value="3"></label>
          <button class="dtest-tool" id="dtest-eraser">🩹 지우개</button>
          <button class="dtest-tool" id="dtest-undo">↶ 되돌리기</button>
          <button class="dtest-tool" id="dtest-clear">🗑 전체 지우기</button>
        </div>
        <div class="dtest-canvas-wrap"><canvas id="dtest-canvas" width="800" height="560"></canvas></div>
        <div class="dtest-actions">
          <button class="dtest-btn dtest-btn-ghost" id="dtest-back-draw">← 처음으로</button>
          <button class="dtest-btn dtest-btn-primary" id="dtest-done">다 그렸어요 →</button>
        </div>
      </div>`;
    }

    _canvas = attachDrawingCanvas(el.querySelector('#dtest-canvas'));
    let penWidth = 3;

    el.querySelector('#dtest-colors').addEventListener('click', (e) => {
      const btn = e.target.closest('.dtest-color');
      if (!btn) return;
      el.querySelectorAll('.dtest-color').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      el.querySelector('#dtest-eraser').classList.remove('active');
      _canvas.setTool({ color: btn.dataset.color, erase: false });
    });
    el.querySelector('#dtest-width').addEventListener('input', (e) => {
      penWidth = parseInt(e.target.value) || 3;
      _canvas.setTool({ width: penWidth });
    });
    el.querySelector('#dtest-eraser').addEventListener('click', (e) => {
      e.currentTarget.classList.toggle('active');
      const erasing = e.currentTarget.classList.contains('active');
      _canvas.setTool({ erase: erasing, width: erasing ? Math.max(12, penWidth) : penWidth });
    });
    el.querySelector('#dtest-undo').addEventListener('click', () => _canvas.undo());
    el.querySelector('#dtest-clear').addEventListener('click', () => {
      if (confirm('그림을 전부 지울까요?')) _canvas.clear();
    });
    el.querySelector('#dtest-back-draw').addEventListener('click', renderIntro);
    el.querySelector('#dtest-done').addEventListener('click', () => {
      if (_canvas.state.isEmpty()) { alert(config.emptyDrawAlert); return; }
      prepareAndRenderQuestions(_canvas.toDataURL());
    });
  }

  // 표준 질문(고정) + AI가 그림을 보고 만든 추가 질문(3~5)을 합쳐 질문 화면으로.
  async function prepareAndRenderQuestions(drawingDataUrl) {
    const el = root();
    if (!el) return;
    const standard = config.standardQuestions.map((q) => ({ ...q, source: 'standard' }));

    // AI 추가 질문 생성기가 있으면 로딩 화면을 잠깐 보여주고 호출(실패 시 표준만).
    let extra = [];
    if (typeof config.extraQuestionProvider === 'function') {
      if (!mountScreen(el, 'loading', { message: '그림을 살펴보고 있어요...<br>잠깐만 기다려줘! 🔎' })) {
        el.innerHTML = `
        <div class="module-content dtest-content">
          <div class="dtest-ai-loading">
            <div class="dtest-emoji">${config.emoji}</div>
            <p class="dtest-lead">그림을 살펴보고 있어요...<br>잠깐만 기다려줘! 🔎</p>
            <div class="dtest-spinner"></div>
          </div>
        </div>`;
      }
      try {
        // 표준 질문을 함께 넘겨, AI가 "겹치지 않는" 추가 질문을 만들게 한다.
        const raw = await config.extraQuestionProvider(drawingDataUrl, config.standardQuestions);
        extra = (Array.isArray(raw) ? raw : []).map((q, i) => ({
          id: `ai${i + 1}`,
          text: typeof q === 'string' ? q : (q && q.text) || '',
          source: 'ai',
        })).filter((q) => q.text.trim());
      } catch (e) {
        console.warn(`${config.testType} AI 질문 생성 실패 — 표준 질문만 진행:`, e);
        extra = [];
      }
    }
    renderQuestions(drawingDataUrl, [...standard, ...extra]);
  }

  function renderQuestions(drawingDataUrl, askedQuestions) {
    const el = root();
    if (!el) return;
    if (!mountScreen(el, 'questions', { drawingDataUrl, askedQuestions })) {
      el.innerHTML = `
      <div class="module-content dtest-content">
        <h2 class="dtest-step-title">${escapeHtml(config.questionsTitle)}</h2>
        <div class="dtest-preview"><img src="${drawingDataUrl}" alt="내가 그린 그림"></div>
        <div class="dtest-questions">
          ${askedQuestions.map((q, i) => `
            <div class="dtest-q">
              <label for="dtest-${q.id}"><span class="dtest-q-num">${i + 1}</span> ${escapeHtml(q.text)}</label>
              <textarea id="dtest-${q.id}" rows="2" placeholder="자유롭게 적어줘"></textarea>
            </div>`).join('')}
        </div>
        <div class="dtest-actions">
          <button class="dtest-btn dtest-btn-ghost" id="dtest-back-q">← 그림 다시 그리기</button>
          <button class="dtest-btn dtest-btn-primary" id="dtest-submit">제출하기</button>
        </div>
      </div>`;
    }

    el.querySelector('#dtest-back-q').addEventListener('click', renderDrawing);

    // 입력 시작하면 빨간 테두리 즉시 해제 (HTP와 동일)
    for (const q of askedQuestions) {
      el.querySelector(`#dtest-${q.id}`).addEventListener('input', function() {
        if (this.value.trim()) this.classList.remove('dtest-error');
      });
    }

    el.querySelector('#dtest-submit').addEventListener('click', async () => {
      const answers = {};
      for (const q of askedQuestions) answers[q.id] = (el.querySelector(`#dtest-${q.id}`).value || '').trim();

      // 모든 질문 필수 답변 검사 (HTP와 동일 방식: 빈 칸 빨간 테두리 + 스크롤)
      let firstEmpty = null;
      let emptyCount = 0;
      for (const q of askedQuestions) {
        const ta = el.querySelector(`#dtest-${q.id}`);
        if (!answers[q.id]) {
          ta.classList.add('dtest-error');
          emptyCount++;
          if (!firstEmpty) firstEmpty = ta;
        } else {
          ta.classList.remove('dtest-error');
        }
      }
      if (emptyCount > 0) {
        alert(`📝 아직 ${emptyCount}개의 질문에 답하지 않았어요! 모든 질문에 답해주세요.`);
        firstEmpty.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstEmpty.focus();
        return;
      }

      // 제출 → (선택)종합 AI 해석 생성 → 저장 → 완료. 해석 실패/없음은 null로 graceful.
      if (!mountScreen(el, 'loading', { message: '마음을 살펴보고 정리하는 중이에요...<br>잠깐만 기다려줘! 💙' })) {
        el.innerHTML = `
        <div class="module-content dtest-content">
          <div class="dtest-ai-loading">
            <div class="dtest-emoji">${config.emoji}</div>
            <p class="dtest-lead">마음을 살펴보고 정리하는 중이에요...<br>잠깐만 기다려줘! 💙</p>
            <div class="dtest-spinner"></div>
          </div>
        </div>`;
      }
      try {
        let analysis = null;
        if (typeof config.analysisProvider === 'function') {
          const qa = askedQuestions.map((q) => ({ question: q.text, answer: answers[q.id] || '' }));
          try { analysis = await config.analysisProvider(drawingDataUrl, qa); }
          catch (e) { console.warn(`${config.testType} AI 해석 실패 — 해석 없이 저장:`, e); analysis = null; }
        }
        await save(drawingDataUrl, askedQuestions, answers, analysis);
        renderComplete();
      } catch (e) {
        console.error(`${config.testType} 저장 오류:`, e);
        alert('저장 중 문제가 발생했어요. 잠시 후 다시 시도해주세요.');
        renderQuestions(drawingDataUrl, askedQuestions);
      }
    });
  }

  async function save(drawingDataUrl, askedQuestions, answers, analysis = null) {
    const payload = buildPayload(currentStudent(), drawingDataUrl, askedQuestions, answers, new Date(), analysis);
    if (!window.db || typeof window.collection !== 'function' || typeof window.addDoc !== 'function') {
      throw new Error('Firestore가 준비되지 않았습니다');
    }
    // 테스트 결과 리포지토리 경계를 우선 사용(pitr/kfd → *_tests). 없으면 직접 addDoc 폴백.
    const docRef = window.MaumData && typeof window.MaumData.createTestResult === 'function'
      ? await window.MaumData.createTestResult(config.testType, payload, {
          db: window.db,
          collection: window.collection,
          addDoc: window.addDoc,
        })
      : await window.addDoc(window.collection(window.db, config.saveCollection), payload);
    console.log(`✅ ${config.testType} 저장 완료:`, docRef.id);
    return docRef.id;
  }

  function renderComplete() {
    const el = root();
    if (!el) return;
    _canvas = null;
    if (!mountScreen(el, 'complete')) {
      el.innerHTML = `
      <div class="module-content dtest-content">
        <div class="dtest-complete">
          <div class="dtest-emoji">🌈</div>
          <h1 class="dtest-title">잘했어요!</h1>
          <p class="dtest-lead">${config.completeLead}</p>
          <button class="dtest-btn dtest-btn-primary" id="dtest-done-home">대시보드로 돌아가기</button>
        </div>
      </div>`;
    }
    el.querySelector('#dtest-done-home').addEventListener('click', goBackToDashboard);
  }

  function goBackToDashboard() {
    if (_canvas && _canvas.destroy) _canvas.destroy();
    _canvas = null;
    if (typeof window.navigateToScreen === 'function') window.navigateToScreen('student-dashboard');
    else if (typeof window.showScreen === 'function') window.showScreen('student-dashboard');
  }

  function initView() { renderIntro(); }

  // ---- 순수: 교사용 "검사 기록 섹션"(여러 문서, 최신순) — 학생상세 등에 끼워 넣는 단위 ----
  function renderResultsSection(docs = []) {
    const list = Array.isArray(docs) ? docs.slice() : [];
    // 최신순 정렬 (date/createdAt 문자열 비교; 없으면 뒤로)
    list.sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
    const count = list.length;
    const body = count > 0
      ? list.map(renderResultHTML).join('')
      : `<div class="dtest-result-empty">아직 "${escapeHtml(config.title)}" 검사 기록이 없습니다.</div>`;
    return `<div class="dtest-section">
      <div class="dtest-section-head">${config.emoji} ${escapeHtml(config.title)} <span class="dtest-section-count">총 ${count}개</span></div>
      ${body}
    </div>`;
  }

  return { standardQuestions: config.standardQuestions, buildPayload, renderResultHTML, renderResultsSection, initView };
}
