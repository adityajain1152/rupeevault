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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-xl text-slate-900">
        
        {/* Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>In-Store Checkout POS</span>
              <span>·</span>
              <span>{giftCard.category}</span>
            </div>
            <h2 className="text-sm font-bold text-slate-900 mt-0.5">{giftCard.brand} Gift Voucher</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Balance & Brightness Reminder */}
        <div className="bg-amber-50/70 px-4 py-2.5 border-b border-amber-200/60 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-amber-800 font-medium text-[11px]">
            <SunMedium className="w-3.5 h-3.5 shrink-0 text-amber-600" />
            <span>Turn up screen brightness for cashier laser scanner</span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block text-[10px]">CURRENT BALANCE</span>
            <span className="font-bold text-emerald-700 font-mono text-xs">₹{giftCard.currentBalance.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Code Selector Tabs */}
        <div className="p-5 space-y-4 text-xs">
          <div className="flex items-center justify-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            <button
              onClick={() => setCodeType('barcode')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                codeType === 'barcode'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1D Barcode (POS Gun)
            </button>
            <button
              onClick={() => setCodeType('qr')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                codeType === 'qr'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2D QR Code (Pine Labs / EDC)
            </button>
          </div>

          {/* Scanner Display Box */}
          <div className="bg-white rounded-xl p-5 flex flex-col items-center justify-center border border-slate-200 shadow-xs min-h-[160px]">
            {codeType === 'barcode' ? (
              <div className="w-full flex flex-col items-center">
                <div 
                  className="w-full h-24 overflow-hidden flex items-center justify-center"
                  dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                />
                <span className="font-mono text-slate-900 text-sm font-bold tracking-widest mt-2 select-all">
                  {giftCard.cardNumber}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div 
                  className="w-44 h-44 flex items-center justify-center"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
                <span className="font-mono text-slate-500 text-[11px] mt-2 font-medium">
                  Scan via EDC or Cash Register Camera
                </span>
              </div>
            )}
          </div>

          {/* Card Number & PIN copy fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <span className="text-slate-500 text-[10px] uppercase font-semibold">Voucher / Card Number</span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-900 truncate select-all">
                  {giftCard.cardNumber}
                </span>
                <button
                  onClick={handleCopyCode}
                  className="p-1.5 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors shrink-0 cursor-pointer shadow-xs"
                  title="Copy Card Number"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <span className="text-slate-500 text-[10px] uppercase font-semibold">Secret PIN</span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-900">
                  {showPin ? giftCard.pin : '••••••'}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => setShowPin(!showPin)}
                    className="p-1.5 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 transition-colors cursor-pointer shadow-xs"
                    title={showPin ? "Hide PIN" : "Show PIN"}
                  >
                    {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={handleCopyPin}
                    className="p-1.5 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors cursor-pointer shadow-xs"
                    title="Copy PIN"
                  >
                    {copiedPin ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Redeem CTA */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-400">
              Valid till {giftCard.expiryDate}
            </span>
            <button
              onClick={() => {
                onClose();
                onOpenRedeem(giftCard);
              }}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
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
