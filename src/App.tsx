import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar, type AppRoute } from './components/Navbar';
import { civicApi, type PublicStatsResponse } from './lib/api';
import { auth } from './lib/firebase';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminLoginPage, CitizenLoginPage, CitizenRegisterPage } from './pages/AuthPages';
import { CitizenDashboard } from './pages/CitizenDashboard';
import { HomePage } from './pages/HomePage';
import { ReportProblemPage } from './pages/ReportProblemPage';
import { TrackComplaintPage } from './pages/TrackComplaintPage';
import type { AuthUser, ProblemCategory } from './shared/civic';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [stats, setStats] = useState<PublicStatsResponse | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [reportCategory, setReportCategory] = useState<ProblemCategory>('Damaged Roads');
  const [trackId, setTrackId] = useState<string>('');
  const [loginNotice, setLoginNotice] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const data = await civicApi.getPublicStats();
      setStats(data);
    } catch {
      // Keep UI functional
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Restore Firebase Auth state cleanly on reload
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAuthUser(null);
        setAuthReady(true);
        return;
      }

      try {
        const adminUser = await civicApi.checkAdminAuthorization(fbUser.uid, fbUser.email);
        if (adminUser) {
          setAuthUser(adminUser);
          setAuthReady(true);
          return;
        }

        const citizenUser = await civicApi.fetchCitizenProfile(
          fbUser.uid,
          fbUser.email || '',
          fbUser.displayName || 'Citizen',
        );
        setAuthUser(citizenUser);
      } catch {
        setAuthUser(null);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleNavigate = (targetRoute: AppRoute, sectionId?: string) => {
    setLoginNotice(null);

    if (targetRoute === 'admin-dashboard' && authUser?.role !== 'admin') {
      setRoute('admin-login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (targetRoute === 'citizen-dashboard' && authUser?.role !== 'citizen') {
      setRoute('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setRoute(targetRoute);
    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectCategoryReport = (category: ProblemCategory) => {
    setReportCategory(category);
    handleNavigate('report');
  };

  const handleQuickTrack = (complaintId: string) => {
    setTrackId(complaintId);
    handleNavigate('track');
  };

  const handleCitizenAuthSuccess = (user: AuthUser) => {
    setAuthUser(user);
    setLoginNotice(null);
    setRoute('citizen-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminAuthSuccess = (user: AuthUser) => {
    setAuthUser(user);
    setLoginNotice(null);
    setRoute('admin-dashboard');
    fetchStats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await civicApi.signOutFirebase();
    setAuthUser(null);
    setRoute('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequireCitizenLogin = (message: string) => {
    setLoginNotice(message);
    setRoute('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        currentRoute={route}
        authUser={authReady ? authUser : null}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            stats={stats}
            loadingStats={loadingStats}
            onNavigate={handleNavigate}
            onSelectCategoryReport={handleSelectCategoryReport}
            onQuickTrack={handleQuickTrack}
          />
        )}

        {route === 'login' && (
          <CitizenLoginPage
            onSuccess={handleCitizenAuthSuccess}
            onNavigate={handleNavigate}
            redirectNotice={loginNotice}
          />
        )}

        {route === 'register' && (
          <CitizenRegisterPage
            onSuccess={handleCitizenAuthSuccess}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'admin-login' && (
          <AdminLoginPage
            onSuccess={handleAdminAuthSuccess}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'report' && (
          <ReportProblemPage
            user={authUser}
            initialCategory={reportCategory}
            onNavigate={handleNavigate}
            onRequireLogin={handleRequireCitizenLogin}
            onTrackId={handleQuickTrack}
            onComplaintCreated={fetchStats}
          />
        )}

        {route === 'track' && (
          <TrackComplaintPage initialComplaintId={trackId} stats={stats} />
        )}

        {route === 'citizen-dashboard' &&
          (authUser?.role === 'citizen' ? (
            <CitizenDashboard
              user={authUser}
              onNavigate={handleNavigate}
              onTrackId={handleQuickTrack}
            />
          ) : (
            <CitizenLoginPage
              onSuccess={handleCitizenAuthSuccess}
              onNavigate={handleNavigate}
              redirectNotice="Please sign in to access your Citizen Dashboard."
            />
          ))}

        {route === 'admin-dashboard' &&
          (authUser?.role === 'admin' ? (
            <AdminDashboard user={authUser} onDataChanged={fetchStats} />
          ) : (
            <AdminLoginPage
              onSuccess={handleAdminAuthSuccess}
              onNavigate={handleNavigate}
            />
          ))}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
