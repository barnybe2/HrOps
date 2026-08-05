'use client';

import { useEffect, useState } from 'react';
import { hasPermission } from '@/lib/permissions';

export default function PermissionGuard({
  children,
  permission,
}: {
  children: React.ReactNode;
  permission: string;
}) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    setAllowed(hasPermission(permission));
  }, [permission]);

  if (!allowed) return null;

  return <>{children}</>;
}