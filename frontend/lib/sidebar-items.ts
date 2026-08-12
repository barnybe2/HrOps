// src/config/sidebar.ts

import {
  LayoutDashboard,
  ClipboardList,
  Building2,
  Users,
  User,
  Shield,
  User2Icon,
  LucideDock,
  Dock,
  Toolbox,
  ToolCaseIcon,
  UserCircle,
  PackageOpen,
  PackageCheckIcon,
  Bell,
  ListChecks,
} from 'lucide-react';

export const sidebarSections = [
  {
    section: 'ADMIN',
    items: [
      {
        title: 'Health Dashboard',
        href: '/dashboard/admin',
        icon: LayoutDashboard,
        permission: 'HEALTH_DASHBOARD_VIEW',
      },
      {
        title: 'User Mangements',
        href: '/dashboard/admin/users',
        icon: User,
        permission: 'VIEW_USERS',
      },
      {
        title: 'Security Management',
        href: '/dashboard/admin/security',
        icon: Shield,
        permission: 'VIEW_ROLES',
      },
      {
        title: 'Audit Logs',
        href: '/dashboard/admin/audit-logs',
        icon: ClipboardList,
        permission: 'VIEW_AUDIT',
      },
    ],
  },
  {
    section: 'HR',
    items: [
      {
        title: 'Organization Management',
        href: '/dashboard/hr/',
        icon: Building2,
        permission: 'VIEW_ORGANIZATIONS',
      },
      {
        title: 'Employee Management',
        href: '/dashboard/hr/employees',
        icon: Users,
        permission: 'VIEW_EMPLOYEE',
      },
      {
        title: 'HR Management',
        href: '/dashboard/hr/hr-management',
        icon: User2Icon,
        permission: 'VIEW_COMPENSATION',
      },
      {
        title: 'Document Management',
        href: '/dashboard/hr/documents',
        icon: LucideDock,
        permission: 'VIEW_DOCUMENTS',
      },
      {
        title: 'Service managment',
        href: '/dashboard/hr/service-management',
        icon: Toolbox,
        permission: 'MANAGE_SERVICE_TYPES',
      },
      {
        title: 'Onborading management',
        href: '/dashboard/hr/onboarding-management',
        icon: PackageOpen,
        permission: 'VIEW_ONBOARDING',
      },
      {
        title: 'Onborading',
        href: '/dashboard/hr/onboarding',
        icon: PackageCheckIcon,
        permission: 'VIEW_ONBOARDING',
      },
    ],
  },
  {
    section: 'User',
    items: [
      {
        title: 'Profile',
        href: '/dashboard/user/',
        icon: UserCircle,
        permission: '',
      },
      {
        title: 'Documents to Upload',
        href: '/dashboard/user/documents/',
        icon: Dock,
        permission: 'VIEW_OWN_DOCUMENTS',
      },
      {
        title: 'Request Service',
        href: '/dashboard/user/services',
        icon: ToolCaseIcon,
        permission: 'REQUEST_SERVICES',
      },
      {
        title: 'Onboarding Archives',
        href: '/dashboard/user/onboarding-archives',
        icon: ListChecks,
        permission: '',
      },
    ],
  },
  {
    section: 'Notification',
    items: [
      {
        title: 'Notifications ',
        href: '/dashboard/notification-center/',
        icon: Bell,
        permission: '',
      },
    ],
  },
];