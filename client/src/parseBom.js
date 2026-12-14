import * as XLSX from 'xlsx';

const norm = v => String(v ?? '').toLowerCase().replace(/[^a-z]/g, '');
const clean = v => String(v ?? '').replace(/\s+/g, ' ').trim();
const number = v => Number(v) || 0;

export function parseBom(buffer) {
  const book = XLSX.read(buffer);
  const name = book.SheetNames.find(n => norm(n).includes('bomapproval'));
  if (!name) throw new Error('No "BOM Approval Form" sheet.');
  const rows = XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, defval: '' });

  // Value of the first filled cell to the right of a label
  const valueOf = label => {
    for (const row of rows) {
      const i = row.findIndex(c => norm(c) === label);
      if (i >= 0) return row.slice(i + 1).find(c => c !== '') ?? '';
    }
    return '';
  };

  const top = rows.findIndex(r => r.some(c => norm(c) === 'description') && r.some(c => norm(c) === 'uom'));
  if (top < 0) throw new Error('Material table heading not found.');
  const col = Object.fromEntries(rows[top].map((c, i) => [norm(c), i]));

  const bom = [];
  let section = '';
  for (const row of rows.slice(top + 1)) {
    const component = clean(row[col.description]);
    const itemCode = clean(row[col.material]);
    const caseQty = row[col.bom], qty = row[col.qtyperpair];
    if (!component) continue;
    if (!itemCode && /materials?$/i.test(component)) { section = component; continue; }
    if (!number(caseQty) && !number(qty)) continue;
    bom.push({ section, itemCode, component, caseQty: number(caseQty), qty: number(qty),
      uom: clean(row[col.uom]), rate: number(row[col.basicrate]),
      freight: number(row[col.frieght ?? col.freight]) });
  }
  if (!bom.length) throw new Error('No material lines found.');

  const article = clean(valueOf('article'));
  const articleNo = clean(valueOf('articleno')) || article.split(' ')[0];
  if (!articleNo) throw new Error('Article number not found.');
  const materialCode = clean(valueOf('materialcode'));
  const colour = materialCode.split('-')[1] || '';
  const gender = article.split(' ').slice(1).join(' ');
  const date = valueOf('date');

  return {
    code: [articleNo, colour, gender].filter(Boolean).join('-').toUpperCase(),
    gender: gender && gender[0] + gender.slice(1).toLowerCase(),
    soleColor: colour, materialCode, bom,
    description: clean(valueOf('materialdescription')),
    grid: clean(valueOf('grid')), plant: clean(valueOf('plant')),
    approvalDate: typeof date === 'number' ? new Date(Math.round((date - 25569) * 864e5)).toISOString().slice(0, 10) : clean(date),
  };
}
