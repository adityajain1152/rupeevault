import React, { useState, useEffect, useMemo } from 'react';
import { CreditCard, GiftCard, Transaction, EmailAlert, ParsedEmailData } from './types';
import { 
  getStoredCards, 
  saveStoredCards, 
  getStoredGiftCards, 
  saveStoredGiftCards, 
  getStoredTransactions, 
  saveStoredTransactions, 
  getStoredAlerts, 
  saveStoredAlerts,
  getAutoIngestSetting,
  saveAutoIngestSetting
} from './utils/storage';
import { Header, ActiveTab } from './components/Header';
import { CreditCardTracker } from './components/CreditCardTracker';
import { GiftCardVault } from './components/GiftCardVault';
import { EmailSyncHub } from './components/EmailSyncHub';
import { SpendAnalytics } from './components/SpendAnalytics';
import { CardOptimizer } from './components/CardOptimizer';
import { BackupModal } from './components/BackupModal';
import { ScannerModal } from './components/ScannerModal';
import { RedeemModal } from './components/RedeemModal';
import { 
  findExpiringGiftCards, 
  fireBrowserExpiryNotification, 
  requestNotificationPermission,
  getNotificationPermission 
} from './utils/notificationService';
import { AlertTriangle, Bell, Clock, ArrowRight, X } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('cards');
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [alerts, setAlerts] = useState<EmailAlert[]>([]);
  const [autoIngest, setAutoIngest] = useState<boolean>(true);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);

  // Global scanner and redeem modals triggered from Header / Notification Center
  const [activeScannerCard, setActiveScannerCard] = useState<GiftCard | null>(null);
  const [activeRedeemCard, setActiveRedeemCard] = useState<GiftCard | null>(null);
  const [isExpiryBannerDismissed, setIsExpiryBannerDismissed] = useState(false);

  // Initialize from storage on mount
  useEffect(() => {
    loadAllData();
  }, []);

  // Check and trigger browser notifications on load / card update
  useEffect(() => {
    if (giftCards.length > 0) {
      const expiring = findExpiringGiftCards(giftCards);
      if (expiring.length > 0) {
        // If permission is already granted, fire browser notification
        if (getNotificationPermission() === 'granted') {
          // Check session throttling so we don't spam on every render
          const lastNotified = sessionStorage.getItem('rupeevault_notified_expiry_session');
          if (!lastNotified) {
            fireBrowserExpiryNotification(expiring, () => setActiveTab('vault'));
            sessionStorage.setItem('rupeevault_notified_expiry_session', 'true');
          }
        }
      }
    }
  }, [giftCards]);

  const loadAllData = () => {
    setCreditCards(getStoredCards());
    setGiftCards(getStoredGiftCards());
    setTransactions(getStoredTransactions());
    setAlerts(getStoredAlerts());
    setAutoIngest(getAutoIngestSetting());
  };

  // Aggregated totals for Header ticker
  const totalVaultBalance = useMemo(() => {
    return giftCards.reduce((sum, gc) => sum + gc.currentBalance, 0);
  }, [giftCards]);

  const totalCreditSpend = useMemo(() => {
    return creditCards.reduce((sum, c) => sum + c.currentSpend, 0);
  }, [creditCards]);

  const totalStatementDue = useMemo(() => {
    return creditCards.reduce((sum, c) => sum + (c.statementDueAmount || 0), 0);
  }, [creditCards]);

  // Card Handlers
  const handleSaveCard = (card: CreditCard) => {
    const existingIndex = creditCards.findIndex(c => c.id === card.id);
    let updated: CreditCard[];
    if (existingIndex >= 0) {
      updated = [...creditCards];
      updated[existingIndex] = card;
    } else {
      updated = [card, ...creditCards];
    }
    setCreditCards(updated);
    saveStoredCards(updated);
  };

  const handleDeleteCard = (cardId: string) => {
    const updated = creditCards.filter(c => c.id !== cardId);
    setCreditCards(updated);
    saveStoredCards(updated);
  };

  const handlePayBill = (cardId: string) => {
    const updated = creditCards.map(c => {
      if (c.id === cardId) {
        return {
          ...c,
          statementDueAmount: 0,
          minimumDue: 0,
          currentSpend: 0, // Cleared cycle spend
        };
      }
      return c;
    });
    setCreditCards(updated);
    saveStoredCards(updated);
  };

  // Transaction Handlers
  const handleSaveTransaction = (tx: Transaction) => {
    const updatedTxs = [tx, ...transactions];
    setTransactions(updatedTxs);
    saveStoredTransactions(updatedTxs);

    // Update corresponding credit card spend and rewards
    const updatedCards = creditCards.map(c => {
      if (c.id === tx.cardId) {
        const newSpend = c.currentSpend + tx.amount;
        const newPoints = c.rewardPointsBalance + tx.rewardPointsEarned;
        
        // Update milestone spend
        const newMilestones = c.milestones.map(m => {
          const mSpend = m.currentSpend + tx.amount;
          return {
            ...m,
            currentSpend: mSpend,
            unlocked: mSpend >= m.targetAmount
          };
        });

        return {
          ...c,
          currentSpend: newSpend,
          rewardPointsBalance: newPoints,
          milestones: newMilestones,
        };
      }
      return c;
    });

    setCreditCards(updatedCards);
    saveStoredCards(updatedCards);
  };

  const handleDeleteTransaction = (txId: string) => {
    const targetTx = transactions.find(t => t.id === txId);
    if (!targetTx) return;

    const updatedTxs = transactions.filter(t => t.id !== txId);
    setTransactions(updatedTxs);
    saveStoredTransactions(updatedTxs);

    // Adjust card currentSpend
    const updatedCards = creditCards.map(c => {
      if (c.id === targetTx.cardId) {
        return {
          ...c,
          currentSpend: Math.max(0, c.currentSpend - targetTx.amount),
          rewardPointsBalance: Math.max(0, c.rewardPointsBalance - targetTx.rewardPointsEarned)
        };
      }
      return c;
    });

    setCreditCards(updatedCards);
    saveStoredCards(updatedCards);
  };

  // Gift Card Handlers
  const handleSaveGiftCard = (card: GiftCard) => {
    const existingIndex = giftCards.findIndex(gc => gc.id === card.id);
    let updated: GiftCard[];
    if (existingIndex >= 0) {
      updated = [...giftCards];
      updated[existingIndex] = card;
    } else {
      updated = [card, ...giftCards];
    }
    setGiftCards(updated);
    saveStoredGiftCards(updated);
  };

  const handleDeleteGiftCard = (giftCardId: string) => {
    const updated = giftCards.filter(gc => gc.id !== giftCardId);
    setGiftCards(updated);
    saveStoredGiftCards(updated);
  };

  const handleSaveRedemption = (giftCardId: string, amount: number, note: string, location: string) => {
    const updated = giftCards.map(gc => {
      if (gc.id === giftCardId) {
        const newBal = Math.max(0, gc.currentBalance - amount);
        const newRedemption = {
          id: `red-${Date.now()}`,
          amount,
          date: new Date().toISOString(),
          note,
          location
        };
        return {
          ...gc,
          currentBalance: newBal,
          redemptions: [newRedemption, ...gc.redemptions]
        };
      }
      return gc;
    });

    setGiftCards(updated);
    saveStoredGiftCards(updated);
  };

  // Dynamic Email Alert Ingestion Handler
  const handleIngestParsedData = (data: ParsedEmailData) => {
    if (data.type === 'credit_card_transaction') {
      // Find matching card by last 4 digits
      let matchedCard = creditCards.find(c => c.last4 === data.cardLast4);
      if (!matchedCard && data.bank) {
        matchedCard = creditCards.find(c => c.bank.toLowerCase().includes(data.bank!.toLowerCase()));
      }
      if (!matchedCard) {
        matchedCard = creditCards[0]; // Fallback to primary
      }

      const amount = data.amount || 0;
      let pointsEarned = 0;
      if (matchedCard) {
        const rate = (matchedCard.baseRewardRatePercent || 2.0) / 100;
        pointsEarned = Math.round((amount * rate) / (matchedCard.rewardPointValueInInr || 1.0));
      }

      const newTx: Transaction = {
        id: `tx-email-${Date.now()}`,
        cardId: matchedCard ? matchedCard.id : 'card-infinia',
        cardName: matchedCard ? matchedCard.cardName : 'HDFC Infinia',
        bank: matchedCard ? matchedCard.bank : 'HDFC Bank',
        last4: matchedCard ? matchedCard.last4 : (data.cardLast4 || '4092'),
        amount,
        merchant: data.merchant || 'Unknown Merchant',
        category: data.category || 'Other',
        date: data.date || new Date().toISOString(),
        rewardPointsEarned: pointsEarned,
        rewardType: matchedCard ? matchedCard.rewardType : 'points',
        source: 'email_parser',
        rawSnippet: data.rawSnippet
      };

      handleSaveTransaction(newTx);

    } else if (data.type === 'gift_card_issuance') {
      // Check duplicate
      const alreadyExists = giftCards.some(gc => gc.cardNumber === data.voucherCode);
      if (alreadyExists) return;

      const newGiftCard: GiftCard = {
        id: `gc-email-${Date.now()}`,
        brand: data.brand || 'Gift Voucher',
        cardNumber: data.voucherCode || `VCHR-${Date.now()}`,
        pin: data.pin || '1234',
        originalBalance: data.giftCardValue || 1000,
        currentBalance: data.giftCardValue || 1000,
        expiryDate: data.expiryDate || '2027-10-14',
        category: 'Shopping',
        source: 'Extracted from Voucher Email Alert',
        purchaseDate: new Date().toISOString().split('T')[0],
        redemptions: [],
        brandColor: '#F59E0B',
        notes: `Auto-ingested from email alert`
      };

      handleSaveGiftCard(newGiftCard);

    } else if (data.type === 'statement_alert') {
      if (data.cardLast4 && data.amount) {
        const updatedCards = creditCards.map(c => {
          if (c.last4 === data.cardLast4) {
            return {
              ...c,
              statementDueAmount: data.amount!,
              minimumDue: data.availableLimit || Math.round(data.amount! * 0.05)
            };
          }
          return c;
        });
        setCreditCards(updatedCards);
        saveStoredCards(updatedCards);
      }
    }
  };

  const handleAddAlert = (alert: EmailAlert) => {
    const updated = [alert, ...alerts];
    setAlerts(updated);
    saveStoredAlerts(updated);
  };

  const handleClearAlerts = () => {
    setAlerts([]);
    saveStoredAlerts([]);
  };

  const handleToggleAutoIngest = (val: boolean) => {
    setAutoIngest(val);
    saveAutoIngestSetting(val);
  };

  const handleApplyStatement = (cardId: string, statementDue: number, minimumDue: number, dueDate: string) => {
    const updatedCards = creditCards.map(c => {
      if (c.id === cardId) {
        return {
          ...c,
          statementDueAmount: statementDue,
          minimumDue: minimumDue,
          currentSpend: statementDue,
        };
      }
      return c;
    });
    setCreditCards(updatedCards);
    saveStoredCards(updatedCards);
  };

  // Computed expiring cards within 30 days
  const expiringCards = useMemo(() => {
    return findExpiringGiftCards(giftCards);
  }, [giftCards]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200 w-full max-w-full overflow-x-hidden">
      
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenBackup={() => setIsBackupModalOpen(true)}
        totalVaultBalance={totalVaultBalance}
        totalCreditSpend={totalCreditSpend}
        totalStatementDue={totalStatementDue}
        alertsCount={alerts.length}
        giftCards={giftCards}
        onOpenRedeem={(card) => setActiveRedeemCard(card)}
        onOpenScanner={(card) => setActiveScannerCard(card)}
      />

      {/* 30-Day Gift Card Expiry Alert Notification Banner */}
      {expiringCards.length > 0 && !isExpiryBannerDismissed && (
        <div className="bg-gradient-to-r from-amber-950/90 via-slate-900 to-rose-950/80 border-b border-amber-600/50 py-2.5 px-4 sm:px-6 shadow-md animate-in fade-in slide-in-from-top-1">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            
            <div className="flex items-center gap-2.5">
              <span className="p-1 rounded-md bg-amber-500/20 text-amber-400 shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <div>
                <span className="font-bold text-amber-300">
                  {expiringCards.length === 1
                    ? `⚠️ ${expiringCards[0].card.brand} Voucher Expires in ${expiringCards[0].daysLeft} Days!`
                    : `⚠️ ${expiringCards.length} Gift Cards Expiring within 30 Days!`}
                </span>
                <span className="text-slate-300 ml-1.5 hidden md:inline">
                  {expiringCards.map(a => `${a.card.brand} (₹${a.card.currentBalance})`).join(', ')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end shrink-0">
              {getNotificationPermission() !== 'granted' && (
                <button
                  onClick={async () => {
                    const res = await requestNotificationPermission();
                    if (res === 'granted') {
                      fireBrowserExpiryNotification(expiringCards, () => setActiveTab('vault'));
                    }
                  }}
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-sm"
                >
                  <Bell className="w-3 h-3" />
                  <span>Enable Browser Alerts</span>
                </button>
              )}

              <button
                onClick={() => setActiveTab('vault')}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors"
              >
                <span>View in Vault</span>
                <ArrowRight className="w-3 h-3" />
              </button>

              <button
                onClick={() => setIsExpiryBannerDismissed(true)}
                className="p-1 rounded text-slate-400 hover:text-white transition-colors"
                title="Dismiss Banner"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Main Content View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 overflow-x-hidden">
        {activeTab === 'cards' && (
          <CreditCardTracker
            creditCards={creditCards}
            transactions={transactions}
            onSaveCard={handleSaveCard}
            onDeleteCard={handleDeleteCard}
            onSaveTransaction={handleSaveTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onPayBill={handlePayBill}
            onOpenEmailHub={() => setActiveTab('email')}
          />
        )}

        {activeTab === 'vault' && (
          <GiftCardVault
            giftCards={giftCards}
            creditCards={creditCards}
            onSaveGiftCard={handleSaveGiftCard}
            onDeleteGiftCard={handleDeleteGiftCard}
            onSaveRedemption={handleSaveRedemption}
            onOpenEmailHub={() => setActiveTab('email')}
          />
        )}

        {activeTab === 'email' && (
          <EmailSyncHub
            alerts={alerts}
            creditCards={creditCards}
            autoIngest={autoIngest}
            onToggleAutoIngest={handleToggleAutoIngest}
            onIngestParsedData={handleIngestParsedData}
            onAddAlert={handleAddAlert}
            onClearAlerts={handleClearAlerts}
            onApplyStatement={handleApplyStatement}
          />
        )}

        {activeTab === 'analytics' && (
          <SpendAnalytics
            creditCards={creditCards}
            transactions={transactions}
          />
        )}

        {activeTab === 'optimizer' && (
          <CardOptimizer
            creditCards={creditCards}
            giftCards={giftCards}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>RupeeVault · Optimized for Indian Banking & Gift Card Ecosystem</span>
          <span className="text-slate-600">Local Single-User Vault · 100% Offline Capable</span>
        </div>
      </footer>

      {/* Backup Modal */}
      {isBackupModalOpen && (
        <BackupModal
          onClose={() => setIsBackupModalOpen(false)}
          onDataReload={loadAllData}
        />
      )}

      {/* POS Scanner Modal triggered from Header or Banner */}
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

      {/* Redeem Modal triggered from Header or Banner */}
      {activeRedeemCard && (
        <RedeemModal
          giftCard={activeRedeemCard}
          onClose={() => setActiveRedeemCard(null)}
          onSaveRedemption={handleSaveRedemption}
        />
      )}

    </div>
  );
}
