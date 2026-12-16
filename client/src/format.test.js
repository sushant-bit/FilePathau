import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatSize } from './format.js';

test('formats sizes', () => {
  assert.equal(formatSize(500), '500 B');
  assert.equal(formatSize(1536), '1.5 KB');
});
