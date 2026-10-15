import React, { useState, useMemo } from 'react';
import { CreditCard, Transaction, SpendCategory } from '../types';
import { TransactionModal } from './TransactionModal';
import { CardModal } from './CardModal';
import { EditBillModal } from './EditBillModal';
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
  Zap,
  RotateCcw,
  FileText,
  Clock,
  ArrowUpRight,
  ExternalLink
} from 'lucide-react';

interface CreditCardTrackerProps {
  creditCards: CreditCard[];
  transactions: Transaction[];
  onSaveCard: (card: CreditCard) => void;
  onDeleteCard: (cardId: string) => void;
  onSaveTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (txId: string) => void;
  onToggleTxBilled?: (txId: string) => void;
  onPayBill: (cardId: string) => void;
  onUndoPayBill: (cardId: string) => void;
  onUpdateBill: (cardId: string, statementDue: number, minimumDue: number, currentSpend: number, billingDay: number, dueDay: number) => void;
  onOpenEmailHub: () => void;
  onOpenActions: () => void;
  actionsCount: number;
}

export const CreditCardTracker: React.FC<CreditCardTrackerProps> = ({
  creditCards,
  transactions,
  onSaveCard,
  onDeleteCard,
  onSaveTransaction,
  onDeleteTransaction,
  onToggleTxBilled,
  onPayBill,
  onUndoPayBill,
  onUpdateBill,
  onOpenEmailHub,
  onOpenActions,
  actionsCount,
}) => {
  // Card-wise filtering in ledger
  const [selectedCardId, setSelectedCardId] = useState<string>('all');
  
  // Bank statement view: Billed vs Unbilled filter
  const [statementFilter, setStatementFilter] = useState<'all' | 'unbilled' | 'billed'>('all');
  const [txSearchTerm, setTxSearchTerm] = useState('');
  const [txCategoryFilter, setTxCategoryFilter] = useState<string>('All');

  // Modals state
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [cardToEdit, setCardToEdit] = useState<CreditCard | null>(null);
  const [cardForEditBill, setCardForEditBill] = useState<CreditCard | null>(null);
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

  // Overall financial calculations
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

  // Selected card reference
  const currentCard = useMemo(() => {
    if (selectedCardId === 'all') return null;
    return creditCards.find(c => c.id === selectedCardId) || null;
  }, [creditCards, selectedCardId]);

  // Card-wise transactions & statement metrics
  const cardTxs = useMemo(() => {
    if (selectedCardId === 'all') return transactions;
    return transactions.filter(t => t.cardId === selectedCardId);
  }, [transactions, selectedCardId]);

  const unbilledTxs = useMemo(() => {
    return cardTxs.filter(t => t.isBilled !== true);
  }, [cardTxs]);

  const billedTxs = useMemo(() => {
    return cardTxs.filter(t => t.isBilled === true);
  }, [cardTxs]);

  const unbilledTotal = useMemo(() => {
    return unbilledTxs.reduce((sum, t) => sum + t.amount, 0);
  }, [unbilledTxs]);

  const billedTotal = useMemo(() => {
    return billedTxs.reduce((sum, t) => sum + t.amount, 0);
  }, [billedTxs]);

  // Filtered transactions for the ledger view
  const filteredTransactions = useMemo(() => {
    return cardTxs.filter(tx => {
      // Billed vs Unbilled filter
      if (statementFilter === 'unbilled' && tx.isBilled === true) return false;
      if (statementFilter === 'billed' && tx.isBilled !== true) return false;

      // Category filter
      if (txCategoryFilter !== 'All' && tx.category !== txCategoryFilter) return false;

      // Search term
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
  }, [cardTxs, statementFilter, txCategoryFilter, txSearchTerm]);

  // Available categories
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach(t => set.add(t.category));
    return ['All', ...Array.from(set)];
  }, [transactions]);

  // Card background gradients
  const getCardGradient = (theme: CreditCard['themeColor']) => {
    switch (theme) {
      case 'black':
        return 'from-slate-950 via-zinc-900 to-black border-zinc-700/80 text-amber-200/90 shadow-zinc-950/50';
      case 'violet':
        return 'from-purple-950 via-slate-900 to-violet-950 border-purple-700/60 text-purple-200 shadow-purple-950/40';
      case 'blue':
        return 'from-blue-950 via-slate-900 to-cyan-950 border-blue-700/60 text-blue-200 shadow-blue-950/40';
      case 'emerald':
        return 'from-emerald-950 via-slate-900 to-teal-950 border-emerald-700/60 text-emerald-200 shadow-emerald-950/40';
      case 'rose':
        return 'from-rose-950 via-slate-900 to-pink-950 border-rose-700/60 text-rose-200 shadow-rose-950/40';
      case 'amber':
        return 'from-amber-950 via-slate-900 to-yellow-950 border-amber-700/60 text-amber-200 shadow-amber-950/40';
      default:
        return 'from-slate-900 via-zinc-900 to-slate-950 border-slate-700 text-slate-200 shadow-slate-950/40';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Level Financial Health KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Spend & Utilization */}
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Cycle Spend</span>
            <TrendingUp className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            ₹{totalStats.totalSpend.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Limit: ₹{(totalStats.totalLimit / 100000).toFixed(1)}L</span>
            <span className={`font-semibold ${totalStats.overallUtilization > 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {totalStats.overallUtilization}% used
            </span>
          </div>
        </div>

        {/* Statement Dues Pending */}
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Statement Dues</span>
            <Calendar className="w-4 h-4 text-amber-400" />
          </div>
          <div className={`mt-2 text-2xl font-bold ${totalStats.totalStatementDue > 0 ? 'text-amber-300' : 'text-emerald-400'}`}>
            ₹{totalStats.totalStatementDue.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {totalStats.totalStatementDue > 0 ? 'Outstanding across statement cycles' : 'All credit card bills paid ✓'}
          </div>
        </div>

        {/* Available Credit Pool */}
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Available Credit</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-400">
            ₹{Math.max(0, totalStats.totalLimit - totalStats.totalSpend).toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Active credit buffer across {creditCards.length} cards
          </div>
        </div>

        {/* Rewards Valuation */}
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
          <span className="text-sm font-bold text-slate-200">Your Indian Credit Cards</span>
          <span className="text-xs text-slate-500 font-medium">({creditCards.length} Cards in Vault)</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Direct Gmail Sync Button */}
          <button
            onClick={onOpenEmailHub}
            className="flex-1 sm:flex-initial px-3.5 py-2 bg-gradient-to-r from-indigo-600/90 to-blue-600/90 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm shadow-indigo-950/40"
            title="Connect Google Gmail to extract transactions and statements"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Connect / Sync Gmail</span>
          </button>
          
          <button
            onClick={() => {
              setDefaultTxCardId(creditCards[0]?.id);
              setIsTxModalOpen(true);
            }}
            className="flex-1 sm:flex-initial px-3.5 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Log Swipe</span>
          </button>

          <button
            onClick={() => {
              setCardToEdit(null);
              setIsCardModalOpen(true);
            }}
            className="flex-1 sm:flex-initial px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-950/40"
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
              className="flex flex-col rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/90 shadow-xl transition-all duration-300 hover:border-slate-700 hover:shadow-2xl"
            >
              {/* Credit Card Physical Replica Header */}
              <div
                className={`p-5 relative bg-gradient-to-br ${getCardGradient(card.themeColor)} border-b transition-colors`}
              >
                {/* Chip & Contactless Icons */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-6 rounded-md bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 border border-amber-600/60 shadow-inner flex items-center justify-center">
                      <div className="w-5 h-4 border border-amber-800/40 rounded-sm grid grid-cols-2 gap-0.5 p-0.5">
                        <div className="bg-amber-700/20 rounded-[1px]" />
                        <div className="bg-amber-700/20 rounded-[1px]" />
                      </div>
                    </div>
                    {/* Contactless Wave */}
                    <div className="text-slate-400/80 font-mono text-xs rotate-90 tracking-tighter">
                      ))))
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-black tracking-wider uppercase px-2 py-0.5 rounded bg-black/40 border border-white/10 backdrop-blur-sm text-white">
                      {card.network}
                    </span>
                    {card.fullCardNumber && (
                      <button
                        type="button"
                        onClick={() => toggleRevealCard(card.id)}
                        className="p-1 rounded-lg bg-black/40 hover:bg-black/60 text-slate-300 hover:text-white border border-white/10 transition-colors"
                        title={isRevealed ? "Hide Card Details" : "Reveal 16 Digits & CVV"}
                      >
                        {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-amber-300" />}
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Number on Face */}
                <div className="mt-4 flex items-center justify-between">
                  <div className="font-mono tracking-widest text-sm text-slate-100 font-semibold drop-shadow">
                    {card.fullCardNumber && isRevealed ? (
                      card.fullCardNumber
                    ) : (
                      `•••• •••• •••• ${card.last4}`
                    )}
                  </div>
                  {card.fullCardNumber && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(card.fullCardNumber!.replace(/\s/g, ''), `full-${card.id}`)}
                      className="p-1 text-slate-400 hover:text-white transition-colors"
                      title="Copy Card Number"
                    >
                      {copiedKey === `full-${card.id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {/* Bank & Variant Name */}
                <div className="mt-2 flex items-end justify-between">
                  <div>
                    <h3 className="font-black text-sm text-white tracking-tight drop-shadow">
                      {card.bank}
                    </h3>
                    <p className="text-[11px] text-slate-300 font-medium">
                      {card.cardName}
                    </p>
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
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between text-xs bg-slate-900/90">
                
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

                {/* Statement Amount Due Banner with Undo & Edit Capability */}
                {card.statementDueAmount > 0 ? (
                  <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-800/60 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-amber-400/90 block">Bill Due</span>
                      <span className="font-bold text-amber-300 text-sm">
                        ₹{card.statementDueAmount.toLocaleString('en-IN')}
                      </span>
                      {card.minimumDue > 0 && (
                        <span className="text-[10px] text-slate-400 block">Min: ₹{card.minimumDue.toLocaleString('en-IN')}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => setCardForEditBill(card)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
                        title="Edit Statement Bill"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onPayBill(card.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-sm"
                        title="Pay bill and clear dues (can be undone anytime)"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Pay Bill</span>
                      </button>
                    </div>
                  </div>
                ) : card.lastBillPayment ? (
                  <div className="p-2.5 rounded-xl bg-emerald-950/25 border border-emerald-850/60 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-emerald-300 block truncate">
                          Paid ₹{card.lastBillPayment.amount.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate">
                          Cleared on {new Date(card.lastBillPayment.paidAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => onUndoPayBill(card.id)}
                        className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                        title="Undo this payment and restore statement dues"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Undo</span>
                      </button>
                      <button
                        onClick={() => setCardForEditBill(card)}
                        className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
                        title="Edit Statement Bill"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-2 rounded-xl bg-emerald-950/20 border border-emerald-900/40 text-[11px] text-emerald-400 flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>No pending dues for this cycle.</span>
                    </div>
                    <button
                      onClick={() => setCardForEditBill(card)}
                      className="text-[10px] text-sky-400 hover:text-sky-300 font-semibold underline underline-offset-2 shrink-0"
                    >
                      Set Bill
                    </button>
                  </div>
                )}

                {/* Rewards Balance & Gyftr Advantage */}
                <div className="space-y-1 text-[11px]">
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

                {/* Stored Credentials Vault Strip (1-Click Copy) */}
                <div className="pt-2 border-t border-slate-800/80">
                  {card.fullCardNumber ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => copyToClipboard(card.fullCardNumber!.replace(/\s/g, ''), `card-${card.id}`)}
                        className="py-1 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-750 border border-slate-700/80 text-slate-200 flex items-center gap-1 font-mono text-[10px] transition-colors"
                        title="Copy 16 Digits"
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

      {/* Bank Website Style Transactions & Statement Sector */}
      <div className="pt-6 space-y-4">
        
        {/* Section Header with Gmail Sync integration */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-white tracking-tight">
                Card Statement & Spend Ledger
              </h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                Bank Portal View
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Organized credit card wise with live Billed statements vs Unbilled cycle spends
            </p>
          </div>

          {/* Connect / Sync Gmail Button right in transaction sector */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenEmailHub}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-sky-500/50 text-slate-200 text-xs font-semibold rounded-xl flex items-center gap-2 transition-all shadow-sm"
              title="Connect Google Gmail to extract card alerts & statement passwords"
            >
              <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center text-[10px] font-black text-rose-600 shadow-sm">
                G
              </div>
              <span>Gmail Bank Sync</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </button>

            <button
              onClick={onOpenActions}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors"
              title="View recent actions or delete mistakes"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Undo Actions ({actionsCount})</span>
            </button>
          </div>
        </div>

        {/* 1. Credit Card Selector Pills (Bank Portal Style) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none max-w-full">
          <button
            onClick={() => setSelectedCardId('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
              selectedCardId === 'all'
                ? 'bg-sky-600 text-white shadow-md shadow-sky-950/40'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            All Cards ({transactions.length})
          </button>

          {creditCards.map(c => {
            const isSelected = selectedCardId === c.id;
            const cardTxCount = transactions.filter(t => t.cardId === c.id).length;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCardId(c.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 transition-all shrink-0 border ${
                  isSelected
                    ? 'bg-slate-800 text-white border-sky-500 shadow-sm'
                    : 'bg-slate-900 text-slate-400 hover:text-white border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                <span>{c.bank.replace(' Bank', '')} {c.cardName}</span>
                <span className="font-mono text-[10px] text-slate-500">••{c.last4}</span>
                <span className="px-1.5 py-0.2 rounded bg-black/40 text-[10px] font-bold text-slate-300">
                  {cardTxCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* 2. Bank Statement Summary Metrics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Unbilled Spends (Current Cycle)
              </span>
              <span className="text-lg font-bold text-emerald-400">
                ₹{unbilledTotal.toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-slate-500 block">
                {unbilledTxs.length} transactions pending next statement
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t sm:border-t-0 sm:border-l border-slate-800 sm:pl-4 pt-2 sm:pt-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Last Statement Due Bill
              </span>
              <span className="text-lg font-bold text-amber-300">
                ₹{(currentCard ? currentCard.statementDueAmount : totalStats.totalStatementDue).toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-slate-500 block">
                {currentCard ? `Payment due on ${currentCard.dueDay}th of month` : 'Cumulative across cards'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t sm:border-t-0 sm:border-l border-slate-800 sm:pl-4 pt-2 sm:pt-0">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Statement Cycle Status
              </span>
              <span className="text-xs font-semibold text-slate-200 block mt-0.5">
                {currentCard ? `Statement generates on ${currentCard.billingDay}th` : 'Individual card cycles'}
              </span>
            </div>

            {currentCard && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setCardForEditBill(currentCard)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <Edit3 className="w-3 h-3 text-sky-400" />
                  <span>Edit Bill</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 3. Billed vs Unbilled Tabs & Filter Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          
          {/* Bank Tabs: Unbilled vs Billed vs All */}
          <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl max-w-full overflow-x-auto text-xs shrink-0">
            <button
              onClick={() => setStatementFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors shrink-0 ${
                statementFilter === 'all'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Ledger ({cardTxs.length})
            </button>

            <button
              onClick={() => setStatementFilter('unbilled')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors shrink-0 ${
                statementFilter === 'unbilled'
                  ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-emerald-300'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Unbilled Spends ({unbilledTxs.length})</span>
            </button>

            <button
              onClick={() => setStatementFilter('billed')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors shrink-0 ${
                statementFilter === 'billed'
                  ? 'bg-sky-600/30 text-sky-300 border border-sky-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-sky-300'
              }`}
            >
              <FileText className="w-3 h-3 text-sky-400" />
              <span>Billed in Statement ({billedTxs.length})</span>
            </button>
          </div>

          {/* Quick Filters - Responsive Mobile Stack without Overflow */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-full min-w-0">
            {/* Search Input */}
            <div className="relative w-full sm:w-44 min-w-0">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={txSearchTerm}
                onChange={(e) => setTxSearchTerm(e.target.value)}
                placeholder="Search merchant..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-slate-200 placeholder-slate-500 transition-colors"
              />
            </div>

            {/* Category Dropdown */}
            <div className="relative w-full sm:w-36 min-w-0">
              <select
                value={txCategoryFilter}
                onChange={(e) => setTxCategoryFilter(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-slate-200 truncate pr-6 cursor-pointer appearance-none transition-colors"
                title="Filter by Category"
              >
                {availableCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* 4. Transactions Table / List */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          {filteredTransactions.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 space-y-2">
              <p>No transactions found for the selected {statementFilter} filter.</p>
              <button
                onClick={() => {
                  setDefaultTxCardId(selectedCardId !== 'all' ? selectedCardId : creditCards[0]?.id);
                  setIsTxModalOpen(true);
                }}
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Log New Transaction</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto max-w-full">
              <table className="w-full text-left text-xs text-slate-300 min-w-[640px]">
                <thead className="bg-slate-950/70 text-[11px] text-slate-400 uppercase border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Date & Time</th>
                    <th className="py-3 px-4 font-semibold">Merchant / Store</th>
                    <th className="py-3 px-4 font-semibold">Card Used</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Rewards</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount (₹)</th>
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
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleTxBilled && onToggleTxBilled(tx.id)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 transition-colors ${
                            tx.isBilled
                              ? 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
                              : 'bg-emerald-950/70 text-emerald-400 border border-emerald-800/70 hover:bg-emerald-900/60'
                          }`}
                          title="Click to toggle between Billed & Unbilled"
                        >
                          {tx.isBilled ? (
                            <>
                              <FileText className="w-2.5 h-2.5 text-slate-400" />
                              <span>Billed (Statement)</span>
                            </>
                          ) : (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                              <span>Unbilled</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-amber-300">
                        +{tx.rewardPointsEarned} {tx.rewardType === 'cashback' ? '₹' : 'RP'}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-white whitespace-nowrap">
                        ₹{tx.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                          title="Delete Transaction (can be undone in Actions)"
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
          onClose={() => setIsTxModalOpen(false)}
          creditCards={creditCards}
          defaultCardId={defaultTxCardId}
          onSave={onSaveTransaction}
        />
      )}

      {/* Card Modal for Add/Edit */}
      {isCardModalOpen && (
        <CardModal
          onClose={() => setIsCardModalOpen(false)}
          cardToEdit={cardToEdit}
          onSave={onSaveCard}
        />
      )}

      {/* Edit Statement Bill Modal */}
      {cardForEditBill && (
        <EditBillModal
          card={cardForEditBill}
          isOpen={!!cardForEditBill}
          onClose={() => setCardForEditBill(null)}
          onSave={onUpdateBill}
          onUndoPayment={onUndoPayBill}
        />
      )}

    </div>
  );
};
