import { connect } from './db.js';
import express from 'express';
import { fileURLToPath } from 'url';
import Article from './model.js';

const app = express();

// Ask for a password when APP_PASSWORD is set (used on Render)
app.use((req, res, next) => {
  const pass = process.env.APP_PASSWORD;
  const sent = Buffer.from((req.headers.authorization || '').split(' ')[1] || '', 'base64').toString();
  if (!pass || sent.slice(sent.indexOf(':') + 1) === pass) return next();
  res.set('WWW-Authenticate', 'Basic').status(401).send('Password required');
});
app.use(express.json({ limit: '2mb' }));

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

app.use(express.static(fileURLToPath(new URL('../client/dist', import.meta.url))));

await connect();
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Running on http://localhost:${port}`));
