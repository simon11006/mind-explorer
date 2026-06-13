/*
 * 빗속의 그림 검사(PITR — Person In The Rain) 모듈.
 * 설계: docs/superpowers/specs/2026-06-13-pitr-test-design.md
 *
 * 격리 ESM 모듈(HTP 코드 미사용). 캔버스는 공용 위젯(../ui/drawing-canvas.js) 재사용.
 * 브리지(src/data/index.js)가 window.initPitrView로 노출 → app.js openModule('pitr')에서 호출.
 *
 * 흐름: 인트로 → 그리기(캔버스 1장) → 보조 질문 4개 → Firestore 'pitr_tests' 저장 → 완료.
 * 1차 범위: AI 분석은 analysis:null(후속). 교사는 그림+답변을 그대로 열람.
 */
import { attachDrawingCanvas } from '../ui/drawing-canvas.js';

export const PITR_QUESTIONS = [
  { id: 'q1', text: '지금 비가 얼마나 세게 내리고 있나요?' },
  { id: 'q2', text: '그림 속 나는 지금 어떤 기분인가요?' },
  { id: 'q3', text: '비를 막아주는 것이 있나요? 있다면 무엇인가요?' },
  { id: 'q4', text: '비가 그친 뒤에 나는 무엇을 하고 싶나요?' },
];

const PEN_COLORS = ['#222222', '#2e86de', '#27ae60', '#e74c3c', '#f1c40f', '#8e44ad', '#7f8c8d'];

function pad2(n) { return String(n).padStart(2, '0'); }
function localYMD(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }

/** 저장 페이로드(순수, 테스트 대상). htp_tests 골격을 따른다. */
export function buildPitrPayload(student, drawingDataUrl, answers = {}, now = new Date()) {
  const responses = {};
  for (const q of PITR_QUESTIONS) {
    responses[q.id] = { question: q.text, answer: (answers[q.id] || '').trim() };
  }
  const iso = now.toISOString();
  return {
    student,
    testType: 'pitr',
    drawings: { pitr: drawingDataUrl },
    responses,
    analysis: null, // 1차: AI 분석 미포함(후속). 교사는 그림+답변 열람.
    date: localYMD(now),
    createdAt: iso,
    completedAt: iso,
    timestamp: iso,
    shared: true,
  };
}

// ---------- DOM 렌더링 ----------

let _canvas = null; // 캔버스 핸들

function root() { return document.getElementById('pitr-module'); }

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

function renderIntro() {
  const el = root();
  if (!el) return;
  _canvas = null;
  el.innerHTML = `
    <div class="module-content pitr-content">
      <div class="pitr-intro">
        <div class="pitr-rain-emoji">🌧️</div>
        <h1 class="pitr-title">빗속의 나</h1>
        <p class="pitr-lead">비가 내리는 날, <b>나</b>를 그려보는 그림 탐험이에요.</p>
        <ul class="pitr-guide">
          <li>🌧️ 비가 내리는 모습을 그려주세요.</li>
          <li>🙂 그림 속에 <b>나</b>도 함께 그려주세요.</li>
          <li>🎨 그림 실력은 중요하지 않아요. 마음으로 그리면 돼요!</li>
        </ul>
        <button class="pitr-btn pitr-btn-primary" id="pitr-start">탐험 시작하기</button>
        <button class="pitr-btn pitr-btn-ghost" id="pitr-back-intro">대시보드로</button>
      </div>
    </div>`;
  el.querySelector('#pitr-start').addEventListener('click', renderDrawing);
  el.querySelector('#pitr-back-intro').addEventListener('click', goBackToDashboard);
}

function renderDrawing() {
  const el = root();
  if (!el) return;
  el.innerHTML = `
    <div class="module-content pitr-content">
      <h2 class="pitr-step-title">🌧️ 비 오는 날의 나를 그려요</h2>
      <div class="pitr-toolbar">
        <div class="pitr-colors" id="pitr-colors">
          ${PEN_COLORS.map((c, i) => `<button class="pitr-color${i === 0 ? ' active' : ''}" data-color="${c}" style="background:${c}" aria-label="색 ${c}"></button>`).join('')}
        </div>
        <label class="pitr-width">굵기
          <input type="range" id="pitr-width" min="1" max="14" value="3">
        </label>
        <button class="pitr-tool" id="pitr-eraser">🩹 지우개</button>
        <button class="pitr-tool" id="pitr-undo">↶ 되돌리기</button>
        <button class="pitr-tool" id="pitr-clear">🗑 전체 지우기</button>
      </div>
      <div class="pitr-canvas-wrap">
        <canvas id="pitr-canvas" width="800" height="560"></canvas>
      </div>
      <div class="pitr-actions">
        <button class="pitr-btn pitr-btn-ghost" id="pitr-back-draw">← 처음으로</button>
        <button class="pitr-btn pitr-btn-primary" id="pitr-done">다 그렸어요 →</button>
      </div>
    </div>`;

  const canvasEl = el.querySelector('#pitr-canvas');
  _canvas = attachDrawingCanvas(canvasEl);

  let penColor = PEN_COLORS[0];
  let penWidth = 3;
  const setActiveColor = (btn) => {
    el.querySelectorAll('.pitr-color').forEach((b) => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
  };

  el.querySelector('#pitr-colors').addEventListener('click', (e) => {
    const btn = e.target.closest('.pitr-color');
    if (!btn) return;
    penColor = btn.dataset.color;
    setActiveColor(btn);
    el.querySelector('#pitr-eraser').classList.remove('active');
    _canvas.setTool({ color: penColor, erase: false });
  });
  el.querySelector('#pitr-width').addEventListener('input', (e) => {
    penWidth = parseInt(e.target.value) || 3;
    _canvas.setTool({ width: penWidth });
  });
  el.querySelector('#pitr-eraser').addEventListener('click', (e) => {
    e.currentTarget.classList.toggle('active');
    const erasing = e.currentTarget.classList.contains('active');
    _canvas.setTool({ erase: erasing, width: erasing ? Math.max(12, penWidth) : penWidth });
  });
  el.querySelector('#pitr-undo').addEventListener('click', () => _canvas.undo());
  el.querySelector('#pitr-clear').addEventListener('click', () => {
    if (confirm('그림을 전부 지울까요?')) _canvas.clear();
  });
  el.querySelector('#pitr-back-draw').addEventListener('click', renderIntro);
  el.querySelector('#pitr-done').addEventListener('click', () => {
    if (_canvas.state.isEmpty()) {
      alert('먼저 그림을 그려주세요. 🌧️');
      return;
    }
    renderQuestions(_canvas.toDataURL());
  });
}

function renderQuestions(drawingDataUrl) {
  const el = root();
  if (!el) return;
  el.innerHTML = `
    <div class="module-content pitr-content">
      <h2 class="pitr-step-title">🙂 그림에 대해 알려줘</h2>
      <div class="pitr-preview"><img src="${drawingDataUrl}" alt="내가 그린 그림"></div>
      <div class="pitr-questions">
        ${PITR_QUESTIONS.map((q) => `
          <div class="pitr-q">
            <label for="pitr-${q.id}">${q.text}</label>
            <textarea id="pitr-${q.id}" rows="2" placeholder="자유롭게 적어줘"></textarea>
          </div>`).join('')}
      </div>
      <div class="pitr-actions">
        <button class="pitr-btn pitr-btn-ghost" id="pitr-back-q">← 그림 다시 그리기</button>
        <button class="pitr-btn pitr-btn-primary" id="pitr-submit">제출하기</button>
      </div>
    </div>`;

  el.querySelector('#pitr-back-q').addEventListener('click', renderDrawing);
  el.querySelector('#pitr-submit').addEventListener('click', async () => {
    const answers = {};
    for (const q of PITR_QUESTIONS) {
      answers[q.id] = (el.querySelector(`#pitr-${q.id}`).value || '').trim();
    }
    const submitBtn = el.querySelector('#pitr-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = '저장 중...';
    try {
      await savePitr(drawingDataUrl, answers);
      renderComplete();
    } catch (e) {
      console.error('PITR 저장 오류:', e);
      alert('저장 중 문제가 발생했어요. 잠시 후 다시 시도해주세요.');
      submitBtn.disabled = false;
      submitBtn.textContent = '제출하기';
    }
  });
}

async function savePitr(drawingDataUrl, answers) {
  const payload = buildPitrPayload(currentStudent(), drawingDataUrl, answers);
  if (!window.db || typeof window.collection !== 'function' || typeof window.addDoc !== 'function') {
    throw new Error('Firestore가 준비되지 않았습니다');
  }
  const ref = window.collection(window.db, 'pitr_tests');
  const docRef = await window.addDoc(ref, payload);
  console.log('✅ PITR 저장 완료:', docRef.id);
  return docRef.id;
}

function renderComplete() {
  const el = root();
  if (!el) return;
  _canvas = null;
  el.innerHTML = `
    <div class="module-content pitr-content">
      <div class="pitr-complete">
        <div class="pitr-rain-emoji">🌈</div>
        <h1 class="pitr-title">잘했어요!</h1>
        <p class="pitr-lead">빗속의 나 그림 탐험을 모두 마쳤어요.<br>그림과 이야기는 선생님이 따뜻하게 살펴볼 거예요.</p>
        <button class="pitr-btn pitr-btn-primary" id="pitr-done-home">대시보드로 돌아가기</button>
      </div>
    </div>`;
  el.querySelector('#pitr-done-home').addEventListener('click', goBackToDashboard);
}

function goBackToDashboard() {
  if (_canvas && _canvas.destroy) _canvas.destroy();
  _canvas = null;
  if (typeof window.showScreen === 'function') window.showScreen('student-dashboard');
}

/** app.js openModule('pitr')에서 호출되는 진입점. */
export function initPitrView() {
  renderIntro();
}

// ---------- 교사 열람용 결과 렌더 ----------

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * PITR 검사 문서 1건을 교사 열람용 HTML로 렌더(순수). 그림 + 4문답 + 날짜.
 * 학생상세/리포트 등 어디서든 이 한 함수로 일관되게 표시한다.
 */
export function renderPitrResultHTML(doc = {}) {
  const drawing = doc.drawings && doc.drawings.pitr;
  const date = doc.date || (doc.createdAt ? String(doc.createdAt).slice(0, 10) : '');
  const responses = doc.responses || {};

  const imgHtml = drawing
    ? `<div class="pitr-result-image"><img src="${escapeHtml(drawing)}" alt="빗속의 나 그림"></div>`
    : `<div class="pitr-result-image pitr-result-noimg">🖼️ 그림 없음</div>`;

  const qaHtml = PITR_QUESTIONS.map((q) => {
    const r = responses[q.id] || {};
    const answer = (r.answer || '').trim();
    return `<div class="pitr-result-qa">
      <div class="pitr-result-q">${escapeHtml(q.text)}</div>
      <div class="pitr-result-a${answer ? '' : ' pitr-result-empty'}">${answer ? escapeHtml(answer) : '(응답 없음)'}</div>
    </div>`;
  }).join('');

  return `<div class="pitr-result">
    <div class="pitr-result-head">🌧️ 빗속의 나${date ? ` <span class="pitr-result-date">${escapeHtml(date)}</span>` : ''}</div>
    ${imgHtml}
    <div class="pitr-result-qalist">${qaHtml}</div>
  </div>`;
}
