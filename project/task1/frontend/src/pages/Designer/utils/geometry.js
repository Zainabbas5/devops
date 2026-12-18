// Designer items store position/size in real-world meters. These helpers
// convert to/from on-screen pixels for drawing, and handle snap-to-grid.
export const PIXELS_PER_METER = 40;
export const CANVAS_PADDING = 40; // px margin around the lawn for ruler labels
export const CANVAS_W = 860;
export const CANVAS_H = 620;

export const metersToPx = (m) => m * PIXELS_PER_METER;
export const pxToMeters = (px) => px / PIXELS_PER_METER;

/* Snaps a meter value to the nearest half-metre when snapping is enabled. */
export const snapMeters = (value, enabled) => (enabled ? Math.round(value * 2) / 2 : value);

/* Keeps a point inside the lawn (with a small margin) so items can never be
   dragged or dropped somewhere they'd effectively vanish. */
export function clampToLawn(x, y, dimensions, margin = 0.3) {
  const w = dimensions?.width || 10;
  const h = dimensions?.height || 10;
  return {
    x: Math.min(Math.max(x, margin), Math.max(margin, w - margin)),
    y: Math.min(Math.max(y, margin), Math.max(margin, h - margin)),
  };
}

/* Scale that fits the whole lawn inside the fixed canvas area — used by the
   "Fit to Canvas" button. Never upscales past 100%. */
export function computeFitScale(dimensions) {
  const lawnPxW = metersToPx(dimensions?.width || 10) + CANVAS_PADDING * 2;
  const lawnPxH = metersToPx(dimensions?.height || 10) + CANVAS_PADDING * 2;
  const scale = Math.min(CANVAS_W / lawnPxW, CANVAS_H / lawnPxH, 1);
  return Math.max(0.35, scale);
}
