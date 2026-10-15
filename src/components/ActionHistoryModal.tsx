import React from 'react';
import { AppAction } from '../types';
import { 
  X, 
  RotateCcw, 
  Trash2, 
  CheckCircle2, 
  CreditCard as CardIcon, 
  ShoppingBag, 
  Gift, 
  Clock, 
  History,
  AlertCircle 
} from 'lucide-react';

interface ActionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  actions: AppAction[];
  onUndoAction: (actionId: string) => void;
  onClearHistory: () => void;
}

export const ActionHistoryModal: React.FC<ActionHistoryModalProps> = ({
  isOpen,
  onClose,
  actions,
  onUndoAction,
  onClearHistory,
}) => {
  if (!isOpen) return null;

  const getActionIcon = (type: AppAction['type']) => {
    switch (type) {
      case 'pay_bill':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'update_bill':
        return <CardIcon className="w-4 h-4 text-amber-400" />;
      case 'add_transaction':
        return <ShoppingBag className="w-4 h-4 text-sky-400" />;
      case 'delete_transaction':
        return <Trash2 className="w-4 h-4 text-rose-400" />;
      case 'redeem_gift_card':
        return <Gift className="w-4 h-4 text-purple-400" />;
      default:
        return <History className="w-4 h-4 text-slate-400" />;
    }
  };

  const formatTimeAgo = (isoString: string) => {
    try {
      const diffSecs = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
      if (diffSecs < 60) return 'Just now';
      const mins = Math.floor(diffSecs / 60);
      if (mins < 60) return `${mins}m ago`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      return `${days}d ago`;
    } catch {
      return '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">Activity History & Undo</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                  {actions.length} {actions.length === 1 ? 'Action' : 'Actions'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Accidental "Pay Bill" or spend? Delete any action to revert changes.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content list */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          {actions.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-800/80 text-slate-500 flex items-center justify-center mx-auto">
                <History className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-300">No Actions Recorded Yet</p>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto mt-0.5">
                  When you pay a bill, record a transaction, or edit cards, you can revert or delete the action from here.
                </p>
              </div>
            </div>
          ) : (
            actions.map((action) => (
              <div
                key={action.id}
                className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700/80 transition-colors flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="p-1.5 rounded-lg bg-slate-800 shrink-0 mt-0.5">
                    {getActionIcon(action.type)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white truncate">
                        {action.title}
                      </span>
                      <span className="text-[10px] text-slate-500 shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatTimeAgo(action.timestamp)}</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {action.description}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => onUndoAction(action.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-semibold text-[11px] flex items-center gap-1 transition-all shrink-0 shadow-sm"
                  title="Revert and delete this action"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Delete Action</span>
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {actions.length > 0 && (
          <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs shrink-0">
            <button
              onClick={onClearHistory}
              className="text-[11px] text-slate-500 hover:text-rose-400 transition-colors flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear History Log</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
