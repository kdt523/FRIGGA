import mongoose from 'mongoose';

const wholeNumber = { validator: Number.isInteger, message: '{PATH} must be a whole number' };

const productSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    supplier: { type: String, trim: true, maxlength: 120, default: '' },
    // Money is stored in minor units (cents) to avoid floating-point rounding errors.
    costCents: { type: Number, required: true, min: 0, validate: wholeNumber },
    priceCents: { type: Number, required: true, min: 0, validate: wholeNumber },
    // Only stockService may change this, so every change has a matching movement.
    quantity: { type: Number, default: 0, min: 0, validate: wholeNumber },
    reorderLevel: { type: Number, required: true, min: 0, validate: wholeNumber },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// A SKU is unique among one owner's active products; archiving frees it for reuse.
productSchema.index(
  { owner: 1, sku: 1 },
  { unique: true, partialFilterExpression: { archived: false } },
);
productSchema.index({ owner: 1, archived: 1, name: 1 });

export const Product = mongoose.model('Product', productSchema);
