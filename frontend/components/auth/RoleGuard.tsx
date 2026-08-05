'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUser } from '@/lib/auth';

export default function RoleGuard({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles: string[];
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const user = getUser();

    if (!user) {
      router.replace('/');
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      router.replace('/dashboard');
    }
  }, [router, allowedRoles]);

  if (!mounted) return null;

  return <>{children}</>;
}