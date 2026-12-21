import assert from 'node:assert/strict';
const res = await fetch((process.env.BASE_URL || 'http://127.0.0.1:3102') + '/api/orders');
assert.equal(res.status, 503);
assert.deepEqual(await res.json(), {error:'Order data unavailable'});
console.log('PASS: unavailable database returns 503, no fixture fallback');
