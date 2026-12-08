import type { LucideIcon } from 'lucide-react';
import type { UserRole } from './auth.types';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  section: 'student' | 'operations' | 'account';
  allowedRoles?: UserRole[];
  badge?: string;
}

export interface RouteMeta {
  title: string;
  subtitle: string;
  path: string;
}
