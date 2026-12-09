import { NextResponse } from 'next/server';

import { getUserRole, requireUser } from '@/lib/auth-server';

export const runtime = 'edge';

export async function GET(request: Request) {
  const session = await requireUser(request as Parameters<typeof requireUser>[0]);
  if (!session) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const role = await getUserRole(session.username);
  if (!role) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  return NextResponse.json(
    { username: session.username, role },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
