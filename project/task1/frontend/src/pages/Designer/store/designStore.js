import { create } from 'zustand';

const HISTORY_LIMIT = 50;
let idCounter = 1;
const genId = () => `it_${Date.now()}_${idCounter++}`;

// Old (pre-v2) saved designs stored elements in canvas pixels, anchored to a
// fixed 40px grid with the lawn starting at pixel (40, 40). v2 stores plain
// meters instead, so the canvas can be drawn at any pixel size (zoom, screen
// width, etc.) without ever touching saved data.
const LEGACY_GRID_SIZE = 40;
const LEGACY_OFFSET = 40;
const PLANT_KINDS = ['tree', 'palm', 'shrub', 'rose', 'flower', 'grass'];

function migrateLegacyElement(el) {
  return {
    id: genId(),
    type: PLANT_KINDS.includes(el.id) ? 'plant' : 'object',
    kind: el.id,
    name: el.name,
    icon: el.icon,
    x: +(((el.x - LEGACY_OFFSET) / LEGACY_GRID_SIZE).toFixed(3)),
    y: +(((el.y - LEGACY_OFFSET) / LEGACY_GRID_SIZE).toFixed(3)),
    size: +(((el.size || 30) / LEGACY_GRID_SIZE).toFixed(3)),
    rotation: el.rotation || 0,
    scale: el.scale || 1,
    label: el.label || '',
    locked: false,
    hidden: false,
  };
}

/* Reads a saved Project.designJSON in either format and returns a flat items
   array in the current (v2) shape. Old designs are upgraded in memory and
   only actually become v2 on disk the next time the user saves. */
export function loadItemsFromDesignJSON(designJSON) {
  if (!designJSON) return [];
  if (designJSON.version === 2 && Array.isArray(designJSON.items)) return designJSON.items;
  if (Array.isArray(designJSON.elements)) return designJSON.elements.map(migrateLegacyElement);
  return [];
}

const useDesignStore = create((set, get) => ({
  items: [],
  selectedIds: [],
  tool: 'select', // 'select' | 'measure' | 'draw-surface'
  drawKind: null, // which surface kind is armed when tool === 'draw-surface'
  zoom: 1,
  stageX: 0, // Konva stage pan offset, px
  stageY: 0,
  grid: true,
  snap: true,
  cursor: null, // { x, y } in meters, or null when off-canvas
  past: [],
  future: [],

  loadDesign: (designJSON) => {
    set({ items: loadItemsFromDesignJSON(designJSON), selectedIds: [], past: [], future: [] });
  },

  pushHistory: () => {
    const snapshot = JSON.stringify(get().items);
    set((s) => ({ past: [...s.past.slice(-(HISTORY_LIMIT - 1)), snapshot], future: [] }));
  },

  undo: () => {
    const { past, items } = get();
    if (!past.length) return;
    const previous = past[past.length - 1];
    set((s) => ({
      items: JSON.parse(previous),
      past: s.past.slice(0, -1),
      future: [JSON.stringify(items), ...s.future].slice(0, HISTORY_LIMIT),
      selectedIds: [],
    }));
  },

  redo: () => {
    const { future, items } = get();
    if (!future.length) return;
    const next = future[0];
    set((s) => ({
      items: JSON.parse(next),
      future: s.future.slice(1),
      past: [...s.past, JSON.stringify(items)].slice(-HISTORY_LIMIT),
      selectedIds: [],
    }));
  },

  // `partial` may include an `id` (e.g. from an AI-generated element) but we
  // always assign our own, so two sources can never collide.
  addItem: (partial) => {
    get().pushHistory();
    const item = { rotation: 0, scale: 1, label: '', locked: false, hidden: false, ...partial, id: genId() };
    set((s) => ({ items: [...s.items, item] }));
    return item;
  },

  addItems: (partials) => {
    if (!partials.length) return;
    get().pushHistory();
    const items = partials.map((p) => ({
      rotation: 0, scale: 1, label: '', locked: false, hidden: false, ...p, id: genId(),
    }));
    set((s) => ({ items: [...s.items, ...items] }));
  },

  updateItem: (id, changes) => {
    set((s) => ({ items: s.items.map((it) => (it.id === id ? { ...it, ...changes } : it)) }));
  },

  moveItems: (ids, dx, dy) => {
    set((s) => ({
      items: s.items.map((it) => (ids.includes(it.id) ? { ...it, x: it.x + dx, y: it.y + dy } : it)),
    }));
  },

  select: (id, { additive = false } = {}) => {
    set((s) => {
      if (!additive) return { selectedIds: id ? [id] : [] };
      if (!id) return s;
      return {
        selectedIds: s.selectedIds.includes(id)
          ? s.selectedIds.filter((x) => x !== id)
          : [...s.selectedIds, id],
      };
    });
  },

  clearSelection: () => set({ selectedIds: [] }),

  removeItems: (ids) => {
    if (!ids.length) return;
    get().pushHistory();
    set((s) => ({
      items: s.items.filter((it) => !ids.includes(it.id)),
      selectedIds: s.selectedIds.filter((id) => !ids.includes(id)),
    }));
  },

  duplicateItems: (ids) => {
    const toCopy = get().items.filter((it) => ids.includes(it.id));
    if (!toCopy.length) return;
    get().pushHistory();
    const copies = toCopy.map((it) => ({ ...it, id: genId(), x: it.x + 0.5, y: it.y + 0.5 }));
    set((s) => ({ items: [...s.items, ...copies], selectedIds: copies.map((c) => c.id) }));
  },

  setCursor: (cursor) => set({ cursor }),
  setTool: (tool) => set({ tool }),
  setZoom: (zoom) => set({ zoom: Math.max(0.35, Math.min(2.5, zoom)) }),
  setStagePos: (stageX, stageY) => set({ stageX, stageY }),
  resetView: (zoom = 1) => set({ zoom, stageX: 0, stageY: 0 }),
  setDrawKind: (kind) => set({ drawKind: kind, tool: kind ? 'draw-surface' : 'select' }),
  toggleGrid: () => set((s) => ({ grid: !s.grid })),
  toggleSnap: () => set((s) => ({ snap: !s.snap })),
}));

export default useDesignStore;
