import { useState } from 'react';
import { Sparkles, SendHorizontal, Check, X, Loader2, Pencil } from 'lucide-react';
import api from '../../api/client';

const CATEGORIES = [
  'Food & Dining','Transport','Shopping','Entertainment','Health & Fitness',
  'Utilities','Housing','Education','Travel','Subscriptions','Groceries','Other'
];

const EXAMPLES = [
  'Coffee at Blue Tokai ₹180',
  'Uber to airport ₹650',
  'Netflix subscription 649 last Friday',
  'Groceries from DMart 2300',
  'Lunch with client ₹1450 yesterday',
];

export default function AIExpenseInput({ onExpenseAdded }) {
  const [input, setInput] = useState('');
  const [stage, setStage] = useState('idle'); // idle | parsing | confirm | saving | done
  const [parsed, setParsed] = useState(null);
  const [error, setError] = useState('');

  const handleParse = async () => {
    if (!input.trim()) return;
    setStage('parsing');
    setError('');
    try {
      const { data } = await api.post('/api/expenses/parse', { input: input.trim() });
      setParsed(data);
      setStage('confirm');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not parse. Try again.');
      setStage('idle');
    }
  };

  const handleConfirm = async () => {
    setStage('saving');
    try {
      const { data } = await api.post('/api/expenses', {
        raw_input: input,
        description: parsed.description,
        amount: parsed.amount,
        category_name: parsed.category,
        expense_date: parsed.expense_date,
        ai_confidence: parsed.confidence,
      });
      onExpenseAdded?.(data);
      setInput('');
      setParsed(null);
      setStage('done');
      setTimeout(() => setStage('idle'), 2000);
    } catch (err) {
      setError('Failed to save expense');
      setStage('confirm');
    }
  };

  const handleCancel = () => {
    setParsed(null);
    setStage('idle');
    setError('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && stage === 'idle') {
      e.preventDefault();
      handleParse();
    }
  };

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-lg bg-brand-500/10 border border-brand-500/20 flex items-center justify-center">
          <Sparkles className="w-3.5 h-3.5 text-brand-400" />
        </div>
        <span className="text-sm font-semibold text-gray-300">Log expense with AI</span>
      </div>

      {stage !== 'confirm' && stage !== 'saving' && (
        <>
          <div className="relative">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. 'Coffee at Blue Tokai ₹180' or 'Uber to airport 650'"
              className="input-field pr-12"
              disabled={stage === 'parsing' || stage === 'done'}
            />
            <button
              onClick={handleParse}
              disabled={!input.trim() || stage === 'parsing' || stage === 'done'}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-brand-500 hover:bg-brand-400 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all"
            >
              {stage === 'parsing' ? (
                <Loader2 className="w-4 h-4 text-gray-950 animate-spin" />
              ) : stage === 'done' ? (
                <Check className="w-4 h-4 text-gray-950" />
              ) : (
                <SendHorizontal className="w-4 h-4 text-gray-950" />
              )}
            </button>
          </div>

          {stage === 'done' && (
            <p className="text-brand-400 text-xs mt-2 flex items-center gap-1">
              <Check className="w-3 h-3" /> Expense saved successfully!
            </p>
          )}

          {error && (
            <p className="text-red-400 text-xs mt-2">{error}</p>
          )}

          <div className="flex flex-wrap gap-1.5 mt-3">
            {EXAMPLES.map(ex => (
              <button
                key={ex}
                onClick={() => setInput(ex)}
                className="text-xs px-2.5 py-1 rounded-lg bg-gray-800 text-gray-400 hover:text-gray-200 hover:bg-gray-700 transition-all"
              >
                {ex}
              </button>
            ))}
          </div>
        </>
      )}

      {(stage === 'confirm' || stage === 'saving') && parsed && (
        <div className="animate-in">
          <div className="bg-gray-800/60 rounded-xl p-4 space-y-3 mb-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500 uppercase tracking-wider">AI parsed this as</span>
              <span className={`badge text-xs ${
                parsed.confidence === 'high' ? 'bg-brand-500/10 text-brand-400' :
                parsed.confidence === 'medium' ? 'bg-yellow-500/10 text-yellow-400' :
                'bg-red-500/10 text-red-400'
              }`}>
                {parsed.confidence} confidence
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Description</label>
                <input
                  className="input-field text-sm py-2"
                  value={parsed.description}
                  onChange={e => setParsed(p => ({ ...p, description: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Amount</label>
                <input
                  type="number"
                  className="input-field text-sm py-2"
                  value={parsed.amount}
                  onChange={e => setParsed(p => ({ ...p, amount: parseFloat(e.target.value) }))}
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Category</label>
                <select
                  className="input-field text-sm py-2"
                  value={parsed.category}
                  onChange={e => setParsed(p => ({ ...p, category: e.target.value }))}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Date</label>
                <input
                  type="date"
                  className="input-field text-sm py-2"
                  value={parsed.expense_date}
                  onChange={e => setParsed(p => ({ ...p, expense_date: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleConfirm}
              disabled={stage === 'saving'}
              className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm"
            >
              {stage === 'saving' ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
              ) : (
                <><Check className="w-4 h-4" /> Confirm & Save</>
              )}
            </button>
            <button onClick={handleCancel} className="btn-secondary flex items-center gap-2 text-sm">
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
