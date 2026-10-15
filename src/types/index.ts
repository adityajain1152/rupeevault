export type BankName = 
  | 'HDFC Bank' 
  | 'ICICI Bank' 
  | 'Axis Bank' 
  | 'SBI Card' 
  | 'American Express' 
  | 'OneCard' 
  | 'IDFC FIRST Bank' 
  | 'Kotak Mahindra' 
  | 'Tata Neu / HDFC' 
  | 'Standard Chartered' 
  | 'Other';

export type CardNetwork = 'Visa' | 'Mastercard' | 'RuPay' | 'Amex' | 'Diners Club';

export type SpendCategory = 
  | 'E-Commerce' 
  | 'Dining & Food' 
  | 'Groceries' 
  | 'Travel' 
  | 'Electronics' 
  | 'Utilities & Bills' 
  | 'Gift Cards' 
  | 'Fuel' 
  | 'Entertainment' 
  | 'Fashion' 
  | 'Other';

export interface Milestone {
  id: string;
  targetAmount: number;
  rewardDesc: string;
  currentSpend: number;
  period: 'annual' | 'quarterly' | 'monthly';
  deadline?: string;
  unlocked: boolean;
}

export interface CreditCard {
  id: string;
  bank: BankName;
  cardName: string;
  network: CardNetwork;
  last4: string;
  creditLimit: number;
  currentSpend: number;
  billingDay: number; // e.g. 15th
  dueDay: number; // e.g. 5th of next month
  statementDueAmount: number;
  minimumDue: number;
  rewardType: 'points' | 'cashback' | 'miles';
  rewardPointsBalance: number;
  rewardPointValueInInr: number; // e.g., 1.0 for Infinia, 0.40 for Amex
  baseRewardRatePercent: number; // e.g. 3.3% or 5%
  gyftrMultiplier?: string; // e.g. '5X via SmartBuy Gyftr'
  themeColor: 'slate' | 'emerald' | 'violet' | 'amber' | 'rose' | 'blue' | 'black';
  milestones: Milestone[];
  notes?: string;
}

export interface Transaction {
  id: string;
  cardId: string;
  cardName: string;
  bank: BankName;
  last4: string;
  amount: number;
  merchant: string;
  category: SpendCategory;
  date: string; // ISO string YYYY-MM-DDTHH:mm:ss
  rewardPointsEarned: number;
  rewardType: 'points' | 'cashback' | 'miles';
  source: 'manual' | 'email_parser' | 'sms_parser' | 'simulated';
  rawSnippet?: string;
  notes?: string;
}

export interface GiftCardRedemption {
  id: string;
  amount: number;
  date: string;
  note: string;
  location?: string;
}

export type GiftCardCategory = 
  | 'Shopping' 
  | 'Food & Dining' 
  | 'Travel' 
  | 'Entertainment' 
  | 'Electronics' 
  | 'Fashion' 
  | 'Grocery' 
  | 'Other';

export interface GiftCard {
  id: string;
  brand: string;
  cardNumber: string; // 16-digit or voucher alphanumeric
  pin: string;
  originalBalance: number;
  currentBalance: number;
  expiryDate: string; // YYYY-MM-DD
  category: GiftCardCategory;
  source: string; // e.g., "Purchased on Gyftr with Infinia (5X Points)", "Hubble 8% off"
  purchasedWithCardId?: string;
  purchaseDate: string;
  redemptions: GiftCardRedemption[];
  brandColor: string; // Tailwind hex or class
  notes?: string;
  isArchived?: boolean;
}

export interface ParsedEmailData {
  type: 'credit_card_transaction' | 'gift_card_issuance' | 'statement_alert' | 'unknown';
  bank?: BankName;
  cardLast4?: string;
  amount?: number;
  merchant?: string;
  date?: string;
  availableLimit?: number;
  category?: SpendCategory;
  // Gift card specifics
  brand?: string;
  voucherCode?: string;
  pin?: string;
  giftCardValue?: number;
  expiryDate?: string;
  rawSnippet: string;
  confidence: number;
}

export interface EmailAlert {
  id: string;
  sender: string;
  subject: string;
  receivedAt: string;
  body: string;
  status: 'parsed_transaction' | 'parsed_giftcard' | 'pending' | 'ignored';
  parsedData?: ParsedEmailData;
}
