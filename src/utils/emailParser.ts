import { BankName, SpendCategory, ParsedEmailData, GiftCardCategory } from '../types';

/**
 * Intelligent Parser for Indian Credit Card Transaction Alerts and Gift Card Delivery Emails
 */

// Known merchant mappings to categories
const MERCHANT_CATEGORY_MAP: Record<string, SpendCategory> = {
  'AMAZON': 'E-Commerce',
  'AMAZON INDIA': 'E-Commerce',
  'AMAZON PAY': 'E-Commerce',
  'FLIPKART': 'E-Commerce',
  'AJIO': 'Fashion',
  'MYNTRA': 'Fashion',
  'SWIGGY': 'Dining & Food',
  'ZOMATO': 'Dining & Food',
  'STARBUCKS': 'Dining & Food',
  'MCDONALD': 'Dining & Food',
  'BLINKIT': 'Groceries',
  'ZEPTO': 'Groceries',
  'BIGBASKET': 'Groceries',
  'INSTAMART': 'Groceries',
  'NATURES BASKET': 'Groceries',
  'CROMA': 'Electronics',
  'RELIANCE DIGITAL': 'Electronics',
  'APPLE STORE': 'Electronics',
  'APPLE STORE INDIA': 'Electronics',
  'GYFTR': 'Gift Cards',
  'WOOHOO': 'Gift Cards',
  'HUBBLE': 'Gift Cards',
  'MAGICPIN': 'Gift Cards',
  'UBER': 'Travel',
  'OLA': 'Travel',
  'MAKEMYTRIP': 'Travel',
  'VISTARA': 'Travel',
  'INDIGO': 'Travel',
  'IRCTC': 'Travel',
  'BOOKMYSHOW': 'Entertainment',
  'PVR': 'Entertainment',
  'NETFLIX': 'Entertainment',
  'BPCL': 'Fuel',
  'HPCL': 'Fuel',
  'IOCL': 'Fuel',
  'AIRTEL': 'Utilities & Bills',
  'JIO': 'Utilities & Bills',
  'BESCOM': 'Utilities & Bills',
  'TATA NEU': 'E-Commerce',
  'LIFESTYLE': 'Fashion',
  'SHOPPERS STOP': 'Fashion',
  'ZUDIO': 'Fashion',
};

// Known gift card brands mapping to category and standard brand name
const BRAND_INFO: Record<string, { brand: string; category: GiftCardCategory; color: string }> = {
  'AMAZON': { brand: 'Amazon Pay', category: 'Shopping', color: '#FF9900' },
  'AMAZON PAY': { brand: 'Amazon Pay', category: 'Shopping', color: '#FF9900' },
  'FLIPKART': { brand: 'Flipkart', category: 'Shopping', color: '#2874F0' },
  'SWIGGY': { brand: 'Swiggy Money', category: 'Food & Dining', color: '#FC8019' },
  'ZOMATO': { brand: 'Zomato', category: 'Food & Dining', color: '#E23744' },
  'MYNTRA': { brand: 'Myntra', category: 'Fashion', color: '#FF3F6C' },
  'CROMA': { brand: 'Croma', category: 'Electronics', color: '#00B5B8' },
  'RELIANCE': { brand: 'Reliance Digital', category: 'Electronics', color: '#D8232A' },
  'MAKEMYTRIP': { brand: 'MakeMyTrip', category: 'Travel', color: '#E42529' },
  'BOOKMYSHOW': { brand: 'BookMyShow', category: 'Entertainment', color: '#E51837' },
  'STARBUCKS': { brand: 'Starbucks', category: 'Food & Dining', color: '#006241' },
  'UBER': { brand: 'Uber', category: 'Travel', color: '#000000' },
  'DOMINOS': { brand: 'Domino\'s', category: 'Food & Dining', color: '#006491' },
  'NYKAA': { brand: 'Nykaa', category: 'Fashion', color: '#FC2779' },
  'APPLE': { brand: 'Apple App Store', category: 'Entertainment', color: '#333333' },
  'LIFESTYLE': { brand: 'Lifestyle', category: 'Fashion', color: '#7E22CE' },
  'SHOPPERS STOP': { brand: 'Shoppers Stop', category: 'Fashion', color: '#111827' },
};

export function parseIncomingEmail(text: string): ParsedEmailData {
  const normalized = text.trim();

  // 1. Check for Gift Card / Voucher Delivery Emails
  const isGiftCardEmail = 
    /gift\s*card|e-gift|voucher|woohoo|gyftr|qwikcilver|pin[:\s]/i.test(normalized) &&
    /(?:card\s*(?:no|number)|voucher\s*code|gift\s*code)/i.test(normalized);

  if (isGiftCardEmail) {
    return parseGiftCardDetails(normalized);
  }

  // 2. Check for Statement Generation Emails
  const isStatement = /statement.*(?:generated|ready|due)|total amount due|minimum amount due/i.test(normalized);
  if (isStatement) {
    return parseStatementDetails(normalized);
  }

  // 3. Check for Credit Card Transaction Alerts
  return parseCreditCardTransaction(normalized);
}

function parseCreditCardTransaction(text: string): ParsedEmailData {
  let bank: BankName = 'Other';
  let cardLast4 = '';
  let amount = 0;
  let merchant = 'Unknown Merchant';
  let availableLimit: number | undefined;

  // Identify Bank
  if (/HDFC/i.test(text)) bank = 'HDFC Bank';
  else if (/ICICI/i.test(text)) bank = 'ICICI Bank';
  else if (/Axis/i.test(text)) bank = 'Axis Bank';
  else if (/SBI|SBICARD/i.test(text)) bank = 'SBI Card';
  else if (/American\s*Express|Amex/i.test(text)) bank = 'American Express';
  else if (/OneCard/i.test(text)) bank = 'OneCard';
  else if (/IDFC/i.test(text)) bank = 'IDFC FIRST Bank';
  else if (/Kotak/i.test(text)) bank = 'Kotak Mahindra';

  // Last 4 digits pattern: ending 4092, XX8004, card no. 1234, ending in 1004
  const last4Match = text.match(/(?:ending\s*(?:in|at)?|XX|\*{2,4}|card\s*(?:no\.?|number)?\s*[:\s]*|OneCard\s*\()(\d{4,5})/i);
  if (last4Match) {
    cardLast4 = last4Match[1];
  }

  // Amount extraction: INR 2,499.00 or Rs. 1,250 or Rs 350
  const amountMatch = text.match(/(?:INR|Rs\.?|₹)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (amountMatch) {
    amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  }

  // Available limit extraction
  const limitMatch = text.match(/(?:Avail(?:able)?\s*(?:credit)?\s*l(?:i)?m(?:i)?t|Limit)[:\s]*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (limitMatch) {
    availableLimit = parseFloat(limitMatch[1].replace(/,/g, ''));
  }

  // Merchant extraction
  // Pattern 1: spent at [MERCHANT] on [DATE]
  const merchantMatch1 = text.match(/spent at ([^.\n\r]+?)(?:\s+on|\.|$)/i);
  // Pattern 2: debited for ... at [MERCHANT] on
  const merchantMatch2 = text.match(/(?:at|to)\s+([A-Z0-9\s&-]{3,30}?)(?:\s+on|\s+using|\.|$)/i);
  // Pattern 3: made at [MERCHANT] using
  const merchantMatch3 = text.match(/(?:purchase of|made at)\s+.*?\s+(?:at|to)\s+([A-Z0-9\s&-]{3,30}?)(?:\s+on|\.|$)/i);

  if (merchantMatch1) {
    merchant = cleanMerchant(merchantMatch1[1]);
  } else if (merchantMatch2) {
    merchant = cleanMerchant(merchantMatch2[1]);
  } else if (merchantMatch3) {
    merchant = cleanMerchant(merchantMatch3[1]);
  }

  // Categorize
  const category = getCategoryForMerchant(merchant);

  const confidence = (amount > 0 ? 0.4 : 0) + (cardLast4 ? 0.3 : 0) + (bank !== 'Other' ? 0.3 : 0);

  return {
    type: 'credit_card_transaction',
    bank,
    cardLast4: cardLast4 || '4092',
    amount,
    merchant,
    category,
    availableLimit,
    date: new Date().toISOString(),
    rawSnippet: text.slice(0, 160),
    confidence: Math.min(confidence, 1.0)
  };
}

function parseStatementDetails(text: string): ParsedEmailData {
  let bank: BankName = 'Other';
  if (/HDFC/i.test(text)) bank = 'HDFC Bank';
  else if (/ICICI/i.test(text)) bank = 'ICICI Bank';
  else if (/Axis/i.test(text)) bank = 'Axis Bank';
  else if (/SBI/i.test(text)) bank = 'SBI Card';
  else if (/American\s*Express|Amex/i.test(text)) bank = 'American Express';

  const last4Match = text.match(/(?:ending\s*(?:in|at)?|XX|\*{2,4}|card\s*(?:no\.?|number)?\s*[:\s]*)(\d{4,5})/i);
  const totalDueMatch = text.match(/(?:Total\s*(?:Amount)?\s*Due)[:\s]*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i);
  const minDueMatch = text.match(/(?:Min(?:imum)?\s*(?:Amount)?\s*Due)[:\s]*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i);

  return {
    type: 'statement_alert',
    bank,
    cardLast4: last4Match ? last4Match[1] : '4092',
    amount: totalDueMatch ? parseFloat(totalDueMatch[1].replace(/,/g, '')) : 0,
    availableLimit: minDueMatch ? parseFloat(minDueMatch[1].replace(/,/g, '')) : undefined,
    merchant: 'Monthly Statement Due',
    category: 'Utilities & Bills',
    date: new Date().toISOString(),
    rawSnippet: text.slice(0, 160),
    confidence: 0.95
  };
}

function parseGiftCardDetails(text: string): ParsedEmailData {
  let brand = 'Voucher';
  let voucherCode = '';
  let pin = '';
  let giftCardValue = 0;
  let expiryDate = '';

  // Brand detection
  for (const [key, val] of Object.entries(BRAND_INFO)) {
    const rx = new RegExp(key, 'i');
    if (rx.test(text)) {
      brand = val.brand;
      break;
    }
  }

  // Voucher / Card Number detection
  // e.g. Card No: 6014 8521 9904 1123, Voucher Code: FKGC9482019482, Gift Code: MYN8839219
  const codeMatch = text.match(/(?:Card\s*(?:No|Number)|Voucher\s*Code|Gift\s*Code|Code)[:\s]+([A-Z0-9\s-]{6,26})/i);
  if (codeMatch) {
    voucherCode = codeMatch[1].replace(/\s+/g, ' ').trim();
  }

  // PIN detection
  // e.g. PIN: 8492, Card PIN: 4819, Secret PIN 1234
  const pinMatch = text.match(/(?:PIN|Card\s*PIN|Secret\s*(?:Code|PIN))[:\s]+([0-9]{4,8})/i);
  if (pinMatch) {
    pin = pinMatch[1].trim();
  }

  // Value / Balance detection
  // e.g. worth INR 2,000, Value: Rs. 1500, balance Rs. 500
  const valueMatch = text.match(/(?:worth|value|balance|amount|of)\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (valueMatch) {
    giftCardValue = parseFloat(valueMatch[1].replace(/,/g, ''));
  }

  // Expiry date detection
  // e.g. Valid till 14-Oct-2027, Expiry: 30-Nov-2027, Valid through 31/12/2026, 2027-10-14
  const expMatch = text.match(/(?:Valid\s*(?:till|through|upto)|Expires?\s*(?:on)?|Expiry)[:\s]+([\d]{1,2}[-/][\w\d]{2,3}[-/][\d]{2,4}|\d{4}-\d{2}-\d{2})/i);
  if (expMatch) {
    expiryDate = normalizeDateString(expMatch[1]);
  } else {
    // Default to 1 year from now
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    expiryDate = d.toISOString().split('T')[0];
  }

  const confidence = (voucherCode ? 0.4 : 0) + (pin ? 0.3 : 0) + (giftCardValue > 0 ? 0.3 : 0);

  return {
    type: 'gift_card_issuance',
    brand,
    voucherCode: voucherCode || 'VCHR-' + Math.floor(1000000000 + Math.random() * 9000000000),
    pin: pin || '1234',
    giftCardValue: giftCardValue || 1000,
    expiryDate,
    rawSnippet: text.slice(0, 160),
    confidence: Math.min(confidence, 1.0)
  };
}

function cleanMerchant(raw: string): string {
  let cleaned = raw.replace(/[0-9]{2}-[A-Za-z]{3}-[0-9]{2,4}.*$/, '').trim();
  cleaned = cleaned.replace(/^(POS\s*|ECOM\s*|VPA\s*)/i, '').trim();
  cleaned = cleaned.replace(/[*#]/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.toUpperCase();
}

export function getCategoryForMerchant(merchantName: string): SpendCategory {
  const upper = merchantName.toUpperCase();
  for (const [key, cat] of Object.entries(MERCHANT_CATEGORY_MAP)) {
    if (upper.includes(key)) return cat;
  }
  return 'Other';
}

export function getGiftCardBrandMeta(brandName: string): { category: GiftCardCategory; color: string } {
  const upper = brandName.toUpperCase();
  for (const [key, val] of Object.entries(BRAND_INFO)) {
    if (upper.includes(key)) {
      return { category: val.category, color: val.color };
    }
  }
  return { category: 'Shopping', color: '#4B5563' };
}

function normalizeDateString(raw: string): string {
  try {
    const parts = raw.split(/[-/]/);
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      }
      // e.g. 14-Oct-2027 or 14/10/2027
      const day = parts[0].padStart(2, '0');
      let month = parts[1];
      const months: Record<string, string> = {
        'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04', 'may': '05', 'jun': '06',
        'jul': '07', 'aug': '08', 'sep': '09', 'oct': '10', 'nov': '11', 'dec': '12'
      };
      if (isNaN(parseInt(month, 10))) {
        month = months[month.toLowerCase().slice(0, 3)] || '10';
      } else {
        month = month.padStart(2, '0');
      }
      let year = parts[2];
      if (year.length === 2) year = '20' + year;
      return `${year}-${month}-${day}`;
    }
  } catch (e) {
    // fallback
  }
  return new Date().toISOString().split('T')[0];
}
