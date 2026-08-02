import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/firebase/authServer';
import { dataService } from '@/lib/services/dataService';

export async function PUT(request: Request) {
  try {
    // 1. Strict Server Authorization Check
    await requireAdmin();

    const body = await request.json();
    const updated = await dataService.updateProfile(body);

    // 2. Revalidate affected SSR routes
    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/contact');
    revalidatePath('/llms.txt');

    return NextResponse.json({ success: true, profile: updated });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED_ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Unauthorized admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
