const STORAGE_KEY = 'ui.fontScale';

export const FONT_SCALE_OPTIONS = [
  { value: 0.875, label: '小' },
  { value: 1, label: '标准' },
  { value: 1.125, label: '大' },
  { value: 1.25, label: '较大' },
  { value: 1.5, label: '特大' },
] as const;

export type FontScale = (typeof FONT_SCALE_OPTIONS)[number]['value'];

export const DEFAULT_FONT_SCALE: FontScale = 1;

export function parseFontScale(value: string | null | undefined): FontScale {
  const parsed = Number(value);
  const match = FONT_SCALE_OPTIONS.find((option) => option.value === parsed);
  return match ? match.value : DEFAULT_FONT_SCALE;
}

export function getStoredFontScale(): FontScale {
  if (typeof window === 'undefined') return DEFAULT_FONT_SCALE;

  try {
    return parseFontScale(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_FONT_SCALE;
  }
}

export function setStoredFontScale(scale: FontScale): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(STORAGE_KEY, String(scale));
  } catch {
    // 浏览器禁止存储时，本次会话仍保留当前字号。
  }
}
