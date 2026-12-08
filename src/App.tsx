import React, { useState, useEffect, useMemo } from 'react';
import { CreditCard, GiftCard, Transaction, AppAction, CardStatement } from './types';
import { 
  getStoredCards, 
  saveStoredCards, 
  getStoredGiftCards, 
  saveStoredGiftCards, 
  getStoredTransactions, 
  saveStoredTransactions, 
  getStoredStatements,
  saveStoredStatements,
  getStoredActions,
  saveStoredActions
} from './utils/storage';
import { deletePdfBlob } from './utils/pdfStorage';
import { Header, ActiveTab } from './components/Header';
import { CreditCardTracker } from './components/CreditCardTracker';
import { GiftCardVault } from './components/GiftCardVault';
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
import { AlertTriangle, Bell, ArrowRight, X } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('cards');
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [statements, setStatements] = useState<CardStatement[]>([]);
  const [actions, setActions] = useState<AppAction[]>([]);

  // Modals
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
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
    setStatements(getStoredStatements());
    setActions(getStoredActions());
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

  const totalCreditLimit = useMemo(() => {
    return creditCards.reduce((sum, c) => sum + c.creditLimit, 0);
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

  // Manual Statement PDF Handlers
  const handleSaveStatement = (statement: CardStatement, importedTxs: Transaction[]) => {
    const updatedStatements = [statement, ...statements];
    setStatements(updatedStatements);
    saveStoredStatements(updatedStatements);

    if (importedTxs.length > 0) {
      const updatedTxs = [...importedTxs, ...transactions];
      setTransactions(updatedTxs);
      saveStoredTransactions(updatedTxs);

      const totalImportedAmount = importedTxs.reduce((sum, t) => sum + t.amount, 0);
      const totalImportedPoints = importedTxs.reduce((sum, t) => sum + t.rewardPointsEarned, 0);
      const updatedCards = creditCards.map(c => {
        if (c.id === statement.cardId) {
          return {
            ...c,
            rewardPointsBalance: c.rewardPointsBalance + totalImportedPoints,
            milestones: c.milestones.map(m => {
              const mSpend = m.currentSpend + totalImportedAmount;
              return {
                ...m,
                currentSpend: mSpend,
                unlocked: mSpend >= m.targetAmount,
              };
            }),
          };
        }
        return c;
      });
      setCreditCards(updatedCards);
      saveStoredCards(updatedCards);
    }
  };

  const handleDeleteStatement = (statementId: string) => {
    const updated = statements.filter(s => s.id !== statementId);
    setStatements(updated);
    saveStoredStatements(updated);
    deletePdfBlob(statementId).catch(err => console.error('Failed to delete PDF blob', err));
  };

  // Expiring Cards computation for banner
  const expiringCards = useMemo(() => {
    return findExpiringGiftCards(giftCards);
  }, [giftCards]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-slate-900 selection:text-white">
      
      {/* App Header */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenBackup={() => setIsBackupModalOpen(true)}
        onOpenActions={() => setIsActionModalOpen(true)}
        actionsCount={actions.length}
        totalVaultBalance={totalVaultBalance}
        totalCreditLimit={totalCreditLimit}
        alertsCount={expiringCards.length}
        giftCards={giftCards}
        onOpenRedeem={setActiveRedeemCard}
        onOpenScanner={setActiveScannerCard}
      />

      {/* Expiry Banner Alert (<=30 Days) */}
      {expiringCards.length > 0 && !isExpiryBannerDismissed && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs text-amber-900">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-amber-100 text-amber-700 shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-amber-950">
                  {expiringCards.length} Gift Card{expiringCards.length > 1 ? 's' : ''} Expiring Soon (&le;30 Days)
                </span>
                <span className="text-amber-800 ml-2 hidden md:inline">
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
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
                >
                  <Bell className="w-3 h-3" />
                  <span>Enable Browser Alerts</span>
                </button>
              )}

              <button
                onClick={() => setActiveTab('vault')}
                className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>View in Vault</span>
                <ArrowRight className="w-3 h-3" />
              </button>

              <button
                onClick={() => setIsExpiryBannerDismissed(true)}
                className="p-1 rounded text-amber-700 hover:text-amber-950 transition-colors cursor-pointer"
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
            statements={statements}
            onSaveCard={handleSaveCard}
            onDeleteCard={handleDeleteCard}
            onSaveTransaction={handleSaveTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onToggleTxBilled={handleToggleTxBilled}
            onSaveStatement={handleSaveStatement}
            onDeleteStatement={handleDeleteStatement}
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
