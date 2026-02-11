/**
 * Formata numeros grandes no estilo idle game.
 * Ex: 1500 → "1.5K", 2300000 → "2.3M"
 */
const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

export function formatNumber(num: number, decimals = 1): string {
  if (num < 1000) return Math.floor(num).toString();

  const tier = Math.floor(Math.log10(Math.abs(num)) / 3);
  if (tier >= SUFFIXES.length) return num.toExponential(decimals);

  const suffix = SUFFIXES[tier];
  const scale = Math.pow(10, tier * 3);
  const scaled = num / scale;

  return scaled.toFixed(decimals) + suffix;
}

export function formatMoney(num: number): string {
  return '$' + formatNumber(num);
}

export function formatTime(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}
