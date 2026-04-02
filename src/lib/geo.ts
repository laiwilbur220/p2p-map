export function gpsToDecimal(
  dms: [number, number, number],
  ref: string | undefined
) {
  const [d, m, s] = dms;
  const sign = ref === "S" || ref === "W" ? -1 : 1;
  return sign * (d + m / 60 + s / 3600);
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function nextAlphaLabel(indexZeroBased: number) {
  // A1..A26, B1.. etc (simple Excel-like column + 1-based number)
  const n = indexZeroBased;
  const col = Math.floor(n / 26);
  const row = (n % 26) + 1;
  const letter = String.fromCharCode("A".charCodeAt(0) + col);
  return `${letter}${row}`;
}

