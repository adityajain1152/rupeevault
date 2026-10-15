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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl text-slate-100 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Record Credit Card Transaction</h2>
              <p className="text-xs text-slate-400">Track spends, reward accruals, and billing statement limit</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          
          {/* Card Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Select Credit Card
            </label>
            <select
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-sm text-white font-medium"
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
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Transaction Amount (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">₹</span>
              <input
                type="number"
                step="any"
                min="1"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0"
                autoFocus
                className="w-full pl-8 pr-4 py-2.5 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xl font-bold text-white placeholder-slate-500"
                required
              />
            </div>
          </div>

          {/* Merchant Presets */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Merchant / Store Name
            </label>
            <input
              type="text"
              value={merchant}
              onChange={(e) => handleMerchantSelect(e.target.value)}
              placeholder="e.g. Amazon India, Gyftr SmartBuy, Swiggy"
              className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white font-medium"
              required
            />

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {POPULAR_INDIAN_MERCHANTS.slice(0, 7).map((m) => (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => handleMerchantSelect(m.name, m.category)}
                  className={`px-2 py-0.5 text-[11px] rounded transition-colors ${
                    merchant.toUpperCase() === m.name
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 font-semibold'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700/60'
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
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SpendCategory)}
                className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Transaction Date & Time
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white"
                required
              />
            </div>
          </div>

          {/* Rewards calculation preview banner */}
          {selectedCard && currentAmount > 0 && (
            <div className="p-3 bg-sky-950/40 border border-sky-800/60 rounded-xl text-xs space-y-1">
              <div className="flex justify-between items-center text-sky-200">
                <span className="font-semibold">Estimated Rewards Accrued:</span>
                <span className="font-bold text-sm text-sky-400">
                  +{estimatedPoints} {selectedCard.rewardType === 'cashback' ? '₹ Cashback' : selectedCard.rewardType === 'miles' ? 'EDGE Miles' : 'Reward Points'}
                </span>
              </div>
              <p className="text-[11px] text-sky-300/70">
                Rate applied: {category === 'Gift Cards' && selectedCard.gyftrMultiplier ? selectedCard.gyftrMultiplier : `${selectedCard.baseRewardRatePercent}% base return`}
              </p>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bought festival gift voucher, Client dinner..."
              className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white placeholder-slate-500"
            />
          </div>

          {/* Footer buttons */}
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
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>Log Transaction</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
