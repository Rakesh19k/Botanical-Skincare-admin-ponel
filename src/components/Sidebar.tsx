import {
  LayoutDashboard,
  ReceiptText,
  Package,
  Users,
  UserCircle2,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { AdminUserState, DashboardTab, RouteView, ThemeMode } from '../types';
import { getInitials } from '../utils/format';
import { VerdeaLogo } from './VerdeaLogo';

interface SidebarProps {
  activeView: RouteView;
  activeTab: DashboardTab;
  theme: ThemeMode;
  pendingOrdersCount: number;
  lowStockCount: number;
  adminUser: AdminUserState;
  onNavigate: (view: RouteView, options?: { tab?: DashboardTab; orderId?: string }) => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
}

export function Sidebar({
  activeView,
  activeTab,
  theme,
  pendingOrdersCount,
  lowStockCount,
  adminUser,
  onNavigate,
  onToggleTheme,
  onSignOut,
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isOverviewActive = activeView === 'dashboard' && activeTab === 'orders';
  const isInventoryActive = activeView === 'dashboard' && activeTab === 'inventory';
  const isOrdersActive = activeView === 'orders' || activeView === 'order-detail';
  const isCustomersActive = activeView === 'customers';
  const isProfileActive = activeView === 'profile';

  const handleNav = (view: RouteView, options?: { tab?: DashboardTab; orderId?: string }) => {
    setMobileOpen(false);
    onNavigate(view, options);
  };

  const initials = getInitials(adminUser.displayName || adminUser.email);

  const navContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col gap-gutter-xl">
        {/* Brand Row */}
        <div className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => handleNav('dashboard', { tab: 'orders' })}
            className="flex items-center gap-gutter-sm text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
          >
            <VerdeaLogo size={30} />
            <span className="font-display text-headline-sm text-light-on-surface tracking-[0.22em]">
              VERDÉA
            </span>
          </button>
          <span className="px-2 py-0.5 rounded-full liquid-glass-subtle text-light-on-secondary-container font-label text-label-sm">
            Admin
          </span>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Admin navigation" className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => handleNav('dashboard', { tab: 'orders' })}
            className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md font-label text-label-lg transition-all duration-state-change whitespace-nowrap ${
              isOverviewActive
                ? 'liquid-glass-pill-active'
                : 'text-light-on-surface-variant glass-nav-hover hover:text-light-on-surface'
            }`}
          >
            <LayoutDashboard className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('orders')}
            className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-2.5 rounded-md font-label text-label-lg transition-all duration-state-change whitespace-nowrap ${
              isOrdersActive
                ? 'liquid-glass-pill-active'
                : 'text-light-on-surface-variant glass-nav-hover hover:text-light-on-surface'
            }`}
          >
            <span className="flex items-center gap-gutter-sm">
              <ReceiptText className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              <span>Orders</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-label text-label-sm tabular-nums ${
                isOrdersActive
                  ? 'bg-white/20 text-current'
                  : 'liquid-glass-subtle text-light-on-surface'
              }`}
            >
              {pendingOrdersCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('dashboard', { tab: 'inventory' })}
            className={`w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-2.5 rounded-md font-label text-label-lg transition-all duration-state-change whitespace-nowrap ${
              isInventoryActive
                ? 'liquid-glass-pill-active'
                : 'text-light-on-surface-variant glass-nav-hover hover:text-light-on-surface'
            }`}
          >
            <span className="flex items-center gap-gutter-sm">
              <Package className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              <span>Inventory</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-label text-label-sm tabular-nums ${
                lowStockCount > 0
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-success-container text-on-success-container'
              }`}
            >
              {lowStockCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('customers')}
            className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md font-label text-label-lg transition-all duration-state-change whitespace-nowrap ${
              isCustomersActive
                ? 'liquid-glass-pill-active'
                : 'text-light-on-surface-variant glass-nav-hover hover:text-light-on-surface'
            }`}
          >
            <Users className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span>Customers</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('profile')}
            className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md font-label text-label-lg transition-all duration-state-change whitespace-nowrap ${
              isProfileActive
                ? 'liquid-glass-pill-active'
                : 'text-light-on-surface-variant glass-nav-hover hover:text-light-on-surface'
            }`}
          >
            <UserCircle2 className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span>Profile</span>
          </button>
        </nav>
      </div>

      {/* Footer Theme Switch & Admin Profile */}
      <div className="flex flex-col gap-gutter-sm">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-2 rounded-full liquid-glass-btn-secondary text-light-on-surface font-label text-label-sm whitespace-nowrap"
        >
          <span className="inline-flex items-center gap-2">
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-light-primary" aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
          </span>
          <span className="text-[11px] text-light-on-surface-variant capitalize">
            {theme}
          </span>
        </button>

        <div className="pt-gutter-sm border-t glass-divider flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className="flex items-center gap-gutter-sm min-w-0 text-left rounded-md p-1 -m-1 glass-nav-hover transition-colors flex-1"
          >
            {adminUser.photoURL ? (
              <img
                src={adminUser.photoURL}
                alt={adminUser.displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border glass-divider shadow-sm shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full liquid-glass-pill-active flex items-center justify-center font-label text-label-md shrink-0">
                {initials}
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <span className="font-title text-title-sm text-light-on-surface truncate">
                {adminUser.displayName || 'Administrator'}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                {adminUser.email}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSignOut();
            }}
            title="Sign out"
            aria-label="Sign out of Operations Console"
            className="p-2 rounded-md text-light-on-surface-variant hover:text-light-on-surface glass-nav-hover transition-colors duration-state-change shrink-0"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Glass Header Bar */}
      <div className="lg:hidden no-print sticky top-0 z-30 flex items-center justify-between px-gutter-md py-3 liquid-glass-surface rounded-b-lg">
        <button
          type="button"
          onClick={() => handleNav('dashboard', { tab: 'orders' })}
          className="flex items-center gap-gutter-sm"
        >
          <VerdeaLogo size={24} />
          <span className="font-display text-headline-sm text-light-on-surface tracking-[0.22em]">
            VERDÉA
          </span>
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="p-2 rounded-md text-light-on-surface glass-nav-hover"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-light-primary" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-md text-light-on-surface glass-nav-hover"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile Glass Drawer Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex p-2">
          <div
            className="fixed inset-0 glass-modal-backdrop backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full liquid-glass-surface rounded-xl p-gutter-lg flex flex-col">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="self-end mb-gutter-sm p-1.5 rounded-md text-light-on-surface-variant glass-nav-hover"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex-1 min-h-0">{navContent}</div>
          </aside>
        </div>
      )}

      {/* Desktop Floating Liquid Glass Sidebar */}
      <div className="hidden lg:block no-print shrink-0 p-gutter-md pr-0 h-screen sticky top-0 z-20">
        <aside className="w-64 h-full rounded-xl liquid-glass-surface p-gutter-lg flex flex-col">
          {navContent}
        </aside>
      </div>
    </>
  );
}
