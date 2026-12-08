import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks';
import { MobileNavDrawer, Sidebar, TopNav } from '../navigation';

export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isConfigured } = useAuth();

  return (
    <div className="flex min-h-dvh bg-[#060c1a] text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        isSupabaseConfigured={isConfigured}
      />

      <MobileNavDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col bg-navy-grid">
        <TopNav
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
