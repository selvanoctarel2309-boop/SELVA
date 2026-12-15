import * as XLSX from 'xlsx';

const norm = v => String(v ?? '').toLowerCase().replace(/[^a-z]/g, '');
const clean = v => String(v ?? '').replace(/\s+/g, ' ').trim();
const round = n => Math.round(n * 1e6) / 1e6;
// SAP style "0.240-" means negative (scrap or by-product)
function num(v) {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').trim();
  const n = parseFloat(s.replace(/,/g, ''));
  return Number.isNaN(n) ? 0 : s.endsWith('-') ? -Math.abs(n) : n;
}

export function parsePlanning(buffer) {
  const book = XLSX.read(buffer, { sheets: 'BOM UPDATED', cellFormula: false, cellStyles: false, cellHTML: false });
  const sheet = book.Sheets['BOM UPDATED'];
  if (!sheet) throw new Error('Sheet "BOM UPDATED" not found in this file.');
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  const top = rows.findIndex(r => r.some(c => norm(c) === 'reqcas'));
  if (top < 0) throw new Error('Column "REQ /CAS" not found.');

  const col = {};
  rows[top].forEach((c, i) => { const k = norm(c); if (k && !(k in col)) col[k] = i; });
  const articleNo = rows[top].map(norm).lastIndexOf('article');   // the sheet has two ARTICLE columns

  const articles = new Map(), materials = new Map();
  const stats = { skipped: 0, merged: 0, noCode: 0 };
  for (const r of rows.slice(top + 1)) {
    const no = clean(r[articleNo]);
    if (!no) continue;
    const itemCode = clean(r[col.material]);
    if (!itemCode) { stats.noCode++; continue; }
    const caseQty = num(r[col.reqcas]);
    if (caseQty <= 0) { stats.skipped++; continue; }        // scrap, by-products, blanks

    const colour = clean(r[col.colour]), gender = clean(r[col.gender]), plant = clean(r[col.plant]);
    const code = [no, colour, gender].filter(Boolean).join('-').toUpperCase();
    const component = clean(r[col.description]);
    const uom = clean(r[col.uom]).replace(/[^A-Za-z]/g, '');
    const grp = clean(r[col.grp]).replace('#N/A', '');

    const key = `${plant}-${itemCode}`;
    const m = materials.get(key) || { key, plant, code: itemCode, description: component, uom, grp, stock: 0, wip: 0 };
    m.stock = Math.max(m.stock, num(r[col.stock]));         // same material repeats on every row
    m.wip = Math.max(m.wip, num(r[col.wip]));
    materials.set(key, m);

    const a = articles.get(code) || { code, plant, phase: clean(r[col.phase]), pairsPerCase: num(r[col.inacase]),
      planCases: num(r[col.totalcasereq]), gender: gender && gender[0] + gender.slice(1).toLowerCase(),
      soleColor: colour, lines: new Map() };
    const line = a.lines.get(itemCode);
    if (line) { line.caseQty += caseQty; stats.merged++; }  // same material listed twice: add together
    else a.lines.set(itemCode, { section: grp, itemCode, component, uom, caseQty });
    articles.set(code, a);
  }

  return {
    stats,
    materials: [...materials.values()],
    articles: [...articles.values()].map(({ lines, ...a }) => ({ ...a,
      bom: [...lines.values()].map(l => ({ ...l, caseQty: round(l.caseQty),
        qty: a.pairsPerCase ? round(l.caseQty / a.pairsPerCase) : 0 })) })),
  };
}
