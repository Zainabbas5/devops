import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Save, Printer, Wand2, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const CATEGORIES = ['Plants', 'Grass', 'Pathways', 'Features', 'Labor', 'Other'];

const CAT_COLOR = {
  Plants: 'bg-green-100 text-green-700',
  Grass: 'bg-lime-100 text-lime-700',
  Pathways: 'bg-stone-100 text-stone-700',
  Features: 'bg-blue-100 text-blue-700',
  Labor: 'bg-purple-100 text-purple-700',
  Other: 'bg-slate-100 text-slate-600',
};

const PRESET_ITEMS = [
  { itemName: 'Lawn Grass (per m²)', category: 'Grass', unitCost: 8 },
  { itemName: 'Topsoil (per m²)', category: 'Grass', unitCost: 5 },
  { itemName: 'Mulch (per m²)', category: 'Grass', unitCost: 4 },
  { itemName: 'Concrete Pathway (per m)', category: 'Pathways', unitCost: 25 },
  { itemName: 'Brick Edging (per m)', category: 'Pathways', unitCost: 12 },
  { itemName: 'Garden Fence (per m)', category: 'Features', unitCost: 30 },
  { itemName: 'Garden Lighting (each)', category: 'Features', unitCost: 45 },
  { itemName: 'Irrigation System', category: 'Features', unitCost: 200 },
  { itemName: 'Water Feature / Pond', category: 'Features', unitCost: 350 },
];

const PACKAGES = {
  basic: {
    label: '🌱 Basic Lawn Package',
    items: [
      { itemName: 'Lawn Grass (per m²)', category: 'Grass', unitCost: 8, quantity: 20 },
      { itemName: 'Topsoil (per m²)', category: 'Grass', unitCost: 5, quantity: 20 },
      { itemName: 'Brick Edging (per m)', category: 'Pathways', unitCost: 12, quantity: 10 },
    ],
  },
  premium: {
    label: '🌳 Premium Garden Package',
    items: [
      { itemName: 'Lawn Grass (per m²)', category: 'Grass', unitCost: 8, quantity: 30 },
      { itemName: 'Topsoil (per m²)', category: 'Grass', unitCost: 5, quantity: 30 },
      { itemName: 'Concrete Pathway (per m)', category: 'Pathways', unitCost: 25, quantity: 15 },
      { itemName: 'Garden Lighting (each)', category: 'Features', unitCost: 45, quantity: 4 },
      { itemName: 'Irrigation System', category: 'Features', unitCost: 200, quantity: 1 },
      { itemName: 'Water Feature / Pond', category: 'Features', unitCost: 350, quantity: 1 },
    ],
  },
};

const emptyLine = () => ({ itemName: '', category: 'Plants', quantity: 1, unitCost: 0, totalCost: 0 });

export default function Estimator() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [lineItems, setLineItems] = useState([emptyLine()]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPackages, setShowPackages] = useState(false);

  useEffect(() => {
    api.get(`/projects/${id}`).then(({ data }) => setProject(data)).catch(() => {});
    api.get(`/estimates/${id}`).then(({ data }) => {
      if (data?.lineItems?.length) {
        setLineItems(data.lineItems);
        setNotes(data.notes || '');
      }
    }).catch(() => {});
  }, [id]);

  const updateLine = (idx, field, value) => {
    setLineItems((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      if (field === 'quantity' || field === 'unitCost') {
        const q = field === 'quantity' ? Number(value) : Number(updated[idx].quantity);
        const u = field === 'unitCost' ? Number(value) : Number(updated[idx].unitCost);
        updated[idx].totalCost = q * u;
      }
      return updated;
    });
  };

  const addPreset = (preset) => {
    setLineItems((prev) => [
      ...prev,
      { ...preset, quantity: 1, totalCost: preset.unitCost },
    ]);
  };

  const applyPackage = (key) => {
    const pkg = PACKAGES[key];
    const newItems = pkg.items.map((item) => ({
      ...item,
      totalCost: item.quantity * item.unitCost,
    }));
    setLineItems((prev) => [...prev.filter((l) => l.itemName), ...newItems]);
    toast.success(`Applied "${pkg.label}"`);
    setShowPackages(false);
  };

  /* Reads Project.costBreakdown — computed server-side from the actual canvas
     items every time the design is saved — so these numbers always match what
     the Designer's live Cost tab shows. */
  const generateFromDesign = () => {
    const cost = project?.costBreakdown;
    if (!cost) {
      toast.error('No design cost found yet. Open the Designer, place some elements, and save.');
      return;
    }

    const newItems = [];
    if (cost.lawn?.total > 0) {
      newItems.push({
        itemName: `${cost.lawn.label} (${cost.lawn.area} m²)`,
        category: 'Grass', quantity: cost.lawn.area, unitCost: cost.lawn.unitCost, totalCost: cost.lawn.total,
      });
    }
    cost.plants.forEach((p) => newItems.push({
      itemName: `${p.name} (×${p.quantity})`, category: 'Plants', quantity: p.quantity, unitCost: p.unitCost, totalCost: p.total,
    }));
    cost.features.forEach((f) => newItems.push({
      itemName: `${f.name} (×${f.quantity})`, category: 'Features', quantity: f.quantity, unitCost: f.unitCost, totalCost: f.total,
    }));

    if (!newItems.length) {
      toast.error('No elements found in the design.');
      return;
    }

    setLineItems((prev) => [...prev.filter((l) => l.itemName), ...newItems]);
    toast.success(`Generated ${newItems.length} line item${newItems.length !== 1 ? 's' : ''} from the design.`);
  };

  const removeLine = (idx) => setLineItems((prev) => prev.filter((_, i) => i !== idx));
  const addLine = () => setLineItems((prev) => [...prev, emptyLine()]);

  const subtotal = lineItems.reduce((s, l) => s + (Number(l.totalCost) || 0), 0);
  const laborCost = subtotal * 0.2;
  const total = subtotal + laborCost;

  /* Subtotal per category for summary */
  const byCategory = CATEGORIES.map((cat) => ({
    cat,
    total: lineItems
      .filter((l) => l.category === cat)
      .reduce((s, l) => s + (Number(l.totalCost) || 0), 0),
  })).filter((c) => c.total > 0);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post(`/estimates/${id}`, { lineItems, notes });
      toast.success('Estimate saved!');
    } catch {
      toast.error('Failed to save estimate');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl">
      {/* Back link */}
      <Link
        to={`/projects/${id}`}
        className="no-print inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-green-700 mb-5"
      >
        <ArrowLeft size={14} /> Back to Project
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Cost Estimator</h1>
          {project && <p className="text-sm text-slate-400 mt-0.5">{project.name}</p>}
        </div>
        <div className="flex gap-2 flex-wrap no-print">
          {/* Generate from design */}
          <button
            onClick={generateFromDesign}
            className="flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold px-3 py-2 rounded-xl text-sm transition-colors"
          >
            <Wand2 size={14} /> From Design
          </button>

          {/* Preset packages */}
          <div className="relative">
            <button
              onClick={() => setShowPackages((v) => !v)}
              className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold px-3 py-2 rounded-xl text-sm transition-colors border border-slate-200"
            >
              <Package size={14} /> Packages
            </button>
            {showPackages && (
              <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden z-20">
                {Object.entries(PACKAGES).map(([key, pkg]) => (
                  <button
                    key={key}
                    onClick={() => applyPackage(key)}
                    className="w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-green-50 hover:text-green-700 transition-colors border-b border-slate-50 last:border-0"
                  >
                    {pkg.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 border border-slate-200 text-slate-600 px-3 py-2 rounded-xl text-sm hover:bg-slate-50 transition-colors"
          >
            <Printer size={14} /> Print
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors"
          >
            <Save size={14} /> {saving ? 'Saving…' : 'Save Estimate'}
          </button>
        </div>
      </div>

      {/* Print header (only visible when printing) */}
      <div className="print-only hidden mb-6">
        <h1 className="text-2xl font-bold">{project?.name} — Cost Estimate</h1>
        <p className="text-sm text-slate-400">Generated on {new Date().toLocaleDateString()}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800 text-sm">Line Items</h2>
              <button
                onClick={addLine}
                className="no-print flex items-center gap-1 text-xs text-green-600 hover:text-green-800 font-medium"
              >
                <Plus size={13} /> Add row
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-4 py-2.5">Item</th>
                    <th className="text-left px-2 py-2.5">Category</th>
                    <th className="text-center px-2 py-2.5 w-16">Qty</th>
                    <th className="text-right px-2 py-2.5 w-20">Unit Rs</th>
                    <th className="text-right px-2 py-2.5 w-20">Total</th>
                    <th className="w-8 no-print"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {lineItems.map((line, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="px-4 py-2">
                        <input
                          value={line.itemName}
                          onChange={(e) => updateLine(idx, 'itemName', e.target.value)}
                          className="w-full text-sm border-0 focus:outline-none bg-transparent placeholder-slate-300"
                          placeholder="Item name…"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`hidden sm:inline text-xs px-2 py-0.5 rounded-full font-medium ${
                              CAT_COLOR[line.category] || 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {line.category}
                          </span>
                          <select
                            value={line.category}
                            onChange={(e) => updateLine(idx, 'category', e.target.value)}
                            className="no-print text-xs border border-slate-200 rounded px-1.5 py-1 focus:outline-none"
                          >
                            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                          </select>
                        </div>
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          min="0"
                          value={line.quantity}
                          onChange={(e) => updateLine(idx, 'quantity', e.target.value)}
                          className="w-16 text-center text-sm border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-green-400"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.unitCost}
                          onChange={(e) => updateLine(idx, 'unitCost', e.target.value)}
                          className="w-20 text-right text-sm border border-slate-200 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-green-400"
                        />
                      </td>
                      <td className="px-2 py-2 text-right font-semibold text-green-700">
                        Rs {(Number(line.totalCost) || 0).toFixed(2)}
                      </td>
                      <td className="pr-3 py-2 no-print">
                        <button
                          onClick={() => removeLine(idx)}
                          className="text-slate-300 hover:text-red-400 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Notes */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="Additional notes about this estimate…"
            />
          </div>
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          {/* Cost summary */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Cost Summary</h3>

            {/* Per-category breakdown */}
            {byCategory.length > 0 && (
              <div className="space-y-1.5 mb-4 pb-4 border-b border-slate-100">
                {byCategory.map(({ cat, total: catTotal }) => (
                  <div key={cat} className="flex items-center justify-between text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-full font-medium ${
                        CAT_COLOR[cat] || 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cat}
                    </span>
                    <span className="text-slate-600 font-medium">Rs {catTotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>Rs {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Labour (20%)</span>
                <span>Rs {laborCost.toFixed(2)}</span>
              </div>
              <div className="border-t border-slate-100 pt-2.5 flex justify-between font-bold text-slate-800 text-lg">
                <span>Total</span>
                <span className="text-green-600">Rs {total.toFixed(2)}</span>
              </div>
            </div>

            {project && (
              <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-400">
                Area: {project.dimensions?.width}m × {project.dimensions?.height}m ={' '}
                {project.dimensions?.width * project.dimensions?.height}m²
                {total > 0 && (
                  <p className="mt-0.5 font-medium text-slate-500">
                    ~Rs {(total / (project.dimensions?.width * project.dimensions?.height)).toFixed(2)}/m²
                  </p>
                )}
                {project.costBreakdown && (
                  <p className="mt-1.5 pt-1.5 border-t border-slate-100">
                    Designer's live canvas cost: <span className="font-semibold text-slate-600">Rs {project.costBreakdown.total.toFixed(2)}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Quick Add presets */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 no-print">
            <h3 className="font-semibold text-slate-700 mb-3 text-sm">Quick Add</h3>
            <div className="space-y-1">
              {PRESET_ITEMS.map((preset) => (
                <button
                  key={preset.itemName}
                  onClick={() => addPreset(preset)}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-green-50 text-xs transition-colors flex items-center justify-between gap-2"
                >
                  <span className="text-slate-700 font-medium truncate">{preset.itemName}</span>
                  <span className="text-green-600 flex-shrink-0 font-semibold">Rs {preset.unitCost}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
