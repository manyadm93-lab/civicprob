import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Construction,
  Droplets,
  Eye,
  HelpCircle,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Trash2,
  Waves,
  Zap,
} from 'lucide-react';
import type { ComplaintStatus, PriorityLevel, ProblemCategory } from '../shared/civic';

export function BrandEmblem({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#15803D" />
      <path
        d="M9 22.5L20 12L31 22.5"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 21V30H27V21"
        stroke="#E0F2FE"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 30V24"
        stroke="#BAE6FD"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="8.5" r="2.2" fill="#BAE6FD" />
    </svg>
  );
}

export function CategoryIcon({
  category,
  className = 'w-5 h-5',
}: {
  category: ProblemCategory;
  className?: string;
}) {
  switch (category) {
    case 'Damaged Roads':
      return <Construction className={className} />;
    case 'Street Light Problems':
      return <Lightbulb className={className} />;
    case 'Drainage Problems':
      return <Waves className={className} />;
    case 'Garbage Accumulation':
      return <Trash2 className={className} />;
    case 'Water Supply Problems':
      return <Droplets className={className} />;
    case 'Electricity Problems':
      return <Zap className={className} />;
    case 'Sanitation Issues':
      return <Sparkles className={className} />;
    default:
      return <HelpCircle className={className} />;
  }
}

export function StatusIndicator({ status }: { status: ComplaintStatus }) {
  const styles: Record<ComplaintStatus, { color: string; bg: string; icon: typeof Clock }> = {
    Reported: {
      color: 'text-sky-800',
      bg: 'bg-sky-50 border-sky-200',
      icon: Clock,
    },
    'Under Review': {
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200',
      icon: Eye,
    },
    'In Progress': {
      color: 'text-blue-800',
      bg: 'bg-blue-50 border-blue-200',
      icon: ShieldCheck,
    },
    Resolved: {
      color: 'text-emerald-800',
      bg: 'bg-emerald-50 border-emerald-200',
      icon: CheckCircle2,
    },
  };

  const config = styles[status];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${config.bg} ${config.color}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function PriorityLabel({ priority }: { priority: PriorityLevel }) {
  const colorMap: Record<PriorityLevel, string> = {
    Low: 'text-slate-600',
    Medium: 'text-sky-700',
    High: 'text-amber-700 font-semibold',
    Emergency: 'text-rose-700 font-semibold',
  };

  return (
    <span className={`inline-flex items-center gap-1 text-xs whitespace-nowrap ${colorMap[priority]}`}>
      {(priority === 'High' || priority === 'Emergency') && (
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{priority}</span>
    </span>
  );
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatUserError(err: unknown, fallback: string): string {
  if (!(err instanceof Error) || !err.message) return fallback;
  const raw = err.message.trim();
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (typeof parsed.error === 'string' && parsed.error) {
        if (parsed.error.toLowerCase().includes('permission')) {
          return 'Permission denied while saving to Firestore. Please make sure you are signed in and all fields are valid.';
        }
        return parsed.error;
      }
    } catch {
      // Fallback to raw
    }
  }
  return raw;
}
