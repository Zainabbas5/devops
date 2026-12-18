import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BellRing, Search, User, Settings, LogOut, X } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useProjectStore from '../../store/projectStore';

const PAGE_TITLES = {
  '/dashboard': { title: 'Dashboard', sub: 'Overview of your lawn projects' },
  '/projects': { title: 'My Projects', sub: 'Manage your lawn projects' },
  '/plants': { title: 'Plant Catalog', sub: 'Browse plants and get recommendations' },
  '/profile': { title: 'Profile Settings', sub: 'Manage your account preferences' },
};

export default function Topbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { projects } = useProjectStore();

  const [search, setSearch] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const searchRef = useRef(null);
  const avatarRef = useRef(null);

  const page = PAGE_TITLES[pathname] || { title: 'Lawn Designer', sub: '' };
  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  const inProgressCount = projects.filter((p) => p.status === 'in-progress').length;

  const searchResults =
    search.length > 1
      ? projects
          .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
          .slice(0, 5)
      : [];

  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowResults(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(e.target)) {
        setShowAvatarMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="sticky top-0 z-40 h-16 backdrop-blur-sm bg-white/80 border-b border-slate-200 px-6 flex items-center justify-between flex-shrink-0 no-print">
      <div>
        <h1 className="text-base font-bold text-slate-800 leading-tight">{page.title}</h1>
        {page.sub && <p className="text-xs text-slate-400 mt-0.5">{page.sub}</p>}
      </div>

      <div className="flex items-center gap-3">
        {/* Global search */}
        <div className="relative hidden sm:block" ref={searchRef}>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setShowResults(true);
              }}
              onFocus={() => setShowResults(true)}
              placeholder="Search projects..."
              className="w-52 pl-9 pr-8 py-2 text-sm bg-slate-100 rounded-xl border border-transparent focus:bg-white focus:border-slate-200 focus:outline-none focus:ring-2 focus:ring-green-400 transition-all"
            />
            {search && (
              <button
                onClick={() => { setSearch(''); setShowResults(false); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Search results dropdown */}
          {showResults && search.length > 1 && (
            <div className="absolute top-full mt-1.5 left-0 w-72 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden z-50">
              {searchResults.length > 0 ? (
                searchResults.map((project) => (
                  <button
                    key={project._id}
                    onClick={() => {
                      navigate(`/projects/${project._id}`);
                      setSearch('');
                      setShowResults(false);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-green-50 transition-colors flex items-center gap-3 border-b border-slate-50 last:border-0"
                  >
                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center text-sm flex-shrink-0">
                      🌿
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{project.name}</p>
                      <p className="text-xs text-slate-400 capitalize">{project.status?.replace('-', ' ')}</p>
                    </div>
                  </button>
                ))
              ) : (
                <p className="px-4 py-3 text-sm text-slate-400">No projects match "{search}"</p>
              )}
            </div>
          )}
        </div>

        {/* Notification bell */}
        <button className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 transition-colors text-slate-500">
          <BellRing size={17} />
          {inProgressCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-0.5 bg-green-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border border-white leading-none">
              {inProgressCount}
            </span>
          )}
        </button>

        {/* Avatar with dropdown */}
        <div className="relative flex-shrink-0" ref={avatarRef}>
          <button
            onClick={() => setShowAvatarMenu((v) => !v)}
            className="flex items-center gap-2.5 pl-3 border-l border-slate-200 focus:outline-none"
          >
            <div className="w-8 h-8 rounded-xl bg-green-600 flex items-center justify-center text-white text-xs font-bold shadow-sm hover:ring-2 hover:ring-green-300 transition-all">
              {initials}
            </div>
            <div className="leading-tight hidden sm:block text-left">
              <p className="text-sm font-semibold text-slate-800 max-w-[120px] truncate">
                {user?.name || 'User'}
              </p>
              <p className="text-xs text-slate-400 capitalize">
                {user?.climateZone || 'temperate'} zone
              </p>
            </div>
          </button>

          {showAvatarMenu && (
            <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                <p className="text-sm font-semibold text-slate-800 truncate">{user?.name}</p>
                <p className="text-xs text-slate-400 truncate">{user?.email}</p>
              </div>
              <button
                onClick={() => { navigate('/profile'); setShowAvatarMenu(false); }}
                className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
              >
                <User size={14} className="text-slate-400" /> My Profile
              </button>
              <button
                onClick={() => { navigate('/profile'); setShowAvatarMenu(false); }}
                className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors"
              >
                <Settings size={14} className="text-slate-400" /> Settings
              </button>
              <div className="border-t border-slate-100">
                <button
                  onClick={() => { logout(); setShowAvatarMenu(false); }}
                  className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors"
                >
                  <LogOut size={14} className="text-red-400" /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
