import { useState } from 'react';
import { ShieldAlert, LogOut, Sun, Moon } from 'lucide-react';
import { ALLOWED_ADMIN_EMAIL } from '../firebase';
import { FULFILLMENT_HUBS } from '../data/seed';
import { AdminUserState, ThemeMode } from '../types';
import { VerdeaLogo } from '../components/VerdeaLogo';

interface LoginScreenProps {
  selectedHub: string;
  theme: ThemeMode;
  accessDenied: boolean;
  currentUser: AdminUserState | null;
  authError: string | null;
  onHubChange: (hub: string) => void;
  onToggleTheme: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function LoginScreen({
  selectedHub,
  theme,
  accessDenied,
  currentUser,
  authError,
  onHubChange,
  onToggleTheme,
  onGoogleSignIn,
  onSignOut,
}: LoginScreenProps) {
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await onGoogleSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-gutter-lg overflow-hidden">
      {/* Ambient botanical refraction orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="ambient-orb ambient-orb-1" />
        <div className="ambient-orb ambient-orb-2" />
        <div className="ambient-orb ambient-orb-3" />
      </div>

      {/* Floating Theme Toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        className="fixed top-5 right-5 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full liquid-glass-btn-secondary text-light-on-surface font-label text-label-sm"
      >
        {theme === 'dark' ? (
          <Sun className="w-4 h-4 text-warning" aria-hidden="true" />
        ) : (
          <Moon className="w-4 h-4 text-light-primary" aria-hidden="true" />
        )}
        <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
      </button>

      <main className="relative z-10 w-full max-w-md rounded-xl liquid-glass-surface p-gutter-xl flex flex-col gap-gutter-lg">
        {/* Brand + Admin Badge */}
        <header className="flex flex-col items-center gap-gutter-sm text-center">
          <div className="flex items-center gap-gutter-sm">
            <VerdeaLogo size={36} />
            <span className="font-display text-headline-md text-light-on-surface tracking-[0.22em]">
              VERDÉA
            </span>
            <span className="px-2.5 py-0.5 rounded-full liquid-glass-subtle text-light-on-secondary-container font-label text-label-sm">
              Admin
            </span>
          </div>
          <h1 className="font-display text-display-md text-light-on-surface text-balance">
            Operations Console
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Sign in with your authorized Google account to manage orders, SKU inventory, and
            customer records.
          </p>
        </header>

        {accessDenied && currentUser ? (
          <div className="flex flex-col gap-gutter-md rounded-lg border border-light-error/30 bg-light-error-container/75 backdrop-blur-md p-gutter-md">
            <div className="flex items-start gap-gutter-sm">
              <ShieldAlert
                className="w-5 h-5 text-light-error shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-sm text-light-on-error-container">
                  Access restricted
                </h2>
                <p className="font-body text-body-sm text-light-on-error-container">
                  Signed in as <strong>{currentUser.email}</strong>. Only{' '}
                  <strong>{ALLOWED_ADMIN_EMAIL}</strong> is authorized to access the VERDÉA
                  Operations Console.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-full liquid-glass-pill-active font-label text-label-md hover:opacity-95 transition-opacity duration-state-change"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign out &amp; switch account</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Fulfillment hub
              </span>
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

            {authError && (
              <div className="rounded-md bg-light-error-container/80 backdrop-blur-md border border-light-error/25 px-gutter-md py-2.5 font-body text-body-sm text-light-on-error-container">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={handleSignIn}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-full liquid-glass-pill-active font-label text-label-lg hover:opacity-95 disabled:opacity-60 transition-opacity duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="shrink-0 bg-white rounded-full p-0.5"
              >
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            </button>

            <p className="text-center font-body text-body-sm text-light-on-surface-variant">
              Restricted to {ALLOWED_ADMIN_EMAIL}
            </p>
          </div>
        )}

        <footer className="pt-gutter-md border-t glass-divider flex items-center justify-center">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            VERDÉA Operations · Authorized staff only
          </span>
        </footer>
      </main>
    </div>
  );
}
