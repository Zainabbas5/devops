const mongoose = require('mongoose');
const Project = require('../models/Project');
const Plant = require('../models/Plant');
const { calculateDesignCost } = require('../utils/designCost');
const { regeneratePendingTasks } = require('./maintenanceController');

/* GET /api/projects
   Supports optional ?page=&limit= pagination.
   Without those params returns a plain array (backward-compatible). */
const getProjects = async (req, res) => {
  try {
    const usePagination = req.query.page !== undefined || req.query.limit !== undefined;
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip  = (page - 1) * limit;

    if (usePagination) {
      const [projects, totalCount] = await Promise.all([
        Project.find({ user: req.user._id }).sort({ updatedAt: -1 }).skip(skip).limit(limit),
        Project.countDocuments({ user: req.user._id }),
      ]);
      return res.json({
        projects,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        currentPage: page,
      });
    }

    const projects = await Project.find({ user: req.user._id }).sort({ updatedAt: -1 });
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* GET /api/projects/:id */
const getProject = async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, user: req.user._id }).populate('plantsList');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* POST /api/projects */
const createProject = async (req, res) => {
  try {
    const { name, description, location, dimensions, status, climateZone, latitude, longitude } = req.body;
    const project = await Project.create({
      user: req.user._id,
      name,
      description,
      location,
      dimensions,
      status,
      climateZone,
      latitude,
      longitude,
    });
    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* PUT /api/projects/:id */
const updateProject = async (req, res) => {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* DELETE /api/projects/:id */
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* PUT /api/projects/:id/design
   Cost is always recalculated here from the actual items — the client's own
   totalCost (if it even sends one) is ignored, since it can't be trusted. */
const saveDesign = async (req, res) => {
  try {
    const { designJSON, thumbnail } = req.body;
    const existing = await Project.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) return res.status(404).json({ message: 'Project not found' });

    const items = Array.isArray(designJSON?.items) ? designJSON.items : [];
    const plantsCatalog = await Plant.find({});
    const breakdown = calculateDesignCost(items, existing.dimensions, plantsCatalog);

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      {
        designJSON,
        thumbnail,
        totalCost: breakdown.total,
        costBreakdown: breakdown,
        plantsList: breakdown.plantIds,
      },
      { new: true }
    );

    // Design changed while this project is already being maintained — keep the
    // schedule accurate. Only pending tasks move; completed ones stay as history.
    if (project) await regeneratePendingTasks(project);

    res.json(project);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* GET /api/projects/stats  (legacy — used by dashboard) */
const getStats = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);
    const [total, byStatus, costAgg] = await Promise.all([
      Project.countDocuments({ user: userId }),
      Project.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Project.aggregate([
        { $match: { user: userId } },
        { $group: { _id: null, totalSpend: { $sum: '$totalCost' } } },
      ]),
    ]);
    res.json({ total, byStatus, totalSpend: costAgg[0]?.totalSpend || 0 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* GET /api/projects/stats/overview  (detailed dashboard stats) */
const getStatsOverview = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);
    const [total, byStatus, costAgg, recentProjects] = await Promise.all([
      Project.countDocuments({ user: userId }),
      Project.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Project.aggregate([
        { $match: { user: userId } },
        { $group: { _id: null, total: { $sum: '$totalCost' } } },
      ]),
      Project.find({ user: userId })
        .sort({ updatedAt: -1 })
        .limit(3)
        .select('name status updatedAt dimensions totalCost'),
    ]);
    res.json({
      total,
      byStatus,
      totalEstimatedCost: costAgg[0]?.total || 0,
      recentProjects,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* POST /api/projects/:id/duplicate */
const duplicateProject = async (req, res) => {
  try {
    const original = await Project.findOne({ _id: req.params.id, user: req.user._id });
    if (!original) return res.status(404).json({ message: 'Project not found' });

    const copy = await Project.create({
      user: req.user._id,
      name: `Copy of ${original.name}`,
      description: original.description,
      location: original.location,
      dimensions: original.dimensions,
      designJSON: original.designJSON,
      status: 'planning',
      totalCost: 0,
      plantsList: [],
    });

    res.status(201).json(copy);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  saveDesign,
  getStats,
  getStatsOverview,
  duplicateProject,
};
