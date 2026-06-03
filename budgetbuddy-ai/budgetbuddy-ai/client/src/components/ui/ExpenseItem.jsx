import { useState } from 'react';
import { Trash2, Pencil, Check, X } from 'lucide-react';
import { format } from 'date-fns';
import api from '../../api/client';

const CATEGORIES = [
  'Food & Dining','Transport','Shopping','Entertainment','Health & Fitness',
  'Utilities','Housing','Education','Travel','Subscriptions','Groceries','Other'
];

export default function ExpenseItem({ expense, onDelete, onUpdate, currency }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    description: expense.description,
    amount: expense.amount,
    category_name: expense.category_name || 'Other',
    expense_date: expense.expense_date,
  });
  const [saving, setSaving] = useState(false);

  const handleDelete = async () => {
    if (!confirm('Delete this expense?')) return;
    try {
      await api.delete(`/api/expenses/${expense.id}`);
      onDelete(expense.id);
    } catch {}
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put(`/api/expenses/${expense.id}`, form);
      onUpdate(data);
      setEditing(false);
    } catch {}
    setSaving(false);
  };

  const fmtDate = (d) => {
    try { return format(new Date(d), 'MMM d'); } catch { return d; }
  };

  const currencySymbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', AUD: 'A$', CAD: 'C$', SGD: 'S$' };
  const sym = currencySymbols[currency] || '₹';

  if (editing) {
    return (
      <div className="bg-gray-800/60 rounded-xl p-3 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <input className="input-field text-sm py-1.5" value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} />
          <input type="number" className="input-field text-sm py-1.5" value={form.amount} onChange={e => setForm(p => ({...p, amount: parseFloat(e.target.value)}))} />
          <select className="input-field text-sm py-1.5" value={form.category_name} onChange={e => setForm(p => ({...p, category_name: e.target.value}))}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="date" className="input-field text-sm py-1.5" value={form.expense_date} onChange={e => setForm(p => ({...p, expense_date: e.target.value}))} />
        </div>
        <div className="flex gap-2">
          <button onClick={handleSave} disabled={saving} className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1">
            <Check className="w-3 h-3" /> Save
          </button>
          <button onClick={() => setEditing(false)} className="btn-ghost text-xs py-1.5 px-3">
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 py-3 px-3 rounded-xl hover:bg-gray-800/40 transition-colors group">
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
        style={{ background: `${expense.category_color || '#AAB7B8'}22` }}
      >
        {expense.category_icon || '💼'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-gray-100 truncate">{expense.description}</div>
        <div className="text-xs text-gray-500">{expense.category_name || 'Uncategorized'} · {fmtDate(expense.expense_date)}</div>
      </div>
      <div className="text-sm font-semibold text-gray-100 font-mono shrink-0">
        {sym}{Number(expense.amount).toLocaleString('en-IN')}
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => setEditing(true)} className="btn-ghost p-1.5 rounded-lg">
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button onClick={handleDelete} className="btn-ghost p-1.5 rounded-lg text-red-400 hover:text-red-300">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
