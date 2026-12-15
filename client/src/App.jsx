import { useEffect, useState } from 'react';
import { api, materialsApi } from './api';
import { analyse } from './stock.js';
import PlanningUpload from './PlanningUpload.jsx';
import ArticleForm from './ArticleForm.jsx';
import BomView from './BomView.jsx';
import BulkUpload from './BulkUpload.jsx';

const FILTERS = { gender: 'Gender', brand: 'Brand', soleColor: 'Sole colour' };

// Same spelling for "GENTS" and "Gents"; gender falls back to the article code
function valueOf(a, key) {
  const v = a[key] || (key === 'gender' && a.code.match(/GENTS|LADIES|KIDS|BOYS|GIRLS/)?.[0]) || '';
  return v.trim().toUpperCase();
}

function StockLine({ article, mats }) {
  const { cases } = analyse(article, mats);
  return cases == null ? null : <p><b>Stock for:</b> <span className={cases ? 'ok' : 'low'}>{cases} cases</span></p>;
}

export default function App() {
  const [items, setItems] = useState([]);
  const [mats, setMats] = useState([]);
  const [planning, setPlanning] = useState(false);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [bulk, setBulk] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => Promise.all([api(), materialsApi()])
    .then(([data, stock]) => { setItems(data); setMats(stock); setError(''); })
    .catch(e => setError(e.message))
    .finally(() => setLoading(false));

  // Reload every 30 s so changes made by other users appear
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);

  const matMap = Object.fromEntries(mats.map(m => [m.key, m]));
  const term = search.trim().toLowerCase();
  const shown = items.filter(a => a.code.toLowerCase().includes(term) &&
    Object.entries(filters).every(([k, v]) => !v || valueOf(a, k) === v));

  return <>
    <header>
      <h1>BOM APP-EVA</h1>
      <nav>
        <button onClick={load}>Refresh</button>
        <button onClick={() => setEditing({})}>Add article</button>
        <button onClick={() => setBulk(true)}>Upload Excel</button>
        <button onClick={() => setPlanning(true)}>Upload Planning</button>
        <input type="search" aria-label="Search article" placeholder="Search article"
          value={search} onChange={e => setSearch(e.target.value)} />
        {Object.entries(FILTERS).map(([key, label]) =>
          <label key={key}>{label}
            <select value={filters[key] || ''} onChange={e => setFilters({ ...filters, [key]: e.target.value })}>
              <option value="">All</option>
              {[...new Set(items.map(a => valueOf(a, key)).filter(Boolean))].sort().map(v => <option key={v}>{v}</option>)}
            </select>
          </label>)}
        <button onClick={() => { setSearch(''); setFilters({}); }}>Clear</button>
      </nav>
    </header>

    <main>
      {error && <p className="error">{error}</p>}
      {!shown.length && !error && <p>{loading ? 'Loading articles…' : 'No articles match. Change the search or add an article.'}</p>}
      <div className="grid">
        {shown.map(a => <article key={a._id}>
          <div className="photo">{a.image ? <img src={a.image} alt={a.code} /> : <span>No image</span>}</div>
          <b>{a.category}</b>
          <p><b>Article:</b> {a.code}</p>
          <p><b>Unit:</b> {a.unit} <b>Status:</b> {a.status}</p>
          <p><b>Price:</b> ₹{a.price}</p>
          <StockLine article={a} mats={matMap} />
          <button className="primary" onClick={() => setViewing(a)}>View BOM</button>
          <button onClick={() => setEditing(a)}>Edit</button>
        </article>)}
      </div>
    </main>

    {planning && <PlanningUpload articles={items} onClose={() => setPlanning(false)} onDone={load} />}
    {bulk && <BulkUpload articles={items} onClose={() => setBulk(false)} onDone={load} />}
    {viewing && <BomView article={viewing} mats={matMap} onClose={() => setViewing(null)} onStock={load} />}
    {editing && <ArticleForm article={editing} onClose={() => setEditing(null)}
      onSaved={() => { setEditing(null); load(); }} />}
  </>;
}
