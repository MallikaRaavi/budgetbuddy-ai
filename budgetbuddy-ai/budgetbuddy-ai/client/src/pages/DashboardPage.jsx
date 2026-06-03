import { useState, useEffect } from 'react';
import { TrendingUp, Wallet, CreditCard, Calendar, ArrowUpRight } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format } from 'date-fns';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import AIExpenseInput from '../components/ui/AIExpenseInput';
import ExpenseItem from '../components/ui/ExpenseItem';

const currencySymbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', AUD: 'A$', CAD: 'C$', SGD: 'S$' };

const CustomTooltip = ({ active, payload, label, sym }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-sm">
      <p className="text-gray-400 mb-1">{label}</p>
      <p className="font-semibold text-gray-100">{sym}{Number(payload[0].value).toLocaleString()}</p>
    </div>
  );
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const now = new Date();
  const sym = currencySymbols[user?.currency] || '₹';

  const fetchSummary = async () => {
    try {
      const { data } = await api.get('/api/analytics/summary', {
        params: { month: now.getMonth() + 1, year: now.getFullYear() }
      });
      setSummary(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchSummary(); }, []);

  const handleExpenseAdded = (expense) => {
    fetchSummary();
  };

  const trendData = summary?.monthlyTrend?.map(t => ({
    month: t.month.slice(0, 7),
    total: t.total,
  })) || [];

  if (loading) {
    return (
      <div className="p-8 space-y-4">
        {[1,2,3].map(i => <div key={i} className="h-32 rounded-2xl shimmer" />)}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">
            Good {now.getHours() < 12 ? 'morning' : now.getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-500 mt-0.5">{format(now, 'EEEE, MMMM d, yyyy')}</p>
        </div>
      </div>

      {/* AI Input */}
      <AIExpenseInput onExpenseAdded={handleExpenseAdded} />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Wallet className="w-5 h-5" />}
          label={`${format(now, 'MMMM')} spend`}
          value={`${sym}${Number(summary?.totalSpend || 0).toLocaleString('en-IN')}`}
          iconColor="text-brand-400 bg-brand-500/10"
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5" />}
          label="Categories"
          value={summary?.byCategory?.length || 0}
          iconColor="text-blue-400 bg-blue-500/10"
        />
        <StatCard
          icon={<CreditCard className="w-5 h-5" />}
          label="Monthly subs"
          value={`${sym}${Number(summary?.subscriptions?.monthly_total || 0).toLocaleString('en-IN')}`}
          iconColor="text-purple-400 bg-purple-500/10"
        />
        <StatCard
          icon={<Calendar className="w-5 h-5" />}
          label="Upcoming bills"
          value={summary?.upcomingSubs?.length || 0}
          iconColor="text-orange-400 bg-orange-500/10"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Category breakdown */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Spend by category</h3>
          {summary?.byCategory?.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={summary.byCategory}
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={80}
                    dataKey="total"
                    paddingAngle={2}
                  >
                    {summary.byCategory.map((entry, i) => (
                      <Cell key={i} fill={entry.color || '#4ade80'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${sym}${Number(v).toLocaleString()}`} contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {summary.byCategory.slice(0, 4).map((cat, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: cat.color }} />
                    <span className="text-gray-400 flex-1 truncate">{cat.category}</span>
                    <span className="font-mono text-gray-300">{sym}{Number(cat.total).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-600 text-sm">No data this month</div>
          )}
        </div>

        {/* Monthly trend */}
        <div className="card p-5 lg:col-span-3">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">6-month trend</h3>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={trendData} barSize={24}>
                <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${sym}${v >= 1000 ? (v/1000).toFixed(1)+'k' : v}`} />
                <Tooltip content={<CustomTooltip sym={sym} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="total" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-600 text-sm">No trend data yet</div>
          )}
        </div>
      </div>

      {/* Recent + Upcoming row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent expenses */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-300">Recent expenses</h3>
            <a href="/expenses" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors">
              View all <ArrowUpRight className="w-3 h-3" />
            </a>
          </div>
          {summary?.recentExpenses?.length > 0 ? (
            <div className="divide-y divide-gray-800/60">
              {summary.recentExpenses.map(e => (
                <ExpenseItem
                  key={e.id}
                  expense={e}
                  currency={user?.currency}
                  onDelete={() => fetchSummary()}
                  onUpdate={() => fetchSummary()}
                />
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-32 text-gray-600 text-sm">No expenses yet. Log one above!</div>
          )}
        </div>

        {/* Upcoming subscriptions */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-300">Upcoming renewals</h3>
            <a href="/subscriptions" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors">
              Manage <ArrowUpRight className="w-3 h-3" />
            </a>
          </div>
          {summary?.upcomingSubs?.length > 0 ? (
            <div className="space-y-2">
              {summary.upcomingSubs.map(sub => (
                <div key={sub.id} className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-gray-800/40 transition-colors">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg" style={{ background: `${sub.category_color || '#AAB7B8'}22` }}>
                    {sub.category_icon || '📺'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-100 truncate">{sub.name}</div>
                    <div className="text-xs text-gray-500">Due {format(new Date(sub.next_billing_date), 'MMM d')}</div>
                  </div>
                  <span className="text-sm font-semibold font-mono text-gray-100">{sym}{Number(sub.amount).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-32 text-gray-600 text-sm">No upcoming renewals in 30 days</div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, iconColor }) {
  return (
    <div className="stat-card">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconColor}`}>
        {icon}
      </div>
      <div className="mt-2">
        <div className="text-xs text-gray-500">{label}</div>
        <div className="text-xl font-bold text-gray-100 mt-0.5">{value}</div>
      </div>
    </div>
  );
}
