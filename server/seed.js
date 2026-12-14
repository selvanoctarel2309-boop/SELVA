import { connect } from './db.js';
import Article from './model.js';

// Sample BOM only. Replace with your real materials and rates.
const bom = [
  { component: 'Sole', material: 'EVA compound', qty: 0.22, uom: 'kg', rate: 160 },
  { component: 'Upper strap', material: 'PU sheet', qty: 1, uom: 'pair', rate: 28 },
  { component: 'Adhesive', material: 'PU adhesive', qty: 0.015, uom: 'kg', rate: 300 },
  { component: 'Packing', material: 'Polybag', qty: 1, uom: 'nos', rate: 4 },
];
const close = await connect();
for (const colour of ['DGRY', 'LGRY']) {
  const code = `WC8803-${colour}-GENTS`;
  await Article.updateOne({ code }, { $setOnInsert: {
    code, unit: 'WIC3', status: 'OB 97', price: 349, gender: 'Gents',
    soleColor: colour, bom } }, { upsert: true });
}
console.log('Sample articles added.');
await close();
