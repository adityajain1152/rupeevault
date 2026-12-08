import React, { useEffect, useState } from 'react';
import { CardStatement } from '../types';
import { getPdfBlob } from '../utils/pdfStorage';
import { formatDateIndian } from '../utils/formatters';
import { X, Download, Trash2, FileText, Loader2, AlertCircle } from 'lucide-react';

interface PdfViewerModalProps {
  statement: CardStatement;
  onClose: () => void;
  onDelete: (statementId: string) => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  statement,
  onClose,
  onDelete,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activeUrl: string | null = null;
    let cancelled = false;

    setIsLoading(true);
    setError(null);

    getPdfBlob(statement.id)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setError('PDF binary data is not available in this browser (it may have been imported from a JSON snapshot without the PDF file).');
          setIsLoading(false);
          return;
        }
        activeUrl = URL.createObjectURL(blob);
        setBlobUrl(activeUrl);
        setIsLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Unable to load PDF file from local storage.');
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [statement.id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full h-[88vh] overflow-hidden shadow-2xl flex flex-col text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 shrink-0">
              <FileText className="w-4 h-4 text-slate-800" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {statement.statementMonth} · {statement.bank.replace(' Bank', '')} {statement.cardName}
                </h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 shrink-0">
                  ••{statement.last4}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                {statement.fileName} · {(statement.fileSize / 1024).toFixed(1)} KB · Uploaded {formatDateIndian(statement.uploadedAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {blobUrl && (
              <a
                href={blobUrl}
                download={statement.fileName}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download PDF</span>
              </a>
            )}
            <button
              onClick={() => {
                if (window.confirm(`Delete statement ${statement.fileName}?`)) {
                  onDelete(statement.id);
                  onClose();
                }
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 bg-white transition-colors cursor-pointer"
              title="Delete Statement PDF"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              aria-label="Close PDF viewer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Area */}
        <div className="flex-1 bg-slate-100 relative overflow-hidden">
          {isLoading ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-slate-700" />
              <span>Loading PDF from offline browser vault...</span>
            </div>
          ) : error ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-amber-600" />
              <p className="text-sm font-semibold text-slate-900">PDF Preview Unavailable</p>
              <p className="text-xs text-slate-500 max-w-md">{error}</p>
            </div>
          ) : blobUrl ? (
            <iframe
              title={statement.fileName}
              src={blobUrl}
              className="w-full h-full border-0"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};
