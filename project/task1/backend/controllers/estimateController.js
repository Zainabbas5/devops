const Estimate = require('../models/Estimate');
const Project = require('../models/Project');

/* GET /api/estimates/:projectId */
const getEstimate = async (req, res) => {
  try {
    const estimate = await Estimate.findOne({
      project: req.params.projectId,
      user: req.user._id,
    }).populate('project', 'name dimensions');
    res.json(estimate); // null is valid (no estimate yet)
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* POST /api/estimates/:projectId */
const saveEstimate = async (req, res) => {
  try {
    const { lineItems, notes } = req.body;
    const projectId = req.params.projectId;

    const project = await Project.findOne({ _id: projectId, user: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const subtotal = lineItems.reduce((sum, item) => sum + (Number(item.totalCost) || 0), 0);
    const laborCost = parseFloat((subtotal * 0.2).toFixed(2));
    const totalCost = parseFloat((subtotal + laborCost).toFixed(2));

    const estimate = await Estimate.findOneAndUpdate(
      { project: projectId, user: req.user._id },
      {
        project: projectId,
        user: req.user._id,
        lineItems,
        subtotal: parseFloat(subtotal.toFixed(2)),
        laborCost,
        totalCost,
        notes: notes || '',
      },
      { upsert: true, new: true }
    );

    await Project.findByIdAndUpdate(projectId, { totalCost });

    res.json(estimate);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getEstimate, saveEstimate };
