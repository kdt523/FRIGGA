import { Router } from 'express';
import * as controller from '../controllers/productController.js';
import { requireProductId, validate } from '../middleware/validate.js';
import {
  createMovementSchema,
  createProductSchema,
  listMovementsSchema,
  listProductsSchema,
  updateProductSchema,
} from '../validators/products.js';

export const productRoutes = Router();

productRoutes.param('id', requireProductId);

productRoutes
  .route('/')
  .get(validate(listProductsSchema, 'query'), controller.list)
  .post(validate(createProductSchema), controller.create);

productRoutes
  .route('/:id')
  .get(controller.get)
  .patch(validate(updateProductSchema), controller.update)
  .delete(controller.archive);

productRoutes
  .route('/:id/movements')
  .get(validate(listMovementsSchema, 'query'), controller.listProductMovements)
  .post(validate(createMovementSchema), controller.createMovement);
