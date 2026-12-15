import { useState } from 'react';
import { importPlanning } from './api';
import { parsePlanning } from './parsePlanning';

export default function PlanningUpload({ articles, onClose, onDone }) {
  const [data, setData] = useState(null);
  const [updateStock, setUpdateStock] = useState(true);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const old = new Map(articles.map(a => [a.code, a]));

  const read = async e => {
    const file = e.target.files[0];
    if (!file) return;
    setData(null); setBusy(true); setStatus('Reading the file, this can take 10 to 20 seconds…');
    try { setData(parsePlanning(await file.arrayBuffer())); setStatus(''); }
    catch (err) { setStatus(err.message); }
    setBusy(false);
  };

  const save = async () => {
    setBusy(true); setStatus('Saving…');
    try {
      // Keep any rate and freight already entered for the same material
      const articles = data.articles.map(a => {
        const rates = new Map((old.get(a.code)?.bom || []).map(l => [l.itemCode, l]));
        return { ...a, bom: a.bom.map(l => ({ ...l, rate: rates.get(l.itemCode)?.rate || 0, freight: rates.get(l.itemCode)?.freight || 0 })) };
      });
      const r = await importPlanning({ articles, materials: data.materials, updateStock });
      setStatus(`Saved ${r.articles} articles and ${r.materials} materials.`);
      setData(null); onDone();
    } catch (err) { setStatus('Failed: ' + err.message); }
    setBusy(false);
  };

  const fresh = data ? data.articles.filter(a => !old.has(a.code)).length : 0;
  return <div className="overlay">
    <section className="panel">
      <h2>Upload planning Excel</h2>
      <p>Reads the BOM UPDATED sheet: materials, requirement per case and pair, stock and WIP.</p>
      <input type="file" accept=".xlsx,.xlsm" disabled={busy} onChange={read} />
      {data && <ul>
        <li>{data.articles.length} articles ({fresh} new, {data.articles.length - fresh} existing: BOM replaced)</li>
        <li>{data.materials.length} materials with stock</li>
        <li>Skipped {data.stats.skipped} scrap or zero lines, and {data.stats.noCode} rows without a material code</li>
        {data.stats.merged > 0 && <li>Added together {data.stats.merged} repeated material lines</li>}
      </ul>}
      {data && <label className="check"><input type="checkbox" checked={updateStock} onChange={e => setUpdateStock(e.target.checked)} />
        Replace stock and WIP with the numbers in this file (this overwrites purchases or usage entered in the app)</label>}
      {status && <p className={status.startsWith('Failed') ? 'error' : ''}>{status}</p>}
      <footer>
        <button className="primary" disabled={busy || !data} onClick={save}>Save to app</button>
        <button disabled={busy} onClick={onClose}>Close</button>
      </footer>
    </section>
  </div>;
}
