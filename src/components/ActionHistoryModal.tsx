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
  History 
} from 'lucide-react';

interface ActionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  actions: AppAction[];
  onUndoAction: (actionId: string) => void;
  onDeleteActionOnly?: (actionId: string) => void;
  onClearHistory: () => void;
}

export const ActionHistoryModal: React.FC<ActionHistoryModalProps> = ({
  isOpen,
  onClose,
  actions,
  onUndoAction,
  onDeleteActionOnly,
  onClearHistory,
}) => {
  if (!isOpen) return null;

  const getActionIcon = (type: AppAction['type']) => {
    switch (type) {
      case 'pay_bill':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'update_bill':
        return <CardIcon className="w-4 h-4 text-amber-600" />;
      case 'add_transaction':
        return <ShoppingBag className="w-4 h-4 text-blue-600" />;
      case 'delete_transaction':
        return <Trash2 className="w-4 h-4 text-rose-600" />;
      case 'redeem_gift_card':
        return <Gift className="w-4 h-4 text-purple-600" />;
      default:
        return <History className="w-4 h-4 text-slate-500" />;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[85vh] text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Activity History & Undo</h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                  {actions.length} {actions.length === 1 ? 'Action' : 'Actions'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Accidental bill payment or swipe? Undo to revert or remove from log.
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

        {/* Content list */}
        <div className="p-4 overflow-y-auto space-y-2 flex-1">
          {actions.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <History className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-800">No Actions Recorded Yet</p>
              <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                When you pay a bill, record a transaction, or edit cards, you can revert or delete the action from here.
              </p>
            </div>
          ) : (
            actions.map((action) => (
              <div
                key={action.id}
                className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="p-1.5 rounded-md bg-white border border-slate-200 shrink-0 mt-0.5">
                    {getActionIcon(action.type)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 truncate">
                        {action.title}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0 flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3" />
                        <span>{formatTimeAgo(action.timestamp)}</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {action.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onUndoAction(action.id)}
                    className="px-2.5 py-1.5 rounded-md bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 font-semibold text-[11px] flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
                    title="Undo and revert this action"
                  >
                    <RotateCcw className="w-3 h-3 text-amber-700" />
                    <span>Undo & Revert</span>
                  </button>
                  {onDeleteActionOnly && (
                    <button
                      onClick={() => onDeleteActionOnly(action.id)}
                      className="p-1.5 rounded-md bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 transition-colors cursor-pointer"
                      title="Remove from history log (without reverting state)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {actions.length > 0 && (
          <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs shrink-0">
            <button
              onClick={onClearHistory}
              className="text-[11px] text-slate-500 hover:text-rose-600 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear History Log</span>
            </button>
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
