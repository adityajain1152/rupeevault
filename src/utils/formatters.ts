/**
 * Standard Indian Financial & Date Formatting Utilities
 * Strictly enforces Indian numbering conventions (lakhs & crores) and tabular currency display.
 */

export function formatINR(amount: number, includeDecimals = false): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return '₹0';
  }

  const rounded = includeDecimals ? Math.round(amount * 100) / 100 : Math.round(amount);
  
  return '₹' + rounded.toLocaleString('en-IN', {
    maximumFractionDigits: includeDecimals ? 2 : 0,
    minimumFractionDigits: includeDecimals ? 2 : 0,
  });
}

export function formatINRCompact(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined || amount === 0) {
    return '₹0';
  }

  const abs = Math.abs(amount);
  if (abs >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (abs >= 100000) {
    return `₹${(amount / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (abs >= 1000) {
    return `₹${(amount / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }

  return formatINR(amount);
}

export function formatDateIndian(dateStr: string, options?: { showYear?: boolean }): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: options?.showYear !== false ? 'numeric' : undefined,
    });
  } catch {
    return dateStr;
  }
}

export function formatCardNumberMasked(last4: string): string {
  return `•••• •••• •••• ${last4}`;
}
