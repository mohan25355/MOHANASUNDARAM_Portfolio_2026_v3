import { NextResponse } from 'next/server';
import { serverDataService } from '@/lib/services/serverDataService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const profile = await serverDataService.getProfile();
  return NextResponse.json(
    { success: true, profile },
    {
      headers: {
        'Cache-Control': 'public, max-age=60, s-maxage=300',
        'X-Content-Type-Options': 'nosniff',
      },
    }
  );
}
