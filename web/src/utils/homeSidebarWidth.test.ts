import { afterEach, beforeEach, expect, test } from 'vitest';
import {
  MIN_HOME_CONTENT_WIDTH,
  MIN_HOME_SIDEBAR_WIDTH,
  clampHomeSidebarWidth,
  getStoredHomeSidebarWidth,
  setStoredHomeSidebarWidth,
} from './homeSidebarWidth';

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

test('订阅列表宽度限制在可阅读范围内，并给内容区留出空间', () => {
  expect(clampHomeSidebarWidth(80, 1200)).toBe(MIN_HOME_SIDEBAR_WIDTH);
  expect(clampHomeSidebarWidth(480, 1200)).toBe(480);
  expect(clampHomeSidebarWidth(1100, 1200)).toBe(1200 - MIN_HOME_CONTENT_WIDTH);
  expect(clampHomeSidebarWidth(40, 0)).toBe(MIN_HOME_SIDEBAR_WIDTH);
  expect(clampHomeSidebarWidth(360.4, 0)).toBe(360);
});

test('保存后恢复订阅列表宽度，缺失或无效值不覆盖默认布局', () => {
  expect(getStoredHomeSidebarWidth()).toBeNull();

  window.localStorage.setItem('home.sidebar.width', '20');
  expect(getStoredHomeSidebarWidth()).toBe(MIN_HOME_SIDEBAR_WIDTH);

  window.localStorage.setItem('home.sidebar.width', 'nope');
  expect(getStoredHomeSidebarWidth()).toBeNull();

  setStoredHomeSidebarWidth(336.2);
  expect(getStoredHomeSidebarWidth()).toBe(336);
  expect(window.localStorage.getItem('home.sidebar.width')).toBe('336');
});

test('受限存储时读取为空且保存不抛错', () => {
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

  expect(getStoredHomeSidebarWidth()).toBeNull();
  expect(() => setStoredHomeSidebarWidth(300)).not.toThrow();
});
