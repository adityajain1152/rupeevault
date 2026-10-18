import React, { useState, useEffect, useRef } from 'react';
import { GiftCard } from '../types';
import { 
  findExpiringGiftCards, 
  getNotificationPermission, 
  requestNotificationPermission, 
  sendTestBrowserNotification,
  fireBrowserExpiryNotification, 
  NotificationPermissionState 
} from '../utils/notificationService';
import { formatINR } from '../utils/formatters';
import { 
  Bell, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  ShieldAlert, 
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
        className={`relative p-2 rounded-lg border transition-colors cursor-pointer text-xs font-medium flex items-center justify-center ${
          isOpen
            ? 'bg-slate-100 border-slate-300 text-slate-900'
            : hasExpiring
            ? 'bg-amber-50/80 border-amber-300/80 text-amber-700 hover:bg-amber-100'
            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
        }`}
        title={hasExpiring ? `${expiringAlerts.length} Gift Cards Expiring Soon` : 'Notifications & Expiry Alerts'}
        aria-label="Expiry Notifications"
      >
        <Bell className="w-4 h-4" />
        
        {/* Unread Expiry Badge */}
        {hasExpiring && (
          <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white font-bold text-[10px] flex items-center justify-center leading-none">
            {expiringAlerts.length}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-full mt-2 w-[calc(100vw-24px)] sm:w-96 max-w-[400px] bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden text-slate-900 animate-in fade-in duration-150">
          
          {/* Header */}
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`p-1 rounded-md ${hasExpiring ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                <AlertTriangle className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-900">Gift Card Expiry Alerts</h3>
                <span className="text-[11px] text-slate-500 block">
                  {hasExpiring ? `${expiringAlerts.length} card(s) within 30-day window` : 'All vault vouchers safely valid'}
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Browser Notification Permission Banner */}
          <div className="p-3 bg-white border-b border-slate-100 text-xs">
            {permission === 'granted' ? (
              <div className="flex items-center justify-between gap-2 text-emerald-700 bg-emerald-50/70 px-2.5 py-1.5 rounded-lg border border-emerald-200/60">
                <div className="flex items-center gap-1.5 font-medium text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Browser Expiry Alerts Active</span>
                </div>
                <button
                  onClick={handleTestAlert}
                  className="px-2 py-0.5 rounded bg-white hover:bg-emerald-100 text-emerald-800 text-[10px] font-semibold flex items-center gap-1 transition-colors border border-emerald-300 shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3 text-emerald-600" />
                  <span>{testSent ? 'Sent!' : 'Test'}</span>
                </button>
              </div>
            ) : permission === 'denied' ? (
              <div className="flex items-start gap-2 text-slate-500 text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-200">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Browser alerts blocked in site settings. In-app alerts remain active.
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <span className="text-[11px] text-slate-600">
                  Enable browser alerts to receive reminders before vouchers expire.
                </span>
                <button
                  onClick={handleRequestPermission}
                  className="w-full py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Enable Browser Alerts</span>
                </button>
              </div>
            )}
          </div>

          {/* List of Expiring Vouchers */}
          <div className="max-h-72 overflow-y-auto p-3 space-y-2">
            {!hasExpiring ? (
              <div className="py-6 text-center text-xs text-slate-500 space-y-1">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto opacity-75" />
                <p className="font-semibold text-slate-800">No Gift Cards Expiring Soon</p>
                <p className="text-[11px] text-slate-500">
                  All active vouchers in your vault have &gt;30 days remaining validity.
                </p>
              </div>
            ) : (
              expiringAlerts.map(({ card, daysLeft, isUrgent }) => (
                <div
                  key={card.id}
                  className={`p-3 rounded-lg border transition-colors ${
                    isUrgent
                      ? 'bg-rose-50/50 border-rose-200'
                      : 'bg-amber-50/50 border-amber-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-900 text-xs">{card.brand}</span>
                        <span className="text-[10px] text-slate-500">· {card.category}</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="font-bold text-slate-900 text-xs font-mono tabular-nums">
                          {formatINR(card.currentBalance)}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          (of {formatINR(card.originalBalance)})
                        </span>
                      </div>
                    </div>

                    {/* Expiry Pill */}
                    <div className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 shrink-0 ${
                      isUrgent
                        ? 'bg-rose-100 text-rose-800 border border-rose-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}>
                      <Clock className="w-3 h-3" />
                      <span>{daysLeft === 0 ? 'Today' : `${daysLeft}d left`}</span>
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center gap-2">
                    <button
                      onClick={() => {
                        setIsOpen(false);
                        onOpenScanner(card);
                      }}
                      className="flex-1 py-1 px-2 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <QrCode className="w-3 h-3 text-slate-600" />
                      <span>Scan POS</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsOpen(false);
                        onOpenRedeem(card);
                      }}
                      className="flex-1 py-1 px-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <MinusCircle className="w-3 h-3" />
                      <span>Spend</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer View In Vault */}
          <div className="p-2.5 bg-slate-50 border-t border-slate-200 text-center">
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenVault();
              }}
              className="text-xs font-semibold text-slate-800 hover:text-slate-900 transition-colors cursor-pointer"
            >
              Open Gift Card Vault &rarr;
            </button>
          </div>

        </div>
      )}

    </div>
  );
};
