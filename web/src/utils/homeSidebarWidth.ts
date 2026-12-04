const STORAGE_KEY = 'home.sidebar.width';

export const DEFAULT_HOME_SIDEBAR_WIDTH = 260;
export const MIN_HOME_SIDEBAR_WIDTH = 180;
export const MIN_HOME_CONTENT_WIDTH = 280;

export function clampHomeSidebarWidth(width: number, containerWidth: number): number {
  const rounded = Math.round(Number.isFinite(width) ? width : MIN_HOME_SIDEBAR_WIDTH);
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return Math.max(MIN_HOME_SIDEBAR_WIDTH, rounded);
  }
  const max = Math.max(MIN_HOME_SIDEBAR_WIDTH, Math.floor(containerWidth) - MIN_HOME_CONTENT_WIDTH);
  return Math.min(max, Math.max(MIN_HOME_SIDEBAR_WIDTH, rounded));
}

export function getStoredHomeSidebarWidth(): number | null {
  if (typeof window === 'undefined') return null;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored == null || stored.trim() === '') return null;
    const value = Number(stored);
    if (!Number.isFinite(value)) return null;
    return clampHomeSidebarWidth(value, Number.POSITIVE_INFINITY);
  } catch {
    return null;
  }
}

export function setStoredHomeSidebarWidth(width: number): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(STORAGE_KEY, String(Math.round(width)));
  } catch {
    // 浏览器禁止存储时，本次会话仍保留内存中的宽度。
  }
}
