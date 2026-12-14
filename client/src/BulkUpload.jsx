import { useState } from 'react';
import { api } from './api';
import { parseBom } from './parseBom';

export default function BulkUpload({ articles, onClose, onDone }) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const find = code => articles.find(a => a.code === code);

  const read = async e => {
    const seen = new Set();
    const result = [];
    for (const file of e.target.files) {
      try {
        const data = parseBom(await file.arrayBuffer());
        if (seen.has(data.code)) throw new Error(`Same article as another file: ${data.code}`);
        seen.add(data.code);
        const noRate = data.bom.filter(l => !l.rate).length;
        result.push({ file: file.name, data, ready: true,
          note: (find(data.code) ? 'Will replace BOM' : 'New article') + (noRate ? `, ${noRate} rates blank` : '') });
      } catch (err) {
        result.push({ file: file.name, note: err.message });
      }
    }
    setRows(result);
  };

  const upload = async () => {
    setBusy(true);
    const result = [...rows];
    for (let i = 0; i < result.length; i++) {
      if (!result[i].ready) continue;
      const { gender, soleColor, ...data } = result[i].data;
      const old = find(data.code);
      try {
        // Existing articles keep their image, price, status and filter values
        if (old) await api('/' + old._id, 'PUT', data);
        else await api('', 'POST', { ...data, gender, soleColor });
        result[i] = { ...result[i], ready: false, note: 'Saved' };
      } catch (err) {
        result[i] = { ...result[i], note: 'Failed: ' + err.message };
      }
      setRows([...result]);
    }
    setBusy(false);
    onDone();
  };

  const ready = rows.filter(r => r.ready).length;
  return <div className="overlay">
    <section className="panel">
      <h2>Upload BOM from Excel</h2>
      <p>Select one or many files. Only the BOM Approval Form sheet is read.</p>
      <input type="file" multiple accept=".xlsx,.xlsm,.xls" disabled={busy} onChange={read} />
      {rows.length > 0 && <div className="scroll"><table>
        <thead><tr><th>File</th><th>Article</th><th>Lines</th><th>Result</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>
          <td>{r.file}</td><td>{r.data?.code}</td><td>{r.data?.bom.length}</td><td>{r.note}</td>
        </tr>)}</tbody>
      </table></div>}
      <footer>
        <button className="primary" disabled={busy || !ready} onClick={upload}>
          {busy ? 'Saving…' : `Save ${ready} article${ready === 1 ? '' : 's'}`}</button>
        <button disabled={busy} onClick={onClose}>Close</button>
      </footer>
    </section>
  </div>;
}
