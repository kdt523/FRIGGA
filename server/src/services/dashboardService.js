import mongoose from 'mongoose';
import { Movement } from '../models/Movement.js';
import { Product } from '../models/Product.js';
import { DAY_MS, SALES_WINDOW_DAYS, suggestReorder } from '../utils/reorder.js';
import { listMovements } from './stockService.js';

export async function getDashboard(ownerId, now = new Date()) {
  // Unlike find(), aggregate() does not convert strings to ObjectIds.
  const owner = new mongoose.Types.ObjectId(ownerId);

  const [totals, reorder, recent] = await Promise.all([
    getTotals(owner),
    getReorderList(owner, now),
    listMovements({ owner }, { page: 1, limit: 8 }),
  ]);
  return { totals, reorder, recentMovements: recent.items };
}

async function getTotals(owner) {
  const countWhen = (condition) => ({ $sum: { $cond: [condition, 1, 0] } });
  const [totals] = await Product.aggregate([
    { $match: { owner, archived: false } },
    {
      $group: {
        _id: null,
        products: { $sum: 1 },
        units: { $sum: '$quantity' },
        stockValueCents: { $sum: { $multiply: ['$quantity', '$costCents'] } },
        outOfStock: countWhen({ $eq: ['$quantity', 0] }),
        lowStock: countWhen({
          $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$reorderLevel'] }],
        }),
      },
    },
    { $project: { _id: 0 } },
  ]);
  return totals ?? { products: 0, units: 0, stockValueCents: 0, outOfStock: 0, lowStock: 0 };
}

async function getReorderList(owner, now) {
  const products = await Product.find({
    owner,
    archived: false,
    $expr: { $lte: ['$quantity', '$reorderLevel'] },
  }).lean();
  if (products.length === 0) return [];

  const sales = await Movement.aggregate([
    {
      $match: {
        product: { $in: products.map((p) => p._id) },
        type: 'sale',
        createdAt: { $gte: new Date(now.getTime() - SALES_WINDOW_DAYS * DAY_MS) },
      },
    },
    { $group: { _id: '$product', delta: { $sum: '$delta' } } },
  ]);
  const unitsSold = new Map(sales.map((row) => [String(row._id), -row.delta]));

  return products
    .map((product) => {
      const { _id, name, sku, supplier, quantity, reorderLevel, costCents, createdAt } = product;
      const suggestion = suggestReorder({
        quantity,
        reorderLevel,
        unitsSold: unitsSold.get(String(_id)) ?? 0,
        createdAt,
        now,
      });
      return {
        _id,
        name,
        sku,
        supplier,
        quantity,
        reorderLevel,
        ...suggestion,
        estimatedCostCents: suggestion.suggestedQuantity * costCents,
      };
    })
    .sort(byUrgency);
}

/** Out of stock first, then soonest to run out. Items without recent sales go last. */
function byUrgency(a, b) {
  const daysLeft = (item) => (item.quantity === 0 ? -1 : (item.daysLeft ?? Number.MAX_VALUE));
  return daysLeft(a) - daysLeft(b) || a.name.localeCompare(b.name);
}
