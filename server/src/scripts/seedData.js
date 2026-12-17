import { Movement } from '../models/Movement.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { registerUser } from '../services/authService.js';
import { DAY_MS } from '../utils/reorder.js';

export const DEMO_LOGIN = { email: 'demo@stockroom.test', password: 'stockroom-demo' };
const OPENED_DAYS_AGO = 45;

// [name, sku, category, supplier, costCents, priceCents, reorderLevel, opening stock, history]
// Each history entry is [days ago, type, change, note].
const CATALOGUE = [
  ['House Blend Beans 1kg', 'COF-HB-1K', 'Coffee', 'Northside Roasters', 1150, 1900, 12, 40,
    [[26, 'sale', -9], [19, 'sale', -11], [12, 'purchase', 15, 'PO 1042'], [8, 'sale', -14], [2, 'sale', -13]]],
  ['Decaf Beans 1kg', 'COF-DC-1K', 'Coffee', 'Northside Roasters', 1240, 2050, 6, 14,
    [[21, 'sale', -4], [9, 'sale', -3], [3, 'sale', -2]]],
  ['Cold Brew Bottle 330ml', 'COF-CB-330', 'Coffee', 'Northside Roasters', 140, 380, 24, 96,
    [[18, 'sale', -38], [10, 'sale', -31], [1, 'sale', -27]]],
  ['Earl Grey Tea, 50 bags', 'TEA-EG-50', 'Tea', 'Harbour Tea Co', 420, 850, 10, 32,
    [[15, 'sale', -5], [6, 'sale', -4]]],
  ['Sencha Loose Leaf 100g', 'TEA-SN-100', 'Tea', 'Harbour Tea Co', 610, 1250, 8, 18,
    [[20, 'sale', -6], [4, 'sale', -5]]],
  ['Oat Milk 1L', 'MLK-OAT-1L', 'Milk', 'Greenfield Dairy', 165, 320, 30, 72,
    [[14, 'sale', -33], [7, 'purchase', 48, 'PO 1047'], [5, 'damage', -4, 'Leaking cartons'], [1, 'sale', -41]]],
  ['Whole Milk 2L', 'MLK-WHL-2L', 'Milk', 'Greenfield Dairy', 130, 240, 20, 60,
    [[11, 'sale', -28], [3, 'sale', -20], [1, 'sale', -12]]],
  ['Travel Cup 12oz', 'MER-CUP-12', 'Merchandise', 'Kiln & Co', 380, 1200, 15, 50,
    [[17, 'sale', -8], [5, 'count', -2, 'Monthly count']]],
  ['Reusable Filter', 'MER-FLT-01', 'Merchandise', 'Kiln & Co', 450, 995, 10, 30,
    [[13, 'sale', -9]]],
  ['Vanilla Syrup 750ml', 'SYR-VAN-750', 'Syrups', 'Sweetline', 520, 1100, 5, 12,
    [[16, 'sale', -4], [2, 'sale', -3]]],
  ['Caramel Syrup 750ml', 'SYR-CAR-750', 'Syrups', 'Sweetline', 520, 1100, 5, 16,
    [[9, 'sale', -4]]],
  ['Ceramic Mug', 'MER-MUG-01', 'Merchandise', 'Kiln & Co', 480, 1400, 6, 24,
    [[22, 'sale', -3], [12, 'damage', -1, 'Chipped in delivery'], [4, 'sale', -2]]],
];

/** Replaces the demo account's data. Other accounts are never touched. */
export async function seedDemoData(now = new Date()) {
  const existing = await User.findOne({ email: DEMO_LOGIN.email });
  if (existing) {
    await Movement.deleteMany({ owner: existing._id });
    await Product.deleteMany({ owner: existing._id });
    await existing.deleteOne();
  }

  const { _id: owner } = await registerUser({ name: 'Demo Shop', ...DEMO_LOGIN });
  const daysAgo = (days) => new Date(now.getTime() - days * DAY_MS);

  for (const row of CATALOGUE) {
    const [name, sku, category, supplier, costCents, priceCents, reorderLevel, opening, history] = row;
    const product = new Product({
      owner,
      name,
      sku,
      category,
      supplier,
      costCents,
      priceCents,
      reorderLevel,
      createdAt: daysAgo(OPENED_DAYS_AGO),
    });

    const movements = [];
    for (const [days, type, delta, note] of [[OPENED_DAYS_AGO, 'opening', opening], ...history]) {
      product.quantity += delta;
      movements.push({
        owner,
        product: product._id,
        type,
        delta,
        balanceAfter: product.quantity,
        note,
        createdAt: daysAgo(days),
      });
    }
    await product.save();
    await Movement.insertMany(movements);
  }
  return { products: CATALOGUE.length };
}
