import { useState, useEffect, useCallback } from 'react';
import {
  Plus, CheckCircle2, AlertTriangle, Clock, Trash2, Pencil,
  X, CalendarDays, Loader2, Timer, Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useProjectStore from '../../store/projectStore';
import AvailabilityModal from './AvailabilityModal';

/* ─── Config ────────────────────────────────────────────────────── */

const CATEGORY_META = {
  watering:       { label: 'Watering',     emoji: '💧', cls: 'bg-sky-100 text-sky-700' },
  mowing:         { label: 'Mowing',       emoji: '✂️', cls: 'bg-green-100 text-green-700' },
  fertilizing:    { label: 'Fertilizing',  emoji: '🌱', cls: 'bg-lime-100 text-lime-700' },
  pruning:        { label: 'Pruning',      emoji: '🌿', cls: 'bg-emerald-100 text-emerald-700' },
  'pest-control': { label: 'Pest Control', emoji: '🐛', cls: 'bg-amber-100 text-amber-700' },
  other:          { label: 'Other',        emoji: '🔧', cls: 'bg-slate-100 text-slate-600' },
};

const PRIORITY_META = {
  high:   { label: 'High',   dot: 'bg-red-500',   badge: 'bg-red-100 text-red-700 border-red-200' },
  medium: { label: 'Medium', dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-700 border-amber-200' },
  low:    { label: 'Low',    dot: 'bg-green-500', badge: 'bg-green-100 text-green-700 border-green-200' },
};

const FREQUENCIES = [
  { value: 'daily',       label: 'Daily' },
  { value: 'weekly',      label: 'Weekly' },
  { value: 'fortnightly', label: 'Fortnightly (2 weeks)' },
  { value: 'monthly',     label: 'Monthly' },
  { value: 'seasonal',    label: 'Seasonal (90 days)' },
  { value: 'one-time',    label: 'One-time' },
];

/* ─── Date helpers ──────────────────────────────────────────────── */

function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isOverdue(dateStr) {
  return new Date(dateStr) < startOfDay();
}

function isDueToday(dateStr) {
  return startOfDay(new Date(dateStr)).getTime() === startOfDay().getTime();
}

function formatRelative(dateStr) {
  const date = startOfDay(new Date(dateStr));
  const today = startOfDay();
  const diff = Math.round((date - today) / 86400000);

  if (diff < -1) return `${Math.abs(diff)} days overdue`;
  if (diff === -1) return '1 day overdue';
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff < 7) return `In ${diff} days`;
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

function todayISO() {
  return new Date().toISOString().substring(0, 10);
}

const WEEKDAY_CODES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/* The 7 dates (Mon→Sun) of the current week, for the weekly calendar. */
function currentWeekDates() {
  const today = startOfDay();
  const dow = today.getDay(); // 0=Sun
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + mondayOffset + i);
    return d;
  });
}

/* ─── Main page ─────────────────────────────────────────────────── */

export default function Maintenance() {
  const { projects, fetchProjects } = useProjectStore();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [regenProjectId, setRegenProjectId] = useState('');
  const [showAvailability, setShowAvailability] = useState(false);

  /* Filter state for all-tasks table */
  const [fProject, setFProject] = useState('');
  const [fCategory, setFCategory] = useState('');
  const [fPriority, setFPriority] = useState('');
  const [fStatus, setFStatus] = useState('');

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/maintenance');
      setTasks(data);
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
    fetchTasks();
  }, [fetchTasks]);

  const handleComplete = async (taskId) => {
    try {
      const { data } = await api.patch(`/maintenance/${taskId}/complete`);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data : t)));
      toast.success(data.isCompleted ? '✓ Task completed!' : '✓ Done — next occurrence scheduled');
    } catch {
      toast.error('Failed to complete task');
    }
  };

  const handleSnooze = async (task) => {
    try {
      const next = new Date(task.nextDueDate);
      next.setDate(next.getDate() + 1);
      const { data } = await api.patch(`/maintenance/${task._id}`, { nextDueDate: next.toISOString() });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? data : t)));
      toast.success('Snoozed by 1 day');
    } catch {
      toast.error('Failed to snooze task');
    }
  };

  const openRegenerate = () => {
    if (!projects.length) { toast.error('Create a project first'); return; }
    setRegenProjectId((id) => id || projects[0]._id);
    setShowAvailability(true);
  };

  const handleDelete = async (taskId) => {
    if (!confirm('Delete this maintenance task?')) return;
    try {
      await api.delete(`/maintenance/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      toast.success('Task deleted');
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const handleSave = async (formData, taskId) => {
    if (taskId) {
      const { data } = await api.patch(`/maintenance/${taskId}`, formData);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data : t)));
      toast.success('Task updated!');
    } else {
      const { data } = await api.post('/maintenance', formData);
      setTasks((prev) => [data, ...prev]);
      toast.success('Task created!');
    }
    setShowModal(false);
    setEditTask(null);
  };

  const openEdit = (task) => { setEditTask(task); setShowModal(true); };
  const openAdd  = ()     => { setEditTask(null); setShowModal(true); };

  /* ── Derived data ──────────────────────────────────────────────── */
  const today7  = new Date(); today7.setDate(today7.getDate() + 7); today7.setHours(23, 59, 59, 999);
  const pending = tasks.filter((t) => !t.isCompleted);

  const overdueTasks    = pending.filter((t) => isOverdue(t.nextDueDate));
  const dueTodayTasks   = pending.filter((t) => isDueToday(t.nextDueDate));
  const dueThisWeekTasks = pending.filter((t) => {
    const d = new Date(t.nextDueDate);
    return d > startOfDay() && d <= today7 && !isDueToday(t.nextDueDate);
  });

  /* upcoming = overdue + due within 7 days, sorted by date */
  const upcomingTasks = [...tasks]
    .filter((t) => !t.isCompleted && new Date(t.nextDueDate) <= today7)
    .sort((a, b) => new Date(a.nextDueDate) - new Date(b.nextDueDate));

  /* All tasks with filters applied */
  const filteredTasks = tasks.filter((t) => {
    const projId = typeof t.project === 'object' ? t.project?._id : t.project;
    if (fProject  && projId      !== fProject)   return false;
    if (fCategory && t.category  !== fCategory)  return false;
    if (fPriority && t.priority  !== fPriority)  return false;
    if (fStatus === 'pending'   && t.isCompleted)  return false;
    if (fStatus === 'completed' && !t.isCompleted) return false;
    return true;
  });

  const hasFilters = fProject || fCategory || fPriority || fStatus;

  /* ── Render ─────────────────────────────────────────────────────── */
  return (
    <div className="max-w-6xl space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Maintenance Scheduler</h1>
          <p className="text-sm text-slate-500 mt-0.5">Track recurring lawn care tasks across all projects</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {projects.length > 1 && (
            <select
              value={regenProjectId}
              onChange={(e) => setRegenProjectId(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-green-400 text-slate-600"
            >
              {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          )}
          <button onClick={openRegenerate} className="btn-secondary flex items-center gap-2">
            <Sparkles size={14} /> Regenerate Schedule
          </button>
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus size={15} /> Add Task
          </button>
        </div>
      </div>

      {/* ── Section 1: Stat cards ───────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          emoji="⚠️"
          label="Overdue"
          value={overdueTasks.length}
          sub={overdueTasks.length === 1 ? '1 task needs attention' : `${overdueTasks.length} tasks need attention`}
          ringColor="ring-red-200"
          valueColor="text-red-600"
          bg="bg-red-50"
          bar="bg-red-400"
        />
        <StatCard
          emoji="📅"
          label="Due Today"
          value={dueTodayTasks.length}
          sub={dueTodayTasks.length === 1 ? '1 task scheduled today' : `${dueTodayTasks.length} tasks scheduled today`}
          ringColor="ring-amber-200"
          valueColor="text-amber-600"
          bg="bg-amber-50"
          bar="bg-amber-400"
        />
        <StatCard
          emoji="📆"
          label="Due This Week"
          value={dueThisWeekTasks.length}
          sub="Excluding today"
          ringColor="ring-blue-200"
          valueColor="text-blue-600"
          bg="bg-blue-50"
          bar="bg-blue-400"
        />
      </div>

      {/* ── Today ────────────────────────────────────────────────────── */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-800">Today</h2>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            {dueTodayTasks.length} task{dueTodayTasks.length !== 1 ? 's' : ''}
          </span>
        </div>
        {dueTodayTasks.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">Nothing due today 🎉</p>
        ) : (
          <div className="space-y-2">
            {dueTodayTasks.map((task) => (
              <UpcomingRow
                key={task._id} task={task}
                onComplete={() => handleComplete(task._id)}
                onEdit={() => openEdit(task)}
                onSnooze={() => handleSnooze(task)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Weekly calendar ─────────────────────────────────────────── */}
      <WeeklyCalendar tasks={tasks} onComplete={handleComplete} onSnooze={handleSnooze} />

      {/* ── Section 2: Upcoming tasks panel ────────────────────────── */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-bold text-slate-800">Upcoming Tasks</h2>
            <p className="text-xs text-slate-400 mt-0.5">Overdue + next 7 days</p>
          </div>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            {upcomingTasks.length} task{upcomingTasks.length !== 1 ? 's' : ''}
          </span>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : upcomingTasks.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl">
            <CalendarDays size={36} className="text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-500">All clear — no tasks due this week</p>
            <p className="text-slate-400 text-sm mt-1">Add a task to get started</p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Overdue tasks — shown first in red */}
            {upcomingTasks
              .filter((t) => isOverdue(t.nextDueDate))
              .map((task) => (
                <UpcomingRow
                  key={task._id} task={task} overdue
                  onComplete={() => handleComplete(task._id)}
                  onEdit={() => openEdit(task)}
                  onSnooze={() => handleSnooze(task)}
                />
              ))}
            {/* On-time tasks */}
            {upcomingTasks
              .filter((t) => !isOverdue(t.nextDueDate))
              .map((task) => (
                <UpcomingRow
                  key={task._id} task={task}
                  onComplete={() => handleComplete(task._id)}
                  onEdit={() => openEdit(task)}
                  onSnooze={() => handleSnooze(task)}
                />
              ))}
          </div>
        )}
      </div>

      {/* ── Section 3: All Tasks Table ──────────────────────────────── */}
      <div className="card overflow-hidden">
        {/* Table header + filters */}
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-slate-800">All Tasks</h2>
              <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                {filteredTasks.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={fProject} onChange={(e) => setFProject(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-400 text-slate-600"
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
              <select
                value={fCategory} onChange={(e) => setFCategory(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-400 text-slate-600"
              >
                <option value="">All Categories</option>
                {Object.entries(CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.emoji} {v.label}</option>
                ))}
              </select>
              <select
                value={fPriority} onChange={(e) => setFPriority(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-400 text-slate-600"
              >
                <option value="">All Priorities</option>
                {Object.entries(PRIORITY_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
              <select
                value={fStatus} onChange={(e) => setFStatus(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-400 text-slate-600"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
              {hasFilters && (
                <button
                  onClick={() => { setFProject(''); setFCategory(''); setFPriority(''); setFStatus(''); }}
                  className="text-xs text-red-400 hover:text-red-600 font-medium"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="p-14 text-center">
            <p className="font-semibold text-slate-500 mb-1">
              {hasFilters ? 'No tasks match your filters' : 'No maintenance tasks yet'}
            </p>
            <p className="text-slate-400 text-sm mb-4">
              {hasFilters ? 'Try adjusting or clearing the filters above' : 'Click "Add Task" to schedule your first lawn care task'}
            </p>
            {!hasFilters && (
              <button onClick={openAdd} className="btn-primary inline-flex items-center gap-2 text-sm">
                <Plus size={14} /> Add First Task
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Task</th>
                  <th className="text-left px-3 py-3 font-semibold">Category</th>
                  <th className="text-left px-3 py-3 font-semibold">Project</th>
                  <th className="text-left px-3 py-3 font-semibold">Priority</th>
                  <th className="text-left px-3 py-3 font-semibold">Frequency</th>
                  <th className="text-left px-3 py-3 font-semibold">Due Date</th>
                  <th className="text-left px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 w-24"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredTasks.map((task) => (
                  <TaskRow
                    key={task._id}
                    task={task}
                    onEdit={() => openEdit(task)}
                    onComplete={() => handleComplete(task._id)}
                    onDelete={() => handleDelete(task._id)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Section 4: Add / Edit modal ─────────────────────────────── */}
      {showModal && (
        <TaskModal
          task={editTask}
          projects={projects}
          onClose={() => { setShowModal(false); setEditTask(null); }}
          onSave={handleSave}
        />
      )}

      {showAvailability && regenProjectId && (
        <AvailabilityModal
          projectId={regenProjectId}
          onClose={() => setShowAvailability(false)}
          onGenerated={fetchTasks}
        />
      )}
    </div>
  );
}

/* ─── Stat Card ─────────────────────────────────────────────────── */
function StatCard({ emoji, label, value, sub, ringColor, valueColor, bg, bar }) {
  return (
    <div className={`card p-5 ring-1 ${ringColor} ${bg}`}>
      <div className="flex items-center gap-3 mb-3">
        <span className="text-2xl">{emoji}</span>
        <div>
          <p className={`text-2xl font-bold leading-none ${valueColor}`}>{value}</p>
          <p className="text-xs font-semibold text-slate-600 mt-0.5">{label}</p>
        </div>
      </div>
      <div className="h-1 bg-white/60 rounded-full overflow-hidden">
        <div
          className={`h-full ${bar} rounded-full transition-all duration-700`}
          style={{ width: value > 0 ? '100%' : '4px' }}
        />
      </div>
      <p className="text-xs text-slate-500 mt-1.5">{sub}</p>
    </div>
  );
}

/* ─── Upcoming row ──────────────────────────────────────────────── */
function UpcomingRow({ task, overdue, onComplete, onEdit, onSnooze }) {
  const cat = CATEGORY_META[task.category] || CATEGORY_META.other;
  const pri = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const projectName = typeof task.project === 'object' ? task.project?.name : '';

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${
        overdue
          ? 'bg-red-50 border-red-100'
          : 'bg-slate-50/80 border-transparent hover:bg-green-50/60 hover:border-green-100'
      }`}
    >
      {/* Priority dot */}
      <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${pri.dot}`} />

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className={`font-semibold text-sm truncate ${overdue ? 'text-red-700' : 'text-slate-800'}`}>
            {task.title}
          </p>
          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${cat.cls}`}>
            {cat.emoji} {cat.label}
          </span>
        </div>
        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
          {projectName && (
            <span className="text-xs text-slate-400">📍 {projectName}</span>
          )}
          <span className={`text-xs flex items-center gap-1 ${overdue ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
            {overdue
              ? <AlertTriangle size={11} />
              : <Clock size={11} />
            }
            {formatRelative(task.nextDueDate)}
          </span>
          <span className="text-xs text-slate-300 capitalize">{task.frequency}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {onSnooze && (
          <button
            onClick={onSnooze}
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
            title="Snooze 1 day"
          >
            <Timer size={13} />
          </button>
        )}
        <button
          onClick={onEdit}
          className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 rounded-lg transition-colors"
          title="Edit task"
        >
          <Pencil size={13} />
        </button>
        <button
          onClick={onComplete}
          className="flex items-center gap-1.5 bg-green-100 hover:bg-green-200 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
        >
          <CheckCircle2 size={13} /> Mark Done
        </button>
      </div>
    </div>
  );
}

/* ─── Weekly calendar ───────────────────────────────────────────── */
function WeeklyCalendar({ tasks, onComplete, onSnooze }) {
  const weekDates = currentWeekDates();
  const todayCode = WEEKDAY_CODES[new Date().getDay()];

  return (
    <div className="card p-6">
      <h2 className="font-bold text-slate-800 mb-4">This Week</h2>
      <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
        {weekDates.map((date) => {
          const code = WEEKDAY_CODES[date.getDay()];
          const dayTasks = tasks.filter((t) => !t.isCompleted && startOfDay(new Date(t.nextDueDate)).getTime() === date.getTime());
          const isToday = code === todayCode;
          return (
            <div key={code} className={`rounded-xl border p-2.5 min-h-[110px] ${isToday ? 'border-green-300 bg-green-50/50' : 'border-slate-100 bg-slate-50/50'}`}>
              <p className={`text-xs font-bold uppercase tracking-wide mb-2 ${isToday ? 'text-green-700' : 'text-slate-500'}`}>
                {date.toLocaleDateString('en-GB', { weekday: 'short' })} {date.getDate()}
              </p>
              <div className="space-y-1">
                {dayTasks.length === 0 ? (
                  <p className="text-xs text-slate-300">—</p>
                ) : dayTasks.map((t) => {
                  const cat = CATEGORY_META[t.category] || CATEGORY_META.other;
                  return (
                    <div key={t._id} className={`text-xs px-1.5 py-1 rounded-lg ${cat.cls} flex items-center justify-between gap-1`}>
                      <span className="truncate">{cat.emoji} {t.title}</span>
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <button onClick={() => onSnooze(t)} className="hover:opacity-60" title="Snooze 1 day"><Timer size={10} /></button>
                        <button onClick={() => onComplete(t._id)} className="hover:opacity-60" title="Mark done"><CheckCircle2 size={11} /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Table row ─────────────────────────────────────────────────── */
function TaskRow({ task, onEdit, onComplete, onDelete }) {
  const cat = CATEGORY_META[task.category] || CATEGORY_META.other;
  const pri = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const projectName = typeof task.project === 'object' ? task.project?.name : '—';
  const overdueAndPending = isOverdue(task.nextDueDate) && !task.isCompleted;

  return (
    <tr
      className="hover:bg-slate-50 cursor-pointer transition-colors"
      onClick={onEdit}
    >
      {/* Title */}
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full flex-shrink-0 ${pri.dot}`} />
          <p className={`font-medium text-sm ${task.isCompleted ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
            {task.title}
          </p>
        </div>
        {task.notes && (
          <p className="text-xs text-slate-400 mt-0.5 ml-4 line-clamp-1">{task.notes}</p>
        )}
      </td>

      {/* Category */}
      <td className="px-3 py-3.5">
        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${cat.cls}`}>
          {cat.emoji} {cat.label}
        </span>
      </td>

      {/* Project */}
      <td className="px-3 py-3.5 text-xs text-slate-500 max-w-[120px] truncate">
        {projectName}
      </td>

      {/* Priority */}
      <td className="px-3 py-3.5">
        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium capitalize ${pri.badge}`}>
          {pri.label}
        </span>
      </td>

      {/* Frequency */}
      <td className="px-3 py-3.5 text-xs text-slate-500 capitalize">{task.frequency}</td>

      {/* Due date */}
      <td className={`px-3 py-3.5 text-xs font-medium ${overdueAndPending ? 'text-red-600' : 'text-slate-600'}`}>
        <div className="flex items-center gap-1">
          {overdueAndPending && <AlertTriangle size={11} />}
          {formatDate(task.nextDueDate)}
        </div>
        {!task.isCompleted && (
          <p className={`text-xs mt-0.5 ${overdueAndPending ? 'text-red-400' : 'text-slate-400'}`}>
            {formatRelative(task.nextDueDate)}
          </p>
        )}
      </td>

      {/* Status */}
      <td className="px-3 py-3.5">
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
          task.isCompleted
            ? 'bg-green-100 text-green-700'
            : overdueAndPending
              ? 'bg-red-100 text-red-700'
              : 'bg-amber-100 text-amber-700'
        }`}>
          {task.isCompleted ? '✓ Done' : overdueAndPending ? 'Overdue' : 'Pending'}
        </span>
      </td>

      {/* Actions */}
      <td className="px-3 py-3.5">
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {!task.isCompleted && (
            <button
              onClick={onComplete}
              className="p-1.5 text-green-500 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors"
              title="Mark complete"
            >
              <CheckCircle2 size={15} />
            </button>
          )}
          <button
            onClick={onEdit}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Edit"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}

/* ─── Task Modal (Add + Edit) ───────────────────────────────────── */
function TaskModal({ task, projects, onClose, onSave }) {
  const isEdit = !!task;
  const [form, setForm] = useState({
    title:       task?.title       || '',
    category:    task?.category    || 'watering',
    project:     (typeof task?.project === 'object' ? task?.project?._id : task?.project) || (projects[0]?._id || ''),
    priority:    task?.priority    || 'medium',
    frequency:   task?.frequency   || 'weekly',
    nextDueDate: task?.nextDueDate ? task.nextDueDate.substring(0, 10) : todayISO(),
    notes:       task?.notes       || '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const setField = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Task title is required';
    if (!form.project)      e.project = 'Please select a project';
    if (!form.nextDueDate)  e.nextDueDate = 'Due date is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave(form, task?._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 overflow-y-auto max-h-[92vh]"
        style={{ animation: 'modalIn 0.2s ease-out' }}
      >
        {/* Modal header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-green-100 rounded-xl flex items-center justify-center">
              <CalendarDays size={16} className="text-green-600" />
            </div>
            <h2 className="text-base font-bold text-slate-800">
              {isEdit ? 'Edit Task' : 'Add Maintenance Task'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Task Title <span className="text-red-500">*</span>
            </label>
            <input
              value={form.title}
              onChange={setField('title')}
              className={`input ${errors.title ? 'border-red-400 focus:ring-red-400' : ''}`}
              placeholder="e.g. Water the front lawn"
            />
            {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
          </div>

          {/* Category + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Category</label>
              <select value={form.category} onChange={setField('category')} className="input">
                {Object.entries(CATEGORY_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.emoji} {v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Priority</label>
              <div className="flex gap-1.5">
                {Object.entries(PRIORITY_META).map(([k, v]) => (
                  <label
                    key={k}
                    className={`flex-1 text-center py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all capitalize ${
                      form.priority === k
                        ? `${v.badge} ring-1 ring-current`
                        : 'border-slate-200 text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio" name="priority" value={k}
                      checked={form.priority === k}
                      onChange={setField('priority')}
                      className="sr-only"
                    />
                    {v.label}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Project */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Project <span className="text-red-500">*</span>
            </label>
            {projects.length === 0 ? (
              <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                No projects found. <a href="/projects" className="underline font-medium">Create one first.</a>
              </p>
            ) : (
              <select
                value={form.project}
                onChange={setField('project')}
                className={`input ${errors.project ? 'border-red-400 focus:ring-red-400' : ''}`}
              >
                <option value="">Select a project…</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            )}
            {errors.project && <p className="text-xs text-red-500 mt-1">{errors.project}</p>}
          </div>

          {/* Frequency + Due date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Frequency</label>
              <select value={form.frequency} onChange={setField('frequency')} className="input">
                {FREQUENCIES.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Next Due Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.nextDueDate}
                onChange={setField('nextDueDate')}
                className={`input ${errors.nextDueDate ? 'border-red-400 focus:ring-red-400' : ''}`}
              />
              {errors.nextDueDate && <p className="text-xs text-red-500 mt-1">{errors.nextDueDate}</p>}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Notes</label>
            <textarea
              value={form.notes}
              onChange={setField('notes')}
              rows={2}
              className="input resize-none"
              placeholder="Optional notes or instructions…"
            />
          </div>

          {/* Frequency hint for recurring */}
          {form.frequency !== 'one-time' && (
            <p className="text-xs text-slate-400 bg-slate-50 px-3 py-2 rounded-xl">
              ℹ️ When marked complete, next due date auto-advances by{' '}
              <span className="font-semibold text-slate-600">
                {form.frequency === 'daily' ? '1 day' :
                 form.frequency === 'weekly' ? '7 days' :
                 form.frequency === 'fortnightly' ? '14 days' :
                 form.frequency === 'monthly' ? '30 days' : '90 days'}
              </span>.
            </p>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {saving ? (
                <><Loader2 size={14} className="animate-spin" /> Saving…</>
              ) : isEdit ? (
                'Save Changes'
              ) : (
                'Create Task'
              )}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  );
}
