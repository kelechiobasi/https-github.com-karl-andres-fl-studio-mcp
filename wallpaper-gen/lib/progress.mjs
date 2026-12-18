// Small helpers for the progress lines the runners print.

/** "1 h 05 m", "4 m 09 s" or "12 s". */
export function formatDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} m`;
  if (m > 0) return `${m} m ${String(sec).padStart(2, '0')} s`;
  return `${sec} s`;
}

/** Average of the last `size` durations. */
export class RollingAverage {
  constructor(size = 20) {
    this.size = size;
    this.values = [];
  }
  add(value) {
    this.values.push(value);
    if (this.values.length > this.size) this.values.shift();
  }
  get value() {
    if (this.values.length === 0) return 0;
    return this.values.reduce((a, b) => a + b, 0) / this.values.length;
  }
}

/** "about 3 h 10 m left" from an average time per item and the number left. */
export function etaText(avgMs, remaining) {
  if (!avgMs || remaining <= 0) return '';
  return `about ${formatDuration(avgMs * remaining)} left`;
}
