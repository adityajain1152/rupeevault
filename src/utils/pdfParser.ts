import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { CreditCard, Transaction, SpendCategory } from '../types';
import { getCategoryForMerchant } from './emailParser';

if (typeof pdfWorkerUrl === 'string' && pdfWorkerUrl) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

export const BANK_PASSWORD_HINTS: Record<string, string> = {
  'HDFC Bank': 'First 4 letters of your name in LOWERCASE + Date of Birth (DDMM). Example: "adit1410".',
  'ICICI Bank': 'First 4 letters of your name in LOWERCASE + Date of Birth (DDMM). Example: "adit1410".',
  'SBI Card': 'Date of Birth (DDMMYYYY) + Last 4 digits of your SBI card. Example: "141019956712".',
  'Axis Bank': 'First 4 characters of your name in UPPERCASE + Last 4 digits of your card. Example: "ADIT1923".',
  'American Express': 'Date of Birth in DDMM format. Example: "1410".',
  'IDFC FIRST Bank': 'Date of Birth in DDMM format + Last 4 digits of Card.',
  'Kotak Mahindra': 'Customer Relationship Number (CRN) or Date of Birth (DDMMYYYY).',
  'OneCard': 'Usually unprotected or Date of Birth (DDMMYYYY).',
};

export interface ExtractedPdfTransaction {
  id: string;
  date: string;
  merchant: string;
  amount: number;
  category: SpendCategory;
  selected: boolean;
}

export interface PdfExtractionResult {
  status: 'ok' | 'password_required' | 'wrong_password' | 'unreadable';
  pageCount: number;
  detectedMonth?: string;
  transactions: ExtractedPdfTransaction[];
  textPreview: string;
  isScannedLikely?: boolean;
  errorMessage?: string;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_PATTERN =
  'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';

export function inferStatementMonth(fileName: string, text = ''): string {
  const combined = `${fileName} ${text.slice(0, 2000)}`;
  const monthWordMatch = combined.match(
    new RegExp(`\\b(${MONTH_PATTERN})[-\\s_,']*(\\d{2,4})\\b`, 'i')
  );
  if (monthWordMatch) {
    const mShort = monthWordMatch[1].slice(0, 3);
    const mCap = mShort.charAt(0).toUpperCase() + mShort.slice(1).toLowerCase();
    const yrRaw = monthWordMatch[2];
    const yr = yrRaw.length === 2 ? `20${yrRaw}` : yrRaw;
    const yrNum = parseInt(yr, 10);
    if (yrNum >= 2000 && yrNum <= 2100) {
      return `${mCap} ${yr}`;
    }
  }

  // Try numeric date in header like "Statement Date: 15/10/2026" or "15-10-2026"
  const numDateMatch = combined.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  if (numDateMatch) {
    const mIdx = parseInt(numDateMatch[2], 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      return `${MONTH_NAMES[mIdx]} ${numDateMatch[3]}`;
    }
  }

  const now = new Date();
  return `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
}

function inferDefaultYear(text: string): number {
  const yearMatch = text.slice(0, 2500).match(/\b(20[1-3]\d)\b/);
  if (yearMatch) {
    return parseInt(yearMatch[1], 10);
  }
  return new Date().getFullYear();
}

function monthNameToNumber(m: string): number {
  const short = m.slice(0, 3).toLowerCase();
  const idx = MONTH_NAMES.findIndex(mn => mn.toLowerCase() === short);
  return idx >= 0 ? idx + 1 : 0;
}

function buildIsoDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000 || year > 2100) {
    return null;
  }
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const d = new Date(`${year}-${mm}-${dd}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function parseIndianStatementDate(rawDate: string, defaultYear: number): string | null {
  const clean = rawDate.replace(/['’,]/g, ' ').replace(/\s+/g, ' ').trim();

  // 1. YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = clean.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (isoMatch) {
    return buildIsoDate(parseInt(isoMatch[1], 10), parseInt(isoMatch[2], 10), parseInt(isoMatch[3], 10));
  }

  // 2. DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, DD/MM/YY
  const numeric = clean.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (numeric) {
    const day = parseInt(numeric[1], 10);
    const month = parseInt(numeric[2], 10);
    let year = parseInt(numeric[3], 10);
    if (numeric[3].length === 2) year += 2000;
    return buildIsoDate(year, month, day);
  }

  // 3. DD MMM YYYY | DD-MMM-YYYY | DD MMM YY | DD MMM
  const dmyNamed = clean.match(new RegExp(`^(\\d{1,2})[\\s-]+(${MONTH_PATTERN})(?:[\\s-]+(\\d{2,4}))?$`, 'i'));
  if (dmyNamed) {
    const day = parseInt(dmyNamed[1], 10);
    const month = monthNameToNumber(dmyNamed[2]);
    let year = dmyNamed[3] ? parseInt(dmyNamed[3], 10) : defaultYear;
    if (dmyNamed[3] && dmyNamed[3].length === 2) year += 2000;
    return buildIsoDate(year, month, day);
  }

  // 4. MMM DD, YYYY | Month DD YYYY | MMM DD (Amex India)
  const mdyNamed = clean.match(new RegExp(`^(${MONTH_PATTERN})[\\s-]+(\\d{1,2})(?:[\\s-]+(\\d{2,4}))?$`, 'i'));
  if (mdyNamed) {
    const month = monthNameToNumber(mdyNamed[1]);
    const day = parseInt(mdyNamed[2], 10);
    let year = mdyNamed[3] ? parseInt(mdyNamed[3], 10) : defaultYear;
    if (mdyNamed[3] && mdyNamed[3].length === 2) year += 2000;
    return buildIsoDate(year, month, day);
  }

  return null;
}

const LEADING_DATE_REGEX = new RegExp(
  `^(?:` +
    `\\d{4}[/-]\\d{1,2}[/-]\\d{1,2}|` +
    `\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|` +
    `\\d{1,2}[\\s-]+(?:${MONTH_PATTERN})(?:[\\s-,']+\\d{2,4})?|` +
    `(?:${MONTH_PATTERN})[\\s-]+\\d{1,2}(?:[\\s-,']+\\d{2,4})?` +
  `)(?=\\s|$|\\|)`,
  'i'
);

const LEADING_PREFIX_BEFORE_DATE = /^(?:(?:\d{1,3}|[A-Z0-9*X]{8,20})\s+(?=\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{1,2}[\s-][A-Za-z]{3}))/i;

function stripOptionalRowPrefix(line: string): string {
  return line.replace(LEADING_PREFIX_BEFORE_DATE, '').trim();
}

function isSummaryOrHeaderLine(line: string): boolean {
  return /^(?:page\s+\d+|statement\s+(?:date|period|summary)|domestic\s+transactions|international\s+transactions|date\s+transaction|total\s+(?:amount\s+)?due|minimum\s+(?:amount\s+)?due|opening\s+balance|closing\s+balance|previous\s+balance|credit\s+limit|available\s+credit|cash\s+limit|payment\s+due\s+date|reward\s+points\s+summary)/i.test(
    line.trim()
  );
}

function isNonSpendMerchant(merchant: string): boolean {
  return /\b(?:total\s*(?:amount\s*)?due|minimum\s*(?:amount\s*)?due|opening\s*balance|closing\s*balance|previous\s*balance|payment\s*received|bpay|bbps\s*payment|neft\s*(?:payment|credit)|imps\s*payment|autopay\s*(?:payment|debit)|thank\s*you\s*for\s*(?:your\s*)?payment|cashback\s*credit|refund\s*reversal|credit\s*limit|available\s*credit|cash\s*limit|points\s*summary)\b/i.test(
    merchant
  );
}

function hasDecimalCurrencyAmount(text: string): boolean {
  return /(?:^|\s|₹|Rs\.?|INR)[\d,]+\.\d{2}(?:\s|$|\(|Cr|Dr|C\b|D\b)/i.test(text);
}

export function extractTransactionsFromStatementText(text: string): ExtractedPdfTransaction[] {
  const defaultYear = inferDefaultYear(text);
  const rawLines = text
    .split(/\r?\n/)
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  // Merge multi-line transactions where Date + Description wrap across lines
  const mergedRows: string[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const cleanLine = stripOptionalRowPrefix(rawLines[i]);
    if (isSummaryOrHeaderLine(cleanLine)) continue;

    if (LEADING_DATE_REGEX.test(cleanLine)) {
      let combined = cleanLine;
      // If amount hasn't appeared yet on this line, peek up to 2 continuation lines
      let lookahead = 0;
      while (!hasDecimalCurrencyAmount(combined) && lookahead < 2 && i + 1 < rawLines.length) {
        const nextLine = stripOptionalRowPrefix(rawLines[i + 1]);
        if (LEADING_DATE_REGEX.test(nextLine) || isSummaryOrHeaderLine(nextLine)) {
          break;
        }
        combined = `${combined} ${nextLine}`;
        i++;
        lookahead++;
      }

      // If the very next line is just a solitary Cr/Dr/C/D indicator, attach it
      if (i + 1 < rawLines.length && /^\(?\s*(?:Cr|CR|Dr|DR|Credit|Debit|C|D)\s*\)?$/i.test(rawLines[i + 1])) {
        combined = `${combined} ${rawLines[i + 1]}`;
        i++;
      }

      mergedRows.push(combined);
    }
  }

  const results: ExtractedPdfTransaction[] = [];

  for (let i = 0; i < mergedRows.length; i++) {
    const row = mergedRows[i];
    const dateMatch = row.match(LEADING_DATE_REGEX);
    if (!dateMatch) continue;

    const rawDate = dateMatch[0];
    const isoDate = parseIndianStatementDate(rawDate, defaultYear);
    if (!isoDate) continue;

    let rest = row.slice(rawDate.length).trim();
    // Strip optional pipe / time stamp (e.g. "16:30:22", "| 16:30 |", "14:22 hrs")
    rest = rest.replace(/^\|?\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM|hrs))?\s*\|?\s*/i, '');
    // Strip optional secondary posting/value date right after transaction date (e.g. Axis/ICICI two-date columns)
    rest = rest.replace(
      new RegExp(`^(?:\\d{4}[/-]\\d{1,2}[/-]\\d{1,2}|\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|\\d{1,2}[\\s-]+(?:${MONTH_PATTERN})(?:[\\s-,']+\\d{2,4})?)\\s+`, 'i'),
      ''
    );
    // Strip optional long ICICI/bank reference / serial number right after date (7+ digits)
    rest = rest.replace(/^\d{7,}\s+/, '');

    // Find all monetary decimal matches in rest; the rightmost decimal match is the INR billed amount
    const decimalRegex =
      /(?:(?:INR|Rs\.?|₹)\s*)?([+-]?\s*(?:\d{1,3}(?:,\d{2,3})+|\d+)\.\d{2})(?:\s*(\(?\s*(?:Cr\.?|Dr\.?|Credit|Debit|C|D)\s*\)?))?(?=\s|$|[A-Za-z0-9+-])/gi;

    let pickedMatch: RegExpExecArray | null = null;
    let m: RegExpExecArray | null;
    while ((m = decimalRegex.exec(rest)) !== null) {
      pickedMatch = m;
    }

    // Fallback: if no decimal amount exists on row, look for explicit ₹/Rs/INR number or trailing comma-formatted amount
    if (!pickedMatch) {
      const intCurrencyRegex =
        /(?:(?:INR|Rs\.?|₹)\s*(\d{1,3}(?:,\d{2,3})+|\d{2,})|(\d{1,3}(?:,\d{2,3})+))(?:\s*(\(?\s*(?:Cr\.?|Dr\.?|Credit|Debit|C|D)\s*\)?))?\s*$/i;
      const intMatch = intCurrencyRegex.exec(rest);
      if (intMatch) {
        const matchedNum = intMatch[1] || intMatch[2];
        const fakeMatch = Object.assign(
          [intMatch[0], matchedNum, intMatch[3] || ''] as unknown as RegExpExecArray,
          { index: intMatch.index, input: intMatch.input }
        );
        pickedMatch = fakeMatch;
      }
    }

    if (!pickedMatch || pickedMatch.index === undefined) continue;

    const rawNumStr = pickedMatch[1].replace(/[\s,]/g, '');
    const drCrRaw = (pickedMatch[2] || '').replace(/[().\s]/g, '').toUpperCase();

    // Check trailing text right after the matched amount too (e.g., if Cr/C appeared after a space or points)
    const afterAmount = rest.slice(pickedMatch.index + pickedMatch[0].length).trim();
    const afterCreditMatch = afterAmount.match(/^\(?\s*(CR|CREDIT|C)\.?\s*\)?(?:\s|$)/i);

    if (
      drCrRaw === 'CR' ||
      drCrRaw === 'C' ||
      drCrRaw === 'CREDIT' ||
      afterCreditMatch ||
      rawNumStr.startsWith('-')
    ) {
      // Skip payments, refunds, reversals, and credit entries
      continue;
    }

    const amount = parseFloat(rawNumStr.replace(/^\+/, ''));
    if (!amount || amount <= 0 || amount > 10000000) continue;

    let merchant = rest.slice(0, pickedMatch.index).trim();
    // Clean trailing currency symbols, pipes, and leftover forex/points markers
    merchant = merchant
      .replace(/\s*(?:INR|Rs\.?|₹|\|)\s*$/i, '')
      .replace(/\s+(?:USD|EUR|GBP|AED|SGD)\s+[\d,]+\.\d{2}\s*$/i, '')
      .replace(/\s+[+-]\s*$/, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (merchant.length < 2 || /^\d+$/.test(merchant)) continue;
    if (isNonSpendMerchant(merchant)) continue;

    results.push({
      id: `pdf-tx-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      date: isoDate,
      merchant,
      amount,
      category: getCategoryForMerchant(merchant),
      selected: true,
    });
  }

  return results.slice(0, 1000);
}

interface TextCell {
  x: number;
  y: number;
  width: number;
  str: string;
}

function reconstructLinesFromTextItems(items: any[]): string {
  const cells: TextCell[] = [];
  for (const item of items) {
    if (!item || typeof item.str !== 'string') continue;
    if (!item.str.trim() && item.str !== ' ') continue;
    const x = Number(item.transform?.[4] ?? 0);
    const y = Number(item.transform?.[5] ?? 0);
    const width = Number(item.width ?? 0);
    cells.push({ x, y, width, str: item.str });
  }

  if (cells.length === 0) return '';

  // Sort strictly top-to-bottom (descending Y), then left-to-right (ascending X)
  // Using exact Y ensures strict weak ordering (no TimSort comparator transitivity violations)
  cells.sort((a, b) => {
    if (b.y !== a.y) return b.y - a.y;
    return a.x - b.x;
  });

  // Group cells into horizontal lines with 4.0pt Y tolerance
  const rows: TextCell[][] = [];
  let currentRow: TextCell[] = [];
  let anchorY = cells[0].y;

  for (const cell of cells) {
    if (Math.abs(cell.y - anchorY) <= 4.0) {
      currentRow.push(cell);
    } else {
      if (currentRow.length > 0) {
        rows.push(currentRow);
      }
      currentRow = [cell];
      anchorY = cell.y;
    }
  }
  if (currentRow.length > 0) {
    rows.push(currentRow);
  }

  // Reconstruct each line preserving word boundaries without breaking split digits/dates
  const lineStrings = rows.map(row => {
    row.sort((a, b) => a.x - b.x);
    let line = '';
    let prev: TextCell | null = null;

    for (const cell of row) {
      const text = cell.str;
      if (!prev) {
        line += text;
        prev = cell;
        continue;
      }

      const prevEnd = prev.x + (prev.width > 0 ? prev.width : 0);
      const gap = prev.width > 0 ? cell.x - prevEnd : 4;

      if (
        gap <= 1.6 ||
        line.endsWith(' ') ||
        text.startsWith(' ') ||
        /^[.,/:)]$/.test(text.trim()) ||
        /[/(]$/.test(line)
      ) {
        line += text;
      } else {
        line += ' ' + text;
      }
      prev = cell;
    }

    return line.replace(/\s+/g, ' ').trim();
  });

  return lineStrings.filter(Boolean).join('\n');
}

async function openPdfWithFallback(buffer: ArrayBuffer, password?: string) {
  const params = {
    data: new Uint8Array(buffer.slice(0)),
    password: password || undefined,
    useSystemFonts: true,
    disableFontFace: true,
    isEvalSupported: false,
    verbosity: 0,
  };

  try {
    return await pdfjsLib.getDocument(params).promise;
  } catch (err: any) {
    // Do not retry if it's genuinely asking for or rejecting a password
    if (err?.name === 'PasswordException') {
      throw err;
    }

    // Fallback to in-bundle main-thread worker if external WebWorker failed in iframe/CSP
    if (!(globalThis as any).pdfjsWorker) {
      const workerMod = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs');
      (globalThis as any).pdfjsWorker = workerMod;
    }

    return await pdfjsLib.getDocument({
      ...params,
      data: new Uint8Array(buffer.slice(0)),
    }).promise;
  }
}

export async function parsePdfStatementFile(
  file: File,
  password?: string
): Promise<PdfExtractionResult> {
  try {
    const buffer = await file.arrayBuffer();
    const pdf = await openPdfWithFallback(buffer, password);
    const pageCount = pdf.numPages;
    let fullText = '';

    const maxPages = Math.min(pageCount, 100);
    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = reconstructLinesFromTextItems(content.items as any[]);
      if (pageText) {
        fullText += pageText + '\n';
      }
    }

    const trimmedText = fullText.trim();
    const isScannedLikely = pageCount > 0 && trimmedText.length < 30;
    const transactions = extractTransactionsFromStatementText(fullText);
    const detectedMonth = inferStatementMonth(file.name, fullText);

    return {
      status: 'ok',
      pageCount,
      detectedMonth,
      transactions,
      textPreview: trimmedText.slice(0, 2500),
      isScannedLikely,
    };
  } catch (err: any) {
    if (err?.name === 'PasswordException') {
      if (err.code === 2 || password) {
        return {
          status: 'wrong_password',
          pageCount: 0,
          transactions: [],
          textPreview: '',
          errorMessage: 'Incorrect PDF password. Please check the bank formula hint and try again.',
        };
      }
      return {
        status: 'password_required',
        pageCount: 0,
        transactions: [],
        textPreview: '',
        errorMessage: 'This PDF statement is password-protected.',
      };
    }

    return {
      status: 'unreadable',
      pageCount: 0,
      detectedMonth: inferStatementMonth(file.name),
      transactions: [],
      textPreview: '',
      errorMessage: `Could not read PDF text (${err?.message || 'unsupported or scanned PDF'}). You can still save the PDF or paste transaction lines below.`,
    };
  }
}

export function buildTransactionsFromExtracted(
  card: CreditCard,
  extracted: ExtractedPdfTransaction[],
  statementMonth: string
): Transaction[] {
  return extracted
    .filter(item => item.selected)
    .map(item => {
      const rate = (card.baseRewardRatePercent || 2.0) / 100;
      const earnedVal = item.amount * rate;
      const rewardPointsEarned = Math.round(earnedVal / (card.rewardPointValueInInr || 1.0));

      return {
        id: `tx-pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        cardId: card.id,
        cardName: card.cardName,
        bank: card.bank,
        last4: card.last4,
        amount: item.amount,
        merchant: item.merchant,
        category: item.category,
        date: item.date,
        rewardPointsEarned,
        rewardType: card.rewardType,
        source: 'manual',
        isBilled: true,
        statementMonth,
        notes: `Imported from ${statementMonth} PDF statement`,
      };
    });
}
