import mongoose from 'mongoose';
const entry = new mongoose.Schema({ at: Date, type: String, qty: Number, note: String }, { _id: false });
// One record per plant + material code, shared by every article that uses it
export default mongoose.model('Material', new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  plant: String, code: String, description: String, uom: String, grp: String,
  stock: { type: Number, default: 0 }, wip: { type: Number, default: 0 },
  log: [entry],
}, { timestamps: true }));
