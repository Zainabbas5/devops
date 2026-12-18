import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const DAYS = [
  { value: 'mon', label: 'Mon' }, { value: 'tue', label: 'Tue' }, { value: 'wed', label: 'Wed' },
  { value: 'thu', label: 'Thu' }, { value: 'fri', label: 'Fri' }, { value: 'sat', label: 'Sat' },
  { value: 'sun', label: 'Sun' },
];

const TIME_SLOTS = [
  { value: 'morning', label: 'Morning', hint: '6–9 AM' },
  { value: 'evening', label: 'Evening', hint: '5–8 PM' },
  { value: 'both', label: 'Both', hint: 'Whichever fits' },
];

/* The only two questions the user ever answers — the backend decides
   everything else (what each plant needs, how often, how long, grouped into
   how many tasks per day) from the saved design and the plant catalog. */
export default function AvailabilityModal({ projectId, initial, onClose, onGenerated }) {
  const [timeSlot, setTimeSlot] = useState(initial?.timeSlot || 'morning');
  const [freeDays, setFreeDays] = useState(initial?.freeDays || ['mon', 'wed', 'fri']);
  const [saving, setSaving] = useState(false);

  const toggleDay = (d) => setFreeDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!freeDays.length) { toast.error('Pick at least one day'); return; }
    setSaving(true);
    try {
      const { data } = await api.post(`/projects/${projectId}/maintenance-plan/generate`, { timeSlot, freeDays });
      toast.success(`Maintenance schedule created — ${data.tasks.length} tasks over the next ${data.planHorizonWeeks} weeks`);
      onGenerated?.(data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not generate schedule');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800">How much time do you have?</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <p className="text-sm text-slate-500 mb-5">We'll build your lawn's maintenance schedule around this — everything else is handled automatically.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">When are you usually free?</label>
            <div className="grid grid-cols-3 gap-2">
              {TIME_SLOTS.map((s) => (
                <label
                  key={s.value}
                  className={`text-center py-2.5 rounded-xl border cursor-pointer transition-all ${
                    timeSlot === s.value ? 'border-green-500 bg-green-50 text-green-800' : 'border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <input type="radio" name="timeSlot" checked={timeSlot === s.value} onChange={() => setTimeSlot(s.value)} className="sr-only" />
                  <span className="block text-xs font-semibold">{s.label}</span>
                  <span className="block text-[10px] text-slate-400">{s.hint}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Which days?</label>
            <div className="grid grid-cols-4 gap-2">
              {DAYS.map((d) => (
                <label
                  key={d.value}
                  className={`text-center py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                    freeDays.includes(d.value)
                      ? 'border-green-500 bg-green-50 text-green-800'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <input type="checkbox" checked={freeDays.includes(d.value)} onChange={() => toggleDay(d.value)} className="sr-only" />
                  {d.label}
                </label>
              ))}
            </div>
          </div>

          <button type="submit" disabled={saving} className="w-full btn-primary justify-center flex items-center gap-2 disabled:opacity-60">
            {saving ? <><Loader2 size={15} className="animate-spin" /> Generating…</> : 'Create my schedule'}
          </button>
        </form>
      </div>
    </div>
  );
}
