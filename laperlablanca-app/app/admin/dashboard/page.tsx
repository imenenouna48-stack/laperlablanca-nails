import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase';
import StatusSelect from './StatusSelect';

export default async function Dashboard({ searchParams }: { searchParams: { q?: string; status?: string } }) {
  const session = cookies().get('lpb_admin_session')?.value;
  if (session !== process.env.ADMIN_PASSWORD) redirect('/admin');

  let query = supabaseAdmin
    .from('orders')
    .select('id, order_number, status, style, size, quantity, total, discount_pct, created_at, clients(full_name, phone, completed_orders)')
    .order('created_at', { ascending: false });

  if (searchParams.status) query = query.eq('status', searchParams.status);

  const { data: orders } = await query;

  const filtered = searchParams.q
    ? orders?.filter(o =>
        // @ts-ignore - client jointure
        o.clients?.full_name?.toLowerCase().includes(searchParams.q!.toLowerCase()) ||
        // @ts-ignore
        o.clients?.phone?.includes(searchParams.q!)
      )
    : orders;

  const { count: totalClients } = await supabaseAdmin
    .from('clients').select('*', { count: 'exact', head: true }).gte('completed_orders', 3);

  return (
    <div style={{ fontFamily: 'sans-serif', padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontSize: 22, marginBottom: 20 }}>Commandes</h1>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <div style={{ background: '#f1efe8', borderRadius: 8, padding: '10px 16px' }}>
          <div style={{ fontSize: 12, color: '#6b5a44' }}>Commandes totales</div>
          <div style={{ fontSize: 20, fontWeight: 500 }}>{orders?.length ?? 0}</div>
        </div>
        <div style={{ background: '#f1efe8', borderRadius: 8, padding: '10px 16px' }}>
          <div style={{ fontSize: 12, color: '#6b5a44' }}>Clientes fidèles (3+)</div>
          <div style={{ fontSize: 20, fontWeight: 500 }}>{totalClients ?? 0}</div>
        </div>
      </div>

      <form style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input name="q" placeholder="Nom ou téléphone" defaultValue={searchParams.q} style={{ flex: 1, padding: 8 }} />
        <select name="status" defaultValue={searchParams.status || ''} style={{ padding: 8 }}>
          <option value="">Tous les statuts</option>
          <option>En attente</option>
          <option>En fabrication</option>
          <option>Expédiée</option>
          <option>Livrée</option>
          <option>Terminée</option>
        </select>
        <button type="submit">Filtrer</button>
      </form>

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '1px solid #dfceb2', color: '#6b5a44' }}>
            <th style={{ padding: 8 }}>N°</th>
            <th style={{ padding: 8 }}>Cliente</th>
            <th style={{ padding: 8 }}>Finition</th>
            <th style={{ padding: 8 }}>Total</th>
            <th style={{ padding: 8 }}>Fidélité</th>
            <th style={{ padding: 8 }}>Statut</th>
          </tr>
        </thead>
        <tbody>
          {filtered?.map((o: any) => (
            <tr key={o.id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: 8, fontWeight: 500 }}>{o.order_number}</td>
              <td style={{ padding: 8 }}>{o.clients?.full_name}<br /><span style={{ color: '#999' }}>{o.clients?.phone}</span></td>
              <td style={{ padding: 8 }}>{o.style} · {o.size} · x{o.quantity}</td>
              <td style={{ padding: 8 }}>{o.total.toLocaleString('fr-FR')} DA</td>
              <td style={{ padding: 8 }}>{o.discount_pct > 0 ? `-${o.discount_pct}%` : '—'}</td>
              <td style={{ padding: 8 }}><StatusSelect orderId={o.id} currentStatus={o.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
