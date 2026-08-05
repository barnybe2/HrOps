'use client';

import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import UserTable from '@/components/users/UserTable';



export default function UsersPage() {
  return (
    <RoleGuard allowedRoles={['SUPER_ADMIN']}>
      <PermissionGuard permission="VIEW_USERS">
        <UserTable />
      </PermissionGuard>
    </RoleGuard>
  );
}