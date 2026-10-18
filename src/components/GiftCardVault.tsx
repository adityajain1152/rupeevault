import React, { useState, useMemo } from 'react';
import { GiftCard, CreditCard } from '../types';
import { GiftCardModal } from './GiftCardModal';
import { ScannerModal } from './ScannerModal';
import { RedeemModal } from './RedeemModal';
import { getDaysToExpiry } from '../utils/notificationService';
import { formatINR, formatDateIndian } from '../utils/formatters';
import { 
  Gift, 
  Plus, 
  Search, 
  Eye, 
  EyeOff, 
  Copy, 
  Check, 
  AlertTriangle, 
  History, 
  Edit2, 
  Trash2,
  Clock,
  Sparkles,
  Upload,
  QrCode,
  MinusCircle,
  CreditCard as CardIcon
} from 'lucide-react';

interface GiftCardVaultProps {
  giftCards: GiftCard[];
  creditCards: CreditCard[];
  onSaveGiftCard: (giftCard: GiftCard) => void;
  onDeleteGiftCard: (giftCardId: string) => void;
  onSaveRedemption: (giftCardId: string, amount: number, note: string, location: string) => void;
  onOpenEmailHub: () => void;
  onOpenBackup?: () => void;
}

export const GiftCardVault: React.FC<GiftCardVaultProps> = ({
  giftCards,
  creditCards,
  onSaveGiftCard,
  onDeleteGiftCard,
  onSaveRedemption,
  onOpenEmailHub,
  onOpenBackup,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expiring' | 'used'>('all');

  // Modals state
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [cardToEdit, setCardToEdit] = useState<GiftCard | null>(null);
  const [activeScannerCard, setActiveScannerCard] = useState<GiftCard | null>(null);
  const [activeRedeemCard, setActiveRedeemCard] = useState<GiftCard | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  // PIN & Copy state
  const [visiblePins, setVisiblePins] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const togglePinVisibility = (id: string) => {
    setVisiblePins(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Metrics
  const metrics = useMemo(() => {
    let totalBalance = 0;
    let totalSpent = 0;
    let activeCount = 0;
    let expiringCount = 0;

    giftCards.forEach(c => {
      totalBalance += c.currentBalance;
      const spent = (c.originalBalance - c.currentBalance) + 
        (c.redemptions || []).reduce((sum, r) => sum + r.amount, 0);
      totalSpent += spent;

      if (c.currentBalance > 0) {
        activeCount++;
        const days = getDaysToExpiry(c.expiryDate);
        if (days >= 0 && days <= 30) {
          expiringCount++;
        }
      }
    });

    return { totalBalance, totalSpent, activeCount, expiringCount };
  }, [giftCards]);

  // Categories
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    giftCards.forEach(c => set.add(c.category));
    return ['All', ...Array.from(set)];
  }, [giftCards]);

  // Filtered Cards
  const filteredCards = useMemo(() => {
    return giftCards.filter(card => {
      // Category filter
      if (selectedCategory !== 'All' && card.category !== selectedCategory) return false;

      // Status filter
      const days = getDaysToExpiry(card.expiryDate);
      if (statusFilter === 'active' && card.currentBalance <= 0) return false;
      if (statusFilter === 'used' && card.currentBalance > 0) return false;
      if (statusFilter === 'expiring' && (card.currentBalance <= 0 || days < 0 || days > 30)) return false;

      // Search query
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matches = 
          card.brand.toLowerCase().includes(term) ||
          card.cardNumber.toLowerCase().includes(term) ||
          (card.source && card.source.toLowerCase().includes(term)) ||
          card.category.toLowerCase().includes(term);
        if (!matches) return false;
      }

      return true;
    });
  }, [giftCards, selectedCategory, statusFilter, searchTerm]);

  return (
    <div className="space-y-8">
      
      {/* 1. Vault Financial Metrics */}
      <section aria-label="Vault Summary">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Available Vault Balance</span>
              <Gift className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {formatINR(metrics.totalBalance)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Ready to spend across {metrics.activeCount} active vouchers
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Active Vouchers</span>
              <span className="text-slate-400 font-mono">{giftCards.length} total</span>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {metrics.activeCount}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Stored in offline browser vault
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Expiring Soon (&le;30 Days)</span>
              <AlertTriangle className={`w-4 h-4 ${metrics.expiringCount > 0 ? 'text-amber-600' : 'text-slate-400'}`} />
            </div>
            <div className="mt-3">
              <div className={`text-2xl font-bold tracking-tight font-mono tabular-nums ${metrics.expiringCount > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
                {metrics.expiringCount}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {metrics.expiringCount > 0 ? 'Redeem soon to avoid expiration' : 'All vouchers safely valid'}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Total Value Redeemed</span>
              <History className="w-4 h-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {formatINR(metrics.totalSpent)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Cumulative savings from gift cards
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 2. Action Bar: Search, Category Filters, Add Card */}
      <section className="space-y-4" aria-label="Gift Cards Inventory">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Gift Card Inventory
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Amazon Pay, Flipkart, Swiggy, MakeMyTrip vouchers with 1-click codes and in-store barcodes
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenBackup && (
              <button
                onClick={onOpenBackup}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                title="Upload JSON file to recover cards & vault"
              >
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Upload JSON</span>
              </button>
            )}

            <button
              onClick={onOpenEmailHub}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
              title="Connect Google Gmail or scan voucher emails"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-500" />
              <span>Sync Vouchers</span>
            </button>
            
            <button
              onClick={() => {
                setCardToEdit(null);
                setIsAddEditModalOpen(true);
              }}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Gift Card</span>
            </button>
          </div>
        </div>

        {/* Filter Controls: Search, Category, Status */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search brand, voucher code, source..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter Chips */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
              {availableCategories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Status Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'all' ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({giftCards.length})
              </button>
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-2.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'active' ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Active ({metrics.activeCount})
              </button>
              <button
                onClick={() => setStatusFilter('expiring')}
                className={`px-2.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'expiring' ? 'bg-amber-100 text-amber-900 font-semibold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Expiring ({metrics.expiringCount})
              </button>
              <button
                onClick={() => setStatusFilter('used')}
                className={`px-2.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'used' ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Used
              </button>
            </div>
          </div>

        </div>

        {/* Gift Cards Grid */}
        {filteredCards.length === 0 ? (
          <div className="py-12 bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center space-y-2">
            <Gift className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-sm font-semibold text-slate-900">No Gift Cards Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchTerm || selectedCategory !== 'All' || statusFilter !== 'all'
                ? 'Try adjusting your search query or filters to find what you are looking for.'
                : 'Add your Amazon Pay, Flipkart, Swiggy, or Croma vouchers to organize them here.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              <button
                onClick={() => {
                  setCardToEdit(null);
                  setIsAddEditModalOpen(true);
                }}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs cursor-pointer"
              >
                Add First Gift Card
              </button>
              <button
                onClick={onOpenEmailHub}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg border border-slate-200 transition-colors cursor-pointer shadow-xs"
              >
                Sync Gmail / Vouchers
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCards.map((card) => {
              const daysLeft = getDaysToExpiry(card.expiryDate);
              const isExpiringSoon = daysLeft >= 0 && daysLeft <= 30;
              const isExpired = daysLeft < 0;
              const percentRemaining = Math.max(0, Math.min(100, Math.round((card.currentBalance / card.originalBalance) * 100)));
              const isFullyUsed = card.currentBalance <= 0;
              const isPinVisible = visiblePins[card.id] || false;
              const isHistoryExpanded = expandedHistoryId === card.id;

              const linkedCard = creditCards.find(c => c.id === card.purchasedWithCardId);

              return (
                <div
                  key={card.id}
                  className={`bg-white border rounded-xl overflow-hidden shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between ${
                    isFullyUsed
                      ? 'opacity-60 border-slate-200'
                      : isExpiringSoon
                      ? 'border-amber-300 ring-1 ring-amber-300/40'
                      : 'border-slate-200/90'
                  }`}
                >
                  {/* Card Header */}
                  <div className="p-4 bg-slate-50/70 border-b border-slate-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
                        {card.category}
                      </span>
                      
                      {/* Expiry Pill */}
                      <div className="flex items-center gap-1 text-[11px] font-medium">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {isExpired ? (
                          <span className="text-rose-600 font-semibold">Expired</span>
                        ) : isExpiringSoon ? (
                          <span className="text-amber-700 font-semibold">{daysLeft}d left</span>
                        ) : (
                          <span className="text-slate-500">Valid till {formatDateIndian(card.expiryDate)}</span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-baseline justify-between">
                      <div>
                        <h3 className="text-base font-bold tracking-tight text-slate-900">{card.brand}</h3>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          {card.cardNumber.slice(0, 4)} •••• {card.cardNumber.slice(-4)}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] uppercase font-medium text-slate-400 block">Balance</span>
                        <span className="text-base font-bold text-slate-900 font-mono tabular-nums">
                          {formatINR(card.currentBalance)}
                        </span>
                      </div>
                    </div>

                    {/* Balance Progress Bar */}
                    <div className="mt-3 w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          percentRemaining > 40
                            ? 'bg-emerald-600'
                            : percentRemaining > 15
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${percentRemaining}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                      <span>{percentRemaining}% remaining</span>
                      <span>Original: {formatINR(card.originalBalance)}</span>
                    </div>
                  </div>

                  {/* Card Body: Details, Voucher Code, PIN, Actions */}
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between text-xs">
                    
                    {/* Voucher Code & PIN Box */}
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 space-y-2.5">
                      
                      {/* Code Row */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] text-slate-400 uppercase font-medium block">Voucher Code</span>
                          <span className="font-mono text-slate-900 text-xs font-semibold truncate block select-all">
                            {card.cardNumber}
                          </span>
                        </div>
                        <button
                          onClick={() => copyToClipboard(card.cardNumber, `code-${card.id}`)}
                          className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors border cursor-pointer ${
                            copiedKey === `code-${card.id}`
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                          title="Copy Voucher Code"
                        >
                          {copiedKey === `code-${card.id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-[10px] font-bold">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-500" />
                              <span className="text-[10px]">Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* PIN Row */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-medium block">Secret PIN</span>
                          <span className="font-mono text-slate-900 text-xs font-semibold tracking-wider">
                            {isPinVisible ? card.pin : '••••••'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => togglePinVisibility(card.id)}
                            className="p-1 rounded bg-white hover:bg-slate-100 text-slate-500 border border-slate-200 transition-colors"
                            title={isPinVisible ? "Hide PIN" : "Reveal PIN"}
                          >
                            {isPinVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => copyToClipboard(card.pin, `pin-${card.id}`)}
                            className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors border cursor-pointer ${
                              copiedKey === `pin-${card.id}`
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                            title="Copy PIN"
                          >
                            {copiedKey === `pin-${card.id}` ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-[10px] font-bold">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-slate-500" />
                                <span className="text-[10px]">PIN</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                    </div>

                    {/* Metadata Tags */}
                    <div className="space-y-1 text-[11px] text-slate-500">
                      {card.source && (
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="text-slate-400">Source:</span>
                          <span className="text-slate-700 font-medium truncate">{card.source}</span>
                        </div>
                      )}
                      {linkedCard && (
                        <div className="flex items-center gap-1.5 text-slate-600 truncate">
                          <CardIcon className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">
                            Bought with {linkedCard.bank} {linkedCard.cardName} (••{linkedCard.last4})
                          </span>
                        </div>
                      )}
                      {card.notes && (
                        <p className="text-slate-400 italic text-[11px] truncate">
                          "{card.notes}"
                        </p>
                      )}
                    </div>

                    {/* Redemption History Toggle (if any spends recorded) */}
                    {card.redemptions && card.redemptions.length > 0 && (
                      <div className="pt-2 border-t border-slate-100">
                        <button
                          onClick={() => setExpandedHistoryId(isHistoryExpanded ? null : card.id)}
                          className="w-full flex items-center justify-between text-[11px] text-slate-500 hover:text-slate-800 transition-colors"
                        >
                          <span className="flex items-center gap-1 font-medium">
                            <History className="w-3 h-3 text-slate-400" />
                            <span>{card.redemptions.length} Spends Logged</span>
                          </span>
                          <span>{isHistoryExpanded ? 'Hide ▲' : 'Show ▼'}</span>
                        </button>

                        {isHistoryExpanded && (
                          <div className="mt-2 space-y-1.5 max-h-36 overflow-y-auto pr-1">
                            {card.redemptions.map(r => (
                              <div key={r.id} className="p-2 rounded bg-slate-50 border border-slate-100 text-[11px] flex justify-between items-center">
                                <div>
                                  <span className="font-semibold text-slate-800 block">{r.note || 'Redemption'}</span>
                                  <span className="text-[10px] text-slate-400">{formatDateIndian(r.date)} · {r.location || 'Online'}</span>
                                </div>
                                <span className="font-semibold text-rose-600 font-mono">-{formatINR(r.amount)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                      <button
                        onClick={() => setActiveScannerCard(card)}
                        className="flex-1 py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="Show Barcode / QR for In-Store POS"
                      >
                        <QrCode className="w-3.5 h-3.5 text-slate-600" />
                        <span>Scan POS</span>
                      </button>

                      <button
                        onClick={() => setActiveRedeemCard(card)}
                        disabled={isFullyUsed}
                        className={`flex-1 py-1.5 px-2 rounded-md font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          isFullyUsed
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs'
                        }`}
                      >
                        <MinusCircle className="w-3.5 h-3.5" />
                        <span>Spend</span>
                      </button>

                      <button
                        onClick={() => {
                          setCardToEdit(card);
                          setIsAddEditModalOpen(true);
                        }}
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        title="Edit Card"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          if (window.confirm(`Delete ${card.brand} gift card from offline vault?`)) {
                            onDeleteGiftCard(card.id);
                          }
                        }}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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

      {/* Modals */}
      {activeScannerCard && (
        <ScannerModal
          giftCard={activeScannerCard}
          onClose={() => setActiveScannerCard(null)}
          onOpenRedeem={(card) => {
            setActiveScannerCard(null);
            setActiveRedeemCard(card);
          }}
        />
      )}

      {activeRedeemCard && (
        <RedeemModal
          giftCard={activeRedeemCard}
          onClose={() => setActiveRedeemCard(null)}
          onSaveRedemption={onSaveRedemption}
        />
      )}

      {isAddEditModalOpen && (
        <GiftCardModal
          cardToEdit={cardToEdit}
          creditCards={creditCards}
          onClose={() => {
            setIsAddEditModalOpen(false);
            setCardToEdit(null);
          }}
          onSave={onSaveGiftCard}
        />
      )}

    </div>
  );
};
