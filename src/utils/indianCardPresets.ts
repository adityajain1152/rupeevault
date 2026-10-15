import { BankName, CardNetwork, CreditCard } from '../types';

export interface BankInfo {
  name: BankName;
  shortName: string;
  category: 'Private' | 'Public' | 'Foreign' | 'Fintech' | 'Small Finance';
  color: string;
}

export const ALL_INDIAN_BANKS: BankInfo[] = [
  // Major Private Banks
  { name: 'HDFC Bank', shortName: 'HDFC', category: 'Private', color: '#004c8f' },
  { name: 'ICICI Bank', shortName: 'ICICI', category: 'Private', color: '#b02a30' },
  { name: 'Axis Bank', shortName: 'Axis', category: 'Private', color: '#97144d' },
  { name: 'Kotak Mahindra', shortName: 'Kotak', category: 'Private', color: '#ed1c24' },
  { name: 'IndusInd Bank', shortName: 'IndusInd', category: 'Private', color: '#8b1d24' },
  { name: 'IDFC FIRST Bank', shortName: 'IDFC', category: 'Private', color: '#9d1d27' },
  { name: 'Yes Bank', shortName: 'Yes Bank', category: 'Private', color: '#005a9c' },
  { name: 'Federal Bank', shortName: 'Federal', category: 'Private', color: '#00427a' },
  { name: 'RBL Bank', shortName: 'RBL', category: 'Private', color: '#002f6c' },
  { name: 'Bandhan Bank', shortName: 'Bandhan', category: 'Private', color: '#003366' },
  { name: 'CSB Bank', shortName: 'CSB', category: 'Private', color: '#ea580c' },
  { name: 'City Union Bank', shortName: 'City Union', category: 'Private', color: '#0284c7' },
  { name: 'DCB Bank', shortName: 'DCB', category: 'Private', color: '#f59e0b' },
  { name: 'Dhanlaxmi Bank', shortName: 'Dhanlaxmi', category: 'Private', color: '#84cc16' },
  { name: 'Jammu & Kashmir Bank (J&K)', shortName: 'J&K Bank', category: 'Private', color: '#0d9488' },
  { name: 'Karnataka Bank', shortName: 'Karnataka', category: 'Private', color: '#dc2626' },
  { name: 'Karur Vysya Bank', shortName: 'KVB', category: 'Private', color: '#d97706' },
  { name: 'South Indian Bank', shortName: 'SIB', category: 'Private', color: '#7c3aed' },
  { name: 'Tamilnad Mercantile Bank (TMB)', shortName: 'TMB', category: 'Private', color: '#2563eb' },
  { name: 'Nainital Bank', shortName: 'Nainital', category: 'Private', color: '#059669' },

  // Public Sector Banks
  { name: 'SBI Card', shortName: 'SBI', category: 'Public', color: '#1a73e8' },
  { name: 'Bank of Baroda (BOB)', shortName: 'BOB', category: 'Public', color: '#f26522' },
  { name: 'Punjab National Bank (PNB)', shortName: 'PNB', category: 'Public', color: '#a20034' },
  { name: 'Canara Bank', shortName: 'Canara', category: 'Public', color: '#0090d0' },
  { name: 'Union Bank of India', shortName: 'Union Bank', category: 'Public', color: '#c8102e' },
  { name: 'Indian Bank', shortName: 'Indian Bank', category: 'Public', color: '#1d4ed8' },
  { name: 'Bank of India (BOI)', shortName: 'BOI', category: 'Public', color: '#e11d48' },
  { name: 'Central Bank of India', shortName: 'Central Bank', category: 'Public', color: '#b91c1c' },
  { name: 'Indian Overseas Bank (IOB)', shortName: 'IOB', category: 'Public', color: '#0891b2' },
  { name: 'UCO Bank', shortName: 'UCO', category: 'Public', color: '#4f46e5' },
  { name: 'Bank of Maharashtra', shortName: 'BOM', category: 'Public', color: '#c026d3' },
  { name: 'Punjab & Sind Bank', shortName: 'PSB', category: 'Public', color: '#ea580c' },

  // Small Finance Banks
  { name: 'AU Small Finance Bank', shortName: 'AU Bank', category: 'Small Finance', color: '#662d91' },
  { name: 'Equitas Small Finance Bank', shortName: 'Equitas', category: 'Small Finance', color: '#0284c7' },
  { name: 'Ujjivan Small Finance Bank', shortName: 'Ujjivan', category: 'Small Finance', color: '#f97316' },
  { name: 'Jana Small Finance Bank', shortName: 'Jana Bank', category: 'Small Finance', color: '#84cc16' },
  { name: 'Suryoday Small Finance Bank', shortName: 'Suryoday', category: 'Small Finance', color: '#eab308' },
  { name: 'Utkarsh Small Finance Bank', shortName: 'Utkarsh', category: 'Small Finance', color: '#06b6d4' },
  { name: 'ESAF Small Finance Bank', shortName: 'ESAF', category: 'Small Finance', color: '#10b981' },
  { name: 'Shivalik Small Finance Bank', shortName: 'Shivalik', category: 'Small Finance', color: '#6366f1' },
  { name: 'Capital Small Finance Bank', shortName: 'Capital', category: 'Small Finance', color: '#ec4899' },

  // Foreign Banks
  { name: 'American Express', shortName: 'Amex', category: 'Foreign', color: '#002663' },
  { name: 'Standard Chartered', shortName: 'StanChart', category: 'Foreign', color: '#007078' },
  { name: 'HSBC India', shortName: 'HSBC', category: 'Foreign', color: '#db0011' },
  { name: 'DBS Bank India', shortName: 'DBS', category: 'Foreign', color: '#e60000' },
  { name: 'Citibank India', shortName: 'Citibank', category: 'Foreign', color: '#003b70' },
  { name: 'SBM Bank India', shortName: 'SBM', category: 'Foreign', color: '#1e3a8a' },
  { name: 'Deutsche Bank', shortName: 'Deutsche', category: 'Foreign', color: '#0018a8' },

  // Co-branded & Fintech Cards
  { name: 'OneCard', shortName: 'OneCard', category: 'Fintech', color: '#111827' },
  { name: 'Tata Neu / HDFC', shortName: 'Tata Neu', category: 'Fintech', color: '#4f46e5' },
  { name: 'Scapia (Federal)', shortName: 'Scapia', category: 'Fintech', color: '#0d9488' },
  { name: 'Slice', shortName: 'Slice', category: 'Fintech', color: '#8b5cf6' },
  { name: 'Uni Card', shortName: 'Uni', category: 'Fintech', color: '#10b981' },
  { name: 'Fi Money (Federal)', shortName: 'Fi Money', category: 'Fintech', color: '#065f46' },
  { name: 'Jupiter (Federal)', shortName: 'Jupiter', category: 'Fintech', color: '#f59e0b' },
  { name: 'Other', shortName: 'Other', category: 'Private', color: '#4b5563' },
];

export interface CardPreset {
  id: string;
  bank: BankName;
  cardName: string;
  network: CardNetwork;
  themeColor: CreditCard['themeColor'];
  baseRewardRatePercent: number;
  rewardType: 'points' | 'cashback' | 'miles';
  rewardPointValueInInr: number;
  gyftrMultiplier: string;
  billingDay: number;
  dueDay: number;
  defaultLimit: number;
  perks: string;
  categoryTag?: 'cashback' | 'travel' | 'metal' | 'rupay' | 'popular';
}

export const POPULAR_INDIAN_CARD_PRESETS: CardPreset[] = [
  {
    id: 'hdfc-infinia',
    bank: 'HDFC Bank',
    cardName: 'Infinia Metal Edition',
    network: 'Visa',
    themeColor: 'black',
    baseRewardRatePercent: 3.3,
    rewardType: 'points',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '5X via SmartBuy Gyftr (16.5% return)',
    billingDay: 15,
    dueDay: 5,
    defaultLimit: 800000,
    perks: '5X on SmartBuy Gyftr, 1 RP = ₹1 on flights & hotels, Unlimited lounge access worldwide.',
    categoryTag: 'metal',
  },
  {
    id: 'hdfc-regalia-gold',
    bank: 'HDFC Bank',
    cardName: 'Regalia Gold',
    network: 'Visa',
    themeColor: 'amber',
    baseRewardRatePercent: 2.6,
    rewardType: 'points',
    rewardPointValueInInr: 0.65,
    gyftrMultiplier: '5X via SmartBuy (up to 13% return)',
    billingDay: 16,
    dueDay: 6,
    defaultLimit: 400000,
    perks: 'Complimentary Club Vistara Silver, 12 lounge visits/yr, milestone vouchers.',
    categoryTag: 'popular',
  },
  {
    id: 'hdfc-millennia',
    bank: 'HDFC Bank',
    cardName: 'Millennia Card',
    network: 'Visa',
    themeColor: 'blue',
    baseRewardRatePercent: 1.0,
    rewardType: 'cashback',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '5% Cashback on Amazon, Flipkart, Swiggy, Zomato',
    billingDay: 18,
    dueDay: 8,
    defaultLimit: 250000,
    perks: '5% flat cashback on 10 top merchant apps, ₹1,000 voucher per quarter.',
    categoryTag: 'cashback',
  },
  {
    id: 'hdfc-swiggy',
    bank: 'HDFC Bank',
    cardName: 'Swiggy HDFC Card',
    network: 'Mastercard',
    themeColor: 'rose',
    baseRewardRatePercent: 1.0,
    rewardType: 'cashback',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '10% on Swiggy + 5% on 1000+ online apps',
    billingDay: 15,
    dueDay: 5,
    defaultLimit: 200000,
    perks: '10% cashback on Swiggy Food/Instamart/Dineout + 5% on online shopping up to ₹1,500/mo.',
    categoryTag: 'cashback',
  },
  {
    id: 'icici-amazon-pay',
    bank: 'ICICI Bank',
    cardName: 'Amazon Pay ICICI',
    network: 'Visa',
    themeColor: 'slate',
    baseRewardRatePercent: 1.0,
    rewardType: 'cashback',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '5% flat uncapped on Amazon Prime',
    billingDay: 12,
    dueDay: 2,
    defaultLimit: 300000,
    perks: 'Lifetime Free (LTF), 5% unlimited cashback for Prime, 2% on bills, auto-credited to Amazon balance.',
    categoryTag: 'cashback',
  },
  {
    id: 'icici-emeralde',
    bank: 'ICICI Bank',
    cardName: 'Emeralde Private Metal',
    network: 'Visa',
    themeColor: 'black',
    baseRewardRatePercent: 3.0,
    rewardType: 'points',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '6 RP per ₹200 spend',
    billingDay: 10,
    dueDay: 30,
    defaultLimit: 1000000,
    perks: 'Unlimited international lounges, low 1.99% forex markup, BOGO movie tickets on BMS.',
    categoryTag: 'metal',
  },
  {
    id: 'axis-atlas',
    bank: 'Axis Bank',
    cardName: 'Atlas Travel Card',
    network: 'Mastercard',
    themeColor: 'violet',
    baseRewardRatePercent: 4.0,
    rewardType: 'miles',
    rewardPointValueInInr: 2.0,
    gyftrMultiplier: '5X EDGE Miles on direct flight/hotel bookings',
    billingDay: 20,
    dueDay: 10,
    defaultLimit: 500000,
    perks: '5 EDGE Miles = 10 Accor ALL Points (~₹18 return per 100 spend). Silver/Gold/Platinum tiers.',
    categoryTag: 'travel',
  },
  {
    id: 'axis-airtel',
    bank: 'Axis Bank',
    cardName: 'Airtel Axis Card',
    network: 'Mastercard',
    themeColor: 'rose',
    baseRewardRatePercent: 1.0,
    rewardType: 'cashback',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '25% on Airtel + 10% on Swiggy/Zomato/BigBasket',
    billingDay: 15,
    dueDay: 5,
    defaultLimit: 150000,
    perks: '25% cashback on Airtel bills, 10% on Swiggy/Zomato/BigBasket, direct bill statement credit.',
    categoryTag: 'cashback',
  },
  {
    id: 'axis-flipkart',
    bank: 'Axis Bank',
    cardName: 'Flipkart Axis Card',
    network: 'Visa',
    themeColor: 'blue',
    baseRewardRatePercent: 1.5,
    rewardType: 'cashback',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '5% Unlimited Cashback on Flipkart',
    billingDay: 18,
    dueDay: 8,
    defaultLimit: 200000,
    perks: '5% unlimited cashback on Flipkart & Cleartrip, 4% on preferred partners (Uber, Swiggy, PVR).',
    categoryTag: 'cashback',
  },
  {
    id: 'sbi-cashback',
    bank: 'SBI Card',
    cardName: 'Cashback SBI Card',
    network: 'Visa',
    themeColor: 'emerald',
    baseRewardRatePercent: 5.0,
    rewardType: 'cashback',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '5% flat across ALL online merchants',
    billingDay: 8,
    dueDay: 28,
    defaultLimit: 200000,
    perks: '5% flat online cashback up to ₹5,000/mo without merchant restrictions or voucher conversion.',
    categoryTag: 'cashback',
  },
  {
    id: 'sbi-simplyclick',
    bank: 'SBI Card',
    cardName: 'SimplyCLICK',
    network: 'Visa',
    themeColor: 'blue',
    baseRewardRatePercent: 1.25,
    rewardType: 'points',
    rewardPointValueInInr: 0.25,
    gyftrMultiplier: '10X points on partner merchants',
    billingDay: 14,
    dueDay: 4,
    defaultLimit: 150000,
    perks: '10X Reward Points on Amazon, BookMyShow, Cleartrip, Lenskart, Netmeds.',
    categoryTag: 'popular',
  },
  {
    id: 'amex-plat-travel',
    bank: 'American Express',
    cardName: 'Platinum Travel',
    network: 'Amex',
    themeColor: 'blue',
    baseRewardRatePercent: 2.0,
    rewardType: 'points',
    rewardPointValueInInr: 0.45,
    gyftrMultiplier: '3X via Amex Reward Multiplier',
    billingDay: 28,
    dueDay: 18,
    defaultLimit: 450000,
    perks: '₹4 Lakh spend unlocks 40,000 Bonus MR points + ₹10,000 Taj stay voucher (~₹26,000 value).',
    categoryTag: 'travel',
  },
  {
    id: 'amex-mrcc',
    bank: 'American Express',
    cardName: 'Membership Rewards (MRCC)',
    network: 'Amex',
    themeColor: 'amber',
    baseRewardRatePercent: 2.0,
    rewardType: 'points',
    rewardPointValueInInr: 0.40,
    gyftrMultiplier: '2X via Amex Gyftr',
    billingDay: 25,
    dueDay: 15,
    defaultLimit: 300000,
    perks: '1,000 bonus points on 4 swipes of ₹1,500/mo + 1,000 points on ₹20k monthly spend.',
    categoryTag: 'popular',
  },
  {
    id: 'onecard-metal',
    bank: 'OneCard',
    cardName: 'OneCard Metal Edition',
    network: 'Visa',
    themeColor: 'black',
    baseRewardRatePercent: 1.0,
    rewardType: 'points',
    rewardPointValueInInr: 0.10,
    gyftrMultiplier: '5X on Top 2 Spend Categories',
    billingDay: 20,
    dueDay: 10,
    defaultLimit: 350000,
    perks: 'Zero forex markup, 5X points on top 2 categories, metal build, instant in-app control.',
    categoryTag: 'metal',
  },
  {
    id: 'idfc-wealth',
    bank: 'IDFC FIRST Bank',
    cardName: 'FIRST Wealth',
    network: 'Visa',
    themeColor: 'rose',
    baseRewardRatePercent: 1.5,
    rewardType: 'points',
    rewardPointValueInInr: 0.25,
    gyftrMultiplier: '10X points on spends > ₹30,000/mo',
    billingDay: 15,
    dueDay: 5,
    defaultLimit: 500000,
    perks: 'Lifetime Free, 10X points above ₹30k/mo, 0.99% forex markup, spa and lounge access.',
    categoryTag: 'metal',
  },
  {
    id: 'scapia-federal',
    bank: 'Scapia (Federal)',
    cardName: 'Scapia Federal Travel',
    network: 'Visa',
    themeColor: 'emerald',
    baseRewardRatePercent: 2.0,
    rewardType: 'points',
    rewardPointValueInInr: 0.20,
    gyftrMultiplier: '4X Scapia coins on all spends',
    billingDay: 10,
    dueDay: 30,
    defaultLimit: 300000,
    perks: 'Zero forex fee, unlimited domestic airport lounge access on ₹5k spend, 10% on flights.',
    categoryTag: 'travel',
  },
  {
    id: 'tata-neu-infinity',
    bank: 'Tata Neu / HDFC',
    cardName: 'Tata Neu Infinity',
    network: 'RuPay',
    themeColor: 'violet',
    baseRewardRatePercent: 1.5,
    rewardType: 'cashback',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '10% NeuCoins on Tata Brands + 1.5% UPI',
    billingDay: 14,
    dueDay: 4,
    defaultLimit: 400000,
    perks: '10% on Tata Neu, Croma, BigBasket, 1.5% cashback on UPI QR scans via RuPay.',
    categoryTag: 'rupay',
  },
  {
    id: 'au-zenith-plus',
    bank: 'AU Small Finance Bank',
    cardName: 'Zenith+ Super Premium',
    network: 'Visa',
    themeColor: 'black',
    baseRewardRatePercent: 2.5,
    rewardType: 'points',
    rewardPointValueInInr: 0.50,
    gyftrMultiplier: '16 RP per ₹100 on dining/intl',
    billingDay: 12,
    dueDay: 2,
    defaultLimit: 600000,
    perks: '0.99% forex markup, Taj stay voucher on joining, 16 international lounge visits/yr.',
    categoryTag: 'metal',
  },
  {
    id: 'kotak-white',
    bank: 'Kotak Mahindra',
    cardName: 'Kotak White Reserve',
    network: 'Visa',
    themeColor: 'slate',
    baseRewardRatePercent: 2.5,
    rewardType: 'points',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: 'White Pass voucher unlocks at milestones',
    billingDay: 15,
    dueDay: 5,
    defaultLimit: 500000,
    perks: 'White Pass vouchers for luxury brands, low forex, golf and airport concierge.',
    categoryTag: 'metal',
  },
  {
    id: 'bob-eterna',
    bank: 'Bank of Baroda (BOB)',
    cardName: 'BOB Eterna',
    network: 'Visa',
    themeColor: 'amber',
    baseRewardRatePercent: 3.75,
    rewardType: 'points',
    rewardPointValueInInr: 0.25,
    gyftrMultiplier: '15 reward points per ₹100 online',
    billingDay: 10,
    dueDay: 30,
    defaultLimit: 400000,
    perks: '3.75% return on online shopping, travel, and dining. Unlimited domestic lounges.',
    categoryTag: 'popular',
  },
  {
    id: 'indusind-tiger',
    bank: 'IndusInd Bank',
    cardName: 'Tiger Credit Card',
    network: 'Mastercard',
    themeColor: 'amber',
    baseRewardRatePercent: 1.5,
    rewardType: 'points',
    rewardPointValueInInr: 0.40,
    gyftrMultiplier: '6 accelerated points per ₹100',
    billingDay: 18,
    dueDay: 8,
    defaultLimit: 350000,
    perks: 'Low 1.5% forex markup, BookMyShow 2 free movie tickets/mo, complimentary lounge access.',
    categoryTag: 'travel',
  },
  {
    id: 'hsbc-live-plus',
    bank: 'HSBC India',
    cardName: 'Live+ Dining & Grocery',
    network: 'Visa',
    themeColor: 'rose',
    baseRewardRatePercent: 1.5,
    rewardType: 'cashback',
    rewardPointValueInInr: 1.0,
    gyftrMultiplier: '10% on Dining, Food Delivery & Groceries',
    billingDay: 14,
    dueDay: 4,
    defaultLimit: 300000,
    perks: '10% flat cashback on Zomato, Swiggy, Blinkit, Instamart, and dining up to ₹1,000/mo.',
    categoryTag: 'cashback',
  }
];

/**
 * Formats raw numeric input into 4-4-4-4 card number chunks
 */
export function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  // Amex uses 4-6-5 format (15 digits)
  if (digits.startsWith('34') || digits.startsWith('37')) {
    const part1 = digits.slice(0, 4);
    const part2 = digits.slice(4, 10);
    const part3 = digits.slice(10, 15);
    return [part1, part2, part3].filter(Boolean).join(' ');
  }
  // Standard 16 digits: 4-4-4-4
  const parts = [];
  for (let i = 0; i < digits.length; i += 4) {
    parts.push(digits.slice(i, i + 4));
  }
  return parts.join(' ');
}

/**
 * Intelligently parses pasted credit card details
 * Example inputs:
 * "4092 1234 5678 9012 10/29 492 ADITYA JAIN"
 * "4092123456789012, 10/29, 492"
 */
export function parsePastedCardDetails(text: string): {
  cardNumber?: string;
  expiryMonth?: string;
  expiryYear?: string;
  cvv?: string;
  cardholderName?: string;
} {
  const clean = text.trim();
  const result: {
    cardNumber?: string;
    expiryMonth?: string;
    expiryYear?: string;
    cvv?: string;
    cardholderName?: string;
  } = {};

  // Extract card number (15 or 16 digits)
  const cardMatch = clean.match(/(?:(?:\d{4}[\s-]?){3}\d{4}|\d{4}[\s-]?\d{6}[\s-]?\d{5}|\d{15,16})/);
  if (cardMatch) {
    result.cardNumber = formatCardNumber(cardMatch[0]);
  }

  // Extract Expiry MM/YY or MM/YYYY
  const expMatch = clean.match(/(?:0[1-9]|1[0-2])\s*[/.-]\s*(?:20)?([2-9]\d)/);
  if (expMatch) {
    const parts = expMatch[0].split(/[/.-]/);
    result.expiryMonth = parts[0].trim().padStart(2, '0');
    result.expiryYear = parts[1].trim().slice(-2);
  }

  // Extract CVV (3 or 4 digits)
  const cvvMatch = clean.match(/(?:CVV|CVC|Security Code)?[:\s]*\b(\d{3,4})\b/i);
  if (cvvMatch) {
    result.cvv = cvvMatch[1];
  }

  // Extract Name (uppercase letters with space)
  const nameMatch = clean.match(/\b([A-Z]{2,20}(?:\s+[A-Z]{2,20}){1,3})\b/);
  if (nameMatch && !['VISA', 'MASTERCARD', 'RUPAY', 'AMEX'].includes(nameMatch[1])) {
    result.cardholderName = nameMatch[1];
  }

  return result;
}
