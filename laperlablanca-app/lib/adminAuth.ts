import { NextRequest, NextResponse } from 'next/server';

// Authentification simple par mot de passe partagé, suffisante pour une seule
// administratrice. Si vous voulez plusieurs comptes admin avec des accès différents
// plus tard, on migrera vers Supabase Auth (aussi gratuit) sans tout casser.
export function requireAdmin(req: NextRequest) {
  const cookie = req.cookies.get('lpb_admin_session')?.value;
  if (cookie !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Non autorisée.' }, { status: 401 });
  }
  return null;
}
