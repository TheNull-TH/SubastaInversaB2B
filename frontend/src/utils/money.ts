export function currencyFractionDigits(currencyCode: string): number {
  const digits = new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: currencyCode,
  }).resolvedOptions().maximumFractionDigits;
  if (digits === undefined) {
    throw new RangeError(`No se puede determinar la precisión de ${currencyCode}.`);
  }
  return digits;
}

export function formatMinorCurrency(amountMinor: number | null, currencyCode: string): string {
  if (amountMinor === null) {
    return '—';
  }
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: currencyCode,
  }).format(minorToMajor(amountMinor, currencyCode));
}

export function minorToMajor(amountMinor: number, currencyCode: string): number {
  return amountMinor / 10 ** currencyFractionDigits(currencyCode);
}

export function parseMajorCurrency(value: string, currencyCode: string): number | null {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }
  const amountMinor = Math.round(amount * 10 ** currencyFractionDigits(currencyCode));
  return Number.isSafeInteger(amountMinor) && amountMinor > 0 ? amountMinor : null;
}
