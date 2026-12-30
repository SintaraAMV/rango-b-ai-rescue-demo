import { listOrders, parseStatus, statuses } from '@/lib/orders';

export const dynamic = 'force-dynamic';
const format = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string | string[] }> }) {
  const params = await searchParams;
  try {
    const status = parseStatus(params.status);
    const { backend, orders } = await listOrders(status);
    return (
      <main>
        <header><p className="eyebrow">DEMO · DATOS SINTÉTICOS</p><h1>OrderDesk</h1><p>Gestión de pedidos — Next.js / TypeScript</p></header>
        <section className="panel">
          <div className="summary"><div><span>Pedidos visibles</span><strong>{orders.length}</strong></div><div><span>Total</span><strong>{format.format(orders.reduce((sum, o) => sum + o.total_cents, 0) / 100)}</strong></div><div><span>Origen</span><strong>{backend}</strong></div></div>
          <form action="/" method="get"><label htmlFor="status">Estado</label><select id="status" name="status" defaultValue={status || ''}><option value="">Todos</option>{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select><button type="submit">Filtrar</button></form>
          <div className="table-wrap"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Estado</th><th>Total</th></tr></thead><tbody>{orders.map(o => <tr key={o.number}><td>{o.number}</td><td>{o.customer}</td><td>{o.status}</td><td>{format.format(o.total_cents / 100)}</td></tr>)}</tbody></table></div>
          {orders.length === 0 && <p>No hay pedidos.</p>}
        </section>
        <footer>Demostración técnica de solo lectura. No contiene datos reales.</footer>
      </main>
    );
  } catch (error) {
    return <main><h1>OrderDesk</h1><p role="alert">{error instanceof RangeError ? 'Estado inválido.' : 'Los datos no están disponibles.'}</p><a href="/">Volver al tablero</a></main>;
  }
}
