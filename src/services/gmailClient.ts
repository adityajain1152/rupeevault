import { parseIncomingEmail } from '../utils/emailParser';
import { ParsedEmailData, BankName } from '../types';

export interface ProtectedStatementEmail {
  id: string;
  bank: BankName;
  cardLast4: string;
  subject: string;
  receivedAt: string;
  sender: string;
  hasPdfAttachment: boolean;
  attachmentName?: string;
  bodySnippet: string;
  passwordHint: string;
  totalDueEstimated?: number;
  dueDateEstimated?: string;
  status: 'locked' | 'unlocked';
}

export interface LiveGmailSyncResult {
  totalScanned: number;
  transactionsFound: Array<{
    emailId: string;
    subject: string;
    sender: string;
    date: string;
    parsed: ParsedEmailData;
  }>;
  giftCardsFound: Array<{
    emailId: string;
    subject: string;
    sender: string;
    date: string;
    parsed: ParsedEmailData;
  }>;
  protectedStatementsFound: ProtectedStatementEmail[];
  rawEmails: Array<{
    id: string;
    sender: string;
    subject: string;
    receivedAt: string;
    body: string;
    parsed: ParsedEmailData;
  }>;
}

// Indian Bank default password formulas
export const BANK_PASSWORD_HINTS: Record<string, string> = {
  'HDFC Bank': 'First 4 letters of your name in LOWERCASE + Date of Birth (DDMM). Example: If name is Aditya and DOB is 14-Oct, password is "adit1410".',
  'ICICI Bank': 'First 4 letters of your name in LOWERCASE + Date of Birth (DDMM). Example: "adit1410".',
  'SBI Card': 'Date of Birth (DDMMYYYY) + Last 4 digits of your SBI credit card. Example: "141019956712".',
  'Axis Bank': 'First 4 characters of your name in UPPERCASE + Last 4 digits of your Axis card. Example: "ADIT1923".',
  'American Express': 'Date of Birth in DDMM format. Example: "1410".',
  'IDFC FIRST Bank': 'Date of Birth in DDMM format + Last 4 digits of Card.',
  'Kotak Mahindra': 'Customer Relationship Number (CRN) or Date of Birth (DDMMYYYY).',
  'OneCard': 'Usually unprotected or DOB (DDMMYYYY).'
};

/**
 * Searches messages in Gmail with query
 */
export async function searchGmailMessages(
  query: string,
  maxResults = 25,
  accessToken: string
): Promise<{ id: string; threadId: string }[]> {
  const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages');
  url.searchParams.set('q', query);
  url.searchParams.set('maxResults', maxResults.toString());

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gmail API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  return data.messages || [];
}

/**
 * Decodes Gmail URL-safe Base64 string
 */
function decodeBase64(base64Str: string): string {
  try {
    const standardBase64 = base64Str.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(standardBase64);
    // Handle UTF-8 multi-byte characters
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

/**
 * Extracts plain text from Gmail payload structure
 */
function extractBodyFromPayload(payload: any): string {
  if (!payload) return '';

  if (payload.body && payload.body.data) {
    return decodeBase64(payload.body.data);
  }

  if (payload.parts && Array.isArray(payload.parts)) {
    // Prefer text/plain, fallback to text/html
    let plainText = '';
    let htmlText = '';

    for (const part of payload.parts) {
      if (part.mimeType === 'text/plain' && part.body && part.body.data) {
        plainText += decodeBase64(part.body.data) + '\n';
      } else if (part.mimeType === 'text/html' && part.body && part.body.data) {
        htmlText += decodeBase64(part.body.data);
      } else if (part.parts) {
        plainText += extractBodyFromPayload(part) + '\n';
      }
    }

    if (plainText.trim()) return plainText;
    if (htmlText) {
      // Strip simple HTML tags
      return htmlText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    }
  }

  return '';
}

/**
 * Fetches full message content by ID
 */
export async function getGmailMessageDetails(messageId: string, accessToken: string) {
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}?format=full`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch message details for ${messageId}`);
  }

  const data = await response.json();
  const headers = data.payload?.headers || [];

  const getHeader = (name: string) => {
    const h = headers.find((item: any) => item.name.toLowerCase() === name.toLowerCase());
    return h ? h.value : '';
  };

  const sender = getHeader('From');
  const subject = getHeader('Subject');
  const dateStr = getHeader('Date');
  const bodyText = extractBodyFromPayload(data.payload) || data.snippet || '';

  // Check for attachments (especially PDF statements)
  let hasPdfAttachment = false;
  let attachmentName = '';

  const checkPartsForAttachments = (parts: any[]) => {
    if (!parts) return;
    for (const part of parts) {
      if (part.filename && part.filename.toLowerCase().endsWith('.pdf')) {
        hasPdfAttachment = true;
        attachmentName = part.filename;
      }
      if (part.parts) checkPartsForAttachments(part.parts);
    }
  };

  if (data.payload?.parts) {
    checkPartsForAttachments(data.payload.parts);
  }

  return {
    id: data.id,
    sender,
    subject,
    date: dateStr ? new Date(dateStr).toISOString() : new Date().toISOString(),
    body: bodyText,
    snippet: data.snippet || '',
    hasPdfAttachment,
    attachmentName,
  };
}

/**
 * Live search and extraction of Indian Banking Alerts, Statements & Gift Card deliveries
 */
export async function fetchLiveIndianFinancialEmails(
  accessToken: string,
  daysLookback = 30
): Promise<LiveGmailSyncResult> {
  // Query tailored for Indian Bank alerts, Gyftr, Woohoo, Amazon Pay, Flipkart
  const indianBankQuery = `(from:(hdfcbank OR icicibank OR axisbank OR sbicard OR americanexpress OR idfcfirstbank OR onecard OR kotak OR woohoo.in OR gyftr.com OR qwikcilver OR swiggy.in OR zomato.com OR myntra.com OR hubble) OR subject:(debited OR "spent at" OR "was spent on" OR "transaction alert" OR "e-Statement" OR "statement has been generated" OR "Gift Card" OR "e-gift voucher" OR "Voucher Code")) newer_than:${daysLookback}d`;

  const messageSummaries = await searchGmailMessages(indianBankQuery, 25, accessToken);

  const result: LiveGmailSyncResult = {
    totalScanned: messageSummaries.length,
    transactionsFound: [],
    giftCardsFound: [],
    protectedStatementsFound: [],
    rawEmails: [],
  };

  // Fetch full messages in parallel batches of 5 to respect rate limits
  const batchSize = 5;
  for (let i = 0; i < messageSummaries.length; i += batchSize) {
    const chunk = messageSummaries.slice(i, i + batchSize);
    const messageDetails = await Promise.all(
      chunk.map(m => getGmailMessageDetails(m.id, accessToken).catch(err => {
        console.warn(`Error fetching email ${m.id}:`, err);
        return null;
      }))
    );

    for (const msg of messageDetails) {
      if (!msg) continue;

      const fullText = `${msg.subject}\n\n${msg.body}\n\n${msg.snippet}`;
      const parsed = parseIncomingEmail(fullText);

      result.rawEmails.push({
        id: msg.id,
        sender: msg.sender,
        subject: msg.subject,
        receivedAt: msg.date,
        body: msg.body.slice(0, 300) || msg.snippet,
        parsed,
      });

      // Check if this is a Statement email (potentially password protected)
      const isStatement = 
        /e-statement|statement.*generated|statement.*ready|total amount due/i.test(msg.subject + ' ' + msg.body) ||
        msg.hasPdfAttachment;

      if (isStatement) {
        let bank: BankName = 'Other';
        if (/HDFC/i.test(msg.sender + msg.subject)) bank = 'HDFC Bank';
        else if (/ICICI/i.test(msg.sender + msg.subject)) bank = 'ICICI Bank';
        else if (/Axis/i.test(msg.sender + msg.subject)) bank = 'Axis Bank';
        else if (/SBI/i.test(msg.sender + msg.subject)) bank = 'SBI Card';
        else if (/American\s*Express|Amex/i.test(msg.sender + msg.subject)) bank = 'American Express';
        else if (/IDFC/i.test(msg.sender + msg.subject)) bank = 'IDFC FIRST Bank';
        else if (/Kotak/i.test(msg.sender + msg.subject)) bank = 'Kotak Mahindra';

        const last4 = parsed.cardLast4 || (msg.subject.match(/(\d{4})/)?.[1]) || '4092';
        const hint = BANK_PASSWORD_HINTS[bank] || 'Usually your DOB (DDMM or DDMMYYYY) combined with card last 4 digits.';

        result.protectedStatementsFound.push({
          id: msg.id,
          bank,
          cardLast4: last4,
          subject: msg.subject,
          receivedAt: msg.date,
          sender: msg.sender,
          hasPdfAttachment: msg.hasPdfAttachment,
          attachmentName: msg.attachmentName || 'Credit_Card_eStatement.pdf',
          bodySnippet: msg.snippet,
          passwordHint: hint,
          totalDueEstimated: parsed.amount || undefined,
          dueDateEstimated: parsed.date,
          status: 'locked',
        });
      }

      // Categorize as transaction or gift card
      if (parsed.type === 'gift_card_issuance') {
        result.giftCardsFound.push({
          emailId: msg.id,
          subject: msg.subject,
          sender: msg.sender,
          date: msg.date,
          parsed,
        });
      } else if (parsed.type === 'credit_card_transaction' && parsed.amount && parsed.amount > 0) {
        result.transactionsFound.push({
          emailId: msg.id,
          subject: msg.subject,
          sender: msg.sender,
          date: msg.date,
          parsed,
        });
      }
    }
  }

  return result;
}
