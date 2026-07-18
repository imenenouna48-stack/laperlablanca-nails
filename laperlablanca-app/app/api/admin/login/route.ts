import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { password } = await req.json();
  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Mot de passe incorrect.' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set('lpb_admin_session', password, {
    httpOnly: true, secure: true, sameSite: 'strict', maxAge: 60 * 60 * 24 * 7
  });
  return res;
}
