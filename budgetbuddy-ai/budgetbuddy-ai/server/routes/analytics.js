const express = require('express');
const { getDb } = require('../db/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

router.get('/summary', (req, res) => {
  const { month, year } = req.query;
  const db = getDb();
  const m = String(month || new Date().getMonth() + 1).padStart(2, '0');
  const y = String(year || new Date().getFullYear());

  const totalSpend = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total FROM expenses
    WHERE user_id = ? AND strftime('%m', expense_date) = ? AND strftime('%Y', expense_date) = ?
  `).get(req.userId, m, y);

  const byCategory = db.prepare(`
    SELECT c.name as category, c.color, c.icon, COALESCE(SUM(e.amount), 0) as total, COUNT(*) as count
    FROM expenses e JOIN categories c ON e.category_id = c.id
    WHERE e.user_id = ? AND strftime('%m', e.expense_date) = ? AND strftime('%Y', e.expense_date) = ?
    GROUP BY c.id ORDER BY total DESC
  `).all(req.userId, m, y);

  const monthlyTrend = db.prepare(`
    SELECT strftime('%Y-%m', expense_date) as month, SUM(amount) as total, COUNT(*) as count
    FROM expenses WHERE user_id = ?
    AND expense_date >= date('now', '-6 months')
    GROUP BY strftime('%Y-%m', expense_date)
    ORDER BY month ASC
  `).all(req.userId);

  const activeSubs = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as monthly_total, COUNT(*) as count
    FROM subscriptions WHERE user_id = ? AND is_active = 1
    AND billing_cycle = 'monthly'
  `).get(req.userId);

  const upcomingSubs = db.prepare(`
    SELECT s.*, c.name as category_name, c.icon as category_icon, c.color as category_color
    FROM subscriptions s LEFT JOIN categories c ON s.category_id = c.id
    WHERE s.user_id = ? AND s.is_active = 1
    AND s.next_billing_date BETWEEN date('now') AND date('now', '+30 days')
    ORDER BY s.next_billing_date ASC LIMIT 5
  `).all(req.userId);

  const recentExpenses = db.prepare(`
    SELECT e.*, c.name as category_name, c.icon as category_icon, c.color as category_color
    FROM expenses e LEFT JOIN categories c ON e.category_id = c.id
    WHERE e.user_id = ?
    ORDER BY e.expense_date DESC, e.created_at DESC LIMIT 5
  `).all(req.userId);

  res.json({
    totalSpend: totalSpend.total,
    byCategory,
    monthlyTrend,
    subscriptions: activeSubs,
    upcomingSubs,
    recentExpenses,
    period: { month: m, year: y },
  });
});

router.get('/categories', (req, res) => {
  const db = getDb();
  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
  res.json(categories);
});

module.exports = router;
