import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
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
      detail: 'Registered across rural wards',
      accent: 'text-slate-900',
      iconBg: 'bg-slate-100 text-slate-700',
      icon: FileText,
    },
    {
      label: 'Pending',
      value: stats?.pending ?? 0,
      detail: 'Awaiting review & assignment',
      accent: 'text-amber-700',
      iconBg: 'bg-amber-50 text-amber-700',
      icon: Clock,
    },
    {
      label: 'In Progress',
      value: stats?.inProgress ?? 0,
      detail: 'Field teams actively resolving',
      accent: 'text-sky-700',
      iconBg: 'bg-sky-50 text-sky-700',
      icon: TrendingUp,
    },
    {
      label: 'Resolved',
      value: stats?.resolved ?? 0,
      detail: 'Completed & verified works',
      accent: 'text-emerald-700',
      iconBg: 'bg-emerald-50 text-emerald-700',
      icon: CheckCircle2,
    },
  ];

  const steps = [
    {
      number: '01',
      title: 'Report a Problem',
      description:
        'Select the civic category, describe the issue in simple words, attach a site photograph, and share your village address or GPS location.',
      icon: Camera,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      number: '02',
      title: 'Authorities Review & Act',
      description:
        'Your complaint receives a unique tracking ID and is routed to the responsible department such as Public Works, Electricity, or Water Supply.',
      icon: Building2,
      accent: 'text-sky-700 bg-sky-50 border-sky-200',
    },
    {
      number: '03',
      title: 'Track Resolution & Rate',
      description:
        'Follow live stage progress from Reported to Under Review, In Progress, and Resolved, then share your star rating once work finishes.',
      icon: ClipboardCheck,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
  ];

  const showcaseCards = [
    {
      category: 'Damaged Roads' as ProblemCategory,
      title: 'Village Roads & Drainage',
      description:
        'Report potholes, eroded link roads, and blocked culverts for timely Public Works Department repair.',
      image: '/src/assets/images/civic_road_repair_1796305564158.jpg',
      alt: 'Clean paved Indian rural village road with roadside concrete drainage and greenery',
    },
    {
      category: 'Street Light Problems' as ProblemCategory,
      title: 'Solar & Street Lighting',
      description:
        'Flag non-working solar lamps, dark lanes, and faulty poles to keep village pathways safe after dusk.',
      image: '/src/assets/images/civic_solar_light_1796305563547.jpg',
      alt: 'Solar LED street light illuminating a village pathway at evening',
    },
    {
      category: 'Water Supply Problems' as ProblemCategory,
      title: 'Drinking Water Stations',
      description:
        'Report leaking community taps, low pressure, or damaged handpumps for rapid Water Supply action.',
      image: '/src/assets/images/civic_water_supply_1796305564774.jpg',
      alt: 'Rural community drinking water tank and public taps surrounded by greenery',
    },
  ];

  return (
    <div className="bg-white">
      {/* Hero Section with Indian Village Background Photography */}
      <section className="relative overflow-hidden bg-emerald-950">
        <img
          src="/src/assets/images/hero_rural_village_1796305563521.jpg"
          alt="Clean Indian village road with Gram Panchayat building, solar street lights, and greenery"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-slate-950/75 to-slate-950/45"
          aria-hidden="true"
        />

        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 sm:pt-20 sm:pb-28 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-6"
          >
            <p className="text-sm font-semibold tracking-wide text-sky-200">
              Community Civic Problem Reporting System · Gram Panchayat Portal
            </p>

            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.1]"
              style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)', textWrap: 'balance' }}
            >
              Your Village, Your Voice, Our Responsibility.
            </h1>

            <p className="text-base sm:text-xl text-slate-100 leading-relaxed max-w-xl">
              Together, let&apos;s build cleaner, safer and smarter rural communities.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm sm:text-base transition-colors duration-150 whitespace-nowrap shrink-0 shadow-sm"
              >
                <span>Report a Problem</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/95 hover:bg-sky-50 text-slate-900 font-semibold text-sm sm:text-base transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
                <span>Track Your Complaint</span>
              </button>
            </div>

            {stats?.sampleIds && stats.sampleIds.length > 0 && (
              <div className="pt-2 text-xs text-slate-200 flex flex-wrap items-center gap-2">
                <span className="text-slate-300">Try tracking a sample ID:</span>
                {stats.sampleIds.slice(0, 3).map((item, idx) => (
                  <span key={item.complaintId} className="inline-flex items-center gap-2">
                    {idx > 0 && (
                      <span className="text-slate-400" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onQuickTrack(item.complaintId)}
                      className="font-mono font-medium text-sky-200 hover:text-white underline underline-offset-2"
                    >
                      {item.complaintId}
                    </button>
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Statistics Section */}
      <section aria-label="Community Complaint Statistics" className="relative z-10 -mt-10 pb-14">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {kpiItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-700">{item.label}</span>
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                  <p
                    className={`mt-3 font-display text-3xl sm:text-4xl font-bold tabular-nums ${item.accent}`}
                  >
                    {loadingStats ? '—' : item.value}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500">{item.detail}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 bg-slate-50 border-y border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-emerald-700">Simple Three-Step Workflow</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How It Works
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Easy for every rural resident to report village issues and verify action from start to
              finish.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-4 hover:border-emerald-300 transition-colors duration-150"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center ${step.accent}`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-sm font-bold text-slate-400 tabular-nums">
                      Step {step.number}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900">{step.title}</h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Civic Problem Categories Section */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-sky-700">Civic Problem Categories</p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                What Issues Can You Report?
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Choose any category below to report a problem directly to the suggested village
                department.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
            >
              <span>Submit a Complaint</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* 3 Featured Rural Infrastructure Cards */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {showcaseCards.map((card) => (
              <article
                key={card.category}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-sky-300 transition-colors duration-150"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-sky-800">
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

          {/* All 8 Civic Categories with Icons */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PROBLEM_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategoryReport(category)}
                className="text-left p-4 rounded-2xl border border-slate-200 bg-sky-50/40 hover:bg-emerald-50/60 hover:border-emerald-300 transition-colors duration-150 flex items-center gap-3.5"
              >
                <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-emerald-700 shrink-0">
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

      {/* About Us & Contact Support Section */}
      <section
        id="about-us"
        className="py-16 bg-gradient-to-b from-sky-50/70 to-white border-b border-slate-200"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-sm font-semibold text-emerald-700">About This Project</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Building Transparent Civic Governance for Rural India
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              <strong>Rural Civic Connect</strong> (Community Civic Problem Reporting System in
              Rural Areas) bridges the communication gap between village residents and local Gram
              Panchayat or block-level departments. Residents can submit civic complaints with real
              photographs and GPS coordinates in minutes, while authorities prioritize, assign, and
              resolve issues transparently.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2.5 text-emerald-700 font-semibold text-sm">
                  <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Citizen-Friendly Access</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Simple English interface with automatic department suggestions, instant Complaint
                  IDs, and live notifications.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2.5 text-sky-700 font-semibold text-sm">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Accountable Administration</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Dedicated Admin Dashboard with analytics charts, priority filters, authority
                  remarks, and post-resolution citizen ratings.
                </p>
              </div>
            </div>
          </div>

          <div
            id="contact-us"
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5"
          >
            <div>
              <p className="text-sm font-semibold text-sky-700">Panchayat Helpdesk</p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                Contact &amp; Quick Portals
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Need assistance filing a report or accessing your portal? Connect with our rural
                facilitation desk.
              </p>
            </div>

            <div className="space-y-3.5 text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">Helpline: 1800-202-4490</p>
                  <p className="text-xs text-slate-500">Mon – Sat · 9:00 AM to 6:00 PM</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-sky-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">helpdesk@ruralcivicconnect.org</p>
                  <p className="text-xs text-slate-500">Support for citizens &amp; Panchayat officers</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">
                    Block Development &amp; Gram Panchayat Civic Center
                  </p>
                  <p className="text-xs text-slate-500">Rural Public Services Wing</p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                Register as Citizen
              </button>
              <button
                type="button"
                onClick={() => onNavigate('admin-login')}
                className="px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-sm font-semibold transition-colors"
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
