import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  ImagePlus,
  Loader2,
  MapPin,
  Navigation,
  Trash2,
} from 'lucide-react';
import { civicApi } from '../lib/api';
import { formatUserError } from '../components/CivicBadges';
import {
  getSuggestedDepartment,
  isSafeMediaUrl,
  PRIORITY_LEVELS,
  PROBLEM_CATEGORIES,
  type AuthUser,
  type ComplaintRecord,
  type PriorityLevel,
  type ProblemCategory,
} from '../shared/civic';
import type { AppRoute } from '../components/Navbar';

interface ReportProblemPageProps {
  user: AuthUser | null;
  initialCategory?: ProblemCategory;
  onNavigate: (route: AppRoute) => void;
  onRequireLogin: (message: string) => void;
  onTrackId: (complaintId: string) => void;
  onComplaintCreated: () => void;
}

export function ReportProblemPage({
  user,
  initialCategory,
  onNavigate,
  onRequireLogin,
  onTrackId,
  onComplaintCreated,
}: ReportProblemPageProps) {
  const [citizenName, setCitizenName] = useState(user?.fullName || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [village, setVillage] = useState(user?.village || '');
  const [category, setCategory] = useState<ProblemCategory>(initialCategory || 'Damaged Roads');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [priority, setPriority] = useState<PriorityLevel>('Medium');

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<ComplaintRecord | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-12rem)] bg-slate-50 py-14 px-4 sm:px-6">
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Sign-In Required
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Please sign in or register as a village citizen before submitting a civic complaint so
            you can receive status notifications and manage your reports.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onRequireLogin('Please sign in to submit your civic problem report.')}
              className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
            >
              Citizen Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
            >
              Register New Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please choose a JPEG, PNG, or WebP photograph.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Photograph size must be smaller than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const localBlobUrl = URL.createObjectURL(file);
      setPhotoPreview(localBlobUrl);
      setUploadingPhoto(true);
      try {
        const res = await civicApi.uploadPhoto(dataUrl);
        setUploadedPhotoUrl(res.url);
      } catch (err) {
        setPhotoPreview(null);
        setUploadedPhotoUrl(null);
        setError(err instanceof Error ? err.message : 'Unable to upload photograph.');
      } finally {
        setUploadingPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearPhoto = () => {
    setPhotoPreview(null);
    setUploadedPhotoUrl(null);
  };

  const handleGetGpsLocation = () => {
    setLocationMessage(null);
    setError(null);
    if (!navigator.geolocation) {
      setLocationMessage('GPS geolocation is not supported by your browser. Enter address manually.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setLocationMessage(`GPS location captured (${lat}, ${lng}).`);
        if (!address.trim()) {
          setAddress(`Near GPS Coordinates ${lat}, ${lng}, ${village || 'Village Area'}`);
        }
        setLocating(false);
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setLocationMessage(
            'Location permission was declined. Please type your landmark or street address below.',
          );
        } else {
          setLocationMessage(
            'Unable to capture GPS signal right now. Please type your location address below.',
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (citizenName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    const cleanMobile = mobile.replace(/[\s\-()+]/g, '');
    if (!/^\d{10,13}$/.test(cleanMobile)) {
      setError('Please provide a valid 10-digit mobile number.');
      return;
    }
    if (village.trim().length < 2) {
      setError('Please enter your village name.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please describe the civic problem in at least 10 characters.');
      return;
    }
    if (address.trim().length < 4 && (latitude === null || longitude === null)) {
      setError('Please enter a location address or use GPS location.');
      return;
    }
    if (uploadingPhoto) {
      setError('Please wait for the photograph upload to finish.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await civicApi.submitComplaint({
        citizenName: citizenName.trim(),
        mobile: cleanMobile,
        village: village.trim(),
        category,
        description: description.trim(),
        photoUrl: uploadedPhotoUrl,
        address: address.trim(),
        latitude,
        longitude,
        priority,
      });
      setSubmittedRecord(res.complaint);
      onComplaintCreated();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(formatUserError(err, 'Unable to submit complaint. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyId = () => {
    if (!submittedRecord) return;
    navigator.clipboard?.writeText(submittedRecord.complaintId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  if (submittedRecord) {
    return (
      <div className="min-h-[calc(100vh-12rem)] bg-slate-50 py-12 px-4 sm:px-6">
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-emerald-700">Complaint Submitted Successfully</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Your Report Has Been Registered
            </h1>
            <p className="text-sm text-slate-600">
              Save your unique Complaint ID below to check status updates anytime.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-sky-50 border border-sky-200 space-y-2">
            <p className="text-xs font-medium text-sky-800">Unique Complaint ID</p>
            <div className="flex items-center justify-center gap-3">
              <span className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                {submittedRecord.complaintId}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-sky-200 text-xs font-medium text-sky-900 hover:bg-sky-100"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Suggested Department: <span className="font-semibold">{submittedRecord.assignedDepartment}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onTrackId(submittedRecord.complaintId)}
              className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
            >
              Track This Complaint
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate(user.role === 'admin' ? 'admin-dashboard' : 'citizen-dashboard')
              }
              className="px-5 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
            >
              {user.role === 'admin' ? 'Go to Admin Panel' : 'Go to Citizen Dashboard'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const suggestedDepartment = getSuggestedDepartment(category);

  return (
    <div className="min-h-[calc(100vh-10rem)] bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('citizen-dashboard')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Citizen Dashboard</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-5">
            <p className="text-sm font-semibold text-emerald-700">New Civic Grievance</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Report a Problem in Your Village
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Provide clear details and a photograph if possible so local authorities can respond
              quickly.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Citizen Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="rep-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Citizen Name
                </label>
                <input
                  id="rep-name"
                  type="text"
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  required
                />
              </div>

              <div>
                <label htmlFor="rep-mobile" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Mobile Number
                </label>
                <input
                  id="rep-mobile"
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  required
                />
              </div>

              <div>
                <label htmlFor="rep-village" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Village Name
                </label>
                <input
                  id="rep-village"
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  required
                />
              </div>
            </div>

            {/* Category & Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="rep-category" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Problem Category
                </label>
                <select
                  id="rep-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProblemCategory)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {PROBLEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-sky-800">
                  Suggested Department: <span className="font-semibold">{suggestedDepartment}</span>
                </p>
              </div>

              <div>
                <label htmlFor="rep-priority" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Priority Level
                </label>
                <select
                  id="rep-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {PRIORITY_LEVELS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-slate-500">
                  Choose Emergency only for urgent hazards like broken power lines or main water leaks.
                </p>
              </div>
            </div>

            {/* Problem Description */}
            <div>
              <label htmlFor="rep-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
                Problem Description
              </label>
              <textarea
                id="rep-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, since when, and how it affects residents..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            {/* Location / Address + GPS */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="rep-address" className="block text-sm font-medium text-slate-700">
                  Location / Address
                </label>
                <button
                  type="button"
                  onClick={handleGetGpsLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-semibold transition-colors"
                >
                  {locating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{locating ? 'Detecting GPS...' : 'Use Current GPS Location'}</span>
                </button>
              </div>

              <div className="relative">
                <MapPin
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-3"
                  aria-hidden="true"
                />
                <input
                  id="rep-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ward number, nearest school, temple, or landmark"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {locationMessage && (
                <p className="text-xs text-sky-800">{locationMessage}</p>
              )}
              {latitude !== null && longitude !== null && (
                <p className="text-xs font-mono text-emerald-700 tabular-nums">
                  Attached Coordinates: {latitude}, {longitude}
                </p>
              )}
            </div>

            {/* Photo Upload */}
            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-700">
                Upload Photograph of the Problem (optional, up to 5 MB)
              </span>
              {!photoPreview ? (
                <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl bg-slate-50 cursor-pointer transition-colors">
                  <ImagePlus className="w-7 h-7 text-slate-400" aria-hidden="true" />
                  <span className="text-sm font-medium text-slate-700">
                    Click to select a photo from your phone or computer
                  </span>
                  <span className="text-xs text-slate-500">Supports JPEG, PNG, or WebP</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-3">
                  <div className="relative aspect-[16/9] max-h-64 rounded-lg overflow-hidden bg-slate-200">
                    {isSafeMediaUrl(photoPreview) && (
                      <img
                        src={photoPreview}
                        alt="Uploaded civic issue preview"
                        className="w-full h-full object-cover"
                      />
                    )}
                    {uploadingPhoto && (
                      <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center gap-2 text-white text-sm font-medium">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading photo...</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-emerald-700 font-medium">
                      {uploadedPhotoUrl ? 'Photo uploaded and verified' : 'Preparing photo...'}
                    </span>
                    <button
                      type="button"
                      onClick={handleClearPhoto}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-900"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove Photo</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800"
              >
                {error}
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploadingPhoto}
                className="px-6 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{submitting ? 'Submitting Complaint...' : 'Submit Complaint'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
