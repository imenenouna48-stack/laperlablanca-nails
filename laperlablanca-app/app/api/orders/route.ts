import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { computeLoyalty, BASE_PRICES } from '@/lib/loyalty';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    fullName, phone, address, wilaya, commune,
    style, size, quantity, deliveryMethod, desiredDate, notes,
    promoCode, measurementPhotos, inspirationPhotos, reuseMeasurements
  } = body;

  if (!phone || !style || !size || !quantity) {
    return NextResponse.json({ error: 'Champs obligatoires manquants.' }, { status: 400 });
  }

  // 1. Retrouver ou créer la fiche cliente (une seule par numéro de téléphone)
  const { data: existingClient } = await supabaseAdmin
    .from('clients').select('*').eq('phone', phone).maybeSingle();

  let client = existingClient;
  if (!client) {
    const { data: created, error } = await supabaseAdmin
      .from('clients')
      .insert({ phone, full_name: fullName, address, wilaya, commune, completed_orders: 0 })
      .select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    client = created;
  } else {
    // met à jour ses coordonnées si elles ont changé
    await supabaseAdmin.from('clients')
      .update({ full_name: fullName, address, wilaya, commune })
      .eq('id', client.id);
  }

  // 2. Calculer la fidélité à partir de son historique réel en base de données
  const { upcomingOrderNumber, positionInCycle, discountPct } = computeLoyalty(client.completed_orders);

  // 3. Calculer le prix
  const unitPrice = BASE_PRICES[style] ?? 1200;
  const subtotal = unitPrice * quantity;

  let appliedDiscountPct = discountPct;
  if (promoCode) {
    const { data: promo } = await supabaseAdmin
      .from('promo_codes').select('*').eq('code', promoCode).eq('active', true).maybeSingle();
    if (promo) appliedDiscountPct = Math.max(appliedDiscountPct, promo.discount_pct);
  }
  const total = Math.round(subtotal * (1 - appliedDiscountPct / 100));

  // 4. Enregistrer la commande avec un numéro automatique (PN-0001, PN-0002...)
  const { data: order, error: orderError } = await supabaseAdmin
    .from('orders')
    .insert({
      client_id: client.id, style, size, quantity, unit_price: unitPrice,
      subtotal, discount_pct: appliedDiscountPct, total,
      loyalty_order_position: positionInCycle, delivery_method: deliveryMethod,
      desired_date: desiredDate || null, notes, promo_code: promoCode || null,
      status: 'En attente'
    })
    .select().single();
  if (orderError) return NextResponse.json({ error: orderError.message }, { status: 500 });

  await supabaseAdmin.from('order_status_history').insert({ order_id: order.id, status: 'En attente' });

  // 5. Enregistrer les photos (mesures + inspiration), sauf si la cliente réutilise ses anciennes mesures
  if (!reuseMeasurements && measurementPhotos?.length) {
    for (const url of measurementPhotos) {
      await supabaseAdmin.from('measurements').insert({ client_id: client.id, photo_url: url, label: 'mesure' });
      await supabaseAdmin.from('order_photos').insert({ order_id: order.id, photo_url: url, kind: 'mesure' });
    }
  }
  if (inspirationPhotos?.length) {
    for (const url of inspirationPhotos) {
      await supabaseAdmin.from('order_photos').insert({ order_id: order.id, photo_url: url, kind: 'inspiration' });
    }
  }

  // 6. Incrémenter le compteur de fidélité de la cliente (persiste pour la prochaine commande)
  await supabaseAdmin.from('clients')
    .update({ completed_orders: client.completed_orders + 1 })
    .eq('id', client.id);

  // 7. Notification email — gratuit jusqu'à 3000 emails/mois sur Resend
  if (process.env.RESEND_API_KEY) {
    await resend.emails.send({
      from: 'La Perla Blanca Nails <onboarding@resend.dev>',
      to: process.env.NOTIFY_EMAIL!,
      subject: `Nouvelle commande ${order.order_number} — ${fullName}`,
      text: `${fullName} (${phone})\n${style}, taille ${size}, qté ${quantity}\nTotal : ${total} DA (réduction ${appliedDiscountPct}%)\nLivraison : ${deliveryMethod} — ${wilaya}, ${commune}\nNotes : ${notes || '—'}`
    });
  }

  return NextResponse.json({
    orderNumber: order.order_number,
    total, discountPct: appliedDiscountPct, upcomingOrderNumber
  });
}
