import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderOpen, TrendingUp, DollarSign, CheckCircle,
  Plus, ArrowRight, Pencil, Calculator, Leaf,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useProjectStore from '../../store/projectStore';

const STATUS_BADGE = {
  planning: 'badge-planning',
  'in-progress': 'badge-in-progress',
  completed: 'badge-completed',
};

const STATUS_LABEL = {
  planning: 'Planning',
  'in-progress': 'In Progress',
  completed: 'Completed',
};

function useCountUp(target, duration = 900) {
  const [count, setCount] = useState(0);
  const prevTarget = useRef(0);

  useEffect(() => {
    const num = parseInt(target) || 0;
    if (num === prevTarget.current || isNaN(num)) return;
    prevTarget.current = num;
    if (num === 0) { setCount(0); return; }
    const steps = 30;
    const inc = num / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += inc;
      if (current >= num) {
        setCount(num);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target, duration]);

  return count;
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const { projects, stats, fetchProjects, fetchStats, loading } = useProjectStore();

  useEffect(() => {
    fetchProjects();
    fetchStats();
  }, []);

  const recentProjects = projects.slice(0, 3);
  const hour = new Date().getHours();
  const greeting = (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening') + ' (CI/CD Demo v2)';

  const completedCount = stats?.byStatus?.find((s) => s._id === 'completed')?.count ?? 0;
  const inProgressCount = stats?.byStatus?.find((s) => s._id === 'in-progress')?.count ?? 0;
  const totalCount = stats?.total ?? 0;

  return (
    <div className="max-w-6xl space-y-6">

      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-green-600 via-green-700 to-emerald-800 p-6 text-white shadow-lg">
        <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full bg-white/5" />
        <div className="absolute -bottom-10 -right-20 w-60 h-60 rounded-full bg-white/5" />
        <div className="absolute top-4 right-32 w-12 h-12 rounded-full bg-white/10" />

        <div className="relative flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-green-200 text-sm font-medium mb-1">{greeting} 👋</p>
            <h2 className="text-2xl font-bold text-white mb-1">
              {user?.name?.split(' ')[0] || 'Gardener'}!
            </h2>
            <p className="text-green-200 text-sm max-w-xs">
              You have{' '}
              <span className="text-white font-semibold">
                {totalCount} lawn project{totalCount !== 1 ? 's' : ''}
              </span>{' '}
              in your dashboard.
            </p>
          </div>
          <Link
            to="/projects"
            className="flex items-center gap-2 bg-white text-green-700 font-semibold text-sm px-4 py-2.5 rounded-xl hover:bg-green-50 transition-colors shadow-sm self-start mt-1"
          >
            <Plus size={15} /> New Project
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<FolderOpen size={20} />}
          iconBg="bg-blue-500"
          label="Total Projects"
          value={totalCount}
          sub="All lawn projects"
          max={Math.max(totalCount, 1)}
          barColor="bg-blue-400"
        />
        <StatCard
          icon={<TrendingUp size={20} />}
          iconBg="bg-amber-500"
          label="In Progress"
          value={inProgressCount}
          sub="Active projects"
          max={Math.max(totalCount, 1)}
          barColor="bg-amber-400"
        />
        <StatCard
          icon={<CheckCircle size={20} />}
          iconBg="bg-green-600"
          label="Completed"
          value={completedCount}
          sub="Finished projects"
          max={Math.max(totalCount, 1)}
          barColor="bg-green-400"
        />
        <StatCard
          icon={<DollarSign size={20} />}
          iconBg="bg-emerald-600"
          label="Total Estimated"
          value={stats?.totalSpend ?? 0}
          isCurrency
          sub="Across all projects"
          max={Math.max(stats?.totalSpend ?? 0, 1)}
          barColor="bg-emerald-400"
        />
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="font-bold text-slate-700 text-sm mb-3">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              icon: <Pencil size={20} className="text-green-600" />,
              bg: 'bg-green-50',
              title: 'New Project',
              desc: 'Start a new lawn design project from scratch',
              to: '/projects',
              cta: 'Go to Projects',
            },
            {
              icon: <Leaf size={20} className="text-emerald-600" />,
              bg: 'bg-emerald-50',
              title: 'Browse Plants',
              desc: 'Explore 35+ plants filtered by climate and care needs',
              to: '/plants',
              cta: 'Browse Catalog',
            },
            {
              icon: <Calculator size={20} className="text-blue-600" />,
              bg: 'bg-blue-50',
              title: 'Open Estimator',
              desc: 'Calculate an itemised budget for your lawn project',
              to: '/projects',
              cta: 'View Projects',
            },
          ].map((action) => (
            <Link
              key={action.title}
              to={action.to}
              className="card p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
            >
              <div className={`w-10 h-10 ${action.bg} rounded-xl flex items-center justify-center mb-3`}>
                {action.icon}
              </div>
              <p className="font-semibold text-slate-800 text-sm mb-1">{action.title}</p>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">{action.desc}</p>
              <span className="text-xs font-semibold text-green-600 group-hover:text-green-700 flex items-center gap-1">
                {action.cta} <ArrowRight size={11} />
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-bold text-slate-800">Recent Activity</h3>
            <p className="text-xs text-slate-400 mt-0.5">Your latest lawn projects</p>
          </div>
          <Link
            to="/projects"
            className="flex items-center gap-1.5 text-sm text-green-600 hover:text-green-800 font-medium"
          >
            View all <ArrowRight size={13} />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-4 p-4 rounded-xl border border-slate-100">
                <div className="w-14 h-14 bg-slate-100 rounded-xl animate-pulse flex-shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-slate-100 rounded animate-pulse w-2/3" />
                  <div className="h-3 bg-slate-100 rounded animate-pulse w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : recentProjects.length === 0 ? (
          <div className="text-center py-14 border-2 border-dashed border-slate-200 rounded-2xl">
            <div className="text-5xl mb-4">🌱</div>
            <p className="font-semibold text-slate-600 mb-1">No projects yet</p>
            <p className="text-slate-400 text-sm mb-5">Create your first lawn design project to get started</p>
            <Link
              to="/projects"
              className="btn-primary text-sm py-2 px-5 inline-flex items-center gap-1.5"
            >
              <Plus size={14} /> Create your first project
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recentProjects.map((p) => (
              <Link
                key={p._id}
                to={`/projects/${p._id}`}
                className="group flex items-center gap-4 p-4 rounded-xl border border-slate-100 hover:border-green-200 hover:bg-green-50/30 transition-all"
              >
                {/* Thumbnail */}
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-green-100 to-emerald-200 flex items-center justify-center text-2xl flex-shrink-0 shadow-sm">
                  🌿
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-slate-800 text-sm truncate">{p.name}</p>
                    <span className={STATUS_BADGE[p.status]}>
                      {STATUS_LABEL[p.status]}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span>📐 {p.dimensions?.width}m × {p.dimensions?.height}m</span>
                    {p.location && <span>📍 {p.location}</span>}
                    {p.updatedAt && (
                      <span className="hidden sm:inline">
                        Updated {new Date(p.updatedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                {p.totalCost > 0 && (
                  <p className="text-sm font-bold text-green-600 flex-shrink-0">
                    Rs {p.totalCost.toLocaleString()}
                  </p>
                )}
                <ArrowRight
                  size={14}
                  className="text-slate-300 group-hover:text-green-500 transition-colors flex-shrink-0"
                />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, iconBg, label, value, sub, isCurrency, max, barColor }) {
  const animatedValue = useCountUp(isCurrency ? value : value);
  const barWidth = max > 0 ? Math.min(100, (value / max) * 100) : 0;


  return (
    <div className="card p-5 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 ${iconBg} rounded-xl flex items-center justify-center text-white flex-shrink-0 shadow-sm`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xl font-bold text-slate-800 leading-none">
            {isCurrency ? `Rs ${(value ?? 0).toLocaleString()}` : animatedValue}
          </p>
          <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">{label}</p>
        </div>
      </div>
      {/* Progress bar */}
      <div>
        <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full ${barColor} rounded-full transition-all duration-700`}
            style={{ width: `${barWidth}%` }}
          />
        </div>
        <p className="text-xs text-slate-400 mt-1">{sub}</p>
      </div>
    </div>
  );
}
