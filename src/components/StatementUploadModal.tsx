import React, { useState, useRef } from 'react';
import { CreditCard, CardStatement, Transaction } from '../types';
import {
  BANK_PASSWORD_HINTS,
  ExtractedPdfTransaction,
  parsePdfStatementFile,
  extractTransactionsFromStatementText,
  buildTransactionsFromExtracted,
} from '../utils/pdfParser';
import { savePdfBlob } from '../utils/pdfStorage';
import { formatINR, formatDateIndian } from '../utils/formatters';
import {
  X,
  Upload,
  FileText,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Loader2,
  Check,
  ChevronDown,
  ChevronUp,
  ScanText,
} from 'lucide-react';

interface StatementUploadModalProps {
  creditCards: CreditCard[];
  defaultCardId?: string;
  onClose: () => void;
  onSaveStatement: (statement: CardStatement, importedTransactions: Transaction[]) => void;
}

export const StatementUploadModal: React.FC<StatementUploadModalProps> = ({
  creditCards,
  defaultCardId,
  onClose,
  onSaveStatement,
}) => {
  const [selectedCardId, setSelectedCardId] = useState<string>(
    defaultCardId || creditCards[0]?.id || ''
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [statementMonth, setStatementMonth] = useState<string>(() => {
    const d = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[d.getMonth()]} ${d.getFullYear()}`;
  });
  const [notes, setNotes] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Password & parsing state
  const [isPasswordRequired, setIsPasswordRequired] = useState(false);
  const [wasPasswordProtected, setWasPasswordProtected] = useState(false);
  const [pdfPassword, setPdfPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [parseStatusNote, setParseStatusNote] = useState<{
    type: 'info' | 'warning' | 'success' | 'error';
    text: string;
  } | null>(null);
  const [extractedTxs, setExtractedTxs] = useState<ExtractedPdfTransaction[]>([]);
  const [pageCount, setPageCount] = useState<number>(0);

  // Raw text inspect / manual paste fallback
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [rawTextInput, setRawTextInput] = useState('');
  const [hasExtractedTextPreview, setHasExtractedTextPreview] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedCard = creditCards.find(c => c.id === selectedCardId) || creditCards[0];
  const passwordHint = selectedCard
    ? BANK_PASSWORD_HINTS[selectedCard.bank] ||
      'Usually first 4 letters of your name + DOB (DDMM) or DOB + last 4 digits of card.'
    : '';

  const runPdfParse = async (file: File, password?: string) => {
    setIsParsing(true);
    setParseStatusNote(null);

    const res = await parsePdfStatementFile(file, password);
    setIsParsing(false);

    if (res.detectedMonth) {
      setStatementMonth(res.detectedMonth);
    }

    if (res.status === 'password_required') {
      setIsPasswordRequired(true);
      setWasPasswordProtected(true);
      setShowTextFallback(false);
      setParseStatusNote({
        type: 'warning',
        text: 'This PDF is password-protected. Enter the statement password below to unlock and extract transactions, or save the encrypted PDF directly.',
      });
      return;
    }

    if (res.status === 'wrong_password') {
      setIsPasswordRequired(true);
      setWasPasswordProtected(true);
      setParseStatusNote({
        type: 'error',
        text: res.errorMessage || 'Incorrect password. Please try again.',
      });
      return;
    }

    if (res.status === 'unreadable') {
      setIsPasswordRequired(false);
      setPageCount(0);
      setExtractedTxs([]);
      setHasExtractedTextPreview(false);
      setRawTextInput('');
      setShowTextFallback(true);
      setParseStatusNote({
        type: 'warning',
        text: res.errorMessage || 'Could not extract text automatically. You can save the PDF or paste transaction lines below.',
      });
      return;
    }

    // Success
    setIsPasswordRequired(false);
    setPageCount(res.pageCount);
    setExtractedTxs(res.transactions);
    setHasExtractedTextPreview(Boolean(res.textPreview));
    setRawTextInput(res.textPreview || '');

    if (res.transactions.length > 0) {
      setShowTextFallback(false);
      setParseStatusNote({
        type: 'success',
        text: `PDF parsed (${res.pageCount} page${res.pageCount === 1 ? '' : 's'}). Detected ${res.transactions.length} billed transaction${res.transactions.length === 1 ? '' : 's'}.`,
      });
    } else if (res.isScannedLikely) {
      setShowTextFallback(true);
      setParseStatusNote({
        type: 'warning',
        text: `PDF verified (${res.pageCount} page${res.pageCount === 1 ? '' : 's'}), but no selectable text was found (likely a scanned/image PDF). You can still save the PDF or paste copied lines below.`,
      });
    } else {
      setShowTextFallback(true);
      setParseStatusNote({
        type: 'warning',
        text: `PDF text read (${res.pageCount} page${res.pageCount === 1 ? '' : 's'}), but no transaction lines matched automatically. Review the extracted text below or paste lines from your statement.`,
      });
    }
  };

  const handleExtractFromRawText = () => {
    const trimmed = rawTextInput.trim();
    if (!trimmed) {
      setParseStatusNote({
        type: 'warning',
        text: 'Paste statement transaction lines first before extracting.',
      });
      return;
    }

    const parsed = extractTransactionsFromStatementText(trimmed);
    setExtractedTxs(parsed);

    if (parsed.length > 0) {
      setParseStatusNote({
        type: 'success',
        text: `Extracted ${parsed.length} transaction${parsed.length === 1 ? '' : 's'} from statement text.`,
      });
    } else {
      setParseStatusNote({
        type: 'warning',
        text: 'No transactions matched in the text. Make sure each line includes a date (e.g. 14/10/2026) and amount (e.g. 2,499.00).',
      });
    }
  };

  const handleFileChosen = (file: File) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setParseStatusNote({ type: 'error', text: 'Please select a valid .pdf statement file.' });
      return;
    }
    setSelectedFile(file);
    setPdfPassword('');
    setIsPasswordRequired(false);
    setWasPasswordProtected(false);
    setExtractedTxs([]);
    setRawTextInput('');
    setHasExtractedTextPreview(false);
    setShowTextFallback(false);
    runPdfParse(file);
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !pdfPassword.trim()) return;
    runPdfParse(selectedFile, pdfPassword.trim());
  };

  const toggleTxSelection = (id: string) => {
    setExtractedTxs(prev =>
      prev.map(tx => (tx.id === id ? { ...tx, selected: !tx.selected } : tx))
    );
  };

  const selectedTxs = extractedTxs.filter(t => t.selected);
  const selectedTxCount = selectedTxs.length;
  const selectedTxTotal = selectedTxs.reduce((sum, t) => sum + t.amount, 0);

  const handleSave = async (importTransactions: boolean) => {
    if (!selectedFile || !selectedCard) return;

    setIsSaving(true);
    try {
      const stmtId = `stmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await savePdfBlob(stmtId, selectedFile);

      const txsToImport = importTransactions
        ? buildTransactionsFromExtracted(selectedCard, extractedTxs, statementMonth.trim() || 'Statement')
        : [];

      const statement: CardStatement = {
        id: stmtId,
        cardId: selectedCard.id,
        cardName: selectedCard.cardName,
        bank: selectedCard.bank,
        last4: selectedCard.last4,
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        statementMonth: statementMonth.trim() || 'Statement',
        uploadedAt: new Date().toISOString(),
        isPasswordProtected: wasPasswordProtected,
        extractedTxCount: txsToImport.length,
        notes: notes.trim() || undefined,
      };

      onSaveStatement(statement, txsToImport);
      onClose();
    } catch (err: any) {
      setParseStatusNote({
        type: 'error',
        text: err?.message || 'Failed to save PDF locally in browser storage.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full overflow-hidden shadow-xl text-slate-900 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700">
              <FileText className="w-4 h-4 text-slate-800" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Upload Statement PDF</h2>
              <p className="text-[11px] text-slate-500">
                Attach a monthly credit card statement PDF locally in your browser
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Select Card & Statement Month */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Credit Card
              </label>
              <select
                value={selectedCardId}
                onChange={(e) => setSelectedCardId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 font-medium cursor-pointer"
                disabled={creditCards.length === 0}
              >
                {creditCards.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.bank.replace(' Bank', '')} {c.cardName} (••{c.last4})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Statement Month
              </label>
              <input
                type="text"
                value={statementMonth}
                onChange={(e) => setStatementMonth(e.target.value)}
                placeholder="e.g. Nov 2026"
                className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 font-medium"
              />
            </div>
          </div>

          {/* File Dropzone */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileChosen(file);
            }}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileChosen(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`p-6 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-slate-900 bg-slate-50'
                : selectedFile
                ? 'border-emerald-500 bg-emerald-50/40'
                : 'border-slate-300 hover:border-slate-400 bg-slate-50/60 hover:bg-slate-50'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center mx-auto mb-2 shadow-xs">
              {isParsing ? (
                <Loader2 className="w-5 h-5 animate-spin text-slate-700" />
              ) : selectedFile ? (
                <FileText className="w-5 h-5 text-emerald-600" />
              ) : (
                <Upload className="w-5 h-5 text-slate-600" />
              )}
            </div>

            {selectedFile ? (
              <div className="space-y-0.5">
                <span className="text-sm font-semibold text-slate-900 block truncate max-w-md mx-auto">
                  {selectedFile.name}
                </span>
                <span className="text-[11px] text-emerald-700 font-medium block">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                  {pageCount > 0 ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
                </span>
                <span className="text-[11px] text-slate-400 block pt-1">
                  Click to replace PDF file
                </span>
              </div>
            ) : (
              <div className="space-y-0.5">
                <span className="text-sm font-semibold text-slate-900 block">
                  Drop your bank statement .PDF here
                </span>
                <span className="text-xs text-slate-500 block">
                  or click to select from your device
                </span>
                <span className="text-[11px] text-slate-400 block pt-1">
                  Stored offline in your browser · Supports password-protected Indian bank PDFs
                </span>
              </div>
            )}
          </div>

          {/* Parse Status Note */}
          {parseStatusNote && (
            <div
              className={`p-3 rounded-lg text-xs font-medium flex items-start gap-2 ${
                parseStatusNote.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : parseStatusNote.type === 'warning'
                  ? 'bg-amber-50 text-amber-900 border border-amber-200'
                  : parseStatusNote.type === 'error'
                  ? 'bg-rose-50 text-rose-900 border border-rose-200'
                  : 'bg-slate-50 text-slate-700 border border-slate-200'
              }`}
            >
              {parseStatusNote.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : parseStatusNote.type === 'warning' ? (
                <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : parseStatusNote.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <FileText className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              )}
              <span>{parseStatusNote.text}</span>
            </div>
          )}

          {/* Password Prompt when encrypted PDF is detected */}
          {isPasswordRequired && selectedFile && (
            <form onSubmit={handleUnlockSubmit} className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
              {selectedCard && (
                <div className="flex items-start gap-2 text-[11px] text-amber-900">
                  <HelpCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">{selectedCard.bank} Password Hint</span>
                    <span className="text-amber-800">{passwordHint}</span>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    placeholder="Enter PDF password to unlock & read transactions"
                    className="w-full px-3 py-2 bg-white border border-amber-300 focus:border-slate-900 focus:outline-none rounded-lg text-xs font-mono text-slate-900 pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={!pdfPassword.trim() || isParsing}
                  className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{isParsing ? 'Unlocking...' : 'Unlock & Parse'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Extracted Transactions Preview */}
          {extractedTxs.length > 0 && (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-semibold text-slate-900 block">
                    Detected Transactions ({selectedTxCount}/{extractedTxs.length})
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                    Selected total: {formatINR(selectedTxTotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const allSelected = selectedTxCount === extractedTxs.length;
                    setExtractedTxs(prev => prev.map(t => ({ ...t, selected: !allSelected })));
                  }}
                  className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer shrink-0"
                >
                  {selectedTxCount === extractedTxs.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                {extractedTxs.map(tx => (
                  <label
                    key={tx.id}
                    className="px-3.5 py-2 flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={tx.selected}
                        onChange={() => toggleTxSelection(tx.id)}
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                      />
                      <div className="min-w-0">
                        <span className="font-medium text-slate-900 block truncate">{tx.merchant}</span>
                        <span className="text-[10px] text-slate-500">
                          {formatDateIndian(tx.date, { showYear: false })} · {tx.category}
                        </span>
                      </div>
                    </div>
                    <span className="font-bold text-slate-900 font-mono tabular-nums shrink-0">
                      {formatINR(tx.amount)}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Inspect Extracted Text / Paste Statement Lines Fallback */}
          {selectedFile && !isPasswordRequired && (
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/50">
              <button
                type="button"
                onClick={() => setShowTextFallback(prev => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 font-semibold text-slate-700">
                  <ScanText className="w-3.5 h-3.5 text-slate-500" />
                  <span>
                    {hasExtractedTextPreview
                      ? 'Inspect Extracted PDF Text / Paste Missing Lines'
                      : 'Paste Statement Text to Extract Rows'}
                  </span>
                </span>
                {showTextFallback ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {showTextFallback && (
                <div className="p-3.5 pt-2 border-t border-slate-200 bg-white space-y-2.5">
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    If your bank statement layout or scanned PDF missed any entries, copy and paste lines from your PDF viewer or NetBanking table below (format: Date, Merchant, Amount).
                  </p>
                  <textarea
                    value={rawTextInput}
                    onChange={(e) => setRawTextInput(e.target.value)}
                    rows={5}
                    placeholder={'14/10/2026 AMAZON PAY INDIA 2,499.00\n15/10/2026 SWIGGY BANGALORE 450.50'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-slate-900 focus:outline-none rounded-lg text-[11px] font-mono text-slate-800 leading-relaxed"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400">
                      Credits/payments ending in Cr or C are excluded automatically
                    </span>
                    <button
                      type="button"
                      onClick={handleExtractFromRawText}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      Extract from Text
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Optional Note */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Statement Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Diwali billing cycle statement"
              className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg text-xs text-slate-900 placeholder-slate-400"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>

          {extractedTxs.length > 0 && selectedTxCount > 0 ? (
            <>
              <button
                type="button"
                disabled={!selectedFile || !selectedCard || isSaving}
                onClick={() => handleSave(false)}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Save PDF Only
              </button>
              <button
                type="button"
                disabled={!selectedFile || !selectedCard || isSaving}
                onClick={() => handleSave(true)}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : `Save PDF & Import ${selectedTxCount} Rows`}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!selectedFile || !selectedCard || isSaving}
              onClick={() => handleSave(false)}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Statement PDF'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
