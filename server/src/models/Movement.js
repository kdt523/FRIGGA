import mongoose from 'mongoose';

export const MOVEMENT_TYPES = ['opening', 'purchase', 'sale', 'damage', 'count'];

/** One line in the stock ledger. Movements are only ever added, never edited. */
const movementSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    type: { type: String, enum: MOVEMENT_TYPES, required: true },
    delta: { type: Number, required: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

movementSchema.index({ owner: 1, createdAt: -1 });
movementSchema.index({ product: 1, createdAt: -1 });

export const Movement = mongoose.model('Movement', movementSchema);
