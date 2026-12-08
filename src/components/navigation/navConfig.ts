import {
  BrainCircuit,
  ClipboardList,
  LayoutDashboard,
  LogIn,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import type { NavItem, UserRole } from '@/types';
import { APP_ROUTES } from '@/utils';

export const NAVIGATION_ITEMS: NavItem[] = [
  {
    id: 'student-dashboard',
    label: 'Student Dashboard',
    path: APP_ROUTES.STUDENT_DASHBOARD,
    icon: LayoutDashboard,
    section: 'student',
    allowedRoles: ['student', 'staff', 'admin'],
  },
  {
    id: 'report-issue',
    label: 'Report Issue',
    path: APP_ROUTES.REPORT_ISSUE,
    icon: PlusCircle,
    section: 'student',
    allowedRoles: ['student', 'staff', 'admin'],
  },
  {
    id: 'my-complaints',
    label: 'My Complaints',
    path: APP_ROUTES.MY_COMPLAINTS,
    icon: ClipboardList,
    section: 'student',
    allowedRoles: ['student', 'staff', 'admin'],
  },
  {
    id: 'admin-dashboard',
    label: 'Admin Dashboard',
    path: APP_ROUTES.ADMIN_DASHBOARD,
    icon: ShieldCheck,
    section: 'operations',
    allowedRoles: ['staff', 'admin'],
  },
  {
    id: 'campus-intelligence',
    label: 'Campus Intelligence',
    path: APP_ROUTES.CAMPUS_INTELLIGENCE,
    icon: BrainCircuit,
    section: 'operations',
    badge: 'AI',
    allowedRoles: ['staff', 'admin'],
  },
  {
    id: 'login',
    label: 'Login & Access',
    path: APP_ROUTES.LOGIN,
    icon: LogIn,
    section: 'account',
  },
];

export function getVisibleNavItems(
  role: UserRole | null | undefined,
  isAuthenticated: boolean,
  isConfigured = true,
): NavItem[] {
  if (!isConfigured) {
    return NAVIGATION_ITEMS;
  }

  return NAVIGATION_ITEMS.filter((item) => {
    if (item.id === 'login') {
      return !isAuthenticated;
    }
    if (!isAuthenticated || !role) {
      return false;
    }
    if (!item.allowedRoles) return true;
    return item.allowedRoles.includes(role);
  });
}
