import { useState } from 'react';
import { api } from './api';

const FIELDS = { code: 'Article code', category: 'Category', unit: 'Unit', status: 'Status',
  price: 'Price (₹)', gender: 'Gender', inv: 'Inv', brand: 'Brand', soleColor: 'Sole colour' };
const COLS = { section: 'Section', itemCode: 'Code', component: 'Description', caseQty: 'BOM',
  uom: 'UOM', qty: 'Qty per pair', rate: 'Rate', freight: 'Freight' };
const NUMERIC = ['price', 'caseQty', 'qty', 'rate', 'freight'];

// Shrink photos before saving so the database stays small
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 500 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = bmp.width * scale; c.height = bmp.height * scale;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}

export default function ArticleForm({ article, onClose, onSaved }) {
  const [data, setData] = useState({ category: 'EVA', bom: [], ...article });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = patch => setData(d => ({ ...d, ...patch }));
  const setLine = (i, k, v) => set({ bom: data.bom.map((l, n) => n === i ? { ...l, [k]: v } : l) });

  const run = async action => {
    setBusy(true); setError('');
    try { await action(); onSaved(); }
    catch (e) { setError(e.message); setBusy(false); }
  };
  const save = e => {
    e.preventDefault();
    run(() => article._id ? api('/' + article._id, 'PUT', data) : api('', 'POST', data));
  };

  return <div className="overlay">
    <form className="panel" onSubmit={save}>
      <h2>{article._id ? 'Edit article' : 'Add article'}</h2>
      <div className="fields">
        {Object.entries(FIELDS).map(([k, label]) => <label key={k}>{label}
          <input required={k === 'code'} type={NUMERIC.includes(k) ? 'number' : 'text'} min="0" step="any"
            value={data[k] ?? ''} onChange={e => set({ [k]: e.target.value })} />
        </label>)}
        <label>Image
          <input type="file" accept="image/*" onChange={e => e.target.files[0] &&
            shrink(e.target.files[0]).then(image => set({ image })).catch(() => setError('Choose a JPG or PNG image.'))} />
        </label>
      </div>
      {data.image && <img className="preview" src={data.image} alt="Preview" />}

      <h3>Bill of materials</h3>
      {data.bom.map((line, i) => <div className="line" key={i}>
        {Object.entries(COLS).map(([k, label]) =>
          <input key={k} aria-label={label} placeholder={label} required={k === 'component'}
            type={NUMERIC.includes(k) ? 'number' : 'text'} min="0" step="any"
            value={line[k] ?? ''} onChange={e => setLine(i, k, e.target.value)} />)}
        <button type="button" onClick={() => set({ bom: data.bom.filter((_, n) => n !== i) })}>Remove</button>
      </div>)}
      <button type="button" onClick={() => set({ bom: [...data.bom, {}] })}>Add material</button>

      {error && <p className="error">{error}</p>}
      <footer>
        <button className="primary" disabled={busy}>Save article</button>
        <button type="button" onClick={onClose}>Cancel</button>
        {article._id && <button type="button" disabled={busy}
          onClick={() => window.confirm(`Delete ${article.code}?`) && run(() => api('/' + article._id, 'DELETE'))}>
          Delete article</button>}
      </footer>
    </form>
  </div>;
}
