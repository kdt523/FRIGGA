import { z } from 'zod';

const MAX = 1_000_000_000;
const wholeNumber = (label) =>
  z
    .number(`${label} must be a number`)
    .int(`${label} must be a whole number`)
    .min(0, `${label} cannot be negative`)
    .max(MAX, `${label} is too large`);

const productFields = {
  name: z.string().trim().min(1, 'Enter a product name').max(120),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Enter a SKU')
    .max(40)
    .regex(/^[A-Z0-9._-]+$/, 'Use only letters, numbers, dots, dashes and underscores'),
  category: z.string().trim().min(1, 'Enter a category').max(60),
  supplier: z.string().trim().max(120),
  costCents: wholeNumber('Cost'),
  priceCents: wholeNumber('Price'),
  reorderLevel: wholeNumber('Reorder level'),
};

export const createProductSchema = z.object({
  ...productFields,
  supplier: productFields.supplier.default(''),
  openingQuantity: wholeNumber('Opening quantity').default(0),
});

// strictObject rejects `quantity`, so stock cannot be changed without a ledger entry.
export const updateProductSchema = z
  .strictObject(productFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

export const SORTS = {
  name: { name: 1, _id: 1 },
  '-updatedAt': { updatedAt: -1, _id: 1 },
  quantity: { quantity: 1, _id: 1 },
  '-quantity': { quantity: -1, _id: 1 },
};

const pagination = {
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
};

export const listProductsSchema = z.object({
  search: z.string().trim().max(120).default(''),
  category: z.string().trim().max(60).default(''),
  status: z.enum(['all', 'ok', 'low', 'out']).default('all'),
  sort: z.enum(Object.keys(SORTS)).default('name'),
  ...pagination,
});

export const listMovementsSchema = z.object(pagination);

const note = z.string().trim().max(200).default('');
const unitsMoved = wholeNumber('Quantity').min(1, 'Quantity must be at least 1');

export const createMovementSchema = z.discriminatedUnion('type', [
  z.object({ type: z.enum(['purchase', 'sale', 'damage']), quantity: unitsMoved, note }),
  // For a count, quantity is the number found on the shelf, so zero is valid.
  z.object({ type: z.literal('count'), quantity: wholeNumber('Quantity'), note }),
]);
