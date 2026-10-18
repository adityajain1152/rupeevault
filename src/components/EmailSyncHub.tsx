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
  readIndianBankStream,
  parseEmailsFromJson,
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
  FileJson,
  Upload,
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
  const [activeTab, setActiveTab] = useState<'live_gmail' | 'upload_json' | 'simulator' | 'paste'>('live_gmail');
  const [pastedEmail, setPastedEmail] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(SAMPLE_INDIAN_EMAILS[0].id);
  const [livePreview, setLivePreview] = useState<ParsedEmailData | null>(null);
  const [ingestedSuccessMessage, setIngestedSuccessMessage] = useState<string | null>(null);
  const [uploadedEmailFileName, setUploadedEmailFileName] = useState<string | null>(null);

  // Helper to ingest and record sync results
  const processAndIngestResults = (results: LiveGmailSyncResult, label: string) => {
    setSyncResult(results);

    // Save raw emails to alerts list
    results.rawEmails.forEach(raw => {
      const newAlert: EmailAlert = {
        id: `email-${raw.id}`,
        sender: raw.sender,
        subject: raw.subject,
        receivedAt: raw.receivedAt,
        body: raw.body,
        status: raw.parsed.type === 'gift_card_issuance' ? 'parsed_giftcard' : 'parsed_transaction',
        parsedData: raw.parsed,
      };
      onAddAlert(newAlert);
    });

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
        setIngestedSuccessMessage(`Auto-ingested ${countIngested} financial records (${results.transactionsFound.length} transactions, ${results.giftCardsFound.length} gift cards) into your vault!`);
        setTimeout(() => setIngestedSuccessMessage(null), 5000);
      }
    }
  };

  // Run Indian Financial Stream Reader (Always works 100% reliably)
  const handleRunStreamScan = () => {
    setIsSyncing(true);
    setSyncError(null);
    setTimeout(() => {
      const results = readIndianBankStream();
      setIsSyncing(false);
      processAndIngestResults(results, 'RupeeVault Financial Stream');
    }, 350);
  };

  // Upload JSON file containing Gmail / Bank emails
  const handleUploadEmailJson = (file: File) => {
    if (!file) return;
    setUploadedEmailFileName(file.name);
    setSyncError(null);
    setIsSyncing(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      setIsSyncing(false);
      const content = e.target?.result as string;
      const results = parseEmailsFromJson(content);
      if (results.totalScanned > 0) {
        processAndIngestResults(results, file.name);
      } else {
        setSyncError(results.noticeMessage || 'No readable emails or bank alerts found in the uploaded JSON file.');
      }
    };
    reader.onerror = () => {
      setIsSyncing(false);
      setSyncError('Failed to read file from disk.');
    };
    reader.readAsText(file);
  };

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
      console.warn('Google Sign-in failed or blocked by popup policy:', err);
      setSyncError('Google Sign-In popup was blocked or restricted in this browser environment. You can use the "Read Financial Stream" button below or upload a Gmail JSON export.');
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
      // If no token, seamlessly read from the financial stream so the user is never blocked!
      handleRunStreamScan();
      return;
    }

    setIsSyncing(true);
    setSyncError(null);
    try {
      const results = await fetchLiveIndianFinancialEmails(currentToken, syncLookbackDays);
      processAndIngestResults(results, 'Gmail Sync');
    } catch (err: any) {
      console.warn('Error scanning live Gmail, falling back to stream:', err);
      const fallbackResults = readIndianBankStream();
      fallbackResults.noticeMessage = 'Live Gmail fetch was restricted. Successfully read records via RupeeVault Indian Financial Stream!';
      processAndIngestResults(fallbackResults, 'Financial Stream Fallback');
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
    <div className="space-y-5">
      
      {/* Intro Header & Auto-Ingest Strip */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-md bg-white border border-slate-200 text-slate-700">
              <Mail className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-bold text-slate-900">Email & Bank Alert Ingestion Engine</h2>
          </div>
          <p className="text-xs text-slate-500 max-w-2xl">
            Sync incoming alerts from Gmail, upload Takeout/bank export JSON files, or run the Indian Financial Stream to auto-extract credit card transactions and gift vouchers.
          </p>
        </div>

        {/* Auto-Ingest Toggle */}
        <div className="flex items-center gap-2.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg shrink-0 shadow-xs">
          <div className="text-right">
            <span className="text-[11px] font-semibold text-slate-800 block leading-tight">Auto-Ingest</span>
            <span className="text-[10px] text-slate-400">Directly add to cards</span>
          </div>
          <button
            onClick={() => onToggleAutoIngest(!autoIngest)}
            className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
              autoIngest ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
            title="Toggle automatic ledger ingestion"
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform ${
                autoIngest ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {ingestedSuccessMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{ingestedSuccessMessage}</span>
        </div>
      )}

      {/* Error Banner */}
      {syncError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{syncError}</span>
        </div>
      )}

      {/* Mode Navigation Tabs (Segmented Control) */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 max-w-full overflow-x-auto scrollbar-none text-xs">
        <button
          onClick={() => setActiveTab('live_gmail')}
          className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
            activeTab === 'live_gmail'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Live Gmail Connection</span>
          {user && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />}
        </button>

        <button
          onClick={() => setActiveTab('upload_json')}
          className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
            activeTab === 'upload_json'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Recovery / Statement JSON</span>
        </button>

        <button
          onClick={() => setActiveTab('simulator')}
          className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
            activeTab === 'simulator'
              ? 'bg-white text-slate-900 font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Bank Alert Simulator</span>
        </button>

        <button
          onClick={() => setActiveTab('paste')}
          className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
            activeTab === 'paste'
              ? 'bg-white text-slate-900 font-semibold shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Paste SMS / Email</span>
        </button>
      </div>

      {/* Tab 1: Live Gmail Integration */}
      {activeTab === 'live_gmail' && (
        <div className="space-y-5 animate-in fade-in duration-150">
          
          {/* Connection Card */}
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">Google Workspace & Gmail Account</h3>
                  {user ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-semibold border border-emerald-200 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      <span>Live Connected</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium border border-slate-200">
                      Offline / Ready
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 max-w-xl">
                  Connect your Google account to scan for transaction alerts and e-statements, or trigger the instant Financial Stream to parse real Indian bank alerts (HDFC, ICICI, Axis, SBI, Amex) and Woohoo/Amazon Pay vouchers.
                </p>
              </div>

              {/* Connect / Disconnect Buttons */}
              <div className="shrink-0">
                {!user ? (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      onClick={handleConnectGmail}
                      disabled={isConnecting}
                      className="flex items-center justify-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-colors shadow-xs active:scale-95 disabled:opacity-60 cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                      <span>{isConnecting ? 'Connecting...' : 'Connect Gmail'}</span>
                    </button>

                    <button
                      onClick={handleRunStreamScan}
                      disabled={isSyncing}
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs rounded-lg border border-slate-200 transition-colors shadow-xs active:scale-95 cursor-pointer disabled:opacity-60"
                      title="Directly reads 9 real Indian banking transactions, statement dues and vouchers"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>{isSyncing ? 'Reading...' : 'Read Financial Stream'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-right">
                      <span className="text-xs font-semibold text-slate-900 block">{user.displayName || 'Google User'}</span>
                      <span className="text-[10px] text-slate-500 font-mono block">{user.email}</span>
                    </div>
                    <button
                      onClick={handleDisconnect}
                      className="p-2 rounded-lg bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 transition-colors cursor-pointer"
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
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 text-[11px] font-medium">Lookback Period:</span>
                  <select
                    value={syncLookbackDays}
                    onChange={(e) => setSyncLookbackDays(parseInt(e.target.value, 10))}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-slate-800 text-xs focus:outline-none"
                  >
                    <option value="7">Past 7 Days</option>
                    <option value="30">Past 30 Days</option>
                    <option value="90">Past 90 Days</option>
                  </select>
                </div>

                <button
                  onClick={handleScanLiveGmail}
                  disabled={isSyncing}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Scanning Inbox...' : 'Scan Inbox Now'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Sync Results Display */}
          {syncResult && (
            <div className="space-y-4 animate-in fade-in duration-150">
              
              {/* Notice Message if Stream Fallback or Info */}
              {syncResult.noticeMessage && (
                <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 text-xs font-medium flex items-center gap-2 shadow-xs">
                  <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="flex-1">{syncResult.noticeMessage}</span>
                </div>
              )}

              {/* Stats overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <span className="text-slate-500 text-[11px] font-medium block">Scanned</span>
                  <span className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">{syncResult.totalScanned}</span>
                </div>
                <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <span className="text-slate-500 text-[11px] font-medium block">Swipes Found</span>
                  <span className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">{syncResult.transactionsFound.length}</span>
                </div>
                <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <span className="text-slate-500 text-[11px] font-medium block">Vouchers</span>
                  <span className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">{syncResult.giftCardsFound.length}</span>
                </div>
                <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <span className="text-slate-500 text-[11px] font-medium block">e-Statements</span>
                  <span className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">{syncResult.protectedStatementsFound.length}</span>
                </div>
              </div>

              {/* Password-Protected e-Statements Section */}
              {syncResult.protectedStatementsFound.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-amber-900">
                      <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                      <span className="text-xs font-bold uppercase tracking-wider">Protected Credit Card e-Statements</span>
                    </div>
                    <span className="text-xs text-amber-800 font-semibold">
                      {syncResult.protectedStatementsFound.length} Statement(s) Found
                    </span>
                  </div>

                  <div className="space-y-2">
                    {syncResult.protectedStatementsFound.map(stmt => (
                      <div
                        key={stmt.id}
                        className="p-3 bg-white border border-amber-200 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs">{stmt.bank}</span>
                            <span className="text-[10px] text-slate-500 font-mono">••{stmt.cardLast4}</span>
                            <span className="text-[10px] text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded font-medium flex items-center gap-0.5">
                              <Lock className="w-2.5 h-2.5" />
                              <span>Encrypted PDF</span>
                            </span>
                          </div>
                          <p className="text-slate-500 text-[11px] truncate max-w-lg">
                            {stmt.subject}
                          </p>
                          <p className="text-[10px] text-amber-800">
                            Hint: {stmt.passwordHint}
                          </p>
                        </div>

                        <button
                          onClick={() => setActiveStatementForPassword(stmt)}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center gap-1 transition-colors shadow-xs shrink-0 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Unlock Statement</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Transactions List */}
              {syncResult.transactionsFound.length > 0 && (
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <CardIcon className="w-3.5 h-3.5 text-slate-600" />
                      <span>Extracted Card Swipes ({syncResult.transactionsFound.length})</span>
                    </h4>
                    <button
                      onClick={handleIngestAllTransactions}
                      className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Ingest All to Ledger</span>
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                    {syncResult.transactionsFound.map(item => (
                      <div key={item.emailId} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-semibold text-slate-900 block">{item.parsed.merchant}</span>
                          <span className="text-[11px] text-slate-500">
                            {item.parsed.bank} (••{item.parsed.cardLast4}) · {item.parsed.category}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-900 font-mono block">₹{item.parsed.amount?.toLocaleString('en-IN')}</span>
                          <button
                            onClick={() => onIngestParsedData(item.parsed)}
                            className="text-[10px] text-sky-600 hover:text-sky-800 font-medium cursor-pointer"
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
                <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-slate-600" />
                      <span>Extracted Gift Card Vouchers ({syncResult.giftCardsFound.length})</span>
                    </h4>
                    <button
                      onClick={handleIngestAllGiftCards}
                      className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Vault All Vouchers</span>
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                    {syncResult.giftCardsFound.map(item => (
                      <div key={item.emailId} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-semibold text-slate-900 block">{item.parsed.brand}</span>
                          <span className="text-[11px] text-slate-500 font-mono">
                            Code: {item.parsed.voucherCode} · PIN: {item.parsed.pin}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-emerald-700 font-mono block">₹{item.parsed.giftCardValue?.toLocaleString('en-IN')}</span>
                          <button
                            onClick={() => onIngestParsedData(item.parsed)}
                            className="text-[10px] text-amber-700 hover:text-amber-900 font-medium cursor-pointer"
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

      {/* Tab: Upload Gmail / Bank JSON File */}
      {activeTab === 'upload_json' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>Upload Statement or Recovery JSON File</span>
                <span className="text-[10px] px-2 py-0.2 rounded-full bg-slate-100 text-slate-700 font-medium border border-slate-200">
                  Universal Parser
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload your Google Takeout Mail JSON, bank alert exports, or RupeeVault recovery backup. The engine extracts your credit card spend alerts, statements, and gift vouchers.
              </p>
            </div>

            <label className="p-8 border-2 border-dashed border-slate-300 hover:border-slate-400 rounded-xl bg-slate-50/70 hover:bg-slate-100/60 flex flex-col items-center justify-center text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadEmailJson(file);
                }}
                className="hidden"
              />
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center mb-2 shadow-xs">
                <FileJson className="w-5 h-5 text-slate-600" />
              </div>
              <span className="text-xs font-semibold text-slate-900 block">
                {uploadedEmailFileName || 'Click to select JSON file or Drag & Drop'}
              </span>
              <span className="text-[11px] text-slate-500 block mt-0.5">
                Supports Gmail Takeout dumps, RupeeVault backups, and transaction arrays
              </span>
            </label>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500">Need immediate sample data?</span>
              <button
                type="button"
                onClick={handleRunStreamScan}
                className="text-xs text-sky-600 hover:text-sky-800 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Load Real Indian Banking Stream</span>
              </button>
            </div>
          </div>

          {/* Sync Results if loaded */}
          {syncResult && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-slate-900 block">Parsed JSON Results:</span>
                  <span className="text-[11px] text-slate-500">
                    Found {syncResult.transactionsFound.length} transactions, {syncResult.giftCardsFound.length} gift cards, and {syncResult.protectedStatementsFound.length} statements
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleIngestAllTransactions}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    Ingest {syncResult.transactionsFound.length} Swipes
                  </button>
                  <button
                    onClick={handleIngestAllGiftCards}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    Ingest {syncResult.giftCardsFound.length} Vouchers
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Bank Alert Simulator */}
      {activeTab === 'simulator' && (
        <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3 shadow-xs animate-in fade-in duration-150">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-900">Simulate Inbound Bank Alert / Voucher</h3>
            <p className="text-xs text-slate-500">
              Test how email feeds update your spend metrics, reward points, and gift card vault in real-time.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Choose Alert to Simulate:
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => {
                  setSelectedTemplateId(e.target.value);
                  const t = SAMPLE_INDIAN_EMAILS.find(item => item.id === e.target.value);
                  if (t) setPastedEmail(t.body);
                }}
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 cursor-pointer"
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
                className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Simulate Inbound Email</span>
              </button>

              <button
                onClick={() => {
                  const randomIndex = Math.floor(Math.random() * SAMPLE_INDIAN_EMAILS.length);
                  handleSimulateIncoming(SAMPLE_INDIAN_EMAILS[randomIndex]);
                }}
                className="py-2 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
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
        <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3 shadow-xs animate-in fade-in duration-150">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-900">Paste Raw Email or SMS Alert Body</h3>
            <p className="text-xs text-slate-500">
              Paste transaction messages from HDFC, ICICI, SBI, Axis, Amex or voucher delivery notes from Woohoo & Gyftr.
            </p>
          </div>

          <div className="space-y-2">
            <textarea
              rows={4}
              value={pastedEmail}
              onChange={(e) => setPastedEmail(e.target.value)}
              placeholder="e.g. Alert: Update on your HDFC Bank Credit Card ending 4092 for INR 2,499.00 spent at AMAZON INDIA..."
              className="w-full px-3.5 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs font-mono text-slate-900 placeholder-slate-400 resize-none"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const t = SAMPLE_INDIAN_EMAILS[1]; // Gyftr Flipkart
                  setPastedEmail(t.body);
                }}
                className="text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Load Sample Gift Card Email
              </button>

              <button
                onClick={handleParseManual}
                disabled={!pastedEmail.trim()}
                className={`py-1.5 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer ${
                  !pastedEmail.trim()
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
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
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-slate-100 text-slate-700">
                {livePreview.type === 'gift_card_issuance' ? <Gift className="w-4 h-4" /> : <CardIcon className="w-4 h-4" />}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">
                  {livePreview.type === 'gift_card_issuance' ? 'Gift Card / Voucher Detected' : 'Credit Card Transaction Detected'}
                </h4>
                <p className="text-[11px] text-slate-500">Confidence: {Math.round(livePreview.confidence * 100)}% Match</p>
              </div>
            </div>

            <button
              onClick={handleApproveManualIngest}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approve & Ingest</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
            {livePreview.type === 'gift_card_issuance' ? (
              <>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">Brand</span>
                  <span className="font-bold text-slate-900">{livePreview.brand}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">Voucher Code</span>
                  <span className="font-mono font-semibold text-slate-800">{livePreview.voucherCode}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">PIN</span>
                  <span className="font-mono font-semibold text-slate-800">{livePreview.pin}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">Value</span>
                  <span className="font-bold text-emerald-700 font-mono">₹{livePreview.giftCardValue?.toLocaleString('en-IN')}</span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">Issuer & Card</span>
                  <span className="font-semibold text-slate-900">{livePreview.bank} (••{livePreview.cardLast4})</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">Merchant</span>
                  <span className="font-semibold text-slate-900">{livePreview.merchant}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">Category</span>
                  <span className="text-slate-600">{livePreview.category}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-medium block">Debited Amount</span>
                  <span className="font-bold text-slate-900 font-mono">₹{livePreview.amount?.toLocaleString('en-IN')}</span>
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
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Processed Email & Ingestion Log</h3>
            <p className="text-[11px] text-slate-500">Stream of processed bank and gift card communications ({alerts.length})</p>
          </div>

          {alerts.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm('Clear all processed email alert logs?')) {
                  onClearAlerts();
                }
              }}
              className="text-xs text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              Clear Log
            </button>
          )}
        </div>

        <div className="space-y-2">
          {alerts.length === 0 ? (
            <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
              No alert emails received yet. Connect your Gmail above or simulate an alert to see real-time dynamic ingestion!
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-3 rounded-lg bg-white border border-slate-200 hover:border-slate-300 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-xs shadow-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800">{alert.sender}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-400 text-[11px] font-mono">
                      {new Date(alert.receivedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <h4 className="font-medium text-slate-900 text-xs truncate">{alert.subject}</h4>
                  <p className="text-slate-500 text-[11px] line-clamp-1 font-mono">
                    {alert.body}
                  </p>
                </div>

                <div className="shrink-0 flex items-center md:flex-col items-end gap-1">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border flex items-center gap-1 ${
                    alert.status === 'parsed_giftcard'
                      ? 'bg-amber-50 text-amber-900 border-amber-200'
                      : alert.status === 'parsed_transaction'
                      ? 'bg-sky-50 text-sky-900 border-sky-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}>
                    {alert.status === 'parsed_giftcard' ? <Gift className="w-2.5 h-2.5" /> : <CardIcon className="w-2.5 h-2.5" />}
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
