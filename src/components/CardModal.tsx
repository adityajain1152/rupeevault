import React, { useState, useMemo } from 'react';
import { CreditCard, BankName, CardNetwork } from '../types';
import { 
  ALL_INDIAN_BANKS, 
  POPULAR_INDIAN_CARD_PRESETS, 
  CardPreset, 
  formatCardNumber, 
  parsePastedCardDetails 
} from '../utils/indianCardPresets';
import { 
  X, 
  CreditCard as CardIcon, 
  Check, 
  Sparkles, 
  Eye, 
  EyeOff, 
  Copy, 
  ShieldCheck, 
  Zap, 
  Lock, 
  Search,
  KeyRound,
  RotateCw,
  SlidersHorizontal,
  ChevronDown,
  Info
} from 'lucide-react';

interface CardModalProps {
  cardToEdit?: CreditCard | null;
  onClose: () => void;
  onSave: (card: CreditCard) => void;
}

const NETWORKS: CardNetwork[] = ['Visa', 'Mastercard', 'RuPay', 'Amex', 'Diners Club'];

export const CardModal: React.FC<CardModalProps> = ({ cardToEdit, onClose, onSave }) => {
  // Mode: 'quick' for instant frictionless addition, 'detailed' for tweaking rewards & milestones
  const [mode, setMode] = useState<'quick' | 'detailed'>(cardToEdit ? 'detailed' : 'quick');
  const [presetCategory, setPresetCategory] = useState<'all' | 'cashback' | 'travel' | 'metal' | 'rupay'>('all');
  const [bankCategoryFilter, setBankCategoryFilter] = useState<'All' | 'Private' | 'Public' | 'Small Finance' | 'Foreign' | 'Fintech'>('All');
  const [isFlipped, setIsFlipped] = useState(false);

  // Preset & Form State
  const [bank, setBank] = useState<BankName>(cardToEdit?.bank || 'HDFC Bank');
  const [cardName, setCardName] = useState(cardToEdit?.cardName || 'Infinia Metal Edition');
  const [network, setNetwork] = useState<CardNetwork>(cardToEdit?.network || 'Visa');
  
  // Complete Card Storage Fields (100% Client-Side Vault)
  const [fullCardNumber, setFullCardNumber] = useState(cardToEdit?.fullCardNumber || '');
  const [last4, setLast4] = useState(cardToEdit?.last4 || '4092');
  const [cardholderName, setCardholderName] = useState(cardToEdit?.cardholderName || '');
  const [expiryMonth, setExpiryMonth] = useState(cardToEdit?.expiryMonth || '10');
  const [expiryYear, setExpiryYear] = useState(cardToEdit?.expiryYear || '29');
  const [cvv, setCvv] = useState(cardToEdit?.cvv || '');
  const [atmPin, setAtmPin] = useState(cardToEdit?.atmPin || '');

  // Card financial parameters
  const [creditLimit, setCreditLimit] = useState(cardToEdit?.creditLimit?.toString() || '500000');
  const [currentSpend, setCurrentSpend] = useState(cardToEdit?.currentSpend?.toString() || '0');
  const [billingDay, setBillingDay] = useState(cardToEdit?.billingDay?.toString() || '15');
  const [dueDay, setDueDay] = useState(cardToEdit?.dueDay?.toString() || '5');
  const [statementDueAmount, setStatementDueAmount] = useState(cardToEdit?.statementDueAmount?.toString() || '0');
  const [minimumDue, setMinimumDue] = useState(cardToEdit?.minimumDue?.toString() || '0');
  const [rewardType, setRewardType] = useState<'points' | 'cashback' | 'miles'>(cardToEdit?.rewardType || 'points');
  const [rewardPointsBalance, setRewardPointsBalance] = useState(cardToEdit?.rewardPointsBalance?.toString() || '0');
  const [baseRewardRatePercent, setBaseRewardRatePercent] = useState(cardToEdit?.baseRewardRatePercent?.toString() || '3.3');
  const [gyftrMultiplier, setGyftrMultiplier] = useState(cardToEdit?.gyftrMultiplier || '5X via SmartBuy Gyftr');
  const [themeColor, setThemeColor] = useState<CreditCard['themeColor']>(cardToEdit?.themeColor || 'black');
  const [notes, setNotes] = useState(cardToEdit?.notes || '');

  // UI state
  const [showFullNumber, setShowFullNumber] = useState(false);
  const [showCvv, setShowCvv] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [quickPasteText, setQuickPasteText] = useState('');
  const [isQuickPasteOpen, setIsQuickPasteOpen] = useState(false);
  const [bankSearchTerm, setBankSearchTerm] = useState('');

  // Filter presets based on category tag
  const filteredPresets = useMemo(() => {
    if (presetCategory === 'all') return POPULAR_INDIAN_CARD_PRESETS;
    return POPULAR_INDIAN_CARD_PRESETS.filter(p => p.categoryTag === presetCategory);
  }, [presetCategory]);

  // Filter banks based on search term and category
  const filteredBanks = useMemo(() => {
    return ALL_INDIAN_BANKS.filter(b => {
      const matchesSearch = b.name.toLowerCase().includes(bankSearchTerm.toLowerCase()) ||
                            b.shortName.toLowerCase().includes(bankSearchTerm.toLowerCase());
      const matchesCategory = bankCategoryFilter === 'All' || b.category === bankCategoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [bankSearchTerm, bankCategoryFilter]);

  // Handle preset click - instantly fills everything for zero friction
  const handleApplyPreset = (preset: CardPreset) => {
    setBank(preset.bank);
    setCardName(preset.cardName);
    setNetwork(preset.network);
    setThemeColor(preset.themeColor);
    setBaseRewardRatePercent(preset.baseRewardRatePercent.toString());
    setRewardType(preset.rewardType);
    setGyftrMultiplier(preset.gyftrMultiplier);
    setBillingDay(preset.billingDay.toString());
    setDueDay(preset.dueDay.toString());
    if (!cardToEdit) {
      setCreditLimit(preset.defaultLimit.toString());
      setNotes(preset.perks);
    }
  };

  // Handle Quick Paste
  const handleQuickPaste = () => {
    if (!quickPasteText.trim()) return;
    const parsed = parsePastedCardDetails(quickPasteText);

    if (parsed.cardNumber) {
      setFullCardNumber(parsed.cardNumber);
      const digitsOnly = parsed.cardNumber.replace(/\D/g, '');
      setLast4(digitsOnly.slice(-4));
    }
    if (parsed.expiryMonth) setExpiryMonth(parsed.expiryMonth);
    if (parsed.expiryYear) setExpiryYear(parsed.expiryYear);
    if (parsed.cvv) setCvv(parsed.cvv);
    if (parsed.cardholderName) setCardholderName(parsed.cardholderName);

    setQuickPasteText('');
    setIsQuickPasteOpen(false);
  };

  // Format card number on input change
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCardNumber(e.target.value);
    setFullCardNumber(formatted);
    const digitsOnly = formatted.replace(/\D/g, '');
    if (digitsOnly.length >= 4) {
      setLast4(digitsOnly.slice(-4));
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName.trim()) return;

    const limit = parseFloat(creditLimit) || 100000;
    const spend = parseFloat(currentSpend) || 0;
    const billDay = parseInt(billingDay, 10) || 15;
    const pDueDay = parseInt(dueDay, 10) || 5;

    const finalLast4 = fullCardNumber.replace(/\D/g, '').slice(-4) || last4.trim() || '4092';

    const cardData: CreditCard = {
      id: cardToEdit?.id || `card-${Date.now()}`,
      bank,
      cardName: cardName.trim(),
      network,
      last4: finalLast4,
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
          id: `m-${Date.now()}-1`,
          targetAmount: limit * 0.5,
          rewardDesc: 'Milestone 1: Fee Waiver / Voucher',
          currentSpend: spend,
          period: 'annual',
          unlocked: spend >= limit * 0.5
        }
      ],
      notes: notes.trim() || undefined,
      // Complete card details stored in local browser vault
      fullCardNumber: fullCardNumber.trim() || undefined,
      cardholderName: cardholderName.trim() || undefined,
      expiryMonth: expiryMonth.trim() || undefined,
      expiryYear: expiryYear.trim() || undefined,
      cvv: cvv.trim() || undefined,
      atmPin: atmPin.trim() || undefined,
    };

    onSave(cardData);
    onClose();
  };

  // Card gradient generator
  const getCardGradient = (color: CreditCard['themeColor']) => {
    switch (color) {
      case 'black': return 'from-slate-950 via-zinc-900 to-black border-zinc-700/80 text-amber-200/90';
      case 'violet': return 'from-purple-950 via-slate-900 to-violet-950 border-purple-700/60 text-purple-200';
      case 'blue': return 'from-blue-950 via-slate-900 to-cyan-950 border-blue-700/60 text-blue-200';
      case 'emerald': return 'from-emerald-950 via-slate-900 to-teal-950 border-emerald-700/60 text-emerald-200';
      case 'rose': return 'from-rose-950 via-slate-900 to-pink-950 border-rose-700/60 text-rose-200';
      case 'amber': return 'from-amber-950 via-slate-900 to-yellow-950 border-amber-700 text-amber-200';
      default: return 'from-slate-900 via-zinc-900 to-slate-950 border-slate-700 text-slate-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full overflow-hidden shadow-xl text-slate-900 max-h-[94vh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700">
              <CardIcon className="w-4 h-4 text-slate-800" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  {cardToEdit ? 'Edit Credit Card' : 'Add Indian Credit Card'}
                </h2>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>100% Offline Vault</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Store 16-digit card number, CVV, expiry, and track billing cycle</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mode Switcher */}
            <div className="flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px]">
              <button
                type="button"
                onClick={() => setMode('quick')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer ${
                  mode === 'quick' ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Quick Add
              </button>
              <button
                type="button"
                onClick={() => setMode('detailed')}
                className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer ${
                  mode === 'detailed' ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Detailed
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form Body with Scroll */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* Quick-Fill 1-Click Popular Presets (Zero Friction) */}
          {!cardToEdit && (
            <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>1-Click Popular Indian Presets</span>
                </span>

                {/* Preset filter pills */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none text-[10px]">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'cashback', label: 'Cashback' },
                    { id: 'travel', label: 'Travel & Miles' },
                    { id: 'metal', label: 'Metal / Premium' },
                    { id: 'rupay', label: 'RuPay UPI' },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPresetCategory(tab.id as any)}
                      className={`px-2 py-0.5 rounded-md font-semibold shrink-0 transition-colors cursor-pointer ${
                        presetCategory === tab.id
                          ? 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Presets Carousel */}
              <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-none">
                {filteredPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100/80 border border-slate-200 hover:border-slate-300 text-left shrink-0 transition-all group shadow-xs cursor-pointer"
                  >
                    <span className="text-[10px] font-bold text-slate-600 block group-hover:text-slate-900">
                      {preset.bank}
                    </span>
                    <span className="font-semibold text-slate-900 text-xs block whitespace-nowrap">
                      {preset.cardName}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      {preset.baseRewardRatePercent}% · {preset.network}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Paste Assistant Toggle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Have card info copied from NetBanking, SMS, or app?</span>
              <button
                type="button"
                onClick={() => setIsQuickPasteOpen(!isQuickPasteOpen)}
                className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isQuickPasteOpen ? 'Hide Quick Paste' : 'Quick Paste Anything'}</span>
              </button>
            </div>

            {isQuickPasteOpen && (
              <div className="p-3 bg-slate-950/90 rounded-xl border border-sky-800/60 space-y-2 animate-in fade-in duration-150">
                <textarea
                  rows={2}
                  value={quickPasteText}
                  onChange={(e) => setQuickPasteText(e.target.value)}
                  placeholder="Paste card snippet: e.g. 4092 1234 5678 9012 10/29 492 ADITYA JAIN or SMS text"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg font-mono text-xs text-white placeholder-slate-500 resize-none focus:outline-none focus:border-sky-500"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">Auto-detects 15/16 digits, MM/YY, CVV, and Name</span>
                  <button
                    type="button"
                    onClick={handleQuickPaste}
                    disabled={!quickPasteText.trim()}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-semibold flex items-center gap-1 transition-colors disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Extract & Auto-Fill</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Live Visual Credit Card Preview with Flip View */}
          <div className="relative">
            <div className="flex items-center justify-between mb-1.5 px-1">
              <span className="text-[11px] text-slate-400 font-medium">Interactive Card Replica</span>
              <button
                type="button"
                onClick={() => setIsFlipped(!isFlipped)}
                className="text-[11px] text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 transition-colors"
              >
                <RotateCw className="w-3 h-3" />
                <span>{isFlipped ? 'View Front Side' : 'View Back Side (CVV Strip)'}</span>
              </button>
            </div>

            {!isFlipped ? (
              /* Card Front */
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br border shadow-xl relative overflow-hidden select-none transition-all duration-300"
                   style={{
                     backgroundImage: themeColor === 'black' 
                       ? 'linear-gradient(135deg, #09090b, #18181b, #000000)' 
                       : themeColor === 'violet'
                       ? 'linear-gradient(135deg, #3b0764, #1e1b4b, #0f172a)'
                       : themeColor === 'emerald'
                       ? 'linear-gradient(135deg, #022c22, #064e3b, #0f172a)'
                       : themeColor === 'blue'
                       ? 'linear-gradient(135deg, #172554, #1e3a8a, #0f172a)'
                       : themeColor === 'rose'
                       ? 'linear-gradient(135deg, #4c0519, #881337, #0f172a)'
                       : themeColor === 'amber'
                       ? 'linear-gradient(135deg, #451a03, #78350f, #0f172a)'
                       : 'linear-gradient(135deg, #1e293b, #0f172a, #020617)'
                   }}
              >
                {/* Bank Name & Network Badge */}
                <div className="flex items-center justify-between text-white">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300 block">
                      {bank}
                    </span>
                    <span className="text-sm sm:text-base font-extrabold tracking-tight block text-white mt-0.5">
                      {cardName || 'Card Name'}
                    </span>
                  </div>
                  <span className="text-xs font-black px-2.5 py-0.5 rounded bg-black/40 border border-white/20 text-white uppercase">
                    {network}
                  </span>
                </div>

                {/* EMV Chip */}
                <div className="my-3 flex items-center gap-2">
                  <div className="w-9 h-7 rounded-md bg-amber-400/90 border border-amber-300 shadow-inner flex flex-col justify-around p-0.5">
                    <div className="border-b border-amber-600/40 w-full" />
                    <div className="border-b border-amber-600/40 w-full" />
                  </div>
                  <span className="text-white/40 text-xs">))))</span>
                </div>

                {/* Full 16-Digit Card Number */}
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-mono text-base sm:text-lg tracking-widest font-bold text-white drop-shadow-md">
                    {fullCardNumber
                      ? showFullNumber
                        ? fullCardNumber
                        : `${fullCardNumber.slice(0, 4)} •••• •••• ${fullCardNumber.slice(-4)}`
                      : `•••• •••• •••• ${last4 || '4092'}`}
                  </span>

                  {fullCardNumber && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShowFullNumber(!showFullNumber)}
                        className="p-1 rounded bg-black/40 hover:bg-black/60 text-white/80 transition-colors"
                        title={showFullNumber ? "Hide number" : "Show full 16 digits"}
                      >
                        {showFullNumber ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(fullCardNumber.replace(/\s+/g, ''), 'preview-card')}
                        className="p-1 rounded bg-black/40 hover:bg-black/60 text-white/80 transition-colors"
                        title="Copy Card Number"
                      >
                        {copiedKey === 'preview-card' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                </div>

                {/* Cardholder, Expiry, CVV */}
                <div className="mt-3 flex items-baseline justify-between text-slate-300 font-mono text-xs">
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-sans">Cardholder</span>
                    <span className="font-bold uppercase text-white truncate max-w-[160px] block">
                      {cardholderName || 'YOUR NAME'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-sans">Expires</span>
                    <span className="font-bold text-white">
                      {expiryMonth || '10'}/{expiryYear || '29'}
                    </span>
                  </div>
                  {cvv && (
                    <div>
                      <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-sans">CVV</span>
                      <span className="font-bold text-amber-300">
                        {showCvv ? cvv : '•••'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Card Back */
              <div className="p-4 sm:p-5 rounded-2xl bg-zinc-950 border border-zinc-800 shadow-xl relative select-none space-y-3">
                {/* Magnetic Strip */}
                <div className="h-9 -mx-5 bg-black border-y border-zinc-800" />

                {/* Signature Strip & CVV Box */}
                <div className="flex items-center gap-2 pt-2">
                  <div className="flex-1 h-8 bg-zinc-200 rounded px-3 flex items-center justify-between text-zinc-800 font-mono text-xs">
                    <span className="italic text-[10px] text-zinc-500 font-sans">Authorized Signature</span>
                    <span className="font-bold tracking-widest">{last4}</span>
                  </div>
                  <div className="w-16 h-8 bg-white border border-amber-400/80 rounded flex items-center justify-center font-mono font-bold text-sm text-black">
                    {showCvv ? (cvv || '492') : '•••'}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-zinc-400 pt-1">
                  <span>Customer Support: 1800-XXX-XXXX</span>
                  <span className="font-bold uppercase">{network} Secure</span>
                </div>
              </div>
            )}
          </div>

          {/* Section: Complete Card Credentials Vault */}
          <div className="p-3.5 bg-slate-950/70 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span>Complete Card Details (Offline Vault)</span>
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold">100% Client-Side Storage</span>
            </div>

            {/* Full Card Number & Last 4 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Full Card Number (15 or 16 Digits)
                </label>
                <div className="relative">
                  <input
                    type={showFullNumber ? 'text' : 'password'}
                    value={fullCardNumber}
                    onChange={handleCardNumberChange}
                    placeholder="4092 1234 5678 9012"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-sm font-mono text-white placeholder-slate-500 pr-16"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowFullNumber(!showFullNumber)}
                      className="p-1 rounded text-slate-400 hover:text-slate-200"
                      title={showFullNumber ? "Hide Number" : "Show Full Number"}
                    >
                      {showFullNumber ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    {fullCardNumber && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(fullCardNumber.replace(/\s+/g, ''), 'full-card')}
                        className="p-1 rounded text-slate-400 hover:text-slate-200"
                        title="Copy 16 Digits"
                      >
                        {copiedKey === 'full-card' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Last 4 Digits
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={last4}
                  onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
                  placeholder="4092"
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-sm font-mono text-white"
                  required
                />
              </div>
            </div>

            {/* Cardholder Name, Expiry, CVV */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Cardholder Name
                </label>
                <input
                  type="text"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value.toUpperCase())}
                  placeholder="e.g. ADITYA JAIN"
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs font-medium text-white uppercase placeholder-slate-500"
                />
              </div>

              {/* Expiry MM/YY */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Expiry (MM / YY)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={2}
                    value={expiryMonth}
                    onChange={(e) => setExpiryMonth(e.target.value.replace(/\D/g, ''))}
                    placeholder="MM"
                    className="w-full px-2.5 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs font-mono text-center text-white"
                  />
                  <span className="text-slate-500 font-bold">/</span>
                  <input
                    type="text"
                    maxLength={2}
                    value={expiryYear}
                    onChange={(e) => setExpiryYear(e.target.value.replace(/\D/g, ''))}
                    placeholder="YY"
                    className="w-full px-2.5 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs font-mono text-center text-white"
                  />
                </div>
              </div>

              {/* CVV */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  CVV / CVC
                </label>
                <div className="relative">
                  <input
                    type={showCvv ? 'text' : 'password'}
                    maxLength={4}
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                    placeholder="•••"
                    className="w-full pl-3 pr-10 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs font-mono text-white text-center"
                  />
                  <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center">
                    <button
                      type="button"
                      onClick={() => setShowCvv(!showCvv)}
                      className="p-1 text-slate-400 hover:text-slate-200"
                      title={showCvv ? "Hide CVV" : "Show CVV"}
                    >
                      {showCvv ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                    {cvv && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(cvv, 'cvv')}
                        className="p-1 text-slate-400 hover:text-slate-200"
                        title="Copy CVV"
                      >
                        {copiedKey === 'cvv' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Offline Swipe ATM / POS PIN (Optional) */}
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>ATM / Counter Swipe PIN (Optional)</span>
                </label>
                <span className="text-[10px] text-slate-500">For retail counter swipe reminders</span>
              </div>
              <div className="relative max-w-xs">
                <input
                  type={showPin ? 'text' : 'password'}
                  maxLength={6}
                  value={atmPin}
                  onChange={(e) => setAtmPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 4-digit PIN"
                  className="w-full pl-3.5 pr-10 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs font-mono text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  title={showPin ? "Hide PIN" : "Show PIN"}
                >
                  {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Section: Bank & Card Identity (Searchable 50+ Indian Banks) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-300">
                Bank / Card Issuer ({ALL_INDIAN_BANKS.length} Indian Banks Supported)
              </label>
              
              {/* Category Filter Chips for Banks */}
              <div className="flex items-center gap-1 overflow-x-auto text-[10px]">
                {(['All', 'Private', 'Public', 'Small Finance', 'Foreign', 'Fintech'] as const).map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBankCategoryFilter(cat)}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                      bankCategoryFilter === cat ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Bank Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={bankSearchTerm}
                onChange={(e) => setBankSearchTerm(e.target.value)}
                placeholder="Filter bank (e.g. Canara, Federal, HDFC, SBI, AU, Amex...)"
                className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Bank Select Dropdown with Optgroups */}
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-slate-400">
                  Select Issuer Bank
                </label>
                <select
                  value={bank}
                  onChange={(e) => setBank(e.target.value as BankName)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white"
                >
                  {filteredBanks.map(b => (
                    <option key={b.name} value={b.name}>
                      {b.name} ({b.category})
                    </option>
                  ))}
                </select>
              </div>

              {/* Card Variant Name */}
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-slate-400">
                  Card Variant / Name
                </label>
                <input
                  type="text"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="e.g. Infinia Metal, Atlas, Amazon Pay"
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white font-medium"
                  required
                />
              </div>

              {/* Network */}
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-slate-400">
                  Card Network
                </label>
                <select
                  value={network}
                  onChange={(e) => setNetwork(e.target.value as CardNetwork)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white"
                >
                  {NETWORKS.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section: Credit Limit & Spend */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-300">
                Total Credit Limit (₹)
              </label>
              <input
                type="number"
                step="1000"
                value={creditLimit}
                onChange={(e) => setCreditLimit(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-sm font-bold text-white"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-300">
                Current Spend this Month (₹)
              </label>
              <input
                type="number"
                step="any"
                value={currentSpend}
                onChange={(e) => setCurrentSpend(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-sm font-semibold text-white"
              />
            </div>
          </div>

          {/* Section: Statement Due & Minimum Due */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-amber-300">
                Statement Bill Due (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={statementDueAmount}
                onChange={(e) => setStatementDueAmount(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-amber-500 focus:outline-none rounded-xl text-sm font-bold text-amber-300"
              />
              <span className="text-[10px] text-slate-500">Amount due from last statement</span>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-300">
                Minimum Amount Due (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={minimumDue}
                onChange={(e) => setMinimumDue(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-sm font-semibold text-white"
              />
              <span className="text-[10px] text-slate-500">Min payment (usually 5%)</span>
            </div>
          </div>

          {/* Detailed Mode Accordion / Additional Fields */}
          {mode === 'detailed' && (
            <div className="space-y-4 pt-3 border-t border-slate-800 animate-in fade-in duration-200">
              
              {/* Billing Cycle */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Statement Generation Day
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={billingDay}
                    onChange={(e) => setBillingDay(e.target.value)}
                    placeholder="15"
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white"
                    required
                  />
                  <span className="text-[10px] text-slate-500">Day of the month bill is generated</span>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Payment Due Day
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    placeholder="5"
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-amber-400 font-semibold"
                    required
                  />
                  <span className="text-[10px] text-slate-500">Last day to pay statement balance</span>
                </div>
              </div>

              {/* Reward Currency & Return Rate */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Reward Currency
                  </label>
                  <select
                    value={rewardType}
                    onChange={(e) => setRewardType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white"
                  >
                    <option value="points">Reward Points (RP)</option>
                    <option value="cashback">Direct ₹ Cashback</option>
                    <option value="miles">Airline EDGE Miles</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Base Return Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={baseRewardRatePercent}
                    onChange={(e) => setBaseRewardRatePercent(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Gyftr / Accelerated Multiplier
                  </label>
                  <input
                    type="text"
                    value={gyftrMultiplier}
                    onChange={(e) => setGyftrMultiplier(e.target.value)}
                    placeholder="e.g. 5X via SmartBuy Gyftr"
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white placeholder-slate-500"
                  />
                </div>
              </div>

              {/* Card Color Theme */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Card Metallic Color
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { color: 'black', label: 'Infinia Black', bg: 'bg-slate-950 border-slate-700' },
                    { color: 'slate', label: 'Amazon Pay Graphite', bg: 'bg-slate-800 border-slate-600' },
                    { color: 'violet', label: 'Atlas Royal Purple', bg: 'bg-purple-900 border-purple-600' },
                    { color: 'blue', label: 'Navy Blue', bg: 'bg-blue-900 border-blue-600' },
                    { color: 'emerald', label: 'SBI Emerald', bg: 'bg-emerald-900 border-emerald-600' },
                    { color: 'rose', label: 'Airtel Crimson', bg: 'bg-rose-900 border-rose-600' },
                    { color: 'amber', label: 'Amex Gold', bg: 'bg-amber-900 border-amber-600' },
                  ].map(t => (
                    <button
                      key={t.color}
                      type="button"
                      onClick={() => setThemeColor(t.color as any)}
                      className={`w-8 h-8 rounded-full border-2 transition-all cursor-pointer ${t.bg} ${
                        themeColor === t.color ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900 shadow-lg' : 'opacity-70 hover:opacity-100'
                      }`}
                      title={t.label}
                    />
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Lounge Access & Milestone Perks
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Unlimited international lounge, 5X on SmartBuy, 10k Taj voucher..."
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white placeholder-slate-500"
                />
              </div>
            </div>
          )}

          {/* Quick Add helper note */}
          {mode === 'quick' && (
            <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>Default Indian reward rates & billing dates applied from preset.</span>
              </span>
              <button
                type="button"
                onClick={() => setMode('detailed')}
                className="text-slate-800 hover:text-slate-900 font-semibold underline cursor-pointer"
              >
                Customize
              </button>
            </div>
          )}

          {/* Offline Safety Assurance */}
          <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Card credentials (full 16 digits, CVV, expiry, PIN) remain strictly local in your browser. Zero cloud transmissions.</span>
          </div>

          {/* Footer CTA Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium transition-colors cursor-pointer shadow-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{cardToEdit ? 'Save Changes' : 'Add to Wallet'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
