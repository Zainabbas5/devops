// Groups raw needs (from needsEngine) into a small number of real tasks and
// places each one in the user's free time. This is the only place that knows
// about "morning", "evening" and "which days the user is free" — needsEngine
// never sees the user's schedule, only plant biology.
const rules = require('../config/maintenanceRules');

const TYPE_TO_CATEGORY = { water: 'watering', fertilize: 'fertilizing', prune: 'pruning', mow: 'mowing' };
const TYPE_TITLE = { water: 'Water', fertilize: 'Fertilize', prune: 'Prune', mow: 'Mow' };
const TYPE_PRIORITY = { water: 'high', fertilize: 'medium', prune: 'low', mow: 'medium' };

function dateKey(date) {
  return date.toISOString().substring(0, 10);
}

/* Moves a date to the nearest day the user is actually free.
   direction -1 = search backwards (watering should not slip later than due),
   direction +1 = search forwards (fertilizing can wait a day or two). */
function nearestFreeDay(date, freeDays, direction) {
  if (!freeDays?.length) return new Date(date);
  for (let i = 0; i <= 7; i++) {
    const d = new Date(date);
    d.setDate(d.getDate() + i * direction);
    if (freeDays.includes(rules.DAY_CODES[d.getDay()])) return d;
  }
  return new Date(date);
}

/* STEP 1: group needs into at-most-a-handful of tasks.
   Same type + same day + same "level" (water need / fertilizer type) = one task.
   `minDate` is the project's actual start — a task can never be shifted to
   before the plants were even placed, no matter which way "nearest" points. */
function groupNeeds(needs, freeDays, minDate) {
  const groups = new Map();
  for (const need of needs) {
    const direction = need.type === 'fertilize' ? 1 : -1;
    let shiftedDate = nearestFreeDay(need.dueDate, freeDays, direction);
    if (shiftedDate < minDate) shiftedDate = nearestFreeDay(minDate, freeDays, 1);
    const key = `${need.type}|${dateKey(shiftedDate)}|${need.level}`;

    if (!groups.has(key)) {
      groups.set(key, {
        type: need.type, date: shiftedDate, level: need.level, fertilizerType: need.fertilizerType,
        plantNames: [], minutes: 0, reasons: new Set(),
      });
    }
    const g = groups.get(key);
    if (need.plantName && !g.plantNames.includes(need.plantName)) g.plantNames.push(need.plantName);
    g.minutes += need.minutes || 0;
    g.reasons.add(need.reason);
  }
  return [...groups.values()];
}

/* STEP 1b: cap tasks per day — fold any overflow into the last kept task of
   that day rather than dropping anything the plants actually need. */
function capPerDay(groups) {
  const byDay = new Map();
  for (const g of groups) {
    const key = dateKey(g.date);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(g);
  }

  const result = [];
  for (const dayGroups of byDay.values()) {
    if (dayGroups.length <= rules.MAX_TASKS_PER_DAY) { result.push(...dayGroups); continue; }
    const kept = dayGroups.slice(0, rules.MAX_TASKS_PER_DAY - 1);
    const overflow = dayGroups.slice(rules.MAX_TASKS_PER_DAY - 1);
    const merged = { ...overflow[0], plantNames: [...overflow[0].plantNames], reasons: new Set(overflow[0].reasons) };
    for (const g of overflow.slice(1)) {
      for (const name of g.plantNames) if (!merged.plantNames.includes(name)) merged.plantNames.push(name);
      merged.minutes += g.minutes;
      g.reasons.forEach((r) => merged.reasons.add(r));
    }
    kept.push(merged);
    result.push(...kept);
  }
  return result;
}

/* STEP 2: assign a time slot, respecting "never water and fertilize in the
   same slot on the same day" — if both fall on one day and only one slot is
   free, bump fertilizing to the next free day instead. */
function assignSlots(groups, timeSlot, freeDays) {
  const byDay = new Map();
  for (const g of groups) {
    const key = dateKey(g.date);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(g);
  }

  const placed = [];
  for (const dayGroups of byDay.values()) {
    const hasWater = dayGroups.some((g) => g.type === 'water');
    const hasFertilize = dayGroups.some((g) => g.type === 'fertilize');
    const bothOnSameDay = hasWater && hasFertilize && timeSlot !== 'both';

    for (const g of dayGroups) {
      if (bothOnSameDay && g.type === 'fertilize') {
        // only one slot free and watering already claims it — push to the next free day
        g.date = nearestFreeDay(g.date, freeDays, 1);
        g.timeSlot = timeSlot === 'both' ? 'evening' : timeSlot;
        placed.push(g);
        continue;
      }
      g.timeSlot = timeSlot === 'both' ? (g.type === 'fertilize' ? 'evening' : 'morning') : timeSlot;
      placed.push(g);
    }
  }
  return placed;
}

function buildTitle(g) {
  const label = TYPE_TITLE[g.type];
  if (g.type === 'mow') return 'Mow the lawn';
  const levelLabel = g.type === 'water' ? `${g.level} water` : g.type === 'fertilize' ? g.fertilizerType : '';
  return `${label} the garden${levelLabel ? ` — ${levelLabel} plants` : ''}`;
}

/* Main entry: raw needs + user preferences -> finished task list ready to save.
   `startDate` keeps any task from ever being shifted to before the project
   actually began (defaults to the earliest need date if not given). */
function scheduleTasks(needs, preferences, startDate) {
  const freeDays = preferences?.freeDays?.length ? preferences.freeDays : ['mon', 'wed', 'fri'];
  const timeSlot = preferences?.timeSlot || 'morning';
  const minDate = startDate || needs.reduce((min, n) => (n.dueDate < min ? n.dueDate : min), needs[0]?.dueDate || new Date());

  let groups = groupNeeds(needs, freeDays, minDate);
  groups = capPerDay(groups);
  groups = assignSlots(groups, timeSlot, freeDays);

  return groups.map((g) => ({
    title: buildTitle(g),
    category: TYPE_TO_CATEGORY[g.type],
    nextDueDate: g.date,
    timeSlot: g.timeSlot,
    durationMinutes: Math.max(5, Math.round(g.minutes)),
    plantNames: g.plantNames,
    reason: [...g.reasons][0] || '',
    priority: TYPE_PRIORITY[g.type] || 'medium',
  }));
}

module.exports = { scheduleTasks, nearestFreeDay };
