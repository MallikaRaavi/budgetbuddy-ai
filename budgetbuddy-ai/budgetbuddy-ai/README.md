# 💰 BudgetBuddy AI

An AI-powered expense and subscription tracker. Log spending in natural language, auto-categorize with Claude AI, and visualize your finances on an interactive dashboard.

## ✨ Features

- **AI Expense Parsing** — Type "coffee at Blue Tokai ₹180" and Claude extracts the amount, merchant, category & date automatically
- **Interactive Dashboard** — Monthly spend overview, category pie chart, 6-month bar chart trend
- **Expense Management** — Log, edit, delete, and filter expenses by month/category
- **Subscription Tracker** — Track recurring bills with upcoming renewal alerts
- **Secure Auth** — JWT-based login/register with bcrypt password hashing

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Charts | Recharts |
| Backend | Node.js + Express |
| Database | SQLite (via better-sqlite3) |
| AI | Anthropic Claude API |
| Auth | JWT + bcryptjs |

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com)

### 1. Clone & install

```bash
git clone https://github.com/YOUR_USERNAME/budgetbuddy-ai.git
cd budgetbuddy-ai
npm run install:all
```

### 2. Configure the server

```bash
cd server
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
```

Your `server/.env` should look like:
```
ANTHROPIC_API_KEY=sk-ant-...
JWT_SECRET=your-random-secret-string
PORT=3001
CLIENT_URL=http://localhost:5173
```

### 3. Run in development

```bash
# From the project root
npm run dev
```

This starts both the API server (port 3001) and the React app (port 5173).

Open [http://localhost:5173](http://localhost:5173) — register an account and start tracking!

## 📁 Project Structure

```
budgetbuddy-ai/
├── client/                  # Vite + React frontend
│   └── src/
│       ├── pages/           # Dashboard, Expenses, Subscriptions, Login, Register
│       ├── components/
│       │   ├── ui/          # AIExpenseInput, ExpenseItem
│       │   └── layout/      # Sidebar Layout
│       ├── context/         # AuthContext (JWT state)
│       └── api/             # Axios client
├── server/                  # Express API
│   ├── routes/              # auth, expenses, subscriptions, analytics
│   ├── services/            # claude.js (AI parsing)
│   ├── middleware/          # JWT auth
│   ├── db/                  # SQLite schema + seeding
│   └── index.js
└── package.json             # Root scripts (concurrently)
```

## 🗄 Database Schema

- **users** — id, name, email, password_hash, currency
- **categories** — id, name, icon, color (12 seeded defaults)
- **expenses** — id, user_id, category_id, raw_input, description, amount, expense_date, ai_confidence
- **subscriptions** — id, user_id, category_id, name, amount, billing_cycle, next_billing_date, is_active

## 🌐 Deploying to GitHub Pages + Render

### Backend (Render)
1. Push to GitHub
2. Create a new **Web Service** on [Render](https://render.com)
3. Root directory: `server`, Build command: `npm install`, Start command: `npm start`
4. Add environment variables: `ANTHROPIC_API_KEY`, `JWT_SECRET`, `CLIENT_URL`

### Frontend (GitHub Pages)
1. Update `client/vite.config.js` — add `base: '/budgetbuddy-ai/'`
2. Add to `client/src/api/client.js` — set `VITE_API_URL` to your Render URL
3. Build: `cd client && npm run build`
4. Push the `dist/` folder to `gh-pages` branch (or use the `gh-pages` npm package)

```bash
cd client
npm install -D gh-pages
npm run build
npx gh-pages -d dist
```

## 🔑 Environment Variables

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Your Claude API key from console.anthropic.com |
| `JWT_SECRET` | Random secret string for signing tokens |
| `PORT` | Server port (default: 3001) |
| `CLIENT_URL` | Frontend origin for CORS |

## 📝 License

MIT
