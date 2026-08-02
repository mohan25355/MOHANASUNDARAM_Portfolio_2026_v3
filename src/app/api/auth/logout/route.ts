import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE } from '@/lib/firebase/authServer';

export async function POST() {
  const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
  response.cookies.set(ADMIN_SESSION_COOKIE, '', {
    maxAge: 0,
    path: '/',
  });
  return response;
}
