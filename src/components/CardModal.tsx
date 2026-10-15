import React, { useState } from 'react';
import { CreditCard, BankName, CardNetwork } from '../types';
import { X, CreditCard as CardIcon, Check } from 'lucide-react';

interface CardModalProps {
  cardToEdit?: CreditCard | null;
  onClose: () => void;
  onSave: (card: CreditCard) => void;
}

const INDIAN_BANKS: BankName[] = [
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'SBI Card',
  'American Express',
  'OneCard',
  'IDFC FIRST Bank',
  'Kotak Mahindra',
  'Tata Neu / HDFC',
  'Standard Chartered',
  'Other'
];

const NETWORKS: CardNetwork[] = ['Visa', 'Mastercard', 'RuPay', 'Amex', 'Diners Club'];

export const CardModal: React.FC<CardModalProps> = ({ cardToEdit, onClose, onSave }) => {
  const [bank, setBank] = useState<BankName>(cardToEdit?.bank || 'HDFC Bank');
  const [cardName, setCardName] = useState(cardToEdit?.cardName || 'Regalia Gold');
  const [network, setNetwork] = useState<CardNetwork>(cardToEdit?.network || 'Visa');
  const [last4, setLast4] = useState(cardToEdit?.last4 || '4092');
  const [creditLimit, setCreditLimit] = useState(cardToEdit?.creditLimit?.toString() || '400000');
  const [currentSpend, setCurrentSpend] = useState(cardToEdit?.currentSpend?.toString() || '0');
  const [billingDay, setBillingDay] = useState(cardToEdit?.billingDay?.toString() || '15');
  const [dueDay, setDueDay] = useState(cardToEdit?.dueDay?.toString() || '5');
  const [statementDueAmount, setStatementDueAmount] = useState(cardToEdit?.statementDueAmount?.toString() || '0');
  const [minimumDue, setMinimumDue] = useState(cardToEdit?.minimumDue?.toString() || '0');
  const [rewardType, setRewardType] = useState<'points' | 'cashback' | 'miles'>(cardToEdit?.rewardType || 'points');
  const [rewardPointsBalance, setRewardPointsBalance] = useState(cardToEdit?.rewardPointsBalance?.toString() || '0');
  const [baseRewardRatePercent, setBaseRewardRatePercent] = useState(cardToEdit?.baseRewardRatePercent?.toString() || '3.3');
  const [gyftrMultiplier, setGyftrMultiplier] = useState(cardToEdit?.gyftrMultiplier || '5X via Gyftr');
  const [themeColor, setThemeColor] = useState<CreditCard['themeColor']>(cardToEdit?.themeColor || 'black');
  const [notes, setNotes] = useState(cardToEdit?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName.trim() || !last4.trim()) return;

    const limit = parseFloat(creditLimit) || 100000;
    const spend = parseFloat(currentSpend) || 0;
    const billDay = parseInt(billingDay, 10) || 15;
    const pDueDay = parseInt(dueDay, 10) || 5;

    const cardData: CreditCard = {
      id: cardToEdit?.id || `card-${Date.now()}`,
      bank,
      cardName: cardName.trim(),
      network,
      last4: last4.trim(),
      creditLimit: limit,
      currentSpend: spend,
      billingDay: billDay,
      dueDay: pDueDay,
      statementDueAmount: parseFloat(statementDueAmount) || 0,
      minimumDue: parseFloat(minimumDue) || 0,
      rewardType,
      rewardPointsBalance: parseFloat(rewardPointsBalance) || 0,
      rewardPointValueInInr: rewardType === 'miles' ? 2.0 : rewardType === 'cashback' ? 1.0 : bank === 'HDFC Bank' ? 1.0 : 0.40,
      baseRewardRatePercent: parseFloat(baseRewardRatePercent) || 2.0,
      gyftrMultiplier: gyftrMultiplier.trim() || undefined,
      themeColor,
      milestones: cardToEdit?.milestones || [
        {
          id: `m-${Date.now()}`,
          targetAmount: limit >= 500000 ? 400000 : 200000,
          rewardDesc: 'Milestone Bonus & Annual Fee Waiver',
          currentSpend: spend,
          period: 'annual',
          unlocked: false,
        }
      ],
      notes: notes.trim() || undefined,
    };

    onSave(cardData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl text-slate-100 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400">
              <CardIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {cardToEdit ? 'Edit Credit Card' : 'Add Credit Card'}
              </h2>
              <p className="text-xs text-slate-400">Configure Indian bank limits, billing cycle, and reward rates</p>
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
          
          {/* Bank & Card Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Bank / Issuer
              </label>
              <select
                value={bank}
                onChange={(e) => setBank(e.target.value as BankName)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white"
              >
                {INDIAN_BANKS.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Card Variant / Name
              </label>
              <input
                type="text"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                placeholder="e.g. Infinia Metal, Atlas, Amazon Pay"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white font-medium"
                required
              />
            </div>
          </div>

          {/* Network & Last 4 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Network
              </label>
              <select
                value={network}
                onChange={(e) => setNetwork(e.target.value as CardNetwork)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white"
              >
                {NETWORKS.map(n => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Last 4 Digits
              </label>
              <input
                type="text"
                maxLength={4}
                value={last4}
                onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
                placeholder="4092"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm font-mono text-white"
                required
              />
            </div>
          </div>

          {/* Limits & Spend */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Total Credit Limit (₹)
              </label>
              <input
                type="number"
                step="1000"
                min="1000"
                value={creditLimit}
                onChange={(e) => setCreditLimit(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm font-semibold text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Current Cycle Spend (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={currentSpend}
                onChange={(e) => setCurrentSpend(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm font-semibold text-white"
              />
            </div>
          </div>

          {/* Billing Day & Due Day */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Statement Date (Day of Month)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={billingDay}
                onChange={(e) => setBillingDay(e.target.value)}
                placeholder="15"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Payment Due Date (Day of Month)
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                placeholder="5"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white"
                required
              />
            </div>
          </div>

          {/* Statement Due & Minimum Due */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Total Amount Due (₹)
              </label>
              <input
                type="number"
                step="any"
                value={statementDueAmount}
                onChange={(e) => setStatementDueAmount(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-amber-300 font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Minimum Due (₹)
              </label>
              <input
                type="number"
                step="any"
                value={minimumDue}
                onChange={(e) => setMinimumDue(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-slate-300"
              />
            </div>
          </div>

          {/* Rewards & Gyftr Multipliers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Reward Currency
              </label>
              <select
                value={rewardType}
                onChange={(e) => setRewardType(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white"
              >
                <option value="points">Reward Points</option>
                <option value="cashback">Direct ₹ Cashback</option>
                <option value="miles">Airline Miles</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Current Points/Miles Balance
              </label>
              <input
                type="number"
                step="any"
                value={rewardPointsBalance}
                onChange={(e) => setRewardPointsBalance(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-sky-400 font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Base Return Rate (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={baseRewardRatePercent}
                onChange={(e) => setBaseRewardRatePercent(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white"
              />
            </div>
          </div>

          {/* Gyftr / Gift Card Multiplier */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Voucher / Gyftr Multiplier Benefit
            </label>
            <input
              type="text"
              value={gyftrMultiplier}
              onChange={(e) => setGyftrMultiplier(e.target.value)}
              placeholder="e.g. 5X via SmartBuy Gyftr (16.5% return)"
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white placeholder-slate-500"
            />
          </div>

          {/* Card Theme Color */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Card Color Theme
            </label>
            <div className="flex items-center gap-2">
              {[
                { color: 'black', label: 'Infinia Metal', bg: 'bg-slate-950 border-slate-700' },
                { color: 'slate', label: 'Graphite', bg: 'bg-slate-800 border-slate-600' },
                { color: 'violet', label: 'Atlas Purple', bg: 'bg-purple-900 border-purple-600' },
                { color: 'blue', label: 'Amex Navy', bg: 'bg-blue-900 border-blue-600' },
                { color: 'emerald', label: 'SBI Green', bg: 'bg-emerald-900 border-emerald-600' },
                { color: 'rose', label: 'Crimson', bg: 'bg-rose-900 border-rose-600' },
                { color: 'amber', label: 'Gold', bg: 'bg-amber-900 border-amber-600' },
              ].map(t => (
                <button
                  key={t.color}
                  type="button"
                  onClick={() => setThemeColor(t.color as any)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${t.bg} ${
                    themeColor === t.color ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900' : 'opacity-70 hover:opacity-100'
                  }`}
                  title={t.label}
                />
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Card Strategy / Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Primary card for vouchers, international travels..."
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-lg text-sm text-white placeholder-slate-500"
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
              <span>{cardToEdit ? 'Save Card' : 'Add Card'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
