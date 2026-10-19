// 체험 HTP 보고서는 답변을 인용해 미리 작성했다. 레거시 표시기가 '친구' 같은 단어만 보고
// 덧붙이는 일반 문장은 그 해석과 충돌할 수 있어 React 표시 단계에서 체험에 한해 제외한다.
// 운영 보고서 및 다른 보고서는 전달받은 HTML을 그대로 표시한다.
export function prepareDemoReportHtml(html, demo = false) {
  if (!demo || !html.includes('id="htp-printable-area"')) return html;
  return html.replace(/<br\s*\/?>\s*💡 학생 답변 분석:[^<]*/g, '');
}
