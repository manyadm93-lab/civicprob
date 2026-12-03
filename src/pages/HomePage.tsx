import { ArrowRight, CheckCircle2, Mail, MapPin, Phone, Search, Shield } from 'lucide-react';
import { motion } from 'motion/react';
import type { PublicStatsResponse } from '../lib/api';
import { CATEGORY_DEPARTMENT_MAP, PROBLEM_CATEGORIES, type ProblemCategory } from '../shared/civic';
import { CategoryIcon } from '../components/CivicBadges';
import type { AppRoute } from '../components/Navbar';

interface HomePageProps {
  stats: PublicStatsResponse | null;
  loadingStats: boolean;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onSelectCategoryReport: (category: ProblemCategory) => void;
  onQuickTrack: (complaintId: string) => void;
}

export function HomePage({
  stats,
  loadingStats,
  onNavigate,
  onSelectCategoryReport,
  onQuickTrack,
}: HomePageProps) {
  const kpiItems = [
    {
      label: 'Total Complaints',
      value: stats?.total ?? 0,
      detail: 'All registered village reports',
      accent: 'text-slate-900',
    },
    {
      label: 'Pending Complaints',
      value: stats?.pending ?? 0,
      detail: 'Reported or awaiting review',
      accent: 'text-amber-700',
    },
    {
      label: 'In Progress',
      value: stats?.inProgress ?? 0,
      detail: 'Assigned teams working on site',
      accent: 'text-sky-700',
    },
    {
      label: 'Resolved Complaints',
      value: stats?.resolved ?? 0,
      detail: 'Completed and verified',
      accent: 'text-emerald-700',
    },
  ];

  const showcaseCards = [
    {
      category: 'Damaged Roads' as ProblemCategory,
      title: 'Village Roads & Culverts',
      description:
        'Report potholes, broken bridge approaches, and eroded link roads for prompt Public Works repair.',
      image: '/src/assets/images/civic_road_repair_1796305564158.jpg',
      alt: 'Freshly paved rural village road with concrete drainage channel',
    },
    {
      category: 'Street Light Problems' as ProblemCategory,
      title: 'Solar & Street Lighting',
      description:
        'Log dark lanes, faulty solar batteries, or broken lamp poles to keep evening pathways safe.',
      image: '/src/assets/images/civic_solar_light_1796305563547.jpg',
      alt: 'Solar LED street light illuminating a village lane at dusk',
    },
    {
      category: 'Water Supply Problems' as ProblemCategory,
      title: 'Clean Drinking Water',
      description:
        'Flag leaking public taps, damaged handpumps, or low supply pressure at community water stands.',
      image: '/src/assets/images/civic_water_supply_1796305564774.jpg',
      alt: 'Rural community drinking water tank and public taps',
    },
  ];

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-sky-50/80 via-white to-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center space-y-6"
            >
              <p className="text-sm font-medium text-emerald-800">
                Gram Panchayat &amp; Block Public Service Portal
              </p>

              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)', textWrap: 'balance' }}
              >
                Your Village, Your Voice, Your Responsibility.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Report civic problems and help build a cleaner, safer, and better-managed rural
                community. Connect directly with local Panchayat and district departments with photo
                evidence and transparent status tracking.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('report')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm sm:text-base transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <span>Report a Problem</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-semibold text-sm sm:text-base transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Track Complaint</span>
                </button>
              </div>

              {stats?.sampleIds && stats.sampleIds.length > 0 && (
                <div className="pt-2 text-xs text-slate-500 flex flex-wrap items-center gap-2">
                  <span>Sample IDs to track:</span>
                  {stats.sampleIds.slice(0, 3).map((item, idx) => (
                    <span key={item.complaintId} className="inline-flex items-center gap-2">
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <button
                        type="button"
                        onClick={() => onQuickTrack(item.complaintId)}
                        className="font-mono text-sky-700 hover:text-sky-900 underline underline-offset-2"
                      >
                        {item.complaintId}
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6"
            >
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-gradient-to-br from-emerald-50 to-sky-100">
                <img
                  src="/src/assets/images/hero_rural_village_1796305563521.jpg"
                  alt="Rural village main road with solar street lights and Panchayat community center"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent p-5">
                  <p className="text-xs text-sky-200 font-medium">
                    Direct Citizen-to-Panchayat Action
                  </p>
                  <p className="text-sm sm:text-base font-semibold text-white mt-0.5">
                    Every report receives a unique tracking ID and department assignment
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Full-width 4-column Live KPI Strip below hero split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiItems.map((item) => (
              <div
                key={item.label}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
              >
                <span className="text-sm font-medium text-slate-600">{item.label}</span>
                <span
                  className={`mt-2 font-display text-3xl sm:text-4xl font-bold tabular-nums ${item.accent}`}
                >
                  {loadingStats ? '—' : item.value}
                </span>
                <span className="mt-1.5 text-xs text-slate-500">{item.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works - 3 Steps */}
      <section className="py-16 bg-slate-50 border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-emerald-700">Simple Three-Step Process</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How It Works
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Designed for every villager to use easily from a mobile phone or community kiosk.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <p className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                01. Step One
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">Report a Problem</h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Choose the civic issue category, write a brief description, attach a clear photo of
                the spot, and share your village address or GPS location.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <p className="font-mono text-sm font-semibold text-sky-700 tabular-nums">
                02. Step Two
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Authorities Take Action
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Your complaint receives an automatic tracking ID and is routed to the responsible
                department—such as Public Works, Water Supply, or Electricity.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <p className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                03. Step Three
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Track the Resolution
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Follow live progress from Reported to Under Review, In Progress, and Resolved, read
                authority remarks, and share your feedback rating once finished.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Common Civic Problems */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-sky-700">Public Infrastructure Categories</p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Common Civic Problems You Can Report
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Select any issue category below to start a report with automatic department routing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
            >
              <span>Open Complaint Form</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* 3 Featured Photo Cards */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {showcaseCards.map((card) => (
              <article
                key={card.category}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-500">
                      {CATEGORY_DEPARTMENT_MAP[card.category]}
                    </p>
                    <h3 className="font-display text-lg font-bold text-slate-900">{card.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{card.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectCategoryReport(card.category)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <span>Report {card.category}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* All 8 Categories Grid */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PROBLEM_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategoryReport(category)}
                className="text-left p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-sky-50/60 hover:border-sky-300 transition-colors duration-150 flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-emerald-700 shrink-0">
                  <CategoryIcon category={category} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900">{category}</h3>
                  <p className="mt-0.5 text-xs text-slate-500 truncate">
                    {CATEGORY_DEPARTMENT_MAP[category]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* About Us & Contact */}
      <section id="about-us" className="py-16 bg-sky-50/50 border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-sm font-semibold text-emerald-700">About Us</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Connecting Rural Residents with Transparent Local Action
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Rural Civic Connect is a community-first digital grievance portal built for villages
              and Gram Panchayats. Instead of traveling repeatedly to block offices for road repairs,
              water leaks, street lights, or sanitation needs, residents can register problems in
              minutes and check exact repair updates anytime.
            </p>
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Verified Department Routing</span>
                </div>
                <p className="text-sm text-slate-600">
                  Every complaint is automatically matched to the right local engineering or utility
                  team.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-2 text-sky-700 font-semibold text-sm">
                  <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Citizen Feedback Accountability</span>
                </div>
                <p className="text-sm text-slate-600">
                  Residents rate resolved work with stars and comments so service quality improves
                  over time.
                </p>
              </div>
            </div>
          </div>

          <div
            id="contact-us"
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <div>
              <p className="text-sm font-semibold text-sky-700">Contact &amp; Support</p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                Panchayat Citizen Facilitation Desk
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Need help registering a complaint or checking an existing Complaint ID? Reach our
                rural support team.
              </p>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium text-slate-900">Toll-Free Helpline: 1800-202-4490</p>
                  <p className="text-xs text-slate-500">Monday to Saturday · 9:00 AM – 6:00 PM</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-sky-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium text-slate-900">helpdesk@ruralcivicconnect.org</p>
                  <p className="text-xs text-slate-500">Response within 1 working day</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium text-slate-900">
                    Block Development &amp; Gram Panchayat Civic Center
                  </p>
                  <p className="text-xs text-slate-500">Janpad Bhawan, Rural Services Wing</p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors"
              >
                Register as Citizen
              </button>
              <button
                type="button"
                onClick={() => onNavigate('admin-login')}
                className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
              >
                Authority Login
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
