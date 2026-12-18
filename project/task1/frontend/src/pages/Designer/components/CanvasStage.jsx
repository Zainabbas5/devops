import { useRef, useState, useMemo, memo } from 'react';
import { Stage, Layer, Rect, Text, Group, Circle, Ellipse, Line } from 'react-konva';
import { Ruler } from 'lucide-react';
import useDesignStore from '../store/designStore';
import {
  metersToPx, pxToMeters, snapMeters, clampToLawn,
  CANVAS_PADDING, PIXELS_PER_METER, CANVAS_W, CANVAS_H,
} from '../utils/geometry';

/* A small seeded PRNG so the generated grass texture is reproducible (no
   visible "jump" if this ever re-renders) instead of relying on Math.random. */
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Procedurally paints a small tileable canvas with a real turf look — soft
   colour variation plus thousands of individual grass-blade strokes — so the
   lawn reads as an actual textured surface instead of a flat colour fill or
   a mechanical row of stripes. Tiles seamlessly via Konva's fillPatternImage
   (repeat), and is generated once and memoised, never re-drawn per render. */
function createGrassTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(20240613);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#356526');
  grad.addColorStop(0.5, '#3f7a30');
  grad.addColorStop(1, '#336124');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Soft, irregular patches of lighter/darker green — natural unevenness,
  // never visible as a grid since it tiles across many metres of lawn.
  for (let i = 0; i < 26; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 18;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const lighter = rand() > 0.5;
    g.addColorStop(0, lighter ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Individual blades of grass, short strokes tilted slightly off-vertical.
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2 + rand() * 3.5;
    const angle = Math.PI / 2 + (rand() - 0.5) * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y - Math.sin(angle) * len);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)';
    ctx.stroke();
  }

  return canvas;
}

const SURFACE_META = {
  bed: { name: 'Garden Bed', icon: '🟫', fill: '#6b4f2a', stroke: '#8b6b45' },
  path: { name: 'Path', icon: '🚶', fill: '#9e8b6e', stroke: '#7d6b52' },
  paving: { name: 'Paving', icon: '⬜', fill: '#b0bec5', stroke: '#90a4ae' },
  gravel: { name: 'Gravel', icon: '🪨', fill: '#a1a1a1', stroke: '#8a8a8a' },
  water: { name: 'Water Feature', icon: '💧', fill: '#2196f3', stroke: '#1565c0' },
};

/* Lawn size in the SAME unscaled pixel space (PIXELS_PER_METER) that every
   item on the canvas is placed in. Items are never clamped, so the
   background must not be clamped either — doing it independently per axis
   (the old behaviour) stretched the lawn out of its real width:height ratio
   and made it drift out of alignment with whatever was drawn on it. Fitting
   a large lawn inside the fixed canvas area is handled separately by the
   Konva Stage's own zoom (see computeFitScale / "Fit to Canvas"), which
   scales the background and every item together, so proportions always
   match the real dimensions. */
function lawnDisplaySize(dimensions) {
  return {
    w: metersToPx(dimensions?.width || 10),
    h: metersToPx(dimensions?.height || 10),
  };
}

export default function CanvasStage({ stageRef, dimensions, measureMode, measurePoints, onMeasurePoint, onContextMenu }) {
  const items = useDesignStore((s) => s.items);
  const selectedIds = useDesignStore((s) => s.selectedIds);
  const zoom = useDesignStore((s) => s.zoom);
  const stageX = useDesignStore((s) => s.stageX);
  const stageY = useDesignStore((s) => s.stageY);
  const tool = useDesignStore((s) => s.tool);
  const drawKind = useDesignStore((s) => s.drawKind);
  const snap = useDesignStore((s) => s.snap);
  const grid = useDesignStore((s) => s.grid);
  const select = useDesignStore((s) => s.select);
  const clearSelection = useDesignStore((s) => s.clearSelection);
  const updateItem = useDesignStore((s) => s.updateItem);
  const moveItems = useDesignStore((s) => s.moveItems);
  const setCursor = useDesignStore((s) => s.setCursor);
  const setZoom = useDesignStore((s) => s.setZoom);
  const setStagePos = useDesignStore((s) => s.setStagePos);
  const addItem = useDesignStore((s) => s.addItem);
  const setDrawKind = useDesignStore((s) => s.setDrawKind);

  const dragStartRef = useRef(null);
  const [drawRect, setDrawRect] = useState(null); // { x1, y1, x2, y2 } in world px, while drawing a surface
  const { w: lawnW, h: lawnH } = lawnDisplaySize(dimensions);
  const grassTexture = useMemo(() => createGrassTexture(), []);

  /* World (stage-local, unscaled) pointer position — matches item x/y space. */
  const relativePointer = (e) => e.target.getStage()?.getRelativePointerPosition();

  const handleStageMouseDown = (e) => {
    if (tool !== 'draw-surface') return;
    if (e.target !== e.target.getStage()) return; // only start drawing on empty canvas
    const pos = relativePointer(e);
    if (!pos) return;
    setDrawRect({ x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y });
  };

  const handleStageMouseMoveCapture = (e) => {
    if (!drawRect) return;
    const pos = relativePointer(e);
    if (!pos) return;
    setDrawRect((r) => ({ ...r, x2: pos.x, y2: pos.y }));
  };

  const finishDrawRect = () => {
    if (!drawRect) return;
    const x1m = pxToMeters(Math.min(drawRect.x1, drawRect.x2) - CANVAS_PADDING);
    const y1m = pxToMeters(Math.min(drawRect.y1, drawRect.y2) - CANVAS_PADDING);
    const wM = pxToMeters(Math.abs(drawRect.x2 - drawRect.x1));
    const hM = pxToMeters(Math.abs(drawRect.y2 - drawRect.y1));
    setDrawRect(null);
    if (wM < 0.3 || hM < 0.3) return; // too small to be a real surface
    const meta = SURFACE_META[drawKind] || SURFACE_META.bed;
    const clampedStart = clampToLawn(x1m, y1m, dimensions, 0);
    const maxW = (dimensions?.width || 10) - clampedStart.x;
    const maxH = (dimensions?.height || 10) - clampedStart.y;
    addItem({
      type: 'surface', kind: drawKind, shape: 'rect', name: meta.name, icon: meta.icon,
      x: +clampedStart.x.toFixed(2), y: +clampedStart.y.toFixed(2),
      width: +Math.min(wM, maxW).toFixed(2), height: +Math.min(hM, maxH).toFixed(2),
    });
    setDrawKind(null);
  };

  const handleStageClick = (e) => {
    if (measureMode) {
      const pos = relativePointer(e);
      if (pos) onMeasurePoint(pos);
      return;
    }
    if (e.target === e.target.getStage()) clearSelection();
  };

  const handleStageMouseMove = (e) => {
    handleStageMouseMoveCapture(e);
    const pos = relativePointer(e);
    if (!pos) return;
    setCursor({
      x: +pxToMeters(pos.x - CANVAS_PADDING).toFixed(2),
      y: +pxToMeters(pos.y - CANVAS_PADDING).toFixed(2),
    });
  };

  /* Zoom to the cursor on wheel, standard Konva recipe. */
  const handleWheel = (e) => {
    e.evt.preventDefault();
    const stage = e.target.getStage();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const oldScale = zoom;
    const mousePointTo = { x: (pointer.x - stageX) / oldScale, y: (pointer.y - stageY) / oldScale };
    const direction = e.evt.deltaY > 0 ? -1 : 1;
    const newScale = Math.max(0.35, Math.min(2.5, +(oldScale + direction * 0.08).toFixed(2)));
    setZoom(newScale);
    setStagePos(pointer.x - mousePointTo.x * newScale, pointer.y - mousePointTo.y * newScale);
  };

  const handleStageDragEnd = (e) => {
    if (e.target !== e.target.getStage()) return; // an item's own dragend, not the stage panning
    setStagePos(e.target.x(), e.target.y());
  };

  const handleItemClick = (id, shiftKey) => {
    if (measureMode) return;
    select(id, { additive: shiftKey });
  };

  const handleDragStart = (id, e) => {
    if (selectedIds.length > 1 && selectedIds.includes(id)) {
      dragStartRef.current = { id, x: e.target.x(), y: e.target.y() };
    }
  };

  const handleDragEnd = (id, e) => {
    const rawX = snapMeters(pxToMeters(e.target.x() - CANVAS_PADDING), snap);
    const rawY = snapMeters(pxToMeters(e.target.y() - CANVAS_PADDING), snap);
    const { x: xm, y: ym } = clampToLawn(rawX, rawY, dimensions);
    e.target.position({ x: CANVAS_PADDING + metersToPx(xm), y: CANVAS_PADDING + metersToPx(ym) });

    if (selectedIds.length > 1 && selectedIds.includes(id) && dragStartRef.current) {
      const dxm = xm - pxToMeters(dragStartRef.current.x - CANVAS_PADDING);
      const dym = ym - pxToMeters(dragStartRef.current.y - CANVAS_PADDING);
      dragStartRef.current = null;
      moveItems(selectedIds, dxm, dym);
      updateItem(id, { x: xm, y: ym }); // dragged item snaps exactly; others shift by the same delta
    } else {
      updateItem(id, { x: xm, y: ym });
    }
  };

  /* Drag-and-drop from the left sidebar's plant/object cards. */
  const handleDragOver = (e) => e.preventDefault();
  const handleDrop = (e) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/json');
    if (!raw || !stageRef.current) return;
    let dragged;
    try { dragged = JSON.parse(raw); } catch { return; }

    const rect = stageRef.current.container().getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const worldXPx = (screenX - stageX) / zoom;
    const worldYPx = (screenY - stageY) / zoom;
    const rawXm = pxToMeters(worldXPx - CANVAS_PADDING);
    const rawYm = pxToMeters(worldYPx - CANVAS_PADDING);
    const { x: xm, y: ym } = clampToLawn(rawXm, rawYm, dimensions);

    addItem({
      type: dragged.placeType, kind: dragged.kind, name: dragged.name,
      icon: dragged.icon, size: dragged.size, x: +xm.toFixed(2), y: +ym.toFixed(2),
    });
  };

  const measureDist = measurePoints.length === 2
    ? Math.hypot(
        pxToMeters(measurePoints[1].x - measurePoints[0].x),
        pxToMeters(measurePoints[1].y - measurePoints[0].y)
      ).toFixed(2)
    : null;

  return (
    <div
      className="flex-1 relative overflow-hidden bg-gray-950"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <Stage
          ref={stageRef}
          width={CANVAS_W}
          height={CANVAS_H}
          scaleX={zoom}
          scaleY={zoom}
          x={stageX}
          y={stageY}
          draggable={tool !== 'draw-surface'}
          onDragEnd={handleStageDragEnd}
          onWheel={handleWheel}
          onClick={handleStageClick}
          onMouseDown={handleStageMouseDown}
          onMouseMove={handleStageMouseMove}
          onMouseUp={finishDrawRect}
          onContextMenu={(e) => e.evt.preventDefault()}
          style={{
            borderRadius: 10,
            cursor: measureMode ? 'crosshair' : tool === 'draw-surface' ? 'crosshair' : 'default',
            boxShadow: '0 0 0 1px rgba(255,255,255,0.08), 0 20px 60px rgba(0,0,0,0.6)',
          }}
        >
          <Layer>
            {/* listening={false}: these are backdrop shapes, not clickable objects — without
                this, a click here reports itself as this Rect rather than the Stage, which
                breaks "click empty space to deselect" and the surface-draw-start detection. */}
            <Rect x={0} y={0} width={CANVAS_W} height={CANVAS_H} fill="#11181a" listening={false} />

            {/* Soft drop shadow under the lawn, separate from the lawn Rect itself so the
                shadow never gets clipped by the mowing-stripe overlay group below. */}
            <Rect
              x={CANVAS_PADDING} y={CANVAS_PADDING} width={lawnW} height={lawnH}
              fill="#000" opacity={0.001}
              shadowColor="#000" shadowBlur={24} shadowOffset={{ x: 0, y: 8 }} shadowOpacity={0.55}
              cornerRadius={4} listening={false}
            />
            {/* Real turf texture (see createGrassTexture) instead of a flat colour fill —
                this is what makes the lawn actually read as grass rather than a plain
                green rectangle with lines drawn over it. */}
            <Rect
              x={CANVAS_PADDING} y={CANVAS_PADDING} width={lawnW} height={lawnH}
              fillPatternImage={grassTexture} fillPatternRepeat="repeat"
              cornerRadius={4} listening={false}
            />
            {/* Very faint mowed-row shading on top of the texture — just enough to read
                as "a lawn that's been mowed", not a mechanical striped pattern. */}
            <Group
              clipFunc={(ctx) => ctx.rect(CANVAS_PADDING, CANVAS_PADDING, lawnW, lawnH)}
              listening={false}
            >
              {Array.from({ length: Math.ceil(lawnH / PIXELS_PER_METER) + 1 }).map((_, i) => (
                i % 2 === 0 && (
                  <Rect
                    key={`stripe${i}`}
                    x={CANVAS_PADDING} y={CANVAS_PADDING + i * PIXELS_PER_METER}
                    width={lawnW} height={PIXELS_PER_METER}
                    fill="rgba(255,255,255,0.025)"
                  />
                )
              ))}
            </Group>
            <Rect
              x={CANVAS_PADDING} y={CANVAS_PADDING} width={lawnW} height={lawnH}
              stroke="rgba(255,255,255,0.14)" strokeWidth={1.5} fill="transparent" cornerRadius={4} listening={false}
            />

            {grid && Array.from({ length: Math.ceil(lawnW / PIXELS_PER_METER) + 1 }).map((_, i) => (
              <Line key={`v${i}`}
                points={[CANVAS_PADDING + i * PIXELS_PER_METER, CANVAS_PADDING, CANVAS_PADDING + i * PIXELS_PER_METER, CANVAS_PADDING + lawnH]}
                stroke={i % 5 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.1)'} strokeWidth={i % 5 === 0 ? 1 : 0.75} listening={false} />
            ))}
            {grid && Array.from({ length: Math.ceil(lawnH / PIXELS_PER_METER) + 1 }).map((_, i) => (
              <Line key={`h${i}`}
                points={[CANVAS_PADDING, CANVAS_PADDING + i * PIXELS_PER_METER, CANVAS_PADDING + lawnW, CANVAS_PADDING + i * PIXELS_PER_METER]}
                stroke={i % 5 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.1)'} strokeWidth={i % 5 === 0 ? 1 : 0.75} listening={false} />
            ))}

            {/* Figma-style ruler strips along the top and left edge of the whole canvas,
                with tick marks every metre and labels every 5m — replaces the sparse
                floating "Nm" labels that used to sit awkwardly on top of the lawn. */}
            <Rect x={0} y={0} width={CANVAS_W} height={CANVAS_PADDING} fill="#17201c" listening={false} />
            <Rect x={0} y={0} width={CANVAS_PADDING} height={CANVAS_H} fill="#17201c" listening={false} />
            <Line points={[0, CANVAS_PADDING, CANVAS_W, CANVAS_PADDING]} stroke="rgba(255,255,255,0.08)" strokeWidth={1} listening={false} />
            <Line points={[CANVAS_PADDING, 0, CANVAS_PADDING, CANVAS_H]} stroke="rgba(255,255,255,0.08)" strokeWidth={1} listening={false} />

            {Array.from({ length: Math.ceil(lawnW / PIXELS_PER_METER) + 1 }).map((_, i) => {
              const major = i % 5 === 0;
              const x = CANVAS_PADDING + i * PIXELS_PER_METER;
              return (
                <Group key={`rt${i}`} listening={false}>
                  <Line points={[x, CANVAS_PADDING - (major ? 10 : 5), x, CANVAS_PADDING]}
                    stroke="rgba(255,255,255,0.3)" strokeWidth={1} />
                  {major && <Text text={`${i}`} x={x + 3} y={4} fontSize={9} fontStyle="600" fill="rgba(255,255,255,0.55)" />}
                </Group>
              );
            })}
            {Array.from({ length: Math.ceil(lawnH / PIXELS_PER_METER) + 1 }).map((_, i) => {
              const major = i % 5 === 0;
              const y = CANVAS_PADDING + i * PIXELS_PER_METER;
              return (
                <Group key={`rl${i}`} listening={false}>
                  <Line points={[CANVAS_PADDING - (major ? 10 : 5), y, CANVAS_PADDING, y]}
                    stroke="rgba(255,255,255,0.3)" strokeWidth={1} />
                  {major && <Text text={`${i}`} x={4} y={y + 3} fontSize={9} fontStyle="600" fill="rgba(255,255,255,0.55)" />}
                </Group>
              );
            })}
            <Rect x={0} y={0} width={CANVAS_PADDING} height={CANVAS_PADDING} fill="#1b2420" listening={false} />
            <Text text="m" x={CANVAS_PADDING / 2 - 4} y={CANVAS_PADDING / 2 - 5} fontSize={9} fill="rgba(255,255,255,0.3)" listening={false} />

            <Text
              text={`${dimensions?.width || 10} × ${dimensions?.height || 10} m`}
              x={CANVAS_PADDING + 8} y={CANVAS_PADDING + 8} fontSize={10} fontStyle="600" fill="rgba(255,255,255,0.4)" listening={false}
            />

            {/* Surfaces drawn first so plants/objects always render on top */}
            {items.filter((it) => !it.hidden && it.type === 'surface').map((it) => (
              <SurfaceItem
                key={it.id} item={it}
                isSelected={selectedIds.includes(it.id)}
                onSelect={(shiftKey) => handleItemClick(it.id, shiftKey)}
                onContextMenu={(e) => { e.evt.preventDefault(); onContextMenu(it.id, e.evt); }}
              />
            ))}

            {items.filter((it) => !it.hidden && it.type !== 'surface').map((it) => (
              <CanvasItem
                key={it.id} item={it}
                isSelected={selectedIds[0] === it.id && selectedIds.length === 1}
                isMultiSelected={selectedIds.includes(it.id)}
                onSelect={(shiftKey) => handleItemClick(it.id, shiftKey)}
                onDragStart={(e) => handleDragStart(it.id, e)}
                onDragEnd={(e) => handleDragEnd(it.id, e)}
                onContextMenu={(e) => { e.evt.preventDefault(); onContextMenu(it.id, e.evt); }}
              />
            ))}

            {drawRect && (
              <Rect
                x={Math.min(drawRect.x1, drawRect.x2)} y={Math.min(drawRect.y1, drawRect.y2)}
                width={Math.abs(drawRect.x2 - drawRect.x1)} height={Math.abs(drawRect.y2 - drawRect.y1)}
                fill="rgba(74,222,128,0.15)" stroke="#4ade80" strokeWidth={1.5} dash={[6, 4]} listening={false}
              />
            )}

            {measureMode && measurePoints.map((pt, i) => (
              <Circle key={i} x={pt.x} y={pt.y} radius={5} fill="#FFEB3B" stroke="#F57F17" strokeWidth={2} listening={false} />
            ))}
            {measureMode && measurePoints.length === 2 && (
              <>
                <Line
                  points={[measurePoints[0].x, measurePoints[0].y, measurePoints[1].x, measurePoints[1].y]}
                  stroke="#FFEB3B" strokeWidth={2} dash={[8, 4]} listening={false}
                />
                <Text
                  text={`${measureDist}m`}
                  x={(measurePoints[0].x + measurePoints[1].x) / 2 - 22}
                  y={(measurePoints[0].y + measurePoints[1].y) / 2 - 22}
                  fontSize={13} fill="#FFEB3B" fontStyle="bold" listening={false}
                />
              </>
            )}
          </Layer>
        </Stage>
      </div>

      <MiniMap items={items} dimensions={dimensions} />

      {measureMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-yellow-900/80 border border-yellow-600/70 text-yellow-300 text-xs px-4 py-1.5 rounded-full backdrop-blur-sm pointer-events-none flex items-center gap-2">
          <Ruler size={12} />
          Click two points to measure
          {measurePoints.length > 0 && <span>· {measurePoints.length}/2 set</span>}
          {measureDist && <span className="font-bold ml-1">= {measureDist}m</span>}
        </div>
      )}

      {tool === 'draw-surface' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-green-900/80 border border-green-600/70 text-green-300 text-xs px-4 py-1.5 rounded-full backdrop-blur-sm pointer-events-none">
          Click and drag to draw a {(SURFACE_META[drawKind] || {}).name || 'surface'}
        </div>
      )}

      <div className="absolute bottom-3 left-3 text-xs text-gray-500 bg-gray-900/70 px-2.5 py-1 rounded-lg backdrop-blur-sm">
        {items.length} element{items.length !== 1 ? 's' : ''} placed
        {selectedIds.length > 1 && <span className="ml-2 text-green-400">· {selectedIds.length} selected</span>}
      </div>
    </div>
  );
}

const MiniMap = memo(function MiniMap({ items, dimensions }) {
  const mapW = 120;
  const w = dimensions?.width || 10;
  const h = dimensions?.height || 10;
  const mapH = Math.max(40, Math.min(Math.round(mapW * (h / Math.max(w, 1))), 96));

  return (
    <div className="absolute bottom-10 right-3 bg-gray-900/85 rounded-xl border border-gray-700 overflow-hidden backdrop-blur-sm" style={{ width: mapW + 8 }}>
      <div className="px-2 py-1 border-b border-gray-800">
        <p className="text-[10px] text-gray-500 font-medium tracking-wider uppercase">Overview</p>
      </div>
      <div className="p-1">
        <div className="relative bg-green-950/60 rounded-lg overflow-hidden border border-green-900/40" style={{ width: mapW, height: mapH }}>
          {items.filter((it) => it.type !== 'surface').map((it) => {
            const ex = (it.x / w) * mapW;
            const ey = (it.y / h) * mapH;
            return (
              <div
                key={it.id}
                className="absolute w-1.5 h-1.5 rounded-full bg-green-400 opacity-80"
                style={{ left: Math.max(0, Math.min(mapW - 6, ex)), top: Math.max(0, Math.min(mapH - 6, ey)) }}
                title={it.label || it.name}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
});

/* ─── Surface (garden bed / path / paving / gravel / water) ──────────── */
const SurfaceItem = memo(function SurfaceItem({ item, isSelected, onSelect, onContextMenu }) {
  const meta = SURFACE_META[item.kind] || SURFACE_META.bed;
  const px = CANVAS_PADDING + metersToPx(item.x);
  const py = CANVAS_PADDING + metersToPx(item.y);
  const pw = metersToPx(item.width || 1);
  const ph = metersToPx(item.height || 1);
  const area = +((item.width || 0) * (item.height || 0)).toFixed(1);

  return (
    <Group
      x={px} y={py}
      draggable={!item.locked}
      onClick={(e) => { e.cancelBubble = true; onSelect(e.evt.shiftKey); }}
      onTap={(e) => { e.cancelBubble = true; onSelect(false); }}
      onContextMenu={onContextMenu}
    >
      <Rect width={pw} height={ph} fill={meta.fill} opacity={0.75} stroke={meta.stroke} strokeWidth={1.5} cornerRadius={3} />
      {isSelected && (
        <Rect width={pw} height={ph} stroke="#4ade80" strokeWidth={2} dash={[6, 4]} cornerRadius={3} listening={false} />
      )}
      <Text text={`${meta.name}\n${area} m²`} width={pw} height={ph} align="center" verticalAlign="middle"
        fontSize={10} fill="rgba(255,255,255,0.8)" listening={false} />
    </Group>
  );
});

/* ─── Item shapes — plants & objects ───────────────────────────────── */
const CanvasItem = memo(function CanvasItem({ item, isSelected, isMultiSelected, onSelect, onDragStart, onDragEnd, onContextMenu }) {
  const r = metersToPx(item.size || 0.75) / 2;
  const itemScale = item.scale || 1;

  const renderShape = () => {
    switch (item.kind) {
      case 'tree':
        return (<>
          <Circle radius={r + 3} fill="rgba(0,0,0,0.3)" x={3} y={5} />
          {/* Soft fuzzy fringe behind the canopy so the silhouette reads as
              foliage, not a hard-edged circle. */}
          <Circle radius={r * 1.12} fillRadialGradientStartPoint={{ x: 0, y: 0 }} fillRadialGradientStartRadius={r * 0.6}
            fillRadialGradientEndPoint={{ x: 0, y: 0 }} fillRadialGradientEndRadius={r * 1.12}
            fillRadialGradientColorStops={[0, 'rgba(45,90,30,0.9)', 1, 'rgba(45,90,30,0)']} />
          <Circle radius={r}
            fillRadialGradientStartPoint={{ x: -r * 0.3, y: -r * 0.35 }} fillRadialGradientStartRadius={0}
            fillRadialGradientEndPoint={{ x: -r * 0.3, y: -r * 0.35 }} fillRadialGradientEndRadius={r * 1.5}
            fillRadialGradientColorStops={[0, '#5a9c3e', 0.45, '#2D5A1E', 1, '#1f4015']} />
          <Circle radius={r * 0.22} fill="rgba(255,255,255,0.22)" x={-r * 0.35} y={-r * 0.38} />
        </>);
      case 'palm':
        return (<>
          <Circle radius={r + 2} fill="rgba(0,0,0,0.25)" x={3} y={4} />
          <Circle radius={r}
            fillRadialGradientStartPoint={{ x: -r * 0.25, y: -r * 0.3 }} fillRadialGradientStartRadius={0}
            fillRadialGradientEndPoint={{ x: -r * 0.25, y: -r * 0.3 }} fillRadialGradientEndRadius={r * 1.4}
            fillRadialGradientColorStops={[0, '#3dae55', 0.5, '#1A6B2F', 1, '#124a20']} />
          <Circle radius={r * 0.18} fill="rgba(255,255,255,0.18)" x={-r * 0.3} y={-r * 0.32} />
          <Circle radius={r * 0.15} fill="#8B4513" />
        </>);
      case 'shrub':
        return (<>
          <Circle radius={r + 2} fill="rgba(0,0,0,0.2)" x={2} y={3} />
          <Circle radius={r * 1.1} fillRadialGradientStartPoint={{ x: 0, y: 0 }} fillRadialGradientStartRadius={r * 0.6}
            fillRadialGradientEndPoint={{ x: 0, y: 0 }} fillRadialGradientEndRadius={r * 1.1}
            fillRadialGradientColorStops={[0, 'rgba(59,140,52,0.85)', 1, 'rgba(59,140,52,0)']} />
          <Circle radius={r}
            fillRadialGradientStartPoint={{ x: -r * 0.25, y: -r * 0.3 }} fillRadialGradientStartRadius={0}
            fillRadialGradientEndPoint={{ x: -r * 0.25, y: -r * 0.3 }} fillRadialGradientEndRadius={r * 1.3}
            fillRadialGradientColorStops={[0, '#7bc95f', 0.5, '#3B8C34', 1, '#275f22']} />
        </>);
      case 'rose':
        return (<>
          <Circle radius={r + 2} fill="rgba(0,0,0,0.2)" x={2} y={3} />
          <Circle radius={r}
            fillRadialGradientStartPoint={{ x: -r * 0.25, y: -r * 0.3 }} fillRadialGradientStartRadius={0}
            fillRadialGradientEndPoint={{ x: -r * 0.25, y: -r * 0.3 }} fillRadialGradientEndRadius={r * 1.4}
            fillRadialGradientColorStops={[0, '#E57373', 0.45, '#C0392B', 1, '#6e1a1a']} />
        </>);
      case 'flower':
        return (<>
          <Circle radius={r + 1} fill="rgba(0,0,0,0.15)" x={1} y={2} />
          {[-1, 0, 1].flatMap((di) => [-1, 0, 1].map((dj) =>
            Math.abs(di) + Math.abs(dj) === 1 ? (
              <Circle key={`p${di}${dj}`} radius={r * 0.55}
                fillRadialGradientStartPoint={{ x: 0, y: 0 }} fillRadialGradientStartRadius={0}
                fillRadialGradientEndPoint={{ x: 0, y: 0 }} fillRadialGradientEndRadius={r * 0.55}
                fillRadialGradientColorStops={[0, '#F06CA8', 1, '#C2185B']}
                x={di * r * 0.6} y={dj * r * 0.6} />
            ) : null
          ))}
          <Circle radius={r * 0.42} fill="#FDD835" />
        </>);
      case 'grass':
        return (<>
          <Rect x={-r} y={-r * 0.65} width={r * 2} height={r * 1.3} fill="rgba(80,150,60,0.55)" stroke="#5D9E48" strokeWidth={1.5} cornerRadius={4} />
          <Line points={[-r * 0.6, r * 0.4, -r * 0.6, -r * 0.5]} stroke="#6abf4e" strokeWidth={2} lineCap="round" />
          <Line points={[0, r * 0.5, 0, -r * 0.55]} stroke="#6abf4e" strokeWidth={2} lineCap="round" />
          <Line points={[r * 0.6, r * 0.4, r * 0.6, -r * 0.5]} stroke="#6abf4e" strokeWidth={2} lineCap="round" />
        </>);
      case 'pond':
        return (<>
          <Ellipse radiusX={r * 1.4} radiusY={r} fill="rgba(0,0,0,0.3)" x={4} y={5} />
          <Ellipse radiusX={r * 1.4} radiusY={r} fill="#1565C0" />
          <Ellipse radiusX={r * 0.8} radiusY={r * 0.5} fill="#2196F3" x={-r * 0.2} y={-r * 0.15} />
          <Ellipse radiusX={r * 0.3} radiusY={r * 0.2} fill="rgba(255,255,255,0.3)" x={-r * 0.45} y={-r * 0.3} />
        </>);
      case 'fountain':
        return (<>
          <Circle radius={r + 2} fill="rgba(0,0,0,0.22)" x={2} y={3} />
          <Circle radius={r} fill="#1A5276" stroke="#2980B9" strokeWidth={2} />
          <Circle radius={r * 0.6} fill="#2980B9" />
          <Circle radius={r * 0.25} fill="#AED6F1" />
          <Circle radius={r * 0.1} fill="white" />
          {[0, 1, 2, 3].map((i) => {
            const a = (i * Math.PI) / 2;
            return <Line key={i} points={[0, 0, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45]} stroke="rgba(174,214,241,0.6)" strokeWidth={2} lineCap="round" />;
          })}
        </>);
      case 'bench':
        return (<>
          <Rect x={-r * 1.2} y={-r * 0.35} width={r * 2.4} height={r * 0.7} fill="#6B4F2A" cornerRadius={2} />
          <Rect x={-r * 1.2} y={-r * 0.55} width={r * 2.4} height={r * 0.22} fill="#8B6B45" cornerRadius={1} />
          {[-r * 0.9, r * 0.7].map((bx, i) => (
            <Rect key={i} x={bx} y={r * 0.35} width={r * 0.22} height={r * 0.5} fill="#5D3A1A" cornerRadius={1} />
          ))}
        </>);
      case 'pathway':
        return (<>
          <Rect x={-r * 2.2} y={-r * 0.65} width={r * 4.4} height={r * 1.3} fill="#9E8B6E" stroke="#7D6B52" strokeWidth={1} cornerRadius={3} />
          {[-r * 1.2, 0, r * 1.2].map((px, i) => (
            <Rect key={i} x={px - r * 0.35} y={-r * 0.45} width={r * 0.7} height={r * 0.9} fill="#8B7355" cornerRadius={2} />
          ))}
        </>);
      case 'fence':
        return (<>
          <Rect x={-r * 2.4} y={-r * 0.3} width={r * 4.8} height={r * 0.6} fill="#A0522D" stroke="#8B4513" strokeWidth={1} />
          {[-r * 2, -r * 0.8, r * 0.4, r * 1.6].map((fx, i) => (
            <Rect key={i} x={fx} y={-r * 0.85} width={r * 0.45} height={r * 1.7} fill="#8B4513" cornerRadius={[2, 2, 0, 0]} />
          ))}
        </>);
      case 'light':
        return (<>
          <Circle radius={r * 2.5} fill="rgba(241,195,15,0.1)" />
          <Circle radius={r * 1.5} fill="rgba(241,195,15,0.2)" />
          <Circle radius={r + 2} fill="rgba(0,0,0,0.2)" x={1} y={2} />
          <Circle radius={r} fill="#F39C12" />
          <Circle radius={r * 0.55} fill="#F9E547" />
          <Circle radius={r * 0.2} fill="white" />
        </>);
      case 'shed':
        return (<>
          <Rect x={-r + 2} y={-r + 4} width={r * 2} height={r * 2} fill="rgba(0,0,0,0.25)" cornerRadius={3} />
          <Rect x={-r} y={-r} width={r * 2} height={r * 2} fill="#795548" cornerRadius={3} stroke="#5D4037" strokeWidth={1} />
          <Rect x={-r} y={-r} width={r * 2} height={r * 0.42} fill="#6D4C41" cornerRadius={[3, 3, 0, 0]} />
          <Rect x={-r * 0.3} y={-r * 0.1} width={r * 0.6} height={r * 0.9} fill="#3E2723" cornerRadius={2} />
          <Circle radius={r * 0.08} fill="#FDD835" x={r * 0.22} y={r * 0.35} />
        </>);
      case 'patio':
        return (<>
          <Rect x={-r * 1.6} y={-r} width={r * 3.2} height={r * 2} fill="#CFD8DC" stroke="#90A4AE" strokeWidth={1.5} cornerRadius={4} />
          {[[-r * 0.8, -r * 0.4], [r * 0.3, -r * 0.4], [-r * 0.8, r * 0.2], [r * 0.3, r * 0.2]].map(([px, py], i) => (
            <Rect key={i} x={px} y={py} width={r * 0.9} height={r * 0.5} fill="#B0BEC5" stroke="#90A4AE" strokeWidth={0.5} cornerRadius={1} />
          ))}
        </>);
      case 'compost':
        return (<>
          <Rect x={-r} y={-r} width={r * 2} height={r * 2} fill="#5D4037" cornerRadius={3} stroke="#4E342E" strokeWidth={1} />
          <Text text="♻" fontSize={r * 1.1} x={-r * 0.55} y={-r * 0.6} fill="rgba(255,255,255,0.45)" listening={false} />
        </>);
      case 'gazebo':
        return (<>
          <Circle radius={r + 2} fill="rgba(0,0,0,0.2)" x={2} y={3} />
          <Circle radius={r} fill="#BCAAA4" stroke="#8D6E63" strokeWidth={2} />
          {[0, 60, 120, 180, 240, 300].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            return <Line key={i} points={[0, 0, Math.cos(rad) * r * 0.85, Math.sin(rad) * r * 0.85]} stroke="#D7CCC8" strokeWidth={1.5} />;
          })}
          <Circle radius={r * 0.28} fill="#8D6E63" />
        </>);
      case 'pool':
        return (<>
          <Rect x={-r * 1.5} y={-r} width={r * 3} height={r * 2} fill="#E3F2FD" stroke="#90CAF9" strokeWidth={2} cornerRadius={4} />
          <Rect x={-r * 1.3} y={-r * 0.8} width={r * 2.6} height={r * 1.6} fill="#1E88E5" cornerRadius={3} />
          <Ellipse radiusX={r * 0.55} radiusY={r * 0.28} fill="rgba(255,255,255,0.3)" x={-r * 0.45} y={-r * 0.28} />
        </>);
      case 'pergola':
        return (<>
          <Rect x={-r * 1.2} y={-r} width={r * 2.4} height={r * 2} fill="transparent" stroke="#A1887F" strokeWidth={2} cornerRadius={2} />
          {[-r * 0.4, 0, r * 0.4].map((px, i) => (
            <Line key={i} points={[px, -r, px, r]} stroke="#8D6E63" strokeWidth={1.5} />
          ))}
        </>);
      case 'birdbath':
        return (<>
          <Circle radius={r * 0.7} fill="#90A4AE" />
          <Circle radius={r * 0.52} fill="#64B5F6" />
          <Ellipse radiusX={r * 0.28} radiusY={r * 0.16} fill="rgba(255,255,255,0.38)" x={-r * 0.14} y={-r * 0.12} />
          <Line points={[0, r * 0.5, 0, r * 0.95]} stroke="#90A4AE" strokeWidth={3} lineCap="round" />
        </>);
      case 'firepit':
        return (<>
          <Circle radius={r + 2} fill="rgba(0,0,0,0.2)" x={2} y={3} />
          <Circle radius={r} fill="#546E7A" stroke="#78909C" strokeWidth={1.5} />
          <Circle radius={r * 0.65} fill="#37474F" />
          <Circle radius={r * 0.38} fill="#FF5722" />
          <Circle radius={r * 0.2} fill="#FFEB3B" />
        </>);
      case 'veggie':
        return (<>
          <Rect x={-r} y={-r * 0.7} width={r * 2} height={r * 1.4} fill="#4E342E" stroke="#795548" strokeWidth={2} cornerRadius={3} />
          {[[-r * 0.55, -r * 0.25], [r * 0.08, -r * 0.25], [-r * 0.55, r * 0.18], [r * 0.08, r * 0.18]].map(([px, py], i) => (
            <Circle key={i} radius={r * 0.22} fill={i % 2 === 0 ? '#388E3C' : '#558B2F'} x={px} y={py} />
          ))}
        </>);
      default:
        return <Circle radius={r} fill="rgba(255,255,255,0.2)" stroke="white" strokeWidth={1.5} />;
    }
  };

  const wideKinds = ['pathway', 'fence', 'pool', 'pergola'];
  const boxW = wideKinds.includes(item.kind) ? r * 4.8 : item.kind === 'patio' ? r * 3.2 : (r + 8) * 2;
  const boxH = ['patio', 'pool', 'pergola'].includes(item.kind) ? r * 2 : (r + 8) * 2;

  return (
    <Group
      x={CANVAS_PADDING + metersToPx(item.x)} y={CANVAS_PADDING + metersToPx(item.y)}
      draggable={!item.locked}
      onClick={(e) => { e.cancelBubble = true; onSelect(e.evt.shiftKey); }}
      onTap={(e) => { e.cancelBubble = true; onSelect(false); }}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onContextMenu={onContextMenu}
    >
      {(isSelected || isMultiSelected) && (
        <Rect
          x={-boxW * itemScale / 2} y={-boxH * itemScale / 2}
          width={boxW * itemScale} height={boxH * itemScale}
          stroke={isSelected ? '#4ade80' : '#60a5fa'}
          strokeWidth={isSelected ? 2 : 1.5}
          fill={isSelected ? 'rgba(74,222,128,0.06)' : 'rgba(96,165,250,0.04)'}
          dash={[6, 4]} cornerRadius={6} listening={false}
        />
      )}
      <Group rotation={item.rotation || 0} scaleX={itemScale} scaleY={itemScale}>
        {renderShape()}
      </Group>
      <Text
        text={item.label || item.name}
        fontSize={9} fill="rgba(255,255,255,0.6)"
        x={-32} y={r * itemScale + 6} width={64} align="center"
        listening={false}
      />
    </Group>
  );
});
