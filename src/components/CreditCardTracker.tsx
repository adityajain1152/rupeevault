import React, { useState, useMemo } from 'react';
import { CreditCard, Transaction, CardStatement } from '../types';
import { TransactionModal } from './TransactionModal';
import { CardModal } from './CardModal';
import { StatementUploadModal } from './StatementUploadModal';
import { PdfViewerModal } from './PdfViewerModal';
import { formatINR, formatDateIndian, formatCardNumberMasked } from '../utils/formatters';
import { 
  CreditCard as CardIcon, 
  Plus, 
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
  Upload,
  Lock,
  FileUp
} from 'lucide-react';

interface CreditCardTrackerProps {
  creditCards: CreditCard[];
  transactions: Transaction[];
  statements: CardStatement[];
  onSaveCard: (card: CreditCard) => void;
  onDeleteCard: (cardId: string) => void;
  onSaveTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (txId: string) => void;
  onToggleTxBilled?: (txId: string) => void;
  onSaveStatement: (statement: CardStatement, importedTransactions: Transaction[]) => void;
  onDeleteStatement: (statementId: string) => void;
  onOpenActions: () => void;
  actionsCount: number;
  onOpenBackup?: () => void;
}

export const CreditCardTracker: React.FC<CreditCardTrackerProps> = ({
  creditCards,
  transactions,
  statements,
  onSaveCard,
  onDeleteCard,
  onSaveTransaction,
  onDeleteTransaction,
  onToggleTxBilled,
  onSaveStatement,
  onDeleteStatement,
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
  const [defaultTxCardId, setDefaultTxCardId] = useState<string | undefined>(undefined);
  const [isUploadStatementOpen, setIsUploadStatementOpen] = useState(false);
  const [defaultStatementCardId, setDefaultStatementCardId] = useState<string | undefined>(undefined);
  const [activePdfStatement, setActivePdfStatement] = useState<CardStatement | null>(null);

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
    let totalPointsValue = 0;

    creditCards.forEach(c => {
      totalLimit += c.creditLimit;
      totalPointsValue += (c.rewardPointsBalance || 0) * (c.rewardPointValueInInr || 1.0);
    });

    return {
      totalLimit,
      totalPointsValue,
    };
  }, [creditCards]);

  // Selected card reference
  const currentCard = useMemo(() => {
    if (selectedCardId === 'all') return null;
    return creditCards.find(c => c.id === selectedCardId) || null;
  }, [creditCards, selectedCardId]);

  // Card-wise statements
  const cardStatements = useMemo(() => {
    if (selectedCardId === 'all') return statements;
    return statements.filter(s => s.cardId === selectedCardId);
  }, [statements, selectedCardId]);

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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          {/* Total Credit Limit */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Total Credit Limit</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {formatINR(totalStats.totalLimit)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Across {creditCards.length} active credit card{creditCards.length === 1 ? '' : 's'}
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
                Redeemable for vouchers &amp; travel
              </div>
            </div>
          </div>

          {/* Uploaded Statement PDFs */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Uploaded Statements</span>
              <FileText className="w-4 h-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {statements.length} PDF{statements.length === 1 ? '' : 's'}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {transactions.length} ledger transactions tracked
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
              Manage credit limits, statement PDFs, and 1-click checkout credentials ({creditCards.length} Cards)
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
              onClick={() => {
                setDefaultStatementCardId(selectedCardId !== 'all' ? selectedCardId : creditCards[0]?.id);
                setIsUploadStatementOpen(true);
              }}
              disabled={creditCards.length === 0}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5 disabled:opacity-50"
              title="Manually upload a credit card statement PDF"
            >
              <FileUp className="w-3.5 h-3.5 text-slate-500" />
              <span>Upload Statement PDF</span>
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
              const thisCardStatements = statements.filter(s => s.cardId === card.id);
              const hasCredentials = Boolean(
                card.fullCardNumber || card.cvv || (card.expiryMonth && card.expiryYear)
              );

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

                      {(card.fullCardNumber || card.cvv) && (
                        <button
                          type="button"
                          onClick={() => toggleRevealCard(card.id)}
                          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                          title={isRevealed ? "Hide Card Details" : "Reveal 16 Digits & CVV"}
                          aria-label="Toggle card details reveal"
                        >
                          {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>

                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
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
                              className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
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

                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-slate-400 uppercase font-medium block">Credit Limit</span>
                        <span className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                          {formatINR(card.creditLimit)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Body & Operational Details */}
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between text-xs">
                    
                    {/* Billing Cycle Indicators */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 bg-slate-50/70 p-2.5 rounded-lg border border-slate-100">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-medium block">Statement Day</span>
                        <span className="font-semibold text-slate-900">{card.billingDay}th of month</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-medium block">Payment Due</span>
                        <span className="font-semibold text-slate-900">{card.dueDay}th of month</span>
                      </div>
                    </div>

                    {/* Per-Card Statement PDF Archive & Manual Upload */}
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                          <FileText className="w-3 h-3 text-slate-400" />
                          <span>Statement PDFs ({thisCardStatements.length})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDefaultStatementCardId(card.id);
                            setIsUploadStatementOpen(true);
                          }}
                          className="px-2 py-0.5 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                          title={`Upload statement PDF for ${card.cardName}`}
                        >
                          <FileUp className="w-3 h-3 text-slate-500" />
                          <span>Upload PDF</span>
                        </button>
                      </div>

                      {thisCardStatements.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {thisCardStatements.slice(0, 3).map(stmt => (
                            <button
                              key={stmt.id}
                              type="button"
                              onClick={() => setActivePdfStatement(stmt)}
                              className="px-2 py-1 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-medium text-slate-800 flex items-center gap-1 transition-colors cursor-pointer max-w-full"
                              title={`Open ${stmt.fileName}`}
                            >
                              {stmt.isPasswordProtected ? (
                                <Lock className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                              ) : (
                                <FileText className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                              )}
                              <span className="truncate">{stmt.statementMonth}</span>
                            </button>
                          ))}
                          {thisCardStatements.length > 3 && (
                            <button
                              type="button"
                              onClick={() => setSelectedCardId(card.id)}
                              className="px-2 py-1 rounded-md text-[10px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              +{thisCardStatements.length - 3} more
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400">
                          No PDFs attached yet. Upload monthly bank statements here.
                        </p>
                      )}
                    </div>

                    {/* Rewards & Gyftr Multiplier Info */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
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

                    {/* Stored Credentials Vault Strip (1-Click Copy for 16 Digits, CVV, & Expiry) */}
                    {hasCredentials && (
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
                        {card.fullCardNumber && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(card.fullCardNumber!.replace(/\s/g, ''), `card-${card.id}`)}
                            className="py-0.5 px-2 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-mono flex items-center gap-1 transition-colors cursor-pointer"
                            title="Copy 16 Digits"
                          >
                            {copiedKey === `card-${card.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-slate-400" />
                            )}
                            <span>{copiedKey === `card-${card.id}` ? 'Copied' : '16 Digits'}</span>
                          </button>
                        )}

                        {card.cvv && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(card.cvv!, `cvv-${card.id}`)}
                            className="py-0.5 px-2 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-mono flex items-center gap-1 transition-colors cursor-pointer"
                            title="Copy CVV"
                          >
                            {copiedKey === `cvv-${card.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-slate-400" />
                            )}
                            <span>{copiedKey === `cvv-${card.id}` ? 'Copied CVV' : `CVV: ${isRevealed ? card.cvv : '•••'}`}</span>
                          </button>
                        )}

                        {card.expiryMonth && card.expiryYear && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(`${card.expiryMonth}/${card.expiryYear}`, `exp-${card.id}`)}
                            className="py-0.5 px-2 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-mono flex items-center gap-1 transition-colors cursor-pointer"
                            title="Copy Expiry Date (MM/YY)"
                          >
                            {copiedKey === `exp-${card.id}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-slate-400" />
                            )}
                            <span>{copiedKey === `exp-${card.id}` ? 'Copied Exp' : `${card.expiryMonth}/${card.expiryYear}`}</span>
                          </button>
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
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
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
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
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
              onClick={() => {
                setDefaultStatementCardId(selectedCardId !== 'all' ? selectedCardId : creditCards[0]?.id);
                setIsUploadStatementOpen(true);
              }}
              disabled={creditCards.length === 0}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <FileUp className="w-3.5 h-3.5 text-slate-500" />
              <span>Upload Statement PDF</span>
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
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Card Limit & Uploaded Statements Summary Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-medium block">Credit Limit</span>
            <span className="text-base font-bold text-slate-900 font-mono tabular-nums block mt-0.5">
              {formatINR(currentCard ? currentCard.creditLimit : totalStats.totalLimit)}
            </span>
            <span className="text-[11px] text-slate-500">
              {currentCard ? `${currentCard.bank.replace(' Bank', '')} ••${currentCard.last4}` : `Combined across ${creditCards.length} cards`}
            </span>
          </div>

          <div className="border-t md:border-t-0 md:border-l border-slate-100 md:pl-3.5 pt-2 md:pt-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400 uppercase font-medium block">
                Statement PDFs ({cardStatements.length})
              </span>
              {creditCards.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDefaultStatementCardId(selectedCardId !== 'all' ? selectedCardId : creditCards[0]?.id);
                    setIsUploadStatementOpen(true);
                  }}
                  className="text-[11px] font-semibold text-slate-700 hover:text-slate-900 underline cursor-pointer"
                >
                  + Upload PDF
                </button>
              )}
            </div>
            {cardStatements.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {cardStatements.slice(0, 4).map(stmt => (
                  <button
                    key={stmt.id}
                    type="button"
                    onClick={() => setActivePdfStatement(stmt)}
                    className="px-2 py-0.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                    title={`View ${stmt.fileName}`}
                  >
                    {stmt.isPasswordProtected ? (
                      <Lock className="w-3 h-3 text-amber-600" />
                    ) : (
                      <FileText className="w-3 h-3 text-slate-500" />
                    )}
                    <span>{stmt.statementMonth}</span>
                    {!currentCard && (
                      <span className="text-[10px] text-slate-400 font-mono">••{stmt.last4}</span>
                    )}
                  </button>
                ))}
                {cardStatements.length > 4 && (
                  <span className="text-[11px] text-slate-500 self-center">
                    +{cardStatements.length - 4} more
                  </span>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500 mt-1">
                No PDFs uploaded {currentCard ? 'for this card' : 'yet'}.
              </p>
            )}
          </div>

          <div className="border-t md:border-t-0 md:border-l border-slate-100 md:pl-3.5 pt-2 md:pt-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-medium block">Statement Cycle</span>
              <span className="text-xs font-semibold text-slate-900 block mt-0.5">
                {currentCard
                  ? `Generates ${currentCard.billingDay}th · Due ${currentCard.dueDay}th`
                  : 'Select a card to view billing schedule'}
              </span>
            </div>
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
                No swipes matched your current filter. Log a swipe manually or upload a statement PDF.
              </p>
              <div className="mt-2 flex items-center justify-center gap-2">
                <button
                  onClick={() => {
                    setDefaultTxCardId(creditCards[0]?.id);
                    setIsTxModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Swipe</span>
                </button>
                {creditCards.length > 0 && (
                  <button
                    onClick={() => {
                      setDefaultStatementCardId(selectedCardId !== 'all' ? selectedCardId : creditCards[0]?.id);
                      setIsUploadStatementOpen(true);
                    }}
                    className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span>Upload Statement PDF</span>
                  </button>
                )}
              </div>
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

      {isUploadStatementOpen && (
        <StatementUploadModal
          creditCards={creditCards}
          defaultCardId={defaultStatementCardId}
          onClose={() => setIsUploadStatementOpen(false)}
          onSaveStatement={onSaveStatement}
        />
      )}

      {activePdfStatement && (
        <PdfViewerModal
          statement={activePdfStatement}
          onClose={() => setActivePdfStatement(null)}
          onDelete={onDeleteStatement}
        />
      )}

    </div>
  );
};
