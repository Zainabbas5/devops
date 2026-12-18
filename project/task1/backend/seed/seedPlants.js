const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Plant = require('../models/Plant');
const { getPlantCareDefaults } = require('../utils/plantCareDefaults');

dotenv.config({ path: '../.env' });

const rawPlants = [
  // TREES
  { name: 'Oak Tree', scientificName: 'Quercus robur', category: 'tree', description: 'Majestic shade tree, long-lived and wildlife-friendly.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'continental'], size: 'large', costPerUnit: 45, maintenanceLevel: 'low', tags: ['shade', 'native', 'wildlife'], canvasIcon: '🌳', color: '#2E7D32' },
  { name: 'Cherry Blossom', scientificName: 'Prunus serrulata', category: 'tree', description: 'Beautiful spring flowering tree with pink blossoms.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate'], size: 'medium', costPerUnit: 55, maintenanceLevel: 'medium', tags: ['flowering', 'ornamental'], canvasIcon: '🌸', color: '#E91E63' },
  { name: 'Maple Tree', scientificName: 'Acer palmatum', category: 'tree', description: 'Stunning autumn colours, great as focal point.', sunRequirement: 'partial-shade', waterNeeds: 'moderate', climateZones: ['temperate', 'continental'], size: 'medium', costPerUnit: 50, maintenanceLevel: 'low', tags: ['autumn', 'colour', 'ornamental'], canvasIcon: '🍁', color: '#E65100' },
  { name: 'Palm Tree', scientificName: 'Phoenix dactylifera', category: 'tree', description: 'Tropical feel, tolerates heat and drought when established.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['tropical', 'arid'], size: 'large', costPerUnit: 80, maintenanceLevel: 'low', tags: ['tropical', 'drought-tolerant'], canvasIcon: '🌴', color: '#33691E' },
  { name: 'Weeping Willow', scientificName: 'Salix babylonica', category: 'tree', description: 'Graceful weeping form, ideal near water features.', sunRequirement: 'full-sun', waterNeeds: 'high', climateZones: ['temperate', 'continental'], size: 'large', costPerUnit: 60, maintenanceLevel: 'medium', tags: ['water', 'ornamental', 'shade'], canvasIcon: '🌿', color: '#558B2F' },
  { name: 'Magnolia', scientificName: 'Magnolia grandiflora', category: 'tree', description: 'Large white blooms, elegant evergreen tree.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'tropical'], size: 'large', costPerUnit: 70, maintenanceLevel: 'medium', tags: ['flowering', 'evergreen'], canvasIcon: '🌺', color: '#F8BBD0' },
  { name: 'Olive Tree', scientificName: 'Olea europaea', category: 'tree', description: 'Mediterranean classic, drought tolerant with silvery leaves.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['arid', 'temperate'], size: 'medium', costPerUnit: 65, maintenanceLevel: 'low', tags: ['drought-tolerant', 'mediterranean'], canvasIcon: '🫒', color: '#9E9D24' },

  // SHRUBS
  { name: 'Rose Bush', scientificName: 'Rosa spp.', category: 'shrub', description: 'Classic garden rose with fragrant blooms.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'continental'], size: 'medium', costPerUnit: 20, maintenanceLevel: 'high', tags: ['flowering', 'fragrant', 'classic'], canvasIcon: '🌹', color: '#C62828' },
  { name: 'Lavender', scientificName: 'Lavandula angustifolia', category: 'shrub', description: 'Aromatic purple flowers, attracts pollinators.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['temperate', 'arid'], size: 'small', costPerUnit: 12, maintenanceLevel: 'low', tags: ['aromatic', 'pollinators', 'drought-tolerant'], canvasIcon: '💜', color: '#7B1FA2' },
  { name: 'Boxwood', scientificName: 'Buxus sempervirens', category: 'shrub', description: 'Dense evergreen, perfect for hedges and topiary.', sunRequirement: 'partial-shade', waterNeeds: 'moderate', climateZones: ['temperate', 'continental'], size: 'small', costPerUnit: 15, maintenanceLevel: 'medium', tags: ['hedge', 'evergreen', 'topiary'], canvasIcon: '🟩', color: '#1B5E20' },
  { name: 'Hydrangea', scientificName: 'Hydrangea macrophylla', category: 'shrub', description: 'Large colourful flowerheads in summer.', sunRequirement: 'partial-shade', waterNeeds: 'high', climateZones: ['temperate'], size: 'medium', costPerUnit: 25, maintenanceLevel: 'medium', tags: ['flowering', 'summer', 'colour'], canvasIcon: '💙', color: '#1565C0' },
  { name: 'Rhododendron', scientificName: 'Rhododendron spp.', category: 'shrub', description: 'Spectacular spring blooms, thrives in acidic soil.', sunRequirement: 'partial-shade', waterNeeds: 'moderate', climateZones: ['temperate'], size: 'large', costPerUnit: 35, maintenanceLevel: 'medium', tags: ['flowering', 'spring', 'acidic-soil'], canvasIcon: '🌷', color: '#AD1457' },
  { name: 'Jasmine', scientificName: 'Jasminum officinale', category: 'shrub', description: 'Highly fragrant white flowers in summer.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'tropical'], size: 'medium', costPerUnit: 18, maintenanceLevel: 'medium', tags: ['fragrant', 'climbing', 'flowering'], canvasIcon: '⚪', color: '#F5F5F5' },
  { name: 'Forsythia', scientificName: 'Forsythia x intermedia', category: 'shrub', description: 'Bright yellow flowers signal early spring.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'continental'], size: 'medium', costPerUnit: 16, maintenanceLevel: 'low', tags: ['spring', 'yellow', 'flowering'], canvasIcon: '🌼', color: '#F9A825' },

  // FLOWERS
  { name: 'Sunflower', scientificName: 'Helianthus annuus', category: 'flower', description: 'Tall cheerful annual with large yellow flowers.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'continental', 'arid'], size: 'large', costPerUnit: 5, maintenanceLevel: 'low', tags: ['annual', 'yellow', 'birds'], canvasIcon: '🌻', color: '#F9A825' },
  { name: 'Tulip', scientificName: 'Tulipa spp.', category: 'flower', description: 'Classic spring bulb available in many colours.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['temperate', 'continental'], size: 'small', costPerUnit: 8, maintenanceLevel: 'low', tags: ['bulb', 'spring', 'classic'], canvasIcon: '🌷', color: '#E53935' },
  { name: 'Marigold', scientificName: 'Tagetes spp.', category: 'flower', description: 'Bright orange/yellow, repels pests naturally.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['tropical', 'temperate', 'arid'], size: 'small', costPerUnit: 4, maintenanceLevel: 'low', tags: ['pest-repellent', 'annual', 'border'], canvasIcon: '🟠', color: '#EF6C00' },
  { name: 'Daisy', scientificName: 'Leucanthemum vulgare', category: 'flower', description: 'Classic white daisy, great for borders and meadows.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['temperate', 'continental'], size: 'small', costPerUnit: 6, maintenanceLevel: 'low', tags: ['wildflower', 'border', 'native'], canvasIcon: '🌼', color: '#FFFFFF' },
  { name: 'Petunia', scientificName: 'Petunia spp.', category: 'flower', description: 'Trailing or upright, great for containers and borders.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'tropical'], size: 'small', costPerUnit: 5, maintenanceLevel: 'medium', tags: ['container', 'annual', 'colour'], canvasIcon: '🔵', color: '#6A1B9A' },
  { name: 'Daffodil', scientificName: 'Narcissus spp.', category: 'flower', description: 'Cheerful yellow spring bulb, naturalises well.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'continental'], size: 'small', costPerUnit: 7, maintenanceLevel: 'low', tags: ['bulb', 'spring', 'naturalising'], canvasIcon: '🌼', color: '#FDD835' },
  { name: 'Geranium', scientificName: 'Pelargonium spp.', category: 'flower', description: 'Long-flowering, heat-tolerant bedding plant.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'tropical'], size: 'small', costPerUnit: 6, maintenanceLevel: 'medium', tags: ['bedding', 'container', 'heat-tolerant'], canvasIcon: '🔴', color: '#D32F2F' },

  // GRASS
  { name: 'Kentucky Bluegrass', scientificName: 'Poa pratensis', category: 'grass', description: 'Fine-textured cool-season lawn grass, lush and dense.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate', 'continental'], size: 'small', costPerUnit: 3, maintenanceLevel: 'medium', tags: ['lawn', 'cool-season', 'fine-textured'], canvasIcon: '🌱', color: '#388E3C' },
  { name: 'Bermuda Grass', scientificName: 'Cynodon dactylon', category: 'grass', description: 'Drought-tolerant warm-season grass, very durable.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['tropical', 'arid', 'temperate'], size: 'small', costPerUnit: 2, maintenanceLevel: 'medium', tags: ['lawn', 'warm-season', 'drought-tolerant'], canvasIcon: '🌱', color: '#2E7D32' },
  { name: 'Fescue', scientificName: 'Festuca arundinacea', category: 'grass', description: 'Tough all-purpose cool-season grass for shaded areas.', sunRequirement: 'partial-shade', waterNeeds: 'moderate', climateZones: ['temperate', 'continental'], size: 'small', costPerUnit: 3, maintenanceLevel: 'low', tags: ['shade-tolerant', 'lawn', 'cool-season'], canvasIcon: '🌱', color: '#558B2F' },
  { name: 'St. Augustine Grass', scientificName: 'Stenotaphrum secundatum', category: 'grass', description: 'Coarse tropical grass, excellent shade tolerance.', sunRequirement: 'partial-shade', waterNeeds: 'moderate', climateZones: ['tropical'], size: 'small', costPerUnit: 4, maintenanceLevel: 'medium', tags: ['tropical', 'shade-tolerant', 'coastal'], canvasIcon: '🌱', color: '#33691E' },
  { name: 'Zoysia Grass', scientificName: 'Zoysia japonica', category: 'grass', description: 'Dense, carpet-like, tolerates heat and foot traffic.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['tropical', 'temperate'], size: 'small', costPerUnit: 5, maintenanceLevel: 'low', tags: ['lawn', 'traffic-tolerant', 'dense'], canvasIcon: '🌱', color: '#1B5E20' },

  // GROUNDCOVER
  { name: 'Clover', scientificName: 'Trifolium repens', category: 'groundcover', description: 'Low-maintenance lawn alternative, fixes nitrogen.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['temperate', 'continental'], size: 'small', costPerUnit: 2, maintenanceLevel: 'low', tags: ['nitrogen-fixing', 'bee-friendly', 'lawn-alternative'], canvasIcon: '🍀', color: '#43A047' },
  { name: 'Creeping Thyme', scientificName: 'Thymus serpyllum', category: 'groundcover', description: 'Fragrant, low-growing, great between paving stones.', sunRequirement: 'full-sun', waterNeeds: 'low', climateZones: ['temperate', 'arid'], size: 'small', costPerUnit: 8, maintenanceLevel: 'low', tags: ['aromatic', 'paving', 'drought-tolerant'], canvasIcon: '🟣', color: '#8E24AA' },
  { name: 'Ivy', scientificName: 'Hedera helix', category: 'groundcover', description: 'Evergreen groundcover, covers slopes and shaded areas.', sunRequirement: 'full-shade', waterNeeds: 'low', climateZones: ['temperate'], size: 'small', costPerUnit: 7, maintenanceLevel: 'low', tags: ['shade', 'slope', 'evergreen'], canvasIcon: '🍃', color: '#2E7D32' },
  { name: 'Mondo Grass', scientificName: 'Ophiopogon japonicus', category: 'groundcover', description: 'Dark, grass-like foliage, great for borders and edging.', sunRequirement: 'partial-shade', waterNeeds: 'moderate', climateZones: ['temperate', 'tropical'], size: 'small', costPerUnit: 9, maintenanceLevel: 'low', tags: ['border', 'edging', 'shade-tolerant'], canvasIcon: '🌿', color: '#1A237E' },

  // CLIMBERS
  { name: 'Wisteria', scientificName: 'Wisteria sinensis', category: 'climber', description: 'Stunning cascading purple blooms in spring.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate'], size: 'large', costPerUnit: 30, maintenanceLevel: 'high', tags: ['flowering', 'spring', 'pergola'], canvasIcon: '🟣', color: '#4527A0' },
  { name: 'Climbing Rose', scientificName: 'Rosa spp.', category: 'climber', description: 'Romantic climbing rose for walls and arches.', sunRequirement: 'full-sun', waterNeeds: 'moderate', climateZones: ['temperate'], size: 'large', costPerUnit: 28, maintenanceLevel: 'high', tags: ['flowering', 'fragrant', 'wall'], canvasIcon: '🌹', color: '#B71C1C' },
  { name: 'Clematis', scientificName: 'Clematis spp.', category: 'climber', description: 'Colourful large-flowered climber for fences and trellises.', sunRequirement: 'partial-shade', waterNeeds: 'moderate', climateZones: ['temperate'], size: 'medium', costPerUnit: 22, maintenanceLevel: 'medium', tags: ['flowering', 'trellis', 'fence'], canvasIcon: '💜', color: '#512DA8' },
  { name: 'Virginia Creeper', scientificName: 'Parthenocissus quinquefolia', category: 'climber', description: 'Fast-growing, stunning red autumn colour.', sunRequirement: 'partial-shade', waterNeeds: 'moderate', climateZones: ['temperate', 'continental'], size: 'large', costPerUnit: 15, maintenanceLevel: 'low', tags: ['autumn', 'wall', 'fast-growing'], canvasIcon: '🍂', color: '#BF360C' },

  // WATER PLANTS
  { name: 'Water Lily', scientificName: 'Nymphaea spp.', category: 'water-plant', description: 'Beautiful floating pond plant with elegant flowers.', sunRequirement: 'full-sun', waterNeeds: 'high', climateZones: ['temperate', 'tropical'], size: 'medium', costPerUnit: 25, maintenanceLevel: 'medium', tags: ['pond', 'floating', 'flowering'], canvasIcon: '🪷', color: '#EC407A' },
  { name: 'Reed', scientificName: 'Phragmites australis', category: 'water-plant', description: 'Tall marginal plant, provides wildlife habitat.', sunRequirement: 'full-sun', waterNeeds: 'high', climateZones: ['temperate', 'continental'], size: 'large', costPerUnit: 10, maintenanceLevel: 'low', tags: ['marginal', 'wildlife', 'pond'], canvasIcon: '🌾', color: '#795548' },
  { name: 'Iris', scientificName: 'Iris pseudacorus', category: 'water-plant', description: 'Yellow flag iris, thrives at pond edges.', sunRequirement: 'full-sun', waterNeeds: 'high', climateZones: ['temperate'], size: 'medium', costPerUnit: 12, maintenanceLevel: 'low', tags: ['pond-edge', 'yellow', 'native'], canvasIcon: '💛', color: '#F9A825' },
];

// Bake in sensible maintenance defaults (from waterNeeds/maintenanceLevel/size)
// so seeded plants carry real scheduling data instead of relying on fallback
// logic alone — the fallback still covers any plant added later without these.
const plants = rawPlants.map((p) => ({ ...p, ...getPlantCareDefaults(p) }));

mongoose
  .connect(process.env.MONGO_URI || 'mongodb://localhost:27017/lawn_designer')
  .then(async () => {
    await Plant.deleteMany();
    await Plant.insertMany(plants);
    console.log(`Seeded ${plants.length} plants successfully`);
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  });
