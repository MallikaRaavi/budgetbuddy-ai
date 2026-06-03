const express = require('express');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

router.get('/', (req, res) => {
  const db = getDb();
  const subs = db.prepare(`
    SELECT s.*, c.name as category_name, c.icon as category_icon, c.color as category_color
    FROM subscriptions s LEFT JOIN categories c ON s.category_id = c.id
    WHERE s.user_id = ? ORDER BY s.next_billing_date ASC
  `).all(req.userId);
  res.json(subs);
});

router.post('/', (req, res) => {
  const { name, amount, billing_cycle = 'monthly', next_billing_date, category_name } = req.body;
  if (!name || !amount || !next_billing_date)
    return res.status(400).json({ error: 'name, amount, next_billing_date required' });

  const db = getDb();
  const category = category_name ? db.prepare('SELECT id FROM categories WHERE name = ?').get(category_name) : null;

  const result = db.prepare(`
    INSERT INTO subscriptions (user_id, category_id, name, amount, billing_cycle, next_billing_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.userId, category ? category.id : null, name, amount, billing_cycle, next_billing_date);

  const sub = db.prepare(`
    SELECT s.*, c.name as category_name, c.icon as category_icon, c.color as category_color
    FROM subscriptions s LEFT JOIN categories c ON s.category_id = c.id WHERE s.id = ?
  `).get(result.lastInsertRowid);
  res.json(sub);
});

router.put('/:id', (req, res) => {
  const { name, amount, billing_cycle, next_billing_date, is_active, category_name } = req.body;
  const db = getDb();
  const sub = db.prepare('SELECT id FROM subscriptions WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!sub) return res.status(404).json({ error: 'Subscription not found' });

  const category = category_name ? db.prepare('SELECT id FROM categories WHERE name = ?').get(category_name) : null;
  db.prepare(`
    UPDATE subscriptions SET name=?, amount=?, billing_cycle=?, next_billing_date=?, is_active=?, category_id=? WHERE id=?
  `).run(name, amount, billing_cycle, next_billing_date, is_active ? 1 : 0, category ? category.id : null, req.params.id);

  const updated = db.prepare(`
    SELECT s.*, c.name as category_name, c.icon as category_icon, c.color as category_color
    FROM subscriptions s LEFT JOIN categories c ON s.category_id = c.id WHERE s.id = ?
  `).get(req.params.id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  const sub = db.prepare('SELECT id FROM subscriptions WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!sub) return res.status(404).json({ error: 'Subscription not found' });
  db.prepare('DELETE FROM subscriptions WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
