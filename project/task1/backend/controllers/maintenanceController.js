const MaintenanceTask = require('../models/MaintenanceTask');
const Project = require('../models/Project');
const Groq = require('groq-sdk');
const { analyzeDesign } = require('../services/designAnalyzer');
const { computeNeeds } = require('../services/needsEngine');
const { scheduleTasks } = require('../services/scheduler');
const { PLAN_HORIZON_WEEKS } = require('../config/maintenanceRules');

const FALLBACK_TIPS = {
  watering: 'Water early morning or evening to cut down on evaporation loss.',
  pruning: 'Use clean, sharp tools and cut just above a healthy bud.',
  fertilizing: 'Water lightly after fertilizing to help nutrients reach the roots.',
  'pest-control': 'Check the undersides of leaves — that is where most pests hide.',
  mowing: 'Never cut more than a third of the grass blade length in one go.',
};

/* Best-effort: one short tip per task, in one batched call. Returns null (so
   the caller falls back to FALLBACK_TIPS) on any failure — never blocks
   schedule generation. */
async function tryGroqTips(tasks) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_api_key_here' || !tasks.length) return null;
  try {
    const client = new Groq({ apiKey });
    const prompt = `Give one short, friendly, practical gardening tip (max 15 words) for each numbered task below, in the same order. Return ONLY a JSON array of strings, same length as the list, no markdown, no explanation.\n\n${tasks.map((t, i) => `${i + 1}. ${t.title}`).join('\n')}`;
    const completion = await client.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      max_tokens: 500,
      temperature: 0.5,
      messages: [{ role: 'user', content: prompt }],
    });
    let text = completion.choices[0].message.content.trim();
    text = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    const tips = JSON.parse(text);
    if (Array.isArray(tips) && tips.length === tasks.length) return tips;
  } catch (err) {
    console.error('Groq tip generation failed, using fallback tips:', err.message);
  }
  return null;
}

/* Re-runs the full engine (unchanged project.startedAt, so plant age/growth
   stage is never reset) and returns the resulting task list. Used both by
   "generate" and by anything that needs to rebuild the schedule. */
async function rebuildSchedule(project) {
  const analysis = await analyzeDesign(project._id, project.user);
  if (!analysis) return [];
  const startDate = project.startedAt || new Date();
  const needs = computeNeeds({ ...analysis, startDate }, PLAN_HORIZON_WEEKS);
  return scheduleTasks(needs, project.maintenancePreferences, startDate);
}

/* Saves a freshly-built task list as this project's auto schedule.
   Recurring tasks advance in place (lastCompletedDate set, isCompleted stays
   false) rather than ever becoming isCompleted:true, so "untouched" — and
   therefore safe to wipe and replace — means lastCompletedDate is still null.
   Anything the user has already acted on this cycle (one-time done, or a
   recurring task already advanced) is left exactly as it is. */
async function saveAutoTasks(project, scheduled) {
  const tips = (await tryGroqTips(scheduled)) || scheduled.map((t) => FALLBACK_TIPS[t.category] || '');
  await MaintenanceTask.deleteMany({ project: project._id, user: project.user, source: 'auto', lastCompletedDate: null });
  return MaintenanceTask.insertMany(scheduled.map((t, i) => ({
    project: project._id,
    user: project.user,
    title: t.title,
    category: t.category,
    nextDueDate: t.nextDueDate,
    timeSlot: t.timeSlot,
    durationMinutes: t.durationMinutes,
    plantNames: t.plantNames,
    reason: t.reason,
    priority: t.priority,
    notes: tips[i] || '',
    source: 'auto',
  })));
}

/* Moves a project to "completed" once its plan horizon has fully passed and
   nothing due within that horizon was left untouched. Recurring tasks (most
   of them — watering, mowing) never reach isCompleted:true by design, since
   they just advance to their next occurrence instead, so "all done" can't
   mean every task is isCompleted:true. It means: nothing that was due during
   the plan period is still sitting un-actioned (lastCompletedDate null).
   Never fires just because a schedule was generated. */
async function checkAndCompleteProject(project) {
  if (project.status !== 'in-progress' || !project.startedAt) return;
  const horizonEnd = new Date(project.startedAt);
  horizonEnd.setDate(horizonEnd.getDate() + PLAN_HORIZON_WEEKS * 7);
  if (new Date() < horizonEnd) return;

  const neglected = await MaintenanceTask.countDocuments({
    project: project._id, source: 'auto', lastCompletedDate: null, nextDueDate: { $lte: horizonEnd },
  });
  if (neglected > 0) return;

  project.status = 'completed';
  project.completedAt = new Date();
  await project.save();
}

/* Exposed for projectController: when the design changes while a project is
   already In Progress, re-plan only the still-pending tasks so the schedule
   stays accurate — completed tasks stay as history. No-op if no plan exists yet. */
async function regeneratePendingTasks(project) {
  if (project.status !== 'in-progress' || !project.maintenancePreferences?.freeDays?.length) return;
  const scheduled = await rebuildSchedule(project);
  await saveAutoTasks(project, scheduled);
}

/* Days to add per frequency — only used for MANUAL tasks, which don't have a
   plant/growth-stage behind them for the engine to recompute from. */
const FREQUENCY_ADVANCE_DAYS = { daily: 1, weekly: 7, fortnightly: 14, monthly: 30, seasonal: 90 };

/* ── GET /api/maintenance?projectId=xxx ──────────────────────────
   Returns all tasks for the user (or filtered by project). */
const getTasks = async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.projectId) filter.project = req.query.projectId;

    const tasks = await MaintenanceTask.find(filter)
      .populate('project', 'name')
      .sort({ nextDueDate: 1 });

    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── GET /api/maintenance/upcoming ──────────────────────────────
   Returns incomplete tasks due within the next 7 days (including overdue). */
const getUpcoming = async (req, res) => {
  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + 7);
    cutoff.setHours(23, 59, 59, 999);

    const tasks = await MaintenanceTask.find({
      user: req.user._id,
      isCompleted: false,
      nextDueDate: { $lte: cutoff },
    })
      .populate('project', 'name')
      .sort({ nextDueDate: 1 });

    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── POST /api/maintenance ───────────────────────────────────────
   Creates a new (manual) maintenance task. */
const createTask = async (req, res) => {
  try {
    const { project, title, category, frequency, nextDueDate, notes, priority } = req.body;

    if (!title?.trim()) {
      return res.status(422).json({ message: 'Task title is required' });
    }
    if (!project) {
      return res.status(422).json({ message: 'Project is required' });
    }
    if (!nextDueDate) {
      return res.status(422).json({ message: 'Next due date is required' });
    }

    const task = await MaintenanceTask.create({
      user: req.user._id,
      project,
      title: title.trim(),
      category: category || 'other',
      frequency: frequency || 'weekly',
      nextDueDate: new Date(nextDueDate),
      notes: notes || '',
      priority: priority || 'medium',
    });

    await task.populate('project', 'name');
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── PATCH /api/maintenance/:id ─────────────────────────────────
   Updates a task's fields — also how the frontend implements "snooze"
   (just a PATCH of nextDueDate). */
const updateTask = async (req, res) => {
  try {
    const { title, category, frequency, nextDueDate, notes, priority } = req.body;

    const updates = {};
    if (title !== undefined)       updates.title       = title.trim();
    if (category !== undefined)    updates.category    = category;
    if (frequency !== undefined)   updates.frequency   = frequency;
    if (nextDueDate !== undefined) updates.nextDueDate = new Date(nextDueDate);
    if (notes !== undefined)       updates.notes       = notes;
    if (priority !== undefined)    updates.priority    = priority;

    const task = await MaintenanceTask.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    ).populate('project', 'name');

    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── PATCH /api/maintenance/:id/complete ────────────────────────
   Marks a task done.
   • Auto (engine-generated) tasks: the NEXT occurrence is recomputed from the
     plant's current growth stage via the same engine, not a fixed interval.
   • Manual tasks: recurring ones advance by their fixed frequency, same as
     before; one-time tasks are simply marked complete. */
const completeTask = async (req, res) => {
  try {
    const task = await MaintenanceTask.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const now = new Date();
    const updates = { lastCompletedDate: now };

    if (task.source === 'auto') {
      const project = await Project.findOne({ _id: task.project, user: req.user._id });
      const scheduled = project ? await rebuildSchedule(project) : [];
      // Strictly after THIS occurrence's own due date — not "now" — so
      // completing early never re-picks the same occurrence we just did.
      const future = scheduled.filter((t) => t.category === task.category && t.nextDueDate > task.nextDueDate);
      const match = future.find((t) => task.plantNames?.some((n) => t.plantNames.includes(n))) || future[0];

      if (match) {
        Object.assign(updates, {
          nextDueDate: match.nextDueDate, timeSlot: match.timeSlot, durationMinutes: match.durationMinutes,
          plantNames: match.plantNames, reason: match.reason, isCompleted: false,
        });
      } else {
        updates.isCompleted = true; // nothing further needed for this one within the plan horizon
      }
      if (project) await checkAndCompleteProject(project);
    } else if (task.frequency === 'one-time') {
      updates.isCompleted = true;
    } else {
      const days = FREQUENCY_ADVANCE_DAYS[task.frequency] || 7;
      const next = new Date(now);
      next.setDate(next.getDate() + days);
      updates.nextDueDate = next;
      updates.isCompleted = false;
    }

    const updated = await MaintenanceTask.findByIdAndUpdate(task._id, updates, { new: true }).populate('project', 'name');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── DELETE /api/maintenance/:id ────────────────────────────────
   Deletes a task. */
const deleteTask = async (req, res) => {
  try {
    const task = await MaintenanceTask.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── GET /api/projects/:id/maintenance-plan ──────────────────────
   Returns this project's saved preferences + its auto-generated tasks. */
const getMaintenancePlan = async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const tasks = await MaintenanceTask.find({ project: project._id, user: req.user._id, source: 'auto' })
      .sort({ nextDueDate: 1 });

    res.json({ preferences: project.maintenancePreferences || null, tasks });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── POST /api/projects/:id/maintenance-plan/generate ────────────
   Body: { timeSlot: 'morning'|'evening'|'both', freeDays: ['mon', ...] }
   This is the ONLY input the user gives. Everything else — which plants need
   what, how often, how long, grouped into how many tasks — is decided here by
   designAnalyzer + needsEngine + scheduler, straight from the saved design and
   the plant catalog. The project's first generate call starts its growth
   clock (project.startedAt); later calls never reset it. */
const generateMaintenancePlan = async (req, res) => {
  try {
    const { timeSlot, freeDays } = req.body;
    const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (!project.startedAt) project.startedAt = new Date();
    project.maintenancePreferences = { timeSlot, freeDays };
    await project.save();

    const scheduled = await rebuildSchedule(project);
    const created = await saveAutoTasks(project, scheduled);

    res.status(201).json({ tasks: created, planHorizonWeeks: PLAN_HORIZON_WEEKS, startedAt: project.startedAt });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getTasks, getUpcoming, createTask, updateTask, completeTask, deleteTask,
  getMaintenancePlan, generateMaintenancePlan, regeneratePendingTasks,
};
