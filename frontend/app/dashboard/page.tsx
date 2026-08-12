'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUser } from '@/lib/auth';

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    const user = getUser();

    if (!user) {
      router.replace('/');
      return;
    }

    const role = user.role || user.roleCode;

    if (role === 'SUPER_ADMIN') {
      router.replace('/dashboard/admin');
      return;
    }

    if (role === 'HR_ADMIN') {
      router.replace('/dashboard/hr');
      return;
    }

    if (role === 'UESER_EMP') {
      router.replace('/dashboard/user');
      return;
    }

    // fallback route
    router.replace('/dashboard/hr');
  }, [router]);

  return null;
}