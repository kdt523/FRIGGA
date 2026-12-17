import { Movement } from '../models/Movement.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';

/**
 * The only place that changes a product's quantity.
 *
 * Each change is one atomic findOneAndUpdate. For stock going out, the filter
 * includes `quantity >= requested`, so MongoDB checks and subtracts in a single
 * step. Reading the quantity first and saving later would let two simultaneous
 * sales both pass the check and oversell the last unit.
 */
export async function recordMovement(owner, productId, { type, quantity, note = '' }) {
  const before = await changeQuantity(owner, productId, type, quantity);
  const balanceAfter = nextBalance(before.quantity, type, quantity);
  const delta = balanceAfter - before.quantity;

  try {
    const movement = await Movement.create({
      owner,
      product: productId,
      type,
      delta,
      balanceAfter,
      note,
    });
    return { movement, quantity: balanceAfter };
  } catch (error) {
    // Undo the stock change so the quantity never disagrees with the ledger.
    // $inc keeps any other movement that landed in the meantime.
    await Product.updateOne({ _id: productId, owner }, { $inc: { quantity: -delta } });
    throw error;
  }
}

const isOutgoing = (type) => type === 'sale' || type === 'damage';

function nextBalance(current, type, quantity) {
  if (type === 'count') return quantity;
  return isOutgoing(type) ? current - quantity : current + quantity;
}

/** Applies the change and returns the product as it was immediately before. */
async function changeQuantity(owner, productId, type, quantity) {
  const filter = { _id: productId, owner, archived: false };
  let update = { $inc: { quantity } };
  if (type === 'count') {
    update = { $set: { quantity } };
  } else if (isOutgoing(type)) {
    filter.quantity = { $gte: quantity };
    update = { $inc: { quantity: -quantity } };
  }

  const before = await Product.findOneAndUpdate(filter, update, { returnDocument: 'before' });
  if (before) return before;

  const product = await Product.findOne({ _id: productId, owner, archived: false });
  if (!product) throw AppError.notFound('Product');
  const message = `Only ${product.quantity} in stock`;
  throw new AppError(409, 'INSUFFICIENT_STOCK', message, { quantity: message });
}

export async function listMovements(filter, { page, limit }) {
  const [items, total] = await Promise.all([
    Movement.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('product', 'name sku archived')
      .lean(),
    Movement.countDocuments(filter),
  ]);
  return { items, page, pages: Math.max(1, Math.ceil(total / limit)), total };
}
