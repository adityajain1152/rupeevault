import React, { useState } from 'react';
import { 
  CreditCard as CardIcon, 
  Gift, 
  PieChart, 
  Zap, 
  RotateCcw,
  Upload,
  Mail,
  Menu,
  X
} from 'lucide-react';
import { GiftCard } from '../types';
import { NotificationCenter } from './NotificationCenter';
import { formatINR } from '../utils/formatters';

export type ActiveTab = 'cards' | 'vault' | 'analytics' | 'optimizer';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenBackup: () => void;
  onOpenActions: () => void;
  actionsCount: number;
  totalVaultBalance: number;
  totalCreditSpend: number;
  totalStatementDue: number;
  alertsCount: number;
  giftCards: GiftCard[];
  onOpenRedeem: (card: GiftCard) => void;
  onOpenScanner: (card: GiftCard) => void;
  onOpenEmailHub?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onOpenBackup,
  onOpenActions,
  actionsCount,
  totalVaultBalance,
  totalCreditSpend,
  totalStatementDue,
  giftCards,
  onOpenRedeem,
  onOpenScanner,
  onOpenEmailHub,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'cards', label: 'Cards & Ledger', icon: CardIcon },
    { id: 'vault', label: 'Gift Card Vault', icon: Gift },
    { id: 'analytics', label: 'Spend Analytics', icon: PieChart },
    { id: 'optimizer', label: 'Card Optimizer', icon: Zap },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14 gap-4">
          
          {/* Zone 1: Wordmark */}
          <div className="flex items-center gap-6 shrink-0">
            <button 
              onClick={() => { onTabChange('cards'); setMobileMenuOpen(false); }}
              className="flex items-center gap-2.5 text-left cursor-pointer group"
            >
              <div className="w-7 h-7 rounded-lg bg-slate-900 text-white font-bold text-sm flex items-center justify-center tracking-tight shadow-xs">
                ₹
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-bold text-slate-900 tracking-tight text-base group-hover:text-slate-700 transition-colors">
                  RupeeVault
                </span>
                <span className="hidden xl:inline text-[11px] font-medium text-slate-500">
                  Credit & Vouchers
                </span>
              </div>
            </button>

            {/* Zone 2: Navigation Links (Desktop) */}
            <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-slate-900' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Zone 3: Financial Micro-Ticker & Primary Actions */}
          <div className="flex items-center gap-2 shrink-0">
            
            {/* Desktop Financial Mini-Pills (Calm, unboxed) */}
            <div className="hidden lg:flex items-center gap-4 text-xs font-mono mr-2 border-r border-slate-200 pr-4">
              <div className="text-right">
                <span className="text-[10px] font-sans text-slate-500 block leading-tight">Cycle Spend</span>
                <span className="font-semibold text-slate-900 tabular-nums">{formatINR(totalCreditSpend)}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-sans text-slate-500 block leading-tight">Vault Balance</span>
                <span className="font-semibold text-emerald-700 tabular-nums">{formatINR(totalVaultBalance)}</span>
              </div>
              {totalStatementDue > 0 && (
                <div className="text-right">
                  <span className="text-[10px] font-sans text-amber-600 block leading-tight">Statement Due</span>
                  <span className="font-semibold text-amber-700 tabular-nums">{formatINR(totalStatementDue)}</span>
                </div>
              )}
            </div>

            {/* Gmail Sync Button */}
            {onOpenEmailHub && (
              <button
                onClick={onOpenEmailHub}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs"
                title="Connect Gmail & Bank Alerts"
              >
                <Mail className="w-3.5 h-3.5 text-slate-500" />
                <span>Bank Sync</span>
              </button>
            )}

            {/* Backup & Recovery Modal Trigger */}
            <button
              onClick={onOpenBackup}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs"
              title="Backup & JSON Recovery"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Backup & Recovery</span>
            </button>

            {/* Activity History & Undo Button */}
            <button
              onClick={onOpenActions}
              className="p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
              title="Recent Actions & Undo"
              aria-label="Activity History and Undo"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden sm:inline">Actions</span>
              {actionsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-800 text-[10px] font-bold border border-slate-200">
                  {actionsCount}
                </span>
              )}
            </button>

            {/* Expiry Notifications Center */}
            <NotificationCenter
              giftCards={giftCards}
              onOpenVault={() => onTabChange('vault')}
              onOpenRedeem={onOpenRedeem}
              onOpenScanner={onOpenScanner}
            />

            {/* Mobile Hamburger Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden py-3 border-t border-slate-200 space-y-1 animate-in fade-in duration-150">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onTabChange(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-slate-900' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {onOpenEmailHub && (
              <button
                onClick={() => {
                  onOpenEmailHub();
                  setMobileMenuOpen(false);
                }}
                className="w-full px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4 text-slate-500" />
                <span>Gmail Bank Sync</span>
              </button>
            )}

            {/* Mobile Financial Snapshot */}
            <div className="pt-2 mt-2 border-t border-slate-100 grid grid-cols-3 gap-2 px-3 text-center">
              <div>
                <span className="text-[10px] text-slate-500 block">Spend</span>
                <span className="text-xs font-semibold text-slate-900 font-mono">{formatINR(totalCreditSpend)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Vouchers</span>
                <span className="text-xs font-semibold text-emerald-700 font-mono">{formatINR(totalVaultBalance)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Due</span>
                <span className="text-xs font-semibold text-amber-700 font-mono">{formatINR(totalStatementDue)}</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </header>
  );
};
