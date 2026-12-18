// Basic design validation — used by the "Validate Design" button and as a
// gate before finalizing. Returns a list of { level: 'error'|'warning', message }.
// Smarter checks (climate mismatch, overlapping plants, sun/shade) are a
// future enhancement; these are the checks that actually matter today.
export function getDesignWarnings(items = [], project) {
  const warnings = [];
  const visible = items.filter((it) => !it.hidden);

  if (!visible.length) {
    warnings.push({ level: 'error', message: 'Add at least one plant, object, or surface before finalizing your design.' });
  }

  const width = project?.dimensions?.width;
  const height = project?.dimensions?.height;
  if (!width || !height) {
    warnings.push({ level: 'error', message: 'This project has no lawn dimensions set.' });
    return warnings;
  }

  for (const it of visible) {
    const label = it.label || it.name || it.kind;
    if (it.type === 'surface') {
      const x2 = (it.x || 0) + (it.width || 0);
      const y2 = (it.y || 0) + (it.height || 0);
      if (it.x < 0 || it.y < 0 || x2 > width || y2 > height) {
        warnings.push({ level: 'warning', message: `"${label}" extends outside the lawn boundary.` });
      }
    } else if (it.x < 0 || it.y < 0 || it.x > width || it.y > height) {
      warnings.push({ level: 'warning', message: `"${label}" is placed outside the lawn boundary.` });
    }
  }

  return warnings;
}
