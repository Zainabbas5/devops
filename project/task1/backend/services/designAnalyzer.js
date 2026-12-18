// Reads a project's saved design straight from the database and turns it
// into a clean summary the needs engine can work from. Never trusts anything
// the client might send about plants/areas — only what's actually saved.
const Project = require('../models/Project');
const Plant = require('../models/Plant');
const { GENERIC_PLANT_STANDINS } = require('../config/maintenanceRules');

/* A canvas plant that isn't linked to a real catalog Plant yet (generic kinds
   like 'tree'/'shrub' from the Designer) gets a reasonable stand-in profile
   so scheduling still works. Once Designer items carry a real plantId this
   branch simply stops being used for that item. */
function standInPlant(kind, name) {
  const base = GENERIC_PLANT_STANDINS[kind] || GENERIC_PLANT_STANDINS.shrub;
  return { _id: null, name: name || kind, ...base };
}

/* Returns:
   { plants: [{ plant, count }], lawnArea, hasSprinkler, climateZone,
     latitude, startDate }
   or null if the project doesn't exist / doesn't belong to this user. */
async function analyzeDesign(projectId, userId) {
  const project = await Project.findOne({ _id: projectId, user: userId });
  if (!project) return null;

  const items = Array.isArray(project.designJSON?.items) ? project.designJSON.items : [];
  const plantCounts = new Map(); // key -> { plantId, kind, name, count }
  let hasSprinkler = false;

  for (const item of items) {
    if (item.hidden) continue;

    if (item.type === 'plant') {
      const key = item.plantId ? String(item.plantId) : `kind:${item.kind}`;
      const existing = plantCounts.get(key);
      if (existing) existing.count += 1;
      else plantCounts.set(key, { plantId: item.plantId || null, kind: item.kind, name: item.name, count: 1 });
    } else if (item.type === 'object' && (item.kind === 'sprinkler' || item.kind === 'fountain')) {
      hasSprinkler = true;
    }
  }

  const plantIds = [...plantCounts.values()].filter((p) => p.plantId).map((p) => p.plantId);
  const catalogPlants = plantIds.length ? await Plant.find({ _id: { $in: plantIds } }) : [];
  const catalogMap = new Map(catalogPlants.map((p) => [String(p._id), p]));

  const plants = [...plantCounts.values()].map((p) => ({
    plant: p.plantId && catalogMap.get(String(p.plantId))
      ? catalogMap.get(String(p.plantId))
      : standInPlant(p.kind, p.name),
    count: p.count,
  }));

  return {
    project,
    plants,
    lawnArea: (project.dimensions?.width || 0) * (project.dimensions?.height || 0),
    hasSprinkler,
    climateZone: project.climateZone,
    latitude: project.latitude,
    startDate: project.startedAt || new Date(),
  };
}

module.exports = { analyzeDesign };
