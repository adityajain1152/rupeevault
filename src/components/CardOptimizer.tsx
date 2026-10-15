import React, { useState } from 'react';
import { CreditCard, GiftCard } from '../types';
import { 
  Zap, 
  Gift, 
  CreditCard as CardIcon, 
  ArrowRight, 
  CheckCircle2, 
  ShoppingBag, 
  Plane, 
  Utensils, 
  Flame, 
  Smartphone,
  Sparkles,
  Info
} from 'lucide-react';

interface CardOptimizerProps {
  creditCards: CreditCard[];
  giftCards: GiftCard[];
}

interface SpendScenario {
  id: string;
  name: string;
  icon: any;
  category: string;
  defaultAmount: number;
}

const SCENARIOS: SpendScenario[] = [
  { id: 'amazon', name: 'Amazon India Shopping', icon: ShoppingBag, category: 'Shopping', defaultAmount: 5000 },
  { id: 'flipkart', name: 'Flipkart Electronics/Fashion', icon: ShoppingBag, category: 'Shopping', defaultAmount: 4000 },
  { id: 'food', name: 'Swiggy / Zomato Dining', icon: Utensils, category: 'Food & Dining', defaultAmount: 1200 },
  { id: 'croma', name: 'Croma / Reliance Digital Tech', icon: Smartphone, category: 'Electronics', defaultAmount: 15000 },
  { id: 'flights', name: 'Flight Bookings (Indigo/Vistara)', icon: Plane, category: 'Travel', defaultAmount: 12000 },
  { id: 'fuel', name: 'Petrol / Diesel Fuel', icon: Flame, category: 'Fuel', defaultAmount: 3000 },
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
        strategyDesc = 'Direct airline booking gives 5 EDGE Miles per ₹100 (20% transfer to Accor ALL).';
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
    <div className="space-y-6">
      
      {/* Intro */}
      <div>
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-400" />
          <span>Smart Card & Voucher Swipe Optimizer</span>
        </h2>
        <p className="text-xs text-slate-400">Maximize Indian reward points, Gyftr multipliers, and offline vault balances before spending</p>
      </div>

      {/* Spend Scenario Selectors */}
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
              className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between h-24 ${
                isSelected
                  ? 'bg-amber-950/40 border-amber-500 shadow-md ring-1 ring-amber-500 text-amber-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <Icon className={`w-5 h-5 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`} />
              <div>
                <span className="text-[11px] font-bold block leading-tight text-white">{sc.name}</span>
                <span className="text-[10px] text-slate-500">₹{sc.defaultAmount.toLocaleString('en-IN')} avg</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Amount Slider / Input */}
      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-slate-300 block">Simulate Transaction Value</span>
          <span className="text-[11px] text-slate-500">How much are you planning to spend?</span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-slate-400 font-bold text-sm">₹</span>
          <input
            type="number"
            step="500"
            min="100"
            value={customAmount}
            onChange={(e) => setCustomAmount(parseFloat(e.target.value) || 0)}
            className="w-36 px-3 py-1.5 bg-slate-800 border border-slate-700 focus:border-amber-500 focus:outline-none rounded-lg text-sm font-bold text-white"
          />
        </div>
      </div>

      {/* Step 1: Check Offline Gift Card Vault First! */}
      {relevantGiftCard ? (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-950 border border-emerald-600/80 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-400">
              <Gift className="w-5 h-5 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-wider">Step 1 · Use Existing Vault Funds First!</span>
            </div>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              100% Free Already Saved
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            <div>
              <h4 className="text-base font-bold text-white">{relevantGiftCard.brand} Gift Card Available</h4>
              <p className="text-xs text-slate-400">
                You have <span className="text-emerald-400 font-bold">₹{relevantGiftCard.currentBalance.toLocaleString('en-IN')}</span> remaining in your offline vault!
              </p>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                Voucher Code: {relevantGiftCard.cardNumber} · PIN: {relevantGiftCard.pin}
              </p>
            </div>

            <div className="text-right">
              <span className="text-[11px] text-slate-400 block">Covers</span>
              <span className="text-lg font-bold text-emerald-400">
                ₹{Math.min(customAmount, relevantGiftCard.currentBalance).toLocaleString('en-IN')} of ₹{customAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
          <Info className="w-4 h-4 text-slate-500 shrink-0" />
          <span>No unspent gift card found in your vault for {scenario.name}. Check the recommended swipe strategy below:</span>
        </div>
      )}

      {/* Step 2: Best Credit Card Recommendation */}
      {bestCard && (
        <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 border border-amber-600/70 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-400">
              <Sparkles className="w-5 h-5 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-wider">Top Recommendation for {scenario.name}</span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-amber-300">
                {bestCard.returnPercent}% Return
              </span>
            </div>
          </div>

          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-400">{bestCard.card.bank}</span>
              <h3 className="text-lg font-extrabold text-white">{bestCard.card.cardName} (••{bestCard.card.last4})</h3>
              <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                {bestCard.strategyDesc}
              </p>
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-right shrink-0">
              <span className="text-[10px] uppercase font-semibold text-amber-400 block">Est. Rewards Value</span>
              <span className="text-xl font-bold text-amber-300">
                +₹{bestCard.estimatedSavings.toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">on ₹{customAmount.toLocaleString('en-IN')} spend</span>
            </div>
          </div>
        </div>
      )}

      {/* Alternative Cards Ranked */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">All Cards in Your Wallet Ranked for this Spend</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recommendations.slice(1).map(rec => (
            <div key={rec.card.id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="font-bold text-white block">{rec.card.bank} {rec.card.cardName}</span>
                <span className="text-slate-400 text-[11px] block">{rec.strategyDesc}</span>
              </div>
              <div className="text-right shrink-0 ml-3">
                <span className="font-bold text-slate-200 block">{rec.returnPercent}%</span>
                <span className="text-slate-400 text-[10px] font-medium">+₹{rec.estimatedSavings}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
