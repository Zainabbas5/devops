# Designer canvas — format & folder structure

## designJSON format (saved on `Project.designJSON`)

**v2 (current):**
```json
{
  "version": 2,
  "items": [
    {
      "id": "it_1699999999999_1",
      "type": "plant",
      "kind": "tree",
      "name": "Tree",
      "icon": "🌳",
      "x": 2.5,
      "y": 1.0,
      "size": 1.1,
      "rotation": 0,
      "scale": 1,
      "label": "",
      "locked": false,
      "hidden": false
    }
  ]
}
```

All position/size fields are **plain meters**, measured from the lawn's
top-left corner (0, 0). There is no canvas-pixel math stored anywhere — the
canvas can be drawn at any pixel size, zoom level or screen width without
ever touching saved data.

- `type` — `'plant'` or `'object'` (more types, e.g. `'surface'`/`'path'`, land
  in later steps).
- `kind` — which shape to draw (`tree`, `bench`, `pond`, …) — same vocabulary
  the old single-file Designer used as `id`.
- `size` — diameter in meters, used to size the canopy/footprint on canvas.

**v1 (legacy, pre-refactor):** `{ elements: [...], canvasW, canvasH }`, where
each element stored **pixel** coordinates on a fixed 860×620 canvas
(`x = 40 + metres * 40`). Opening an old project automatically converts these
to v2 in memory (`store/designStore.js` → `loadItemsFromDesignJSON`). The
project's saved data isn't rewritten until the user hits Save again, at which
point it's written back out as v2.

## Folder structure

```
Designer/
  DesignerPage.jsx        — page layout only; wires store + panels together
  Designer3DView.jsx       — three.js 3D view, reads the same v2 items
  AIDesignModal.jsx         — Groq-powered layout generator
  components/
    TopBar.jsx              — project name, save, undo/redo, zoom, 2D/3D, AI, Planning Done
    LeftPanel.jsx            — tabs: Plants | Surfaces | Objects | Templates
    CanvasStage.jsx          — react-konva stage (grid, lawn, items, measure tool, minimap)
    RightPanel.jsx           — tabs: Properties | Layers | Cost
    BottomBar.jsx            — zoom %, cursor position (m), grid/snap toggles
    ContextMenu.jsx          — right-click menu (duplicate/front/back/delete)
    ShortcutsModal.jsx       — keyboard shortcuts reference ("?")
    OnboardingTour.jsx       — placeholder for the first-time tour (Step 9)
  store/
    designStore.js           — Zustand: items, selection, tool, zoom, grid/snap, undo/redo
  utils/
    geometry.js               — meters ⇄ pixels conversion, snapping
    export.js                 — PNG export, thumbnail capture
    cost.js                   — live cost calculation (stub until Step 7)
    validation.js             — smart design warnings (stub until Step 6)
```

Stub files (`cost.js`, `validation.js`, `OnboardingTour.jsx`) are placeholders
with a real, stable function signature — they return empty/zero results now
and get filled in during their matching step, without any other file needing
to change.
