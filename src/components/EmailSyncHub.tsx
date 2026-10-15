import React, { useState, useEffect } from 'react';
import { EmailAlert, ParsedEmailData, CreditCard } from '../types';
import { parseIncomingEmail } from '../utils/emailParser';
import { SAMPLE_INDIAN_EMAILS, SampleEmailTemplate } from '../utils/sampleEmails';
import { 
  googleSignIn, 
  logout, 
  initAuth, 
  getAccessToken 
} from '../services/gmailAuth';
import { 
  fetchLiveIndianFinancialEmails, 
  LiveGmailSyncResult, 
  ProtectedStatementEmail 
} from '../services/gmailClient';
import { StatementPasswordModal } from './StatementPasswordModal';
import { 
  Mail, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  RefreshCw, 
  Zap, 
  Clock, 
  Gift, 
  CreditCard as CardIcon, 
  ShieldCheck, 
  FileText,
  Lock,
  Unlock,
  KeyRound,
  LogOut,
  SlidersHorizontal,
  ChevronRight,
  ExternalLink,
  Inbox
} from 'lucide-react';
import { User } from 'firebase/auth';

interface EmailSyncHubProps {
  alerts: EmailAlert[];
  creditCards: CreditCard[];
  autoIngest: boolean;
  onToggleAutoIngest: (val: boolean) => void;
  onIngestParsedData: (data: ParsedEmailData) => void;
  onAddAlert: (alert: EmailAlert) => void;
  onClearAlerts: () => void;
  onApplyStatement: (cardId: string, statementDue: number, minimumDue: number, dueDate: string) => void;
}

export const EmailSyncHub: React.FC<EmailSyncHubProps> = ({
  alerts,
  creditCards,
  autoIngest,
  onToggleAutoIngest,
  onIngestParsedData,
  onAddAlert,
  onClearAlerts,
  onApplyStatement,
}) => {
  // Gmail Auth State
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncLookbackDays, setSyncLookbackDays] = useState<number>(30);
  const [syncResult, setSyncResult] = useState<LiveGmailSyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Statement Password Modal state
  const [activeStatementForPassword, setActiveStatementForPassword] = useState<ProtectedStatementEmail | null>(null);

  // Manual & Simulator state
  const [activeTab, setActiveTab] = useState<'live_gmail' | 'simulator' | 'paste'>('live_gmail');
  const [pastedEmail, setPastedEmail] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(SAMPLE_INDIAN_EMAILS[0].id);
  const [livePreview, setLivePreview] = useState<ParsedEmailData | null>(null);
  const [ingestedSuccessMessage, setIngestedSuccessMessage] = useState<string | null>(null);

  // Listen to Auth State
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
      }
    );
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Connect Gmail with Google
  const handleConnectGmail = async () => {
    setIsConnecting(true);
    setSyncError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        setIngestedSuccessMessage(`Connected to ${res.user.email}! You can now scan for bank alerts and e-statements.`);
        setTimeout(() => setIngestedSuccessMessage(null), 4000);
      }
    } catch (err: any) {
      console.error('Failed to connect Gmail:', err);
      setSyncError(err.message || 'Failed to connect Gmail account. Please check popups.');
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect Gmail
  const handleDisconnect = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setSyncResult(null);
  };

  // Live Inbox Scan
  const handleScanLiveGmail = async () => {
    const currentToken = token || (await getAccessToken());
    if (!currentToken) {
      handleConnectGmail();
      return;
    }

    setIsSyncing(true);
    setSyncError(null);
    try {
      const results = await fetchLiveIndianFinancialEmails(currentToken, syncLookbackDays);
      setSyncResult(results);

      // Save raw emails to alerts list
      results.rawEmails.forEach(raw => {
        const newAlert: EmailAlert = {
          id: `gmail-${raw.id}`,
          sender: raw.sender,
          subject: raw.subject,
          receivedAt: raw.receivedAt,
          body: raw.body,
          status: raw.parsed.type === 'gift_card_issuance' ? 'parsed_giftcard' : 'parsed_transaction',
          parsedData: raw.parsed,
        };
        onAddAlert(newAlert);
      });

      // If auto-ingest is enabled, ingest transactions and gift cards immediately!
      if (autoIngest) {
        let countIngested = 0;
        results.transactionsFound.forEach(t => {
          onIngestParsedData(t.parsed);
          countIngested++;
        });
        results.giftCardsFound.forEach(g => {
          onIngestParsedData(g.parsed);
          countIngested++;
        });

        if (countIngested > 0) {
          setIngestedSuccessMessage(`Auto-ingested ${countIngested} financial records into your cards and vault!`);
          setTimeout(() => setIngestedSuccessMessage(null), 4500);
        }
      }
    } catch (err: any) {
      console.error('Error scanning Gmail:', err);
      setSyncError(err.message || 'Failed to query Gmail messages. Token might have expired, try reconnecting.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Ingest All Transactions from current sync
  const handleIngestAllTransactions = () => {
    if (!syncResult) return;
    syncResult.transactionsFound.forEach(t => onIngestParsedData(t.parsed));
    setIngestedSuccessMessage(`Added ${syncResult.transactionsFound.length} transactions to your credit card ledger!`);
    setTimeout(() => setIngestedSuccessMessage(null), 3500);
  };

  // Ingest All Gift Cards from current sync
  const handleIngestAllGiftCards = () => {
    if (!syncResult) return;
    syncResult.giftCardsFound.forEach(g => onIngestParsedData(g.parsed));
    setIngestedSuccessMessage(`Added ${syncResult.giftCardsFound.length} vouchers to your offline gift card vault!`);
    setTimeout(() => setIngestedSuccessMessage(null), 3500);
  };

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

    if (autoIngest) {
      onIngestParsedData(parsed);
      setIngestedSuccessMessage(`Auto-ingested ${parsed.type === 'gift_card_issuance' ? `${parsed.brand} Gift Card` : `₹${parsed.amount} at ${parsed.merchant}`}!`);
      setTimeout(() => setIngestedSuccessMessage(null), 3500);
    }
  };

  const handleApproveManualIngest = () => {
    if (!livePreview) return;
    onIngestParsedData(livePreview);
    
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
      <div className="p-5 rounded-2xl bg-gradient-to-r from-sky-950/80 via-slate-900 to-indigo-950/80 border border-sky-800/60 shadow-lg text-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-sky-500/20 text-sky-400">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="text-base font-bold text-white">Live Email & Bank Alert Ingestion Hub</h2>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Connect live Gmail to extract Indian bank alerts (HDFC, ICICI, Axis, SBI, Amex), gift card vouchers (Woohoo, Gyftr, Amazon Pay), and unlock password-protected PDF e-statements.
          </p>
        </div>

        {/* Auto-Ingest Toggle */}
        <div className="flex items-center gap-3 p-2.5 bg-slate-900/90 border border-slate-700/80 rounded-xl shrink-0">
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

      {/* Error Banner */}
      {syncError && (
        <div className="p-3.5 bg-rose-950/90 border border-rose-800 rounded-xl text-rose-200 text-xs font-semibold flex items-center gap-2 shadow-lg animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{syncError}</span>
        </div>
      )}

      {/* Mode Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-900/90 border border-slate-800 rounded-xl max-w-full overflow-x-auto scrollbar-none text-xs">
        <button
          onClick={() => setActiveTab('live_gmail')}
          className={`px-3 py-2 rounded-lg font-semibold flex items-center gap-2 transition-colors shrink-0 ${
            activeTab === 'live_gmail'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Mail className="w-4 h-4 text-white" />
          <span>Live Gmail Connection</span>
          {user && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
        </button>

        <button
          onClick={() => setActiveTab('simulator')}
          className={`px-3 py-2 rounded-lg font-medium flex items-center gap-1.5 transition-colors shrink-0 ${
            activeTab === 'simulator'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Zap className="w-4 h-4 text-amber-400" />
          <span>Bank Alert Simulator</span>
        </button>

        <button
          onClick={() => setActiveTab('paste')}
          className={`px-3 py-2 rounded-lg font-medium flex items-center gap-1.5 transition-colors shrink-0 ${
            activeTab === 'paste'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-4 h-4 text-slate-400" />
          <span>Paste SMS / Email</span>
        </button>
      </div>

      {/* Tab 1: Live Gmail Integration */}
      {activeTab === 'live_gmail' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Connection Card */}
          <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-sm space-y-5">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">Google Workspace & Gmail Connection</h3>
                  {user ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-bold border border-emerald-800/80 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span>Live Connected</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-semibold border border-slate-700">
                      Not Connected
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 max-w-xl">
                  Connect your Google account to directly read incoming bank alerts from HDFC, ICICI, SBI, Axis, and Amex, as well as Woohoo and Gyftr gift card emails.
                </p>
              </div>

              {/* Connect / Disconnect Buttons */}
              <div className="shrink-0">
                {!user ? (
                  <button
                    onClick={handleConnectGmail}
                    disabled={isConnecting}
                    className="flex items-center gap-3 px-5 py-2.5 bg-white hover:bg-slate-100 text-slate-900 font-semibold text-xs rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-70 cursor-pointer"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>{isConnecting ? 'Opening Google Sign-In...' : 'Sign in with Google'}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 text-right">
                      <span className="text-[11px] font-bold text-white block">{user.displayName || 'Google User'}</span>
                      <span className="text-[10px] text-slate-400 font-mono block">{user.email}</span>
                    </div>
                    <button
                      onClick={handleDisconnect}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-400 border border-slate-700 transition-colors"
                      title="Disconnect Gmail"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

            </div>

            {/* Scan Controls (Active when connected) */}
            {user && (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 text-[11px]">Scan Lookback:</span>
                  <select
                    value={syncLookbackDays}
                    onChange={(e) => setSyncLookbackDays(parseInt(e.target.value, 10))}
                    className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 text-xs focus:outline-none"
                  >
                    <option value="7">Past 7 Days</option>
                    <option value="30">Past 30 Days</option>
                    <option value="90">Past 90 Days</option>
                  </select>
                </div>

                <button
                  onClick={handleScanLiveGmail}
                  disabled={isSyncing}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Scanning Gmail Messages...' : 'Scan Gmail Inbox Now'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Sync Results Display */}
          {syncResult && (
            <div className="space-y-5 animate-in fade-in duration-200">
              
              {/* Stats overview */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 text-[11px] block">Emails Scanned</span>
                  <span className="text-xl font-bold text-white mt-1 block">{syncResult.totalScanned}</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 text-[11px] block">Credit Card Swipes</span>
                  <span className="text-xl font-bold text-sky-400 mt-1 block">{syncResult.transactionsFound.length}</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 text-[11px] block">Gift Card Vouchers</span>
                  <span className="text-xl font-bold text-amber-400 mt-1 block">{syncResult.giftCardsFound.length}</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 text-[11px] block">e-Statements</span>
                  <span className="text-xl font-bold text-emerald-400 mt-1 block">{syncResult.protectedStatementsFound.length}</span>
                </div>
              </div>

              {/* Password-Protected e-Statements Section */}
              {syncResult.protectedStatementsFound.length > 0 && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-950 border border-amber-600/70 shadow-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-amber-400">
                      <Lock className="w-5 h-5 shrink-0" />
                      <span className="text-xs font-bold uppercase tracking-wider">Password-Protected Credit Card e-Statements</span>
                    </div>
                    <span className="text-xs text-amber-300 font-semibold">
                      {syncResult.protectedStatementsFound.length} Statement(s) Found
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {syncResult.protectedStatementsFound.map(stmt => (
                      <div
                        key={stmt.id}
                        className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{stmt.bank}</span>
                            <span className="text-[10px] text-slate-400 font-mono">Card ••{stmt.cardLast4}</span>
                            <span className="text-[10px] text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800/80 flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              <span>Encrypted PDF</span>
                            </span>
                          </div>
                          <p className="text-slate-400 text-[11px] truncate max-w-lg">
                            {stmt.subject}
                          </p>
                          <p className="text-[10px] text-amber-300/80">
                            Formula hint: {stmt.passwordHint}
                          </p>
                        </div>

                        <button
                          onClick={() => setActiveStatementForPassword(stmt)}
                          className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-sm shrink-0 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Enter Password to Unlock</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Transactions List */}
              {syncResult.transactionsFound.length > 0 && (
                <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <CardIcon className="w-4 h-4 text-sky-400" />
                      <span>Extracted Credit Card Swipes ({syncResult.transactionsFound.length})</span>
                    </h4>
                    <button
                      onClick={handleIngestAllTransactions}
                      className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Ingest All to Ledger</span>
                    </button>
                  </div>

                  <div className="divide-y divide-slate-800/60 max-h-60 overflow-y-auto">
                    {syncResult.transactionsFound.map(item => (
                      <div key={item.emailId} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-white block">{item.parsed.merchant}</span>
                          <span className="text-[11px] text-slate-400">
                            {item.parsed.bank} (••{item.parsed.cardLast4}) · {item.parsed.category}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-rose-400 block">₹{item.parsed.amount?.toLocaleString('en-IN')}</span>
                          <button
                            onClick={() => onIngestParsedData(item.parsed)}
                            className="text-[10px] text-sky-400 hover:text-sky-300 font-medium"
                          >
                            + Ingest
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Gift Cards List */}
              {syncResult.giftCardsFound.length > 0 && (
                <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Gift className="w-4 h-4 text-amber-400" />
                      <span>Extracted Gift Card Vouchers ({syncResult.giftCardsFound.length})</span>
                    </h4>
                    <button
                      onClick={handleIngestAllGiftCards}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Vault All Vouchers</span>
                    </button>
                  </div>

                  <div className="divide-y divide-slate-800/60 max-h-60 overflow-y-auto">
                    {syncResult.giftCardsFound.map(item => (
                      <div key={item.emailId} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-white block">{item.parsed.brand}</span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            Code: {item.parsed.voucherCode} · PIN: {item.parsed.pin}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-emerald-400 block">₹{item.parsed.giftCardValue?.toLocaleString('en-IN')}</span>
                          <button
                            onClick={() => onIngestParsedData(item.parsed)}
                            className="text-[10px] text-amber-400 hover:text-amber-300 font-medium"
                          >
                            + Add to Vault
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

        </div>
      )}

      {/* Tab 2: Bank Alert Simulator */}
      {activeTab === 'simulator' && (
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-sm animate-in fade-in duration-200">
          <div className="space-y-1">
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

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => {
                  const template = SAMPLE_INDIAN_EMAILS.find(t => t.id === selectedTemplateId) || SAMPLE_INDIAN_EMAILS[0];
                  handleSimulateIncoming(template);
                }}
                className="flex-1 py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Simulate Inbound Email</span>
              </button>

              <button
                onClick={() => {
                  const randomIndex = Math.floor(Math.random() * SAMPLE_INDIAN_EMAILS.length);
                  handleSimulateIncoming(SAMPLE_INDIAN_EMAILS[randomIndex]);
                }}
                className="py-2 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-xl text-xs font-medium flex items-center gap-1 transition-colors"
                title="Random alert test"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Random Alert</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Manual Direct Paste */}
      {activeTab === 'paste' && (
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-sm animate-in fade-in duration-200">
          <div className="space-y-1">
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
        </div>
      )}

      {/* Live Extracted Preview Card (If parsed manually or from simulation) */}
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

      {/* Feed of Processed Alert Emails */}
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

        <div className="space-y-3">
          {alerts.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-500">
              No alert emails received yet. Connect your Gmail above or simulate an alert to see real-time dynamic ingestion!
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

      {/* Password Modal for Protected e-Statements */}
      {activeStatementForPassword && (
        <StatementPasswordModal
          statement={activeStatementForPassword}
          creditCards={creditCards}
          onClose={() => setActiveStatementForPassword(null)}
          onApplyStatement={onApplyStatement}
        />
      )}

    </div>
  );
};
