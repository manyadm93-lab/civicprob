import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  ImageOff,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { civicApi, type PublicStatsResponse } from '../lib/api';
import {
  COMPLAINT_STATUSES,
  isSafeMediaUrl,
  type ComplaintRecord,
  type ComplaintStatus,
} from '../shared/civic';
import {
  CategoryIcon,
  formatDateTime,
  formatShortDate,
  PriorityLabel,
  StatusIndicator,
} from '../components/CivicBadges';

interface TrackComplaintPageProps {
  initialComplaintId?: string;
  stats: PublicStatsResponse | null;
}

const STAGE_META: Record<
  ComplaintStatus,
  { step: string; description: string; activeBg: string; activeBorder: string; activeText: string; icon: typeof Clock }
> = {
  Reported: {
    step: '1',
    description: 'Complaint logged in system',
    activeBg: 'bg-sky-600',
    activeBorder: 'border-sky-600',
    activeText: 'text-sky-800',
    icon: Clock,
  },
  'Under Review': {
    step: '2',
    description: 'Reviewed & department assigned',
    activeBg: 'bg-amber-600',
    activeBorder: 'border-amber-600',
    activeText: 'text-amber-800',
    icon: Eye,
  },
  'In Progress': {
    step: '3',
    description: 'Field work underway',
    activeBg: 'bg-blue-700',
    activeBorder: 'border-blue-700',
    activeText: 'text-blue-800',
    icon: ShieldCheck,
  },
  Resolved: {
    step: '4',
    description: 'Issue fixed & verified',
    activeBg: 'bg-emerald-700',
    activeBorder: 'border-emerald-700',
    activeText: 'text-emerald-800',
    icon: CheckCircle2,
  },
};

export function TrackComplaintPage({ initialComplaintId = '', stats }: TrackComplaintPageProps) {
  const [queryId, setQueryId] = useState(initialComplaintId);
  const [complaint, setComplaint] = useState<ComplaintRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const fetchComplaint = async (targetId: string) => {
    const cleaned = targetId.trim();
    if (!cleaned) {
      setError('Please enter a Complaint ID to track.');
      return;
    }
    setLoading(true);
    setError(null);
    setImageFailed(false);
    try {
      const res = await civicApi.trackComplaint(cleaned);
      setComplaint(res.complaint);
    } catch (err) {
      setComplaint(null);
      setError(err instanceof Error ? err.message : 'Unable to locate complaint.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialComplaintId) {
      setQueryId(initialComplaintId);
      fetchComplaint(initialComplaintId);
    }
  }, [initialComplaintId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchComplaint(queryId);
  };

  const activeStageIndex = complaint ? COMPLAINT_STATUSES.indexOf(complaint.status) : -1;

  return (
    <div className="min-h-[calc(100vh-10rem)] bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Search Card */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-sm font-semibold text-sky-700">Live Status Lookup</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Track Your Complaint
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Enter your unique Complaint ID (for example <span className="font-mono">RCC-2026-1001</span>)
              to view live stage progress, assigned department, and authority remarks.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5"
                aria-hidden="true"
              />
              <input
                type="text"
                value={queryId}
                onChange={(e) => setQueryId(e.target.value)}
                placeholder="Enter Complaint ID (e.g. RCC-2026-1001)"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 font-mono text-sm text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap inline-flex items-center justify-center gap-2 transition-colors"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{loading ? 'Searching...' : 'Track Status'}</span>
            </button>
          </form>

          {stats?.sampleIds && stats.sampleIds.length > 0 && (
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span>Quick test with sample IDs:</span>
              {stats.sampleIds.map((sample) => (
                <button
                  key={sample.complaintId}
                  type="button"
                  onClick={() => {
                    setQueryId(sample.complaintId);
                    fetchComplaint(sample.complaintId);
                  }}
                  className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-sky-50 border border-slate-200 font-mono text-slate-800 transition-colors"
                >
                  {sample.complaintId} · {sample.status}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800"
            >
              {error}
            </div>
          )}
        </section>

        {/* Result Panel */}
        {complaint && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {/* Complaint Header */}
            <div className="p-6 sm:p-8 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
                    {complaint.complaintId}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {complaint.isDemo ? 'Sample Demonstration Record' : 'Live Citizen Submission'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-700 font-medium">
                  <CategoryIcon category={complaint.category} className="w-4 h-4 text-emerald-700" />
                  <span>{complaint.category}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <PriorityLabel priority={complaint.priority} />
                <StatusIndicator status={complaint.status} />
              </div>
            </div>

            {/* Visual 4-Stage Progress Tracker */}
            <div className="p-6 sm:p-8 bg-slate-50/80 border-b border-slate-200">
              <h2 className="font-display text-sm font-bold text-slate-900 mb-5">
                Complaint Resolution Progress
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {COMPLAINT_STATUSES.map((stage, index) => {
                  const meta = STAGE_META[stage];
                  const Icon = meta.icon;
                  const reached = index <= activeStageIndex;
                  const isCurrent = index === activeStageIndex;

                  return (
                    <div
                      key={stage}
                      className={`p-4 rounded-xl border transition-colors ${
                        isCurrent
                          ? 'bg-white border-emerald-500 shadow-sm'
                          : reached
                          ? 'bg-white border-slate-300'
                          : 'bg-slate-100/70 border-slate-200 opacity-70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                            reached ? meta.activeBg : 'bg-slate-400'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                        <span
                          className={`text-sm font-bold ${
                            reached ? meta.activeText : 'text-slate-500'
                          }`}
                        >
                          {meta.step}. {stage}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-600">{meta.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Details & Photo */}
            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-5">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-1">Problem Description</h3>
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                    {complaint.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 text-sm">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-xs text-slate-500">Village &amp; Location</p>
                      <p className="font-semibold text-slate-900">{complaint.village}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{complaint.address}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-sky-700 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-xs text-slate-500">Reported Date</p>
                      <p className="font-semibold text-slate-900 tabular-nums">
                        {formatShortDate(complaint.createdAt)}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                        Last updated: {formatDateTime(complaint.updatedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 sm:col-span-2">
                    <Building2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-xs text-slate-500">Assigned Department</p>
                      <p className="font-semibold text-slate-900">{complaint.assignedDepartment}</p>
                    </div>
                  </div>
                </div>

                {/* Authority Remarks & Resolution Details */}
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200">
                    <p className="text-xs font-semibold text-sky-900">Authority Remarks</p>
                    <p className="mt-1 text-sm text-slate-700">
                      {complaint.authorityRemarks ||
                        'Pending initial review by the assigned department officer.'}
                    </p>
                  </div>

                  {complaint.resolutionDetails && (
                    <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200">
                      <p className="text-xs font-semibold text-emerald-900">Resolution Details</p>
                      <p className="mt-1 text-sm text-slate-800">{complaint.resolutionDetails}</p>
                    </div>
                  )}

                  {complaint.feedback && (
                    <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                        <span>Citizen Feedback · {complaint.feedback.rating}/5</span>
                      </div>
                      <p className="text-sm text-slate-700">{complaint.feedback.comment}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Photo & Activity Timeline */}
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-2">Uploaded Photograph</h3>
                  {complaint.photoUrl && isSafeMediaUrl(complaint.photoUrl) && !imageFailed ? (
                    <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <img
                        src={complaint.photoUrl}
                        alt={`Reported civic issue ${complaint.complaintId}`}
                        referrerPolicy="no-referrer"
                        onError={() => setImageFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[4/3] rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-2 text-slate-400 p-4 text-center">
                      <ImageOff className="w-6 h-6" aria-hidden="true" />
                      <span className="text-xs text-slate-500">
                        No photograph attached for this complaint
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-3">Status Timeline</h3>
                  <ol className="space-y-3 border-l border-slate-200 ml-2 pl-4">
                    {complaint.statusHistory.map((entry, idx) => (
                      <li key={`${entry.status}-${idx}`} className="space-y-0.5">
                        <p className="text-xs font-semibold text-slate-900">{entry.status}</p>
                        <p className="text-xs text-slate-600">{entry.note}</p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {formatDateTime(entry.changedAt)} · {entry.changedBy}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
