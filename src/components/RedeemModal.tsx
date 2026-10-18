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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden shadow-xl text-slate-900">
        
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Record Gift Card Spend</h2>
              <p className="text-[11px] text-slate-500">{giftCard.brand} · Current Balance: ₹{giftCard.currentBalance.toLocaleString('en-IN')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          
          {/* Quick presets */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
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
                className="w-full pl-8 pr-4 py-2.5 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-xl text-lg font-bold text-slate-900 placeholder-slate-400 font-mono shadow-xs"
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
                  className="px-2.5 py-1 text-xs rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors shadow-xs cursor-pointer"
                >
                  ₹{val}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAmountStr(giftCard.currentBalance.toString())}
                className="px-2.5 py-1 text-xs rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors ml-auto font-semibold cursor-pointer"
              >
                Full Balance (₹{giftCard.currentBalance.toLocaleString('en-IN')})
              </button>
            </div>
          </div>

          {/* Balance calculation preview */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Current Vault Balance:</span>
              <span className="font-mono tabular-nums">₹{giftCard.currentBalance.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-rose-600">
              <span>Amount Deducted:</span>
              <span className="font-mono tabular-nums font-semibold">- ₹{(amount || 0).toLocaleString('en-IN')}</span>
            </div>
            <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-900">
              <span>Remaining Balance:</span>
              <span className={`font-mono tabular-nums ${remainingAfter < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                ₹{remainingAfter.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {remainingAfter < 0 && (
            <div className="flex items-center gap-2 p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>Spend cannot exceed available card balance of ₹{giftCard.currentBalance.toLocaleString('en-IN')}</span>
            </div>
          )}

          {/* Store / Location */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Store or Outlet Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Swiggy App, Croma Koramangala, Shoppers Stop..."
              className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 placeholder-slate-400 shadow-xs"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Purpose / Items Purchased (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Sunday dinner, Birthday gift, Electronics bill..."
              className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 placeholder-slate-400 shadow-xs"
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors cursor-pointer shadow-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isInvalid}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer ${
                isInvalid
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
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
