import * as productService from '../services/productService.js';
import { listMovements, recordMovement } from '../services/stockService.js';

// Express 5 forwards rejected promises to the error handler, so no try/catch is needed here.

export async function list(req, res) {
  res.json(await productService.listProducts(req.userId, req.valid.query));
}

export async function create(req, res) {
  const product = await productService.createProduct(req.userId, req.valid.body);
  res.status(201).json({ product });
}

export async function get(req, res) {
  res.json({ product: await productService.getProduct(req.userId, req.params.id) });
}

export async function update(req, res) {
  const product = await productService.updateProduct(req.userId, req.params.id, req.valid.body);
  res.json({ product });
}

export async function archive(req, res) {
  await productService.archiveProduct(req.userId, req.params.id);
  res.status(204).end();
}

export async function listProductMovements(req, res) {
  const product = await productService.getProduct(req.userId, req.params.id);
  res.json(await listMovements({ owner: req.userId, product: product._id }, req.valid.query));
}

export async function createMovement(req, res) {
  res.status(201).json(await recordMovement(req.userId, req.params.id, req.valid.body));
}
