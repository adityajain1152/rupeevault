export type BankName = 
  | 'HDFC Bank' 
  | 'ICICI Bank' 
  | 'SBI Card' 
  | 'Axis Bank' 
  | 'American Express' 
  | 'OneCard' 
  | 'IDFC FIRST Bank' 
  | 'Kotak Mahindra' 
  | 'Standard Chartered' 
  | 'IndusInd Bank' 
  | 'RBL Bank' 
  | 'Yes Bank' 
  | 'AU Small Finance Bank' 
  | 'Federal Bank' 
  | 'Bank of Baroda (BOB)' 
  | 'Punjab National Bank (PNB)' 
  | 'Canara Bank' 
  | 'Union Bank of India' 
  | 'Indian Bank' 
  | 'Bank of India (BOI)' 
  | 'Central Bank of India' 
  | 'Indian Overseas Bank (IOB)' 
  | 'UCO Bank' 
  | 'Bank of Maharashtra' 
  | 'Punjab & Sind Bank' 
  | 'Bandhan Bank' 
  | 'CSB Bank' 
  | 'City Union Bank' 
  | 'DCB Bank' 
  | 'Dhanlaxmi Bank' 
  | 'Jammu & Kashmir Bank (J&K)' 
  | 'Karnataka Bank' 
  | 'Karur Vysya Bank' 
  | 'South Indian Bank' 
  | 'Tamilnad Mercantile Bank (TMB)' 
  | 'Nainital Bank' 
  | 'Equitas Small Finance Bank' 
  | 'Ujjivan Small Finance Bank' 
  | 'Jana Small Finance Bank' 
  | 'Suryoday Small Finance Bank' 
  | 'Utkarsh Small Finance Bank' 
  | 'ESAF Small Finance Bank' 
  | 'Shivalik Small Finance Bank' 
  | 'Capital Small Finance Bank' 
  | 'HSBC India' 
  | 'DBS Bank India' 
  | 'Citibank India' 
  | 'SBM Bank India' 
  | 'Deutsche Bank' 
  | 'Scapia (Federal)' 
  | 'Tata Neu / HDFC' 
  | 'Slice' 
  | 'Uni Card' 
  | 'Fi Money (Federal)' 
  | 'Jupiter (Federal)' 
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
  // Complete card details for easy storage & checkout access
  fullCardNumber?: string; // e.g. '4092 1234 5678 9012'
  cardholderName?: string; // e.g. 'ADITYA JAIN'
  expiryMonth?: string; // e.g. '10'
  expiryYear?: string; // e.g. '29'
  cvv?: string; // e.g. '492'
  atmPin?: string; // e.g. '1234'
  lastBillPayment?: {
    amount: number;
    paidAt: string;
    previousSpend: number;
    previousMinimumDue: number;
  };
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
  isBilled?: boolean; // True if billed in previous generated statement, false if unbilled in current cycle
  statementMonth?: string; // e.g. 'Oct 2026'
}

export interface CardStatement {
  id: string;
  cardId: string;
  cardName: string;
  bank: BankName;
  last4: string;
  fileName: string;
  fileSize: number;
  statementMonth: string; // e.g. 'Nov 2026'
  uploadedAt: string; // ISO string
  isPasswordProtected?: boolean;
  extractedTxCount: number;
  notes?: string;
}

export interface AppAction {
  id: string;
  timestamp: string; // ISO string
  type: 
    | 'pay_bill' 
    | 'update_bill' 
    | 'add_transaction' 
    | 'delete_transaction' 
    | 'add_card' 
    | 'edit_card' 
    | 'delete_card'
    | 'redeem_gift_card';
  title: string;
  description: string;
  cardName?: string;
  amount?: number;
  // Snapshot data needed to reverse the action cleanly
  revertData: {
    cardId?: string;
    previousCard?: CreditCard;
    previousStatementDueAmount?: number;
    previousMinimumDue?: number;
    previousCurrentSpend?: number;
    transaction?: Transaction;
    card?: CreditCard;
    giftCardId?: string;
    giftCard?: GiftCard;
    redemptionId?: string;
    redemptionAmount?: number;
  };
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
