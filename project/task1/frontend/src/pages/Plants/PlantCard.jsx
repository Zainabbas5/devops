import { useState, useRef, useEffect } from 'react';
import { Plus, ChevronDown, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import useProjectStore from '../../store/projectStore';

const SUN = {
  'full-sun': { label: 'Full Sun', icon: '☀️', cls: 'bg-amber-50 text-amber-700' },
  'partial-shade': { label: 'Partial Shade', icon: '⛅', cls: 'bg-orange-50 text-orange-700' },
  'full-shade': { label: 'Full Shade', icon: '🌥️', cls: 'bg-slate-100 text-slate-600' },
};

const WATER = {
  low: { label: 'Low', icon: '💧', cls: 'bg-sky-50 text-sky-700' },
  moderate: { label: 'Moderate', icon: '💧', cls: 'bg-blue-50 text-blue-700' },
  high: { label: 'High', icon: '💧', cls: 'bg-blue-100 text-blue-800' },
};

const CAT_COLORS = {
  tree: 'bg-green-100 text-green-800',
  shrub: 'bg-emerald-100 text-emerald-800',
  flower: 'bg-pink-100 text-pink-800',
  grass: 'bg-lime-100 text-lime-800',
  groundcover: 'bg-teal-100 text-teal-800',
  climber: 'bg-violet-100 text-violet-800',
  'water-plant': 'bg-cyan-100 text-cyan-800',
};

const CAT_BAND = {
  tree: 'from-green-200 to-green-300',
  shrub: 'from-emerald-200 to-emerald-300',
  flower: 'from-pink-100 to-rose-200',
  grass: 'from-lime-100 to-lime-200',
  groundcover: 'from-teal-100 to-teal-200',
  climber: 'from-violet-100 to-violet-200',
  'water-plant': 'from-cyan-100 to-sky-200',
};

function InfoPill({ icon, label, cls }) {
  return (
    <span className={`flex items-center gap-1 text-xs px-2 py-1 rounded-lg font-medium capitalize ${cls}`}>
      {icon} {label}
    </span>
  );
}

export default function PlantCard({ plant }) {
  const { projects, updateProject } = useProjectStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const sun = SUN[plant.sunRequirement] || { label: plant.sunRequirement, icon: '☀️', cls: 'bg-slate-50 text-slate-600' };
  const water = WATER[plant.waterNeeds] || { label: plant.waterNeeds, icon: '💧', cls: 'bg-slate-50 text-slate-600' };
  const bandGradient = CAT_BAND[plant.category] || 'from-slate-100 to-slate-200';

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleAddToProject = async (project) => {
    const currentList = project.plantsList || [];
    if (currentList.includes(plant._id)) {
      toast.error(`Already in "${project.name}"`);
      setShowDropdown(false);
      return;
    }
    try {
      await updateProject(project._id, { plantsList: [...currentList, plant._id] });
      toast.success(`Added to "${project.name}"`);
    } catch {
      toast.error('Failed to add plant to project');
    }
    setShowDropdown(false);
  };

  return (
    <div className="group card overflow-hidden hover:shadow-md transition-all duration-200 flex flex-col">
      {/* Colored header band */}
      <div className={`h-16 bg-gradient-to-r ${bandGradient} flex items-center justify-center relative flex-shrink-0`}>
        <span className="text-3xl select-none">{plant.canvasIcon || '🌿'}</span>
        <span
          className={`absolute top-2 right-2 text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${
            CAT_COLORS[plant.category] || 'bg-white/80 text-slate-600'
          }`}
        >
          {plant.category}
        </span>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        {/* Name */}
        <h3 className="font-bold text-slate-800 text-sm leading-tight">{plant.name}</h3>
        {plant.scientificName && (
          <p className="text-xs text-slate-400 italic mt-0.5">{plant.scientificName}</p>
        )}

        {plant.description && (
          <p className="text-xs text-slate-500 leading-relaxed mt-2 line-clamp-2 flex-1">
            {plant.description}
          </p>
        )}

        {/* Properties grid */}
        <div className="grid grid-cols-2 gap-1.5 mt-3">
          <InfoPill icon="☀️" label={sun.label} cls={sun.cls} />
          <InfoPill icon="💧" label={`${water.label} water`} cls={water.cls} />
          <InfoPill icon="📏" label={plant.size || '—'} cls="bg-slate-50 text-slate-600" />
          <InfoPill icon="💰" label={`Rs ${plant.costPerUnit}/unit`} cls="bg-green-50 text-green-700" />
        </div>

        {/* Climate zones */}
        {(plant.climateZones || []).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2.5">
            {plant.climateZones.map((z) => (
              <span key={z} className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded capitalize">
                {z}
              </span>
            ))}
          </div>
        )}

        {/* Hover-expanded details */}
        <div className="overflow-hidden max-h-0 group-hover:max-h-24 transition-all duration-300 ease-in-out">
          <div className="border-t border-slate-100 mt-3 pt-2.5 space-y-1.5">
            {plant.maintenanceLevel && (
              <p className="text-xs text-slate-500">
                🔧 Maintenance:{' '}
                <span className="font-medium capitalize text-slate-700">{plant.maintenanceLevel}</span>
              </p>
            )}
            {(plant.tags || []).length > 0 && (
              <div className="flex flex-wrap gap-1">
                {plant.tags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] bg-green-50 text-green-600 px-1.5 py-0.5 rounded-full capitalize"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Add to Project */}
        <div className="relative mt-3" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown((v) => !v)}
            className="w-full flex items-center justify-center gap-1.5 bg-green-50 hover:bg-green-100 text-green-700 font-semibold text-xs py-2 rounded-lg transition-colors"
          >
            <Plus size={12} /> Add to Project <ChevronDown size={11} />
          </button>

          {showDropdown && (
            <div className="absolute bottom-full mb-1 left-0 right-0 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden z-20">
              {projects.length === 0 ? (
                <p className="text-xs text-slate-400 px-3 py-2.5 text-center">
                  No projects yet. Create one first.
                </p>
              ) : (
                projects.map((project) => {
                  const alreadyIn = (project.plantsList || []).includes(plant._id);
                  return (
                    <button
                      key={project._id}
                      onClick={() => handleAddToProject(project)}
                      disabled={alreadyIn}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors border-b border-slate-50 last:border-0 ${
                        alreadyIn
                          ? 'text-slate-300 cursor-not-allowed bg-slate-50'
                          : 'hover:bg-green-50 text-slate-700'
                      }`}
                    >
                      <span className="truncate">{project.name}</span>
                      {alreadyIn && <Check size={11} className="text-green-500 flex-shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
