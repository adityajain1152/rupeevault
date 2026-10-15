import React from 'react';
import { 
  CreditCard as CardIcon, 
  Gift, 
  PieChart, 
  Zap, 
  ShieldCheck, 
  HardDriveDownload,
  Bell,
  RotateCcw
} from 'lucide-react';

import { GiftCard } from '../types';
import { NotificationCenter } from './NotificationCenter';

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
  alertsCount,
  giftCards,
  onOpenRedeem,
  onOpenScanner,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
        
        {/* Top Bar: Brand, Quick Ticker, Backup */}
        <div className="flex items-center justify-between gap-4">
          
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 flex items-center justify-center shadow-lg shadow-amber-500/20 text-slate-950 font-black text-xl">
              ₹
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-white">RupeeVault</h1>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Offline Vault</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Indian Credit Card Spend & Gift Card Vault
              </p>
            </div>
          </div>

          {/* Quick Financial Snapshot (Desktop) */}
          <div className="hidden lg:flex items-center gap-6 text-xs">
            <div className="text-right">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Cycle Spend</span>
              <span className="font-bold text-white">₹{totalCreditSpend.toLocaleString('en-IN')}</span>
            </div>
            <div className="w-px h-6 bg-slate-800" />
            <div className="text-right">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Liquid Gift Cards</span>
              <span className="font-bold text-emerald-400">₹{totalVaultBalance.toLocaleString('en-IN')}</span>
            </div>
            {totalStatementDue > 0 && (
              <>
                <div className="w-px h-6 bg-slate-800" />
                <div className="text-right">
                  <span className="text-[10px] text-amber-500 uppercase font-semibold block">Statement Due</span>
                  <span className="font-bold text-amber-400">₹{totalStatementDue.toLocaleString('en-IN')}</span>
                </div>
              </>
            )}
          </div>

          {/* Header Action Buttons: Activity/Undo, Notification Bell & Offline Backup */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenActions}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
              title="Recent Actions & Undo"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Actions</span>
              {actionsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                  {actionsCount}
                </span>
              )}
            </button>

            <NotificationCenter
              giftCards={giftCards}
              onOpenVault={() => onTabChange('vault')}
              onOpenRedeem={onOpenRedeem}
              onOpenScanner={onOpenScanner}
            />

            <button
              onClick={onOpenBackup}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
              title="Backup or Restore Offline Data"
            >
              <HardDriveDownload className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Backup</span>
            </button>
          </div>

        </div>

        {/* Tab Navigation Navigation */}
        <div className="mt-3 flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none text-xs">
          
          <button
            onClick={() => onTabChange('cards')}
            className={`px-3.5 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors shrink-0 ${
              activeTab === 'cards'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <CardIcon className="w-4 h-4" />
            <span>Credit Cards & Spends</span>
          </button>

          <button
            onClick={() => onTabChange('vault')}
            className={`px-3.5 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors shrink-0 ${
              activeTab === 'vault'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Gift className="w-4 h-4" />
            <span>Gift Card Vault</span>
            {totalVaultBalance > 0 && (
              <span className="ml-0.5 text-[10px] font-bold text-emerald-400">
                (₹{Math.round(totalVaultBalance / 1000)}k)
              </span>
            )}
          </button>

          <button
            onClick={() => onTabChange('analytics')}
            className={`px-3.5 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors shrink-0 ${
              activeTab === 'analytics'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <PieChart className="w-4 h-4" />
            <span>Spend Analytics</span>
          </button>

          <button
            onClick={() => onTabChange('optimizer')}
            className={`px-3.5 py-1.5 rounded-lg font-medium flex items-center gap-1.5 transition-colors shrink-0 ${
              activeTab === 'optimizer'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Card Optimizer</span>
          </button>

        </div>
      </div>
    </header>
  );
};
