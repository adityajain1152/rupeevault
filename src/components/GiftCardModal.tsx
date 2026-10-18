import React, { useState } from 'react';
import { GiftCard, GiftCardCategory, CreditCard } from '../types';
import { getGiftCardBrandMeta } from '../utils/emailParser';
import { X, Gift, Check, ShieldCheck } from 'lucide-react';

interface GiftCardModalProps {
  cardToEdit?: GiftCard | null;
  creditCards: CreditCard[];
  onClose: () => void;
  onSave: (giftCard: GiftCard) => void;
}

const COMMON_BRANDS = [
  'Amazon Pay',
  'Flipkart',
  'Swiggy Money',
  'Zomato',
  'Myntra',
  'Croma',
  'Reliance Digital',
  'Nykaa',
  'BookMyShow',
  'MakeMyTrip',
  'Starbucks',
  'Domino\'s',
  'Apple App Store',
  'Lifestyle',
  'Shoppers Stop',
  'Tata Neu / BigBasket'
];

const CATEGORIES: GiftCardCategory[] = [
  'Shopping',
  'Food & Dining',
  'Travel',
  'Entertainment',
  'Electronics',
  'Fashion',
  'Grocery',
  'Other'
];

export const GiftCardModal: React.FC<GiftCardModalProps> = ({
  cardToEdit,
  creditCards,
  onClose,
  onSave,
}) => {
  const [brand, setBrand] = useState(cardToEdit?.brand || 'Amazon Pay');
  const [cardNumber, setCardNumber] = useState(cardToEdit?.cardNumber || '');
  const [pin, setPin] = useState(cardToEdit?.pin || '');
  const [originalBalance, setOriginalBalance] = useState(cardToEdit?.originalBalance?.toString() || '1000');
  const [currentBalance, setCurrentBalance] = useState(cardToEdit?.currentBalance?.toString() || cardToEdit?.originalBalance?.toString() || '1000');
  const [expiryDate, setExpiryDate] = useState(cardToEdit?.expiryDate || getDefaultExpiry());
  const [category, setCategory] = useState<GiftCardCategory>(cardToEdit?.category || 'Shopping');
  const [source, setSource] = useState(cardToEdit?.source || 'SmartBuy Gyftr');
  const [purchasedWithCardId, setPurchasedWithCardId] = useState(cardToEdit?.purchasedWithCardId || '');
  const [notes, setNotes] = useState(cardToEdit?.notes || '');

  function getDefaultExpiry(): string {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().split('T')[0];
  }

  const handleBrandSelect = (selectedBrand: string) => {
    setBrand(selectedBrand);
    const meta = getGiftCardBrandMeta(selectedBrand);
    setCategory(meta.category);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !cardNumber.trim()) return;

    const orig = parseFloat(originalBalance) || 0;
    const curr = parseFloat(currentBalance) || orig;
    const meta = getGiftCardBrandMeta(brand);

    const giftCardData: GiftCard = {
      id: cardToEdit?.id || `gc-${Date.now()}`,
      brand: brand.trim(),
      cardNumber: cardNumber.trim(),
      pin: pin.trim() || '1234',
      originalBalance: orig,
      currentBalance: curr,
      expiryDate,
      category,
      source: source.trim() || 'Direct purchase',
      purchasedWithCardId: purchasedWithCardId || undefined,
      purchaseDate: cardToEdit?.purchaseDate || new Date().toISOString().split('T')[0],
      redemptions: cardToEdit?.redemptions || [],
      brandColor: meta.color,
      notes: notes.trim() || undefined,
    };

    onSave(giftCardData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-xl text-slate-900 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700">
              <Gift className="w-4 h-4 text-slate-800" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {cardToEdit ? 'Edit Gift Card' : 'Add Gift Card to Vault'}
              </h2>
              <p className="text-[11px] text-slate-500">Safe, 100% offline local storage in your browser</p>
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
          
          {/* Brand Presets */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Brand / Store
            </label>
            <input
              type="text"
              value={brand}
              onChange={(e) => handleBrandSelect(e.target.value)}
              placeholder="e.g. Amazon Pay, Flipkart, Swiggy, Croma"
              className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 font-medium placeholder-slate-400"
              required
            />
            
            {/* Quick popular brand chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {COMMON_BRANDS.slice(0, 8).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => handleBrandSelect(b)}
                  className={`px-2 py-0.5 text-[11px] rounded transition-colors cursor-pointer border ${
                    brand.toLowerCase() === b.toLowerCase()
                      ? 'bg-slate-900 text-white font-semibold border-slate-900'
                      : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* Card Number & PIN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Card / Voucher Number
              </label>
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="16 digits or voucher code"
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs font-mono text-slate-900 placeholder-slate-400"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Security PIN
              </label>
              <input
                type="text"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="4-6 digit PIN"
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs font-mono text-slate-900 placeholder-slate-400"
              />
            </div>
          </div>

          {/* Balances */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Original Value (₹)
              </label>
              <input
                type="number"
                step="any"
                min="1"
                value={originalBalance}
                onChange={(e) => {
                  setOriginalBalance(e.target.value);
                  if (!cardToEdit) setCurrentBalance(e.target.value);
                }}
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 font-semibold font-mono"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Current Remaining Balance (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                max={parseFloat(originalBalance) || 999999}
                value={currentBalance}
                onChange={(e) => setCurrentBalance(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-emerald-800 font-semibold font-mono"
                required
              />
            </div>
          </div>

          {/* Expiry Date & Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GiftCardCategory)}
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 cursor-pointer"
              >
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Acquisition Source & Credit Card Link */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Acquisition Platform / Offer
              </label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g. Gyftr SmartBuy, Hubble, Woohoo, Gift"
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 placeholder-slate-400"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Purchased With Credit Card (Optional)
              </label>
              <select
                value={purchasedWithCardId}
                onChange={(e) => setPurchasedWithCardId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 cursor-pointer"
              >
                <option value="">-- No Card Linked --</option>
                {creditCards.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.bank} {c.cardName} (••{c.last4})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Personal Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Scannable at Croma stores, keep for Diwali shopping..."
              className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 placeholder-slate-400 resize-none"
            />
          </div>

          {/* Offline safety note */}
          <div className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Stored in encrypted local browser storage. No cloud leaks. Works 100% offline.</span>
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
              <span>{cardToEdit ? 'Save Changes' : 'Save to Vault'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
