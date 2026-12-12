import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNight } from '../src/lib/dayNight.js';

const at = (hour, minute) => isNight(new Date(2026, 11, 14, hour, minute));

test('밤하늘은 18시부터 다음날 6시 전까지', () => {
    assert.equal(at(17, 59), false);
    assert.equal(at(18, 0), true);
    assert.equal(at(23, 59), true);
    assert.equal(at(0, 0), true);
    assert.equal(at(5, 59), true);
    assert.equal(at(6, 0), false);
    assert.equal(at(12, 0), false);
});
