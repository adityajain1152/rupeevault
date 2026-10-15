import React, { useState } from 'react';
import { exportFullBackup, importFullBackup, resetToDefaults } from '../utils/storage';
import { X, Download, Upload, RefreshCw, Check, Copy, AlertTriangle, ShieldCheck } from 'lucide-react';

interface BackupModalProps {
  onClose: () => void;
  onDataReload: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ onClose, onDataReload }) => {
  const [copied, setCopied] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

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

  const handleImport = () => {
    if (!importJson.trim()) return;
    const success = importFullBackup(importJson);
    if (success) {
      setImportStatus('Backup restored successfully!');
      onDataReload();
      setTimeout(() => {
        onClose();
      }, 1500);
    } else {
      setImportStatus('Failed to import: Invalid JSON format.');
    }
  };

  const handleReset = () => {
    if (window.confirm('Reset all credit cards and gift cards back to default Indian starter data?')) {
      resetToDefaults();
      onDataReload();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl text-slate-100 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Offline Vault Backup & Restore</h2>
              <p className="text-xs text-slate-400">Single-user offline security · No cloud leaks</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1 text-xs">
          
          {/* Export Section */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white text-sm">Export Offline Backup</span>
              <span className="text-emerald-400 text-[11px] font-semibold">100% Offline JSON</span>
            </div>
            <p className="text-slate-400 text-[11px]">
              Save an encrypted/JSON snapshot of your credit card spends, gift cards, PINs, and alert history.
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownload}
                className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .JSON Backup</span>
              </button>

              <button
                onClick={handleCopy}
                className="py-2 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-xl font-medium flex items-center gap-1 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Import Section */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white text-sm">Restore from Backup</span>
              <Upload className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-slate-400 text-[11px]">
              Paste JSON backup content here to restore all card numbers, voucher PINs, and transactions.
            </p>

            <textarea
              rows={3}
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              placeholder='Paste JSON here (e.g. { "creditCards": [...], "giftCards": [...] })'
              className="w-full px-3 py-2 bg-slate-900 border border-slate-800 focus:border-sky-500 focus:outline-none rounded-xl font-mono text-[11px] text-slate-200 placeholder-slate-600 resize-none"
            />

            {importStatus && (
              <div className={`p-2 rounded text-[11px] font-medium ${
                importStatus.includes('successfully') ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'
              }`}>
                {importStatus}
              </div>
            )}

            <button
              onClick={handleImport}
              disabled={!importJson.trim()}
              className={`w-full py-2 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm ${
                !importJson.trim()
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restore Data</span>
            </button>
          </div>

          {/* Reset to Defaults */}
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-slate-400 text-[11px] block">Need to start fresh?</span>
              <span className="text-slate-500 text-[10px] block">Resets cards to realistic Indian sample data</span>
            </div>
            <button
              onClick={handleReset}
              className="px-3 py-1.5 text-xs text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-950/70 border border-rose-900/60 rounded-lg flex items-center gap-1 transition-colors"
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
