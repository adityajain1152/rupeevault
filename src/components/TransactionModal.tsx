import React, { useState } from 'react';
import { CreditCard, SpendCategory, Transaction } from '../types';
import { getCategoryForMerchant } from '../utils/emailParser';
import { X, PlusCircle, Check, CreditCard as CardIcon } from 'lucide-react';

interface TransactionModalProps {
  creditCards: CreditCard[];
  defaultCardId?: string;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
}

const POPULAR_INDIAN_MERCHANTS: { name: string; category: SpendCategory }[] = [
  { name: 'AMAZON INDIA', category: 'E-Commerce' },
  { name: 'FLIPKART', category: 'E-Commerce' },
  { name: 'SWIGGY', category: 'Dining & Food' },
  { name: 'ZOMATO', category: 'Dining & Food' },
  { name: 'GYFTR SMARTBUY', category: 'Gift Cards' },
  { name: 'CROMA', category: 'Electronics' },
  { name: 'BLINKIT', category: 'Groceries' },
  { name: 'UBER INDIA', category: 'Travel' },
  { name: 'AIR VISTARA', category: 'Travel' },
  { name: 'STARBUCKS', category: 'Dining & Food' },
  { name: 'APPLE STORE INDIA', category: 'Electronics' },
  { name: 'HPCL FUEL', category: 'Fuel' },
];

const CATEGORIES: SpendCategory[] = [
  'E-Commerce',
  'Dining & Food',
  'Groceries',
  'Travel',
  'Electronics',
  'Utilities & Bills',
  'Gift Cards',
  'Fuel',
  'Entertainment',
  'Fashion',
  'Other'
];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  creditCards,
  defaultCardId,
  onClose,
  onSave,
}) => {
  const [cardId, setCardId] = useState(defaultCardId || creditCards[0]?.id || '');
  const [amountStr, setAmountStr] = useState('');
  const [merchant, setMerchant] = useState('AMAZON INDIA');
  const [category, setCategory] = useState<SpendCategory>('E-Commerce');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [notes, setNotes] = useState('');

  const selectedCard = creditCards.find(c => c.id === cardId) || creditCards[0];

  const handleMerchantSelect = (merchantName: string, cat?: SpendCategory) => {
    setMerchant(merchantName);
    if (cat) {
      setCategory(cat);
    } else {
      setCategory(getCategoryForMerchant(merchantName));
    }
  };

  const calculatePointsEarned = (amount: number, card: CreditCard, cat: SpendCategory, merch: string): number => {
    if (!amount || !card) return 0;
    // Gyftr multiplier
    if (cat === 'Gift Cards' || merch.toUpperCase().includes('GYFTR')) {
      if (card.cardName.includes('Infinia')) return Math.round((amount * 0.165) / card.rewardPointValueInInr);
      if (card.cardName.includes('Atlas')) return Math.round((amount * 0.05) / 2);
    }
    // Base rewards
    const rate = (card.baseRewardRatePercent || 2.0) / 100;
    const earnedVal = amount * rate;
    return Math.round(earnedVal / (card.rewardPointValueInInr || 1.0));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(amountStr);
    if (!amount || !selectedCard) return;

    const rewardPointsEarned = calculatePointsEarned(amount, selectedCard, category, merchant);

    const tx: Transaction = {
      id: `tx-${Date.now()}`,
      cardId: selectedCard.id,
      cardName: selectedCard.cardName,
      bank: selectedCard.bank,
      last4: selectedCard.last4,
      amount,
      merchant: merchant.trim() || 'General Spend',
      category,
      date: new Date(date).toISOString(),
      rewardPointsEarned,
      rewardType: selectedCard.rewardType,
      source: 'manual',
      notes: notes.trim() || undefined,
    };

    onSave(tx);
    onClose();
  };

  const currentAmount = parseFloat(amountStr) || 0;
  const estimatedPoints = selectedCard ? calculatePointsEarned(currentAmount, selectedCard, category, merchant) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-xl text-slate-900 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700">
              <PlusCircle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Record Credit Card Transaction</h2>
              <p className="text-[11px] text-slate-500">Track spends, reward accruals, and billing statement limit</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* Card Selector */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Select Credit Card
            </label>
            <select
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 font-medium cursor-pointer"
              required
            >
              {creditCards.map(c => (
                <option key={c.id} value={c.id}>
                  {c.bank} {c.cardName} (••{c.last4}) · Limit: ₹{c.creditLimit.toLocaleString('en-IN')}
                </option>
              ))}
            </select>
          </div>

          {/* Amount */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Transaction Amount (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-base">₹</span>
              <input
                type="number"
                step="any"
                min="1"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0"
                autoFocus
                className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-base font-bold text-slate-900 placeholder-slate-400 font-mono"
                required
              />
            </div>
          </div>

          {/* Merchant Presets */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Merchant / Store Name
            </label>
            <input
              type="text"
              value={merchant}
              onChange={(e) => handleMerchantSelect(e.target.value)}
              placeholder="e.g. Amazon India, Gyftr SmartBuy, Swiggy"
              className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900"
              required
            />

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {POPULAR_INDIAN_MERCHANTS.slice(0, 7).map((m) => (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => handleMerchantSelect(m.name, m.category)}
                  className={`px-2 py-0.5 text-[11px] rounded transition-colors cursor-pointer border ${
                    merchant.toUpperCase() === m.name
                      ? 'bg-slate-900 text-white font-semibold border-slate-900'
                      : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>

          {/* Category & Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SpendCategory)}
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 cursor-pointer"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Transaction Date & Time
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900"
                required
              />
            </div>
          </div>

          {/* Rewards calculation preview banner */}
          {selectedCard && currentAmount > 0 && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs space-y-0.5">
              <div className="flex justify-between items-center text-emerald-950">
                <span className="font-semibold">Estimated Rewards Accrued:</span>
                <span className="font-bold text-xs text-emerald-800 font-mono">
                  +{estimatedPoints} {selectedCard.rewardType === 'cashback' ? '₹ Cashback' : selectedCard.rewardType === 'miles' ? 'EDGE Miles' : 'Reward Points'}
                </span>
              </div>
              <p className="text-[10px] text-emerald-700">
                Rate applied: {category === 'Gift Cards' && selectedCard.gyftrMultiplier ? selectedCard.gyftrMultiplier : `${selectedCard.baseRewardRatePercent}% base return`}
              </p>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bought festival gift voucher, Client dinner..."
              className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 placeholder-slate-400"
            />
          </div>

          {/* Footer buttons */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Log Transaction</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
