// Ready-made professional layouts for the "Templates" tab. Every position is
// a fraction (0–1) of the lawn's real width/height, so a template scales to
// whatever size lawn the project actually has instead of assuming 10×10m.
// `instantiateTemplate` below turns these into real addItems() partials.

export const TEMPLATES = [
  {
    id: 'classic-symmetry',
    name: 'Classic Symmetry',
    tagline: 'Formal, balanced planting mirrored across a central path',
    bestFor: 'Front lawns, formal gardens',
    icon: '🏛️',
    layout: [
      { type: 'surface', kind: 'path', x: 0.44, y: 0.06, w: 0.12, h: 0.88 },
      { type: 'plant', kind: 'tree', x: 0.12, y: 0.14 },
      { type: 'plant', kind: 'tree', x: 0.88, y: 0.14 },
      { type: 'plant', kind: 'shrub', x: 0.22, y: 0.14 },
      { type: 'plant', kind: 'shrub', x: 0.78, y: 0.14 },
      { type: 'plant', kind: 'rose', x: 0.2, y: 0.32 },
      { type: 'plant', kind: 'rose', x: 0.8, y: 0.32 },
      { type: 'plant', kind: 'rose', x: 0.2, y: 0.5 },
      { type: 'plant', kind: 'rose', x: 0.8, y: 0.5 },
      { type: 'plant', kind: 'shrub', x: 0.22, y: 0.68 },
      { type: 'plant', kind: 'shrub', x: 0.78, y: 0.68 },
      { type: 'object', kind: 'light', x: 0.3, y: 0.08 },
      { type: 'object', kind: 'light', x: 0.7, y: 0.08 },
      { type: 'object', kind: 'bench', x: 0.5, y: 0.88 },
    ],
  },
  {
    id: 'modern-minimalist',
    name: 'Modern Minimalist',
    tagline: 'Clean lines, one feature tree, a crisp paved corner',
    bestFor: 'Small–medium contemporary gardens',
    icon: '◻️',
    layout: [
      { type: 'surface', kind: 'paving', x: 0.58, y: 0.58, w: 0.34, h: 0.34 },
      { type: 'surface', kind: 'path', x: 0.06, y: 0.46, w: 0.5, h: 0.08 },
      { type: 'plant', kind: 'tree', x: 0.2, y: 0.22 },
      { type: 'plant', kind: 'shrub', x: 0.1, y: 0.1 },
      { type: 'plant', kind: 'shrub', x: 0.32, y: 0.1 },
      { type: 'plant', kind: 'grass', x: 0.1, y: 0.3 },
      { type: 'object', kind: 'firepit', x: 0.75, y: 0.75 },
      { type: 'object', kind: 'light', x: 0.9, y: 0.55 },
      { type: 'object', kind: 'light', x: 0.9, y: 0.9 },
    ],
  },
  {
    id: 'cottage-garden',
    name: 'Cottage Garden',
    tagline: 'Informal, abundant flower and shrub borders',
    bestFor: 'Backyards, relaxed family gardens',
    icon: '🌸',
    layout: [
      { type: 'plant', kind: 'flower', x: 0.08, y: 0.1 },
      { type: 'plant', kind: 'flower', x: 0.18, y: 0.08 },
      { type: 'plant', kind: 'rose', x: 0.1, y: 0.22 },
      { type: 'plant', kind: 'flower', x: 0.9, y: 0.1 },
      { type: 'plant', kind: 'flower', x: 0.8, y: 0.08 },
      { type: 'plant', kind: 'rose', x: 0.88, y: 0.22 },
      { type: 'plant', kind: 'shrub', x: 0.06, y: 0.4 },
      { type: 'plant', kind: 'shrub', x: 0.94, y: 0.4 },
      { type: 'plant', kind: 'flower', x: 0.1, y: 0.55 },
      { type: 'plant', kind: 'flower', x: 0.9, y: 0.55 },
      { type: 'plant', kind: 'rose', x: 0.07, y: 0.72 },
      { type: 'plant', kind: 'rose', x: 0.93, y: 0.72 },
      { type: 'plant', kind: 'tree', x: 0.15, y: 0.85 },
      { type: 'object', kind: 'birdbath', x: 0.5, y: 0.5 },
      { type: 'object', kind: 'bench', x: 0.5, y: 0.85 },
    ],
  },
  {
    id: 'mediterranean-courtyard',
    name: 'Mediterranean Courtyard',
    tagline: 'Sunny patio, pergola, fountain and palms',
    bestFor: 'Patios, courtyards, warm climates',
    icon: '🏺',
    layout: [
      { type: 'surface', kind: 'paving', x: 0.25, y: 0.3, w: 0.5, h: 0.45 },
      { type: 'object', kind: 'pergola', x: 0.5, y: 0.4 },
      { type: 'object', kind: 'fountain', x: 0.5, y: 0.14 },
      { type: 'plant', kind: 'palm', x: 0.12, y: 0.16 },
      { type: 'plant', kind: 'palm', x: 0.88, y: 0.16 },
      { type: 'plant', kind: 'palm', x: 0.12, y: 0.84 },
      { type: 'plant', kind: 'palm', x: 0.88, y: 0.84 },
      { type: 'plant', kind: 'shrub', x: 0.2, y: 0.5 },
      { type: 'plant', kind: 'shrub', x: 0.8, y: 0.5 },
      { type: 'object', kind: 'light', x: 0.3, y: 0.78 },
      { type: 'object', kind: 'light', x: 0.7, y: 0.78 },
    ],
  },
  {
    id: 'family-backyard',
    name: 'Family Backyard',
    tagline: 'Open play lawn, seating corner, veggie patch, storage',
    bestFor: 'Larger backyards',
    icon: '🏡',
    layout: [
      { type: 'object', kind: 'shed', x: 0.9, y: 0.1 },
      { type: 'surface', kind: 'paving', x: 0.65, y: 0.65, w: 0.3, h: 0.3 },
      { type: 'object', kind: 'firepit', x: 0.8, y: 0.8 },
      { type: 'object', kind: 'bench', x: 0.68, y: 0.85 },
      { type: 'surface', kind: 'bed', x: 0.05, y: 0.7, w: 0.22, h: 0.22 },
      { type: 'object', kind: 'veggie', x: 0.16, y: 0.81 },
      { type: 'plant', kind: 'tree', x: 0.12, y: 0.15 },
      { type: 'plant', kind: 'shrub', x: 0.06, y: 0.35 },
      { type: 'plant', kind: 'shrub', x: 0.94, y: 0.4 },
      { type: 'object', kind: 'light', x: 0.5, y: 0.06 },
      { type: 'object', kind: 'light', x: 0.5, y: 0.94 },
    ],
  },
  {
    id: 'zen-garden',
    name: 'Zen Garden',
    tagline: 'Gravel, calm water and sparse, deliberate planting',
    bestFor: 'Meditation spaces, side gardens',
    icon: '☯️',
    layout: [
      { type: 'surface', kind: 'gravel', x: 0.08, y: 0.08, w: 0.84, h: 0.84 },
      { type: 'surface', kind: 'path', x: 0.44, y: 0.08, w: 0.1, h: 0.84 },
      { type: 'object', kind: 'pond', x: 0.72, y: 0.3 },
      { type: 'plant', kind: 'palm', x: 0.2, y: 0.2 },
      { type: 'plant', kind: 'shrub', x: 0.25, y: 0.35 },
      { type: 'plant', kind: 'shrub', x: 0.75, y: 0.7 },
      { type: 'object', kind: 'gazebo', x: 0.22, y: 0.75 },
      { type: 'object', kind: 'birdbath', x: 0.78, y: 0.85 },
    ],
  },
];

/* Canonical real-world sizes per kind, copied from LeftPanel's catalogs so a
   template never has to repeat them and always matches what dragging the
   same item from the sidebar would produce. */
const PLANT_SIZE = { tree: 1.1, palm: 1.0, shrub: 0.8, rose: 0.7, flower: 0.55, grass: 1.25 };
const OBJECT_SIZE = {
  pathway: 0.55, pond: 1.1, fountain: 0.8, bench: 0.7, light: 0.45, fence: 0.55,
  patio: 1.25, shed: 1.0, compost: 0.65, gazebo: 1.1, pool: 1.25, pergola: 1.1,
  birdbath: 0.65, firepit: 0.75, veggie: 0.9,
};
const NAME = {
  tree: 'Tree', palm: 'Palm Tree', shrub: 'Shrub', rose: 'Rose Bush', flower: 'Flowers', grass: 'Grass Patch',
  pathway: 'Pathway', pond: 'Pond', fountain: 'Fountain', bench: 'Garden Bench', light: 'Garden Light',
  fence: 'Fence', patio: 'Patio Area', shed: 'Garden Shed', compost: 'Compost Bin', gazebo: 'Gazebo',
  pool: 'Swimming Pool', pergola: 'Pergola', birdbath: 'Bird Bath', firepit: 'Fire Pit', veggie: 'Veggie Patch',
  bed: 'Garden Bed', path: 'Path', paving: 'Paving', gravel: 'Gravel', water: 'Water Feature',
};
const ICON = {
  tree: '🌳', palm: '🌴', shrub: '🌿', rose: '🌹', flower: '🌸', grass: '🌱',
  pathway: '🟫', pond: '💧', fountain: '⛲', bench: '🪑', light: '💡', fence: '🟧',
  patio: '⬜', shed: '🏚️', compost: '♻️', gazebo: '⛺', pool: '🏊', pergola: '🏗️',
  birdbath: '🐦', firepit: '🔥', veggie: '🥦', bed: '🟫', path: '🚶', paving: '⬜', water: '💧',
};

/* Converts a template's fractional layout into real addItems() partials for
   this project's actual lawn size, clamping everything a little inside the
   boundary so nothing lands exactly on (or past) the edge. */
export function instantiateTemplate(template, dimensions) {
  const w = Math.max(1, dimensions?.width || 10);
  const h = Math.max(1, dimensions?.height || 10);
  const clamp = (v, max) => Math.min(Math.max(v, 0.2), Math.max(0.2, max - 0.2));

  return template.layout.map((el) => {
    const x = +clamp(el.x * w, w).toFixed(2);
    const y = +clamp(el.y * h, h).toFixed(2);
    if (el.type === 'surface') {
      const width = +Math.max(0.5, Math.min(el.w * w, w - x)).toFixed(2);
      const height = +Math.max(0.5, Math.min(el.h * h, h - y)).toFixed(2);
      return {
        type: 'surface', kind: el.kind, shape: 'rect',
        name: NAME[el.kind], icon: ICON[el.kind],
        x, y, width, height,
      };
    }
    const sizeMap = el.type === 'plant' ? PLANT_SIZE : OBJECT_SIZE;
    return {
      type: el.type, kind: el.kind, name: NAME[el.kind], icon: ICON[el.kind],
      size: sizeMap[el.kind] || 0.8, x, y,
    };
  });
}
