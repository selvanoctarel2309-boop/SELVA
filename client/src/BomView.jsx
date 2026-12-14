const money = n => '₹' + n.toFixed(2);
const rateOf = l => (l.rate || 0) + (l.freight || 0);

export default function BomView({ article, onClose }) {
  const total = article.bom.reduce((sum, l) => sum + (l.qty || 0) * rateOf(l), 0);
  const details = [['Article', article.code], ['Material code', article.materialCode],
    ['Description', article.description], ['Grid', article.grid], ['Plant', article.plant],
    ['Date', article.approvalDate]].filter(d => d[1]);

  return <div className="overlay bom-view">
    <section className="panel">
      <div className="bar">
        <h2>Bill of Materials</h2>
        <button className="primary" onClick={() => window.print()}>🖨 Print</button>
        <button onClick={onClose}>Close</button>
      </div>
      <div className="details">{details.map(([k, v]) => <div key={k}><b>{k}:</b> {v}</div>)}</div>
      {article.bom.length ? <div className="scroll"><table>
        <thead><tr>{['S.No', 'Code', 'Description', 'BOM', 'UOM', 'Qty per pair', 'Rate', 'Freight', 'Amount']
          .map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{article.bom.flatMap((l, i) => [
          l.section && l.section !== article.bom[i - 1]?.section &&
            <tr className="section" key={'s' + i}><td colSpan="9">{l.section}</td></tr>,
          <tr key={i}>
            <td>{i + 1}</td><td>{l.itemCode}</td><td>{l.component}</td><td>{l.caseQty || ''}</td><td>{l.uom}</td>
            <td>{+(l.qty || 0).toFixed(6)}</td><td>{money(l.rate || 0)}</td><td>{money(l.freight || 0)}</td>
            <td>{money((l.qty || 0) * rateOf(l))}</td>
          </tr>])}</tbody>
        <tfoot><tr><th colSpan="8">Total material cost per pair</th><th>{money(total)}</th></tr></tfoot>
      </table></div> : <p>No BOM yet. Use Edit to add materials.</p>}
    </section>
  </div>;
}
