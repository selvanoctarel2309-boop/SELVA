const money = n => '₹' + n.toFixed(2);

export default function BomView({ article, onClose }) {
  const total = article.bom.reduce((sum, l) => sum + l.qty * (l.rate + (l.freight || 0)), 0);
  return <div className="overlay">
    <section className="panel">
      <h2>BOM for {article.code}</h2>
      {article.bom.length ? <div className="scroll"><table>
        <thead><tr>{['Section', 'Code', 'Description', 'BOM', 'UOM', 'Qty per pair', 'Rate', 'Freight', 'Amount'].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{article.bom.map((l, i) => <tr key={i}>
          <td>{l.section}</td><td>{l.itemCode}</td><td>{l.component}</td><td>{l.caseQty}</td><td>{l.uom}</td>
          <td>{+l.qty.toFixed(6)}</td><td>{money(l.rate)}</td><td>{money(l.freight || 0)}</td>
          <td>{money(l.qty * (l.rate + (l.freight || 0)))}</td>
        </tr>)}</tbody>
        <tfoot><tr><th colSpan="8">Total material cost per pair</th><th>{money(total)}</th></tr></tfoot>
      </table></div> : <p>No BOM yet. Use Edit to add materials.</p>}
      <button onClick={onClose}>Close</button>
    </section>
  </div>;
}
