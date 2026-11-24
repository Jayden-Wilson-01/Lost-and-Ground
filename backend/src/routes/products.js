import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { HttpError } from '../errors.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get(
  '/',
  validate(z.object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  }), 'query'),
  async (req, res) => {
    const { limit, offset } = req.valid.query;
    const { rows } = await query('SELECT * FROM products ORDER BY product_id LIMIT $1 OFFSET $2', [limit, offset]);
    res.json(rows);
  },
);

router.get('/:id', validate(z.object({ id: z.coerce.number().int().positive() }), 'params'), async (req, res) => {
  const { rows } = await query('SELECT * FROM products WHERE product_id = $1', [req.valid.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Product not found');
  res.json(rows[0]);
});

// will need updated to include the ability for an admin user to edit products

export default router;