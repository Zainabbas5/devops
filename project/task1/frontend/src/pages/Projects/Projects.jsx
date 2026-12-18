import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trash2, Search, Pencil, DollarSign, ArrowUpDown } from 'lucide-react';
import toast from 'react-hot-toast';
import useProjectStore from '../../store/projectStore';
import CreateProjectModal from './CreateProjectModal';

const STATUS_BADGE = {
  planning: 'badge-planning',
  'in-progress': 'badge-in-progress',
  completed: 'badge-completed',
};

const STATUS_LABEL = {
  planning: '● Planning',
  'in-progress': '● In Progress',
  completed: '● Completed',
};

const STATUS_BAR = {
  planning: 'bg-amber-400',
  'in-progress': 'bg-blue-500',
  completed: 'bg-green-500',
};

export default function Projects() {
  const { projects, fetchProjects, deleteProject, loading } = useProjectStore();
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sort, setSort] = useState('newest');

  useEffect(() => { fetchProjects(); }, []);

  const filtered = projects
    .filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === 'all' || p.status === filterStatus;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      if (sort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sort === 'name') return a.name.localeCompare(b.name);
      return 0;
    });

  const handleDelete = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Delete this project? This cannot be undone.')) return;
    try {
      await deleteProject(id);
      toast.success('Project deleted');
    } catch {
      toast.error('Could not delete project');
    }
  };

  return (
    <div className="max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-slate-500 text-sm">
          {projects.length} project{projects.length !== 1 ? 's' : ''} total
        </p>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary items-center gap-2 hidden sm:flex"
        >
          <Plus size={15} /> New Project
        </button>
      </div>

      {/* Filters */}
      <div className="card p-3 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="input pl-9 py-2"
          />
        </div>

        {/* Status filter pills */}
        <div className="flex gap-1.5 flex-wrap">
          {[
            { val: 'all', label: 'All' },
            { val: 'planning', label: 'Planning' },
            { val: 'in-progress', label: 'In Progress' },
            { val: 'completed', label: 'Completed' },
          ].map(({ val, label }) => (
            <button
              key={val}
              onClick={() => setFilterStatus(val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterStatus === val
                  ? 'bg-green-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
          <ArrowUpDown size={13} className="text-slate-400" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="text-xs text-slate-600 border-0 bg-transparent focus:outline-none font-medium cursor-pointer"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card overflow-hidden">
              <div className="h-1 bg-slate-100 animate-pulse" />
              <div className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl animate-pulse" />
                  <div className="h-4 bg-slate-100 rounded animate-pulse flex-1" />
                </div>
                <div className="h-3 bg-slate-100 rounded animate-pulse w-3/4" />
                <div className="h-3 bg-slate-100 rounded animate-pulse w-1/2" />
                <div className="h-8 bg-slate-100 rounded-xl animate-pulse mt-2" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-5xl mb-4">🔍</div>
          <p className="font-semibold text-slate-600 mb-1">
            {search || filterStatus !== 'all' ? 'No matching projects' : 'No projects yet'}
          </p>
          <p className="text-slate-400 text-sm mb-5">
            {search || filterStatus !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Create your first lawn project to get started'}
          </p>
          {!search && filterStatus === 'all' && (
            <button
              onClick={() => setShowModal(true)}
              className="btn-primary inline-flex items-center gap-2"
            >
              <Plus size={14} /> Create Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <ProjectCard key={p._id} project={p} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {/* FAB */}
      <button
        onClick={() => setShowModal(true)}
        className="sm:hidden fixed bottom-6 right-6 w-14 h-14 bg-green-600 hover:bg-green-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 z-30"
        aria-label="New project"
      >
        <Plus size={24} />
      </button>

      {showModal && <CreateProjectModal onClose={() => setShowModal(false)} />}
    </div>
  );
}

function ProjectCard({ project: p, onDelete }) {
  const navigate = useNavigate();
  const updatedDate = p.updatedAt
    ? new Date(p.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    : null;

  // A plain div standing in for the outer <Link> this card used to be: nesting
  // the "Open Designer" / "Estimate" <a> links inside an outer <a> is invalid
  // HTML and makes browsers resolve a click to whichever anchor they prefer —
  // here, always the outer card link, which silently broke those two buttons.
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => navigate(`/projects/${p._id}`)}
      onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/projects/${p._id}`); }}
      className="card overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group flex flex-col cursor-pointer"
    >
      {/* Status bar */}
      <div className={`h-1 w-full ${STATUS_BAR[p.status]}`} />

      <div className="p-5 flex flex-col flex-1">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-100 to-emerald-200 flex items-center justify-center text-xl flex-shrink-0">
            🌿
          </div>
          <span className={STATUS_BADGE[p.status]}>{STATUS_LABEL[p.status]}</span>
        </div>

        {/* Name & desc */}
        <h3 className="font-bold text-slate-800 mb-0.5 truncate">{p.name}</h3>
        {p.description && (
          <p className="text-xs text-slate-400 line-clamp-1 mb-2">{p.description}</p>
        )}

        {/* Meta tags */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg font-medium">
            📐 {p.dimensions?.width}m × {p.dimensions?.height}m
          </span>
          {p.location && (
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg font-medium max-w-[120px] truncate">
              📍 {p.location}
            </span>
          )}
          {updatedDate && (
            <span className="text-xs bg-slate-50 text-slate-400 px-2 py-0.5 rounded-lg">
              {updatedDate}
            </span>
          )}
        </div>

        {p.totalCost > 0 && (
          <div className="flex items-center gap-1.5 mb-3">
            <DollarSign size={12} className="text-green-500" />
            <span className="text-sm font-bold text-green-600">
              Rs {p.totalCost.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400">estimated</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-3 border-t border-slate-100 mt-auto">
          <Link
            to={`/designer/${p._id}`}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 flex items-center justify-center gap-1.5 bg-green-50 hover:bg-green-100 text-green-700 font-semibold text-xs py-2 rounded-lg transition-colors"
          >
            <Pencil size={12} /> Open Designer
          </Link>
          <Link
            to={`/estimator/${p._id}`}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 flex items-center justify-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold text-xs py-2 rounded-lg transition-colors"
          >
            <DollarSign size={12} /> Estimate
          </Link>
          <button
            onClick={(e) => onDelete(e, p._id)}
            className="w-8 flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
