import { useState, useEffect } from 'react';
import { Plus, RefreshCcw, Trash2, Pencil, Check, X, ToggleLeft, ToggleRight } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const currencySymbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', AUD: 'A$', CAD: 'C$', SGD: 'S$' };

const CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];
const CATEGORIES = [
  'Food & Dining','Transport','Shopping','Entertainment','Health & Fitness',
  'Utilities','Housing','Education','Travel','Subscriptions','Groceries','Other'
];

const EMPTY_FORM = {
  name: '', amount: '', billing_cycle: 'monthly',
  next_billing_date: new Date().toISOString().split('T')[0],
  category_name: 'Subscriptions',
};

export default function SubscriptionsPage() {
  const { user } = useAuth();
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const sym = currencySymbols[user?.currency] || '₹';

  const fetchSubs = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/subscriptions');
      setSubs(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchSubs(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.amount) return setError('Name and amount are required');
    setSaving(true);
    setError('');
    try {
      if (editId) {
        const { data } = await api.put(`/api/subscriptions/${editId}`, { ...form, is_active: true });
        setSubs(prev => prev.map(s => s.id === editId ? data : s));
      } else {
        const { data } = await api.post('/api/subscriptions', form);
        setSubs(prev => [data, ...prev]);
      }
      setForm(EMPTY_FORM);
      setShowForm(false);
      setEditId(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save');
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this subscription?')) return;
    try {
      await api.delete(`/api/subscriptions/${id}`);
      setSubs(prev => prev.filter(s => s.id !== id));
    } catch {}
  };

  const handleToggle = async (sub) => {
    try {
      const { data } = await api.put(`/api/subscriptions/${sub.id}`, {
        name: sub.name, amount: sub.amount, billing_cycle: sub.billing_cycle,
        next_billing_date: sub.next_billing_date,
        category_name: sub.category_name,
        is_active: !sub.is_active,
      });
      setSubs(prev => prev.map(s => s.id === sub.id ? data : s));
    } catch {}
  };

  const handleEdit = (sub) => {
    setForm({
      name: sub.name,
      amount: sub.amount,
      billing_cycle: sub.billing_cycle,
      next_billing_date: sub.next_billing_date,
      category_name: sub.category_name || 'Subscriptions',
    });
    setEditId(sub.id);
    setShowForm(true);
  };

  const activeSubs = subs.filter(s => s.is_active);
  const monthlyTotal = activeSubs
    .filter(s => s.billing_cycle === 'monthly')
    .reduce((sum, s) => sum + s.amount, 0);
  const yearlyTotal = activeSubs.reduce((sum, s) => {
    if (s.billing_cycle === 'weekly') return sum + s.amount * 52 / 12;
    if (s.billing_cycle === 'monthly') return sum + s.amount;
    if (s.billing_cycle === 'quarterly') return sum + s.amount / 3;
    if (s.billing_cycle === 'yearly') return sum + s.amount / 12;
    return sum;
  }, 0);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Subscriptions</h1>
          <p className="text-gray-500 text-sm mt-0.5">Track your recurring bills</p>
        </div>
        <button onClick={() => { setShowForm(!showForm); setEditId(null); setForm(EMPTY_FORM); }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add subscription
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="stat-card">
          <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center">
            <RefreshCcw className="w-5 h-5 text-purple-400" />
          </div>
          <div className="mt-2">
            <div className="text-xs text-gray-500">Active subscriptions</div>
            <div className="text-xl font-bold text-gray-100">{activeSubs.length}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="w-9 h-9 rounded-xl bg-brand-500/10 flex items-center justify-center">
            <span className="text-brand-400 font-mono text-sm font-bold">/mo</span>
          </div>
          <div className="mt-2">
            <div className="text-xs text-gray-500">Monthly cost</div>
            <div className="text-xl font-bold text-gray-100">{sym}{monthlyTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
          </div>
        </div>
        <div className="stat-card col-span-2 lg:col-span-1">
          <div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center">
            <span className="text-orange-400 font-mono text-sm font-bold">ann.</span>
          </div>
          <div className="mt-2">
            <div className="text-xs text-gray-500">Annual equivalent</div>
            <div className="text-xl font-bold text-gray-100">{sym}{(yearlyTotal * 12).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
          </div>
        </div>
      </div>

      {/* Add/Edit form */}
      {showForm && (
        <div className="card p-5 animate-in">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">{editId ? 'Edit subscription' : 'New subscription'}</h3>
          {error && <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-3 py-2 rounded-xl text-sm mb-3">{error}</div>}
          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Service name</label>
              <input className="input-field text-sm py-2.5" placeholder="Netflix, Spotify…" value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} required />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Amount</label>
              <input type="number" className="input-field text-sm py-2.5" placeholder="649" value={form.amount} onChange={e => setForm(p => ({...p, amount: e.target.value}))} required />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Billing cycle</label>
              <select className="input-field text-sm py-2.5" value={form.billing_cycle} onChange={e => setForm(p => ({...p, billing_cycle: e.target.value}))}>
                {CYCLES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Next billing date</label>
              <input type="date" className="input-field text-sm py-2.5" value={form.next_billing_date} onChange={e => setForm(p => ({...p, next_billing_date: e.target.value}))} required />
            </div>
            <div className="col-span-2">
              <label className="text-xs text-gray-500 mb-1 block">Category</label>
              <select className="input-field text-sm py-2.5" value={form.category_name} onChange={e => setForm(p => ({...p, category_name: e.target.value}))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="col-span-2 flex gap-2">
              <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
                <Check className="w-4 h-4" /> {editId ? 'Update' : 'Add subscription'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditId(null); }} className="btn-secondary text-sm">
                <X className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Subscription list */}
      <div className="card divide-y divide-gray-800/60">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-4">
              <div className="w-10 h-10 rounded-xl shimmer" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 rounded shimmer" />
                <div className="h-3 w-20 rounded shimmer" />
              </div>
              <div className="h-5 w-20 rounded shimmer" />
            </div>
          ))
        ) : subs.length > 0 ? (
          subs.map(sub => {
            const daysUntil = differenceInDays(new Date(sub.next_billing_date), new Date());
            const urgent = daysUntil <= 3 && sub.is_active;
            const soon = daysUntil <= 7 && daysUntil > 3 && sub.is_active;
            return (
              <div key={sub.id} className={`flex items-center gap-3 p-4 transition-colors ${!sub.is_active ? 'opacity-50' : 'hover:bg-gray-800/30'}`}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0" style={{ background: `${sub.category_color || '#AAB7B8'}22` }}>
                  {sub.category_icon || '📺'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-100">{sub.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-500 capitalize">{sub.billing_cycle}</span>
                    <span className="text-gray-700">·</span>
                    <span className={`text-xs ${urgent ? 'text-red-400' : soon ? 'text-yellow-400' : 'text-gray-500'}`}>
                      {daysUntil < 0 ? 'Overdue' : daysUntil === 0 ? 'Due today' : `Due ${format(new Date(sub.next_billing_date), 'MMM d')}`}
                    </span>
                    {(urgent || soon) && <span className={`w-1.5 h-1.5 rounded-full ${urgent ? 'bg-red-400' : 'bg-yellow-400'}`} />}
                  </div>
                </div>
                <div className="text-sm font-semibold font-mono text-gray-100 shrink-0">
                  {sym}{Number(sub.amount).toLocaleString('en-IN')}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => handleToggle(sub)} className="btn-ghost p-1.5 rounded-lg" title={sub.is_active ? 'Pause' : 'Activate'}>
                    {sub.is_active ? <ToggleRight className="w-4 h-4 text-brand-400" /> : <ToggleLeft className="w-4 h-4 text-gray-500" />}
                  </button>
                  <button onClick={() => handleEdit(sub)} className="btn-ghost p-1.5 rounded-lg">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(sub.id)} className="btn-ghost p-1.5 rounded-lg text-red-400 hover:text-red-300">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-gray-600">
            <div className="text-4xl mb-3">📺</div>
            <p className="text-sm">No subscriptions tracked yet</p>
            <button onClick={() => setShowForm(true)} className="mt-3 btn-primary text-sm py-2 px-4">Add your first subscription</button>
          </div>
        )}
      </div>
    </div>
  );
}
