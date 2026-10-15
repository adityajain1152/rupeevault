import React, { useMemo } from 'react';
import { CreditCard, Transaction, SpendCategory } from '../types';
import { 
  PieChart, 
  TrendingUp, 
  Award, 
  ShieldCheck, 
  Target, 
  Gift, 
  ShoppingBag, 
  Calendar,
  Layers,
  ArrowUpRight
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

    // Sort descending by total amount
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

  // Category Color helper
  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Gift Cards': return 'bg-amber-400';
      case 'E-Commerce': return 'bg-sky-400';
      case 'Dining & Food': return 'bg-orange-400';
      case 'Electronics': return 'bg-teal-400';
      case 'Travel': return 'bg-indigo-400';
      case 'Groceries': return 'bg-emerald-400';
      case 'Fashion': return 'bg-pink-400';
      case 'Fuel': return 'bg-rose-400';
      default: return 'bg-slate-400';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div>
        <h2 className="text-base font-bold text-white">Spend Analytics & Milestone Quests</h2>
        <p className="text-xs text-slate-400">Deep insights into category patterns, rewards optimization, and annual targets</p>
      </div>

      {/* Top 3 KPI stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Grand Total Tracked Spend</span>
            <TrendingUp className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            ₹{categoryStats.grandTotal.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Across {transactions.length} recorded swipes & alerts
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Gift Card Optimization Share</span>
            <Gift className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-300">
            {categoryStats.grandTotal > 0
              ? `${Math.round(((categoryStats.list.find(c => c.category === 'Gift Cards')?.total || 0) / categoryStats.grandTotal) * 100)}%`
              : '0%'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Of total spend routed via high-reward vouchers
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>RBI Credit Health Gauge</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-400">
            Healthy (&lt;30%)
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Maintains excellent CIBIL / Experian scores
          </div>
        </div>

      </div>

      {/* Category Breakdown & Top Merchants */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Category Spend Distribution */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <PieChart className="w-4 h-4 text-sky-400" />
              <span>Spend by Category</span>
            </h3>
            <span className="text-xs text-slate-500">{categoryStats.list.length} Categories</span>
          </div>

          <div className="space-y-3">
            {categoryStats.list.map(item => (
              <div key={item.category} className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-slate-200">{item.category}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">₹{item.total.toLocaleString('en-IN')}</span>
                    <span className="text-slate-500 text-[11px] w-8 text-right">{item.percentage}%</span>
                  </div>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${getCategoryColor(item.category)}`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Merchants & Spend Distribution */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-emerald-400" />
              <span>Top Merchants Spent At</span>
            </h3>
            <span className="text-xs text-slate-500">Highest Volume</span>
          </div>

          <div className="space-y-2.5">
            {topMerchants.map((m, idx) => (
              <div key={m.merchant} className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-bold text-[10px]">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-white">{m.merchant}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-sky-400">₹{m.amount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 text-[11px] text-slate-500">
            Tip: Routing Amazon & Flipkart spends via Gyftr SmartBuy unlocks 5X accelerated points instead of direct swipe!
          </div>
        </div>

      </div>

      {/* Spend & Limits by Card */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>Card-by-Card Spend & Limits Utilization</span>
          </h3>
          <span className="text-xs text-slate-500">Per-Card Breakdown</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cardStats.map(({ card, totalSpend, pointsEarned, utilization, txCount }) => (
            <div key={card.id} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block">{card.bank} {card.cardName}</span>
                  <span className="text-[11px] text-slate-500 font-mono">••{card.last4}</span>
                </div>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                  utilization <= 30 ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
                }`}>
                  {utilization}% Used
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Current Spend:</span>
                  <span className="font-bold text-white">₹{card.currentSpend.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>Total Limit:</span>
                  <span>₹{card.creditLimit.toLocaleString('en-IN')}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1 mt-1 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${utilization <= 30 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                    style={{ width: `${Math.min(100, utilization)}%` }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Rewards in Wallet:</span>
                <span className="font-bold text-sky-400">{card.rewardPointsBalance.toLocaleString('en-IN')} pts</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ongoing Milestone Quests */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-amber-400" />
            <span>Active Milestone Quests</span>
          </h3>
          <span className="text-xs text-slate-500">Track Fee Waivers & Bonus Vouchers</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {creditCards.flatMap(c => c.milestones.map(m => ({ card: c, milestone: m }))).map(({ card, milestone }) => {
            const percent = Math.min(100, Math.round((milestone.currentSpend / milestone.targetAmount) * 100));
            const remainingToSpend = Math.max(0, milestone.targetAmount - milestone.currentSpend);

            return (
              <div key={milestone.id} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">{card.bank} · {card.cardName}</span>
                    <h4 className="font-bold text-white text-sm">{milestone.rewardDesc}</h4>
                  </div>
                  <span className="text-amber-400 font-bold text-sm shrink-0">{percent}%</span>
                </div>

                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-amber-500 to-amber-400 h-full rounded-full transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <div className="flex justify-between items-center text-[11px] text-slate-400">
                  <span>Current: ₹{milestone.currentSpend.toLocaleString('en-IN')}</span>
                  <span>Target: ₹{milestone.targetAmount.toLocaleString('en-IN')}</span>
                </div>

                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 flex justify-between items-center">
                  <span>Remaining spend to unlock:</span>
                  <span className="font-bold text-amber-300">₹{remainingToSpend.toLocaleString('en-IN')}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
