// Only for disposable local CI containers. Never targets a hosted database.
import { MongoClient } from 'mongodb';
import mysql from 'mysql2/promise';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
const rows = JSON.parse(await readFile(new URL('../fixtures/orders.json', import.meta.url), 'utf8'));
if (process.env.ORDERDESK_DISPOSABLE_CI !== '1') throw new Error('Disposable CI opt-in required');
const backend = process.argv[2];
if (backend === 'mongodb') {
  const client = new MongoClient('mongodb://root:ci-root-only@127.0.0.1:27017/?authSource=admin');
  try {
    const db = client.db('orderdesk_demo');
    await db.createCollection('demo_orders', {validator: {$jsonSchema: {
      bsonType: 'object', required: ['number','customer','status','total_cents'],
      properties: { number: {bsonType:'string'}, customer:{bsonType:'string'},
        status:{enum:['new','confirmed','shipped','completed','cancelled']},
        total_cents:{bsonType:'int',minimum:0} }
    }}});
    await db.collection('demo_orders').createIndex({number:1},{unique:true});
    await db.collection('demo_orders').insertMany(rows);
    await db.command({createUser:'demo_reader',pwd:'ci-reader-only',roles:[{role:'read',db:'orderdesk_demo'}]});
  } finally { await client.close(); }
} else if (backend === 'mysql') {
  const db = await mysql.createConnection({serverPublicKey:readFileSync(process.env.MYSQL_SERVER_PUBLIC_KEY_FILE),host:'127.0.0.1',port:3306,user:'root',password:'ci-root-only',database:'orderdesk_demo'});
  try {
    await db.execute("CREATE TABLE demo_orders (number VARCHAR(32) PRIMARY KEY, customer VARCHAR(255) NOT NULL, status ENUM('new','confirmed','shipped','completed','cancelled') NOT NULL, total_cents INT NOT NULL CHECK (total_cents >= 0))");
    for (const row of rows) await db.execute('INSERT INTO demo_orders VALUES (?, ?, ?, ?)',[row.number,row.customer,row.status,row.total_cents]);
    await db.query("CREATE USER 'demo_reader'@'%' IDENTIFIED BY 'ci-reader-only'");
    await db.query("GRANT SELECT ON orderdesk_demo.demo_orders TO 'demo_reader'@'%'");
  } finally { await db.end(); }
} else throw new Error('Unknown backend');
console.log('Seeded six synthetic orders and read-only account: ' + backend);
