import type { AppRoute } from './Navbar';
import { BrandEmblem } from './CivicBadges';

interface FooterProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-800">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandEmblem className="w-8 h-8" />
              <span className="font-display text-lg font-bold text-white">
                Rural Civic Connect
              </span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Community Civic Problem Reporting System in Rural Areas. Empowering village residents
              and local Gram Panchayat authorities to resolve public infrastructure issues together.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-white">Citizen Services</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('report')}
                  className="hover:text-white transition-colors"
                >
                  Report a Problem
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-white transition-colors"
                >
                  Track Complaint
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="hover:text-white transition-colors"
                >
                  Citizen Registration
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-white">Authority Portals & Helpdesk</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Citizen Login
                </button>
                <span className="mx-2 text-slate-600">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-login')}
                  className="text-sky-300 hover:text-sky-200 transition-colors"
                >
                  Admin Portal Login
                </button>
              </li>
              <li>Helpline: 1800-202-4490 (Mon–Sat, 9 AM – 6 PM)</li>
              <li>Email: helpdesk@ruralcivicconnect.org</li>
              <li>District Panchayat Facilitation Desk, Block Office Wing B</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Rural Civic Connect · Community Civic Problem Reporting System.</p>
          <p>Designed for accessible rural governance and transparent issue resolution.</p>
        </div>
      </div>
    </footer>
  );
}
