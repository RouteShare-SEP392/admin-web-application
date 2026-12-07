export function money(value: string | null | undefined): string {
  if (value == null) return '—';
  const [whole, fraction] = value.split('.');
  const negative = whole.startsWith('-');
  const unsigned = negative ? whole.slice(1) : whole;
  const decimals = fraction?.replace(/0+$/, '');
  return (negative ? '−' : '') + BigInt(unsigned).toLocaleString('vi-VN')
    + (decimals ? ',' + decimals : '') + ' đ';
}

export function sumMoney(values: string[]): string {
  const zero = BigInt(0);
  const unit = BigInt(100);
  const cents = values.reduce((sum, value) => {
    const [whole, fraction = ''] = value.split('.');
    const minor = BigInt(fraction.padEnd(2, '0').slice(0, 2));
    return sum + BigInt(whole) * unit + (whole.startsWith('-') ? -minor : minor);
  }, zero);
  const absolute = cents < zero ? -cents : cents;
  return `${cents < zero ? '-' : ''}${absolute / unit}.${String(absolute % unit).padStart(2, '0')}`;
}
