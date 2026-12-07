import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import {
  FlaskConical,
  Package,
  FileCheck2,
  ListTodo,
  LogOut,
  Activity,
  FolderKanban,
  Building2,
  FileText,
  Users,
  Calculator,
  ClipboardCheck,
  Menu,
  X,
  Bell,
  CheckCheck,
  User,
  ShieldCheck,
  ChevronDown,
  ExternalLink,
  Check,
  Gauge,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../api/client';

export const LIMSLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, activeMembership, setActiveMembership, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const roleDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifDropdown(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(event.target as Node)) {
        setShowRoleDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const [listRes, countRes] = await Promise.all([
        apiClient.request<any>('/api/v1/communications/notifications/'),
        apiClient.request<any>('/api/v1/communications/notifications/unread-count/'),
      ]);
      const items = listRes.results || listRes || [];
      setNotifications(items);
      setUnreadCount(countRes.unread_count ?? 0);
    } catch {
      // Background poll silently fails if not authenticated
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await apiClient.request('/api/v1/communications/notifications/mark-all-read/', { method: 'POST' });
      fetchNotifications();
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    setShowUserDropdown(false);
    await logout();
    navigate('/login');
  };

  const isSuperAdmin = user?.memberships?.some(
    (m) => m.is_active && m.role.role_type === 'SUPER_ADMIN'
  );

  const activeRoleType = activeMembership?.role?.role_type || '';

  // Step-by-step Laboratory Operational Pipeline
  const dashboardItem = { name: 'Dashboard Overview', path: '/lims/dashboard', icon: Activity, show: true };

  const workflowSteps = [
    {
      step: '1',
      name: 'Vendors & Suppliers',
      path: '/lims/vendors',
      icon: Building2,
      show: ['SUPER_ADMIN', 'FACILITY_MANAGER', 'LAB_MANAGER', 'SAMPLE_CLERK'].includes(activeRoleType),
    },
    {
      step: '2',
      name: 'Projects & Material Grades',
      path: '/lims/projects',
      icon: FolderKanban,
      show: ['SUPER_ADMIN', 'FACILITY_MANAGER', 'LAB_MANAGER', 'SAMPLE_CLERK', 'REPORT_COORDINATOR'].includes(activeRoleType),
    },
    {
      step: '3',
      name: 'Sample Registry',
      path: '/lims/samples',
      icon: Package,
      show: true,
    },
    {
      step: '4',
      name: 'Intake & Inspection',
      path: '/lims/receipt',
      icon: FileCheck2,
      show: ['SUPER_ADMIN', 'FACILITY_MANAGER', 'LAB_MANAGER', 'SAMPLE_CLERK', 'INSPECTOR'].includes(activeRoleType),
    },
    {
      step: '5',
      name: 'Work Orders',
      path: '/lims/work-orders',
      icon: ListTodo,
      show: ['SUPER_ADMIN', 'FACILITY_MANAGER', 'LAB_MANAGER', 'LAB_TECHNICIAN', 'QA_REVIEWER'].includes(activeRoleType),
    },
    {
      step: '6',
      name: 'Results & Calculations',
      path: '/lims/results',
      icon: Calculator,
      show: ['SUPER_ADMIN', 'LAB_MANAGER', 'LAB_TECHNICIAN', 'QA_REVIEWER', 'AUTHORIZED_APPROVER'].includes(activeRoleType),
    },
    {
      step: '7',
      name: 'Quality Assurance & Approvals',
      path: '/lims/qa-review',
      icon: ClipboardCheck,
      show: ['SUPER_ADMIN', 'LAB_MANAGER', 'QA_REVIEWER', 'AUTHORIZED_APPROVER'].includes(activeRoleType),
    },
    {
      step: '8',
      name: 'Quality Test Certificates',
      path: '/lims/reports',
      icon: FileText,
      show: ['SUPER_ADMIN', 'FACILITY_MANAGER', 'LAB_MANAGER', 'QA_REVIEWER', 'AUTHORIZED_APPROVER', 'REPORT_COORDINATOR'].includes(activeRoleType),
    },
  ].filter((item) => item.show);

  const governanceItems = [
    {
      name: 'Testing Standards (ISO)',
      path: '/lims/tests',
      icon: FlaskConical,
      show: ['SUPER_ADMIN', 'LAB_MANAGER', 'LAB_TECHNICIAN', 'QA_REVIEWER'].includes(activeRoleType),
    },
    {
      name: 'Instrument Calibration',
      path: '/lims/instruments',
      icon: Gauge,
      show: ['SUPER_ADMIN', 'LAB_MANAGER', 'QA_REVIEWER'].includes(activeRoleType),
    },
    {
      name: 'User & Personnel Access',
      path: '/lims/users',
      icon: Users,
      show: isSuperAdmin,
    },
  ].filter((item) => item.show);

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="space-y-4 flex-1">
      {/* 1. Dashboard */}
      <div>
        <NavLink
          to={dashboardItem.path}
          end
          onClick={onItemClick}
          className={({ isActive }) =>
            `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs sm:text-sm transition-all ${
              isActive
                ? 'bg-white/12 text-white font-semibold border-l-4 border-[#D75D36] shadow-sm'
                : 'text-slate-300 hover:bg-white/8 hover:text-white font-medium'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Activity className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 transition-colors ${isActive ? 'text-[#D75D36]' : 'text-slate-400 group-hover:text-slate-200'}`} />
              <span className="truncate">{dashboardItem.name}</span>
            </>
          )}
        </NavLink>
      </div>

      {/* 2. Step-by-Step Workflow Pipeline */}
      <div className="space-y-1">
        <div className="px-3 pb-1 pt-1 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Step-by-Step Workflow
          </span>
          <span className="text-[9px] font-semibold text-[#D75D36] uppercase tracking-wider bg-[#D75D36]/10 px-1.5 py-0.5 rounded border border-[#D75D36]/20">
            R-01 Flow
          </span>
        </div>

        {workflowSteps.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/lims/samples'}
              onClick={onItemClick}
              className={({ isActive }) =>
                `group flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${
                  isActive
                    ? 'bg-white/12 text-white font-bold border-l-4 border-[#D75D36] shadow-sm'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white font-medium'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`w-5 h-5 rounded-md text-[10px] font-mono font-bold flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#D75D36] text-white shadow-2xs'
                        : 'bg-slate-800 text-slate-400 border border-slate-700 group-hover:text-white group-hover:border-slate-600'
                    }`}
                  >
                    {item.step}
                  </span>
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive ? 'text-[#D75D36]' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span className="truncate">{item.name}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* 3. Governance & Standards */}
      {governanceItems.length > 0 && (
        <div className="space-y-1 pt-2 border-t border-slate-700/60">
          <div className="px-3 pb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Standards &amp; Governance
            </span>
          </div>
          {governanceItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onItemClick}
                className={({ isActive }) =>
                  `group flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${
                    isActive
                      ? 'bg-white/12 text-white font-bold border-l-4 border-[#D75D36] shadow-sm'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white font-medium'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive ? 'text-[#D75D36]' : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    <span className="truncate">{item.name}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 font-sans antialiased">
      {/* Executive Dark Charcoal Top Bar with Refractory Orange Border */}
      <header className="sticky top-0 z-50 bg-[#111827] text-white border-b-2 border-[#D75D36] shadow-sm">
        <div className="px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div
              onClick={() => navigate('/lims/dashboard')}
              className="flex items-center gap-3 cursor-pointer min-w-0"
            >
              <img
                src="/images/danieli-corus-logo-white.svg"
                alt="Danieli Corus"
                className="h-7 sm:h-8 w-auto object-contain shrink-0"
              />
              <div className="hidden sm:block border-l border-white/15 pl-3 min-w-0">
                <span className="text-sm font-semibold text-white block leading-tight tracking-tight truncate">
                  Refractory Testing LIMS
                </span>
                <span className="text-[11px] text-slate-400 block truncate">
                  {activeMembership?.facility_name || 'Refractory Testing Lab'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {/* Clean Quick Role Switcher (RBAC) */}
            {user && user.memberships && user.memberships.length > 1 && (
              <div className="relative hidden md:block" ref={roleDropdownRef}>
                <button
                  type="button"
                  onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-white transition-all text-xs font-semibold cursor-pointer shadow-xs focus:outline-none"
                  aria-expanded={showRoleDropdown}
                  aria-label="Switch Active Role"
                >
                  <span className="w-2 h-2 rounded-full bg-[#D75D36] ring-2 ring-[#D75D36]/30 shrink-0" />
                  <span>{activeMembership?.role?.name || 'Super Admin'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-300 transition-transform duration-200 ${
                      showRoleDropdown ? 'rotate-180 text-white' : ''
                    }`}
                  />
                </button>

                {showRoleDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-2xl border border-slate-200 text-slate-900 z-50 py-2 divide-y divide-slate-100 animate-in fade-in-50 duration-150">
                    <div className="px-3.5 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Switch Active Role (RBAC)
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Select a role to test its specific permissions
                      </p>
                    </div>

                    <div className="py-1 max-h-72 overflow-y-auto">
                      {user.memberships
                        .filter((m) => m.is_active)
                        .map((m) => {
                          const isSelected = m.id === activeMembership?.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setActiveMembership(m);
                                setShowRoleDropdown(false);
                              }}
                              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#FFF4F0] text-[#B84522] font-bold'
                                  : 'text-slate-700 hover:bg-slate-50 font-medium'
                              }`}
                            >
                              <span>{m.role.name}</span>
                              {isSelected && (
                                <Check className="w-4 h-4 text-[#D75D36] shrink-0 font-bold" />
                              )}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Live Event Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                className="relative p-2 rounded-lg bg-white/10 hover:bg-white/15 text-slate-300 hover:text-white transition-colors"
                title="Event Notifications"
                aria-label="Event Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D75D36] text-[10px] font-bold text-white flex items-center justify-center shadow">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifDropdown && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 text-slate-900 z-50 p-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        Live Event Alerts
                      </span>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FFF4F0] text-[#D75D36]">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs text-[#D75D36] hover:underline font-medium inline-flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto mt-2">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">
                        No recent notifications. Event alerts will appear here as tests complete and QA reviews are requested.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`py-2.5 px-2 rounded-lg text-xs transition-colors ${
                            n.is_read ? 'text-slate-600 hover:bg-slate-50' : 'bg-[#FFF4F0]/60 text-slate-900 font-medium'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-slate-900 block">{n.title}</span>
                            <span className="text-[10px] text-slate-400 whitespace-nowrap">
                              {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{n.message}</p>
                          {n.sample_code && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-600">
                              {n.sample_code}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Executive User Profile Dropdown (High Court Style) */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center gap-2.5 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-white transition-colors cursor-pointer"
                aria-expanded={showUserDropdown}
                aria-label="User Account Menu"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#D75D36] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                  {user?.first_name?.charAt(0) || 'U'}{user?.last_name?.charAt(0) || ''}
                </div>
                <div className="hidden sm:flex flex-col items-start text-left leading-tight">
                  <span className="text-xs font-semibold text-white truncate max-w-[130px]">
                    {user?.first_name} {user?.last_name}
                  </span>
                  <span className="text-[10px] text-slate-300 truncate max-w-[130px]">
                    {activeMembership?.role?.name || 'Administrator'}
                  </span>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${showUserDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-slate-200 text-slate-900 z-50 py-2 divide-y divide-slate-100 animate-in fade-in-50 duration-150">
                  {/* User Identity Card */}
                  <div className="px-4 py-3">
                    <p className="text-sm font-bold text-slate-900">
                      {user?.first_name} {user?.last_name}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {user?.email}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-[#FFF4F0] text-[#B84522] border border-[#FBD8CC]">
                        {activeMembership?.role?.name || 'Super Admin'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {activeMembership?.facility_name || 'Refractory Testing Laboratory'}
                      </span>
                    </div>
                  </div>

                  {/* Profile & Settings Navigation */}
                  <div className="py-1">
                    {user?.id && (
                      <Link
                        to={`/lims/admin/users/${user.id}/edit`}
                        onClick={() => setShowUserDropdown(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#D75D36] transition-colors"
                      >
                        <User className="w-4 h-4 text-slate-400" />
                        <span>Profile & Password</span>
                      </Link>
                    )}

                    {isSuperAdmin && (
                      <Link
                        to="/lims/admin/users"
                        onClick={() => setShowUserDropdown(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#D75D36] transition-colors"
                      >
                        <Users className="w-4 h-4 text-slate-400" />
                        <span>Enterprise User Management</span>
                      </Link>
                    )}

                    {user?.id && (
                      <Link
                        to={`/lims/admin/users/${user.id}`}
                        onClick={() => setShowUserDropdown(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#D75D36] transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-slate-400" />
                        <span>Audit Trail & Activity</span>
                      </Link>
                    )}
                  </div>

                  {/* ISO/IEC 17025 Accreditation Note */}
                  <div className="px-4 py-2 bg-slate-50 text-[11px] text-slate-500 flex items-center justify-between">
                    <span>Accreditation</span>
                    <span className="font-semibold text-slate-700">ISO/IEC 17025</span>
                  </div>

                  {/* Logout Action */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#1E293B] text-slate-100 h-full shadow-2xl flex flex-col py-5 px-4 z-10 overflow-y-auto border-r border-slate-700/80">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-700/80">
              <div>
                <p className="text-sm font-bold text-white">Laboratory Modules</p>
                <p className="text-xs text-slate-400">
                  {activeMembership?.role?.name || 'Personnel'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-700/80 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderNavLinks(() => setMobileMenuOpen(false))}

            <div className="mt-auto pt-4 border-t border-slate-700/80 px-1 text-xs">
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                  </span>
                  <p className="font-semibold text-slate-100 text-xs">Refractory Testing Lab</p>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 font-medium">ISO/IEC 17025 Accredited</p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Shell: Refined Medium-Dark Slate Sidebar + Crisp Light Canvas */}
      <div className="flex-1 flex min-h-0">
        <aside className="w-72 xl:w-80 shrink-0 bg-[#1E293B] border-r border-slate-700/80 hidden lg:flex flex-col py-5 px-3.5 select-none">
          <div className="px-3 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Laboratory Modules
            </span>
          </div>

          {renderNavLinks()}

          <div className="mt-auto pt-4 border-t border-slate-700/80 px-1 text-xs">
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5 shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                </span>
                <p className="font-semibold text-slate-100 text-xs">Refractory Testing Lab</p>
              </div>
              <p className="mt-1 text-[11px] text-slate-400 font-medium">ISO/IEC 17025 Accredited</p>
            </div>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};
