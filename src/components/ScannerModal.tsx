import React, { useState } from 'react';
import { GiftCard } from '../types';
import { generateCode128Svg, generateQrSvg } from '../utils/codeGenerators';
import { X, Copy, Check, Eye, EyeOff, Sparkles, SunMedium, ArrowRight } from 'lucide-react';

interface ScannerModalProps {
  giftCard: GiftCard;
  onClose: () => void;
  onOpenRedeem: (giftCard: GiftCard) => void;
}

export const ScannerModal: React.FC<ScannerModalProps> = ({ giftCard, onClose, onOpenRedeem }) => {
  const [showPin, setShowPin] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [codeType, setCodeType] = useState<'barcode' | 'qr'>('barcode');

  const barcodeSvg = generateCode128Svg(giftCard.cardNumber);
  const qrSvg = generateQrSvg(`${giftCard.brand} | Card: ${giftCard.cardNumber} | PIN: ${giftCard.pin}`);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(giftCard.cardNumber);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyPin = () => {
    navigator.clipboard.writeText(giftCard.pin);
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl text-slate-100">
        
        {/* Header with Brand Color Accent */}
        <div 
          className="p-5 text-white flex items-center justify-between"
          style={{
            background: `linear-gradient(135deg, ${giftCard.brandColor || '#3B82F6'}, #0F172A)`
          }}
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/80">
              <span>In-Store Checkout POS</span>
              <span>·</span>
              <span>{giftCard.category}</span>
            </div>
            <h2 className="text-xl font-bold mt-0.5">{giftCard.brand} Gift Card</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-black/30 hover:bg-black/50 text-white/90 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Balance & Brightness Reminder */}
        <div className="bg-slate-800/80 px-5 py-3 border-b border-slate-700 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-amber-400">
            <SunMedium className="w-4 h-4 shrink-0" />
            <span>Turn up screen brightness for cashier laser scanner</span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block text-[10px]">CURRENT BALANCE</span>
            <span className="font-bold text-emerald-400 text-sm">₹{giftCard.currentBalance.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Code Selector Tabs */}
        <div className="p-5 space-y-5">
          <div className="flex items-center justify-center gap-2 p-1 bg-slate-800 rounded-lg">
            <button
              onClick={() => setCodeType('barcode')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                codeType === 'barcode'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1D Barcode (POS Gun)
            </button>
            <button
              onClick={() => setCodeType('qr')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                codeType === 'qr'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              2D QR Code (Pine Labs / EDC)
            </button>
          </div>

          {/* Scanner Display Box */}
          <div className="bg-white rounded-xl p-4 flex flex-col items-center justify-center border border-slate-300 min-h-[160px]">
            {codeType === 'barcode' ? (
              <div className="w-full flex flex-col items-center">
                <div 
                  className="w-full h-24 overflow-hidden"
                  dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                />
                <span className="font-mono text-slate-800 text-sm font-semibold tracking-widest mt-2">
                  {giftCard.cardNumber}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div 
                  className="w-44 h-44"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
                <span className="font-mono text-slate-700 text-xs mt-2 font-medium">
                  Scan via EDC or Cash Register Camera
                </span>
              </div>
            )}
          </div>

          {/* Card Number & PIN copy fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-800/70 border border-slate-700 rounded-xl space-y-1">
              <span className="text-slate-400 text-[10px] uppercase font-semibold">Voucher / Card Number</span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-200 truncate select-all">
                  {giftCard.cardNumber}
                </span>
                <button
                  onClick={handleCopyCode}
                  className="p-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-200 transition-colors shrink-0"
                  title="Copy Card Number"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-800/70 border border-slate-700 rounded-xl space-y-1">
              <span className="text-slate-400 text-[10px] uppercase font-semibold">Secret PIN</span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-200">
                  {showPin ? giftCard.pin : '••••••'}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => setShowPin(!showPin)}
                    className="p-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors"
                    title={showPin ? "Hide PIN" : "Show PIN"}
                  >
                    {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={handleCopyPin}
                    className="p-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-200 transition-colors"
                    title="Copy PIN"
                  >
                    {copiedPin ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Redeem CTA */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-xs text-slate-400">
              Valid till {giftCard.expiryDate}
            </span>
            <button
              onClick={() => {
                onClose();
                onOpenRedeem(giftCard);
              }}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <span>Record Amount Used</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
