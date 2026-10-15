import React, { useState, useEffect, useRef } from 'react';
import { GiftCard } from '../types';
import { 
  findExpiringGiftCards, 
  ExpiringCardAlert, 
  getNotificationPermission, 
  requestNotificationPermission, 
  sendTestBrowserNotification,
  fireBrowserExpiryNotification,
  NotificationPermissionState 
} from '../utils/notificationService';
import { 
  Bell, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  ShieldAlert, 
  ExternalLink, 
  Sparkles, 
  QrCode, 
  MinusCircle, 
  X,
  Volume2
} from 'lucide-react';

interface NotificationCenterProps {
  giftCards: GiftCard[];
  onOpenVault: () => void;
  onOpenRedeem: (card: GiftCard) => void;
  onOpenScanner: (card: GiftCard) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  giftCards,
  onOpenVault,
  onOpenRedeem,
  onOpenScanner,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [permission, setPermission] = useState<NotificationPermissionState>('default');
  const [testSent, setTestSent] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Compute expiring cards
  const expiringAlerts = findExpiringGiftCards(giftCards);
  const hasExpiring = expiringAlerts.length > 0;
  const urgentCount = expiringAlerts.filter(a => a.isUrgent).length;

  // Sync permission on mount
  useEffect(() => {
    setPermission(getNotificationPermission());
  }, []);

  // Close panel on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleRequestPermission = async () => {
    const newPerm = await requestNotificationPermission();
    setPermission(newPerm);
    if (newPerm === 'granted') {
      if (hasExpiring) {
        fireBrowserExpiryNotification(expiringAlerts, onOpenVault);
      } else {
        sendTestBrowserNotification(onOpenVault);
      }
    }
  };

  const handleTestAlert = () => {
    if (permission === 'granted') {
      if (hasExpiring) {
        fireBrowserExpiryNotification(expiringAlerts, onOpenVault);
      } else {
        sendTestBrowserNotification(onOpenVault);
      }
      setTestSent(true);
      setTimeout(() => setTestSent(false), 2500);
    } else {
      handleRequestPermission();
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      
      {/* Notification Bell Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-xl border transition-all duration-200 ${
          isOpen
            ? 'bg-slate-800 border-amber-500/80 text-amber-300'
            : hasExpiring
            ? 'bg-amber-950/40 border-amber-600/60 text-amber-400 hover:bg-amber-950/60 shadow-sm shadow-amber-950/30'
            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
        }`}
        title={hasExpiring ? `${expiringAlerts.length} Gift Cards Expiring Soon` : 'Notifications & Expiry Alerts'}
        aria-label="Expiry Notifications"
      >
        <Bell className="w-4 h-4" />
        
        {/* Unread Expiry Badge */}
        {hasExpiring && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white font-black text-[10px] flex items-center justify-center shadow-md animate-pulse">
            {expiringAlerts.length}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-full mt-2 w-[calc(100vw-16px)] sm:w-96 max-w-[420px] bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl z-50 overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-150">
          
          {/* Header */}
          <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`p-1.5 rounded-lg ${hasExpiring ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'}`}>
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Gift Card Expiry Alerts</h3>
                <span className="text-[11px] text-slate-400">
                  {hasExpiring ? `${expiringAlerts.length} card(s) within 30-day window` : 'All vault vouchers safe'}
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Browser Notification Permission Banner */}
          <div className="p-3 bg-slate-950/60 border-b border-slate-800 text-xs">
            {permission === 'granted' ? (
              <div className="flex items-center justify-between gap-2 text-emerald-400">
                <div className="flex items-center gap-1.5 font-medium text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Browser Expiry Alerts Active</span>
                </div>
                <button
                  onClick={handleTestAlert}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold flex items-center gap-1 transition-colors shrink-0"
                >
                  <Volume2 className="w-3 h-3 text-amber-400" />
                  <span>{testSent ? 'Alert Sent!' : 'Test Alert'}</span>
                </button>
              </div>
            ) : permission === 'denied' ? (
              <div className="flex items-start gap-2 text-slate-400 text-[11px]">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Browser notifications are blocked in site settings. You will still receive in-app alerts here.
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex items-start gap-2 text-[11px] text-slate-300">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Enable local browser alerts to get notified on your desktop or phone before vouchers expire.
                  </span>
                </div>
                <button
                  onClick={handleRequestPermission}
                  className="w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Enable Browser Notifications</span>
                </button>
              </div>
            )}
          </div>

          {/* List of Expiring Vouchers */}
          <div className="max-h-80 overflow-y-auto p-3 space-y-2.5">
            {!hasExpiring ? (
              <div className="py-8 text-center text-xs text-slate-400 space-y-1">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto opacity-80" />
                <p className="font-semibold text-slate-300">No Gift Cards Expiring Soon</p>
                <p className="text-[11px] text-slate-500">
                  All active vouchers in your offline vault have &gt;30 days remaining validity.
                </p>
              </div>
            ) : (
              expiringAlerts.map(({ card, daysLeft, isUrgent }) => (
                <div
                  key={card.id}
                  className={`p-3 rounded-xl border transition-colors ${
                    isUrgent
                      ? 'bg-rose-950/30 border-rose-800/80 hover:border-rose-700'
                      : 'bg-slate-950/70 border-amber-800/60 hover:border-amber-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-white text-xs">{card.brand}</span>
                        <span className="text-[10px] text-slate-400">· {card.category}</span>
                      </div>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="font-extrabold text-emerald-400 text-sm">
                          ₹{card.currentBalance.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          (Orig: ₹{card.originalBalance.toLocaleString('en-IN')})
                        </span>
                      </div>
                    </div>

                    {/* Expiry Pill */}
                    <div className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 shrink-0 ${
                      isUrgent
                        ? 'bg-rose-900/60 text-rose-300 border border-rose-700'
                        : 'bg-amber-900/60 text-amber-300 border border-amber-700'
                    }`}>
                      <Clock className="w-3 h-3" />
                      <span>{daysLeft === 0 ? 'Today!' : `${daysLeft}d left`}</span>
                    </div>
                  </div>

                  <div className="mt-2 text-[11px] text-slate-400 font-mono">
                    Code: {card.cardNumber.slice(0, 4)}••••{card.cardNumber.slice(-4)}
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center gap-2">
                    <button
                      onClick={() => {
                        setIsOpen(false);
                        onOpenScanner(card);
                      }}
                      className="flex-1 py-1 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
                      title="Show Barcode / QR for POS"
                    >
                      <QrCode className="w-3 h-3 text-amber-400" />
                      <span>Scan POS</span>
                    </button>

                    <button
                      onClick={() => {
                        setIsOpen(false);
                        onOpenRedeem(card);
                      }}
                      className="flex-1 py-1 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors shadow-sm"
                    >
                      <MinusCircle className="w-3 h-3" />
                      <span>Spend</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer View in Vault CTA */}
          <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs">
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenVault();
              }}
              className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 transition-colors"
            >
              <span>Open Gift Card Vault</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] text-slate-500">100% Local Browser Storage</span>
          </div>

        </div>
      )}

    </div>
  );
};
