import React, { useState, useRef } from 'react';
import { 
  exportFullBackup, 
  importFullBackup, 
  inspectBackupJson, 
  resetToDefaults,
  ImportInspectionResult
} from '../utils/storage';
import { 
  X, 
  Download, 
  Upload, 
  RefreshCw, 
  Check, 
  Copy, 
  AlertTriangle, 
  ShieldCheck,
  FileText,
  FileJson,
  CheckCircle2,
  Layers,
  RotateCcw
} from 'lucide-react';

interface BackupModalProps {
  onClose: () => void;
  onDataReload: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ onClose, onDataReload }) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'export' | 'paste'>('upload');
  
  // File upload state
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFileSize, setUploadedFileSize] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [inspection, setInspection] = useState<ImportInspectionResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  // Manual paste state
  const [pasteJson, setPasteJson] = useState('');
  
  // Status message
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupData = exportFullBackup();

  const handleCopy = () => {
    navigator.clipboard.writeText(backupData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([backupData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rupeevault-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleProcessFile = (file: File) => {
    if (!file) return;
    setUploadedFileName(file.name);
    setUploadedFileSize(`${(file.size / 1024).toFixed(1)} KB`);
    setStatusMessage(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setFileContent(content);
      const res = inspectBackupJson(content);
      setInspection(res);
      if (!res.isValid) {
        setStatusMessage({
          type: 'error',
          text: res.errorMessage || 'Invalid JSON file structure.'
        });
      }
    };
    reader.onerror = () => {
      setStatusMessage({
        type: 'error',
        text: 'Failed to read file from disk. Please try again.'
      });
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      handleProcessFile(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleProcessFile(files[0]);
    }
  };

  const handleExecuteRestore = (mode: 'replace' | 'merge') => {
    const jsonToUse = activeTab === 'paste' ? pasteJson : fileContent;
    if (!jsonToUse.trim()) {
      setStatusMessage({ type: 'error', text: 'No JSON data provided to restore.' });
      return;
    }

    setIsProcessing(true);
    setStatusMessage(null);

    setTimeout(() => {
      const result = importFullBackup(jsonToUse, mode);
      setIsProcessing(false);

      if (result.success) {
        setStatusMessage({
          type: 'success',
          text: `${result.message} (Restored: ${result.counts.creditCards} cards, ${result.counts.giftCards} vouchers, ${result.counts.transactions} transactions)`
        });
        onDataReload();
        setTimeout(() => {
          onClose();
        }, 1800);
      } else {
        setStatusMessage({
          type: 'error',
          text: result.message
        });
      }
    }, 300);
  };

  const handlePasteChange = (val: string) => {
    setPasteJson(val);
    setStatusMessage(null);
    if (val.trim()) {
      const res = inspectBackupJson(val);
      setInspection(res);
    } else {
      setInspection(null);
    }
  };

  const handleReset = () => {
    if (window.confirm('Reset all credit cards, gift cards, and transactions back to fresh Indian starter data?')) {
      resetToDefaults();
      onDataReload();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-xl text-slate-900 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>Vault Recovery & Backup</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 font-medium">
                  100% Offline
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Upload your JSON backup to instantly recover all credit cards, gift cards & transaction history
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1 px-4 pt-2 bg-white border-b border-slate-200 text-xs font-medium">
          <button
            onClick={() => { setActiveTab('upload'); setStatusMessage(null); }}
            className={`pb-2.5 px-3 flex items-center gap-1.5 transition-colors border-b-2 cursor-pointer ${
              activeTab === 'upload'
                ? 'border-slate-900 text-slate-900 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload JSON File</span>
          </button>

          <button
            onClick={() => { setActiveTab('export'); setStatusMessage(null); }}
            className={`pb-2.5 px-3 flex items-center gap-1.5 transition-colors border-b-2 cursor-pointer ${
              activeTab === 'export'
                ? 'border-slate-900 text-slate-900 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Backup</span>
          </button>

          <button
            onClick={() => { setActiveTab('paste'); setStatusMessage(null); }}
            className={`pb-2.5 px-3 flex items-center gap-1.5 transition-colors border-b-2 cursor-pointer ${
              activeTab === 'paste'
                ? 'border-slate-900 text-slate-900 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Paste Raw JSON</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* Status Message Banner */}
          {statusMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 animate-in fade-in ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border border-rose-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="flex-1">{statusMessage.text}</span>
            </div>
          )}

          {/* TAB 1: UPLOAD JSON FILE */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Drag and Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`p-6 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-slate-900 bg-slate-50'
                    : fileContent
                    ? 'border-emerald-500 bg-emerald-50/40'
                    : 'border-slate-300 hover:border-slate-400 bg-slate-50/50 hover:bg-slate-50'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center mx-auto mb-2 shadow-xs">
                  {fileContent ? <FileJson className="w-5 h-5 text-emerald-600" /> : <Upload className="w-5 h-5 text-slate-600" />}
                </div>

                {fileContent ? (
                  <div className="space-y-0.5">
                    <span className="text-sm font-semibold text-slate-900 block">
                      {uploadedFileName || 'Selected backup file'}
                    </span>
                    <span className="text-xs text-emerald-700 font-medium block">
                      {uploadedFileSize} · JSON file ready for recovery
                    </span>
                    <span className="text-[11px] text-slate-400 block pt-1">
                      Click to choose a different .JSON file
                    </span>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <span className="text-sm font-semibold text-slate-900 block">
                      Drag & Drop your backup .JSON file here
                    </span>
                    <span className="text-xs text-slate-500 block">
                      or click to browse from your computer
                    </span>
                    <span className="text-[11px] text-slate-400 block pt-1">
                      Supports RupeeVault JSON, Takeout exports, and bank snapshots
                    </span>
                  </div>
                )}
              </div>

              {/* Inspection Preview if valid file loaded */}
              {inspection && inspection.isValid && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">Contents Detected in File:</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold border border-emerald-200">
                      Valid Backup
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-slate-500 text-[10px] block font-medium">Credit Cards</span>
                      <span className="text-base font-bold text-slate-900 mt-0.5 block font-mono">
                        {inspection.counts.creditCards}
                      </span>
                    </div>

                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-slate-500 text-[10px] block font-medium">Gift Cards</span>
                      <span className="text-base font-bold text-slate-900 mt-0.5 block font-mono">
                        {inspection.counts.giftCards}
                      </span>
                    </div>

                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-slate-500 text-[10px] block font-medium">Transactions</span>
                      <span className="text-base font-bold text-slate-900 mt-0.5 block font-mono">
                        {inspection.counts.transactions}
                      </span>
                    </div>

                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <span className="text-slate-500 text-[10px] block font-medium">Alerts</span>
                      <span className="text-base font-bold text-slate-900 mt-0.5 block font-mono">
                        {inspection.counts.alerts}
                      </span>
                    </div>
                  </div>

                  {/* Actions for Restore */}
                  <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      onClick={() => handleExecuteRestore('replace')}
                      disabled={isProcessing}
                      className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isProcessing ? 'Restoring...' : 'Restore & Overwrite Vault'}</span>
                    </button>

                    <button
                      onClick={() => handleExecuteRestore('merge')}
                      disabled={isProcessing}
                      className="py-2 px-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-slate-500" />
                      <span>Merge with Current</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: EXPORT BACKUP */}
          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 text-sm">Download JSON Vault Snapshot</span>
                  <span className="text-emerald-700 text-[11px] font-semibold">100% Offline</span>
                </div>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Export an offline snapshot of all your Indian credit cards (with complete numbers & CVV), gift cards, PINs, reward milestones, and transaction ledger. Store this on your device for fast recovery at any time.
                </p>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={handleDownload}
                    className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download .JSON File</span>
                  </button>

                  <button
                    onClick={handleCopy}
                    className="py-2 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PASTE RAW JSON */}
          {activeTab === 'paste' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 text-sm">Paste JSON Text</span>
                  <FileText className="w-4 h-4 text-slate-500" />
                </div>
                <p className="text-slate-500 text-xs">
                  Paste JSON backup text directly into the field below.
                </p>

                <textarea
                  rows={4}
                  value={pasteJson}
                  onChange={(e) => handlePasteChange(e.target.value)}
                  placeholder='{ "creditCards": [...], "giftCards": [...] }'
                  className="w-full px-3 py-2 bg-white border border-slate-200 focus:border-slate-900 focus:outline-none rounded-lg font-mono text-[11px] text-slate-900 placeholder-slate-400 resize-none"
                />

                {inspection && inspection.isValid && (
                  <div className="flex items-center gap-2 text-[11px] text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Found: {inspection.counts.creditCards} cards, {inspection.counts.giftCards} gift cards, {inspection.counts.transactions} transactions</span>
                  </div>
                )}

                <div className="pt-2 flex items-center gap-2">
                  <button
                    onClick={() => handleExecuteRestore('replace')}
                    disabled={!pasteJson.trim() || isProcessing}
                    className={`flex-1 py-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs ${
                      !pasteJson.trim() || isProcessing
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Restore Pasted JSON</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Reset Section */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-slate-700 text-xs font-semibold block">Need to reset vault?</span>
              <span className="text-slate-400 text-[10px] block">Reloads standard Indian starter cards (Infinia, Atlas, SBI, Amazon Pay, Flipkart)</span>
            </div>
            <button
              onClick={handleReset}
              className="px-2.5 py-1 text-xs text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reset Starter Data</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
