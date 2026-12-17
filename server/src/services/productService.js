import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { SORTS } from '../validators/products.js';
import { recordMovement } from './stockService.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const STATUS_FILTERS = {
  all: {},
  out: { quantity: 0 },
  low: { quantity: { $gt: 0 }, $expr: { $lte: ['$quantity', '$reorderLevel'] } },
  ok: { $expr: { $gt: ['$quantity', '$reorderLevel'] } },
};

export async function listProducts(owner, { search, category, status, sort, page, limit }) {
  const filter = { owner, archived: false, ...STATUS_FILTERS[status] };
  if (category) filter.category = category;
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ name: pattern }, { sku: pattern }, { supplier: pattern }];
  }

  const [items, total, categories] = await Promise.all([
    Product.find(filter)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
    Product.distinct('category', { owner, archived: false }),
  ]);
  return {
    items,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    total,
    categories: categories.sort((a, b) => a.localeCompare(b)),
  };
}

export async function getProduct(owner, id) {
  const product = await Product.findOne({ _id: id, owner, archived: false }).lean();
  if (!product) throw AppError.notFound('Product');
  return product;
}

export async function createProduct(owner, { openingQuantity, ...fields }) {
  const product = await Product.create({ ...fields, owner });
  if (openingQuantity > 0) {
    try {
      await recordMovement(owner, product._id, { type: 'opening', quantity: openingQuantity });
    } catch (error) {
      // Leave nothing half-created, so the user can simply retry with the same SKU.
      await Product.deleteOne({ _id: product._id });
      throw error;
    }
  }
  return getProduct(owner, product._id);
}

export async function updateProduct(owner, id, changes) {
  const product = await Product.findOneAndUpdate({ _id: id, owner, archived: false }, changes, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();
  if (!product) throw AppError.notFound('Product');
  return product;
}

/** Archives instead of deleting, so past movements still point to a real product. */
export async function archiveProduct(owner, id) {
  const result = await Product.updateOne({ _id: id, owner, archived: false }, { archived: true });
  if (result.matchedCount === 0) throw AppError.notFound('Product');
}
