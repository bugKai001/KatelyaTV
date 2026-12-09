import { NextResponse } from 'next/server';

import { clearSessionCookie } from '@/lib/auth';

export const runtime = 'edge';

export async function POST() {
  const response = NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
  clearSessionCookie(response);
  return response;
}
