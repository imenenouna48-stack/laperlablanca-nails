import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin } from '@/lib/adminAuth';

export async function POST(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  const { orderId, status } = await req.json();
  const validStatuses = ['En attente', 'En fabrication', 'Expédiée', 'Livrée', 'Terminée'];
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: 'Statut invalide.' }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from('orders').update({ status }).eq('id', orderId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await supabaseAdmin.from('order_status_history').insert({ order_id: orderId, status });

  return NextResponse.json({ ok: true });
}
