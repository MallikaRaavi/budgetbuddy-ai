const express = require('express');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');
const { parseExpense } = require('../services/claude');

const router = express.Router();
router.use(authMiddleware);

// Parse natural language input via AI
router.post('/parse', async (req, res) => {
  const { input } = req.body;
  if (!input) return res.status(400).json({ error: 'Input text required' });
  try {
    const parsed = await parseExpense(input);
    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: 'Failed to parse expense', details: err.message });
  }
});

// Create expense (after user confirms parsed data)
router.post('/', (req, res) => {
  const { raw_input, description, amount, category_name, expense_date, ai_confidence } = req.body;
  if (!description || !amount || !expense_date)
    return res.status(400).json({ error: 'description, amount, expense_date required' });

  const db = getDb();
  const category = db.prepare('SELECT id FROM categories WHERE name = ?').get(category_name);
  const categoryId = category ? category.id : null;

  const result = db.prepare(`
    INSERT INTO expenses (user_id, category_id, raw_input, description, amount, expense_date, ai_confidence)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(req.userId, categoryId, raw_input || null, description, amount, expense_date, ai_confidence || 'high');

  const expense = db.prepare(`
    SELECT e.*, c.name as category_name, c.icon as category_icon, c.color as category_color
    FROM expenses e LEFT JOIN categories c ON e.category_id = c.id
    WHERE e.id = ?
  `).get(result.lastInsertRowid);

  res.json(expense);
});

// Get all expenses with optional filters
router.get('/', (req, res) => {
  const { month, year, category_id, limit = 50 } = req.query;
  const db = getDb();

  let query = `
    SELECT e.*, c.name as category_name, c.icon as category_icon, c.color as category_color
    FROM expenses e LEFT JOIN categories c ON e.category_id = c.id
    WHERE e.user_id = ?
  `;
  const params = [req.userId];

  if (month && year) {
    query += ` AND strftime('%m', e.expense_date) = ? AND strftime('%Y', e.expense_date) = ?`;
    params.push(String(month).padStart(2, '0'), String(year));
  }
  if (category_id) {
    query += ' AND e.category_id = ?';
    params.push(category_id);
  }

  query += ' ORDER BY e.expense_date DESC, e.created_at DESC LIMIT ?';
  params.push(Number(limit));

  const expenses = db.prepare(query).all(...params);
  res.json(expenses);
});

// Delete expense
router.delete('/:id', (req, res) => {
  const db = getDb();
  const expense = db.prepare('SELECT id FROM expenses WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  db.prepare('DELETE FROM expenses WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Update expense
router.put('/:id', (req, res) => {
  const { description, amount, category_name, expense_date } = req.body;
  const db = getDb();
  const expense = db.prepare('SELECT id FROM expenses WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!expense) return res.status(404).json({ error: 'Expense not found' });

  const category = category_name ? db.prepare('SELECT id FROM categories WHERE name = ?').get(category_name) : null;
  db.prepare(`
    UPDATE expenses SET description=?, amount=?, category_id=?, expense_date=? WHERE id=?
  `).run(description, amount, category ? category.id : null, expense_date, req.params.id);

  const updated = db.prepare(`
    SELECT e.*, c.name as category_name, c.icon as category_icon, c.color as category_color
    FROM expenses e LEFT JOIN categories c ON e.category_id = c.id WHERE e.id = ?
  `).get(req.params.id);
  res.json(updated);
});

module.exports = router;
