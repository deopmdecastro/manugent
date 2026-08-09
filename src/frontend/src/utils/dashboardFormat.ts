export function formatCurrency(value: number): string {
  return '€' + Math.round(value || 0).toLocaleString('pt-PT')
}
