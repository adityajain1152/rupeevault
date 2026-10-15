import React, { useState, useMemo } from 'react';
import { GiftCard, GiftCardCategory, CreditCard } from '../types';
import { ScannerModal } from './ScannerModal';
import { RedeemModal } from './RedeemModal';
import { GiftCardModal } from './GiftCardModal';
import { 
  Gift, 
  Search, 
  Plus, 
  QrCode, 
  MinusCircle, 
  Eye, 
  EyeOff, 
  Copy, 
  Check, 
  AlertTriangle, 
  Calendar, 
  CreditCard as CardIcon, 
  History, 
  Edit2, 
  Trash2,
  Clock,
  Sparkles
} from 'lucide-react';

interface GiftCardVaultProps {
  giftCards: GiftCard[];
  creditCards: CreditCard[];
  onSaveGiftCard: (giftCard: GiftCard) => void;
  onDeleteGiftCard: (giftCardId: string) => void;
  onSaveRedemption: (giftCardId: string, amount: number, note: string, location: string) => void;
  onOpenEmailHub: () => void;
}

export const GiftCardVault: React.FC<GiftCardVaultProps> = ({
  giftCards,
  creditCards,
  onSaveGiftCard,
  onDeleteGiftCard,
  onSaveRedemption,
  onOpenEmailHub,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expiring' | 'used'>('all');
  
  // Modals state
  const [activeScannerCard, setActiveScannerCard] = useState<GiftCard | null>(null);
  const [activeRedeemCard, setActiveRedeemCard] = useState<GiftCard | null>(null);
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [cardToEdit, setCardToEdit] = useState<GiftCard | null>(null);

  // Card specific UI states
  const [visiblePins, setVisiblePins] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  const togglePinVisibility = (cardId: string) => {
    setVisiblePins(prev => ({ ...prev, [cardId]: !prev[cardId] }));
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Helper for days to expiry
  const getDaysToExpiry = (expiryDateStr: string): number => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(expiryDateStr);
    exp.setHours(0, 0, 0, 0);
    const diffTime = exp.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Aggregated Vault Metrics
  const metrics = useMemo(() => {
    let totalBalance = 0;
    let activeCount = 0;
    let expiringCount = 0;
    let totalSpent = 0;

    giftCards.forEach(c => {
      totalBalance += c.currentBalance;
      const spentOnCard = c.redemptions.reduce((sum, r) => sum + r.amount, 0);
      totalSpent += spentOnCard;
      if (c.currentBalance > 0) activeCount++;
      const days = getDaysToExpiry(c.expiryDate);
      if (c.currentBalance > 0 && days >= 0 && days <= 30) {
        expiringCount++;
      }
    });

    return { totalBalance, activeCount, expiringCount, totalSpent };
  }, [giftCards]);

  // Categories present
  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    giftCards.forEach(c => cats.add(c.category));
    return ['All', ...Array.from(cats)];
  }, [giftCards]);

  // Filtered Cards
  const filteredCards = useMemo(() => {
    return giftCards.filter(c => {
      // Search term filter
      const matchesSearch = 
        c.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.cardNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.source && c.source.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchesSearch) return false;

      // Category filter
      if (selectedCategory !== 'All' && c.category !== selectedCategory) return false;

      // Status filter
      const days = getDaysToExpiry(c.expiryDate);
      if (statusFilter === 'active' && c.currentBalance <= 0) return false;
      if (statusFilter === 'used' && c.currentBalance > 0) return false;
      if (statusFilter === 'expiring') {
        if (c.currentBalance <= 0 || days > 30 || days < 0) return false;
      }

      return true;
    });
  }, [giftCards, searchTerm, selectedCategory, statusFilter]);

  return (
    <div className="space-y-6">
      
      {/* Vault KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Liquid Vault Balance</span>
            <Gift className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-400">
            ₹{metrics.totalBalance.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Ready to spend across {metrics.activeCount} active cards
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active Gift Cards</span>
            <span className="text-amber-400 font-semibold">{giftCards.length} total</span>
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {metrics.activeCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Stored locally in offline vault
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Expiring Soon (&le;30 Days)</span>
            <AlertTriangle className={`w-4 h-4 ${metrics.expiringCount > 0 ? 'text-rose-400' : 'text-slate-500'}`} />
          </div>
          <div className={`mt-2 text-2xl font-bold ${metrics.expiringCount > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
            {metrics.expiringCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {metrics.expiringCount > 0 ? 'Redeem soon to avoid lapse' : 'All vouchers safely valid'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Value Redeemed</span>
            <History className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-200">
            ₹{metrics.totalSpent.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Cumulative savings from vouchers
          </div>
        </div>
      </div>

      {/* Action Bar: Search, Category Filters, Add Card */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search brand, card number, or platform..."
            className="w-full pl-9 pr-4 py-2 bg-slate-900/90 border border-slate-800 focus:border-amber-500 focus:outline-none rounded-xl text-xs text-slate-200 placeholder-slate-500 transition-colors"
          />
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onOpenEmailHub}
            className="flex-1 sm:flex-initial px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Import Email</span>
          </button>
          
          <button
            onClick={() => {
              setCardToEdit(null);
              setIsAddEditModalOpen(true);
            }}
            className="flex-1 sm:flex-initial px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Gift Card</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-b border-slate-800/80 pb-3">
        
        {/* Category Pills (Functional Filter Buttons) */}
        <div className="flex flex-wrap items-center gap-1.5">
          {availableCategories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg transition-colors font-medium ${
                selectedCategory === cat
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Status Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto max-w-full scrollbar-none">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors shrink-0 ${
              statusFilter === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({giftCards.length})
          </button>
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
              statusFilter === 'active' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Active ({metrics.activeCount})
          </button>
          <button
            onClick={() => setStatusFilter('expiring')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
              statusFilter === 'expiring' ? 'bg-rose-950/80 text-rose-300 border border-rose-800/50' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Expiring Soon ({metrics.expiringCount})
          </button>
          <button
            onClick={() => setStatusFilter('used')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
              statusFilter === 'used' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Fully Used
          </button>
        </div>

      </div>

      {/* Gift Cards Grid */}
      {filteredCards.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl p-8">
          <Gift className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No gift cards found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            {searchTerm || selectedCategory !== 'All' || statusFilter !== 'all'
              ? 'Try adjusting your search query or filters to find what you are looking for.'
              : 'Add your Amazon Pay, Flipkart, Swiggy, or Croma vouchers or parse incoming emails to populate your vault.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              onClick={() => {
                setCardToEdit(null);
                setIsAddEditModalOpen(true);
              }}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm"
            >
              Add First Gift Card
            </button>
            <button
              onClick={onOpenEmailHub}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl border border-slate-700 transition-colors"
            >
              Parse Delivery Email
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCards.map((card) => {
            const daysLeft = getDaysToExpiry(card.expiryDate);
            const isExpiringSoon = daysLeft >= 0 && daysLeft <= 30;
            const isExpired = daysLeft < 0;
            const percentRemaining = Math.max(0, Math.min(100, Math.round((card.currentBalance / card.originalBalance) * 100)));
            const isFullyUsed = card.currentBalance <= 0;
            const isPinVisible = visiblePins[card.id] || false;
            const isHistoryExpanded = expandedHistoryId === card.id;

            // Linked credit card
            const linkedCard = creditCards.find(c => c.id === card.purchasedWithCardId);

            return (
              <div
                key={card.id}
                className={`flex flex-col bg-slate-900/90 border rounded-2xl overflow-hidden transition-all duration-200 shadow-md ${
                  isFullyUsed
                    ? 'border-slate-800/80 opacity-70'
                    : isExpiringSoon
                    ? 'border-amber-600/50 hover:border-amber-500 shadow-amber-950/20'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Card Header with Brand Styling */}
                <div
                  className="p-4 text-white relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${card.brandColor || '#334155'}, #0F172A)`
                  }}
                >
                  <div className="flex items-center justify-between text-xs text-white/80">
                    <span className="font-semibold uppercase tracking-wider text-[10px]">
                      {card.category}
                    </span>
                    
                    {/* Expiry Pill */}
                    <div className="flex items-center gap-1 text-[11px] font-medium bg-black/40 px-2.5 py-0.5 rounded-full backdrop-blur-xs">
                      <Clock className="w-3 h-3 text-white/70" />
                      {isExpired ? (
                        <span className="text-rose-300">Expired</span>
                      ) : isExpiringSoon ? (
                        <span className="text-amber-300 font-bold">{daysLeft}d left</span>
                      ) : (
                        <span>Valid till {card.expiryDate}</span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <div>
                      <h4 className="text-lg font-bold tracking-tight text-white">{card.brand}</h4>
                      <p className="text-[11px] text-white/70 font-mono">
                        {card.cardNumber.slice(0, 4)} •••• {card.cardNumber.slice(-4)}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase font-semibold text-white/70 block">Balance</span>
                      <span className="text-xl font-extrabold text-emerald-300">
                        ₹{card.currentBalance.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Balance Progress Bar */}
                  <div className="mt-3 w-full bg-black/30 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        percentRemaining > 40
                          ? 'bg-emerald-400'
                          : percentRemaining > 15
                          ? 'bg-amber-400'
                          : 'bg-rose-400'
                      }`}
                      style={{ width: `${percentRemaining}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-white/60 mt-1">
                    <span>{percentRemaining}% remaining</span>
                    <span>Original: ₹{card.originalBalance.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {/* Card Body: Details, PIN, Source */}
                <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between text-xs">
                  
                  {/* Voucher Code & PIN Copy Box */}
                  <div className="space-y-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                    
                    {/* Voucher Code Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">Voucher Code</span>
                        <span className="font-mono text-slate-200 text-xs font-semibold truncate block select-all">
                          {card.cardNumber}
                        </span>
                      </div>
                      <button
                        onClick={() => copyToClipboard(card.cardNumber, `code-${card.id}`)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors shrink-0"
                        title="Copy Voucher Code"
                      >
                        {copiedKey === `code-${card.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {/* PIN Row */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">Secret PIN</span>
                        <span className="font-mono text-slate-200 text-xs font-semibold">
                          {isPinVisible ? card.pin : '••••••'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => togglePinVisibility(card.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                          title={isPinVisible ? "Hide PIN" : "Show PIN"}
                        >
                          {isPinVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => copyToClipboard(card.pin, `pin-${card.id}`)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                          title="Copy PIN"
                        >
                          {copiedKey === `pin-${card.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                  </div>

                  {/* Metadata Tags: Source & Linked Credit Card */}
                  <div className="space-y-1.5 text-[11px] text-slate-400">
                    {card.source && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-500">Source:</span>
                        <span className="text-slate-300 font-medium truncate">{card.source}</span>
                      </div>
                    )}
                    {linkedCard && (
                      <div className="flex items-center gap-1.5 text-sky-400/90">
                        <CardIcon className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          Purchased with {linkedCard.bank} {linkedCard.cardName} (••{linkedCard.last4})
                        </span>
                      </div>
                    )}
                    {card.notes && (
                      <p className="text-slate-500 italic text-[11px] truncate">
                        "{card.notes}"
                      </p>
                    )}
                  </div>

                  {/* Redemption History Toggle (if any spends recorded) */}
                  {card.redemptions && card.redemptions.length > 0 && (
                    <div className="pt-2 border-t border-slate-800">
                      <button
                        onClick={() => setExpandedHistoryId(isHistoryExpanded ? null : card.id)}
                        className="w-full flex items-center justify-between text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
                      >
                        <span className="flex items-center gap-1">
                          <History className="w-3 h-3 text-slate-500" />
                          <span>{card.redemptions.length} Spends Logged</span>
                        </span>
                        <span>{isHistoryExpanded ? 'Hide ▲' : 'Show ▼'}</span>
                      </button>

                      {isHistoryExpanded && (
                        <div className="mt-2 space-y-1.5 max-h-36 overflow-y-auto pr-1">
                          {card.redemptions.map(r => (
                            <div key={r.id} className="p-2 rounded bg-slate-950/70 border border-slate-800 text-[11px] flex justify-between items-center">
                              <div>
                                <span className="font-semibold text-slate-200 block">{r.note || 'Redemption'}</span>
                                <span className="text-[10px] text-slate-500">{new Date(r.date).toLocaleDateString('en-IN')} · {r.location || 'Online'}</span>
                              </div>
                              <span className="font-bold text-rose-400">-₹{r.amount}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
                    {/* Scanner Button (for offline in-store checkout) */}
                    <button
                      onClick={() => setActiveScannerCard(card)}
                      className="flex-1 py-2 px-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl font-medium flex items-center justify-center gap-1.5 transition-colors"
                      title="Show Barcode / QR for In-Store POS"
                    >
                      <QrCode className="w-3.5 h-3.5 text-amber-400" />
                      <span>Scan at POS</span>
                    </button>

                    {/* Spend / Deduct Button */}
                    <button
                      onClick={() => setActiveRedeemCard(card)}
                      disabled={isFullyUsed}
                      className={`flex-1 py-2 px-2.5 rounded-xl font-medium flex items-center justify-center gap-1.5 transition-colors shadow-sm ${
                        isFullyUsed
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-800'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      <MinusCircle className="w-3.5 h-3.5" />
                      <span>Spend</span>
                    </button>

                    {/* Edit Card */}
                    <button
                      onClick={() => {
                        setCardToEdit(card);
                        setIsAddEditModalOpen(true);
                      }}
                      className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors"
                      title="Edit Card"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete Card */}
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete ${card.brand} gift card from offline vault?`)) {
                          onDeleteGiftCard(card.id);
                        }
                      }}
                      className="p-2 rounded-xl bg-slate-800/80 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 border border-slate-800 transition-colors"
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

      {/* POS Scanner Modal */}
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

      {/* Redeem / Partial Balance Deduction Modal */}
      {activeRedeemCard && (
        <RedeemModal
          giftCard={activeRedeemCard}
          onClose={() => setActiveRedeemCard(null)}
          onSaveRedemption={onSaveRedemption}
        />
      )}

      {/* Add / Edit Gift Card Modal */}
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
