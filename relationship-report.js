/*
 * 교사용 교우관계 보고서 (Gemini). 저장된 교우관계 검사 데이터(스타일·선택친구·분석·성격연계)를
 * 바탕으로 담임이 읽을 "하나의 완전한 보고서"를 생성한다.
 *
 * ⚠️ 다른 교사 보고서(SCT/HTP/성격)와 동일하게 **클래식 스크립트**로 둔다(file://에서도 동작).
 *    window.RelationshipReport 로 노출. 순수 함수는 vitest가 module.exports로 import(아래 UMD).
 *    Gemini 호출은 ai-analysis.js와 동일 패턴(키 없음/실패 시 null → 호출부가 graceful 처리).
 * ⚠️ 프롬프트는 초등 교우관계용 초안 — 전문가 검토 권장.
 */
(function (global) {
  'use strict';

  var GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  var FALLBACK_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';

  // avoidReasons 같은 메타 키(친구 목록이 아님)는 선택 집계에서 제외
  function isMetaChoiceKey(key) {
    return /reasons?$/i.test(key);
  }

  function friendToken(entry) {
    if (entry == null) return '';
    if (typeof entry === 'object') return String(entry.name || entry.id || '').trim();
    return String(entry).trim();
  }

  /**
   * 순수: 저장된 교우관계 문서를 보고서 입력 facts로 요약(방어적).
   * @param {Object} student  {number, name}
   * @param {Object} rel      relationshipResults 문서
   * @param {Object} [roster] {번호/ID: 이름} — 친구 토큰을 이름으로 해석(있으면)
   */
  function summarizeRelationshipData(student, rel, roster) {
    rel = rel || {};
    roster = roster || null;
    var name = (student && student.name) || rel.name || '';
    var number = (student && student.number) != null ? student.number : rel.studentNumber;

    var resolve = function (tok) {
      if (!tok) return '';
      if (roster && Object.prototype.hasOwnProperty.call(roster, tok)) return roster[tok];
      return tok;
    };

    var byCategory = {};
    var selectedAll = new Set();
    var avoidReasons = {};
    var choices = rel.choices && typeof rel.choices === 'object' ? rel.choices : {};
    Object.keys(choices).forEach(function (key) {
      var val = choices[key];
      if (isMetaChoiceKey(key)) {
        if (val && typeof val === 'object') avoidReasons = val;
        return;
      }
      if (!Array.isArray(val)) return;
      var tokens = val.map(friendToken).filter(function (t) { return t && t !== 'none'; });
      if (tokens.length === 0) return;
      byCategory[key] = tokens.map(resolve);
      tokens.forEach(function (t) { selectedAll.add(resolve(t)); });
    });

    var avoid = Object.keys(avoidReasons)
      .map(function (tok) { return { friend: resolve(tok), reason: String(avoidReasons[tok] || '').trim() }; })
      .filter(function (a) { return a.friend; });

    var analysisText = '';
    if (typeof rel.analysis === 'string') analysisText = rel.analysis.trim();
    else if (rel.analysis && typeof rel.analysis === 'object') {
      analysisText = String(rel.analysis.summary || rel.analysis.text || '').trim();
    }

    return {
      name: name,
      number: number,
      styleKey: rel.relationshipStyle || '',
      selectedFriends: Array.from(selectedAll),
      selectionsByCategory: byCategory,
      avoid: avoid,
      hasPersonalityLink: !!(rel.personalityLinked || rel.personalityResult),
      analysisText: analysisText,
    };
  }

  /** 순수: 보고서 생성 프롬프트. styleName=스타일 한글명(있으면). */
  function buildRelationshipReportPrompt(facts, styleName) {
    facts = facts || {};
    styleName = styleName || '';
    var lines = [];
    lines.push('학생: ' + (facts.name || '이름미상') + (facts.number != null ? ' (' + facts.number + '번)' : ''));
    if (facts.styleKey) lines.push('교우관계 스타일: ' + (styleName || facts.styleKey));
    var cats = facts.selectionsByCategory || {};
    var catLines = Object.keys(cats).map(function (cat) { return '- ' + cat + ': ' + cats[cat].join(', '); });
    if (catLines.length) lines.push('선택한 친구(영역별):\n' + catLines.join('\n'));
    if (Array.isArray(facts.avoid) && facts.avoid.length) {
      lines.push('함께 하기 어려운 친구:\n' + facts.avoid.map(function (a) {
        return '- ' + a.friend + (a.reason ? ' (이유: ' + a.reason + ')' : '');
      }).join('\n'));
    }
    if (Array.isArray(facts.incoming) && facts.incoming.length) {
      lines.push('이 학생을 선택한 친구(받은 선택):\n' + facts.incoming.map(function (i) {
        return '- ' + i.fromName + (i.category ? ' (' + i.category + ')' : '');
      }).join('\n'));
    }
    if (Array.isArray(facts.incomingAvoid) && facts.incomingAvoid.length) {
      lines.push('이 학생을 "함께하기 어려운 친구"로 지목한 친구:\n' + facts.incomingAvoid.map(function (i) {
        return '- ' + i.fromName;
      }).join('\n'));
    }
    if (facts.hasPersonalityLink) lines.push('성격검사 결과와 연계되어 있음.');
    if (facts.analysisText) lines.push('기존 분석 메모: ' + facts.analysisText);

    return [
      '너는 초등학교 담임교사를 돕는 교우관계 분석 보조자야.',
      '아래 한 학생의 교우관계 검사 데이터를 바탕으로, 담임이 그대로 읽을 수 있는 "하나의 완전한 교사용 보고서"를 작성해줘.',
      '',
      '주의:',
      '- 단정/진단 금지. "~로 보입니다", "~일 수 있습니다" 같은 가능성 언어를 사용.',
      '- 주어진 데이터에 근거해서만 작성하고, 없는 사실을 지어내지 마.',
      '- 초등학생 발달 수준을 고려해 따뜻하고 존중하는 어조로.',
      '- 낙인 표현(예: "문제아", "왕따") 금지. 고립 위험은 조심스럽게 표현.',
      '- "관계 양상"에는 이 학생이 선택한 친구와 "받은 선택"(누가 이 학생을 골랐는지)을 함께 고려해 상호성(서로 선택)·일방향을 짚어줘.',
      '- 출력은 JSON 객체 하나로만(설명/마크다운 없이):',
      '  {"headline":"한 줄 요약","sections":[{"title":"관계 양상","body":"..."},{"title":"강점","body":"..."},{"title":"유의점","body":"..."},{"title":"담임 지원 제언","body":"..."}]}',
      '- 각 body는 2~4문장. 4개 섹션 제목은 위 그대로 사용.',
      '',
      '학생 데이터:',
      lines.join('\n'),
    ].join('\n');
  }

  /** 순수: Gemini 응답에서 보고서 JSON 추출. 실패 시 null. */
  function parseRelationshipReport(responseText) {
    if (!responseText || typeof responseText !== 'string') return null;
    var text = responseText.trim();
    var fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) text = fence[1].trim();
    var objMatch = text.match(/\{[\s\S]*\}/);
    if (!objMatch) return null;
    var obj;
    try { obj = JSON.parse(objMatch[0]); } catch (e) { return null; }
    if (!obj || typeof obj !== 'object') return null;
    var sections = Array.isArray(obj.sections)
      ? obj.sections
          .map(function (s) {
            return {
              title: s && typeof s.title === 'string' ? s.title.trim() : '',
              body: s && typeof s.body === 'string' ? s.body.trim() : '',
            };
          })
          .filter(function (s) { return s.title || s.body; })
      : [];
    if (sections.length === 0) return null;
    return {
      headline: typeof obj.headline === 'string' ? obj.headline.trim() : '',
      sections: sections,
    };
  }

  /**
   * 교사용 교우관계 보고서 생성기.
   * @param {Object} facts summarizeRelationshipData 결과
   * @param {{styleName?:string}} [opts]
   * @returns {Promise<object|null>} 실패/키없음 시 null
   */
  async function generateRelationshipReport(facts, opts) {
    opts = opts || {};
    try {
      var apiKey = '';
      try { apiKey = (global.getActiveApiKey && (await global.getActiveApiKey())) || ''; } catch (e) { apiKey = ''; }
      if (!apiKey || !apiKey.trim()) apiKey = (global.AppState && global.AppState.apiKey) || FALLBACK_KEY;
      if (!apiKey) return null;

      var body = {
        contents: [{ parts: [{ text: buildRelationshipReportPrompt(facts, opts.styleName || '') }] }],
        generationConfig: { maxOutputTokens: 1200, temperature: 0.5, thinkingConfig: { thinkingBudget: 0 } },
      };

      var res = await fetch(GEMINI_URL + '?key=' + apiKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) { console.warn('교우관계 보고서 API 오류:', res.status); return null; }
      var data = await res.json();
      var text = data && data.candidates && data.candidates[0]
        && data.candidates[0].content && data.candidates[0].content.parts
        && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
      return parseRelationshipReport(text || '');
    } catch (e) {
      console.warn('교우관계 보고서 생성 실패:', e);
      return null;
    }
  }

  var api = {
    summarizeRelationshipData: summarizeRelationshipData,
    buildRelationshipReportPrompt: buildRelationshipReportPrompt,
    parseRelationshipReport: parseRelationshipReport,
    generateRelationshipReport: generateRelationshipReport,
  };

  // 테스트(vitest)용 CommonJS export — 브라우저에선 module이 undefined라 건너뜀
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  // 브라우저 클래식 스크립트: 전역 노출
  if (global) { global.RelationshipReport = api; }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
