import React from 'react';
import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { verifyAdminSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Admin CMS — MOHANASUNDARAM B',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifyAdminSession();

  if (!session) {
    redirect('/admin/login');
  }

  return <>{children}</>;
}
