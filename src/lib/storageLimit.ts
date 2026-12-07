export const STORAGE_LIMIT_KEY = "neontech:storage_warn_limit_mb";
export const DEFAULT_STORAGE_LIMIT_MB = 500;
export const MIN_STORAGE_LIMIT_MB = 50;
export const MAX_STORAGE_LIMIT_MB = 102400; // 100 GB
export const SLIDER_MAX_STORAGE_MB = 10240; // 10 GB
export const STORAGE_PRESETS_MB = [250, 500, 1024, 2048, 5120, 10240] as const;

export type StorageLimitConfig = {
  warnLimitMb: number;
};

/** Clamps and rounds a storage limit in MB to the supported range. */
export function clampStorageLimitMb(mb: number): number {
  if (!Number.isFinite(mb)) return DEFAULT_STORAGE_LIMIT_MB;
  return Math.min(MAX_STORAGE_LIMIT_MB, Math.max(MIN_STORAGE_LIMIT_MB, Math.round(mb)));
}

/** Reads the user-configured storage limit from localStorage, falling back to default. */
export function getStorageLimitConfig(): StorageLimitConfig {
  try {
    const raw = localStorage.getItem(STORAGE_LIMIT_KEY);
    if (raw) {
      const val = Number(raw);
      if (Number.isFinite(val) && val >= MIN_STORAGE_LIMIT_MB && val <= MAX_STORAGE_LIMIT_MB) {
        return { warnLimitMb: Math.round(val) };
      }
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return { warnLimitMb: DEFAULT_STORAGE_LIMIT_MB };
}

/** Persists a validated storage limit in localStorage and returns the saved config. */
export function saveStorageLimitConfig(config: StorageLimitConfig): StorageLimitConfig {
  const normalized: StorageLimitConfig = {
    warnLimitMb: clampStorageLimitMb(config.warnLimitMb),
  };
  localStorage.setItem(STORAGE_LIMIT_KEY, String(normalized.warnLimitMb));
  return normalized;
}

/** Formats a megabyte value as MB or GB for display. */
export function formatStorageMb(mb: number): string {
  if (mb >= 1024) {
    const gb = mb / 1024;
    return Number.isInteger(gb) ? `${gb} GB` : `${gb.toFixed(1)} GB`;
  }
  return `${Math.round(mb)} MB`;
}
