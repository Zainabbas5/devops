import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Loader2, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import useProjectStore from '../../store/projectStore';
import useClimateDetect from '../../hooks/useClimateDetect';

const CLIMATE_ZONES = [
  { value: 'tropical', label: '🌴 Tropical' },
  { value: 'arid', label: '🏜️ Arid' },
  { value: 'temperate', label: '🌿 Temperate' },
  { value: 'continental', label: '❄️ Continental' },
  { value: 'polar', label: '🧊 Polar' },
];

export default function CreateProjectModal({ onClose }) {
  const navigate = useNavigate();
  const { createProject } = useProjectStore();
  const [form, setForm] = useState({
    name: '',
    description: '',
    location: '',
    climateZone: 'temperate',
    latitude: null,
    longitude: null,
    dimensions: { width: 10, height: 10 },
    status: 'planning',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Auto-detect climate zone from location, unless the user already picked one by hand.
  const [zoneTouched, setZoneTouched] = useState(false);
  const { detecting, detected, error: detectError } = useClimateDetect(form.location);

  useEffect(() => {
    if (detected && !zoneTouched) {
      setForm((f) => ({
        ...f,
        climateZone: detected.climateZone,
        latitude: detected.latitude,
        longitude: detected.longitude,
      }));
    }
  }, [detected, zoneTouched]);

  // Close on Escape so a stuck-looking modal is never a dead end.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Project name is required';
    if (form.description.length > 300) e.description = 'Max 300 characters';
    if (!form.dimensions.width || form.dimensions.width < 1) e.width = 'Must be at least 1m';
    if (!form.dimensions.height || form.dimensions.height < 1) e.height = 'Must be at least 1m';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const project = await createProject(form);
      toast.success('Project created!');
      onClose();
      navigate(`/projects/${project._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
      setLoading(false);
    }
  };

  const set = (field) => (e) => {
    if (field === 'climateZone') setZoneTouched(true);
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const setDim = (field) => (e) => {
    const val = Number(e.target.value);
    setForm((f) => ({ ...f, dimensions: { ...f.dimensions, [field]: val } }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  /* Visual lawn preview — proportional rectangle capped at 160×120 */
  const MAX_W = 160;
  const MAX_H = 120;
  const w = Math.max(1, form.dimensions.width || 1);
  const h = Math.max(1, form.dimensions.height || 1);
  const ratio = w / h;
  let previewW, previewH;
  if (ratio >= MAX_W / MAX_H) {
    previewW = MAX_W;
    previewH = Math.round(MAX_W / ratio);
  } else {
    previewH = MAX_H;
    previewW = Math.round(MAX_H * ratio);
  }

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200"
        style={{ animation: 'modalIn 0.2s ease-out' }}
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-5 flex-shrink-0">
          <h2 className="text-lg font-bold text-slate-800">New Lawn Project</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6 overflow-y-auto flex-1 min-h-0">
          {/* Name */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Project Name <span className="text-red-500">*</span>
            </label>
            <input
              value={form.name}
              onChange={set('name')}
              className={`input ${errors.name ? 'border-red-400 focus:ring-red-400' : ''}`}
              placeholder="My Front Lawn"
            />
            {errors.name && (
              <p className="text-xs text-red-500 mt-1">{errors.name}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={set('description')}
              maxLength={300}
              rows={2}
              className={`input resize-none ${errors.description ? 'border-red-400 focus:ring-red-400' : ''}`}
              placeholder="Brief description of your project..."
            />
            <div className="flex justify-between mt-1">
              {errors.description ? (
                <p className="text-xs text-red-500">{errors.description}</p>
              ) : <span />}
              <p className={`text-xs ${form.description.length > 270 ? 'text-amber-500' : 'text-slate-400'}`}>
                {form.description.length}/300
              </p>
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Location</label>
            <input
              value={form.location}
              onChange={set('location')}
              className="input"
              placeholder="e.g. Backyard, Front Garden"
            />
          </div>

          {/* Climate Zone */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-semibold text-slate-700">
                Climate Zone
              </label>
              {detecting && (
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Loader2 size={11} className="animate-spin" /> Detecting…
                </span>
              )}
              {!detecting && detected && !zoneTouched && (
                <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                  <MapPin size={11} /> Detected from location
                </span>
              )}
              {!detecting && detectError && (
                <span className="text-xs text-amber-600">{detectError}</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {CLIMATE_ZONES.map((z) => (
                <label
                  key={z.value}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-all text-sm ${
                    form.climateZone === z.value
                      ? 'border-green-500 bg-green-50 text-green-800 font-medium'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="climateZone"
                    value={z.value}
                    checked={form.climateZone === z.value}
                    onChange={set('climateZone')}
                    className="sr-only"
                  />
                  {z.label}
                </label>
              ))}
            </div>
          </div>

          {/* Dimensions + Preview */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Lawn Dimensions
            </label>
            <div className="flex gap-4 items-start">
              <div className="flex-1 space-y-2">
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">Width (m)</label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={form.dimensions.width}
                    onChange={setDim('width')}
                    className={`input py-2 ${errors.width ? 'border-red-400' : ''}`}
                  />
                  {errors.width && <p className="text-xs text-red-500 mt-1">{errors.width}</p>}
                </div>
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">Height (m)</label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={form.dimensions.height}
                    onChange={setDim('height')}
                    className={`input py-2 ${errors.height ? 'border-red-400' : ''}`}
                  />
                  {errors.height && <p className="text-xs text-red-500 mt-1">{errors.height}</p>}
                </div>
              </div>

              {/* Visual preview */}
              <div className="flex-shrink-0 flex flex-col items-center gap-1.5">
                <div
                  className="bg-gradient-to-br from-green-200 to-emerald-300 rounded-lg border-2 border-green-400 shadow-sm transition-all duration-300 flex items-center justify-center"
                  style={{ width: previewW, height: previewH }}
                >
                  <span className="text-green-700 text-xs font-semibold opacity-70">
                    {w}×{h}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{w * h} m²</p>
              </div>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Status</label>
            <select
              value={form.status}
              onChange={set('status')}
              className="input"
            >
              <option value="planning">Planning</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 btn-primary justify-center flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Project'
              )}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  );
}
