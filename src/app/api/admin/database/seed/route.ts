import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/firebase/authServer';
import { seedRealtimeDatabaseData } from '@/lib/services/seed.service';

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const body = await request.json().catch(() => ({}));
    const force = Boolean(body.force);

    const result = await seedRealtimeDatabaseData(force);

    return NextResponse.json(result);
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED_ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Unauthorized admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 });
  }
}
