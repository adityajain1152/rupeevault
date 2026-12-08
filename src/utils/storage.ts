import { CreditCard, GiftCard, Transaction, EmailAlert, AppAction, CardStatement } from '../types';

const STORAGE_KEYS = {
  CREDIT_CARDS: 'rupeevault_credit_cards_v1',
  GIFT_CARDS: 'rupeevault_gift_cards_v1',
  TRANSACTIONS: 'rupeevault_transactions_v1',
  STATEMENTS: 'rupeevault_statements_v1',
  EMAIL_ALERTS: 'rupeevault_email_alerts_v1',
  AUTO_INGEST: 'rupeevault_auto_ingest_v1',
  ACTIONS: 'rupeevault_actions_v1',
};

export const INITIAL_CREDIT_CARDS: CreditCard[] = [
  {
    id: 'card-infinia',
    bank: 'HDFC Bank',
    cardName: 'Infinia Metal Edition',
    network: 'Visa',
    last4: '4092',
    creditLimit: 800000,
    currentSpend: 84500,
    billingDay: 15,
    dueDay: 5,
    statementDueAmount: 42850,
    minimumDue: 2150,
    rewardType: 'points',
    rewardPointsBalance: 46200,
    rewardPointValueInInr: 1.0, // 1 RP = ₹1 on SmartBuy
    baseRewardRatePercent: 3.3,
    gyftrMultiplier: '5X via SmartBuy (16.5% return)',
    themeColor: 'black',
    milestones: [
      {
        id: 'inf-m1',
        targetAmount: 1000000,
        rewardDesc: 'Annual Fee Waiver (₹12,500 + GST)',
        currentSpend: 485000,
        period: 'annual',
        unlocked: false,
      }
    ],
    notes: 'Primary card for SmartBuy Gyftr vouchers, flights, and luxury dining.',
    fullCardNumber: '4092 8812 3456 4092',
    cardholderName: 'ADITYA JAIN',
    expiryMonth: '10',
    expiryYear: '29',
    cvv: '492',
    atmPin: '1410'
  },
  {
    id: 'card-amazon-icici',
    bank: 'ICICI Bank',
    cardName: 'Amazon Pay ICICI',
    network: 'Visa',
    last4: '8004',
    creditLimit: 300000,
    currentSpend: 28400,
    billingDay: 12,
    dueDay: 2,
    statementDueAmount: 28400,
    minimumDue: 1420,
    rewardType: 'cashback',
    rewardPointsBalance: 1420, // ₹ cashback
    rewardPointValueInInr: 1.0,
    baseRewardRatePercent: 1.0,
    gyftrMultiplier: '5% flat on Amazon India',
    themeColor: 'slate',
    milestones: [
      {
        id: 'ap-m1',
        targetAmount: 50000,
        rewardDesc: 'Lifetime Free Card No Annual Spend Condition',
        currentSpend: 50000,
        period: 'annual',
        unlocked: true,
      }
    ],
    notes: 'Use for Amazon Prime orders (5% cashback) and utilities (2%).',
    fullCardNumber: '4315 2201 9845 8004',
    cardholderName: 'ADITYA JAIN',
    expiryMonth: '08',
    expiryYear: '28',
    cvv: '804'
  },
  {
    id: 'card-axis-atlas',
    bank: 'Axis Bank',
    cardName: 'Atlas Travel Card',
    network: 'Mastercard',
    last4: '1923',
    creditLimit: 500000,
    currentSpend: 154000,
    billingDay: 20,
    dueDay: 10,
    statementDueAmount: 0,
    minimumDue: 0,
    lastBillPayment: {
      amount: 48600,
      paidAt: '2026-10-10T14:30:00Z',
      previousSpend: 48600,
      previousMinimumDue: 2430,
    },
    rewardType: 'miles',
    rewardPointsBalance: 12400,
    rewardPointValueInInr: 2.0, // 1 EDGE Mile = 2 Partner Points (Accor/ITC)
    baseRewardRatePercent: 4.0,
    gyftrMultiplier: '5X Miles on Direct Airlines',
    themeColor: 'violet',
    milestones: [
      {
        id: 'atl-m1',
        targetAmount: 300000,
        rewardDesc: 'Gold Tier Upgrade + 2,500 EDGE Miles Bonus',
        currentSpend: 154000,
        period: 'annual',
        unlocked: false,
      },
      {
        id: 'atl-m2',
        targetAmount: 750000,
        rewardDesc: 'Platinum Tier Upgrade + 5,000 EDGE Miles Bonus',
        currentSpend: 154000,
        period: 'annual',
        unlocked: false,
      }
    ],
    notes: 'Best for direct flight booking, hotel spends, and transfer to Accor ALL.',
    fullCardNumber: '5241 6720 1834 1923',
    cardholderName: 'ADITYA JAIN',
    expiryMonth: '12',
    expiryYear: '30',
    cvv: '923'
  },
  {
    id: 'card-amex-plat-travel',
    bank: 'American Express',
    cardName: 'Platinum Travel',
    network: 'Amex',
    last4: '1004',
    creditLimit: 450000,
    currentSpend: 185000,
    billingDay: 28,
    dueDay: 18,
    statementDueAmount: 34200,
    minimumDue: 1710,
    rewardType: 'points',
    rewardPointsBalance: 24500,
    rewardPointValueInInr: 0.45,
    baseRewardRatePercent: 2.0,
    gyftrMultiplier: '3X Reward Multiplier via Amex Gyftr',
    themeColor: 'blue',
    milestones: [
      {
        id: 'amx-m1',
        targetAmount: 190000,
        rewardDesc: '15,000 Bonus MR Points',
        currentSpend: 185000,
        period: 'annual',
        unlocked: false,
      },
      {
        id: 'amx-m2',
        targetAmount: 400000,
        rewardDesc: '25,000 Bonus MR Points + ₹10,000 Taj Voucher',
        currentSpend: 185000,
        period: 'annual',
        unlocked: false,
      }
    ],
    notes: 'Target ₹4 Lakhs spend before year-end to unlock Taj voucher + 40k MR points.'
  },
  {
    id: 'card-sbi-cashback',
    bank: 'SBI Card',
    cardName: 'Cashback SBI Card',
    network: 'Visa',
    last4: '6712',
    creditLimit: 200000,
    currentSpend: 34500,
    billingDay: 8,
    dueDay: 28,
    statementDueAmount: 14200,
    minimumDue: 750,
    rewardType: 'cashback',
    rewardPointsBalance: 1725,
    rewardPointValueInInr: 1.0,
    baseRewardRatePercent: 5.0,
    gyftrMultiplier: '5% Flat Online Cashback across merchants',
    themeColor: 'emerald',
    milestones: [
      {
        id: 'sbi-m1',
        targetAmount: 200000,
        rewardDesc: 'Annual Fee Reversal (₹999 + GST)',
        currentSpend: 95000,
        period: 'annual',
        unlocked: false,
      }
    ],
    notes: 'No voucher hassle - 5% direct online cashback on shopping, food, and clothes.'
  }
];

function getRelativeDateStr(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
}

export const INITIAL_GIFT_CARDS: GiftCard[] = [
  {
    id: 'gc-amz-2500',
    brand: 'Amazon Pay',
    cardNumber: '6014 8521 9904 1123',
    pin: '8492',
    originalBalance: 2500,
    currentBalance: 1850,
    expiryDate: getRelativeDateStr(365),
    category: 'Shopping',
    source: 'Gyftr SmartBuy via HDFC Infinia (5X Points)',
    purchasedWithCardId: 'card-infinia',
    purchaseDate: '2026-10-01',
    brandColor: '#FF9900',
    redemptions: [
      {
        id: 'red-1',
        amount: 650,
        date: '2026-10-08T18:20:00Z',
        note: 'Amazon Fresh organic groceries order',
        location: 'Online'
      }
    ],
    notes: 'Can be loaded to Amazon Pay wallet or used at checkout.'
  },
  {
    id: 'gc-bms-500',
    brand: 'BookMyShow',
    cardNumber: 'BMS-9941-8821',
    pin: '4419',
    originalBalance: 500,
    currentBalance: 500,
    expiryDate: getRelativeDateStr(5), // URGENT: Expires in 5 days!
    category: 'Entertainment',
    source: 'Paytm Movie Deal Promo',
    purchaseDate: '2026-09-20',
    brandColor: '#E51837',
    redemptions: [],
    notes: 'URGENT: Expires in 5 days! Redeem for weekend IMAX movie tickets.'
  },
  {
    id: 'gc-swiggy-500',
    brand: 'Swiggy Money',
    cardNumber: 'SWIGGY500OCT',
    pin: '7721',
    originalBalance: 500,
    currentBalance: 220,
    expiryDate: getRelativeDateStr(14), // Expires in 14 days!
    category: 'Food & Dining',
    source: 'Hubble App 7.5% Instant Discount',
    purchasedWithCardId: 'card-amazon-icici',
    purchaseDate: '2026-10-02',
    brandColor: '#FC8019',
    redemptions: [
      {
        id: 'red-2',
        amount: 280,
        date: '2026-10-06T13:45:00Z',
        note: 'Lunch bowl from FreshMenu',
        location: 'Swiggy App'
      }
    ],
    notes: 'Expires soon! 14 days remaining in 30-day alert window.'
  },
  {
    id: 'gc-fk-1000',
    brand: 'Flipkart',
    cardNumber: 'FKGC9482019482',
    pin: '3948',
    originalBalance: 1000,
    currentBalance: 1000,
    expiryDate: getRelativeDateStr(180),
    category: 'Shopping',
    source: 'Gyftr SmartBuy via HDFC Infinia (5X Points)',
    purchasedWithCardId: 'card-infinia',
    purchaseDate: '2026-10-10',
    brandColor: '#2874F0',
    redemptions: [],
    notes: 'Saved for upcoming Big Billion Days gadget purchase.'
  },
  {
    id: 'gc-croma-5000',
    brand: 'Croma',
    cardNumber: '7000 1234 8821 9012',
    pin: '4819',
    originalBalance: 5000,
    currentBalance: 5000,
    expiryDate: getRelativeDateStr(120),
    category: 'Electronics',
    source: 'Purchased with Axis Atlas (5X EDGE Miles)',
    purchasedWithCardId: 'card-axis-atlas',
    purchaseDate: '2026-09-15',
    brandColor: '#00B5B8',
    redemptions: [],
    notes: 'Offline store POS voucher. Present barcode or card number at billing counter.'
  },
  {
    id: 'gc-myntra-1500',
    brand: 'Myntra',
    cardNumber: 'MYN8839219',
    pin: '9281',
    originalBalance: 1500,
    currentBalance: 1500,
    expiryDate: '2027-10-15',
    category: 'Fashion',
    source: 'Amex Reward Multiplier (3X Points)',
    purchasedWithCardId: 'card-amex-plat-travel',
    purchaseDate: '2026-10-12',
    brandColor: '#FF3F6C',
    redemptions: [],
    notes: 'Bought for festive ethnic wear.'
  },
  {
    id: 'gc-starbucks-750',
    brand: 'Starbucks',
    cardNumber: '6081 4402 1899 3321',
    pin: '1109',
    originalBalance: 750,
    currentBalance: 420,
    expiryDate: '2027-02-14',
    category: 'Food & Dining',
    source: 'Woohoo Gift Store',
    purchaseDate: '2026-08-20',
    brandColor: '#006241',
    redemptions: [
      {
        id: 'red-3',
        amount: 330,
        date: '2026-09-12T17:10:00Z',
        note: 'Iced Caramel Macchiato',
        location: 'Starbucks Indiranagar'
      }
    ],
    notes: 'Barcode scannable at cafe cash register.'
  }
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    cardId: 'card-infinia',
    cardName: 'Infinia Metal Edition',
    bank: 'HDFC Bank',
    last4: '4092',
    amount: 14200,
    merchant: 'GYFTR SMARTBUY',
    category: 'Gift Cards',
    date: '2026-10-13T16:30:00Z',
    rewardPointsEarned: 2343, // ~16.5% return via 5X
    rewardType: 'points',
    source: 'email_parser',
    isBilled: false,
    statementMonth: 'Oct 2026 (Unbilled)',
    rawSnippet: 'Alert: You have made a transaction of INR 14,200.00 on your HDFC Bank Credit Card ending 4092 at GYFTR on 13-OCT-26.'
  },
  {
    id: 'tx-2',
    cardId: 'card-infinia',
    cardName: 'Infinia Metal Edition',
    bank: 'HDFC Bank',
    last4: '4092',
    amount: 2499,
    merchant: 'AMAZON INDIA',
    category: 'E-Commerce',
    date: '2026-10-14T14:22:10Z',
    rewardPointsEarned: 82,
    rewardType: 'points',
    source: 'email_parser',
    isBilled: false,
    statementMonth: 'Oct 2026 (Unbilled)',
    rawSnippet: 'Alert: Update on your HDFC Bank Credit Card ending 4092 for INR 2,499.00 spent at AMAZON INDIA on 14-OCT-26 14:22:10.'
  },
  {
    id: 'tx-infinia-billed-1',
    cardId: 'card-infinia',
    cardName: 'Infinia Metal Edition',
    bank: 'HDFC Bank',
    last4: '4092',
    amount: 42850,
    merchant: 'TAJ HOTELS & RESORTS',
    category: 'Travel',
    date: '2026-09-28T19:40:00Z',
    rewardPointsEarned: 1414,
    rewardType: 'points',
    source: 'email_parser',
    isBilled: true,
    statementMonth: 'Sep 2026 Statement',
    rawSnippet: 'Statement transaction: INR 42,850.00 at TAJ HOTELS MUMBAI billed in statement dated 15-Sep-2026.'
  },
  {
    id: 'tx-3',
    cardId: 'card-axis-atlas',
    cardName: 'Atlas Travel Card',
    bank: 'Axis Bank',
    last4: '1923',
    amount: 8500,
    merchant: 'AIR VISTARA',
    category: 'Travel',
    date: '2026-10-12T11:15:00Z',
    rewardPointsEarned: 425, // 5X Miles
    rewardType: 'miles',
    source: 'manual',
    isBilled: false,
    statementMonth: 'Oct 2026 (Unbilled)',
    rawSnippet: 'Flight to Delhi for business conference.'
  },
  {
    id: 'tx-atlas-billed-1',
    cardId: 'card-axis-atlas',
    cardName: 'Atlas Travel Card',
    bank: 'Axis Bank',
    last4: '1923',
    amount: 48600,
    merchant: 'MAKE MY TRIP FLIGHTS',
    category: 'Travel',
    date: '2026-09-18T10:00:00Z',
    rewardPointsEarned: 2430,
    rewardType: 'miles',
    source: 'email_parser',
    isBilled: true,
    statementMonth: 'Sep 2026 Statement (Paid)',
    rawSnippet: 'Statement transaction: INR 48,600.00 at MAKE MY TRIP billed in Sep cycle.'
  },
  {
    id: 'tx-4',
    cardId: 'card-amazon-icici',
    cardName: 'Amazon Pay ICICI',
    bank: 'ICICI Bank',
    last4: '8004',
    amount: 1250,
    merchant: 'SWIGGY',
    category: 'Dining & Food',
    date: '2026-10-14T12:00:00Z',
    rewardPointsEarned: 25,
    rewardType: 'cashback',
    source: 'sms_parser',
    isBilled: false,
    statementMonth: 'Oct 2026 (Unbilled)',
    rawSnippet: 'INR 1,250.00 was spent on your ICICI Bank Credit Card XX8004 on 14-Oct-26 at SWIGGY.'
  },
  {
    id: 'tx-icici-billed-1',
    cardId: 'card-amazon-icici',
    cardName: 'Amazon Pay ICICI',
    bank: 'ICICI Bank',
    last4: '8004',
    amount: 28400,
    merchant: 'CROMA ELECTRONICS',
    category: 'Electronics',
    date: '2026-09-25T15:20:00Z',
    rewardPointsEarned: 284,
    rewardType: 'cashback',
    source: 'email_parser',
    isBilled: true,
    statementMonth: 'Sep 2026 Statement',
    rawSnippet: 'INR 28,400.00 at CROMA billed in monthly statement.'
  },
  {
    id: 'tx-5',
    cardId: 'card-amex-plat-travel',
    cardName: 'Platinum Travel',
    bank: 'American Express',
    last4: '1004',
    amount: 8990,
    merchant: 'APPLE STORE INDIA',
    category: 'Electronics',
    date: '2026-10-14T09:30:00Z',
    rewardPointsEarned: 180,
    rewardType: 'points',
    source: 'email_parser',
    isBilled: false,
    statementMonth: 'Oct 2026 (Unbilled)',
    rawSnippet: 'Alert: You made a purchase of INR 8,990.00 on your American Express Card ending in 1004 at APPLE STORE INDIA.'
  },
  {
    id: 'tx-6',
    cardId: 'card-sbi-cashback',
    cardName: 'Cashback SBI Card',
    bank: 'SBI Card',
    last4: '6712',
    amount: 3450,
    merchant: 'FLIPKART',
    category: 'E-Commerce',
    date: '2026-10-11T18:40:00Z',
    rewardPointsEarned: 172.5, // 5% cashback
    rewardType: 'cashback',
    source: 'email_parser',
    isBilled: false,
    statementMonth: 'Oct 2026 (Unbilled)',
    rawSnippet: 'SBI Card ending 6712 debited for Rs 3,450.00 at FLIPKART on 11Oct26.'
  }
];

export const INITIAL_ALERTS: EmailAlert[] = [
  {
    id: 'alert-initial-1',
    sender: 'alerts@hdfcbank.net',
    subject: 'Alert: Update on your HDFC Bank Credit Card',
    receivedAt: '2026-10-14T14:22:10Z',
    body: 'Alert: Update on your HDFC Bank Credit Card ending 4092 for INR 2,499.00 spent at AMAZON INDIA on 14-OCT-26 14:22:10. Avail limit: INR 4,82,501.00.',
    status: 'parsed_transaction',
    parsedData: {
      type: 'credit_card_transaction',
      bank: 'HDFC Bank',
      cardLast4: '4092',
      amount: 2499,
      merchant: 'AMAZON INDIA',
      category: 'E-Commerce',
      date: '2026-10-14T14:22:10Z',
      rawSnippet: 'Alert: Update on your HDFC Bank Credit Card ending 4092 for INR 2,499.00 spent at AMAZON INDIA...',
      confidence: 1.0
    }
  },
  {
    id: 'alert-initial-2',
    sender: 'donotreply@woohoo.in',
    subject: 'Woohoo Delivery: Amazon Pay E-Gift Card Order #WH-448102',
    receivedAt: '2026-10-14T10:00:00Z',
    body: 'Woohoo: Your Amazon Pay E-Gift Card voucher worth INR 2,500 is ready. Card No: 6014 8521 9904 1123, PIN: 8492. Valid till 14-Oct-2027.',
    status: 'parsed_giftcard',
    parsedData: {
      type: 'gift_card_issuance',
      brand: 'Amazon Pay',
      voucherCode: '6014 8521 9904 1123',
      pin: '8492',
      giftCardValue: 2500,
      expiryDate: '2027-10-14',
      rawSnippet: 'Woohoo: Your Amazon Pay E-Gift Card voucher worth INR 2,500 is ready...',
      confidence: 1.0
    }
  }
];

export function getStoredCards(): CreditCard[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CREDIT_CARDS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CREDIT_CARDS, JSON.stringify(INITIAL_CREDIT_CARDS));
      return INITIAL_CREDIT_CARDS;
    }
    const parsed: CreditCard[] = JSON.parse(raw);
    const migrated = parsed.map(c => {
      if (!c.fullCardNumber) {
        const matchingInit = INITIAL_CREDIT_CARDS.find(init => init.id === c.id || init.last4 === c.last4);
        if (matchingInit && matchingInit.fullCardNumber) {
          return {
            ...c,
            fullCardNumber: matchingInit.fullCardNumber,
            cardholderName: matchingInit.cardholderName,
            expiryMonth: matchingInit.expiryMonth,
            expiryYear: matchingInit.expiryYear,
            cvv: matchingInit.cvv,
            atmPin: matchingInit.atmPin
          };
        }
      }
      return c;
    });
    return migrated;
  } catch {
    return INITIAL_CREDIT_CARDS;
  }
}

export function saveStoredCards(cards: CreditCard[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.CREDIT_CARDS, JSON.stringify(cards));
  } catch (e) {
    console.error('Failed to save credit cards', e);
  }
}

export function getStoredGiftCards(): GiftCard[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GIFT_CARDS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.GIFT_CARDS, JSON.stringify(INITIAL_GIFT_CARDS));
      return INITIAL_GIFT_CARDS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_GIFT_CARDS;
  }
}

export function saveStoredGiftCards(giftCards: GiftCard[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.GIFT_CARDS, JSON.stringify(giftCards));
  } catch (e) {
    console.error('Failed to save gift cards', e);
  }
}

export function getStoredTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
      return INITIAL_TRANSACTIONS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_TRANSACTIONS;
  }
}

export function saveStoredTransactions(txs: Transaction[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(txs));
  } catch (e) {
    console.error('Failed to save transactions', e);
  }
}

export function getStoredStatements(): CardStatement[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATEMENTS);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveStoredStatements(statements: CardStatement[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.STATEMENTS, JSON.stringify(statements));
  } catch (e) {
    console.error('Failed to save statements', e);
  }
}

export function getStoredAlerts(): EmailAlert[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EMAIL_ALERTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.EMAIL_ALERTS, JSON.stringify(INITIAL_ALERTS));
      return INITIAL_ALERTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_ALERTS;
  }
}

export function saveStoredAlerts(alerts: EmailAlert[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.EMAIL_ALERTS, JSON.stringify(alerts));
  } catch (e) {
    console.error('Failed to save email alerts', e);
  }
}

export function getAutoIngestSetting(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUTO_INGEST);
    return raw !== null ? JSON.parse(raw) : true;
  } catch {
    return true;
  }
}

export function saveAutoIngestSetting(enabled: boolean) {
  try {
    localStorage.setItem(STORAGE_KEYS.AUTO_INGEST, JSON.stringify(enabled));
  } catch (e) {
    console.error('Failed to save auto ingest setting', e);
  }
}

export function exportFullBackup(): string {
  const data = {
    exportDate: new Date().toISOString(),
    version: '1.0',
    creditCards: getStoredCards(),
    giftCards: getStoredGiftCards(),
    transactions: getStoredTransactions(),
    statements: getStoredStatements(),
    alerts: getStoredAlerts(),
    actions: getStoredActions(),
  };
  return JSON.stringify(data, null, 2);
}

export interface ImportInspectionResult {
  isValid: boolean;
  counts: {
    creditCards: number;
    giftCards: number;
    transactions: number;
    statements: number;
    alerts: number;
    actions: number;
  };
  parsedData: {
    creditCards: CreditCard[];
    giftCards: GiftCard[];
    transactions: Transaction[];
    statements: CardStatement[];
    alerts: EmailAlert[];
    actions: AppAction[];
  };
  errorMessage?: string;
}

export function inspectBackupJson(jsonString: string): ImportInspectionResult {
  const fallbackResult: ImportInspectionResult = {
    isValid: false,
    counts: { creditCards: 0, giftCards: 0, transactions: 0, statements: 0, alerts: 0, actions: 0 },
    parsedData: { creditCards: [], giftCards: [], transactions: [], statements: [], alerts: [], actions: [] },
    errorMessage: 'Invalid JSON format or corrupted file.'
  };

  if (!jsonString || !jsonString.trim()) {
    fallbackResult.errorMessage = 'The file is empty.';
    return fallbackResult;
  }

  try {
    const raw = JSON.parse(jsonString.trim());
    let cards: CreditCard[] = [];
    let giftCards: GiftCard[] = [];
    let txs: Transaction[] = [];
    let statements: CardStatement[] = [];
    let alerts: EmailAlert[] = [];
    let actions: AppAction[] = [];

    // Case 1: Standard object or dictionary
    if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
      if (Array.isArray(raw.creditCards)) cards = raw.creditCards;
      else if (Array.isArray(raw.cards)) cards = raw.cards;
      else if (Array.isArray(raw.credit_cards)) cards = raw.credit_cards;

      if (Array.isArray(raw.giftCards)) giftCards = raw.giftCards;
      else if (Array.isArray(raw.vouchers)) giftCards = raw.vouchers;
      else if (Array.isArray(raw.gift_cards)) giftCards = raw.gift_cards;

      if (Array.isArray(raw.transactions)) txs = raw.transactions;
      else if (Array.isArray(raw.txs)) txs = raw.txs;

      if (Array.isArray(raw.statements)) statements = raw.statements;

      if (Array.isArray(raw.alerts)) alerts = raw.alerts;
      else if (Array.isArray(raw.emails)) alerts = raw.emails;

      if (Array.isArray(raw.actions)) actions = raw.actions;
    } 
    // Case 2: Direct array of items
    else if (Array.isArray(raw)) {
      raw.forEach(item => {
        if (!item || typeof item !== 'object') return;
        if ('creditLimit' in item || 'billingDay' in item) {
          cards.push(item as CreditCard);
        } else if ('originalBalance' in item || 'pin' in item) {
          giftCards.push(item as GiftCard);
        } else if ('merchant' in item && 'amount' in item) {
          txs.push(item as Transaction);
        } else if ('fileName' in item && 'statementMonth' in item) {
          statements.push(item as CardStatement);
        } else if ('subject' in item && 'sender' in item) {
          alerts.push(item as EmailAlert);
        }
      });
    }

    const totalItems = cards.length + giftCards.length + txs.length + statements.length + alerts.length + actions.length;
    if (totalItems === 0) {
      return {
        ...fallbackResult,
        errorMessage: 'No RupeeVault credit cards, gift cards, or transactions found in this JSON file.'
      };
    }

    return {
      isValid: true,
      counts: {
        creditCards: cards.length,
        giftCards: giftCards.length,
        transactions: txs.length,
        statements: statements.length,
        alerts: alerts.length,
        actions: actions.length,
      },
      parsedData: {
        creditCards: cards,
        giftCards,
        transactions: txs,
        statements,
        alerts,
        actions,
      }
    };
  } catch (err: any) {
    return {
      ...fallbackResult,
      errorMessage: `JSON syntax error: ${err.message || 'Could not parse JSON'}`
    };
  }
}

export function importFullBackup(
  jsonString: string, 
  mode: 'replace' | 'merge' = 'replace'
): { success: boolean; message: string; counts: { creditCards: number; giftCards: number; transactions: number; alerts: number } } {
  const inspection = inspectBackupJson(jsonString);
  if (!inspection.isValid) {
    return {
      success: false,
      message: inspection.errorMessage || 'Invalid recovery file',
      counts: { creditCards: 0, giftCards: 0, transactions: 0, alerts: 0 }
    };
  }

  const { creditCards, giftCards, transactions, statements, alerts, actions } = inspection.parsedData;

  try {
    if (mode === 'replace') {
      if (creditCards.length > 0) saveStoredCards(creditCards);
      if (giftCards.length > 0) saveStoredGiftCards(giftCards);
      if (transactions.length > 0) saveStoredTransactions(transactions);
      if (statements.length > 0) saveStoredStatements(statements);
      if (alerts.length > 0) saveStoredAlerts(alerts);
      if (actions.length > 0) saveStoredActions(actions);
    } else {
      // Merge mode
      if (creditCards.length > 0) {
        const currentCards = getStoredCards();
        const merged = [...currentCards];
        creditCards.forEach(newCard => {
          const idx = merged.findIndex(c => c.id === newCard.id || (c.bank === newCard.bank && c.last4 === newCard.last4));
          if (idx >= 0) merged[idx] = newCard;
          else merged.push(newCard);
        });
        saveStoredCards(merged);
      }

      if (giftCards.length > 0) {
        const currentGcs = getStoredGiftCards();
        const merged = [...currentGcs];
        giftCards.forEach(newGc => {
          const idx = merged.findIndex(g => g.id === newGc.id || g.cardNumber === newGc.cardNumber);
          if (idx >= 0) merged[idx] = newGc;
          else merged.push(newGc);
        });
        saveStoredGiftCards(merged);
      }

      if (transactions.length > 0) {
        const currentTxs = getStoredTransactions();
        const existingIds = new Set(currentTxs.map(t => t.id));
        const newOnes = transactions.filter(t => !existingIds.has(t.id));
        saveStoredTransactions([...newOnes, ...currentTxs]);
      }

      if (statements.length > 0) {
        const currentStmts = getStoredStatements();
        const existingIds = new Set(currentStmts.map(s => s.id));
        const newOnes = statements.filter(s => !existingIds.has(s.id));
        saveStoredStatements([...newOnes, ...currentStmts]);
      }

      if (alerts.length > 0) {
        const currentAlerts = getStoredAlerts();
        const existingIds = new Set(currentAlerts.map(a => a.id));
        const newOnes = alerts.filter(a => !existingIds.has(a.id));
        saveStoredAlerts([...newOnes, ...currentAlerts]);
      }

      if (actions.length > 0) {
        saveStoredActions([...actions, ...getStoredActions()].slice(0, 30));
      }
    }

    return {
      success: true,
      message: mode === 'replace' ? 'Vault successfully restored from JSON backup!' : 'Data successfully merged with your existing vault!',
      counts: inspection.counts
    };
  } catch (err: any) {
    console.error('Failed to restore backup', err);
    return {
      success: false,
      message: `Failed to write data: ${err.message}`,
      counts: inspection.counts
    };
  }
}

export function getStoredActions(): AppAction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIONS);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveStoredActions(actions: AppAction[]) {
  try {
    // Keep max 30 recent actions
    localStorage.setItem(STORAGE_KEYS.ACTIONS, JSON.stringify(actions.slice(0, 30)));
  } catch (e) {
    console.error('Failed to save actions', e);
  }
}

export function resetToDefaults() {
  saveStoredCards(INITIAL_CREDIT_CARDS);
  saveStoredGiftCards(INITIAL_GIFT_CARDS);
  saveStoredTransactions(INITIAL_TRANSACTIONS);
  saveStoredStatements([]);
  saveStoredAlerts(INITIAL_ALERTS);
  saveStoredActions([]);
  saveAutoIngestSetting(true);
}
