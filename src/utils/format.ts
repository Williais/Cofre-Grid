export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatShortValue(value: number): string {
  return Number.isInteger(value) ? `${value}` : value.toFixed(0);
}
