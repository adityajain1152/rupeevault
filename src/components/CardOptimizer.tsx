import React, { useState } from 'react';
import { CreditCard, GiftCard } from '../types';
import { formatINR } from '../utils/formatters';
import { 
  Zap, 
  Gift, 
  ShoppingBag, 
  Plane, 
  Utensils, 
  Flame, 
  Smartphone, 
  Sparkles, 
  Info,
  CreditCard as CardIcon
} from 'lucide-react';

interface CardOptimizerProps {
  creditCards: CreditCard[];
  giftCards: GiftCard[];
}

interface SpendScenario {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  category: string;
  defaultAmount: number;
}

const SCENARIOS: SpendScenario[] = [
  { id: 'amazon', name: 'Amazon India', icon: ShoppingBag, category: 'Shopping', defaultAmount: 5000 },
  { id: 'flipkart', name: 'Flipkart Online', icon: ShoppingBag, category: 'Shopping', defaultAmount: 4000 },
  { id: 'food', name: 'Swiggy / Zomato', icon: Utensils, category: 'Food & Dining', defaultAmount: 1200 },
  { id: 'croma', name: 'Croma / Reliance Tech', icon: Smartphone, category: 'Electronics', defaultAmount: 15000 },
  { id: 'flights', name: 'Flight Bookings', icon: Plane, category: 'Travel', defaultAmount: 12000 },
  { id: 'fuel', name: 'Petrol / Diesel', icon: Flame, category: 'Fuel', defaultAmount: 3000 },
];

export const CardOptimizer: React.FC<CardOptimizerProps> = ({ creditCards, giftCards }) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('amazon');
  const [customAmount, setCustomAmount] = useState<number>(5000);

  const scenario = SCENARIOS.find(s => s.id === selectedScenarioId) || SCENARIOS[0];

  // Check if user has an active gift card for this store
  const relevantGiftCard = giftCards.find(gc => {
    if (gc.currentBalance <= 0) return false;
    if (scenario.id === 'amazon' && gc.brand.toLowerCase().includes('amazon')) return true;
    if (scenario.id === 'flipkart' && gc.brand.toLowerCase().includes('flipkart')) return true;
    if (scenario.id === 'food' && (gc.brand.toLowerCase().includes('swiggy') || gc.brand.toLowerCase().includes('zomato'))) return true;
    if (scenario.id === 'croma' && gc.brand.toLowerCase().includes('croma')) return true;
    return false;
  });

  // Calculate card options
  const recommendations = creditCards.map(card => {
    let returnPercent = card.baseRewardRatePercent || 2.0;
    let strategyDesc = `Direct swipe gives ~${returnPercent}% base rewards.`;
    let isVoucherRoute = false;

    // Custom Indian optimizations
    if (card.cardName.includes('Infinia')) {
      if (['amazon', 'flipkart', 'food', 'croma'].includes(scenario.id)) {
        returnPercent = 16.5; // 5X SmartBuy Gyftr
        strategyDesc = 'Buy voucher on SmartBuy Gyftr first (5X Reward Points = 16.5% return).';
        isVoucherRoute = true;
      } else if (scenario.id === 'flights') {
        returnPercent = 16.5; // SmartBuy flights
        strategyDesc = 'Book on SmartBuy Portal for 5X Reward Points (16.5% return in 1 RP = ₹1).';
      }
    } else if (card.cardName.includes('Amazon Pay')) {
      if (scenario.id === 'amazon') {
        returnPercent = 5.0;
        strategyDesc = '5% flat uncapped cashback credited directly to Amazon Pay balance.';
      } else if (scenario.id === 'food') {
        returnPercent = 2.0;
        strategyDesc = '2% cashback on partner merchant transactions.';
      }
    } else if (card.cardName.includes('Atlas')) {
      if (scenario.id === 'flights') {
        returnPercent = 10.0; // 5 EDGE Miles = 10 Partner Miles (Accor/ITC)
        strategyDesc = 'Direct airline booking gives 5 EDGE Miles per ₹100 (transfer to Accor ALL).';
      } else if (['amazon', 'flipkart', 'croma'].includes(scenario.id)) {
        returnPercent = 6.0;
        strategyDesc = 'Buy voucher via GrabDeals / Gyftr for accelerated EDGE Miles.';
        isVoucherRoute = true;
      }
    } else if (card.cardName.includes('Platinum Travel')) {
      returnPercent = 7.5; // ~7.5% effective if hitting ₹4 Lakh milestone
      strategyDesc = 'Counts towards your ₹4 Lakh milestone (yields 40k MR points + ₹10,000 Taj voucher).';
      if (['amazon', 'flipkart'].includes(scenario.id)) {
        strategyDesc += ' Or buy on Amex Reward Multiplier for 3X points.';
        isVoucherRoute = true;
      }
    } else if (card.cardName.includes('SBI') && card.cardName.includes('Cashback')) {
      if (['amazon', 'flipkart', 'food', 'croma'].includes(scenario.id)) {
        returnPercent = 5.0;
        strategyDesc = 'Flat 5% direct cashback on any online checkout (up to ₹5,000/mo).';
      }
    }

    const estimatedSavings = Math.round((customAmount * returnPercent) / 100);

    return {
      card,
      returnPercent,
      estimatedSavings,
      strategyDesc,
      isVoucherRoute
    };
  }).sort((a, b) => b.returnPercent - a.returnPercent);

  const bestCard = recommendations[0];

  return (
    <div className="space-y-8">
      
      {/* 1. Header */}
      <div className="pb-2 border-b border-slate-200">
        <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Zap className="w-4 h-4 text-slate-900" />
          <span>Card & Voucher Swipe Optimizer</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Maximize Indian reward points, Gyftr multipliers, and offline vault balances before spending
        </p>
      </div>

      {/* 2. Spend Scenario Selectors */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {SCENARIOS.map(sc => {
          const Icon = sc.icon;
          const isSelected = sc.id === selectedScenarioId;
          return (
            <button
              key={sc.id}
              onClick={() => {
                setSelectedScenarioId(sc.id);
                setCustomAmount(sc.defaultAmount);
              }}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between h-22 ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
              <div>
                <span className={`text-xs font-semibold block leading-tight ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                  {sc.name}
                </span>
                <span className={`text-[10px] block mt-0.5 font-mono ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                  {formatINR(sc.defaultAmount)} avg
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Amount Input Box */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-slate-900 block">Planned Transaction Amount</span>
          <span className="text-[11px] text-slate-500">Calculate exact return and voucher advantage</span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-slate-500 font-bold text-sm">₹</span>
          <input
            type="number"
            step="500"
            min="100"
            value={customAmount}
            onChange={(e) => setCustomAmount(parseFloat(e.target.value) || 0)}
            className="w-36 px-3 py-1.5 bg-slate-50 border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-sm font-bold text-slate-900 font-mono"
          />
        </div>
      </div>

      {/* 4. Step 1: Check Offline Gift Card Vault First! */}
      {relevantGiftCard ? (
        <div className="p-5 rounded-xl bg-emerald-50/70 border border-emerald-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-800">
              <Gift className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-wider">Step 1 · Use Existing Vault Funds First</span>
            </div>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200">
              Already Saved in Vault
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-lg border border-emerald-100">
            <div>
              <h4 className="text-sm font-bold text-slate-900">{relevantGiftCard.brand} Gift Card Available</h4>
              <p className="text-xs text-slate-600 mt-0.5">
                You have <span className="text-emerald-700 font-bold font-mono">{formatINR(relevantGiftCard.currentBalance)}</span> ready in your offline vault.
              </p>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                Code: {relevantGiftCard.cardNumber} · PIN: {relevantGiftCard.pin}
              </p>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[11px] text-slate-400 block">Covers</span>
              <span className="text-base font-bold text-emerald-700 font-mono tabular-nums">
                {formatINR(Math.min(customAmount, relevantGiftCard.currentBalance))} of {formatINR(customAmount)}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 flex items-center gap-2 shadow-xs">
          <Info className="w-4 h-4 text-slate-400 shrink-0" />
          <span>No unspent gift card found in your vault for {scenario.name}. Check the recommended swipe strategy below:</span>
        </div>
      )}

      {/* 5. Step 2: Best Credit Card Recommendation */}
      {bestCard && (
        <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-slate-900 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Top Recommendation for {scenario.name}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xl font-black text-slate-900 font-mono">
                {bestCard.returnPercent}% Return
              </span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-400">{bestCard.card.bank}</span>
              <h3 className="text-base font-bold text-slate-900">{bestCard.card.cardName} (••{bestCard.card.last4})</h3>
              <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
                {bestCard.strategyDesc}
              </p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-right shrink-0">
              <span className="text-[10px] uppercase font-medium text-slate-500 block">Est. Rewards Value</span>
              <span className="text-lg font-bold text-emerald-700 font-mono tabular-nums">
                +{formatINR(bestCard.estimatedSavings)}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">on {formatINR(customAmount)} spend</span>
            </div>
          </div>
        </div>
      )}

      {/* 6. Alternative Cards Ranked */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          All Cards in Your Wallet Ranked for this Spend
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recommendations.slice(1).map(rec => (
            <div key={rec.card.id} className="p-3.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between text-xs shadow-xs">
              <div className="space-y-0.5">
                <span className="font-semibold text-slate-900 block">{rec.card.bank.replace(' Bank', '')} {rec.card.cardName}</span>
                <span className="text-slate-500 text-[11px] block">{rec.strategyDesc}</span>
              </div>
              <div className="text-right shrink-0 ml-3 font-mono">
                <span className="font-bold text-slate-900 block">{rec.returnPercent}%</span>
                <span className="text-slate-500 text-[11px]">+{formatINR(rec.estimatedSavings)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
