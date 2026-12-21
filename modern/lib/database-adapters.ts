import { readFileSync } from 'node:fs';
import { MongoClient } from 'mongodb';
import mysql from 'mysql2/promise';
import type { Status } from './orders';

let mongo: MongoClient | undefined;
let pool: ReturnType<typeof mysql.createPool> | undefined;

export async function readMongo(status?: Status): Promise<unknown[]> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MongoDB configuration missing');
  mongo ??= new MongoClient(uri, { serverSelectionTimeoutMS: 5000, maxPoolSize: 5 });
  const collection = mongo.db('orderdesk_demo').collection('demo_orders');
  return collection.find(status ? { status } : {}, {
    projection: { _id: 0, number: 1, customer: 1, status: 1, total_cents: 1 },
  }).sort({ number: 1 }).limit(100).toArray();
}

export async function readMysql(status?: Status): Promise<unknown[]> {
  const { MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD } = process.env;
  if (!MYSQL_HOST || !MYSQL_USER || !MYSQL_PASSWORD) throw new Error('MySQL configuration missing');
  const keyFile = process.env.MYSQL_SERVER_PUBLIC_KEY_FILE;
  const caFile = process.env.MYSQL_CA_FILE;
  if (MYSQL_HOST !== '127.0.0.1' && MYSQL_HOST !== 'localhost' && !caFile) {
    throw new Error('Remote MySQL requires a trusted TLS CA');
  }
  pool ??= mysql.createPool({
    ...(keyFile ? { serverPublicKey: readFileSync(keyFile) } : {}),
    ...(caFile ? { ssl: { ca: readFileSync(caFile), rejectUnauthorized: true, verifyIdentity: true } } : {}),
    host: MYSQL_HOST, port: Number(MYSQL_PORT || 3306),
    user: MYSQL_USER, password: MYSQL_PASSWORD, database: 'orderdesk_demo',
    connectionLimit: 5, connectTimeout: 5000, enableKeepAlive: true,
  });
  const columns = 'SELECT number, customer, status, total_cents FROM demo_orders';
  const [rows] = await pool.execute(
    columns + (status ? ' WHERE status = ?' : '') + ' ORDER BY number LIMIT 100',
    status ? [status] : [],
  );
  if (!Array.isArray(rows)) throw new Error('Unexpected MySQL result');
  return rows;
}
