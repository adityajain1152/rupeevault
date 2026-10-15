import React, { useState, useMemo } from 'react';
import { CreditCard, Transaction, SpendCategory } from '../types';
import { TransactionModal } from './TransactionModal';
import { CardModal } from './CardModal';
import { 
  CreditCard as CardIcon, 
  Plus, 
  AlertCircle, 
  Calendar, 
  CheckCircle2, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck, 
  Percent, 
  Trash2, 
  Edit3, 
  Search, 
  Filter, 
  Award, 
  Layers, 
  ChevronRight, 
  ChevronDown, 
  Gift,
  Eye,
  EyeOff,
  Copy,
  Check,
  Lock,
  Unlock,
  KeyRound,
  Zap
} from 'lucide-react';

interface CreditCardTrackerProps {
  creditCards: CreditCard[];
  transactions: Transaction[];
  onSaveCard: (card: CreditCard) => void;
  onDeleteCard: (cardId: string) => void;
  onSaveTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (txId: string) => void;
  onPayBill: (cardId: string) => void;
  onOpenEmailHub: () => void;
}

export const CreditCardTracker: React.FC<CreditCardTrackerProps> = ({
  creditCards,
  transactions,
  onSaveCard,
  onDeleteCard,
  onSaveTransaction,
  onDeleteTransaction,
  onPayBill,
  onOpenEmailHub,
}) => {
  const [selectedCardId, setSelectedCardId] = useState<string>('all');
  const [txSearchTerm, setTxSearchTerm] = useState('');
  const [txCategoryFilter, setTxCategoryFilter] = useState<string>('All');

  // Modals
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [cardToEdit, setCardToEdit] = useState<CreditCard | null>(null);
  const [defaultTxCardId, setDefaultTxCardId] = useState<string | undefined>(undefined);

  // Vault credentials reveal & copy state
  const [revealedCardIds, setRevealedCardIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const toggleRevealCard = (cardId: string) => {
    setRevealedCardIds(prev => ({
      ...prev,
      [cardId]: !prev[cardId]
    }));
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Overall calculations
  const totalStats = useMemo(() => {
    let totalLimit = 0;
    let totalSpend = 0;
    let totalStatementDue = 0;
    let totalPointsValue = 0;

    creditCards.forEach(c => {
      totalLimit += c.creditLimit;
      totalSpend += c.currentSpend;
      totalStatementDue += c.statementDueAmount || 0;
      totalPointsValue += (c.rewardPointsBalance || 0) * (c.rewardPointValueInInr || 1.0);
    });

    const overallUtilization = totalLimit > 0 ? (totalSpend / totalLimit) * 100 : 0;

    return {
      totalLimit,
      totalSpend,
      totalStatementDue,
      totalPointsValue,
      overallUtilization: Math.round(overallUtilization)
    };
  }, [creditCards]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      if (selectedCardId !== 'all' && tx.cardId !== selectedCardId) return false;
      if (txCategoryFilter !== 'All' && tx.category !== txCategoryFilter) return false;
      if (txSearchTerm) {
        const term = txSearchTerm.toLowerCase();
        const matches = 
          tx.merchant.toLowerCase().includes(term) ||
          tx.cardName.toLowerCase().includes(term) ||
          tx.category.toLowerCase().includes(term) ||
          tx.last4.includes(term);
        if (!matches) return false;
      }
      return true;
    });
  }, [transactions, selectedCardId, txCategoryFilter, txSearchTerm]);

  // Categories list
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach(t => set.add(t.category));
    return ['All', ...Array.from(set)];
  }, [transactions]);

  // Helper to get card background gradient
  const getCardGradient = (theme: CreditCard['themeColor']) => {
    switch (theme) {
      case 'black':
        return 'from-slate-950 via-zinc-900 to-black border-zinc-700/80 text-amber-200/90';
      case 'violet':
        return 'from-purple-950 via-slate-900 to-violet-950 border-purple-700/60 text-purple-200';
      case 'blue':
        return 'from-blue-950 via-slate-900 to-cyan-950 border-blue-700/60 text-blue-200';
      case 'emerald':
        return 'from-emerald-950 via-slate-900 to-teal-950 border-emerald-700/60 text-emerald-200';
      case 'rose':
        return 'from-rose-950 via-slate-900 to-pink-950 border-rose-700/60 text-rose-200';
      case 'amber':
        return 'from-amber-950 via-slate-900 to-yellow-950 border-amber-700/60 text-amber-200';
      default:
        return 'from-slate-900 via-zinc-900 to-slate-950 border-slate-700 text-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Level Financial Health Dashboard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Spend & Utilization */}
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Credit Spend</span>
            <TrendingUp className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            ₹{totalStats.totalSpend.toLocaleString('en-IN')}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px]">
            <span className={`font-semibold ${
              totalStats.overallUtilization <= 30
                ? 'text-emerald-400'
                : totalStats.overallUtilization <= 50
                ? 'text-amber-400'
                : 'text-rose-400'
            }`}>
              {totalStats.overallUtilization}% limit used
            </span>
            <span className="text-slate-500">· RBI target &lt;30%</span>
          </div>
        </div>

        {/* Total Credit Limit */}
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Credit Line</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-200">
            ₹{totalStats.totalLimit.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Across {creditCards.length} Indian bank cards
          </div>
        </div>

        {/* Total Statement Due Amount */}
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Statement Dues</span>
            <AlertCircle className={`w-4 h-4 ${totalStats.totalStatementDue > 0 ? 'text-amber-400' : 'text-slate-500'}`} />
          </div>
          <div className={`mt-2 text-2xl font-bold ${totalStats.totalStatementDue > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
            ₹{totalStats.totalStatementDue.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {totalStats.totalStatementDue > 0 ? 'Due across generated cycles' : 'All bills settled!'}
          </div>
        </div>

        {/* Accumulated Rewards Valuation */}
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Rewards Valuation</span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-300">
            ~₹{Math.round(totalStats.totalPointsValue).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Redeemable for flights & vouchers
          </div>
        </div>

      </div>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-200">Your Indian Cards</span>
          <span className="text-xs text-slate-500 font-medium">({creditCards.length} Cards in Wallet)</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenEmailHub}
            className="flex-1 sm:flex-initial px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>Sync Gmail / SMS</span>
          </button>
          
          <button
            onClick={() => {
              setDefaultTxCardId(creditCards[0]?.id);
              setIsTxModalOpen(true);
            }}
            className="flex-1 sm:flex-initial px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Log Transaction</span>
          </button>

          <button
            onClick={() => {
              setCardToEdit(null);
              setIsCardModalOpen(true);
            }}
            className="flex-1 sm:flex-initial px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-950/40"
          >
            <Plus className="w-4 h-4" />
            <span>Add Credit Card</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {creditCards.length === 0 && (
        <div className="p-8 rounded-2xl bg-slate-900 border border-dashed border-slate-800 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 text-sky-400 flex items-center justify-center mx-auto">
            <CardIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">No Credit Cards Added Yet</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
              Add your Indian credit cards (HDFC, ICICI, Axis, SBI, Amex, OneCard & 50+ more) to track billing dates, spend limits, and store complete credentials in your offline browser vault.
            </p>
          </div>
          <button
            onClick={() => {
              setCardToEdit(null);
              setIsCardModalOpen(true);
            }}
            className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-all shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Add Your First Card</span>
          </button>
        </div>
      )}

      {/* Indian Credit Cards Showcase Carousel / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {creditCards.map((card) => {
          const utilization = card.creditLimit > 0 ? (card.currentSpend / card.creditLimit) * 100 : 0;
          const isHighUtilization = utilization > 30;
          const availableLimit = Math.max(0, card.creditLimit - card.currentSpend);
          const isRevealed = !!revealedCardIds[card.id];

          return (
            <div
              key={card.id}
              className={`flex flex-col bg-slate-900 border rounded-2xl overflow-hidden shadow-lg transition-all duration-200 hover:shadow-xl ${
                selectedCardId === card.id ? 'ring-2 ring-sky-500 border-sky-500' : 'border-slate-800'
              }`}
            >
              {/* Card Face Replica */}
              <div
                className={`p-5 bg-gradient-to-br ${getCardGradient(card.themeColor)} border-b relative select-none`}
              >
                {/* Bank Name & Network */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">
                      {card.bank}
                    </span>
                    <h3 className="text-base font-extrabold text-white tracking-tight mt-0.5">
                      {card.cardName}
                    </h3>
                  </div>

                  {/* Network Logo & Vault Protected Tag */}
                  <div className="flex items-center gap-1.5">
                    {card.fullCardNumber && (
                      <span className="p-1 rounded bg-black/40 text-emerald-400" title="Full 16 digits stored in offline vault">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <span className="text-xs font-black tracking-wider uppercase px-2.5 py-0.5 rounded bg-black/40 border border-white/10 text-white/90">
                      {card.network}
                    </span>
                  </div>
                </div>

                {/* EMV Chip & Contactless & Reveal Button */}
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-7 rounded-md bg-amber-400/80 border border-amber-300/60 shadow-inner flex flex-col justify-around p-0.5 opacity-90">
                      <div className="border-b border-amber-600/40 w-full" />
                      <div className="border-b border-amber-600/40 w-full" />
                    </div>
                    <span className="text-white/40 text-xs">))))</span>
                  </div>

                  {/* Quick Eye Toggle if full card number is stored */}
                  {card.fullCardNumber && (
                    <button
                      type="button"
                      onClick={() => toggleRevealCard(card.id)}
                      className="px-2 py-1 rounded-lg bg-black/50 hover:bg-black/70 text-white/90 text-[10px] font-semibold flex items-center gap-1 transition-colors border border-white/10"
                      title={isRevealed ? "Mask Card Details" : "Show Full 16 Digits & CVV"}
                    >
                      {isRevealed ? <EyeOff className="w-3 h-3 text-amber-300" /> : <Eye className="w-3 h-3 text-sky-300" />}
                      <span>{isRevealed ? 'Mask' : 'Show 16 Digits'}</span>
                    </button>
                  )}
                </div>

                {/* Card Number Display (Masked or Unmasked) */}
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-sm tracking-widest text-slate-200 font-bold drop-shadow-sm">
                      {card.fullCardNumber && isRevealed
                        ? card.fullCardNumber
                        : `•••• •••• •••• ${card.last4}`}
                    </span>
                    
                    {/* Unmasked Cardholder & Expiry on card face */}
                    {isRevealed && (
                      <div className="mt-1 flex items-center gap-4 text-[10px] font-mono text-slate-300">
                        {card.cardholderName && (
                          <span className="uppercase font-semibold">{card.cardholderName}</span>
                        )}
                        {card.expiryMonth && card.expiryYear && (
                          <span>EXP: {card.expiryMonth}/{card.expiryYear}</span>
                        )}
                        {card.cvv && (
                          <span className="text-amber-300 font-bold">CVV: {card.cvv}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Available</span>
                    <span className="font-bold text-emerald-400 text-xs">
                      ₹{availableLimit.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Spend Utilization Bar */}
                <div className="mt-3">
                  <div className="w-full bg-black/40 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        utilization <= 30
                          ? 'bg-emerald-400'
                          : utilization <= 50
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.min(100, utilization)}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
                    <span>Spend: ₹{card.currentSpend.toLocaleString('en-IN')}</span>
                    <span className={isHighUtilization ? 'text-amber-400 font-semibold' : ''}>
                      {Math.round(utilization)}% of ₹{(card.creditLimit / 100000).toFixed(1)}L
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Details & Actions */}
              <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between text-xs bg-slate-900/90">
                
                {/* Statement Cycle & Due Dates */}
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">Statement Date</span>
                    <span className="font-medium text-slate-200 text-xs">
                      {card.billingDay}th of month
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">Payment Due</span>
                    <span className="font-semibold text-amber-400 text-xs">
                      {card.dueDay}th of month
                    </span>
                  </div>
                </div>

                {/* Statement Amount Due Banner */}
                {card.statementDueAmount > 0 ? (
                  <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-800/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-amber-400/90 block">Bill Due</span>
                      <span className="font-bold text-amber-300 text-sm">
                        ₹{card.statementDueAmount.toLocaleString('en-IN')}
                      </span>
                      {card.minimumDue > 0 && (
                        <span className="text-[10px] text-slate-400 block">Min: ₹{card.minimumDue.toLocaleString('en-IN')}</span>
                      )}
                    </div>
                    <button
                      onClick={() => onPayBill(card.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-sm"
                      title="Clear bill and reset cycle spend"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Pay Bill</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-2 rounded-xl bg-emerald-950/20 border border-emerald-900/40 text-[11px] text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>No pending dues for this cycle.</span>
                  </div>
                )}

                {/* Rewards Balance & Gyftr Advantage */}
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="text-slate-400">
                      {card.rewardType === 'cashback' ? 'Cashback Balance:' : card.rewardType === 'miles' ? 'EDGE Miles:' : 'Reward Points:'}
                    </span>
                    <span className="font-bold text-sky-400">
                      {card.rewardPointsBalance.toLocaleString('en-IN')} {card.rewardType === 'cashback' ? '₹' : 'pts'}
                      {card.rewardType !== 'cashback' && (
                        <span className="text-slate-400 text-[10px] font-normal ml-1">
                          (~₹{Math.round(card.rewardPointsBalance * card.rewardPointValueInInr)})
                        </span>
                      )}
                    </span>
                  </div>

                  {card.gyftrMultiplier && (
                    <div className="flex items-center gap-1.5 text-amber-400/90">
                      <Gift className="w-3 h-3 shrink-0" />
                      <span className="truncate">{card.gyftrMultiplier}</span>
                    </div>
                  )}
                </div>

                {/* Milestone Progress (if configured) */}
                {card.milestones && card.milestones.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800">
                    {card.milestones.map(m => {
                      const mPercent = Math.min(100, Math.round((m.currentSpend / m.targetAmount) * 100));
                      return (
                        <div key={m.id} className="space-y-1">
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="text-slate-300 truncate max-w-[180px]">{m.rewardDesc}</span>
                            <span className="font-semibold text-sky-400">{mPercent}%</span>
                          </div>
                          <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden">
                            <div
                              className="bg-sky-400 h-full rounded-full"
                              style={{ width: `${mPercent}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[9px] text-slate-500">
                            <span>₹{(m.currentSpend / 1000).toFixed(0)}k spent</span>
                            <span>Target: ₹{(m.targetAmount / 1000).toFixed(0)}k</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Offline Vault Credentials Quick Bar */}
                <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-slate-300 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-emerald-400" />
                      <span>Vault Credentials</span>
                    </span>
                    {card.fullCardNumber ? (
                      <button
                        type="button"
                        onClick={() => toggleRevealCard(card.id)}
                        className="text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-0.5"
                      >
                        {isRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        <span>{isRevealed ? 'Mask' : 'Reveal'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setCardToEdit(card);
                          setIsCardModalOpen(true);
                        }}
                        className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add 16 Digits & CVV</span>
                      </button>
                    )}
                  </div>

                  {card.fullCardNumber ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyToClipboard(card.fullCardNumber!.replace(/\s+/g, ''), `card-${card.id}`)}
                        className="flex-1 py-1 px-2 rounded-lg bg-slate-800 hover:bg-slate-750 border border-slate-700/80 text-slate-200 flex items-center justify-center gap-1 font-mono text-[10px] transition-colors"
                        title="Copy Full 16-Digit Card Number"
                      >
                        {copiedKey === `card-${card.id}` ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-slate-400" />
                        )}
                        <span>{copiedKey === `card-${card.id}` ? 'Copied Number!' : 'Copy 16 Digits'}</span>
                      </button>

                      {card.cvv && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(card.cvv!, `cvv-${card.id}`)}
                          className="py-1 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-750 border border-slate-700/80 text-amber-300 flex items-center justify-center gap-1 font-mono text-[10px] transition-colors"
                          title="Copy CVV"
                        >
                          {copiedKey === `cvv-${card.id}` ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-400" />
                          )}
                          <span>{copiedKey === `cvv-${card.id}` ? 'Copied!' : `CVV: ${isRevealed ? card.cvv : '•••'}`}</span>
                        </button>
                      )}

                      {card.expiryMonth && card.expiryYear && (
                        <span className="py-1 px-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 font-mono text-[10px]">
                          {card.expiryMonth}/{card.expiryYear}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-500">
                      Store complete 16 digits & CVV to enable 1-click checkout copy.
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      setDefaultTxCardId(card.id);
                      setIsTxModalOpen(true);
                    }}
                    className="flex-1 py-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Swipe</span>
                  </button>

                  <button
                    onClick={() => {
                      setCardToEdit(card);
                      setIsCardModalOpen(true);
                    }}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
                    title="Edit Card Limits & Milestones"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => {
                      if (window.confirm(`Delete ${card.bank} ${card.cardName}?`)) {
                        onDeleteCard(card.id);
                      }
                    }}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/70 text-slate-400 hover:text-rose-400 transition-colors"
                    title="Delete Card"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

              </div>
            </div>
          );
        })}
      </div>

      {/* Transactions Section */}
      <div className="pt-4 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">Spend Ledger & Transaction History</h3>
            <p className="text-xs text-slate-400">All credit card spends parsed from email alerts or logged manually</p>
          </div>

          {/* Quick Filters - Responsive Mobile Stack */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={txSearchTerm}
                onChange={(e) => setTxSearchTerm(e.target.value)}
                placeholder="Search merchant..."
                className="w-full pl-8 pr-3 py-2 sm:py-1.5 bg-slate-900 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-slate-200 placeholder-slate-500 transition-colors"
              />
            </div>

            <div className="relative w-full sm:w-56">
              <select
                value={selectedCardId}
                onChange={(e) => setSelectedCardId(e.target.value)}
                className="w-full px-3 py-2 sm:py-1.5 bg-slate-900 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-slate-200 truncate pr-8 cursor-pointer appearance-none transition-colors"
                title="Filter by Credit Card"
              >
                <option value="all">All Cards ({creditCards.length})</option>
                {creditCards.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.bank.replace(' Bank', '')} {c.cardName} (••{c.last4})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Transactions Table / List */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          {filteredTransactions.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No transactions recorded for the selected filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/60 text-[11px] text-slate-400 uppercase border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Date & Time</th>
                    <th className="py-3 px-4 font-semibold">Merchant / Store</th>
                    <th className="py-3 px-4 font-semibold">Card Used</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Rewards Accrued</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount (₹)</th>
                    <th className="py-3 px-4 font-semibold text-center">Source</th>
                    <th className="py-3 px-4 font-semibold text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredTransactions.map(tx => (
                    <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                        {new Date(tx.date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">
                        {tx.merchant}
                      </td>
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                        <span className="font-medium">{tx.bank}</span>
                        <span className="text-slate-500 ml-1 font-mono">••{tx.last4}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td className="py-3 px-4 font-semibold text-sky-400 whitespace-nowrap">
                        +{tx.rewardPointsEarned} {tx.rewardType === 'cashback' ? '₹' : 'pts'}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-white whitespace-nowrap">
                        ₹{tx.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className="text-[10px] text-slate-400 px-2 py-0.5 rounded bg-slate-800 border border-slate-700/60">
                          {tx.source === 'email_parser' ? '✉️ Email Alert' : tx.source === 'sms_parser' ? '💬 SMS Alert' : '✍️ Manual'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="p-1 rounded text-slate-500 hover:text-rose-400 transition-colors"
                          title="Delete transaction and adjust spend"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Transaction Modal */}
      {isTxModalOpen && (
        <TransactionModal
          creditCards={creditCards}
          defaultCardId={defaultTxCardId}
          onClose={() => setIsTxModalOpen(false)}
          onSave={onSaveTransaction}
        />
      )}

      {/* Card Configuration Modal */}
      {isCardModalOpen && (
        <CardModal
          cardToEdit={cardToEdit}
          onClose={() => {
            setIsCardModalOpen(false);
            setCardToEdit(null);
          }}
          onSave={onSaveCard}
        />
      )}

    </div>
  );
};
