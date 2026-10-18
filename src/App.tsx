import React, { useState, useEffect, useMemo } from 'react';
import { CreditCard, GiftCard, Transaction, EmailAlert, ParsedEmailData, AppAction } from './types';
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
  saveAutoIngestSetting,
  getStoredActions,
  saveStoredActions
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
import { ActionHistoryModal } from './components/ActionHistoryModal';
import { ToastUndo } from './components/ToastUndo';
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
  const [actions, setActions] = useState<AppAction[]>([]);
  const [autoIngest, setAutoIngest] = useState<boolean>(true);

  // Modals
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isEmailHubModalOpen, setIsEmailHubModalOpen] = useState(false);
  const [toastAction, setToastAction] = useState<AppAction | null>(null);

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
        if (getNotificationPermission() === 'granted') {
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
    setActions(getStoredActions());
    setAutoIngest(getAutoIngestSetting());
  };

  // Helper to record an action for undo
  const recordAction = (action: AppAction) => {
    const updated = [action, ...actions].slice(0, 30);
    setActions(updated);
    saveStoredActions(updated);
    setToastAction(action);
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
    const target = creditCards.find(c => c.id === cardId);
    if (!target) return;

    const updated = creditCards.filter(c => c.id !== cardId);
    setCreditCards(updated);
    saveStoredCards(updated);

    recordAction({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'delete_card',
      title: `Deleted Card ${target.bank} ${target.cardName}`,
      description: `Removed card ending in ${target.last4}`,
      revertData: {
        card: target,
      }
    });
  };

  // Pay Bill Handler with full undo record
  const handlePayBill = (cardId: string) => {
    const targetCard = creditCards.find(c => c.id === cardId);
    if (!targetCard) return;

    const previousStatementDue = targetCard.statementDueAmount;
    const previousMinDue = targetCard.minimumDue;
    const previousSpend = targetCard.currentSpend;

    const updated = creditCards.map(c => {
      if (c.id === cardId) {
        return {
          ...c,
          statementDueAmount: 0,
          minimumDue: 0,
          currentSpend: 0,
          lastBillPayment: {
            amount: previousStatementDue,
            paidAt: new Date().toISOString(),
            previousSpend,
            previousMinimumDue: previousMinDue,
          }
        };
      }
      return c;
    });

    setCreditCards(updated);
    saveStoredCards(updated);

    recordAction({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'pay_bill',
      title: `Paid Bill for ${targetCard.cardName}`,
      description: `Cleared ₹${previousStatementDue.toLocaleString('en-IN')} statement dues`,
      cardName: targetCard.cardName,
      amount: previousStatementDue,
      revertData: {
        cardId,
        previousStatementDueAmount: previousStatementDue,
        previousMinimumDue: previousMinDue,
        previousCurrentSpend: previousSpend,
      }
    });
  };

  // Direct Undo Payment button on card
  const handleUndoPayBill = (cardId: string) => {
    const targetCard = creditCards.find(c => c.id === cardId);
    if (!targetCard || !targetCard.lastBillPayment) return;

    const { amount, previousMinimumDue, previousSpend } = targetCard.lastBillPayment;

    const updated = creditCards.map(c => {
      if (c.id === cardId) {
        return {
          ...c,
          statementDueAmount: amount,
          minimumDue: previousMinimumDue,
          currentSpend: previousSpend,
          lastBillPayment: undefined,
        };
      }
      return c;
    });

    setCreditCards(updated);
    saveStoredCards(updated);

    // Remove matching pay_bill action
    const filteredActions = actions.filter(a => !(a.type === 'pay_bill' && a.revertData.cardId === cardId));
    setActions(filteredActions);
    saveStoredActions(filteredActions);
    setToastAction(null);
  };

  // Edit / Update Statement Bill amounts
  const handleUpdateBill = (
    cardId: string, 
    statementDue: number, 
    minimumDue: number, 
    currentSpend: number, 
    billingDay: number, 
    dueDay: number
  ) => {
    const targetCard = creditCards.find(c => c.id === cardId);
    if (!targetCard) return;

    const previousStatementDue = targetCard.statementDueAmount;
    const previousMinDue = targetCard.minimumDue;
    const previousSpend = targetCard.currentSpend;

    const updated = creditCards.map(c => {
      if (c.id === cardId) {
        return {
          ...c,
          statementDueAmount: statementDue,
          minimumDue,
          currentSpend,
          billingDay,
          dueDay,
          // Clear last payment if new bill was set
          lastBillPayment: statementDue > 0 ? undefined : c.lastBillPayment,
        };
      }
      return c;
    });

    setCreditCards(updated);
    saveStoredCards(updated);

    recordAction({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'update_bill',
      title: `Updated Bill for ${targetCard.cardName}`,
      description: `Bill set to ₹${statementDue.toLocaleString('en-IN')}`,
      cardName: targetCard.cardName,
      amount: statementDue,
      revertData: {
        cardId,
        previousStatementDueAmount: previousStatementDue,
        previousMinimumDue: previousMinDue,
        previousCurrentSpend: previousSpend,
      }
    });
  };

  // Undo / Delete any action from History
  const handleUndoAction = (actionId: string) => {
    const action = actions.find(a => a.id === actionId);
    if (!action) return;

    if (action.type === 'pay_bill') {
      const cardId = action.revertData.cardId;
      if (cardId) {
        const updated = creditCards.map(c => {
          if (c.id === cardId) {
            return {
              ...c,
              statementDueAmount: action.revertData.previousStatementDueAmount ?? c.statementDueAmount,
              minimumDue: action.revertData.previousMinimumDue ?? c.minimumDue,
              currentSpend: action.revertData.previousCurrentSpend ?? c.currentSpend,
              lastBillPayment: undefined,
            };
          }
          return c;
        });
        setCreditCards(updated);
        saveStoredCards(updated);
      }
    } else if (action.type === 'update_bill') {
      const cardId = action.revertData.cardId;
      if (cardId) {
        const updated = creditCards.map(c => {
          if (c.id === cardId) {
            return {
              ...c,
              statementDueAmount: action.revertData.previousStatementDueAmount ?? c.statementDueAmount,
              minimumDue: action.revertData.previousMinimumDue ?? c.minimumDue,
              currentSpend: action.revertData.previousCurrentSpend ?? c.currentSpend,
            };
          }
          return c;
        });
        setCreditCards(updated);
        saveStoredCards(updated);
      }
    } else if (action.type === 'add_transaction') {
      const tx = action.revertData.transaction;
      if (tx) {
        const updatedTxs = transactions.filter(t => t.id !== tx.id);
        setTransactions(updatedTxs);
        saveStoredTransactions(updatedTxs);

        const updatedCards = creditCards.map(c => {
          if (c.id === tx.cardId) {
            return {
              ...c,
              currentSpend: Math.max(0, c.currentSpend - tx.amount),
              rewardPointsBalance: Math.max(0, c.rewardPointsBalance - tx.rewardPointsEarned),
            };
          }
          return c;
        });
        setCreditCards(updatedCards);
        saveStoredCards(updatedCards);
      }
    } else if (action.type === 'delete_transaction') {
      const tx = action.revertData.transaction;
      if (tx) {
        const updatedTxs = [tx, ...transactions];
        setTransactions(updatedTxs);
        saveStoredTransactions(updatedTxs);

        const updatedCards = creditCards.map(c => {
          if (c.id === tx.cardId) {
            return {
              ...c,
              currentSpend: c.currentSpend + tx.amount,
              rewardPointsBalance: c.rewardPointsBalance + tx.rewardPointsEarned,
            };
          }
          return c;
        });
        setCreditCards(updatedCards);
        saveStoredCards(updatedCards);
      }
    } else if (action.type === 'delete_card') {
      const card = action.revertData.card;
      if (card) {
        const updated = [card, ...creditCards];
        setCreditCards(updated);
        saveStoredCards(updated);
      }
    }

    // Remove action from list
    const remaining = actions.filter(a => a.id !== actionId);
    setActions(remaining);
    saveStoredActions(remaining);
    if (toastAction?.id === actionId) {
      setToastAction(null);
    }
  };

  const handleDeleteActionOnly = (actionId: string) => {
    const remaining = actions.filter(a => a.id !== actionId);
    setActions(remaining);
    saveStoredActions(remaining);
    if (toastAction?.id === actionId) {
      setToastAction(null);
    }
  };

  const handleClearHistory = () => {
    setActions([]);
    saveStoredActions([]);
    setToastAction(null);
  };

  // Toggle Billed / Unbilled on transaction
  const handleToggleTxBilled = (txId: string) => {
    const updatedTxs = transactions.map(t => {
      if (t.id === txId) {
        return {
          ...t,
          isBilled: !t.isBilled,
          statementMonth: !t.isBilled ? 'Billed in Statement' : 'Unbilled (Current Cycle)',
        };
      }
      return t;
    });
    setTransactions(updatedTxs);
    saveStoredTransactions(updatedTxs);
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

    recordAction({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'add_transaction',
      title: `Logged ₹${tx.amount.toLocaleString('en-IN')} at ${tx.merchant}`,
      description: `Card: ${tx.bank} ••${tx.last4} (+${tx.rewardPointsEarned} RP)`,
      amount: tx.amount,
      revertData: {
        transaction: tx,
      }
    });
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

    recordAction({
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'delete_transaction',
      title: `Deleted Transaction at ${targetTx.merchant}`,
      description: `Removed ₹${targetTx.amount.toLocaleString('en-IN')} from ledger`,
      amount: targetTx.amount,
      revertData: {
        transaction: targetTx,
      }
    });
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

  // Email Sync Handlers
  const handleToggleAutoIngest = (val: boolean) => {
    setAutoIngest(val);
    saveAutoIngestSetting(val);
  };

  const handleIngestParsedData = (data: ParsedEmailData) => {
    if (data.type === 'credit_card_transaction' && data.amount && data.bank) {
      const matchedCard = creditCards.find(c => c.bank === data.bank && (!data.cardLast4 || c.last4 === data.cardLast4)) || creditCards[0];
      const newTx: Transaction = {
        id: `tx-email-${Date.now()}`,
        cardId: matchedCard?.id || 'card-infinia',
        cardName: matchedCard?.cardName || 'Credit Card',
        bank: data.bank,
        last4: data.cardLast4 || matchedCard?.last4 || '4092',
        amount: data.amount,
        merchant: data.merchant || 'Online Merchant',
        category: data.category || 'E-Commerce',
        date: data.date || new Date().toISOString(),
        rewardPointsEarned: Math.round(data.amount * 0.033),
        rewardType: 'points',
        source: 'email_parser',
        rawSnippet: data.rawSnippet,
        isBilled: false,
        statementMonth: 'Unbilled (Current Cycle)',
      };
      handleSaveTransaction(newTx);
    } else if (data.type === 'gift_card_issuance' && data.brand && data.giftCardValue) {
      const newGc: GiftCard = {
        id: `gc-email-${Date.now()}`,
        brand: data.brand,
        cardNumber: data.voucherCode || `GC-${Date.now()}`,
        pin: data.pin || '1234',
        originalBalance: data.giftCardValue,
        currentBalance: data.giftCardValue,
        expiryDate: data.expiryDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        category: 'Shopping',
        source: 'Live Gmail Ingest',
        purchaseDate: new Date().toISOString().split('T')[0],
        brandColor: '#FF9900',
        redemptions: [],
      };
      handleSaveGiftCard(newGc);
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

  const handleApplyStatement = (cardId: string, statementDue: number, minimumDue: number, dueDate: string) => {
    const dueDay = parseInt(dueDate.split('-')[2] || '5', 10);
    handleUpdateBill(cardId, statementDue, minimumDue, statementDue, 15, dueDay);
  };

  // Expiring Cards computation for banner
  const expiringCards = useMemo(() => {
    return findExpiringGiftCards(giftCards);
  }, [giftCards]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-white">
      
      {/* App Header */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenBackup={() => setIsBackupModalOpen(true)}
        onOpenActions={() => setIsActionModalOpen(true)}
        actionsCount={actions.length}
        totalVaultBalance={totalVaultBalance}
        totalCreditSpend={totalCreditSpend}
        totalStatementDue={totalStatementDue}
        alertsCount={alerts.length}
        giftCards={giftCards}
        onOpenRedeem={setActiveRedeemCard}
        onOpenScanner={setActiveScannerCard}
      />

      {/* Expiry Banner Alert (<=30 Days) */}
      {expiringCards.length > 0 && !isExpiryBannerDismissed && (
        <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-rose-950 border-b border-amber-500/40 px-4 py-2.5 text-xs text-amber-200 shadow-md">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-amber-500/20 text-amber-400 shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-white">
                  {expiringCards.length} Gift Card{expiringCards.length > 1 ? 's' : ''} Expiring Soon (&le;30 Days)
                </span>
                <span className="text-amber-300/80 ml-2 hidden md:inline">
                  {expiringCards.map(c => `${c.card.brand} (₹${c.card.currentBalance} left)`).join(', ')}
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
            onToggleTxBilled={handleToggleTxBilled}
            onPayBill={handlePayBill}
            onUndoPayBill={handleUndoPayBill}
            onUpdateBill={handleUpdateBill}
            onOpenEmailHub={() => setIsEmailHubModalOpen(true)}
            onOpenActions={() => setIsActionModalOpen(true)}
            actionsCount={actions.length}
            onOpenBackup={() => setIsBackupModalOpen(true)}
          />
        )}

        {activeTab === 'vault' && (
          <GiftCardVault
            giftCards={giftCards}
            creditCards={creditCards}
            onSaveGiftCard={handleSaveGiftCard}
            onDeleteGiftCard={handleDeleteGiftCard}
            onSaveRedemption={handleSaveRedemption}
            onOpenEmailHub={() => setIsEmailHubModalOpen(true)}
            onOpenBackup={() => setIsBackupModalOpen(true)}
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
      <footer className="border-t border-slate-200 bg-white py-4 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>RupeeVault · Optimized for Indian Banking & Gift Card Ecosystem</span>
          <span className="text-slate-400">Local Browser Vault · 100% Offline Capable</span>
        </div>
      </footer>

      {/* Floating Undo Toast for Instant Feedback */}
      <ToastUndo
        action={toastAction}
        onUndo={handleUndoAction}
        onDismiss={() => setToastAction(null)}
      />

      {/* Activity & Action History Modal (Delete Action / Undo) */}
      {isActionModalOpen && (
        <ActionHistoryModal
          isOpen={isActionModalOpen}
          onClose={() => setIsActionModalOpen(false)}
          actions={actions}
          onUndoAction={handleUndoAction}
          onDeleteActionOnly={handleDeleteActionOnly}
          onClearHistory={handleClearHistory}
        />
      )}

      {/* Gmail Bank Statement & Sync Hub Modal */}
      {isEmailHubModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div 
            className="relative w-full max-w-4xl max-h-[92vh] bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col overflow-hidden text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-sm font-black text-rose-600 shadow-xs">
                  G
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span>Google Gmail Bank Statement & Spend Sync</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                      Live OAuth Ready
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Auto-ingest credit card swipes, parse PDF statements (with password support), and gift voucher deliveries
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEmailHubModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* EmailSyncHub Content */}
            <div className="p-4 overflow-y-auto flex-1 bg-white">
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
            </div>
          </div>
        </div>
      )}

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
