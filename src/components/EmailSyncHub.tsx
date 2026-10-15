import React, { useState } from 'react';
import { EmailAlert, ParsedEmailData, CreditCard, GiftCard, Transaction } from '../types';
import { parseIncomingEmail } from '../utils/emailParser';
import { SAMPLE_INDIAN_EMAILS, SampleEmailTemplate } from '../utils/sampleEmails';
import { 
  Mail, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Send, 
  RefreshCw, 
  Zap, 
  Clock, 
  Gift, 
  CreditCard as CardIcon,
  ShieldCheck,
  FileText
} from 'lucide-react';

interface EmailSyncHubProps {
  alerts: EmailAlert[];
  creditCards: CreditCard[];
  autoIngest: boolean;
  onToggleAutoIngest: (val: boolean) => void;
  onIngestParsedData: (data: ParsedEmailData) => void;
  onAddAlert: (alert: EmailAlert) => void;
  onClearAlerts: () => void;
}

export const EmailSyncHub: React.FC<EmailSyncHubProps> = ({
  alerts,
  creditCards,
  autoIngest,
  onToggleAutoIngest,
  onIngestParsedData,
  onAddAlert,
  onClearAlerts,
}) => {
  const [pastedEmail, setPastedEmail] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(SAMPLE_INDIAN_EMAILS[0].id);
  const [livePreview, setLivePreview] = useState<ParsedEmailData | null>(null);
  const [ingestedSuccessMessage, setIngestedSuccessMessage] = useState<string | null>(null);

  // Parse pasted email or preview
  const handleParseManual = () => {
    if (!pastedEmail.trim()) return;
    const parsed = parseIncomingEmail(pastedEmail);
    setLivePreview(parsed);
  };

  // Simulate incoming email from template
  const handleSimulateIncoming = (template: SampleEmailTemplate) => {
    const parsed = parseIncomingEmail(template.body);

    const newAlert: EmailAlert = {
      id: `alert-${Date.now()}`,
      sender: template.sender,
      subject: template.subject,
      receivedAt: new Date().toISOString(),
      body: template.body,
      status: parsed.type === 'gift_card_issuance' ? 'parsed_giftcard' : 'parsed_transaction',
      parsedData: parsed
    };

    onAddAlert(newAlert);
    setLivePreview(parsed);

    // If auto-ingest is enabled, ingest immediately!
    if (autoIngest) {
      onIngestParsedData(parsed);
      setIngestedSuccessMessage(`Auto-ingested ${parsed.type === 'gift_card_issuance' ? `${parsed.brand} Gift Card` : `₹${parsed.amount} at ${parsed.merchant}`}!`);
      setTimeout(() => setIngestedSuccessMessage(null), 3500);
    }
  };

  const handleTriggerSelectedTemplate = () => {
    const template = SAMPLE_INDIAN_EMAILS.find(t => t.id === selectedTemplateId) || SAMPLE_INDIAN_EMAILS[0];
    handleSimulateIncoming(template);
  };

  const handleTriggerRandomAlert = () => {
    const randomIndex = Math.floor(Math.random() * SAMPLE_INDIAN_EMAILS.length);
    handleSimulateIncoming(SAMPLE_INDIAN_EMAILS[randomIndex]);
  };

  const handleApproveManualIngest = () => {
    if (!livePreview) return;
    onIngestParsedData(livePreview);
    
    // Also save as alert
    const newAlert: EmailAlert = {
      id: `alert-${Date.now()}`,
      sender: livePreview.bank ? `${livePreview.bank.toLowerCase().replace(/\s+/g, '')}@alerts.in` : 'orders@voucher.in',
      subject: livePreview.type === 'gift_card_issuance' ? `Your ${livePreview.brand} Voucher Delivery` : `Alert: Card ending ${livePreview.cardLast4} debited`,
      receivedAt: new Date().toISOString(),
      body: pastedEmail,
      status: livePreview.type === 'gift_card_issuance' ? 'parsed_giftcard' : 'parsed_transaction',
      parsedData: livePreview
    };
    onAddAlert(newAlert);

    setIngestedSuccessMessage(`Successfully ingested into your ${livePreview.type === 'gift_card_issuance' ? 'Gift Card Vault' : 'Credit Card Spend'}!`);
    setTimeout(() => setIngestedSuccessMessage(null), 3500);
    setPastedEmail('');
    setLivePreview(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Intro Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-sky-950/70 via-slate-900 to-indigo-950/70 border border-sky-800/60 shadow-lg text-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-sky-500/20 text-sky-400">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="text-base font-bold text-white">Dynamic Email & SMS Alert Ingestion Engine</h2>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Automatically extracts transactions from Indian bank alert emails (HDFC, ICICI, Axis, SBI, Amex) and captures e-gift card codes/PINs from Woohoo, Gyftr, Amazon, Flipkart, & Myntra.
          </p>
        </div>

        {/* Auto-Ingest Toggle */}
        <div className="flex items-center gap-3 p-2 bg-slate-900/90 border border-slate-700/80 rounded-xl shrink-0">
          <div className="text-right">
            <span className="text-[11px] font-semibold text-slate-200 block">Auto-Ingest Alerts</span>
            <span className="text-[10px] text-slate-400">Add directly without prompt</span>
          </div>
          <button
            onClick={() => onToggleAutoIngest(!autoIngest)}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out ${
              autoIngest ? 'bg-emerald-600' : 'bg-slate-700'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                autoIngest ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {ingestedSuccessMessage && (
        <div className="p-3.5 bg-emerald-950/90 border border-emerald-600/80 rounded-xl text-emerald-200 text-xs font-semibold flex items-center gap-2 shadow-lg animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{ingestedSuccessMessage}</span>
        </div>
      )}

      {/* Ingestion Methods: Live Simulator + Manual Paste */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Method 1: Live Simulation & Testing */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-400 uppercase tracking-wider">Option A · Live Email Stream</span>
              <span className="text-[10px] text-slate-500">Realistic Indian Templates</span>
            </div>
            <h3 className="text-base font-bold text-white">Simulate Incoming Bank Alert or Voucher Email</h3>
            <p className="text-xs text-slate-400">
              Test how dynamic email feeds update your spend metrics, reward points, and gift card vault in real-time.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Choose Alert to Simulate:
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => {
                  setSelectedTemplateId(e.target.value);
                  const t = SAMPLE_INDIAN_EMAILS.find(item => item.id === e.target.value);
                  if (t) setPastedEmail(t.body);
                }}
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-sky-500 focus:outline-none rounded-xl text-xs text-white"
              >
                {SAMPLE_INDIAN_EMAILS.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.type === 'gift_card' ? '🎁 [Gift Card] ' : t.type === 'statement' ? '📄 [Statement] ' : '💳 [Bank Swipe] '}
                    {t.preview} ({t.sender})
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleTriggerSelectedTemplate}
                className="flex-1 py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Simulate Inbound Email</span>
              </button>

              <button
                onClick={handleTriggerRandomAlert}
                className="py-2 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-xl text-xs font-medium flex items-center gap-1 transition-colors"
                title="Randomly ingest one of the 9 Indian banking emails"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Random Alert</span>
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/80 text-[11px] text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Regex pattern matcher trained on Indian SMS & email structures</span>
          </div>
        </div>

        {/* Method 2: Manual Paste & Extract */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Option B · Direct Paste</span>
              <span className="text-[10px] text-slate-500">Raw Text / SMS / Forward</span>
            </div>
            <h3 className="text-base font-bold text-white">Paste Raw Email or SMS Alert Body</h3>
            <p className="text-xs text-slate-400">
              Paste transaction messages from HDFC, ICICI, SBI, Axis, Amex or voucher delivery notes from Woohoo & Gyftr.
            </p>
          </div>

          <div className="space-y-2">
            <textarea
              rows={4}
              value={pastedEmail}
              onChange={(e) => setPastedEmail(e.target.value)}
              placeholder="e.g. Alert: Update on your HDFC Bank Credit Card ending 4092 for INR 2,499.00 spent at AMAZON INDIA..."
              className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 focus:border-amber-500 focus:outline-none rounded-xl text-xs font-mono text-slate-200 placeholder-slate-500 resize-none"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const t = SAMPLE_INDIAN_EMAILS[1]; // Gyftr Flipkart
                  setPastedEmail(t.body);
                }}
                className="text-[11px] text-slate-400 hover:text-slate-200 underline decoration-slate-600"
              >
                Load Sample Gift Card Email
              </button>

              <button
                onClick={handleParseManual}
                disabled={!pastedEmail.trim()}
                className={`py-2 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm ${
                  !pastedEmail.trim()
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-amber-600 hover:bg-amber-500 text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Parse & Extract</span>
              </button>
            </div>
          </div>

          <div className="pt-2 text-[11px] text-slate-500">
            Parses card last 4 digits, ₹ amount, merchant, category, voucher codes, PINs & expiry dates.
          </div>
        </div>

      </div>

      {/* Live Extracted Preview Card (If parsed) */}
      {livePreview && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-sky-500/60 shadow-xl space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-sky-500/20 text-sky-400">
                {livePreview.type === 'gift_card_issuance' ? <Gift className="w-5 h-5" /> : <CardIcon className="w-5 h-5" />}
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">
                  {livePreview.type === 'gift_card_issuance' ? 'Gift Card / Voucher Detected' : 'Credit Card Transaction Detected'}
                </h4>
                <p className="text-xs text-slate-400">Confidence: {Math.round(livePreview.confidence * 100)}% Match</p>
              </div>
            </div>

            <button
              onClick={handleApproveManualIngest}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Approve & Ingest to Wallet</span>
            </button>
          </div>

          {/* Parsed Fields Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs bg-slate-950/70 p-4 rounded-xl border border-slate-800">
            {livePreview.type === 'gift_card_issuance' ? (
              <>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Brand</span>
                  <span className="font-bold text-white text-sm">{livePreview.brand}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Voucher Code</span>
                  <span className="font-mono font-bold text-slate-200">{livePreview.voucherCode}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">PIN</span>
                  <span className="font-mono font-bold text-amber-300">{livePreview.pin}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Value</span>
                  <span className="font-bold text-emerald-400 text-sm">₹{livePreview.giftCardValue?.toLocaleString('en-IN')}</span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Issuer & Card</span>
                  <span className="font-bold text-white">{livePreview.bank} (••{livePreview.cardLast4})</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Merchant</span>
                  <span className="font-bold text-slate-200">{livePreview.merchant}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Category</span>
                  <span className="font-medium text-slate-300">{livePreview.category}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold block">Debited Amount</span>
                  <span className="font-bold text-rose-400 text-sm">₹{livePreview.amount?.toLocaleString('en-IN')}</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Feed of Ingested Alerts */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Dynamic Email & Alert Ingestion Log</h3>
            <p className="text-xs text-slate-400">Stream of processed bank and gift card communications</p>
          </div>

          {alerts.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm('Clear all processed email alert logs?')) {
                  onClearAlerts();
                }
              }}
              className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
            >
              Clear Log
            </button>
          )}
        </div>

        {/* Alerts List */}
        <div className="space-y-3">
          {alerts.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-500">
              No alert emails received yet. Use the simulator above to test dynamic email ingestion!
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-200">{alert.sender}</span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-400 text-[11px]">
                      {new Date(alert.receivedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <h4 className="font-bold text-white text-sm">{alert.subject}</h4>
                  <p className="text-slate-400 text-[11px] line-clamp-2 font-mono bg-slate-950/40 p-2 rounded-lg border border-slate-800/60">
                    {alert.body}
                  </p>
                </div>

                {/* Status Badge */}
                <div className="shrink-0 flex items-center md:flex-col items-end gap-1.5">
                  <span className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border flex items-center gap-1 ${
                    alert.status === 'parsed_giftcard'
                      ? 'bg-amber-950/80 text-amber-300 border-amber-800/80'
                      : alert.status === 'parsed_transaction'
                      ? 'bg-sky-950/80 text-sky-300 border-sky-800/80'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}>
                    {alert.status === 'parsed_giftcard' ? <Gift className="w-3 h-3" /> : <CardIcon className="w-3 h-3" />}
                    <span>{alert.status === 'parsed_giftcard' ? 'Gift Card Vaulted' : 'Card Swipe Logged'}</span>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
};
