import React, { useState, useMemo } from 'react';
import { CreditCard, Transaction, SpendCategory } from '../types';
import { TransactionModal } from './TransactionModal';
import { CardModal } from './CardModal';
import { EditBillModal } from './EditBillModal';
import { formatINR, formatINRCompact, formatDateIndian, formatCardNumberMasked } from '../utils/formatters';
import { 
  CreditCard as CardIcon, 
  Plus, 
  Calendar, 
  CheckCircle2, 
  TrendingUp, 
  ShieldCheck, 
  Trash2, 
  Edit3, 
  Search, 
  Award, 
  Eye, 
  EyeOff, 
  Copy, 
  Check, 
  RotateCcw, 
  FileText, 
  Clock, 
  Mail,
  Upload,
  ArrowRight,
  Sparkles,
  AlertCircle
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
  onOpenBackup?: () => void;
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
  onOpenBackup,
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
      if (statementFilter === 'unbilled' && tx.isBilled === true) return false;
      if (statementFilter === 'billed' && tx.isBilled !== true) return false;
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
  }, [cardTxs, statementFilter, txCategoryFilter, txSearchTerm]);

  // Available categories
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach(t => set.add(t.category));
    return ['All', ...Array.from(set)];
  }, [transactions]);

  return (
    <div className="space-y-8">
      
      {/* 1. Top Level Financial Health KPI Cards */}
      <section aria-label="Financial Summary">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Cycle Spend */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Total Cycle Spend</span>
              <TrendingUp className="w-4 h-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {formatINR(totalStats.totalSpend)}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                <span>Limit: {formatINRCompact(totalStats.totalLimit)}</span>
                <span className={`font-semibold ${totalStats.overallUtilization > 30 ? 'text-amber-600' : 'text-emerald-700'}`}>
                  {totalStats.overallUtilization}% used
                </span>
              </div>
            </div>
          </div>

          {/* Statement Dues Pending */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Statement Dues</span>
              <Calendar className="w-4 h-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <div className={`text-2xl font-bold tracking-tight font-mono tabular-nums ${totalStats.totalStatementDue > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                {formatINR(totalStats.totalStatementDue)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {totalStats.totalStatementDue > 0 ? 'Outstanding across statement cycles' : 'All credit card bills paid'}
              </div>
            </div>
          </div>

          {/* Available Credit Pool */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Available Credit Buffer</span>
              <ShieldCheck className="w-4 h-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {formatINR(Math.max(0, totalStats.totalLimit - totalStats.totalSpend))}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Across {creditCards.length} active credit cards
              </div>
            </div>
          </div>

          {/* Rewards Valuation */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Rewards Valuation</span>
              <Award className="w-4 h-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                ~{formatINR(Math.round(totalStats.totalPointsValue))}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Redeemable for vouchers & travel
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 2. Action Bar & Section Header */}
      <section className="space-y-4" aria-label="Card Deck Management">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Your Credit Cards
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage billing cycles, spend limits, and 1-click checkout credentials ({creditCards.length} Cards)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {onOpenBackup && (
              <button
                onClick={onOpenBackup}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                title="Upload JSON file to recover cards & ledger"
              >
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Upload JSON</span>
              </button>
            )}

            <button
              onClick={onOpenEmailHub}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
              title="Connect Gmail to sync alerts"
            >
              <Mail className="w-3.5 h-3.5 text-slate-500" />
              <span>Sync Gmail</span>
            </button>

            <button
              onClick={() => {
                setDefaultTxCardId(creditCards[0]?.id);
                setIsTxModalOpen(true);
              }}
              className="px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Swipe</span>
            </button>

            <button
              onClick={() => {
                setCardToEdit(null);
                setIsCardModalOpen(true);
              }}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Credit Card</span>
            </button>
          </div>
        </div>

        {/* Empty State */}
        {creditCards.length === 0 ? (
          <div className="p-8 rounded-xl bg-white border border-dashed border-slate-300 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
              <CardIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">No Credit Cards in Vault</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Add your Indian credit cards (HDFC, ICICI, Axis, SBI, Amex, OneCard & 50+ more) to track billing dates, spend limits, and credentials.
              </p>
            </div>
            <button
              onClick={() => {
                setCardToEdit(null);
                setIsCardModalOpen(true);
              }}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Card</span>
            </button>
          </div>
        ) : (
          /* Cards Grid: Clean, Light Executive Card Aesthetics */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {creditCards.map(card => {
              const isRevealed = revealedCardIds[card.id] || false;
              const utilization = card.creditLimit > 0 ? (card.currentSpend / card.creditLimit) * 100 : 0;
              const availableLimit = Math.max(0, card.creditLimit - card.currentSpend);

              return (
                <div
                  key={card.id}
                  className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
                >
                  {/* Top Card Face Header */}
                  <div className="p-4 bg-slate-50/70 border-b border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 tracking-tight">
                          {card.bank}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 px-1.5 py-0.5 rounded bg-white border border-slate-200">
                          {card.network}
                        </span>
                      </div>

                      {card.fullCardNumber && (
                        <button
                          type="button"
                          onClick={() => toggleRevealCard(card.id)}
                          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                          title={isRevealed ? "Hide Card Details" : "Reveal 16 Digits & CVV"}
                          aria-label="Toggle card details reveal"
                        >
                          {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>

                    <div className="mt-2 flex items-baseline justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 truncate">
                          {card.cardName}
                        </h3>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 font-mono">
                          <span>
                            {card.fullCardNumber && isRevealed
                              ? card.fullCardNumber
                              : formatCardNumberMasked(card.last4)}
                          </span>
                          {card.fullCardNumber && (
                            <button
                              type="button"
                              onClick={() => copyToClipboard(card.fullCardNumber!.replace(/\s/g, ''), `num-${card.id}`)}
                              className="text-slate-400 hover:text-slate-700 transition-colors"
                              title="Copy 16-digit card number"
                            >
                              {copiedKey === `num-${card.id}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-medium block">Available</span>
                        <span className="text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                          {formatINR(availableLimit)}
                        </span>
                      </div>
                    </div>

                    {/* Spend Utilization Bar */}
                    <div className="mt-3">
                      <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            utilization <= 30
                              ? 'bg-emerald-600'
                              : utilization <= 50
                              ? 'bg-amber-500'
                              : 'bg-rose-600'
                          }`}
                          style={{ width: `${Math.min(100, utilization)}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1">
                        <span>Spend: {formatINR(card.currentSpend)}</span>
                        <span>{Math.round(utilization)}% of {formatINRCompact(card.creditLimit)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Body & Operational Details */}
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between text-xs">
                    
                    {/* Billing Cycle Indicators */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 bg-slate-50/70 p-2 rounded-lg border border-slate-100">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-medium block">Statement Day</span>
                        <span className="font-semibold text-slate-900">{card.billingDay}th of month</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-medium block">Payment Due</span>
                        <span className="font-semibold text-amber-700">{card.dueDay}th of month</span>
                      </div>
                    </div>

                    {/* Statement Amount Due Banner with Undo & Edit Capability */}
                    {card.statementDueAmount > 0 ? (
                      <div className="p-2.5 rounded-lg bg-amber-50/80 border border-amber-200 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-amber-800 tracking-wider block">Statement Due</span>
                          <span className="font-bold text-amber-900 text-sm font-mono tabular-nums">
                            {formatINR(card.statementDueAmount)}
                          </span>
                          {card.minimumDue > 0 && (
                            <span className="text-[10px] text-slate-500 block">Min: {formatINR(card.minimumDue)}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => setCardForEditBill(card)}
                            className="p-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium transition-colors"
                            title="Edit statement due amount"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                          </button>
                          <button
                            onClick={() => onPayBill(card.id)}
                            className="px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
                            title="Mark bill as paid (you can undo anytime)"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Pay Bill</span>
                          </button>
                        </div>
                      </div>
                    ) : card.lastBillPayment ? (
                      <div className="p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-xs font-semibold text-emerald-900 block truncate">
                              Paid {formatINR(card.lastBillPayment.amount)}
                            </span>
                            <span className="text-[10px] text-slate-500 block truncate">
                              Cleared on {formatDateIndian(card.lastBillPayment.paidAt, { showYear: false })}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => onUndoPayBill(card.id)}
                            className="px-2 py-1 rounded-md bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
                            title="Undo this payment and restore statement dues"
                          >
                            <RotateCcw className="w-3 h-3 text-amber-700" />
                            <span>Undo</span>
                          </button>
                          <button
                            onClick={() => setCardForEditBill(card)}
                            className="p-1 rounded-md bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs transition-colors"
                            title="Edit Statement Bill"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>No pending cycle dues</span>
                        </div>
                        <button
                          onClick={() => setCardForEditBill(card)}
                          className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3 text-slate-500" />
                          <span>Set Bill</span>
                        </button>
                      </div>
                    )}

                    {/* Rewards & Gyftr Multiplier Info */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                      <span>Reward Balance:</span>
                      <span className="font-semibold text-slate-900 font-mono">
                        {card.rewardPointsBalance.toLocaleString('en-IN')} {card.rewardType === 'cashback' ? '₹' : 'pts'}
                        {card.rewardType !== 'cashback' && (
                          <span className="text-slate-400 font-normal ml-1">
                            (~{formatINR(Math.round(card.rewardPointsBalance * card.rewardPointValueInInr))})
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Stored Credentials Vault Strip (1-Click Copy) */}
                    {card.fullCardNumber && (
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(card.fullCardNumber!.replace(/\s/g, ''), `card-${card.id}`)}
                          className="py-0.5 px-2 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-mono flex items-center gap-1 transition-colors"
                          title="Copy 16 Digits"
                        >
                          {copiedKey === `card-${card.id}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-400" />
                          )}
                          <span>{copiedKey === `card-${card.id}` ? 'Copied' : '16 Digits'}</span>
                        </button>

                        {card.cvv && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(card.cvv!, `cvv-${card.id}`)}
                            className="py-0.5 px-2 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-mono flex items-center gap-1 transition-colors"
                            title="Copy CVV"
                          >
                            {copiedKey === `cvv-${card.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-slate-400" />
                            )}
                            <span>CVV: {isRevealed ? card.cvv : '•••'}</span>
                          </button>
                        )}

                        {card.expiryMonth && card.expiryYear && (
                          <span className="py-0.5 px-2 rounded bg-slate-100 text-slate-500 font-mono text-[10px]">
                            {card.expiryMonth}/{card.expiryYear}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Bottom Action Buttons */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => {
                          setDefaultTxCardId(card.id);
                          setIsTxModalOpen(true);
                        }}
                        className="flex-1 py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Log Swipe</span>
                      </button>

                      <button
                        onClick={() => {
                          setCardToEdit(card);
                          setIsCardModalOpen(true);
                        }}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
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
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
        )}
      </section>

      {/* 3. Bank Website Style Transactions & Statement Sector */}
      <section className="space-y-4" aria-label="Transaction Ledger">
        
        {/* Ledger Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Statement & Spend Ledger
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Organized credit card-wise with live Billed statements vs Unbilled cycle spends
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenEmailHub}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5 text-slate-500" />
              <span>Gmail Bank Sync</span>
            </button>

            <button
              onClick={onOpenActions}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
              title="Recent Actions & Undo"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Undo ({actionsCount})</span>
            </button>
          </div>
        </div>

        {/* Card Selector Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <button
            onClick={() => setSelectedCardId('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
              selectedCardId === 'all'
                ? 'bg-slate-900 text-white font-semibold'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            All Cards ({transactions.length})
          </button>

          {creditCards.map(c => {
            const isSelected = selectedCardId === c.id;
            const count = transactions.filter(t => t.cardId === c.id).length;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCardId(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                }`}
              >
                <span>{c.bank.replace(' Bank', '')} {c.cardName}</span>
                <span className="font-mono text-[11px] opacity-70">••{c.last4}</span>
                <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Statement Status Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-medium block">Unbilled Spends (Current Cycle)</span>
            <span className="text-base font-bold text-slate-900 font-mono tabular-nums block mt-0.5">
              {formatINR(unbilledTotal)}
            </span>
            <span className="text-[11px] text-slate-500">
              {unbilledTxs.length} transactions pending next statement
            </span>
          </div>

          <div className="border-t sm:border-t-0 sm:border-l border-slate-100 sm:pl-3.5 pt-2 sm:pt-0">
            <span className="text-[10px] text-slate-400 uppercase font-medium block">Statement Due Amount</span>
            <span className="text-base font-bold text-amber-700 font-mono tabular-nums block mt-0.5">
              {formatINR(currentCard ? currentCard.statementDueAmount : totalStats.totalStatementDue)}
            </span>
            <span className="text-[11px] text-slate-500">
              {currentCard ? `Due on ${currentCard.dueDay}th of month` : 'Cumulative across cards'}
            </span>
          </div>

          <div className="border-t sm:border-t-0 sm:border-l border-slate-100 sm:pl-3.5 pt-2 sm:pt-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-medium block">Statement Cycle</span>
              <span className="text-xs font-semibold text-slate-900 block mt-0.5">
                {currentCard ? `Generates on ${currentCard.billingDay}th` : 'Individual card cycles'}
              </span>
            </div>
            {currentCard && (
              <button
                onClick={() => setCardForEditBill(currentCard)}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3 h-3" />
                <span>Edit Bill</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls: Segmented View + Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          
          {/* Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium self-start">
            <button
              onClick={() => setStatementFilter('all')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                statementFilter === 'all'
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({cardTxs.length})
            </button>
            <button
              onClick={() => setStatementFilter('unbilled')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                statementFilter === 'unbilled'
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Unbilled ({unbilledTxs.length})
            </button>
            <button
              onClick={() => setStatementFilter('billed')}
              className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                statementFilter === 'billed'
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Billed ({billedTxs.length})
            </button>
          </div>

          {/* Search & Category Filter */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={txSearchTerm}
                onChange={(e) => setTxSearchTerm(e.target.value)}
                placeholder="Search merchant, card..."
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <select
              value={txCategoryFilter}
              onChange={(e) => setTxCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
            >
              {availableCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

        </div>

        {/* Transactions Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          {filteredTransactions.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 space-y-2">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-700">No Transactions Found</p>
              <p className="text-slate-400 max-w-xs mx-auto">
                No swipes matched your current filter. You can log a swipe manually or sync from Gmail.
              </p>
              <button
                onClick={() => {
                  setDefaultTxCardId(creditCards[0]?.id);
                  setIsTxModalOpen(true);
                }}
                className="mt-2 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Swipe</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Merchant & Category</th>
                    <th className="py-2.5 px-4">Card Used</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                    <th className="py-2.5 px-4 text-right">Reward</th>
                    <th className="py-2.5 px-4 text-center">Cycle Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map(tx => (
                    <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 text-slate-600 font-mono whitespace-nowrap">
                        {formatDateIndian(tx.date, { showYear: false })}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{tx.merchant}</div>
                        <div className="text-[11px] text-slate-400">{tx.category}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        <div>{tx.bank.replace(' Bank', '')} {tx.cardName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">••{tx.last4}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono tabular-nums whitespace-nowrap">
                        {formatINR(tx.amount)}
                      </td>
                      <td className="py-3 px-4 text-right text-emerald-700 font-mono whitespace-nowrap">
                        +{tx.rewardPointsEarned} {tx.rewardType === 'cashback' ? '₹' : 'pts'}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {onToggleTxBilled ? (
                          <button
                            onClick={() => onToggleTxBilled(tx.id)}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer border ${
                              tx.isBilled
                                ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            }`}
                            title="Click to toggle between Billed and Unbilled"
                          >
                            {tx.isBilled ? 'Billed in Statement' : 'Unbilled (Current)'}
                          </button>
                        ) : (
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            tx.isBilled
                              ? 'bg-slate-100 text-slate-700 border-slate-300'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}>
                            {tx.isBilled ? 'Billed' : 'Unbilled'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete swipe of ${formatINR(tx.amount)} at ${tx.merchant}?`)) {
                              onDeleteTransaction(tx.id);
                            }
                          }}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete transaction"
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

      </section>

      {/* Modals */}
      {isTxModalOpen && (
        <TransactionModal
          creditCards={creditCards}
          defaultCardId={defaultTxCardId}
          onClose={() => setIsTxModalOpen(false)}
          onSave={onSaveTransaction}
        />
      )}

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

      {cardForEditBill && (
        <EditBillModal
          card={cardForEditBill}
          isOpen={true}
          onClose={() => setCardForEditBill(null)}
          onSave={onUpdateBill}
          onUndoPayment={onUndoPayBill}
        />
      )}

    </div>
  );
};
