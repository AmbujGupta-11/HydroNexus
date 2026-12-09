import React, { useState } from 'react';
import { Bell, Droplets, LogOut, Menu, X } from 'lucide-react';
import type { NotificationRecord, UserProfile } from '../../shared/types';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface DashboardShellProps {
  user: UserProfile;
  navItems: NavItem[];
  activeSection: string;
  onSelectSection: (id: string) => void;
  notifications: NotificationRecord[];
  onMarkAllRead: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'HN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  user,
  navItems,
  activeSection,
  onSelectSection,
  notifications,
  onMarkAllRead,
  onLogout,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const activeNav = navItems.find((n) => n.id === activeSection);
  const initials = getInitials(user.full_name);

  return (
    <div className="dashboard-theme min-h-screen flex bg-[#F4F1DE] text-[#0B2545]">
      {/* Mobile drawer overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B2545]/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Abyss Navigation Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B2545] text-[#F4F1DE] border-r border-white/10 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5 font-display font-bold text-lg text-[#F4F1DE] whitespace-nowrap">
            <span className="w-8 h-8 rounded-lg bg-[#13315C] border border-[#8EE3EF]/30 flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4 text-[#8EE3EF]" aria-hidden="true" />
            </span>
            <span>HydroNexus</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-[#8EE3EF] hover:text-[#F4F1DE] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Summary with Foam Avatar */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center gap-3">
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-full bg-[#8EE3EF] text-[#0B2545] font-display font-bold text-sm flex items-center justify-center shrink-0"
          >
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F4F1DE] truncate">{user.full_name}</p>
            <p className="text-xs text-[#8EE3EF]/90 mt-0.5 truncate">
              {user.sub_role} · {user.college_id}
            </p>
            {(user.hostel || user.department || user.club_name) && (
              <p className="text-[11px] text-[#F4F1DE]/70 mt-0.5 truncate">
                {user.hostel || user.department || user.club_name}
              </p>
            )}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Dashboard sections">
          {navItems.map((item) => {
            const isActive = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  setMobileMenuOpen(false);
                  setNotifOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer text-left ${
                  isActive
                    ? 'bg-[#1D9FB8] text-white font-semibold'
                    : 'text-[#F4F1DE]/80 hover:bg-[#13315C] hover:text-[#F4F1DE]'
                }`}
              >
                <span className={`shrink-0 ${isActive ? 'text-white' : 'text-[#8EE3EF]'}`}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-[#F4F1DE]/80 hover:text-[#FCE6DF] hover:bg-[#A2462C]/30 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0 text-[#8EE3EF]" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F4F1DE]">
        <header className="sticky top-0 z-30 h-16 bg-[#0B2545] text-[#F4F1DE] border-b border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#8EE3EF] hover:text-[#F4F1DE] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[#8EE3EF] truncate">
                {user.sub_role} Workspace
              </p>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#F4F1DE] truncate">
                {activeNav?.label || 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs font-semibold text-[#8EE3EF] px-2.5 py-1 bg-[#13315C] border border-[#8EE3EF]/25 rounded-md whitespace-nowrap">
              {user.sub_role}
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Toggle notifications"
                className="relative p-2 text-[#F4F1DE] hover:text-[#8EE3EF] rounded-lg hover:bg-[#13315C] transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#1D9FB8] text-white text-[10px] font-mono font-bold rounded-full flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[rgba(11,37,69,0.14)] rounded-xl shadow-lg p-4 z-50 text-[#0B2545]">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[rgba(11,37,69,0.14)]">
                    <span className="font-display text-sm font-bold text-[#0B2545]">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onMarkAllRead();
                        }}
                        className="text-xs font-semibold text-[#1D9FB8] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="mt-2 max-h-72 overflow-y-auto divide-y divide-[rgba(11,37,69,0.14)]">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-xs text-[#5C7893] text-center">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`py-2.5 text-xs ${
                            n.is_read ? 'text-[#5C7893]' : 'text-[#0B2545] font-medium'
                          }`}
                        >
                          <p>{n.message}</p>
                          <p className="text-[11px] text-[#5C7893] mt-1 font-mono tabular-nums">
                            {n.created_at}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F4F1DE] bg-[#13315C] hover:bg-[#1D9FB8] border border-white/15 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {children}
        </main>

        <footer className="bg-[#0B2545] text-[#F4F1DE] border-t border-white/10 px-4 sm:px-6 py-4 mt-8">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
            <span className="text-[#F4F1DE]/90">
              HydroNexus · GLA University, Mathura · Campus Water Conservation Portal
            </span>
            <span className="text-[#8EE3EF] font-medium">
              Every drop conserved strengthens our campus
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};
