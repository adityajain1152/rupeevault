import React, { useEffect, useState } from 'react';
import { AppAction } from '../types';
import { RotateCcw, X, CheckCircle2 } from 'lucide-react';

interface ToastUndoProps {
  action: AppAction | null;
  onUndo: (actionId: string) => void;
  onDismiss: () => void;
}

export const ToastUndo: React.FC<ToastUndoProps> = ({ action, onUndo, onDismiss }) => {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!action) return;

    setProgress(100);
    const startTime = Date.now();
    const duration = 8000; // 8 seconds visible

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(remaining);
      if (elapsed >= duration) {
        clearInterval(interval);
        onDismiss();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [action, onDismiss]);

  if (!action) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm sm:max-w-md w-[calc(100vw-40px)] animate-in slide-in-from-bottom-5 duration-200">
      <div className="relative bg-slate-900 border border-amber-500/50 rounded-2xl shadow-2xl p-3.5 text-xs text-white overflow-hidden shadow-amber-950/40">
        
        {/* Progress bar at bottom */}
        <div 
          className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-100"
          style={{ width: `${progress}%` }}
        />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-slate-100 truncate">{action.title}</p>
              <p className="text-[11px] text-slate-400 truncate">{action.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => onUndo(action.id)}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-md shadow-amber-950/50 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              onClick={onDismiss}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
