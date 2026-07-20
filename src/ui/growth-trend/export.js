import { emotionQuadrant } from '../../data/emotion-analysis-v2.js';

// teacher/t-growth-trend.js(성장 추이 분석)의 PDF/Excel 내보내기 로직. 그대로 옮긴 것이다.

function quadrantOf(record, classifyEmotion) {
  const quadrant = emotionQuadrant(record.emotion);
  if (quadrant) return quadrant;
  const legacy = classifyEmotion(record.emotion);
  if (legacy === 'positive') return 'comfortableHigh';
  if (legacy === 'negative') return 'uncomfortableHigh';
  return null;
}

function quadrantSummary(records, classifyEmotion) {
  const counts = { comfortableHigh: 0, comfortableLow: 0, uncomfortableHigh: 0, uncomfortableLow: 0 };
  records.forEach((record) => {
    const quadrant = quadrantOf(record, classifyEmotion);
    if (quadrant) counts[quadrant] += 1;
  });
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const rate = (key) => total ? Number(((counts[key] / total) * 100).toFixed(2)) : 0;
  return {
    counts,
    total,
    rates: Object.fromEntries(Object.keys(counts).map((key) => [key, rate(key)])),
    comfortableRate: total ? Number((((counts.comfortableHigh + counts.comfortableLow) / total) * 100).toFixed(2)) : 0,
    uncomfortableRate: total ? Number((((counts.uncomfortableHigh + counts.uncomfortableLow) / total) * 100).toFixed(2)) : 0,
  };
}

export async function exportGrowthTrendPDF(containerSelector, { selectedSchool, startMonth, endMonth, scope }) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  const canvas = await window.html2canvas(container, {
    scale: 2,
    useCORS: true,
    logging: false,
  });

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF('p', 'mm', 'a4');
  const imgData = canvas.toDataURL('image/png');
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

  let heightLeft = pdfHeight;
  let position = 0;

  pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
  heightLeft -= pdf.internal.pageSize.getHeight();

  while (heightLeft > 0) {
    position -= pdf.internal.pageSize.getHeight();
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
    heightLeft -= pdf.internal.pageSize.getHeight();
  }

  const filename = `성장추이분석_${selectedSchool}_${scope === 'school' ? '전체' : '학년별'}_${startMonth}_${endMonth}.pdf`;
  pdf.save(filename);
}

export function exportGrowthTrendExcel({ selectedSchool, startMonth, endMonth, months, emotionData, worryData, studentData, formatMonth, getMonthFromDate, classifyEmotion, getStudentGrade }) {
  if (!window.XLSX) {
    alert('Excel 라이브러리가 로드되지 않았습니다.');
    return;
  }

  const wb = window.XLSX.utils.book_new();

  const emotionSheetData = [['월', '편안&에너지↑ 건수', '편안&에너지↓ 건수', '불편&에너지↑ 건수', '불편&에너지↓ 건수', '분류 기록수', '편안&에너지↑(%)', '편안&에너지↓(%)', '불편&에너지↑(%)', '불편&에너지↓(%)', '편안 영역(%)', '불편 영역(%)']];
  months.forEach((month) => {
    const me = emotionData.filter((e) => getMonthFromDate(e.date) === month);
    const summary = quadrantSummary(me, classifyEmotion);
    emotionSheetData.push([
      formatMonth(month),
      summary.counts.comfortableHigh, summary.counts.comfortableLow,
      summary.counts.uncomfortableHigh, summary.counts.uncomfortableLow,
      summary.total,
      summary.rates.comfortableHigh, summary.rates.comfortableLow,
      summary.rates.uncomfortableHigh, summary.rates.uncomfortableLow,
      summary.comfortableRate, summary.uncomfortableRate,
    ]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(emotionSheetData), '월별감정통계');

  const worrySheetData = [['월', '작성건수']];
  months.forEach((month) => {
    const count = worryData.filter((w) => {
      let d = w.createdAt;
      if (d && d.toDate) d = d.toDate();
      if (d instanceof Date) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === month;
      return false;
    }).length;
    worrySheetData.push([formatMonth(month), count]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(worrySheetData), '고민망원경');

  const gradeSheetData = [['학년', '학생수', '분류 감정기록수', '편안&에너지↑(%)', '편안&에너지↓(%)', '불편&에너지↑(%)', '불편&에너지↓(%)', '편안 영역(%)', '불편 영역(%)']];
  [3, 4, 5, 6].forEach((grade) => {
    const gs = studentData.filter((s) => parseInt(s.grade) === grade);
    const ge = emotionData.filter((e) => getStudentGrade(e) === grade);
    const summary = quadrantSummary(ge, classifyEmotion);
    gradeSheetData.push([
      `${grade}학년`, gs.length, summary.total,
      summary.rates.comfortableHigh, summary.rates.comfortableLow,
      summary.rates.uncomfortableHigh, summary.rates.uncomfortableLow,
      summary.comfortableRate, summary.uncomfortableRate,
    ]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(gradeSheetData), '학년별통계');

  const filename = `성장추이분석_${selectedSchool}_${startMonth}_${endMonth}.xlsx`;
  window.XLSX.writeFile(wb, filename);
}

export function exportResearchExcel({ selectedSchool, startMonth, endMonth, studentStats, prepost, corr, rciResults, descriptive }) {
  if (!window.XLSX) {
    alert('Excel 라이브러리가 로드되지 않았습니다.');
    return;
  }
  const wb = window.XLSX.utils.book_new();

  const rawHeaders = ['학생ID', '이름', '학년', '반',
    '사전_긍정비율', '사전_감정강도', '사전_다양성', '사전_기록수', '사전_고민수', '사전_교우선택',
    '사후_긍정비율', '사후_감정강도', '사후_다양성', '사후_기록수', '사후_고민수', '사후_교우선택',
    '긍정비율_변화', '강도_변화', 'RCI값', 'RCI_판정'];
  const rawData = [rawHeaders];
  const rciMap = {};
  rciResults.details.forEach((d) => { rciMap[d.key] = d; });

  studentStats.forEach((s) => {
    const rci = rciMap[s.key];
    rawData.push([
      s.key, s.name, s.grade, s.classNum,
      s.pre.posRate !== null ? +s.pre.posRate.toFixed(2) : '',
      s.pre.intensity !== null ? +s.pre.intensity.toFixed(3) : '',
      s.pre.diversity, s.pre.count, s.pre.worry, s.pre.peerSelection,
      s.post.posRate !== null ? +s.post.posRate.toFixed(2) : '',
      s.post.intensity !== null ? +s.post.intensity.toFixed(3) : '',
      s.post.diversity, s.post.count, s.post.worry, s.post.peerSelection,
      s.post.posRate !== null && s.pre.posRate !== null ? +(s.post.posRate - s.pre.posRate).toFixed(2) : '',
      s.post.intensity !== null && s.pre.intensity !== null ? +(s.post.intensity - s.pre.intensity).toFixed(3) : '',
      rci ? +rci.rci.toFixed(3) : '',
      rci ? (rci.category === 'improved' ? '유의한 호전' : rci.category === 'worsened' ? '유의한 악화' : '변화없음') : '',
    ]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(rawData), '원자료(Raw Data)');

  const descData = [['변수', '사전_M', '사전_SD', '사전_Mdn', '사후_M', '사후_SD', '사후_Mdn']];
  descriptive.rows.forEach((r) => {
    descData.push([r.label, r.pre.m, r.pre.sd, r.pre.mdn, r.post.m, r.post.sd, r.post.mdn]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(descData), '기술통계');

  const ppData = [['변수', 'N', '사전M', '사전SD', '사후M', '사후SD', '차이M', 'W통계량', 'p값', 'Cohen_d', '효과크기']];
  prepost.forEach((r) => {
    if (r.insufficient) { ppData.push([r.label, r.n, '데이터 부족']); return; }
    ppData.push([r.label, r.n, +r.preMean.toFixed(3), +r.preSD.toFixed(3),
      +r.postMean.toFixed(3), +r.postSD.toFixed(3), +r.diffMean.toFixed(3),
      +r.W.toFixed(1), +r.p.toFixed(3), +r.cohenD.toFixed(3), r.effectLabel]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(ppData), '사전사후비교');

  const corrData = [['', ...corr.labels]];
  corr.matrix.forEach((row, i) => {
    corrData.push([corr.labels[i], ...row.map((v) => +v.toFixed(3))]);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(corrData), '상관행렬');

  const rciData = [['학생ID', '이름', '학년', '반', '사전긍정비율', '사후긍정비율', '변화량', 'RCI값', '판정']];
  rciResults.details.forEach((d) => {
    rciData.push([d.key, d.name, d.grade, d.classNum,
      +d.pre.posRate.toFixed(2), +d.post.posRate.toFixed(2), +d.change.toFixed(2),
      +d.rci.toFixed(3),
      d.category === 'improved' ? '유의한 호전' : d.category === 'worsened' ? '유의한 악화' : '변화없음']);
  });
  window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(rciData), 'RCI분석');

  const filename = `연구분석_${selectedSchool}_${startMonth}_${endMonth}.xlsx`;
  window.XLSX.writeFile(wb, filename);
}
