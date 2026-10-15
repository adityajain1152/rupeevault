import React, { useState } from 'react';
import { GiftCard } from '../types';
import { X, CheckCircle2, AlertCircle, ShoppingBag } from 'lucide-react';

interface RedeemModalProps {
  giftCard: GiftCard;
  onClose: () => void;
  onSaveRedemption: (giftCardId: string, amount: number, note: string, location: string) => void;
}

export const RedeemModal: React.FC<RedeemModalProps> = ({ giftCard, onClose, onSaveRedemption }) => {
  const [amountStr, setAmountStr] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [location, setLocation] = useState<string>('Online Checkout');

  const amount = parseFloat(amountStr) || 0;
  const remainingAfter = giftCard.currentBalance - amount;
  const isInvalid = amount <= 0 || amount > giftCard.currentBalance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isInvalid) return;

    onSaveRedemption(
      giftCard.id,
      amount,
      note.trim() || `Redeemed at ${giftCard.brand}`,
      location.trim() || 'Online'
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl text-slate-100">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Record Gift Card Spend</h2>
              <p className="text-xs text-slate-400">{giftCard.brand} · Current Balance: ₹{giftCard.currentBalance.toLocaleString('en-IN')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          
          {/* Quick presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Redemption Amount (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-base">₹</span>
              <input
                type="number"
                step="any"
                min="1"
                max={giftCard.currentBalance}
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0"
                autoFocus
                className="w-full pl-8 pr-4 py-2.5 bg-slate-800/90 border border-slate-700 focus:border-emerald-500 focus:outline-none rounded-xl text-lg font-bold text-white placeholder-slate-500 transition-colors"
                required
              />
            </div>

            {/* Quick preset buttons */}
            <div className="flex items-center gap-1.5 mt-2">
              {[100, 250, 500, 1000].filter(p => p < giftCard.currentBalance).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmountStr(val.toString())}
                  className="px-2.5 py-1 text-xs rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-colors"
                >
                  ₹{val}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAmountStr(giftCard.currentBalance.toString())}
                className="px-2.5 py-1 text-xs rounded-md bg-emerald-950 text-emerald-400 border border-emerald-800/80 hover:bg-emerald-900 transition-colors ml-auto font-medium"
              >
                Full Balance (₹{giftCard.currentBalance})
              </button>
            </div>
          </div>

          {/* Balance calculation preview */}
          <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Current Vault Balance:</span>
              <span>₹{giftCard.currentBalance.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-rose-400">
              <span>Amount Deducted:</span>
              <span>- ₹{(amount || 0).toLocaleString('en-IN')}</span>
            </div>
            <div className="pt-1.5 border-t border-slate-700 flex justify-between font-bold text-slate-200">
              <span>Remaining Balance:</span>
              <span className={remainingAfter < 0 ? 'text-rose-500' : 'text-emerald-400'}>
                ₹{remainingAfter.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {remainingAfter < 0 && (
            <div className="flex items-center gap-2 p-2.5 bg-rose-950/60 border border-rose-800 text-rose-300 rounded-lg text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Spend cannot exceed available card balance of ₹{giftCard.currentBalance.toLocaleString('en-IN')}</span>
            </div>
          )}

          {/* Store / Location */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Store or Outlet Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Swiggy App, Croma Koramangala, Shoppers Stop..."
              className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 focus:border-emerald-500 focus:outline-none rounded-lg text-sm text-white placeholder-slate-500"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Purpose / Items Purchased (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Sunday dinner, Birthday gift, Electronics bill..."
              className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 focus:border-emerald-500 focus:outline-none rounded-lg text-sm text-white placeholder-slate-500"
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isInvalid}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm ${
                isInvalid
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirm Deduction</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
