import { connect } from './db.js';
import express from 'express';
import { fileURLToPath } from 'url';
import Article from './model.js';
import Material from './materialModel.js';

const app = express();

// Ask for a password when APP_PASSWORD is set (used on Render)
app.use((req, res, next) => {
  const pass = process.env.APP_PASSWORD;
  const sent = Buffer.from((req.headers.authorization || '').split(' ')[1] || '', 'base64').toString();
  if (!pass || sent.slice(sent.indexOf(':') + 1) === pass) return next();
  res.set('WWW-Authenticate', 'Basic').status(401).send('Password required');
});
app.use(express.json({ limit: '10mb' }));

const route = fn => (req, res) => fn(req, res).catch(e => {
  const message = e.code === 11000 ? 'This article code already exists.' : e.message;
  res.status(400).json({ message });
});
const found = (res, doc) => doc ? res.json(doc) : res.status(404).json({ message: 'Article not found.' });

app.get('/api/articles', route(async (req, res) => res.json(await Article.find().sort('code'))));
app.post('/api/articles', route(async (req, res) => res.status(201).json(await Article.create(req.body))));
app.put('/api/articles/:id', route(async (req, res) =>
  found(res, await Article.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }))));
app.delete('/api/articles/:id', route(async (req, res) =>
  found(res, await Article.findByIdAndDelete(req.params.id))));

const round = n => Math.round(n * 1000) / 1000;
const keep = e => ({ $each: [{ at: new Date(), ...e }], $slice: -30 });

app.get('/api/materials', route(async (req, res) => res.json(await Material.find({}, '-log'))));
app.get('/api/materials/:key', route(async (req, res) => found(res, await Material.findOne({ key: req.params.key }))));

// Use stock for production: all materials or none
app.post('/api/materials/consume', route(async (req, res) => {
  const note = String(req.body.note || '');
  const items = (req.body.items || []).map(i => ({ key: String(i.key), qty: round(Number(i.qty)) })).filter(i => i.qty > 0);
  const docs = new Map((await Material.find({ key: { $in: items.map(i => i.key) } }, 'key description stock')).map(d => [d.key, d]));
  const short = items.filter(i => (docs.get(i.key)?.stock ?? 0) < i.qty);
  if (short.length) throw new Error(`Not enough stock for ${short.length} material(s), for example ${docs.get(short[0].key)?.description || short[0].key}.`);
  await Material.bulkWrite(items.map(i => ({ updateOne: {
    filter: { key: i.key, stock: { $gte: i.qty } },
    update: { $inc: { stock: -i.qty }, $push: { log: keep({ type: 'consume', qty: -i.qty, note }) } } } })));
  res.json({ ok: true, count: items.length });
}));

// Add purchased stock, or use some
app.post('/api/materials/:key/adjust', route(async (req, res) => {
  const { type, note = '' } = req.body;
  const qty = round(Number(req.body.qty));
  if (!(qty > 0)) throw new Error('Enter a quantity above zero.');
  if (!['purchase', 'consume'].includes(type)) throw new Error('Unknown stock action.');
  const delta = type === 'purchase' ? qty : -qty;
  const doc = await Material.findOneAndUpdate(
    { key: req.params.key, ...(type === 'consume' ? { stock: { $gte: qty } } : {}) },
    { $inc: { stock: delta }, $push: { log: keep({ type, qty: delta, note: String(note) }) } }, { new: true });
  if (!doc) throw new Error(type === 'consume' ? 'Not enough stock to use that quantity.' : 'Material not found.');
  res.json(doc);
}));

// Planning workbook: BOMs for articles, stock for materials
app.post('/api/import/planning', route(async (req, res) => {
  const { articles = [], materials = [], updateStock = true } = req.body;
  if (materials.length) await Material.bulkWrite(materials.map(m => ({ updateOne: {
    filter: { key: m.key },
    update: {
      $set: { plant: m.plant, code: m.code, description: m.description, uom: m.uom, grp: m.grp,
        ...(updateStock ? { stock: m.stock, wip: m.wip } : {}) },
      ...(updateStock ? { $push: { log: keep({ type: 'excel', qty: m.stock, note: 'Stock set from Excel upload' }) } }
                      : { $setOnInsert: { stock: m.stock, wip: m.wip } }) },
    upsert: true } })));
  if (articles.length) await Article.bulkWrite(articles.map(a => ({ updateOne: {
    filter: { code: a.code },
    update: {
      $set: { bom: a.bom, plant: a.plant, phase: a.phase, pairsPerCase: a.pairsPerCase, planCases: a.planCases },
      $setOnInsert: { category: 'EVA', gender: a.gender, soleColor: a.soleColor } },
    upsert: true } })));
  res.json({ articles: articles.length, materials: materials.length });
}));

app.use(express.static(fileURLToPath(new URL('../client/dist', import.meta.url))));

await connect();
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Running on http://localhost:${port}`));
