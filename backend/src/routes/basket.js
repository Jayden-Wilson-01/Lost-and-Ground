import { Router } from 'express';
import { z } from 'zod';
import { withTransaction } from '../db.js';
import { HttpError } from '../errors.js';
import { currentUser } from '../middleware/currentUser.js';
import { validate } from '../middleware/validate.js';

// js isnt the best with money, so we store prices in pence and convert to pounds to prevent floating point errors
const toPence = (value) => Math.round(Number(value) * 100);
const fromPence = (pence) => (pence / 100).toFixed(2);

const router = Router();
router.use(currentUser); // TODO: swap for a real login check when the user system returns

const qty = z.number().int().min(1).max(99);
const itemId = z.object({ itemId: z.coerce.number().int().positive() });

/*
  Returns the user's active basket id, creating one if needed.
  Locking the user's row serialises concurrent requests, so a user can never
  end up with two active baskets
 */
async function getActiveBasketId(c, userId) {
  await c.query('SELECT 1 FROM users WHERE user_id = $1 FOR UPDATE', [userId]);
  const found = await c.query(`SELECT basket_id FROM baskets WHERE user_id = $1 AND status = 'active'`, [userId]);
  if (found.rowCount) return found.rows[0].basket_id;
  const created = await c.query('INSERT INTO baskets (user_id) VALUES ($1) RETURNING basket_id', [userId]);
  return created.rows[0].basket_id;
}

async function loadBasket(c, basketId) {
  const { rows } = await c.query(
    `SELECT bi.basket_item_id, bi.product_id, bi.quantity, p.name, p.price, p.stock, p.image_url
     FROM basket_items bi JOIN products p ON p.product_id = bi.product_id
     WHERE bi.basket_id = $1 ORDER BY bi.basket_item_id`,
    [basketId],
  );
  const items = rows.map((r) => ({ ...r, line_total: fromPence(toPence(r.price) * r.quantity) }));
  const subtotal = items.reduce((sum, r) => sum + toPence(r.price) * r.quantity, 0);
  return { basket_id: basketId, items, subtotal: fromPence(subtotal) };
}

router.get('/', async (req, res) => {
  res.json(await withTransaction(async (c) => loadBasket(c, await getActiveBasketId(c, req.user.id))));
});

router.post('/items', validate(z.object({ product_id: z.number().int().positive(), quantity: qty })), async (req, res) => {
  const { product_id, quantity } = req.valid.body;
  const basket = await withTransaction(async (c) => {
    const basketId = await getActiveBasketId(c, req.user.id);
    const product = await c.query('SELECT stock FROM products WHERE product_id = $1', [product_id]);
    if (!product.rowCount) throw new HttpError(404, 'Product not found');

    const existing = await c.query(
      'SELECT basket_item_id, quantity FROM basket_items WHERE basket_id = $1 AND product_id = $2',
      [basketId, product_id],
    );
    const newQty = (existing.rows[0]?.quantity ?? 0) + quantity;
    if (newQty > product.rows[0].stock) throw new HttpError(409, `Only ${product.rows[0].stock} in stock`);

    if (existing.rowCount) {
      await c.query('UPDATE basket_items SET quantity = $1 WHERE basket_item_id = $2', [newQty, existing.rows[0].basket_item_id]);
    } else {
      await c.query('INSERT INTO basket_items (basket_id, product_id, quantity) VALUES ($1, $2, $3)', [basketId, product_id, newQty]);
    }
    return loadBasket(c, basketId);
  });
  res.status(201).json(basket);
});

router.patch('/items/:itemId', validate(itemId, 'params'), validate(z.object({ quantity: qty })), async (req, res) => {
  const basket = await withTransaction(async (c) => {
    const basketId = await getActiveBasketId(c, req.user.id);
    const item = await c.query(
      `SELECT p.stock FROM basket_items bi JOIN products p USING (product_id)
       WHERE bi.basket_item_id = $1 AND bi.basket_id = $2`,
      [req.valid.params.itemId, basketId],
    );
    if (!item.rowCount) throw new HttpError(404, 'Basket item not found');
    if (req.valid.body.quantity > item.rows[0].stock) throw new HttpError(409, `Only ${item.rows[0].stock} in stock`);
    await c.query('UPDATE basket_items SET quantity = $1 WHERE basket_item_id = $2', [req.valid.body.quantity, req.valid.params.itemId]);
    return loadBasket(c, basketId);
  });
  res.json(basket);
});

router.delete('/items/:itemId', validate(itemId, 'params'), async (req, res) => {
  const basket = await withTransaction(async (c) => {
    const basketId = await getActiveBasketId(c, req.user.id);
    const del = await c.query('DELETE FROM basket_items WHERE basket_item_id = $1 AND basket_id = $2', [req.valid.params.itemId, basketId]);
    if (!del.rowCount) throw new HttpError(404, 'Basket item not found');
    return loadBasket(c, basketId);
  });
  res.json(basket);
});

export default router;