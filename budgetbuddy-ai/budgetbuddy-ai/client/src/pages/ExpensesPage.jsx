import { useState, useEffect } from 'react';
import { Search, Filter, Plus } from 'lucide-react';
import { format } from 'date-fns';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import AIExpenseInput from '../components/ui/AIExpenseInput';
import ExpenseItem from '../components/ui/ExpenseItem';

const currencySymbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', AUD: 'A$', CAD: 'C$', SGD: 'S$' };

export default function ExpensesPage() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showInput, setShowInput] = useState(false);

  const sym = currencySymbols[user?.currency] || '₹';

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/expenses', {
        params: { month: selectedMonth, year: selectedYear, limit: 100 }
      });
      setExpenses(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchExpenses(); }, [selectedMonth, selectedYear]);

  const filtered = expenses.filter(e =>
    e.description.toLowerCase().includes(search.toLowerCase()) ||
    (e.category_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const total = filtered.reduce((sum, e) => sum + e.amount, 0);

  const handleDelete = (id) => setExpenses(prev => prev.filter(e => e.id !== id));
  const handleUpdate = (updated) => setExpenses(prev => prev.map(e => e.id === updated.id ? updated : e));
  const handleAdded = (expense) => { fetchExpenses(); setShowInput(false); };

  const months = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December'
  ];
  const years = Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Expenses</h1>
          <p className="text-gray-500 text-sm mt-0.5">{months[selectedMonth - 1]} {selectedYear}</p>
        </div>
        <button
          onClick={() => setShowInput(!showInput)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Log expense
        </button>
      </div>

      {showInput && (
        <div className="animate-in">
          <AIExpenseInput onExpenseAdded={handleAdded} />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            className="input-field pl-9 py-2.5 text-sm"
            placeholder="Search expenses…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field py-2.5 text-sm w-auto"
          value={selectedMonth}
          onChange={e => setSelectedMonth(Number(e.target.value))}
        >
          {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <select
          className="input-field py-2.5 text-sm w-auto"
          value={selectedYear}
          onChange={e => setSelectedYear(Number(e.target.value))}
        >
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* Summary bar */}
      <div className="card px-5 py-3 flex items-center justify-between">
        <span className="text-sm text-gray-400">{filtered.length} expense{filtered.length !== 1 ? 's' : ''}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Total:</span>
          <span className="text-lg font-bold text-gray-100 font-mono">{sym}{total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
        </div>
      </div>

      {/* List */}
      <div className="card divide-y divide-gray-800/60">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3">
              <div className="w-9 h-9 rounded-xl shimmer" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-40 rounded shimmer" />
                <div className="h-3 w-24 rounded shimmer" />
              </div>
              <div className="h-4 w-16 rounded shimmer" />
            </div>
          ))
        ) : filtered.length > 0 ? (
          filtered.map(e => (
            <ExpenseItem
              key={e.id}
              expense={e}
              currency={user?.currency}
              onDelete={handleDelete}
              onUpdate={handleUpdate}
            />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-gray-600">
            <div className="text-4xl mb-3">🧾</div>
            <p className="text-sm">{search ? 'No matching expenses' : 'No expenses this month'}</p>
            {!search && <button onClick={() => setShowInput(true)} className="mt-3 btn-primary text-sm py-2 px-4">Log your first expense</button>}
          </div>
        )}
      </div>
    </div>
  );
}
