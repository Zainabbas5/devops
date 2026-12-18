import { useState } from 'react';
import { Copy, Trash2, MousePointer2, Eye, EyeOff, Lock, Unlock } from 'lucide-react';
import useDesignStore from '../store/designStore';
import { calculateCost } from '../utils/cost';
import { clampToLawn } from '../utils/geometry';

const TABS = ['Properties', 'Layers', 'Cost'];

export default function RightPanel({ zoom, snap, measureMode, dimensions, plants }) {
  const [tab, setTab] = useState('Properties');
  const items = useDesignStore((s) => s.items);
  const selectedIds = useDesignStore((s) => s.selectedIds);

  return (
    <div className="w-64 bg-gray-900 border-l border-gray-800 flex flex-col flex-shrink-0">
      <div className="flex border-b border-gray-800 flex-shrink-0">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 text-xs font-semibold py-2.5 transition-colors ${
              tab === t ? 'text-white border-b-2 border-green-500' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Properties' && <PropertiesTab dimensions={dimensions} />}
      {tab === 'Layers' && <LayersTab items={items} selectedIds={selectedIds} />}
      {tab === 'Cost' && <CostTab items={items} dimensions={dimensions} plants={plants} />}

      <div className="p-3 border-t border-gray-800 space-y-1.5 flex-shrink-0">
        <StatRow label="Elements" value={items.length} />
        <StatRow label="Zoom" value={`${Math.round(zoom * 100)}%`} />
        <StatRow label="Snap" value={snap ? 'On' : 'Off'} valueClass={snap ? 'text-green-400' : 'text-gray-500'} />
        {measureMode && <StatRow label="Measure" value="Active" valueClass="text-yellow-400" />}
      </div>
    </div>
  );
}

function PropertiesTab({ dimensions }) {
  const items = useDesignStore((s) => s.items);
  const selectedIds = useDesignStore((s) => s.selectedIds);
  const updateItem = useDesignStore((s) => s.updateItem);
  const removeItems = useDesignStore((s) => s.removeItems);
  const duplicateItems = useDesignStore((s) => s.duplicateItems);
  const clearSelection = useDesignStore((s) => s.clearSelection);

  const primaryId = selectedIds[0];
  const item = items.find((it) => it.id === primaryId);

  if (!item) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-10 h-10 bg-gray-800 rounded-xl flex items-center justify-center mb-2">
          <MousePointer2 size={18} className="text-gray-600" />
        </div>
        <p className="text-gray-600 text-xs">Click an element to select it</p>
        <p className="text-gray-700 text-xs mt-1">Hold Shift to multi-select</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <div className="bg-gray-800 rounded-xl p-3 flex items-center gap-3">
        <span className="text-3xl">{item.icon}</span>
        <div className="min-w-0">
          <p className="text-white text-sm font-semibold truncate">{item.name}</p>
          <p className="text-gray-500 text-xs">{item.kind}</p>
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 mb-1 block">Custom Label</label>
        <input
          value={item.label || ''}
          onChange={(e) => updateItem(item.id, { label: e.target.value })}
          placeholder="Optional label shown on canvas…"
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-violet-500"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 mb-1.5 block">Position (meters)</label>
        <div className="grid grid-cols-2 gap-2">
          {[{ label: 'X', field: 'x' }, { label: 'Y', field: 'y' }].map(({ label, field }) => (
            <div key={field}>
              <label className="text-xs text-gray-600 mb-0.5 block">{label}</label>
              <input
                type="number" step="0.5"
                value={item[field]}
                onChange={(e) => {
                  const raw = parseFloat(e.target.value) || 0;
                  const clamped = clampToLawn(
                    field === 'x' ? raw : item.x, field === 'y' ? raw : item.y, dimensions, 0
                  );
                  updateItem(item.id, { [field]: clamped[field] });
                }}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-2 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-green-500"
              />
            </div>
          ))}
        </div>
      </div>

      {item.type === 'surface' ? (
        <div>
          <label className="text-xs font-medium text-gray-500 mb-1.5 block">Size (meters)</label>
          <div className="grid grid-cols-2 gap-2">
            {[{ label: 'Width', field: 'width' }, { label: 'Height', field: 'height' }].map(({ label, field }) => (
              <div key={field}>
                <label className="text-xs text-gray-600 mb-0.5 block">{label}</label>
                <input
                  type="number" step="0.5" min="0.3"
                  value={item[field]}
                  onChange={(e) => updateItem(item.id, { [field]: Math.max(0.3, parseFloat(e.target.value) || 0.3) })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-2 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-green-500"
                />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-xs font-medium text-gray-500">Rotation</label>
              <span className="text-xs text-gray-300">{item.rotation || 0}°</span>
            </div>
            <input
              type="range" min="0" max="360" step="1"
              value={item.rotation || 0}
              onChange={(e) => updateItem(item.id, { rotation: Number(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <label className="text-xs font-medium text-gray-500">Size Scale</label>
              <span className="text-xs text-gray-300">{(item.scale || 1).toFixed(1)}×</span>
            </div>
            <input
              type="range" min="0.5" max="2" step="0.1"
              value={item.scale || 1}
              onChange={(e) => updateItem(item.id, { scale: Number(e.target.value) })}
              className="w-full accent-green-500 cursor-pointer"
            />
          </div>
        </>
      )}

      <div className="flex gap-2 pt-1">
        <button onClick={() => duplicateItems(selectedIds)}
          className="flex-1 flex items-center justify-center gap-1.5 bg-gray-700 hover:bg-gray-600 text-gray-200 text-xs font-semibold py-2 rounded-lg transition-colors">
          <Copy size={11} /> Duplicate
        </button>
        <button onClick={() => removeItems(selectedIds)}
          className="flex-1 flex items-center justify-center gap-1.5 bg-red-900/50 hover:bg-red-800 text-red-300 text-xs font-semibold py-2 rounded-lg transition-colors">
          <Trash2 size={11} /> Delete
        </button>
      </div>

      <button onClick={clearSelection}
        className="w-full bg-gray-800 hover:bg-gray-700 text-gray-500 text-xs py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5">
        <MousePointer2 size={11} /> Deselect
      </button>

      {selectedIds.length > 1 && (
        <p className="text-xs text-green-500 text-center">
          +{selectedIds.length - 1} other{selectedIds.length > 2 ? 's' : ''} also selected (Shift+click)
        </p>
      )}
    </div>
  );
}

function LayersTab({ items, selectedIds }) {
  const select = useDesignStore((s) => s.select);
  const updateItem = useDesignStore((s) => s.updateItem);
  const removeItems = useDesignStore((s) => s.removeItems);

  if (!items.length) {
    return <div className="flex-1 flex items-center justify-center p-4 text-xs text-gray-600 text-center">No elements placed yet</div>;
  }

  return (
    <div className="flex-1 overflow-y-auto p-2 space-y-1">
      {items.map((it) => (
        <div
          key={it.id}
          onClick={() => select(it.id)}
          className={`flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
            selectedIds.includes(it.id) ? 'bg-green-900/30 border border-green-700/50' : 'bg-gray-800/60 hover:bg-gray-800 border border-transparent'
          }`}
        >
          <span className="text-base w-5 text-center flex-shrink-0">{it.icon}</span>
          <span className="text-gray-200 text-xs truncate flex-1">{it.label || it.name}</span>
          <button onClick={(e) => { e.stopPropagation(); updateItem(it.id, { hidden: !it.hidden }); }}
            className="text-gray-500 hover:text-white p-0.5" aria-label={it.hidden ? 'Show' : 'Hide'}>
            {it.hidden ? <EyeOff size={12} /> : <Eye size={12} />}
          </button>
          <button onClick={(e) => { e.stopPropagation(); updateItem(it.id, { locked: !it.locked }); }}
            className="text-gray-500 hover:text-white p-0.5" aria-label={it.locked ? 'Unlock' : 'Lock'}>
            {it.locked ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
          <button onClick={(e) => { e.stopPropagation(); removeItems([it.id]); }}
            className="text-gray-500 hover:text-red-400 p-0.5" aria-label="Delete">
            <Trash2 size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}

function CostTab({ items, dimensions, plants }) {
  const cost = calculateCost({ items, dimensions, plants });
  const allLines = [
    { ...cost.lawn, qty: `${cost.lawn.area} m²` },
    ...cost.plants.map((l) => ({ ...l, qty: `×${l.quantity}` })),
    ...cost.features.map((l) => ({ ...l, qty: `×${l.quantity}` })),
    ...cost.surfaces.map((l) => ({ ...l, qty: `${l.area} m²` })),
  ];

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Live Cost</p>

      {cost.hasMissingPrice && (
        <p className="text-xs text-amber-400 bg-amber-900/30 border border-amber-700/50 rounded-lg px-2.5 py-1.5">
          Some items have no configured price and are shown as Rs 0 — add a price in the cost config to include them.
        </p>
      )}

      <div className="space-y-1">
        {allLines.map((l, i) => (
          <div key={i} className="flex items-center justify-between bg-gray-800/60 rounded-lg px-2.5 py-1.5 text-xs">
            <span className="text-gray-300 truncate">
              {l.label || l.name} <span className="text-gray-600">{l.qty}</span>
              {l.priceMissing && <span className="text-amber-400 ml-1">⚠</span>}
            </span>
            <span className="text-gray-200 font-semibold flex-shrink-0 ml-2">Rs {l.total.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-gray-800 space-y-1.5 text-xs">
        <div className="flex justify-between text-gray-500">
          <span>Material Subtotal</span><span>Rs {cost.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>Installation ({Math.round(cost.installationPercent * 100)}%)</span><span>Rs {cost.installation.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>Labour ({Math.round(cost.labourPercent * 100)}%)</span><span>Rs {cost.labour.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm font-bold text-white pt-1">
          <span>Total</span><span className="text-green-400">Rs {cost.total.toFixed(2)}</span>
        </div>
      </div>

      <p className="text-xs text-gray-700 pt-1">Saved to the project (and cross-checked by the server) every time you hit Save.</p>
    </div>
  );
}

function StatRow({ label, value, valueClass = 'text-gray-300' }) {
  return (
    <div className="flex justify-between">
      <span className="text-xs text-gray-600">{label}</span>
      <span className={`text-xs font-semibold ${valueClass}`}>{value}</span>
    </div>
  );
}
