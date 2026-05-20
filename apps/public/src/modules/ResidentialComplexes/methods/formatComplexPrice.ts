export function formatComplexPrice(price: number | string | undefined | null): string {
  if (price === undefined || price === null) return '0';
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(numPrice)) return '0';
  return Math.round(numPrice)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatComplexPriceWithDecimal(price: number | string | undefined | null): string {
  if (price === undefined || price === null) return '0.00';
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(numPrice)) return '0.00';
  return numPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
