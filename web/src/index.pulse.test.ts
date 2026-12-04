import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'index.css'), 'utf8');

test('默认主题使用 Pulse 参考配色，并只在 glass 下套用阅读排版', () => {
  expect(css).toContain('--accent: #6b5cf6');
  expect(css).toContain('--accent: #8b7bff');
  expect(css).toContain('--bg: #ffffff');
  expect(css).toContain('--bg: #131316');
  expect(css).toContain('html[data-ui-style="glass"] body');
  expect(css).toContain('PingFang SC');
  expect(css).toContain('html[data-ui-style="glass"] .article-list li.active');
});
