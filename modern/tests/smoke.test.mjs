import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const base = process.env.BASE_URL || 'http://127.0.0.1:3101';
const expectedBackend = process.env.EXPECTED_BACKEND || 'fixture';

test('dashboard renders orders and backend', async () => {
  const res = await fetch(base);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /OrderDesk/);
  assert.match(html, /OD-2001/);
  assert.match(html, new RegExp(expectedBackend));
});
test('API returns six typed orders', async () => {
  const res = await fetch(base + '/api/orders');
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.backend, expectedBackend);
  assert.equal(data.orders.length, 6);
  assert.equal(data.orders[0].number, 'OD-2001');
  assert.equal(data.orders[0].total_cents, 11910);
});
test('filter returns two new orders', async () => {
  const res = await fetch(base + '/api/orders?status=new');
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.deepEqual(data.orders.map(o => o.number), ['OD-2001', 'OD-2006']);
  assert.ok(data.orders.every(o => o.status === 'new'));
  const page = await (await fetch(base + '/?status=new')).text();
  assert.match(page, /OD-2006/);
  assert.doesNotMatch(page, /OD-2003/);
});
test('invalid and repeated filters are rejected', async () => {
  for (const query of ['status=invalid', 'status=new&status=completed']) {
    assert.equal((await fetch(base + '/api/orders?' + query)).status, 400);
  }
});
test('API does not expose write methods', async () => {
  assert.equal((await fetch(base + '/api/orders', { method: 'POST' })).status, 405);
});
test('Supabase anonymous write denied by database', {skip: expectedBackend !== 'supabase'}, async () => {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  assert.ok(key);
  const result = await fetch(process.env.SUPABASE_URL + '/rest/v1/demo_orders', {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({number:'OD-DENIED',customer:'Test',status:'new',total_cents:0})
  });
  assert.ok([401, 403].includes(result.status), 'anonymous insert must be denied');
  assert.equal((await (await fetch(base + '/api/orders')).json()).orders.length, 6);
});

test('MongoDB reader cannot write', {skip: expectedBackend !== 'mongodb'}, async () => {
  const { MongoClient } = await import('mongodb');
  const db = new MongoClient(process.env.MONGODB_URI);
  try {
    await assert.rejects(db.db('orderdesk_demo').collection('demo_orders').insertOne({
      number:'OD-DENIED',customer:'Test',status:'new',total_cents:0
    }), error => error.code === 13);
  } finally { await db.close(); }
  assert.equal((await (await fetch(base + '/api/orders')).json()).orders.length, 6);
});

test('MySQL reader cannot write', {skip: expectedBackend !== 'mysql'}, async () => {
  const { default: mysql } = await import('mysql2/promise');
  const db = await mysql.createConnection({
    serverPublicKey:readFileSync(process.env.MYSQL_SERVER_PUBLIC_KEY_FILE),
    host:process.env.MYSQL_HOST,port:Number(process.env.MYSQL_PORT || 3306),
    user:process.env.MYSQL_USER,password:process.env.MYSQL_PASSWORD,database:'orderdesk_demo'
  });
  try {
    await assert.rejects(db.execute("INSERT INTO demo_orders VALUES ('OD-DENIED','Test','new',0)"),
      error => error.code === 'ER_TABLEACCESS_DENIED_ERROR' || error.code === 'ER_DBACCESS_DENIED_ERROR');
  } finally { await db.end(); }
  assert.equal((await (await fetch(base + '/api/orders')).json()).orders.length, 6);
});
