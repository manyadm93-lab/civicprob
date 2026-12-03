import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Bell,
  Check,
  ExternalLink,
  Loader2,
  MessageSquarePlus,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import { civicApi } from '../lib/api';
import {
  COMPLAINT_STATUSES,
  type AuthUser,
  type ComplaintRecord,
  type ComplaintStatus,
  type NotificationRecord,
} from '../shared/civic';
import {
  CategoryIcon,
  formatDateTime,
  formatShortDate,
  formatUserError,
  PriorityLabel,
  StatusIndicator,
} from '../components/CivicBadges';
import type { AppRoute } from '../components/Navbar';

interface CitizenDashboardProps {
  user: AuthUser;
  onNavigate: (route: AppRoute) => void;
  onTrackId: (complaintId: string) => void;
}

export function CitizenDashboard({ user, onNavigate, onTrackId }: CitizenDashboardProps) {
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Feedback modal state
  const [feedbackTarget, setFeedbackTarget] = useState<ComplaintRecord | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cRes, nRes] = await Promise.all([
        civicApi.getCitizenComplaints(),
        civicApi.getCitizenNotifications(),
      ]);
      setComplaints(cRes.complaints);
      setNotifications(nRes.notifications);
    } catch (err) {
      setError(formatUserError(err, 'Unable to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const unsub = civicApi.subscribeCitizenNotifications(user.id, (items) => {
      setNotifications(items);
    });
    return () => unsub();
  }, [loadData, user.id]);

  const handleMarkRead = async (id: string) => {
    try {
      await civicApi.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      // Ignore transient mark-read failure
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await civicApi.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // Ignore
    }
  };

  const handleOpenFeedback = (complaint: ComplaintRecord) => {
    setFeedbackTarget(complaint);
    setRating(complaint.feedback?.rating ?? 5);
    setComment(complaint.feedback?.comment ?? '');
    setFeedbackError(null);
  };

  const handleFeedbackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!feedbackTarget) return;
    setFeedbackError(null);
    if (comment.trim().length < 3) {
      setFeedbackError('Please enter brief feedback comments (at least 3 characters).');
      return;
    }

    setSubmittingFeedback(true);
    try {
      const res = await civicApi.submitFeedback(feedbackTarget.complaintId, {
        rating,
        comment: comment.trim(),
      });
      setComplaints((prev) =>
        prev.map((c) =>
          c.complaintId === feedbackTarget.complaintId ? { ...c, feedback: res.feedback } : c,
        ),
      );
      setFeedbackSuccess(`Thank you! Feedback saved for ${feedbackTarget.complaintId}.`);
      setFeedbackTarget(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFeedbackError(formatUserError(err, 'Unable to submit feedback.'));
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const totalCount = complaints.length;
  const pendingCount = complaints.filter(
    (c) => c.status === 'Reported' || c.status === 'Under Review',
  ).length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  const filteredComplaints = complaints.filter((c) => {
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.complaintId.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="min-h-[calc(100vh-10rem)] bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1280px] mx-auto space-y-8">
        {/* Header Row */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-emerald-700">
              Citizen Portal · {user.village || 'Rural Community'}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Welcome, {user.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monitor your reported civic issues, authority updates, and resolution progress.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Report a New Problem</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        {feedbackSuccess && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-4">
            <span>{feedbackSuccess}</span>
            <button
              type="button"
              onClick={() => setFeedbackSuccess(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm text-slate-600">Total Complaints Submitted</p>
            <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : totalCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm text-slate-600">Pending Complaints</p>
            <p className="mt-2 font-display text-3xl font-bold text-amber-700 tabular-nums">
              {loading ? '—' : pendingCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm text-slate-600">In Progress Complaints</p>
            <p className="mt-2 font-display text-3xl font-bold text-sky-700 tabular-nums">
              {loading ? '—' : inProgressCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm text-slate-600">Resolved Complaints</p>
            <p className="mt-2 font-display text-3xl font-bold text-emerald-700 tabular-nums">
              {loading ? '—' : resolvedCount}
            </p>
          </div>
        </div>

        {/* Main Grid: Complaints History + Notifications */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Track My Complaints */}
          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Track My Complaints &amp; Recent History
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click Track Progress on any report for the full 4-stage timeline.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-2.5"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search ID or category..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Segmented status filter */}
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto">
              {(['All', ...COMPLAINT_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    statusFilter === status
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Loading your complaints...</span>
              </div>
            ) : filteredComplaints.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="font-display text-base font-semibold text-slate-900">
                  {complaints.length === 0
                    ? 'You have not submitted any complaints yet'
                    : 'No complaints match your current filter'}
                </p>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {complaints.length === 0
                    ? 'Report a road, street light, water supply, or sanitation issue in your village to start tracking resolution.'
                    : 'Try clearing the search box or choosing "All" status above.'}
                </p>
                {complaints.length === 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate('report')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Report Your First Problem</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {filteredComplaints.map((c) => (
                  <div key={c.id} className="p-5 hover:bg-slate-50/70 transition-colors space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
                          <CategoryIcon category={c.category} className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                              {c.complaintId}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-sm font-semibold text-slate-900">
                              {c.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {c.village} · Reported {formatShortDate(c.createdAt)} ·{' '}
                            {c.assignedDepartment}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <PriorityLabel priority={c.priority} />
                        <StatusIndicator status={c.status} />
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 line-clamp-2">{c.description}</p>

                    {c.authorityRemarks && (
                      <div className="p-3 rounded-lg bg-sky-50/70 border border-sky-200 text-xs text-slate-700">
                        <span className="font-semibold text-sky-900">Authority Remark: </span>
                        {c.authorityRemarks}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onTrackId(c.complaintId)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900"
                      >
                        <span>View Progress Tracker</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      {c.status === 'Resolved' && (
                        <div className="flex items-center gap-3">
                          {c.feedback ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                              <span>Rated {c.feedback.rating}/5</span>
                            </span>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => handleOpenFeedback(c)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold transition-colors"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{c.feedback ? 'Update Feedback' : 'Give Feedback'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Notifications Panel */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Notifications{' '}
                  {unreadNotifications > 0 && (
                    <span className="text-xs font-mono text-emerald-700 tabular-nums">
                      ({unreadNotifications} new)
                    </span>
                  )}
                </h2>
              </div>
              {unreadNotifications > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs font-medium text-sky-700 hover:text-sky-900"
                >
                  Mark all read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 text-center">
                Status updates from village authorities will appear here automatically.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 max-h-[520px] overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 space-y-1.5 ${n.read ? 'bg-white' : 'bg-sky-50/50'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n.id)}
                          className="text-xs text-emerald-700 hover:text-emerald-900 shrink-0 inline-flex items-center gap-1"
                          title="Mark notification as read"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Read</span>
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                    <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500 tabular-nums">
                      <span>{formatDateTime(n.createdAt)}</span>
                      <button
                        type="button"
                        onClick={() => onTrackId(n.complaintId)}
                        className="font-mono text-sky-700 hover:underline"
                      >
                        {n.complaintId}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Feedback Modal */}
      {feedbackTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5">
            <div>
              <p className="font-mono text-xs text-emerald-700 font-semibold">
                {feedbackTarget.complaintId}
              </p>
              <h3 id="feedback-modal-title" className="font-display text-xl font-bold text-slate-900">
                Rate Resolution Quality
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Share your experience with the {feedbackTarget.assignedDepartment}.
              </p>
            </div>

            {feedbackError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {feedbackError}
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">Star Rating</span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((starValue) => (
                    <button
                      key={starValue}
                      type="button"
                      onClick={() => setRating(starValue)}
                      aria-label={`Rate ${starValue} out of 5 stars`}
                      className="p-1.5 rounded-lg border border-slate-200 hover:border-amber-300 transition-colors"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          starValue <= rating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-medium text-slate-700 tabular-nums">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="fb-comment" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Your Feedback Comments
                </label>
                <textarea
                  id="fb-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Was the problem fixed properly and on time?"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFeedbackTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingFeedback}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2"
                >
                  {submittingFeedback && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Submit Feedback</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
