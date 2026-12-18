import { useState, useRef, useEffect } from 'react';
import { X, Sparkles, RefreshCw, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const STYLES = [
  { id: 'cottage garden',    label: 'Cottage Garden',  emoji: '🌷', desc: 'Romantic, abundant flowers & climbers' },
  { id: 'modern minimal',    label: 'Modern Minimal',  emoji: '⬜', desc: 'Clean lines, structured, minimal planting' },
  { id: 'tropical paradise', label: 'Tropical',        emoji: '🌴', desc: 'Lush palms, bold foliage, water features' },
  { id: 'formal english',    label: 'Formal Garden',   emoji: '🌹', desc: 'Symmetrical beds, topiary, structured paths' },
];

const LOADING_PHASES = [
  'Analysing your lawn dimensions…',
  'Selecting plants for your style…',
  'Placing elements on the canvas…',
  'Adding finishing touches…',
];

const SUGGEST_CHIPS = ['low maintenance', 'dog-friendly', 'colorful flowers', 'shade trees', 'privacy hedge', 'no water features', 'vegetable garden', 'butterfly-friendly'];

export default function AIDesignModal({ projectId, project, onClose, onApply }) {
  const [selectedStyle, setSelectedStyle] = useState('cottage garden');
  const [budget, setBudget] = useState(500);
  const [chips, setChips] = useState([]);
  const [chipInput, setChipInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState(0);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const phaseRef = useRef(null);

  useEffect(() => () => clearInterval(phaseRef.current), []);

  const addChip = (value) => {
    const trimmed = (value || chipInput).trim();
    if (trimmed && !chips.includes(trimmed)) {
      setChips((prev) => [...prev, trimmed]);
    }
    setChipInput('');
  };

  const removeChip = (chip) => setChips((prev) => prev.filter((c) => c !== chip));

  const handleChipKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addChip(); }
    if (e.key === 'Backspace' && !chipInput && chips.length) {
      removeChip(chips[chips.length - 1]);
    }
  };

  const generate = async () => {
    setLoading(true);
    setError('');
    setPreview(null);
    setLoadingPhase(0);

    phaseRef.current = setInterval(() => {
      setLoadingPhase((p) => Math.min(p + 1, LOADING_PHASES.length - 1));
    }, 2200);

    try {
      const preferences = [...chips, chipInput.trim()].filter(Boolean).join(', ');
      const { data } = await api.post('/ai/design', {
        projectId,
        style: selectedStyle,
        budget,
        preferences,
      });
      setPreview(data);
    } catch (err) {
      const msg = err.response?.data?.message || 'AI generation failed';
      setError(msg);
      toast.error(msg);
    } finally {
      clearInterval(phaseRef.current);
      setLoading(false);
      setLoadingPhase(0);
    }
  };

  const applyDesign = () => {
    if (!preview?.elements) return;
    onApply(preview.elements);
    onClose();
  };

  const isApiKeyError = error && (
    error.toLowerCase().includes('api') ||
    error.toLowerCase().includes('key') ||
    error.includes('401') ||
    error.includes('403') ||
    error.toLowerCase().includes('groq')
  );

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-violet-600 rounded-xl flex items-center justify-center">
              <Sparkles size={15} className="text-white" />
            </div>
            <div>
              <h2 className="text-white font-bold text-sm">AI Lawn Designer</h2>
              <p className="text-gray-500 text-xs">
                {project?.dimensions?.width}m × {project?.dimensions?.height}m · {project?.name}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white p-1.5 rounded-lg hover:bg-gray-800 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[72vh] overflow-y-auto">

          {/* Style visual picker */}
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
              Garden Style
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedStyle(s.id)}
                  className={`relative flex flex-col items-start p-3.5 rounded-xl border text-left transition-all ${
                    selectedStyle === s.id
                      ? 'border-violet-500 bg-violet-900/30 shadow-lg shadow-violet-900/20'
                      : 'border-gray-700 bg-gray-800/50 hover:border-gray-500 hover:bg-gray-800'
                  }`}
                >
                  {selectedStyle === s.id && (
                    <div className="absolute top-2 right-2 w-3 h-3 bg-violet-500 rounded-full" />
                  )}
                  <span className="text-2xl mb-2">{s.emoji}</span>
                  <span className={`text-xs font-bold leading-tight ${selectedStyle === s.id ? 'text-violet-200' : 'text-gray-200'}`}>
                    {s.label}
                  </span>
                  <span className="text-xs text-gray-500 mt-0.5 leading-snug">{s.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Budget slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Budget</label>
              <span className="text-sm font-bold text-green-400">Rs {budget.toLocaleString()}</span>
            </div>
            <input
              type="range" min="0" max="5000" step="100"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-green-500 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-600 mt-1">
              <span>Rs 0</span>
              <span>Rs 2,500</span>
              <span>Rs 5,000</span>
            </div>
          </div>

          {/* Chip preferences */}
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
              Preferences <span className="text-gray-600 font-normal normal-case">(press Enter to add)</span>
            </label>
            {/* Chip input field */}
            <div className="flex flex-wrap gap-1.5 p-2.5 bg-gray-800 border border-gray-700 rounded-xl focus-within:border-violet-500 transition-colors min-h-[42px]">
              {chips.map((chip) => (
                <span key={chip} className="inline-flex items-center gap-1 bg-violet-900/60 text-violet-200 text-xs px-2 py-0.5 rounded-full border border-violet-700/50">
                  {chip}
                  <button onClick={() => removeChip(chip)} className="hover:text-white ml-0.5">
                    <XCircle size={11} />
                  </button>
                </span>
              ))}
              <input
                value={chipInput}
                onChange={(e) => setChipInput(e.target.value)}
                onKeyDown={handleChipKeyDown}
                placeholder={chips.length ? '' : 'e.g. low maintenance, dog-friendly…'}
                className="flex-1 min-w-32 bg-transparent text-xs text-gray-200 placeholder-gray-600 focus:outline-none"
              />
            </div>
            {/* Quick suggestions */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {SUGGEST_CHIPS.filter((s) => !chips.includes(s)).slice(0, 5).map((s) => (
                <button
                  key={s}
                  onClick={() => addChip(s)}
                  className="text-xs text-gray-500 hover:text-gray-200 bg-gray-800 hover:bg-gray-700 border border-gray-700 px-2 py-0.5 rounded-full transition-colors"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>

          {/* Loading animation */}
          {loading && (
            <div className="flex flex-col items-center py-6 gap-4">
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-3 h-3 bg-green-500 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.18}s`, animationDuration: '0.8s' }}
                  />
                ))}
              </div>
              <p className="text-gray-400 text-sm text-center">{LOADING_PHASES[loadingPhase]}</p>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="bg-red-900/30 border border-red-700/60 rounded-xl p-4">
              {isApiKeyError ? (
                <div>
                  <p className="text-red-300 font-semibold text-sm mb-2 flex items-center gap-2">
                    ⚠️ Groq API Key Not Configured
                  </p>
                  <p className="text-red-400 text-xs leading-relaxed mb-2">
                    AI Design requires a valid Groq API key. Add it to your backend:
                  </p>
                  <code className="block bg-gray-900 text-green-300 text-xs px-3 py-2 rounded-lg font-mono">
                    GROQ_API_KEY=gsk_your_key_here
                  </code>
                  <p className="text-gray-500 text-xs mt-2">
                    Get a free key at{' '}
                    <span className="text-blue-400">console.groq.com</span>
                  </p>
                </div>
              ) : (
                <p className="text-red-300 text-sm">{error}</p>
              )}
            </div>
          )}

          {/* Preview result */}
          {preview && !loading && (
            <div className="bg-green-900/20 border border-green-700/40 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-green-300 text-sm font-bold flex items-center gap-2">
                    <Sparkles size={14} /> {preview.elements.length} elements generated
                  </p>
                  <p className="text-green-600 text-xs mt-0.5">
                    Ready to apply to canvas
                  </p>
                </div>
                <button onClick={generate} className="text-xs text-gray-400 hover:text-white flex items-center gap-1 transition-colors">
                  <RefreshCw size={11} /> Redo
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {preview.elements.map((el) => (
                  <span key={el.id}
                    className="inline-flex items-center gap-1 text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded-full">
                    {el.icon} {el.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-800 flex gap-3">
          <button onClick={onClose}
            className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-2.5 rounded-xl text-sm transition-colors">
            Cancel
          </button>

          {preview && !loading ? (
            <button onClick={applyDesign}
              className="flex-1 bg-green-600 hover:bg-green-500 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-2">
              ✓ Apply {preview.elements.length} elements to canvas
            </button>
          ) : (
            <button onClick={generate} disabled={loading}
              className="flex-1 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating…
                </span>
              ) : (
                <><Sparkles size={14} /> Generate Design</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
