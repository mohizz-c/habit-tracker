const fs = require('fs');
const path = require('path');
const config = require('../config');
const { t } = require('../i18n');
const { insightText } = require('./reportService');

/* ---------- Tamil font discovery ---------- */
const FONT_DIRS = [path.join(__dirname, '..', '..', 'assets', 'fonts'), '/usr/share/fonts'];
function walk(dir, depth, out) {
  if (depth < 0) return;
  let entries; try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, depth - 1, out);
    else if (/tamil/i.test(e.name) && /\.(ttf|otf)$/i.test(e.name) && !/supplement/i.test(e.name)) out.push(p);
  }
}
let fontCache;
/** Finds a Tamil-capable font: PDF_FONT_TAMIL (+ PDF_FONT_TAMIL_BOLD), backend/assets/fonts, or system Noto Sans Tamil. */
function findTamilFonts() {
  if (fontCache !== undefined && !process.env.PDF_FONT_TAMIL) return fontCache;
  const envRegular = config.get('PDF_FONT_TAMIL'), envBold = config.get('PDF_FONT_TAMIL_BOLD');
  let found = null;
  if (envRegular && fs.existsSync(envRegular)) found = { regular: envRegular, bold: envBold && fs.existsSync(envBold) ? envBold : null };
  else {
    const files = []; FONT_DIRS.forEach(d => walk(d, 3, files));
    const rank = f => (/ui/i.test(path.basename(f)) ? 1 : 0) + (/regular/i.test(f) ? 0 : 2);
    const regular = files.filter(f => !/bold|italic|black|light|thin|medium|semi/i.test(path.basename(f).replace(/regular/i, ''))).sort((a, b) => rank(a) - rank(b))[0];
    const bold = files.find(f => /bold/i.test(path.basename(f)) && !/semi|extra/i.test(path.basename(f)));
    if (regular) found = { regular, bold: bold || null };
  }
  fontCache = found; return found;
}
/** { lang, fallback } - Tamil is only produced when a Tamil font is available; otherwise the report is English and the caller says so. */
function resolveLanguage(requested) {
  if (requested === 'ta') return findTamilFonts() ? { lang: 'ta', fallback: false } : { lang: 'en', fallback: true };
  return { lang: 'en', fallback: false };
}

/* ---------- text helpers ---------- */
const TAMIL_RUN = /[\u0B80-\u0BFF\u200C\u200D]+(?:[ \t]+[\u0B80-\u0BFF\u200C\u200D]+)*/g;
function splitRuns(str) {
  const runs = []; let last = 0;
  for (const m of String(str).matchAll(TAMIL_RUN)) { if (m.index > last) runs.push({ text: str.slice(last, m.index), tamil: false }); runs.push({ text: m[0], tamil: true }); last = m.index + m[0].length; }
  if (last < str.length) runs.push({ text: str.slice(last), tamil: false });
  return runs;
}
const clip = (s, n) => { const a = [...String(s)]; return a.length > n ? a.slice(0, n - 1).join('') + '…' : String(s); };
const C = { primary: '#5b45d6', soft: '#f0eefc', text: '#1d1a38', muted: '#6b6988', bar: '#7561ee', ok: '#25b37a', line: '#e5e2f4' };

/**
 * Renders a report (from reportService.build) to a PDF Buffer.
 * `PDFDocument` can be injected (tests); by default pdfkit is loaded on demand.
 */
async function render(report, { lang = 'en', PDFDocument } = {}) {
  const tamil = lang === 'ta' ? findTamilFonts() : null, L = tamil ? 'ta' : 'en';
  const Doc = PDFDocument || require('pdfkit');
  const doc = new Doc({ size: 'A4', margin: 48, info: { Title: `HabitFlow – ${t(L, report.period === 'weekly' ? 'pdf.weekly' : 'pdf.monthly')}`, Author: 'HabitFlow' } });
  const chunks = []; doc.on('data', c => chunks.push(c));
  const done = new Promise((ok, no) => { doc.on('end', () => ok(Buffer.concat(chunks))); doc.on('error', no); });
  const keepMargin = () => { doc.page.margins.bottom = 0; }; // we paginate ourselves, so pdfkit must not auto-add pages
  keepMargin(); doc.on('pageAdded', keepMargin);
  const fonts = { latin: 'Helvetica', latinBold: 'Helvetica-Bold', tamil: null, tamilBold: null };
  if (tamil) { doc.registerFont('TamilR', tamil.regular); fonts.tamil = fonts.tamilBold = 'TamilR'; if (tamil.bold) { doc.registerFont('TamilB', tamil.bold); fonts.tamilBold = 'TamilB'; } }

  const W = doc.page.width, M = 48, CW = W - 2 * M;
  /** Draws one line of text; Tamil and Latin runs are drawn with the right font each. */
  function text(str, x, y, { size = 10, bold = false, color = C.text, width, align = 'left' } = {}) {
    str = String(str); doc.fontSize(size).fillColor(color);
    const runs = splitRuns(str), mixed = fonts.tamil && runs.some(r => r.tamil);
    const pick = r => (r.tamil ? (bold ? fonts.tamilBold : fonts.tamil) : (bold ? fonts.latinBold : fonts.latin));
    if (!mixed) { doc.font(pick({ tamil: false })).text(str, x, y, { width, align, lineBreak: false }); return; }
    runs.forEach((r, i) => { doc.font(pick(r)); if (i === 0) doc.text(r.text, x, y, { continued: i < runs.length - 1, lineBreak: false }); else doc.text(r.text, { continued: i < runs.length - 1, lineBreak: false }); });
  }
  let y = 0;
  const ensure = need => { if (y + need > doc.page.height - 56) { doc.addPage(); y = M; } };
  const heading = s => { ensure(40); text(s, M, y, { size: 13, bold: true }); y += 22; };

  // header band
  doc.rect(0, 0, W, 96).fill(C.primary);
  text(`HabitFlow – ${t(L, report.period === 'weekly' ? 'pdf.weekly' : 'pdf.monthly')}`, M, 30, { size: 22, bold: true, color: '#ffffff' });
  text(`${clip(report.userName, 40)}   ·   ${t(L, 'pdf.period')}: ${report.start} → ${report.end}`, M, 62, { size: 10.5, color: '#e9e4ff' });
  y = 120;

  // summary boxes
  heading(t(L, 'pdf.summary'));
  const tot = report.totals, boxes = [
    [t(L, 'pdf.checkins'), String(tot.checkins)], [t(L, 'pdf.completion'), `${tot.rate}%`],
    [t(L, 'pdf.activeHabits'), String(tot.activeHabits)], [t(L, 'pdf.avgMood'), tot.avgMood === null ? '–' : `${tot.avgMood} / 5`]
  ];
  const gap = 10, bw = (CW - 3 * gap) / 4;
  boxes.forEach(([label, value], i) => {
    const x = M + i * (bw + gap);
    doc.roundedRect(x, y, bw, 62, 10).fill(C.soft);
    text(label, x + 10, y + 11, { size: 8.5, color: C.muted, width: bw - 20 });
    text(value, x + 10, y + 30, { size: 18, bold: true });
  });
  y += 80;
  text(`${t(L, 'pdf.bestStreak')}: ${tot.bestStreak} ${t(L, 'pdf.days')}`, M, y, { size: 10, color: C.muted }); y += 28;

  // daily activity chart
  heading(t(L, 'pdf.daily'));
  const chartH = 90, n = report.perDay.length, max = Math.max(1, ...report.perDay.map(d => d.count)), slot = CW / n, bar = Math.max(3, slot - (n > 10 ? 3 : 14));
  ensure(chartH + 40);
  report.perDay.forEach((d, i) => {
    const h = d.count ? Math.max(3, (d.count / max) * chartH) : 1.5, x = M + i * slot + (slot - bar) / 2;
    doc.rect(x, y + chartH - h, bar, h).fill(d.count ? C.bar : C.line);
    if (n <= 10 || i % 5 === 0 || i === n - 1) text(d.date.slice(n <= 10 ? 5 : 8), x - 4, y + chartH + 6, { size: 7.5, color: C.muted, width: bar + 8, align: 'center' });
  });
  doc.moveTo(M, y + chartH).lineTo(M + CW, y + chartH).lineWidth(0.5).stroke(C.line);
  y += chartH + 30;

  // habit table
  heading(t(L, 'pdf.overview'));
  if (!report.perHabit.length || !tot.checkins && !report.perHabit.some(h => h.possible)) { text(t(L, 'pdf.noData'), M, y, { color: C.muted }); y += 24; }
  else {
    const col = { name: M + 8, cnt: M + 250, rate: M + 320, streak: M + CW - 52 };
    const head = () => { doc.rect(M, y, CW, 22).fill(C.soft); text(t(L, 'pdf.habit'), col.name, y + 6, { size: 9, bold: true }); text(t(L, 'pdf.checkins'), col.cnt, y + 6, { size: 9, bold: true }); text(t(L, 'pdf.rate'), col.rate, y + 6, { size: 9, bold: true }); text(t(L, 'pdf.streak'), col.streak, y + 6, { size: 9, bold: true }); y += 22; };
    ensure(60); head();
    report.perHabit.forEach((h, i) => {
      if (y + 24 > doc.page.height - 56) { doc.addPage(); y = M; head(); }
      if (i % 2) doc.rect(M, y, CW, 24).fill('#faf9ff');
      text(clip(h.title, 34), col.name, y + 7, { size: 9.5 });
      text(`${h.done} / ${h.possible}`, col.cnt, y + 7, { size: 9.5 });
      doc.rect(col.rate, y + 9, 70, 6).fill(C.line); if (h.rate) doc.rect(col.rate, y + 9, Math.max(2, 70 * h.rate / 100), 6).fill(h.rate >= 60 ? C.ok : C.bar);
      text(`${h.rate}%`, col.rate + 76, y + 7, { size: 9, color: C.muted });
      text(String(h.streak), col.streak, y + 7, { size: 9.5 });
      y += 24;
    });
    y += 14;
  }

  // insights
  if (report.insights.length) {
    heading(t(L, 'pdf.insights'));
    report.insights.forEach(ins => { ensure(22); text(`•  ${insightText(L, ins)}`, M, y, { size: 10 }); y += 18; });
  }
  text(`${t(L, 'pdf.generated')} ${new Date().toISOString().slice(0, 10)} · HabitFlow`, M, doc.page.height - 36, { size: 8, color: C.muted });
  doc.end();
  return done;
}
module.exports = { render, resolveLanguage, findTamilFonts, splitRuns, clip };
