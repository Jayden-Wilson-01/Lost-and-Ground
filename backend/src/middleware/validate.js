import { HttpError } from '../errors.js';

/** validate(schema, 'body' | 'query' | 'params') -> parsed data in req.valid[source] */
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    throw new HttpError(
      400,
      'Validation failed',
      result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    );
  }
  req.valid ??= {};
  req.valid[source] = result.data;
  next();
};
