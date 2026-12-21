import {
  BadgeCheck,
  Building2,
  LogOut,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { FULFILLMENT_HUBS } from '../data/seed';
import { AdminUserState, ThemeMode } from '../types';
import { getInitials } from '../utils/format';

interface ProfileScreenProps {
  adminUser: AdminUserState;
  selectedHub: string;
  theme: ThemeMode;
  ordersCount: number;
  pendingOrdersCount: number;
  customersCount: number;
  productsCount: number;
  onHubChange: (hub: string) => void;
  onThemeChange: (mode: ThemeMode) => void;
  onSignOut: () => Promise<void>;
}

export function ProfileScreen({
  adminUser,
  selectedHub,
  theme,
  ordersCount,
  pendingOrdersCount,
  customersCount,
  productsCount,
  onHubChange,
  onThemeChange,
  onSignOut,
}: ProfileScreenProps) {
  const initials = getInitials(adminUser.displayName || adminUser.email);

  return (
    <main className="flex-1 min-w-0 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Profile &amp; Preferences
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
              <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Verified Admin</span>
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Manage your administrator account, default fulfillment hub, and workspace theme.
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded-full liquid-glass-btn-secondary text-light-on-surface font-label text-label-lg whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
        {/* Left: Account Identity & Live Workspace Summary */}
        <div className="xl:col-span-7 flex flex-col gap-gutter-lg">
          <section className="rounded-xl liquid-glass-surface p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center gap-gutter-lg">
              {adminUser.photoURL ? (
                <img
                  src={adminUser.photoURL}
                  alt={adminUser.displayName}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-full object-cover border-2 glass-divider shadow-md shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-full liquid-glass-pill-active flex items-center justify-center font-headline text-headline-md shrink-0">
                  {initials}
                </div>
              )}

              <div className="flex flex-col gap-1 min-w-0">
                <h2 className="font-headline text-headline-md text-light-on-surface truncate">
                  {adminUser.displayName || 'VERDÉA Administrator'}
                </h2>
                <div className="inline-flex items-center gap-1.5 font-body text-body-md text-light-on-surface-variant break-all">
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{adminUser.email}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 font-label text-label-sm text-success mt-1">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Primary Administrator · Full Firestore Access</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md pt-gutter-lg border-t glass-divider">
              <div className="rounded-lg liquid-glass-subtle p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Orders
                </span>
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  {ordersCount}
                </span>
              </div>
              <div className="rounded-lg liquid-glass-subtle p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Pending
                </span>
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  {pendingOrdersCount}
                </span>
              </div>
              <div className="rounded-lg liquid-glass-subtle p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Customers
                </span>
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  {customersCount}
                </span>
              </div>
              <div className="rounded-lg liquid-glass-subtle p-gutter-md flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Products
                </span>
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  {productsCount}
                </span>
              </div>
            </div>
          </section>

          {/* Fulfillment Hub Settings */}
          <section className="rounded-xl liquid-glass-card p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <Building2 className="w-5 h-5 text-light-primary" aria-hidden="true" />
              <div className="flex flex-col">
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Default Fulfillment Hub
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Used on generated packing slips and dispatch documentation.
                </p>
              </div>
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="sr-only">Select default fulfillment hub</span>
              <select
                value={selectedHub}
                onChange={(e) => onHubChange(e.target.value)}
                className="w-full rounded-md liquid-glass-input px-gutter-md py-2.5 font-body text-body-md text-light-on-surface"
              >
                {FULFILLMENT_HUBS.map((hubOption) => (
                  <option key={hubOption} value={hubOption}>
                    {hubOption}
                  </option>
                ))}
              </select>
            </label>
          </section>
        </div>

        {/* Right: Appearance (Light / Dark Liquid Glass) */}
        <div className="xl:col-span-5 flex flex-col gap-gutter-lg">
          <section className="rounded-xl liquid-glass-card p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Appearance
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Switch between luminous botanical daylight glass and deep obsidian forest glass.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <button
                type="button"
                aria-pressed={theme === 'light'}
                onClick={() => onThemeChange('light')}
                className={`rounded-xl p-gutter-md flex flex-col items-start gap-gutter-sm text-left transition-all duration-state-change ${
                  theme === 'light'
                    ? 'liquid-glass-pill-active'
                    : 'liquid-glass-btn-secondary text-light-on-surface'
                }`}
              >
                <div className="w-full flex items-center justify-between">
                  <Sun className="w-5 h-5" aria-hidden="true" />
                  <span className="font-label text-label-sm">
                    {theme === 'light' ? 'Active' : 'Select'}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-sm">Light Glass</span>
                  <span className="font-body text-body-sm opacity-80">
                    Frosted alabaster &amp; sage
                  </span>
                </div>
              </button>

              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() => onThemeChange('dark')}
                className={`rounded-xl p-gutter-md flex flex-col items-start gap-gutter-sm text-left transition-all duration-state-change ${
                  theme === 'dark'
                    ? 'liquid-glass-pill-active'
                    : 'liquid-glass-btn-secondary text-light-on-surface'
                }`}
              >
                <div className="w-full flex items-center justify-between">
                  <Moon className="w-5 h-5" aria-hidden="true" />
                  <span className="font-label text-label-sm">
                    {theme === 'dark' ? 'Active' : 'Select'}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-sm">Dark Glass</span>
                  <span className="font-body text-body-sm opacity-80">
                    Obsidian botanical emerald
                  </span>
                </div>
              </button>
            </div>
          </section>

          <section className="rounded-xl liquid-glass-card p-gutter-lg flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Security &amp; Session
            </h2>
            <div className="flex flex-col gap-2 pt-gutter-xs glass-row-divide">
              <div className="flex items-center justify-between gap-gutter-sm py-2 first:pt-0">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Auth provider
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  Google Sign-In
                </span>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm py-2">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Access policy
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  Single verified admin
                </span>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm py-2 last:pb-0">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Email verified
                </span>
                <span className="font-label text-label-sm text-success">
                  {adminUser.emailVerified ? 'Verified' : 'Pending'}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
