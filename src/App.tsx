import { useEffect, useState } from 'react';
import type { UserProfile } from './shared/types';
import { apiFetch, getAuthToken, setAuthToken } from './client/api';
import { HomePage } from './client/components/HomePage';
import { LoginFlow } from './client/components/LoginFlow';
import { StudentDashboard } from './client/components/dashboards/StudentDashboard';
import { FacultyDashboard } from './client/components/dashboards/FacultyDashboard';
import { WardenDashboard } from './client/components/dashboards/WardenDashboard';
import { MaintenanceDashboard } from './client/components/dashboards/MaintenanceDashboard';
import { VolunteerDashboard } from './client/components/dashboards/VolunteerDashboard';
import { AdminDashboard } from './client/components/dashboards/AdminDashboard';

interface PublicMeta {
  allowedEmailDomain: string;
  hostels: Array<{ id: number; name: string }>;
  departments: Array<{ id: number; name: string }>;
  clubs: string[];
  totals: {
    tipsCount: number;
    pledgesCount: number;
    resolvedLeaksCount: number;
    activeCampaignsCount: number;
  };
}

type ViewMode = 'home' | 'login' | 'dashboard';

const ROLE_ROUTE_MAP: Record<UserProfile['sub_role'], string> = {
  Student: '/student',
  Faculty: '/faculty',
  Warden: '/warden',
  Maintenance: '/maintenance',
  Volunteer: '/volunteer',
  Admin: '/admin',
};

export default function App() {
  const [view, setView] = useState<ViewMode>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [meta, setMeta] = useState<PublicMeta | null>(null);
  const [routeBlockedMsg, setRouteBlockedMsg] = useState<string | null>(null);
  const [restoringSession, setRestoringSession] = useState<boolean>(() => Boolean(getAuthToken()));

  useEffect(() => {
    apiFetch<PublicMeta>('/api/public/meta')
      .then((data) => setMeta(data))
      .catch(() => {
        // Fallback defaults if meta fetch fails momentarily
      });
  }, []);

  useEffect(() => {
    const existingToken = getAuthToken();
    if (!existingToken) {
      setRestoringSession(false);
      return;
    }
    apiFetch<{ user: UserProfile }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        setView('dashboard');
      })
      .catch(() => {
        setAuthToken(null);
        setUser(null);
      })
      .finally(() => {
        setRestoringSession(false);
      });
  }, []);

  // Enforce role-based dashboard route guard (Test Case 6: student trying to open /admin is blocked!)
  useEffect(() => {
    if (restoringSession) return;

    const checkRouteGuard = () => {
      const path = window.location.pathname;
      const protectedPrefixes = ['/student', '/faculty', '/warden', '/maintenance', '/volunteer', '/admin'];
      const matched = protectedPrefixes.find((p) => path.startsWith(p));
      if (!matched) {
        setRouteBlockedMsg(null);
        return;
      }

      if (!user) {
        window.history.replaceState(null, '', '/');
        setView('login');
        setRouteBlockedMsg('Please sign in to access your role dashboard.');
        return;
      }

      const expectedPrefix = ROLE_ROUTE_MAP[user.sub_role];
      if (matched !== expectedPrefix) {
        window.history.replaceState(null, '', expectedPrefix);
        setRouteBlockedMsg(
          `Access denied: "${user.sub_role}" accounts cannot open ${matched}. Redirected to ${expectedPrefix}.`
        );
      }
    };

    checkRouteGuard();
    window.addEventListener('popstate', checkRouteGuard);
    return () => window.removeEventListener('popstate', checkRouteGuard);
  }, [user, restoringSession]);

  const handleLoginSuccess = (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    setRouteBlockedMsg(null);
    setView('dashboard');
    const targetPath = ROLE_ROUTE_MAP[loggedInUser.sub_role] || '/';
    window.history.pushState(null, '', targetPath);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setRouteBlockedMsg(null);
    setView('home');
    window.history.pushState(null, '', '/');
  };

  const hostelNames = meta?.hostels.map((h) => h.name) ?? [
    'Kalpana Chawla Hostel',
    'Ganga Hostel',
    'Yamuna Hostel',
    'Godavari Hostel',
    'Wings Hostel-1',
    'Wings Hostel-2',
    "Boy's Hostel A-Block",
    "Boy's Hostel B-Block",
    "Boy's Hostel C-Block",
    "Boy's Hostel D-Block",
    "Boy's Hostel E-Block",
    "Boy's Hostel F-Block",
    "Boy's Hostel G-Block",
    "Boy's Hostel H-Block",
  ];

  const departmentNames = meta?.departments.map((d) => d.name) ?? [
    'Computer Engineering & Applications',
    'Electronics & Communication',
    'Mechanical Engineering',
    'Civil Engineering',
    'Biotechnology',
    'Institute of Business Management',
  ];

  const clubNames = meta?.clubs ?? [
    'Jal Rakshak Club',
    'GLA Eco-Warriors',
    'Green Campus Society',
    'NSS Water Wing',
  ];

  if (restoringSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F1DE] text-[#0B2545] text-sm font-medium">
        Restoring HydroNexus session...
      </div>
    );
  }

  if (view === 'dashboard' && user) {
    return (
      <>
        {routeBlockedMsg && (
          <div
            role="alert"
            className="bg-red-700 text-white text-xs font-medium px-4 py-2 text-center"
          >
            {routeBlockedMsg}
          </div>
        )}
        {user.sub_role === 'Student' && (
          <StudentDashboard user={user} hostels={hostelNames} onLogout={handleLogout} />
        )}
        {user.sub_role === 'Faculty' && (
          <FacultyDashboard user={user} hostels={hostelNames} onLogout={handleLogout} />
        )}
        {user.sub_role === 'Warden' && (
          <WardenDashboard user={user} onLogout={handleLogout} />
        )}
        {user.sub_role === 'Maintenance' && (
          <MaintenanceDashboard user={user} onLogout={handleLogout} />
        )}
        {user.sub_role === 'Volunteer' && (
          <VolunteerDashboard user={user} hostels={hostelNames} onLogout={handleLogout} />
        )}
        {user.sub_role === 'Admin' && (
          <AdminDashboard
            user={user}
            hostels={hostelNames}
            departments={departmentNames}
            clubs={clubNames}
            onLogout={handleLogout}
          />
        )}
      </>
    );
  }

  if (view === 'login') {
    return (
      <LoginFlow
        hostels={hostelNames}
        departments={departmentNames}
        clubs={clubNames}
        allowedEmailDomain={meta?.allowedEmailDomain || '@gla.ac.in'}
        onBackHome={() => {
          setView('home');
          window.history.pushState(null, '', '/');
        }}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <HomePage
      meta={meta}
      onStartLogin={() => {
        setView('login');
        window.history.pushState(null, '', '/login');
      }}
    />
  );
}
