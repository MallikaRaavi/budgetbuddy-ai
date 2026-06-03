const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'budgetbuddy.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      currency TEXT DEFAULT 'INR',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      is_default INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      category_id INTEGER,
      raw_input TEXT,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'INR',
      expense_date DATE NOT NULL,
      ai_confidence TEXT DEFAULT 'high',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      category_id INTEGER,
      name TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'INR',
      billing_cycle TEXT DEFAULT 'monthly',
      next_billing_date DATE NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );
  `);

  // Seed categories if empty
  const count = db.prepare('SELECT COUNT(*) as c FROM categories').get();
  if (count.c === 0) {
    const insert = db.prepare('INSERT INTO categories (name, icon, color) VALUES (?, ?, ?)');
    const seedCategories = [
      ['Food & Dining', '🍽️', '#FF6B6B'],
      ['Transport', '🚗', '#4ECDC4'],
      ['Shopping', '🛍️', '#45B7D1'],
      ['Entertainment', '🎬', '#96CEB4'],
      ['Health & Fitness', '💊', '#FFEAA7'],
      ['Utilities', '⚡', '#DDA0DD'],
      ['Housing', '🏠', '#98D8C8'],
      ['Education', '📚', '#F7DC6F'],
      ['Travel', '✈️', '#82E0AA'],
      ['Subscriptions', '📺', '#F1948A'],
      ['Groceries', '🛒', '#85C1E9'],
      ['Other', '💼', '#AAB7B8'],
    ];
    const insertMany = db.transaction((cats) => {
      for (const cat of cats) insert.run(...cat);
    });
    insertMany(seedCategories);
  }
}

module.exports = { getDb };
