import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', `No route for ${req.method} ${req.originalUrl}`));
}

/** Turns known library errors into AppErrors. Returns null for anything unexpected. */
function toAppError(error) {
  if (error instanceof AppError) return error;
  if (error.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'The request body is not valid JSON');
  }
  if (error.type === 'entity.too.large') {
    return new AppError(413, 'TOO_LARGE', 'The request body is too large');
  }
  if (error.code === 11000) {
    const isSku = 'sku' in (error.keyPattern ?? {});
    const message = isSku
      ? 'Another product already uses this SKU'
      : 'An account with this email already exists';
    return new AppError(409, 'DUPLICATE', message, { [isSku ? 'sku' : 'email']: message });
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const fields = Object.fromEntries(
      Object.entries(error.errors).map(([key, value]) => [key, value.message]),
    );
    return new AppError(400, 'VALIDATION_ERROR', 'Check the highlighted fields', fields);
  }
  return null;
}

// Express recognises error handlers by their four parameters.
export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }
  const known = toAppError(error);
  if (!known) console.error(error);
  const { status, code, message, fields } =
    known ?? new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  res.status(status).json({ error: { code, message, ...(fields && { fields }) } });
}
