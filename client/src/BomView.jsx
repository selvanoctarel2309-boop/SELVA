import { useState } from 'react';
import { analyse, fmt } from './stock.js';
import { materialsApi } from './api';
import StockDialog from './StockDialog.jsx';

const money = n => '₹' + (n || 0).toFixed(2);

export default function BomView({ article, mats, onClose, onStock }) {
  const [cases, setCases] = useState(article.planCases || 1);
  const [adjust, setAdjust] = useState(null);
  const [msg, setMsg] = useState('');
  const n = Number(cases) || 0;
  const a = analyse(article, mats, n);
  const ppc = article.pairsPerCase;
  const hasRate = article.bom.some(l => l.rate > 0);
  const total = article.bom.reduce((s, l) => s + (l.qty || 0) * ((l.rate || 0) + (l.freight || 0)), 0);
  const details = [['Article', article.code], ['Plant', article.plant], ['Phase', article.phase],
    ['Material code', article.materialCode], ['Description', article.description], ['Grid', article.grid],
    ['Date', article.approvalDate]].filter(d => d[1]);

  const consume = async () => {
    const items = a.lines.filter(l => l.m && l.need > 0).map(l => ({ key: l.m.key, qty: l.need }));
    if (!items.length || !window.confirm(`Reduce stock for ${n} cases of ${article.code}?`)) return;
    try {
      await materialsApi('/consume', 'POST', { items, note: `Production: ${n} cases of ${article.code}` });
      setMsg(`Stock reduced for ${n} cases.`); onStock();
    } catch (e) { setMsg(e.message); }
  };

  return <div className="overlay bom-view">
    <section className="panel wide">
      <div className="bar">
        <h2>Bill of Materials</h2>
        <button className="primary" onClick={() => window.print()}>🖨 Print</button>
        <button onClick={onClose}>Close</button>
      </div>
      <div className="details">{details.map(([k, v]) => <div key={k}><b>{k}:</b> {v}</div>)}</div>

      <div className="stats">
        <div><span>Can make with stock</span><b>{a.cases ?? '—'} cases</b>{ppc && a.cases != null ? <small>{fmt(a.cases * ppc)} pairs</small> : null}</div>
        <div><span>Including WIP</span><b>{a.casesWip ?? '—'} cases</b>{ppc && a.casesWip != null ? <small>{fmt(a.casesWip * ppc)} pairs</small> : null}</div>
        <div><span>Limited by</span><b>{a.limit?.component || 'No stock data'}</b></div>
        <div><span>Pairs per case</span><b>{ppc || '—'}</b></div>
      </div>

      <div className="plan noprint">
        <label>Cases to make <input type="number" min="0" value={cases} onChange={e => setCases(e.target.value)} /></label>
        <span>{a.shortCount ? `${a.shortCount} materials are short` : 'Stock is enough'}</span>
        <button onClick={consume} disabled={!n}>Use stock for these cases</button>
      </div>
      {msg && <p className="noprint">{msg}</p>}

      {article.bom.length ? <div className="scroll"><table>
        <thead><tr>{['S.No', 'Code', 'Description', 'UOM', 'Req / case', 'Req / pair', 'Stock', 'WIP', 'Cases possible',
          `Needed for ${n} cases`, 'Short', ...(hasRate ? ['Rate', 'Freight', 'Amount'] : [])].map(h => <th key={h}>{h}</th>)}
          <th className="noprint">Stock</th></tr></thead>
        <tbody>{a.lines.flatMap((l, i) => [
          l.section && l.section !== a.lines[i - 1]?.section &&
            <tr className="section" key={'s' + i}><td colSpan={hasRate ? 14 : 11}>{l.section}</td><td className="noprint" /></tr>,
          <tr key={i} className={l.short > 0 ? 'short' : l === a.limit ? 'limit' : ''}>
            <td>{i + 1}</td><td>{l.itemCode}</td><td>{l.component}</td><td>{l.uom}</td>
            <td className="n">{fmt(l.caseQty)}</td><td className="n">{fmt(l.qty)}</td>
            <td className="n">{fmt(l.stock)}</td><td className="n">{fmt(l.wip)}</td>
            <td className="n">{fmt(l.possible != null ? Math.floor(l.possible) : null)}</td>
            <td className="n">{fmt(l.need)}</td><td className="n">{l.short ? fmt(l.short) : ''}</td>
            {hasRate && <><td className="n">{money(l.rate)}</td><td className="n">{money(l.freight)}</td>
              <td className="n">{money((l.qty || 0) * ((l.rate || 0) + (l.freight || 0)))}</td></>}
            <td className="noprint">{l.m ? <>
              <button onClick={() => setAdjust({ key: l.m.key, type: 'purchase' })}>+ Buy</button>{' '}
              <button onClick={() => setAdjust({ key: l.m.key, type: 'consume' })}>− Use</button></> : '—'}</td>
          </tr>])}</tbody>
        {hasRate && <tfoot><tr><th colSpan="13">Total material cost per pair</th><th>{money(total)}</th><th className="noprint" /></tr></tfoot>}
      </table></div> : <p>No BOM yet. Upload the planning Excel or use Edit to add materials.</p>}
    </section>
    {adjust && mats[adjust.key] && <StockDialog material={mats[adjust.key]} type={adjust.type}
      onClose={() => setAdjust(null)} onSaved={() => { setAdjust(null); onStock(); }} />}
  </div>;
}
