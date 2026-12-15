import mongoose from 'mongoose';
const text = { type: String, trim: true, default: '' };
const num = { type: Number, min: 0, default: 0 };
const bomLine = new mongoose.Schema(
  { section: text, itemCode: text, component: { ...text, required: true }, caseQty: num,
    qty: num, uom: text, rate: num, freight: num },
  { _id: false });
export default mongoose.model('Article', new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true },
  category: { ...text, default: 'EVA' },
  unit: text, status: text, price: num,
  gender: text, inv: text, brand: text, soleColor: text,
  image: text,
  phase: text, pairsPerCase: num, planCases: num, materialCode: text, description: text, grid: text, plant: text, approvalDate: text,
  bom: [bomLine],
}, { timestamps: true }));
