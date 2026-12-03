import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BarChart3,
  ImageOff,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { civicApi, type AdminAnalyticsResponse } from '../lib/api';
import {
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  getSuggestedDepartment,
  isSafeMediaUrl,
  PRIORITY_LEVELS,
  PROBLEM_CATEGORIES,
  type AuthUser,
  type ComplaintRecord,
  type ComplaintStatus,
  type DepartmentName,
  type PriorityLevel,
  type ProblemCategory,
} from '../shared/civic';
import {
  formatDateTime,
  formatShortDate,
  formatUserError,
  PriorityLabel,
  StatusIndicator,
} from '../components/CivicBadges';

interface AdminDashboardProps {
  user: AuthUser;
  onDataChanged: () => void;
}

const STATUS_COLORS: Record<ComplaintStatus, string> = {
  Reported: '#0284C7',
  'Under Review': '#D97706',
  'In Progress': '#1D4ED8',
  Resolved: '#15803D',
};

export function AdminDashboard({ user, onDataChanged }: AdminDashboardProps) {
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Filters
  const [searchId, setSearchId] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProblemCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [villageFilter, setVillageFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');
  const [originFilter, setOriginFilter] = useState<'All' | 'live' | 'demo'>('All');

  // Manage Drawer/Modal State
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintRecord | null>(null);
  const [editStatus, setEditStatus] = useState<ComplaintStatus>('Reported');
  const [editDept, setEditDept] = useState<DepartmentName>('Public Works Department');
  const [editPriority, setEditPriority] = useState<PriorityLevel>('Medium');
  const [editRemarks, setEditRemarks] = useState('');
  const [editResolution, setEditResolution] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [photoLoadError, setPhotoLoadError] = useState(false);

  // Delete Confirmation Dialog State
  const [deleteTarget, setDeleteTarget] = useState<ComplaintRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cRes, aRes] = await Promise.all([
        civicApi.getAdminComplaints(),
        civicApi.getAdminAnalytics(),
      ]);
      setComplaints(cRes.complaints);
      setAnalytics(aRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const uniqueVillages = useMemo(() => {
    const set = new Set<string>();
    complaints.forEach((c) => {
      if (c.village) set.add(c.village);
    });
    return Array.from(set).sort();
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchesId =
        !q ||
        c.complaintId.toLowerCase().includes(q) ||
        c.citizenName.toLowerCase().includes(q) ||
        c.village.toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'All' || c.category === categoryFilter;
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesVillage = villageFilter === 'All' || c.village === villageFilter;
      const matchesPriority = priorityFilter === 'All' || c.priority === priorityFilter;
      const matchesOrigin =
        originFilter === 'All' ||
        (originFilter === 'live' && !c.isDemo) ||
        (originFilter === 'demo' && c.isDemo);
      return (
        matchesId &&
        matchesCat &&
        matchesStatus &&
        matchesVillage &&
        matchesPriority &&
        matchesOrigin
      );
    });
  }, [
    complaints,
    searchId,
    categoryFilter,
    statusFilter,
    villageFilter,
    priorityFilter,
    originFilter,
  ]);

  const openManageModal = (c: ComplaintRecord) => {
    setSelectedComplaint(c);
    setEditStatus(c.status);
    setEditDept(c.assignedDepartment || getSuggestedDepartment(c.category));
    setEditPriority(c.priority);
    setEditRemarks(c.authorityRemarks);
    setEditResolution(c.resolutionDetails);
    setSaveError(null);
    setPhotoLoadError(false);
  };

  const handleSaveUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    setSaving(true);
    setSaveError(null);
    try {
      await civicApi.updateAdminComplaint(selectedComplaint.complaintId, {
        status: editStatus,
        assignedDepartment: editDept,
        priority: editPriority,
        authorityRemarks: editRemarks.trim(),
        resolutionDetails: editResolution.trim(),
      });
      setBannerMessage(
        `Updated ${selectedComplaint.complaintId} (${editStatus} · ${editDept}).`,
      );
      setSelectedComplaint(null);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setSaveError(formatUserError(err, 'Unable to save complaint updates.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await civicApi.deleteAdminComplaint(deleteTarget.complaintId);
      setBannerMessage(`Deleted complaint ${res.deletedId}.`);
      setDeleteTarget(null);
      if (selectedComplaint?.complaintId === res.deletedId) {
        setSelectedComplaint(null);
      }
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete complaint.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const maxCategoryCount = useMemo(() => {
    if (!analytics?.byCategory.length) return 1;
    return Math.max(1, ...analytics.byCategory.map((item) => item.count));
  }, [analytics]);

  const maxMonthlyCount = useMemo(() => {
    if (!analytics?.monthly.length) return 1;
    return Math.max(
      1,
      ...analytics.monthly.flatMap((m) => [m.reported, m.resolved]),
    );
  }, [analytics]);

  const statusTotal = useMemo(() => {
    if (!analytics?.byStatus.length) return 0;
    return analytics.byStatus.reduce((acc, s) => acc + s.count, 0);
  }, [analytics]);

  // Build SVG donut segments
  const donutSegments = useMemo(() => {
    if (!analytics || statusTotal === 0) return [];
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return analytics.byStatus.map((item) => {
      const fraction = item.count / statusTotal;
      const dashLength = fraction * circumference;
      const segment = {
        ...item,
        color: STATUS_COLORS[item.status],
        dashArray: `${dashLength} ${circumference - dashLength}`,
        dashOffset: -offset,
      };
      offset += dashLength;
      return segment;
    });
  }, [analytics, statusTotal]);

  const summary = analytics?.summary;

  return (
    <div className="min-h-[calc(100vh-10rem)] bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1280px] mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-sky-700">
              {user.roleTitle || 'District & Panchayat Administration'}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Admin Complaint Management Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Signed in as {user.fullName} · Review, assign departments, update statuses, and verify
              resolutions.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAdminData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh Data</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {bannerMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-4">
            <span>{bannerMessage}</span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 6 Admin KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Total Complaints', value: summary?.total ?? 0, color: 'text-slate-900' },
            { label: 'New Complaints', value: summary?.newCount ?? 0, color: 'text-sky-700' },
            { label: 'Pending Complaints', value: summary?.pending ?? 0, color: 'text-amber-700' },
            { label: 'In Progress', value: summary?.inProgress ?? 0, color: 'text-blue-700' },
            { label: 'Resolved', value: summary?.resolved ?? 0, color: 'text-emerald-700' },
            { label: 'High Priority', value: summary?.highPriority ?? 0, color: 'text-rose-700' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-600">{kpi.label}</p>
              <p className={`mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums ${kpi.color}`}>
                {loading ? '—' : kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* 3 Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chart 1: Complaints by Category */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Complaints by Category
                </h2>
                <p className="text-xs text-slate-500">Distribution across civic problem types</p>
              </div>
              <BarChart3 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            </div>

            <div className="space-y-3">
              {(analytics?.byCategory || []).map((item) => {
                const widthPct = Math.round((item.count / maxCategoryCount) * 100);
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-medium truncate pr-2">
                        {item.category}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chart 2: Complaints by Status */}
          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Complaints by Status
              </h2>
              <p className="text-xs text-slate-500">Current workflow breakdown</p>
            </div>

            <div className="flex flex-col items-center justify-center py-2">
              <div className="relative w-36 h-36">
                <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" aria-label="Complaints by Status chart">
                  <circle
                    cx="70"
                    cy="70"
                    r="52"
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="18"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.status}
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="18"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                    {statusTotal}
                  </span>
                  <span className="text-[11px] text-slate-500">Total</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {(analytics?.byStatus || []).map((s) => (
                <div key={s.status} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: STATUS_COLORS[s.status] }}
                    />
                    <span className="text-slate-700">{s.status}</span>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {s.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Chart 3: Monthly Complaint Statistics */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Monthly Complaint Statistics
                </h2>
                <p className="text-xs text-slate-500">Reported vs. Resolved (Last 6 Months)</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-600 shrink-0">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-600" />
                  Reported
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" />
                  Resolved
                </span>
              </div>
            </div>

            <div className="h-48 flex items-end justify-between gap-2 pt-4 border-b border-slate-200 pb-2">
              {(analytics?.monthly || []).map((m) => {
                const repHeight = Math.round((m.reported / maxMonthlyCount) * 100);
                const resHeight = Math.round((m.resolved / maxMonthlyCount) * 100);
                return (
                  <div key={m.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <div className="w-full flex items-end justify-center gap-1 h-36">
                      <div
                        className="w-3.5 sm:w-4 rounded-t bg-sky-600 transition-all duration-300"
                        style={{ height: `${Math.max(m.reported > 0 ? 10 : 2, repHeight)}%` }}
                        title={`${m.label}: ${m.reported} Reported`}
                      />
                      <div
                        className="w-3.5 sm:w-4 rounded-t bg-emerald-600 transition-all duration-300"
                        style={{ height: `${Math.max(m.resolved > 0 ? 10 : 2, resHeight)}%` }}
                        title={`${m.label}: ${m.resolved} Resolved`}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-medium text-slate-700">{m.label}</p>
                      <p className="text-[10px] font-mono text-slate-500 tabular-nums">
                        {m.reported}/{m.resolved}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Complaint Management Table */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Complaint Management Queue
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  Showing {filteredComplaints.length} of {complaints.length} records
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-2.5"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  placeholder="Search Complaint ID, name, village..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
            </div>

            {/* Filter Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                aria-label="Filter by Category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | ProblemCategory)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
              >
                <option value="All">All Categories</option>
                {PROBLEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | ComplaintStatus)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
              >
                <option value="All">All Statuses</option>
                {COMPLAINT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Village"
                value={villageFilter}
                onChange={(e) => setVillageFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
              >
                <option value="All">All Villages</option>
                {uniqueVillages.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'All' | PriorityLevel)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
              >
                <option value="All">All Priorities</option>
                {PRIORITY_LEVELS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Submission Origin"
                value={originFilter}
                onChange={(e) => setOriginFilter(e.target.value as 'All' | 'live' | 'demo')}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
              >
                <option value="All">All Records (Live + Demo)</option>
                <option value="live">Live Citizen Submissions Only</option>
                <option value="demo">Sample Demonstration Only</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Loading complaint records...</span>
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="font-display text-base font-semibold text-slate-900">
                No complaints match the active filters
              </p>
              <p className="text-sm text-slate-600">
                Adjust the search query or reset filters to see all submitted complaints.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchId('');
                  setCategoryFilter('All');
                  setStatusFilter('All');
                  setVillageFilter('All');
                  setPriorityFilter('All');
                  setOriginFilter('All');
                }}
                className="mt-2 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">Complaint ID</th>
                    <th className="py-3 px-4 whitespace-nowrap">Citizen Name</th>
                    <th className="py-3 px-4 whitespace-nowrap">Village</th>
                    <th className="py-3 px-4 whitespace-nowrap">Problem Category</th>
                    <th className="py-3 px-4 whitespace-nowrap">Reported Date</th>
                    <th className="py-3 px-4 whitespace-nowrap">Priority</th>
                    <th className="py-3 px-4 whitespace-nowrap">Current Status</th>
                    <th className="py-3 px-4 whitespace-nowrap">Assigned Department</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredComplaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {c.complaintId}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.isDemo ? 'Demo Sample' : 'Citizen Submission'}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-900">
                        {c.citizenName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">{c.village}</td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">{c.category}</td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600 tabular-nums">
                        {formatShortDate(c.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <PriorityLabel priority={c.priority} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusIndicator status={c.status} />
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 max-w-[200px] truncate">
                        {c.assignedDepartment}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openManageModal(c)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-semibold transition-colors"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Manage</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Manage Complaint Modal */}
      {selectedComplaint && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-manage-title"
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full my-8 overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-sky-800 font-semibold">
                  <span>{selectedComplaint.complaintId}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {selectedComplaint.isDemo ? 'Sample Demonstration' : 'Live Citizen Submission'}
                  </span>
                </div>
                <h3 id="admin-manage-title" className="mt-1 font-display text-xl font-bold text-slate-900">
                  {selectedComplaint.category} — {selectedComplaint.village}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 max-h-[75vh] overflow-y-auto">
              {/* Left: Complaint Evidence & Citizen Info */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <p className="font-semibold text-slate-900 text-sm">
                    {selectedComplaint.citizenName}
                  </p>
                  {selectedComplaint.mobile && (
                    <p className="flex items-center gap-1.5 text-slate-600 tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>{selectedComplaint.mobile}</span>
                    </p>
                  )}
                  <p className="flex items-start gap-1.5 text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-sky-700 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      {selectedComplaint.village} · {selectedComplaint.address}
                    </span>
                  </p>
                  {selectedComplaint.latitude !== null && selectedComplaint.longitude !== null && (
                    <p className="font-mono text-[11px] text-emerald-700 tabular-nums">
                      GPS: {selectedComplaint.latitude}, {selectedComplaint.longitude}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Reported: {formatDateTime(selectedComplaint.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1">Description</p>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {selectedComplaint.description}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1.5">Uploaded Photograph</p>
                  {selectedComplaint.photoUrl &&
                  isSafeMediaUrl(selectedComplaint.photoUrl) &&
                  !photoLoadError ? (
                    <div className="aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                      <img
                        src={selectedComplaint.photoUrl}
                        alt={`Evidence for ${selectedComplaint.complaintId}`}
                        referrerPolicy="no-referrer"
                        onError={() => setPhotoLoadError(true)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[4/3] rounded-lg border border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-1.5 text-slate-400">
                      <ImageOff className="w-5 h-5" aria-hidden="true" />
                      <span className="text-xs text-slate-500">No photograph attached</span>
                    </div>
                  )}
                </div>

                {selectedComplaint.feedback && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-1 text-xs">
                    <p className="font-semibold text-amber-900 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      <span>Citizen Rating: {selectedComplaint.feedback.rating}/5</span>
                    </p>
                    <p className="text-slate-700">{selectedComplaint.feedback.comment}</p>
                  </div>
                )}
              </div>

              {/* Right: Admin Action Form */}
              <form onSubmit={handleSaveUpdate} className="lg:col-span-7 space-y-4">
                {saveError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    {saveError}
                  </div>
                )}

                <div>
                  <label htmlFor="adm-dept" className="block text-sm font-medium text-slate-700 mb-1">
                    Assigned Department
                  </label>
                  <select
                    id="adm-dept"
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value as DepartmentName)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-sky-800">
                    Auto-suggested for {selectedComplaint.category}:{' '}
                    <button
                      type="button"
                      onClick={() =>
                        setEditDept(getSuggestedDepartment(selectedComplaint.category))
                      }
                      className="font-semibold underline"
                    >
                      {getSuggestedDepartment(selectedComplaint.category)}
                    </button>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="adm-status" className="block text-sm font-medium text-slate-700 mb-1">
                      Complaint Status
                    </label>
                    <select
                      id="adm-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as ComplaintStatus)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                    >
                      {COMPLAINT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="adm-priority" className="block text-sm font-medium text-slate-700 mb-1">
                      Priority Level
                    </label>
                    <select
                      id="adm-priority"
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as PriorityLevel)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                    >
                      {PRIORITY_LEVELS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="adm-remarks" className="block text-sm font-medium text-slate-700 mb-1">
                    Authority Remarks (visible to citizen)
                  </label>
                  <textarea
                    id="adm-remarks"
                    rows={3}
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    placeholder="Site inspection findings, scheduled repair team, or instructions..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                <div>
                  <label htmlFor="adm-resolution" className="block text-sm font-medium text-slate-700 mb-1">
                    Resolution Details
                  </label>
                  <textarea
                    id="adm-resolution"
                    rows={3}
                    value={editResolution}
                    onChange={(e) => setEditResolution(e.target.value)}
                    placeholder="Summary of repair work completed and final verification notes..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedComplaint)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete Complaint</span>
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedComplaint(null)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Delete */}
      {deleteTarget && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h4 id="delete-confirm-title" className="font-display text-lg font-bold text-slate-900">
              Confirm Complaint Deletion
            </h4>
            <p className="text-sm text-slate-600">
              Are you sure you want to permanently delete complaint{' '}
              <span className="font-mono font-semibold text-slate-900">
                {deleteTarget.complaintId}
              </span>{' '}
              ({deleteTarget.category} in {deleteTarget.village})? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Keep Complaint
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{deleting ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
