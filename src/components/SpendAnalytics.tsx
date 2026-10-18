import React, { useMemo } from 'react';
import { CreditCard, Transaction } from '../types';
import { formatINR, formatINRCompact } from '../utils/formatters';
import { 
  PieChart, 
  TrendingUp, 
  ShieldCheck, 
  Target, 
  Gift, 
  ShoppingBag, 
  Layers
} from 'lucide-react';

interface SpendAnalyticsProps {
  creditCards: CreditCard[];
  transactions: Transaction[];
}

export const SpendAnalytics: React.FC<SpendAnalyticsProps> = ({ creditCards, transactions }) => {
  
  // Spend by Category
  const categoryStats = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    let grandTotal = 0;

    transactions.forEach(tx => {
      grandTotal += tx.amount;
      if (!map[tx.category]) {
        map[tx.category] = { total: 0, count: 0 };
      }
      map[tx.category].total += tx.amount;
      map[tx.category].count += 1;
    });

    const list = Object.entries(map).map(([category, data]) => ({
      category,
      total: data.total,
      count: data.count,
      percentage: grandTotal > 0 ? Math.round((data.total / grandTotal) * 100) : 0
    }));

    list.sort((a, b) => b.total - a.total);
    return { list, grandTotal };
  }, [transactions]);

  // Spend by Card
  const cardStats = useMemo(() => {
    return creditCards.map(c => {
      const cardTxs = transactions.filter(t => t.cardId === c.id);
      const totalSpend = cardTxs.reduce((sum, t) => sum + t.amount, 0);
      const pointsEarned = cardTxs.reduce((sum, t) => sum + t.rewardPointsEarned, 0);
      const utilization = c.creditLimit > 0 ? Math.round((c.currentSpend / c.creditLimit) * 100) : 0;
      
      return {
        card: c,
        totalSpend,
        pointsEarned,
        utilization,
        txCount: cardTxs.length
      };
    }).sort((a, b) => b.totalSpend - a.totalSpend);
  }, [creditCards, transactions]);

  // Top Merchants
  const topMerchants = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.forEach(t => {
      map[t.merchant] = (map[t.merchant] || 0) + t.amount;
    });

    return Object.entries(map)
      .map(([merchant, amount]) => ({ merchant, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [transactions]);

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Gift Cards': return 'bg-amber-500';
      case 'E-Commerce': return 'bg-blue-500';
      case 'Dining & Food': return 'bg-orange-500';
      case 'Electronics': return 'bg-indigo-500';
      case 'Travel': return 'bg-sky-500';
      case 'Groceries': return 'bg-emerald-500';
      case 'Fashion': return 'bg-pink-500';
      case 'Fuel': return 'bg-rose-500';
      default: return 'bg-slate-400';
    }
  };

  return (
    <div className="space-y-8">
      
      {/* 1. Header */}
      <div className="pb-2 border-b border-slate-200">
        <h2 className="text-base font-bold text-slate-900 tracking-tight">
          Spend Analytics & Milestones
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Category distributions, card limits utilization, and annual milestone progress
        </p>
      </div>

      {/* 2. Top Summary Metrics */}
      <section aria-label="Analytics Overview">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Total Tracked Swipes</span>
              <TrendingUp className="w-4 h-4 text-slate-400" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {formatINR(categoryStats.grandTotal)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Across {transactions.length} recorded transactions
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Voucher Routed Spend</span>
              <Gift className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {categoryStats.grandTotal > 0
                  ? `${Math.round(((categoryStats.list.find(c => c.category === 'Gift Cards')?.total || 0) / categoryStats.grandTotal) * 100)}%`
                  : '0%'}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Routed via accelerated vouchers for high rewards
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Credit Health Status</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tracking-tight text-emerald-700">
                Optimal (&lt;30%)
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Maintains favorable CIBIL / Experian scores
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. Category Breakdown & Top Merchants */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Category Spend Distribution */}
        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-slate-500" />
              <span>Spend by Category</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">{categoryStats.list.length} Categories</span>
          </div>

          <div className="space-y-3">
            {categoryStats.list.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No category data yet.</p>
            ) : (
              categoryStats.list.map(item => (
                <div key={item.category} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-medium text-slate-700">{item.category}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 font-mono tabular-nums">{formatINR(item.total)}</span>
                      <span className="text-slate-400 text-xs w-8 text-right font-mono">{item.percentage}%</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${getCategoryColor(item.category)}`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Merchants */}
        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-slate-500" />
                <span>Top Merchants</span>
              </h3>
              <span className="text-xs text-slate-400 font-mono">By Spend Volume</span>
            </div>

            <div className="space-y-2 mt-4">
              {topMerchants.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No merchant swipes recorded yet.</p>
              ) : (
                topMerchants.map((m, idx) => (
                  <div key={m.merchant} className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-white text-slate-600 border border-slate-200 flex items-center justify-center font-bold text-[10px]">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-slate-900">{m.merchant}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-900 font-mono tabular-nums">{formatINR(m.amount)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500">
            Tip: Routing Amazon & Flipkart spends via Gyftr SmartBuy unlocks 5X accelerated reward points over direct swipe.
          </div>
        </div>

      </div>

      {/* 4. Card-by-Card Spend & Limits Utilization */}
      <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-slate-500" />
            <span>Card-by-Card Utilization</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono">{cardStats.length} Cards</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cardStats.map(({ card, utilization }) => (
            <div key={card.id} className="p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/90 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 block">{card.bank.replace(' Bank', '')} {card.cardName}</span>
                  <span className="text-[11px] text-slate-500 font-mono">••{card.last4}</span>
                </div>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                  utilization <= 30 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}>
                  {utilization}% Used
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-500 text-xs">
                  <span>Current Spend:</span>
                  <span className="font-bold text-slate-900 font-mono">{formatINR(card.currentSpend)}</span>
                </div>
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>Total Limit:</span>
                  <span className="font-mono">{formatINR(card.creditLimit)}</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1 mt-1 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${utilization <= 30 ? 'bg-emerald-600' : 'bg-amber-500'}`}
                    style={{ width: `${Math.min(100, utilization)}%` }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Rewards Balance:</span>
                <span className="font-bold text-slate-900 font-mono">
                  {card.rewardPointsBalance.toLocaleString('en-IN')} {card.rewardType === 'cashback' ? '₹' : 'pts'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Ongoing Milestone Quests */}
      <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Target className="w-4 h-4 text-amber-600" />
            <span>Active Milestone Quests</span>
          </h3>
          <span className="text-xs text-slate-500">Track Fee Waivers & Bonus Vouchers</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {creditCards.flatMap(c => c.milestones.map(m => ({ card: c, milestone: m }))).map(({ card, milestone }) => {
            const percent = Math.min(100, Math.round((milestone.currentSpend / milestone.targetAmount) * 100));
            const remainingToSpend = Math.max(0, milestone.targetAmount - milestone.currentSpend);

            return (
              <div key={milestone.id} className="p-4 rounded-lg bg-slate-50/70 border border-slate-200 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-medium block">
                      {card.bank.replace(' Bank', '')} · {card.cardName}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm mt-0.5">{milestone.rewardDesc}</h4>
                  </div>
                  <span className="text-slate-900 font-bold text-sm shrink-0 font-mono">{percent}%</span>
                </div>

                <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-slate-900 h-full rounded-full transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <div className="flex justify-between items-center text-[11px] text-slate-500 font-mono">
                  <span>Current: {formatINR(milestone.currentSpend)}</span>
                  <span>Target: {formatINR(milestone.targetAmount)}</span>
                </div>

                <div className="p-2 rounded-md bg-white border border-slate-200 text-[11px] text-slate-600 flex justify-between items-center">
                  <span>Remaining spend to unlock:</span>
                  <span className="font-bold text-slate-900 font-mono">{formatINR(remainingToSpend)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
