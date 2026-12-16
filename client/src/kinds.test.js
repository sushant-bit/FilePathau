import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kindOf, summarize } from './kinds.js';

test('describes what is being sent', () => {
  assert.equal(kindOf('IMG_1.HEIC'), 'photo');
  assert.equal(summarize(['photo', 'photo', 'video']), '2 photos and a video');
});
