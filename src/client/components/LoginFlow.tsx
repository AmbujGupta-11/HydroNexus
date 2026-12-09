import React, { useState } from 'react';
import {
  ArrowLeft,
  Droplets,
  Eye,
  EyeOff,
  GraduationCap,
  HeartHandshake,
  Shield,
  Wrench,
} from 'lucide-react';
import type { MainRole, SubRole, UserProfile } from '../../shared/types';
import { apiFetch, setAuthToken } from '../api';

interface LoginFlowProps {
  hostels: string[];
  departments: string[];
  clubs: string[];
  allowedEmailDomain: string;
  onBackHome: () => void;
  onLoginSuccess: (user: UserProfile) => void;
}

interface FieldErrors {
  fullName?: string;
  email?: string;
  collegeId?: string;
  password?: string;
  hostel?: string;
  department?: string;
  clubName?: string;
}

export const LoginFlow: React.FC<LoginFlowProps> = ({
  hostels,
  departments,
  clubs,
  allowedEmailDomain,
  onBackHome,
  onLoginSuccess,
}) => {
  const [selectedMainRole, setSelectedMainRole] = useState<MainRole | null>(null);
  const [subRole, setSubRole] = useState<SubRole>('Student');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [password, setPassword] = useState('');
  const [hostel, setHostel] = useState(
    hostels.find((h) => h === "Boy's Hostel F-Block") || hostels[0] || ''
  );
  const [department, setDepartment] = useState(departments[0] || '');
  const [clubName, setClubName] = useState(clubs[0] || '');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const chooseMainRole = (role: MainRole) => {
    setSelectedMainRole(role);
    setFieldErrors({});
    setServerError(null);
    setPassword('');
    if (role === 'Hostel Resident') setSubRole('Student');
    else if (role === 'Warden and Maintenance') setSubRole('Warden');
    else if (role === 'Campus Sustainability Volunteer') setSubRole('Volunteer');
    else setSubRole('Admin');
  };

  const validateClient = (): boolean => {
    const errors: FieldErrors = {};
    const requiresEmail = subRole !== 'Warden' && subRole !== 'Maintenance';

    if (subRole === 'Volunteer' && !fullName.trim()) {
      errors.fullName = 'Full name is required.';
    }

    if (requiresEmail) {
      if (!email.trim()) {
        errors.email = 'College email is required.';
      } else if (!email.trim().toLowerCase().endsWith(allowedEmailDomain)) {
        errors.email = `Email must end with ${allowedEmailDomain}.`;
      }
    }

    if (!collegeId.trim()) {
      errors.collegeId = subRole === 'Admin' ? 'Admin ID is required.' : 'College ID is required.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    if (
      (subRole === 'Student' || subRole === 'Warden' || subRole === 'Maintenance') &&
      !hostel
    ) {
      errors.hostel = 'Please select a hostel from the dropdown.';
    }

    if (subRole === 'Faculty' && !department) {
      errors.department = 'Please select your department from the dropdown.';
    }

    if (subRole === 'Volunteer' && !clubName) {
      errors.clubName = 'Please select your sustainability club.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!selectedMainRole || !validateClient()) return;

    setSubmitting(true);
    try {
      const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          role: selectedMainRole,
          subRole,
          collegeId: collegeId.trim(),
          email: email.trim(),
          password,
          hostel,
          department,
          clubName,
          fullName: fullName.trim(),
        }),
      });
      setAuthToken(data.token);
      onLoginSuccess(data.user);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FA] text-[#062430]">
      <header className="relative bg-[#041821] text-white pb-14 pt-6 overflow-hidden">
        <img
          src="/assets/aistudio/image_00007890.png"
          alt="Water surface and underwater backdrop"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#03141C]/65 via-[#03141C]/45 to-[#03141C]/85"
        />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-transparent hover:bg-white/15 border border-white/40 text-sm font-medium text-white transition-colors cursor-pointer backdrop-blur-sm"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
          <div className="flex items-center gap-2 font-display font-bold text-lg">
            <Droplets className="w-5 h-5 text-cyan-200" aria-hidden="true" />
            <span>HydroNexus Login</span>
          </div>
          <div className="w-24 hidden sm:block" />
        </div>
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 mt-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Select your campus role to continue
          </h1>
          <p className="text-sm text-slate-200/90 mt-1">
            Accounts are pre-seeded from GLA University member records. Each role opens its
            dedicated dashboard.
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 -mt-6 pb-14 relative z-20">
        {!selectedMainRole ? (
          <div className="grid sm:grid-cols-2 gap-5">
            <button
              type="button"
              onClick={() => chooseMainRole('Hostel Resident')}
              className="text-left p-6 rounded-xl bg-white border border-sky-100 hover:border-[#0284C7] transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#0284C7]"
            >
              <div className="w-11 h-11 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center mb-4">
                <GraduationCap className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-[#0B2545] group-hover:text-[#0284C7] transition-colors">
                1. Hostel Resident
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Student or Faculty · Learn water-saving tips, take quizzes, record pledges,
                and report hostel leaks.
              </p>
            </button>

            <button
              type="button"
              onClick={() => chooseMainRole('Warden and Maintenance')}
              className="text-left p-6 rounded-xl bg-white border border-sky-100 hover:border-[#0284C7] transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#0284C7]"
            >
              <div className="w-11 h-11 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center mb-4">
                <Wrench className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-[#0B2545] group-hover:text-[#0284C7] transition-colors">
                2. Warden and Maintenance
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Warden or Maintenance Worker · Monitor hostel complaints, assign repairs,
                and update leak resolution status.
              </p>
            </button>

            <button
              type="button"
              onClick={() => chooseMainRole('Campus Sustainability Volunteer')}
              className="text-left p-6 rounded-xl bg-white border border-sky-100 hover:border-[#0284C7] transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#0284C7]"
            >
              <div className="w-11 h-11 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center mb-4">
                <HeartHandshake className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-[#0B2545] group-hover:text-[#0284C7] transition-colors">
                3. Campus Sustainability Volunteer
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Organise water conservation campaigns, publish daily challenges, and track
                student participation.
              </p>
            </button>

            <button
              type="button"
              onClick={() => chooseMainRole('Administrator')}
              className="text-left p-6 rounded-xl bg-white border border-sky-100 hover:border-[#0284C7] transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#0284C7]"
            >
              <div className="w-11 h-11 rounded-lg bg-sky-50 text-[#0284C7] flex items-center justify-center mb-4">
                <Shield className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-[#0B2545] group-hover:text-[#0284C7] transition-colors">
                4. Administrator
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Manage seeded users, oversee all campus leak reports, edit learning tips &amp;
                quizzes, and approve campaigns.
              </p>
            </button>
          </div>
        ) : (
          <div className="max-w-xl mx-auto bg-white rounded-xl border border-sky-100 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <p className="text-xs font-medium text-[#0284C7]">{selectedMainRole}</p>
                <h2 className="font-display text-xl font-bold text-[#0B2545] mt-0.5">
                  {subRole === 'Maintenance' ? 'Maintenance Worker' : subRole} Sign In
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedMainRole(null);
                  setServerError(null);
                  setFieldErrors({});
                }}
                className="text-xs font-semibold text-slate-600 hover:text-[#0284C7] px-3 py-1.5 rounded-lg border border-slate-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                Change role
              </button>
            </div>

            {/* Hostel Resident Sub-role Switch: Student or Faculty */}
            {selectedMainRole === 'Hostel Resident' && (
              <div className="mt-5">
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  Resident Sub-role
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
                  {(['Student', 'Faculty'] as SubRole[]).map((sr) => (
                    <button
                      key={sr}
                      type="button"
                      onClick={() => {
                        setSubRole(sr);
                        setFieldErrors({});
                        setServerError(null);
                      }}
                      className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                        subRole === sr
                          ? 'bg-white text-[#0B2545] shadow-sm'
                          : 'text-slate-600 hover:text-[#0B2545]'
                      }`}
                    >
                      {sr}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              {serverError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {serverError}
                </div>
              )}

              {/* Designation field inside Warden and Maintenance form */}
              {selectedMainRole === 'Warden and Maintenance' && (
                <div>
                  <label
                    htmlFor="login-designation"
                    className="block text-sm font-medium text-[#0B2545] mb-1.5"
                  >
                    Designation
                  </label>
                  <select
                    id="login-designation"
                    value={subRole}
                    onChange={(e) => {
                      setSubRole(e.target.value as SubRole);
                      setFieldErrors({});
                      setServerError(null);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
                  >
                    <option value="Warden">Warden</option>
                    <option value="Maintenance">Maintenance Worker</option>
                  </select>
                </div>
              )}

              {/* Volunteer Full Name */}
              {subRole === 'Volunteer' && (
                <div>
                  <label
                    htmlFor="login-fullname"
                    className="block text-sm font-medium text-[#0B2545] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="login-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0284C7]"
                  />
                  {fieldErrors.fullName && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.fullName}</p>
                  )}
                </div>
              )}

              {/* Email for Student, Faculty, Volunteer, Admin */}
              {subRole !== 'Warden' && subRole !== 'Maintenance' && (
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-sm font-medium text-[#0B2545] mb-1.5"
                  >
                    {subRole === 'Admin' ? 'Admin Email' : 'College Email'}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={`name${allowedEmailDomain}`}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0284C7]"
                  />
                  {fieldErrors.email && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
                  )}
                </div>
              )}

              {/* College ID / Admin ID */}
              <div>
                <label
                  htmlFor="login-college-id"
                  className="block text-sm font-medium text-[#0B2545] mb-1.5"
                >
                  {subRole === 'Admin' ? 'Admin ID' : 'College ID'}
                </label>
                <input
                  id="login-college-id"
                  type="text"
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  placeholder={
                    subRole === 'Admin' ? 'Enter your Admin ID' : 'Enter your College ID'
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 font-mono focus:outline-none focus:border-[#0284C7]"
                />
                {fieldErrors.collegeId && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.collegeId}</p>
                )}
              </div>

              {/* Hostel Dropdown for Student, Warden, Maintenance */}
              {(subRole === 'Student' ||
                subRole === 'Warden' ||
                subRole === 'Maintenance') && (
                <div>
                  <label
                    htmlFor="login-hostel"
                    className="block text-sm font-medium text-[#0B2545] mb-1.5"
                  >
                    Hostel Name
                  </label>
                  <select
                    id="login-hostel"
                    value={hostel}
                    onChange={(e) => setHostel(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
                  >
                    <option value="">Select hostel...</option>
                    {hostels.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.hostel && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.hostel}</p>
                  )}
                </div>
              )}

              {/* Department Dropdown for Faculty */}
              {subRole === 'Faculty' && (
                <div>
                  <label
                    htmlFor="login-department"
                    className="block text-sm font-medium text-[#0B2545] mb-1.5"
                  >
                    Department
                  </label>
                  <select
                    id="login-department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
                  >
                    <option value="">Select department...</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.department && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.department}</p>
                  )}
                </div>
              )}

              {/* Sustainability Club Dropdown for Volunteer */}
              {subRole === 'Volunteer' && (
                <div>
                  <label
                    htmlFor="login-club"
                    className="block text-sm font-medium text-[#0B2545] mb-1.5"
                  >
                    Sustainability Club Name
                  </label>
                  <select
                    id="login-club"
                    value={clubName}
                    onChange={(e) => setClubName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#0284C7]"
                  >
                    <option value="">Select club...</option>
                    {clubs.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.clubName && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.clubName}</p>
                  )}
                </div>
              )}

              {/* Password */}
              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[#0B2545] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0284C7]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Verifying GLA University record...'
                  : `Sign in to ${subRole === 'Maintenance' ? 'Maintenance' : subRole} Dashboard`}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
