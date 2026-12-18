// All prices live here so they're easy to change in one place.
// Kept in sync with backend/utils/designCost.js (same shape, same numbers) —
// the frontend copy gives live feedback while editing; the backend copy is
// the authoritative one actually saved on the project (the client's number
// is never trusted).
export const COST_CONFIG = {
  lawnPerSqm: 8,          // turf/grass cost for the whole lawn area, Rs/m²
  installationPercent: 0.10,
  labourPercent: 0.20,
  plants: {               // Rs per unit — used until a placed plant links to a real catalog price (Step 4)
    tree: 45, palm: 60, shrub: 18, rose: 22, flower: 8, grass: 5,
  },
  features: {             // Rs per unit, non-plant canvas objects
    pathway: 15, pond: 300, fountain: 450, bench: 120, light: 35, fence: 25,
    patio: 200, shed: 650, compost: 40, gazebo: 900, pool: 3500, pergola: 850,
    birdbath: 60, firepit: 180, veggie: 90,
  },
  surfaces: {             // Rs per m², rectangular garden beds / paths / etc.
    bed: 12, path: 15, paving: 20, gravel: 10, water: 40,
  },
};

/* Pure function: reads every canvas item + the lawn's real area and returns
   a full cost breakdown. `plants` is the /api/plants catalog — when a placed
   item carries a `plantId` matching a catalog entry, its real costPerUnit is
   used instead of the generic kind price. Any kind with no configured price
   is flagged with `priceMissing: true` rather than silently costing Rs 0. */
export function calculateCost({ items = [], dimensions, plants = [] }) {
  const plantMap = new Map(plants.map((p) => [String(p._id), p]));
  const plantCounts = new Map();
  const featureCounts = new Map();
  const surfaceLines = [];

  for (const item of items) {
    if (item.hidden) continue;

    if (item.type === 'plant') {
      const catalogPlant = item.plantId ? plantMap.get(String(item.plantId)) : null;
      const priceMissing = !catalogPlant && !(item.kind in COST_CONFIG.plants);
      const unitCost = catalogPlant ? catalogPlant.costPerUnit : (COST_CONFIG.plants[item.kind] ?? 0);
      const key = catalogPlant ? `catalog:${catalogPlant._id}` : `kind:${item.kind}`;
      const existing = plantCounts.get(key);
      if (existing) existing.quantity += 1;
      else plantCounts.set(key, {
        name: catalogPlant ? catalogPlant.name : item.name,
        kind: item.kind,
        plantId: catalogPlant?._id || null,
        quantity: 1,
        unitCost,
        priceMissing,
      });
    } else if (item.type === 'object') {
      const priceMissing = !(item.kind in COST_CONFIG.features);
      const unitCost = COST_CONFIG.features[item.kind] ?? 0;
      const existing = featureCounts.get(item.kind);
      if (existing) existing.quantity += 1;
      else featureCounts.set(item.kind, { name: item.name, kind: item.kind, quantity: 1, unitCost, priceMissing });
    } else if (item.type === 'surface') {
      const priceMissing = !(item.kind in COST_CONFIG.surfaces);
      const unitCost = COST_CONFIG.surfaces[item.kind] ?? 0;
      const area = +((item.width || 0) * (item.height || 0)).toFixed(2);
      surfaceLines.push({
        name: item.name, kind: item.kind, area, unitCost, priceMissing,
        total: +(area * unitCost).toFixed(2),
      });
    }
  }

  const plantLines = [...plantCounts.values()].map((l) => ({ ...l, total: +(l.quantity * l.unitCost).toFixed(2) }));
  const featureLines = [...featureCounts.values()].map((l) => ({ ...l, total: +(l.quantity * l.unitCost).toFixed(2) }));

  const area = +(((dimensions?.width || 0) * (dimensions?.height || 0)).toFixed(2));
  const lawn = {
    label: 'Lawn (turf)', area, unitCost: COST_CONFIG.lawnPerSqm,
    total: +(area * COST_CONFIG.lawnPerSqm).toFixed(2),
  };

  const plantsTotal = plantLines.reduce((s, l) => s + l.total, 0);
  const featuresTotal = featureLines.reduce((s, l) => s + l.total, 0);
  const surfacesTotal = surfaceLines.reduce((s, l) => s + l.total, 0);
  const hasMissingPrice = [...plantLines, ...featureLines, ...surfaceLines].some((l) => l.priceMissing);

  const subtotal = +(lawn.total + plantsTotal + featuresTotal + surfacesTotal).toFixed(2);
  const installation = +(subtotal * COST_CONFIG.installationPercent).toFixed(2);
  const labour = +(subtotal * COST_CONFIG.labourPercent).toFixed(2);
  const total = +(subtotal + installation + labour).toFixed(2);

  return {
    lawn,
    plants: plantLines,
    features: featureLines,
    surfaces: surfaceLines,
    plantIds: plantLines.filter((l) => l.plantId).map((l) => l.plantId),
    hasMissingPrice,
    subtotal,
    installationPercent: COST_CONFIG.installationPercent,
    installation,
    labourPercent: COST_CONFIG.labourPercent,
    labour,
    total,
  };
}
