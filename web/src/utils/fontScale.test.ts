import { afterEach, beforeEach, expect, test } from 'vitest';
import {
  DEFAULT_FONT_SCALE,
  FONT_SCALE_OPTIONS,
  getStoredFontScale,
  parseFontScale,
  setStoredFontScale,
} from './fontScale';

const originalLocalStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');

function installLocalStorage() {
  const values = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, String(value)),
      removeItem: (key: string) => values.delete(key),
      clear: () => values.clear(),
    } as Storage,
  });
}

beforeEach(() => {
  installLocalStorage();
});

afterEach(() => {
  if (originalLocalStorage) Object.defineProperty(window, 'localStorage', originalLocalStorage);
});

test('只接受预设字体档位，缺失或无效值使用标准大小', () => {
  expect(parseFontScale(null)).toBe(DEFAULT_FONT_SCALE);
  expect(parseFontScale('')).toBe(DEFAULT_FONT_SCALE);
  expect(parseFontScale('nope')).toBe(DEFAULT_FONT_SCALE);
  expect(parseFontScale('2')).toBe(DEFAULT_FONT_SCALE);
  expect(parseFontScale('1.25')).toBe(1.25);
  expect(FONT_SCALE_OPTIONS.map((option) => option.value)).toEqual([0.875, 1, 1.125, 1.25, 1.5]);
});

test('保存后恢复字体大小', () => {
  expect(getStoredFontScale()).toBe(DEFAULT_FONT_SCALE);

  setStoredFontScale(1.5);
  expect(window.localStorage.getItem('ui.fontScale')).toBe('1.5');
  expect(getStoredFontScale()).toBe(1.5);

  window.localStorage.setItem('ui.fontScale', '0.5');
  expect(getStoredFontScale()).toBe(DEFAULT_FONT_SCALE);
});

test('受限存储时读取标准大小且保存不抛错', () => {
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    } as Storage,
  });

  expect(getStoredFontScale()).toBe(DEFAULT_FONT_SCALE);
  expect(() => setStoredFontScale(1.125)).not.toThrow();
});
