// Authoritative cost calculation — the client's own total is never trusted,
// this is what actually gets saved on the Project. Kept in sync with
// frontend/src/pages/Designer/utils/cost.js (same shape, same numbers).
const COST_CONFIG = {
  lawnPerSqm: 8,
  installationPercent: 0.10,
  labourPercent: 0.20,
  plants: {
    tree: 45, palm: 60, shrub: 18, rose: 22, flower: 8, grass: 5,
  },
  features: {
    pathway: 15, pond: 300, fountain: 450, bench: 120, light: 35, fence: 25,
    patio: 200, shed: 650, compost: 40, gazebo: 900, pool: 3500, pergola: 850,
    birdbath: 60, firepit: 180, veggie: 90,
  },
  surfaces: {
    bed: 12, path: 15, paving: 20, gravel: 10, water: 40,
  },
};

/* items: the designJSON.items array. dimensions: Project.dimensions.
   plantsCatalog: Plant documents, used to price items carrying a plantId. */
function calculateDesignCost(items = [], dimensions = {}, plantsCatalog = []) {
  const plantMap = new Map(plantsCatalog.map((p) => [String(p._id), p]));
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
        plantId: catalogPlant ? catalogPlant._id : null,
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
      const area = Math.round((item.width || 0) * (item.height || 0) * 100) / 100;
      surfaceLines.push({
        name: item.name, kind: item.kind, area, unitCost, priceMissing,
        total: Math.round(area * unitCost * 100) / 100,
      });
    }
  }

  const round2 = (n) => Math.round(n * 100) / 100;

  const plantLines = [...plantCounts.values()].map((l) => ({ ...l, total: round2(l.quantity * l.unitCost) }));
  const featureLines = [...featureCounts.values()].map((l) => ({ ...l, total: round2(l.quantity * l.unitCost) }));

  const area = round2((dimensions?.width || 0) * (dimensions?.height || 0));
  const lawn = { label: 'Lawn (turf)', area, unitCost: COST_CONFIG.lawnPerSqm, total: round2(area * COST_CONFIG.lawnPerSqm) };

  const plantsTotal = plantLines.reduce((s, l) => s + l.total, 0);
  const featuresTotal = featureLines.reduce((s, l) => s + l.total, 0);
  const surfacesTotal = surfaceLines.reduce((s, l) => s + l.total, 0);
  const hasMissingPrice = [...plantLines, ...featureLines, ...surfaceLines].some((l) => l.priceMissing);

  const subtotal = round2(lawn.total + plantsTotal + featuresTotal + surfacesTotal);
  const installation = round2(subtotal * COST_CONFIG.installationPercent);
  const labour = round2(subtotal * COST_CONFIG.labourPercent);
  const total = round2(subtotal + installation + labour);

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

module.exports = { calculateDesignCost, COST_CONFIG };
