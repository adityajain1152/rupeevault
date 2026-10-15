import React, { useState } from 'react';
import { CreditCard } from '../types';
import { X, CheckCircle2, RotateCcw, Calendar, AlertCircle } from 'lucide-react';

interface EditBillModalProps {
  card: CreditCard;
  isOpen: boolean;
  onClose: () => void;
  onSave: (cardId: string, statementDue: number, minimumDue: number, currentSpend: number, billingDay: number, dueDay: number) => void;
  onUndoPayment?: (cardId: string) => void;
}

export const EditBillModal: React.FC<EditBillModalProps> = ({
  card,
  isOpen,
  onClose,
  onSave,
  onUndoPayment,
}) => {
  const [statementDue, setStatementDue] = useState(card.statementDueAmount?.toString() || '0');
  const [minimumDue, setMinimumDue] = useState(card.minimumDue?.toString() || '0');
  const [currentSpend, setCurrentSpend] = useState(card.currentSpend?.toString() || '0');
  const [billingDay, setBillingDay] = useState(card.billingDay?.toString() || '15');
  const [dueDay, setDueDay] = useState(card.dueDay?.toString() || '5');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sDue = Math.max(0, parseFloat(statementDue) || 0);
    const mDue = Math.max(0, parseFloat(minimumDue) || 0);
    const spend = Math.max(0, parseFloat(currentSpend) || 0);
    const bDay = Math.min(31, Math.max(1, parseInt(billingDay, 10) || 15));
    const dDay = Math.min(31, Math.max(1, parseInt(dueDay, 10) || 5));

    onSave(card.id, sDue, mDue, spend, bDay, dDay);
    onClose();
  };

  const handleSetCurrentAsBill = () => {
    const spend = parseFloat(currentSpend) || 0;
    setStatementDue(spend.toString());
    setMinimumDue((spend * 0.05).toFixed(0)); // Standard 5% min due
  };

  const handleClearDues = () => {
    setStatementDue('0');
    setMinimumDue('0');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Edit Statement & Bill Dues</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-950 text-sky-400 border border-sky-800">
                {card.bank.replace(' Bank', '')} ••{card.last4}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Update bill amounts, cycle spend, or revert accidental "Pay Bill"
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {card.lastBillPayment && (
            <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-800/60 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-semibold text-amber-400 block">Recent Payment Recorded</span>
                <span className="font-bold text-amber-200 text-xs">
                  ₹{card.lastBillPayment.amount.toLocaleString('en-IN')} paid on {new Date(card.lastBillPayment.paidAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </span>
              </div>
              {onUndoPayment && (
                <button
                  type="button"
                  onClick={() => {
                    onUndoPayment(card.id);
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restore Bill</span>
                </button>
              )}
            </div>
          )}

          {/* Statement Due Amount */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-200">
                Statement Due Amount (₹)
              </label>
              <button
                type="button"
                onClick={handleSetCurrentAsBill}
                className="text-[10px] text-sky-400 hover:text-sky-300 font-medium"
              >
                Set to current spend
              </button>
            </div>
            <input
              type="number"
              step="any"
              min="0"
              value={statementDue}
              onChange={(e) => setStatementDue(e.target.value)}
              placeholder="0"
              className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-amber-500 focus:outline-none rounded-xl text-base font-bold text-amber-300"
              required
            />
          </div>

          {/* Minimum Due & Current Spend */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-300">
                Minimum Amount Due (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={minimumDue}
                onChange={(e) => setMinimumDue(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs font-semibold text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-300">
                Cycle Spend (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={currentSpend}
                onChange={(e) => setCurrentSpend(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs font-semibold text-white"
              />
            </div>
          </div>

          {/* Statement Date & Payment Due Date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-medium text-slate-400">
                Statement Date (Day)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={billingDay}
                onChange={(e) => setBillingDay(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white"
              />
              <span className="text-[10px] text-slate-500">e.g. 15th of month</span>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-slate-400">
                Payment Due Date (Day)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-amber-400 font-semibold"
              />
              <span className="text-[10px] text-slate-500">e.g. 5th of next month</span>
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleClearDues}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition-colors"
            >
              Clear Bill (₹0)
            </button>
            <button
              type="button"
              onClick={() => setCurrentSpend('0')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition-colors"
            >
              Reset Spend (₹0)
            </button>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold transition-all shadow-md shadow-sky-950/40"
            >
              Save Statement Bill
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
