import { NextResponse } from 'next/server';
import { listOrders, parseStatus } from '@/lib/orders';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  let status;
  try {
    if (query.getAll('status').length > 1) throw new RangeError('Repeated status');
    status = parseStatus(query.get('status'));
  } catch {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }
  try {
    const result = await listOrders(status);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Order data unavailable' }, { status: 503 });
  }
}
