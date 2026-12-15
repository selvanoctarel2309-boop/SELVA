export const matKey = (article, line) => `${article.plant}-${line.itemCode}`;
export const fmt = n => n == null ? '—' : Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

// Stock position of one article. Lines with no requirement (by-products) are ignored.
export function analyse(article, mats, cases = 0) {
  const lines = article.bom.map(l => {
    const m = mats[matKey(article, l)];
    const used = l.caseQty > 0;
    const need = used ? l.caseQty * cases : 0;
    return { ...l, m, stock: m ? m.stock : null, wip: m ? m.wip : 0, need,
      possible: used && m ? m.stock / l.caseQty : null,
      possibleWip: used && m ? (m.stock + m.wip) / l.caseQty : null,
      short: used && m ? Math.max(0, need - m.stock) : 0 };
  });
  const low = key => lines.reduce((a, l) => l[key] != null && (!a || l[key] < a[key]) ? l : a, null);
  const limit = low('possible'), limitWip = low('possibleWip');
  const whole = v => v == null ? null : Math.max(0, Math.floor(v));
  return { lines, limit, cases: limit && whole(limit.possible), casesWip: limitWip && whole(limitWip.possibleWip),
    shortCount: lines.filter(l => l.short > 0).length };
}
