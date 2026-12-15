import { useEffect, useState } from 'react';
import { materialsApi } from './api';
import { fmt } from './stock.js';

export default function StockDialog({ material, type, onClose, onSaved }) {
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [log, setLog] = useState([]);
  const [error, setError] = useState('');
  const buying = type === 'purchase';

  useEffect(() => { materialsApi('/' + material.key).then(m => setLog(m.log.slice(-5).reverse())).catch(() => {}); }, [material.key]);

  const save = async e => {
    e.preventDefault();
    try { await materialsApi(`/${material.key}/adjust`, 'POST', { type, qty, note }); onSaved(); }
    catch (err) { setError(err.message); }
  };
  return <div className="overlay top">
    <form className="panel dialog" onSubmit={save}>
      <h2>{buying ? 'Add purchased stock' : 'Use stock'}</h2>
      <p><b>{material.description}</b><br />Current stock: {fmt(material.stock)} {material.uom}</p>
      <label>Quantity ({material.uom})
        <input autoFocus required type="number" min="0" step="any" value={qty} onChange={e => setQty(e.target.value)} /></label>
      <label>Note (PO number, line, reason)
        <input value={note} onChange={e => setNote(e.target.value)} /></label>
      {error && <p className="error">{error}</p>}
      <footer>
        <button className="primary">{buying ? 'Add to stock' : 'Reduce stock'}</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </footer>
      {log.length > 0 && <><h3>Recent movements</h3>
        <ul className="log">{log.map((l, i) => <li key={i}>{new Date(l.at).toLocaleDateString('en-IN')}: {l.qty > 0 ? '+' : ''}{fmt(l.qty)} {l.note}</li>)}</ul></>}
    </form>
  </div>;
}
