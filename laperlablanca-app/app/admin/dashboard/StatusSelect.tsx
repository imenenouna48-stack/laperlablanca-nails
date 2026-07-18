'use client';
import { useState } from 'react';

const STATUSES = ['En attente', 'En fabrication', 'Expédiée', 'Livrée', 'Terminée'];

export default function StatusSelect({ orderId, currentStatus }: { orderId: string; currentStatus: string }) {
  const [status, setStatus] = useState(currentStatus);
  const [saving, setSaving] = useState(false);

  async function updateStatus(newStatus: string) {
    setSaving(true);
    setStatus(newStatus);
    await fetch('/api/orders/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status: newStatus })
    });
    setSaving(false);
  }

  return (
    <select value={status} disabled={saving} onChange={e => updateStatus(e.target.value)} style={{ padding: 4 }}>
      {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}
