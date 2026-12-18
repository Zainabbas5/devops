import { useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Trash2, ArrowLeft, Leaf } from 'lucide-react';
import toast from 'react-hot-toast';
import useProjectStore from '../../store/projectStore';

const STATUS_BADGE = {
  planning: 'badge-planning',
  'in-progress': 'badge-in-progress',
  completed: 'badge-completed',
};

const STATUS_BAR = {
  planning: 'bg-amber-400',
  'in-progress': 'bg-blue-500',
  completed: 'bg-green-500',
};

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentProject, fetchProject, updateProject, deleteProject, loading } = useProjectStore();

  useEffect(() => { fetchProject(id); }, [id]);

  const handleStatusChange = async (e) => {
    try {
      await updateProject(id, { status: e.target.value });
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update');
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this project? This cannot be undone.')) return;
    try {
      await deleteProject(id);
      toast.success('Project deleted');
      navigate('/projects');
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (loading || !currentProject) {
    return (
      <div className="max-w-4xl space-y-4">
        <div className="h-8 w-40 bg-slate-200 rounded-lg animate-pulse" />
        <div className="card h-48 animate-pulse" />
      </div>
    );
  }

  const p = currentProject;
  const area = p.dimensions.width * p.dimensions.height;

  return (
    <div className="max-w-4xl space-y-5">
      {/* Back */}
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-green-700 font-medium transition-colors">
        <ArrowLeft size={14} /> Back to Projects
      </Link>

      {/* Main Card */}
      <div className="card overflow-hidden">
        <div className={`h-1.5 w-full ${STATUS_BAR[p.status]}`} />
        <div className="p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0">
                🌿
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">{p.name}</h2>
                {p.description && <p className="text-slate-400 text-sm mt-0.5">{p.description}</p>}
                {p.location && <p className="text-slate-400 text-xs mt-1">📍 {p.location}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={p.status}
                onChange={handleStatusChange}
                className={`text-xs font-semibold px-3 py-1.5 rounded-full border-0 cursor-pointer ${STATUS_BADGE[p.status]}`}
              >
                <option value="planning">● Planning</option>
                <option value="in-progress">● In Progress</option>
                <option value="completed">● Completed</option>
              </select>
              <button
                onClick={handleDelete}
                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                title="Delete project"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          {/* Stat tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Width', value: `${p.dimensions.width}m` },
              { label: 'Height', value: `${p.dimensions.height}m` },
              { label: 'Total Area', value: `${area}m²` },
              { label: 'Est. Cost', value: p.totalCost > 0 ? `Rs ${p.totalCost.toLocaleString()}` : '—' },
            ].map(({ label, value }) => (
              <div key={label} className="bg-slate-50 rounded-xl p-3 text-center border border-slate-100">
                <p className="text-xs text-slate-400 font-medium">{label}</p>
                <p className="font-bold text-slate-800 mt-0.5">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ActionCard
          emoji="✏️"
          title="Lawn Designer"
          desc="Drag and drop plants, pathways, and features onto your lawn canvas"
          to={`/designer/${p._id}`}
          btnLabel="Open Canvas"
          btnClass="btn-primary"
        />
        <ActionCard
          emoji="💰"
          title="Cost Estimator"
          desc="Build an itemised cost breakdown with a labour estimate"
          to={`/estimator/${p._id}`}
          btnLabel="Open Estimator"
          btnClass="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-4 py-2 text-sm transition-colors shadow-sm"
        />
        <ActionCard
          emoji="🌿"
          title="Plant Catalog"
          desc="Browse 35+ plants filtered by your climate zone and preferences"
          to="/plants"
          btnLabel="Browse Plants"
          btnClass="btn-secondary"
        />
      </div>

      {/* Design elements preview */}
      {currentProject.designJSON?.elements?.length > 0 && (
        <div className="card p-5">
          <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
            <Leaf size={15} className="text-green-500" /> Design Elements
            <span className="text-xs font-normal text-slate-400">({currentProject.designJSON.elements.length} placed)</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {currentProject.designJSON.elements.map((el, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 text-xs bg-green-50 border border-green-100 text-green-800 px-2.5 py-1 rounded-full">
                {el.icon} {el.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ActionCard({ emoji, title, desc, to, btnLabel, btnClass }) {
  return (
    <div className="card p-5 flex flex-col">
      <div className="w-11 h-11 bg-slate-50 rounded-xl flex items-center justify-center text-2xl mb-3 border border-slate-100">
        {emoji}
      </div>
      <p className="font-bold text-slate-800 text-sm mb-1">{title}</p>
      <p className="text-xs text-slate-400 leading-relaxed flex-1 mb-4">{desc}</p>
      <Link to={to} className={`${btnClass} text-sm text-center block py-2`}>
        {btnLabel}
      </Link>
    </div>
  );
}
