import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

/** Parses one part of the request and puts the clean result on `req.valid`. */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || 'form';
      fields[key] ??= issue.message;
    }
    throw new AppError(400, 'VALIDATION_ERROR', 'Check the highlighted fields', fields);
  }
  req.valid = { ...req.valid, [source]: result.data };
  next();
};

/** For router.param: a malformed id cannot match anything, so treat it as not found. */
export function requireProductId(_req, _res, next, id) {
  if (!mongoose.isObjectIdOrHexString(id)) throw AppError.notFound('Product');
  next();
}
