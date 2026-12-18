import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, FolderOpen, Leaf, LogOut, Sprout,
  ChevronLeft, ChevronRight, CalendarDays,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useProjectStore from '../../store/projectStore';

const NAV_LINKS = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/projects',    icon: FolderOpen,      label: 'My Projects', showBadge: true },
  { to: '/plants',      icon: Leaf,            label: 'Plant Catalog' },
  { to: '/maintenance', icon: CalendarDays,    label: 'Maintenance' },
];

export default function Sidebar() {
  const { logout, user } = useAuthStore();
  const { projects } = useProjectStore();
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('sidebar-collapsed') === 'true'; } catch { return false; }
  });

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  const activeCount = projects.filter((p) => p.status !== 'completed').length;

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem('sidebar-collapsed', String(next)); } catch { /* storage unavailable */ }
  };

  const getLinkClass = ({ isActive }) =>
    `relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-green-50 text-green-700 font-semibold'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    } ${collapsed ? 'justify-center' : ''}`;

  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-60'
      } h-screen sticky top-0 bg-white border-r border-slate-200 flex flex-col flex-shrink-0 transition-all duration-300 overflow-hidden`}
    >
      {/* Brand */}
      <div
        className={`flex items-center border-b border-slate-100 flex-shrink-0 px-3 py-4 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {collapsed ? (
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-green-500 to-emerald-700 flex items-center justify-center shadow-sm">
            <Sprout size={16} className="text-white" />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-green-500 to-emerald-700 flex items-center justify-center shadow-sm flex-shrink-0">
                <Sprout size={16} className="text-white" />
              </div>
              <div className="leading-tight whitespace-nowrap">
                <p className="font-bold text-slate-800 text-sm">LawnDesigner</p>
                <p className="text-xs text-slate-400">Dashboard</p>
              </div>
            </div>
            <button
              onClick={toggle}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all flex-shrink-0"
              title="Collapse sidebar"
            >
              <ChevronLeft size={15} />
            </button>
          </>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <button
          onClick={toggle}
          className="mt-3 mx-auto w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
          title="Expand sidebar"
        >
          <ChevronRight size={15} />
        </button>
      )}

      {/* Nav */}
      <div className="flex-1 px-2 py-4 overflow-y-auto">
        {!collapsed && (
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Main Menu
          </p>
        )}

        <nav className="space-y-0.5">
          {NAV_LINKS.map(({ to, icon: Icon, label, showBadge }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={getLinkClass}
            >
              {({ isActive }) => (
                <>
                  {/* Left border active indicator */}
                  {isActive && (
                    <span className="absolute left-0 inset-y-2 w-[3px] rounded-r-full bg-green-600" />
                  )}
                  <Icon
                    size={17}
                    className={`flex-shrink-0 transition-colors ${
                      isActive ? 'text-green-600' : 'text-slate-400'
                    }`}
                  />
                  {!collapsed && (
                    <>
                      <span className="truncate flex-1">{label}</span>
                      {showBadge && activeCount > 0 && (
                        <span className="ml-auto min-w-[20px] h-5 px-1 rounded-full bg-green-500 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {activeCount > 9 ? '9+' : activeCount}
                        </span>
                      )}
                    </>
                  )}
                  {/* Dot badge in collapsed mode */}
                  {collapsed && showBadge && activeCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-green-500 border border-white" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Separator */}
        <div className="my-4 border-t border-slate-100" />

        {/* Account */}
        {!collapsed && (
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Account
          </p>
        )}

        <NavLink
          to="/profile"
          title={collapsed ? 'Profile' : undefined}
          className={getLinkClass}
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute left-0 inset-y-2 w-[3px] rounded-r-full bg-green-600" />
              )}
              <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 bg-green-100 text-green-700">
                {initials}
              </div>
              {!collapsed && (
                <span className="truncate flex-1">{user?.name || 'Profile'}</span>
              )}
            </>
          )}
        </NavLink>

        <button
          onClick={logout}
          title={collapsed ? 'Sign Out' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-500 text-sm font-medium hover:bg-red-50 hover:text-red-600 transition-all duration-200 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut size={17} className="text-slate-400 flex-shrink-0" />
          {!collapsed && 'Sign Out'}
        </button>
      </div>
    </aside>
  );
}
