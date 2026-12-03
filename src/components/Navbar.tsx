import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AuthUser } from '../shared/civic';
import { BrandEmblem } from './CivicBadges';

export type AppRoute =
  | 'home'
  | 'report'
  | 'track'
  | 'login'
  | 'register'
  | 'admin-login'
  | 'citizen-dashboard'
  | 'admin-dashboard';

interface NavbarProps {
  currentRoute: AppRoute;
  authUser: AuthUser | null;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onLogout: () => void;
}

export function Navbar({ currentRoute, authUser, onNavigate, onLogout }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (route: AppRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 py-1 border-b-2 ${
      active
        ? 'text-emerald-700 border-emerald-700'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark (single line, no descriptor tags) */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 rounded-md"
        >
          <BrandEmblem className="w-8 h-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Rural Civic Connect
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary Navigation">
          <button
            type="button"
            onClick={() => handleLink('home')}
            className={navLinkClass(currentRoute === 'home')}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLink('report')}
            className={navLinkClass(currentRoute === 'report')}
          >
            Report a Problem
          </button>
          <button
            type="button"
            onClick={() => handleLink('track')}
            className={navLinkClass(currentRoute === 'track')}
          >
            Track Complaint
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'about-us')}
            className={navLinkClass(false)}
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'contact-us')}
            className={navLinkClass(false)}
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {authUser ? (
            <div className="hidden lg:flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  handleLink(authUser.role === 'admin' ? 'admin-dashboard' : 'citizen-dashboard')
                }
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150"
              >
                {authUser.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 px-2 py-1"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleLink('login')}
              className="hidden lg:inline-flex px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150"
            >
              Login
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleLink('home')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLink('report')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Report a Problem
          </button>
          <button
            type="button"
            onClick={() => handleLink('track')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Track Complaint
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'about-us')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'contact-us')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Contact
          </button>
          <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
            {authUser ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    handleLink(authUser.role === 'admin' ? 'admin-dashboard' : 'citizen-dashboard')
                  }
                  className="w-full px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium"
                >
                  {authUser.role === 'admin' ? 'Open Admin Dashboard' : 'Open Citizen Dashboard'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleLink('login')}
                  className="w-full px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium"
                >
                  Citizen Login
                </button>
                <button
                  type="button"
                  onClick={() => handleLink('admin-login')}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium"
                >
                  Admin Portal Login
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
