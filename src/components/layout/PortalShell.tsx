import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BellRing,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MoreHorizontal,
  Search,
  Settings,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { NotificationItem, StudentNavPage, TeacherNavPage } from '../../types/academic';
import { formatShortDate } from '../../utils/academicLogic';
import { Avatar, BrandMark } from '../ui/Primitives';

interface NavItem<T extends string> {
  id: T;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function PortalShell({
  role,
  activePage,
  onNavigate,
  onNotificationClick,
  pageTitle,
  breadcrumbs,
  globalSearch,
  onGlobalSearchChange,
  headerAction,
  children,
}: {
  role: 'teacher' | 'student';
  activePage: string;
  onNavigate: (page: string) => void;
  onNotificationClick?: (notif: NotificationItem) => void;
  pageTitle: string;
  breadcrumbs: string[];
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const {
    account,
    mode,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    browserPushStatus,
    requestBrowserPushPermission,
    logout,
    enterPreview,
    students,
    submissions,
    currentStudentProfile,
    switchPreviewStudent,
  } = useCampus();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const visibleNotifs = notifications.filter((n) => {
    if (role === 'teacher') {
      return n.recipientRole === 'teacher' || (n.recipientRole === 'all' && n.type === 'announcement');
    }
    return (
      n.recipientRole === 'all' ||
      (n.recipientRole === 'student' &&
        ((!n.recipientUid && !n.recipientId) ||
          n.recipientUid === account?.uid ||
          (currentStudentProfile?.id && n.recipientId === currentStudentProfile.id)))
    );
  });
  const unreadCount = visibleNotifs.filter((n) => !n.read).length;
  const pendingReviewCount = submissions.filter((s) => s.evaluationStatus === 'pending_review').length;

  const teacherNav: Array<NavItem<TeacherNavPage>> = [
    { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
    { id: 'assignments', label: 'Assignments', shortLabel: 'Tasks', icon: FolderKanban },
    {
      id: 'submitted_assignments',
      label: 'Submitted Assignments',
      shortLabel: 'Submitted',
      icon: ClipboardCheck,
      badge: pendingReviewCount,
    },
    { id: 'forms', label: 'Forms', shortLabel: 'Forms', icon: FileSpreadsheet },
    { id: 'announcements', label: 'Announcements', shortLabel: 'Notices', icon: Megaphone },
    { id: 'students', label: 'Students', shortLabel: 'Students', icon: Users },
    { id: 'reports', label: 'Analytics', shortLabel: 'Analytics', icon: BarChart3 },
    { id: 'staff', label: 'Staff & Admins', shortLabel: 'Staff', icon: ShieldCheck },
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
  ];

  // Strictly 5 classic Student Portal pages (Notifications live in the header Bell + push alerts)
  const studentNav: Array<NavItem<StudentNavPage>> = [
    { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
    { id: 'assignments', label: 'Assignments', shortLabel: 'Assignments', icon: ClipboardCheck },
    { id: 'forms', label: 'Forms', shortLabel: 'Forms', icon: FileSpreadsheet },
    { id: 'results', label: 'Results', shortLabel: 'Results', icon: Award },
    { id: 'profile', label: 'Profile', shortLabel: 'Profile', icon: UserCircle },
  ];

  const navItems = role === 'teacher' ? teacherNav : studentNav;
  const teacherMobilePrimaryIds = ['dashboard', 'assignments', 'submitted_assignments', 'forms'];

  const mobilePrimaryItems =
    role === 'student'
      ? studentNav
      : navItems.filter((item) => teacherMobilePrimaryIds.includes(item.id));
  const mobileOverflowItems =
    role === 'student'
      ? []
      : navItems.filter((item) => !teacherMobilePrimaryIds.includes(item.id));
  const isOverflowActive = mobileOverflowItems.some((item) => item.id === activePage);

  const handleNavClick = (id: string) => {
    onNavigate(id);
    setMobileOpen(false);
    setMoreOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  };

  const handleOpenNotifItem = (n: NotificationItem) => {
    setNotifOpen(false);
    if (onNotificationClick) {
      onNotificationClick(n);
    } else {
      void markNotificationRead(n.id);
    }
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-white border-r border-[#DCE7F7]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#E5EEFA] shrink-0">
        <BrandMark compact={collapsed && !isMobile} />
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="p-1.5 rounded-lg text-[#476285] hover:bg-[#EFF6FF]"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-[#6B82A3] hover:text-[#0F274A] hover:bg-[#EFF6FF] transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {(!collapsed || isMobile) && (
        <div className="px-4 pt-4 pb-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B82A3]">
            {role === 'teacher' ? 'Teacher & Admin Portal' : 'Student Portal'}
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] text-white shadow-xs'
                  : 'text-[#39557D] hover:bg-[#EFF6FF] hover:text-[#0F274A]'
              } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              {(!collapsed || isMobile) && (
                <>
                  <span className="flex-1 text-left truncate whitespace-nowrap">{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span
                      className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                        active ? 'bg-white/20 text-white' : 'bg-[#DBEAFE] text-[#1D4ED8]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Mode Switcher & User Card */}
      <div className="p-3 border-t border-[#E5EEFA] shrink-0">
        {mode === 'preview' && (!collapsed || isMobile) && (
          <div className="mb-2.5 p-2.5 rounded-lg bg-[#EFF6FF] border border-[#DCE7F7]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-medium text-[#476285]">Preview Workspace</span>
              <button
                type="button"
                onClick={() => enterPreview(role === 'teacher' ? 'student' : 'teacher')}
                className="text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
              >
                Switch to {role === 'teacher' ? 'Student' : 'Teacher'}
              </button>
            </div>
            {role === 'student' && students.length > 0 && (
              <select
                aria-label="Preview student account"
                value={currentStudentProfile?.id || ''}
                onChange={(e) => switchPreviewStudent(e.target.value)}
                className="w-full px-2 py-1 text-xs rounded-md bg-white border border-[#C7D7EE] text-[#0F274A]"
              >
                {students.slice(0, 6).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className={`flex items-center gap-2.5 ${collapsed && !isMobile ? 'justify-center flex-col' : ''}`}>
          <Avatar src={account?.photoUrl} name={account?.displayName || 'User'} size="sm" />
          {(!collapsed || isMobile) && (
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-[#0F274A] truncate">
                {account?.displayName || 'Campus User'}
              </div>
              <div className="text-[11px] text-[#6B82A3] truncate">
                {role === 'teacher' ? 'Instructor · Admin' : currentStudentProfile?.studentId || 'Student'}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Sign out"
            title="Sign Out"
            className="p-1.5 rounded-lg text-[#B91C1C] hover:bg-[#FEE2E2]/60 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  // Student Portal always displays its header (containing Notification Bell + Push controls);
  // Teacher Portal scopes the global header strictly to Dashboard.
  const showHeader = role === 'student' || activePage === 'dashboard';

  return (
    <div className="min-h-screen flex bg-[#F4F7FC] text-[#0F274A]">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${collapsed ? 'w-[72px]' : 'w-[264px]'}`}>
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#08142B]/55" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[264px] max-w-[85vw] h-full z-10">{renderSidebarContent(true)}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {showHeader && (
          <header className="sticky top-0 z-30 h-14 lg:h-16 px-4 sm:px-6 flex items-center justify-between gap-4 bg-white/95 backdrop-blur-sm border-b border-[#DCE7F7]">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-2 rounded-lg text-[#39557D] hover:bg-[#EFF6FF]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#6B82A3]">
                  {breadcrumbs.map((b, idx) => (
                    <React.Fragment key={b}>
                      {idx > 0 && <span aria-hidden="true">/</span>}
                      <span className="truncate">{b}</span>
                    </React.Fragment>
                  ))}
                </div>
                <h1 className="font-display text-[16px] sm:text-[18px] font-bold tracking-tight text-[#0F274A] truncate leading-tight">
                  {pageTitle}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Search Input (Dashboard or Teacher Portal) */}
              {(role === 'teacher' || activePage === 'dashboard' || activePage === 'assignments') && (
                <div className="hidden md:flex items-center relative w-56 lg:w-64">
                  <Search className="w-4 h-4 text-[#7D95B5] absolute left-3 pointer-events-none" />
                  <input
                    type="search"
                    value={globalSearch}
                    onChange={(e) => onGlobalSearchChange(e.target.value)}
                    placeholder={role === 'teacher' ? 'Search assignments, students…' : 'Search assignments…'}
                    aria-label="Global search"
                    className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#F4F7FC] border border-[#DCE7F7] rounded-lg text-[#0F274A] placeholder:text-[#7D95B5] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                  />
                </div>
              )}

              {headerAction && <div className="hidden sm:flex items-center">{headerAction}</div>}

              {/* Notifications Bell + Push Alerts Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative p-2 rounded-lg text-[#39557D] bg-[#F4F7FC] hover:bg-[#EFF6FF] border border-[#DCE7F7] transition-colors cursor-pointer"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1D4ED8] text-white text-[10px] font-mono font-semibold flex items-center justify-center shadow-xs">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#DCE7F7] rounded-xl shadow-xl overflow-hidden z-40">
                    <div className="px-4 py-3 border-b border-[#E5EEFA] bg-[#F8FBFF] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#0F274A]">Notifications</span>
                        {unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-[#DBEAFE] text-[#1D4ED8] font-mono text-[10px] font-bold">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    {browserPushStatus === 'default' && (
                      <div className="px-4 py-2.5 bg-[#EFF6FF] border-b border-[#DBEAFE] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <BellRing className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                          <span className="text-[11.5px] font-medium text-[#1E3A6B] truncate">
                            Enable instant browser push alerts
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void requestBrowserPushPermission()}
                          className="px-2.5 py-1 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                        >
                          Enable
                        </button>
                      </div>
                    )}

                    <div className="max-h-80 overflow-y-auto divide-y divide-[#EFF5FF]">
                      {visibleNotifs.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleOpenNotifItem(n)}
                          className={`w-full text-left px-4 py-3 hover:bg-[#F4F7FC] transition-colors cursor-pointer ${
                            !n.read ? 'bg-[#EFF6FF]/75' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0F274A] leading-snug">
                              {n.title}
                            </span>
                            {!n.read && <span className="w-2 h-2 mt-1 rounded-full bg-[#1D4ED8] shrink-0" />}
                          </div>
                          <p className="mt-0.5 text-xs text-[#476285] line-clamp-2">{n.message}</p>
                          <div className="mt-1.5 flex items-center justify-between text-[10.5px]">
                            <span className="font-mono text-[#6B82A3]">{formatShortDate(n.createdAt)}</span>
                            <span className="font-semibold text-[#1D4ED8]">Open →</span>
                          </div>
                        </button>
                      ))}
                      {visibleNotifs.length === 0 && (
                        <div className="px-4 py-8 text-center text-xs text-[#6B82A3]">
                          You are all caught up.
                        </div>
                      )}
                    </div>

                    <div className="px-4 py-2.5 border-t border-[#E5EEFA] bg-[#F8FBFF] flex items-center justify-between">
                      {role === 'teacher' ? (
                        <button
                          type="button"
                          onClick={() => handleNavClick('submitted_assignments')}
                          className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          View submitted assignments →
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#526F99]">
                          Tap any notification to jump directly to its task
                        </span>
                      )}
                      {browserPushStatus === 'granted' && (
                        <span className="text-[10.5px] font-mono font-semibold text-[#15803D]">
                          Push Active
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  aria-label="Open profile menu"
                  className="flex items-center gap-2 p-1 rounded-lg hover:bg-[#EFF6FF] transition-colors cursor-pointer"
                >
                  <Avatar src={account?.photoUrl} name={account?.displayName || 'User'} size="sm" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white border border-[#DCE7F7] rounded-xl shadow-lg overflow-hidden z-40">
                    <div className="px-4 py-3 border-b border-[#E5EEFA]">
                      <p className="text-sm font-semibold text-[#0F274A] truncate">
                        {account?.displayName}
                      </p>
                      <p className="text-xs text-[#6B82A3] truncate">{account?.email}</p>
                    </div>
                    <div className="p-1.5">
                      {mode === 'preview' && (
                        <button
                          type="button"
                          onClick={() => {
                            enterPreview(role === 'teacher' ? 'student' : 'teacher');
                            setProfileOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#39557D] hover:bg-[#EFF6FF] rounded-lg cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4" />
                          Switch to {role === 'teacher' ? 'Student' : 'Teacher'} Portal
                        </button>
                      )}
                      {role === 'student' && (
                        <button
                          type="button"
                          onClick={() => handleNavClick('profile')}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#39557D] hover:bg-[#EFF6FF] rounded-lg cursor-pointer"
                        >
                          <UserCircle className="w-4 h-4" />
                          Profile
                        </button>
                      )}
                      {role === 'teacher' && (
                        <button
                          type="button"
                          onClick={() => handleNavClick('settings')}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#39557D] hover:bg-[#EFF6FF] rounded-lg cursor-pointer"
                        >
                          <Settings className="w-4 h-4" />
                          Portal Settings
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          void logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#B91C1C] hover:bg-[#FEE2E2]/60 rounded-lg cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>
        )}

        {/* Main Scroll Viewport (pb-24 on mobile clears the fixed bottom bar) */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:py-6">
          {children}
        </main>
      </div>

      {/* Teacher Mobile "More" Bottom Sheet for Extra Routes */}
      {moreOpen && role === 'teacher' && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          <div className="fixed inset-0 bg-[#08142B]/50" onClick={() => setMoreOpen(false)} />
          <div className="relative z-10 bg-white border-t border-[#DCE7F7] rounded-t-2xl p-4 pb-6 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EEFA]">
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar src={account?.photoUrl} name={account?.displayName || 'User'} size="sm" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0F274A] truncate">{account?.displayName}</div>
                  <div className="text-[11px] text-[#526F99] truncate">{account?.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close more menu"
                className="p-1.5 rounded-lg text-[#526F99] hover:bg-[#EFF6FF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {mobileOverflowItems.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-[#F8FBFF] text-[#0F274A] border-[#DCE7F7] hover:bg-[#EFF6FF]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate flex-1 text-left">{item.label}</span>
                    {item.badge && item.badge > 0 ? (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                          active ? 'bg-white/25 text-white' : 'bg-[#DBEAFE] text-[#1D4ED8]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                void logout();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#B91C1C]"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-sm border-t border-[#DCE7F7] grid grid-cols-5 items-center px-1 shadow-[0_-4px_16px_rgba(15,39,74,0.06)]"
      >
        {mobilePrimaryItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 h-full px-1 transition-colors cursor-pointer ${
                active ? 'text-[#1D4ED8]' : 'text-[#526F99] hover:text-[#0F274A]'
              }`}
            >
              <div className="relative">
                <Icon className="w-[18px] h-[18px]" />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#1D4ED8] text-white text-[9px] font-mono font-bold flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                ) : null}
              </div>
              <span className="text-[10px] font-semibold truncate max-w-full">
                {item.shortLabel || item.label}
              </span>
              {active && <span className="absolute top-0 left-3 right-3 h-0.5 bg-[#1D4ED8] rounded-full" />}
            </button>
          );
        })}

        {role === 'teacher' && (
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`relative flex flex-col items-center justify-center gap-1 h-full px-1 transition-colors cursor-pointer ${
              moreOpen || isOverflowActive ? 'text-[#1D4ED8]' : 'text-[#526F99] hover:text-[#0F274A]'
            }`}
          >
            <MoreHorizontal className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-semibold">More</span>
            {(moreOpen || isOverflowActive) && (
              <span className="absolute top-0 left-3 right-3 h-0.5 bg-[#1D4ED8] rounded-full" />
            )}
          </button>
        )}
      </nav>
    </div>
  );
}
