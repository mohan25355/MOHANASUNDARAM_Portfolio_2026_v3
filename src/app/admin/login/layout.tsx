import React from 'react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin Sign In — MOHANASUNDARAM B',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
