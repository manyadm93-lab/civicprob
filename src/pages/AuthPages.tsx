import { useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, ShieldCheck, UserCheck } from 'lucide-react';
import { civicApi } from '../lib/api';
import type { AuthUser } from '../shared/civic';
import type { AppRoute } from '../components/Navbar';

function GoogleGlyph() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.03 21.18 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.04A7.18 7.18 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.02A11.97 11.97 0 0 0 0 12c0 1.94.46 3.77 1.02 5.18l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.03 2.82 1.02 6.82l4.01 3.14c.98-2.94 3.73-5.21 6.97-5.21Z"
      />
    </svg>
  );
}

interface CitizenLoginProps {
  onSuccess: (user: AuthUser) => void;
  onNavigate: (route: AppRoute) => void;
  redirectNotice?: string | null;
}

export function CitizenLoginPage({ onSuccess, onNavigate, redirectNotice }: CitizenLoginProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // First-time citizen profile completion after Google Sign-In
  const [pendingProfile, setPendingProfile] = useState<{
    email: string;
    displayName: string;
  } | null>(null);
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [village, setVillage] = useState('');

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await civicApi.signInCitizenWithGoogle();
      if (res.needsProfileCompletion) {
        setPendingProfile({
          email: res.firebaseIdentity.email,
          displayName: res.firebaseIdentity.displayName,
        });
        setFullName(res.firebaseIdentity.displayName);
      } else if (res.user) {
        onSuccess(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await civicApi.completeCitizenProfile({
        fullName,
        mobile,
        village,
      });
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your citizen profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] bg-slate-50 py-12 px-4 sm:px-6">
      <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
          <div className="flex items-center gap-2.5 pt-1">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <UserCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {pendingProfile ? 'Complete Citizen Profile' : 'Citizen Login'}
              </h1>
              <p className="text-sm text-slate-600">
                {pendingProfile
                  ? 'Add your mobile number and village name to finish setup'
                  : 'Sign in securely with your Google account via Firebase'}
              </p>
            </div>
          </div>
        </div>

        {redirectNotice && (
          <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-sm text-sky-900">
            {redirectNotice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        {pendingProfile ? (
          <form onSubmit={handleCompleteProfile} className="space-y-4">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              Verified Google Email: <span className="font-semibold">{pendingProfile.email}</span>
            </div>

            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Suresh Kumar"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <div>
              <label htmlFor="prof-mobile" className="block text-sm font-medium text-slate-700 mb-1.5">
                Mobile Number
              </label>
              <input
                id="prof-mobile"
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <div>
              <label htmlFor="prof-village" className="block text-sm font-medium text-slate-700 mb-1.5">
                Village Name
              </label>
              <input
                id="prof-village"
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="e.g. Rampur"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{loading ? 'Saving Profile...' : 'Save Profile & Open Dashboard'}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <GoogleGlyph />
              )}
              <span>{loading ? 'Signing In...' : 'Continue with Google'}</span>
            </button>

            <p className="text-xs text-slate-500 text-center leading-relaxed">
              Authenticated directly through Firebase Authentication and stored in Cloud Firestore.
            </p>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 space-y-2.5 text-sm text-center">
          <p className="text-slate-600">
            New resident?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
            >
              Register Citizen Profile
            </button>
          </p>
          <p className="text-slate-500 text-xs">
            Are you a Panchayat or Block Officer?{' '}
            <button
              type="button"
              onClick={() => onNavigate('admin-login')}
              className="font-semibold text-sky-700 hover:text-sky-800 underline underline-offset-2"
            >
              Go to Admin Login
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

interface CitizenRegisterProps {
  onSuccess: (user: AuthUser) => void;
  onNavigate: (route: AppRoute) => void;
}

export function CitizenRegisterPage({ onSuccess, onNavigate }: CitizenRegisterProps) {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [village, setVillage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const cleanMobile = mobile.replace(/[\s\-()+]/g, '');
    if (!/^\d{10,13}$/.test(cleanMobile)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (village.trim().length < 2) {
      setError('Please enter your village name.');
      return;
    }

    setLoading(true);
    try {
      const res = await civicApi.signInCitizenWithGoogle();
      if (!res.needsProfileCompletion && res.user) {
        onSuccess(res.user);
        return;
      }
      const savedUser = await civicApi.completeCitizenProfile({
        fullName: fullName.trim() || res.firebaseIdentity.displayName,
        mobile: cleanMobile,
        village: village.trim(),
      });
      onSuccess(savedUser);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Citizen Login</span>
          </button>
          <h1 className="font-display text-2xl font-bold text-slate-900">Citizen Registration</h1>
          <p className="text-sm text-slate-600">
            Enter your village details and verify with Google to create your Cloud Firestore profile.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Suresh Kumar"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-mobile" className="block text-sm font-medium text-slate-700 mb-1.5">
                Mobile Number
              </label>
              <input
                id="reg-mobile"
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <div>
              <label htmlFor="reg-village" className="block text-sm font-medium text-slate-700 mb-1.5">
                Village Name
              </label>
              <input
                id="reg-village"
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="e.g. Rampur"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <GoogleGlyph />}
            <span>{loading ? 'Creating Profile...' : 'Register & Verify with Google'}</span>
          </button>
        </form>

        <p className="text-sm text-center text-slate-600 pt-2 border-t border-slate-200">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
          >
            Sign In here
          </button>
        </p>
      </div>
    </div>
  );
}

interface AdminLoginProps {
  onSuccess: (user: AuthUser) => void;
  onNavigate: (route: AppRoute) => void;
}

export function AdminLoginPage({ onSuccess, onNavigate }: AdminLoginProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdminGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const adminUser = await civicApi.signInAdminWithGoogle();
      onSuccess(adminUser);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] bg-slate-50 py-12 px-4 sm:px-6">
      <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
          <div className="flex items-center gap-2.5 pt-1">
            <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">Administrator Login</h1>
              <p className="text-sm text-slate-600">
                Authorized Gram Panchayat &amp; Department Officers only
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900 leading-relaxed">
            Sign in with your authorized administrator Google account to manage complaints, assign
            departments, and initialize demonstration records in Cloud Firestore.
          </div>

          <button
            type="button"
            onClick={handleAdminGoogleSignIn}
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <GoogleGlyph />
            )}
            <span>{loading ? 'Verifying Authority Access...' : 'Sign In as Administrator with Google'}</span>
          </button>
        </div>

        <div className="pt-4 border-t border-slate-200 text-xs text-center text-slate-500">
          Are you a village resident?{' '}
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
          >
            Switch to Citizen Login
          </button>
        </div>
      </div>
    </div>
  );
}
