import { createClient } from '@supabase/supabase-js';
import { readMongo, readMysql } from './database-adapters';
import fixtures from '../fixtures/orders.json';

export const statuses = ['new', 'confirmed', 'shipped', 'completed', 'cancelled'] as const;
export type Status = typeof statuses[number];
export type Order = { number: string; customer: string; status: Status; total_cents: number };
export type Backend = 'fixture' | 'supabase' | 'mongodb' | 'mysql';

export function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && statuses.some((status) => status === value);
}

export function parseStatus(value: unknown): Status | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (!isStatus(value)) throw new RangeError('Invalid order status');
  return value;
}

function validateOrder(value: unknown): Order {
  if (!value || typeof value !== 'object') throw new Error('Invalid order record');
  const row = value as Record<string, unknown>;
  if (typeof row.number !== 'string' || typeof row.customer !== 'string' ||
      !isStatus(row.status) || typeof row.total_cents !== 'number' ||
      !Number.isSafeInteger(row.total_cents) || row.total_cents < 0) {
    throw new Error('Invalid order record');
  }
  return { number: row.number, customer: row.customer, status: row.status, total_cents: row.total_cents };
}

export function getBackend(): Backend {
  const backend = process.env.ORDERDESK_BACKEND || 'fixture';
  if (backend !== 'fixture' && backend !== 'supabase' && backend !== 'mongodb' && backend !== 'mysql') throw new Error('Invalid backend configuration');
  return backend;
}

export async function listOrders(status?: Status): Promise<{ backend: Backend; orders: Order[] }> {
  const backend = getBackend();
  if (backend === 'fixture') {
    const orders = fixtures.map(validateOrder).filter((row) => !status || row.status === status);
    return { backend, orders };
  }

  if (backend === 'mongodb' || backend === 'mysql') {
    const data = backend === 'mongodb' ? await readMongo(status) : await readMysql(status);
    return { backend, orders: data.map(validateOrder) };
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Supabase configuration missing');
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  let query = client.from('demo_orders').select('number,customer,status,total_cents').order('number').limit(100);
  if (status) query = query.eq('status', status);
  const { data, error } = await query;
  if (error || !data) throw new Error('Supabase query failed');
  return { backend, orders: data.map(validateOrder) };
}
