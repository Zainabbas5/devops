import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useProjectStore from '../../store/projectStore';
import useDesignStore from './store/designStore';
import TopBar from './components/TopBar';
import LeftPanel from './components/LeftPanel';
import CanvasStage from './components/CanvasStage';
import RightPanel from './components/RightPanel';
import BottomBar from './components/BottomBar';
import ContextMenu from './components/ContextMenu';
import ShortcutsModal from './components/ShortcutsModal';
import OnboardingTour from './components/OnboardingTour';
import Designer3DView from './Designer3DView';
import AIDesignModal from './AIDesignModal';
import AvailabilityModal from '../Maintenance/AvailabilityModal';
import { exportStagePNG, captureThumbnail } from './utils/export';
import { getDesignWarnings } from './utils/validation';
import { computeFitScale } from './utils/geometry';

export default function DesignerPage() {
  const { id } = useParams();
  const { currentProject, fetchProject, saveDesign, updateProject } = useProjectStore();
  const {
    items, selectedIds, zoom, snap, tool, setTool, undo, redo, removeItems, clearSelection, loadDesign,
    resetView,
  } = useDesignStore();

  const [view3D, setView3D] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [measurePoints, setMeasurePoints] = useState([]);
  const [contextMenu, setContextMenu] = useState(null); // { itemId, x, y }
  const [plants, setPlants] = useState([]);
  const [showAvailability, setShowAvailability] = useState(false);

  const stageRef = useRef(null);
  const measureMode = tool === 'measure';

  useEffect(() => { fetchProject(id); }, [id]);
  useEffect(() => { api.get('/plants').then(({ data }) => setPlants(data)).catch(() => {}); }, []);

  useEffect(() => {
    if (currentProject?._id === id) {
      loadDesign(currentProject.designJSON);
      // Fit the view to this lawn's real dimensions as soon as it loads, so
      // large or non-square lawns show up correctly scaled immediately
      // instead of looking stretched/cut off until "Fit to Canvas" is clicked.
      resetView(computeFitScale(currentProject.dimensions));
    }
  }, [currentProject, id, loadDesign, resetView]);

  /* Returns true/false so callers (like Finalize) can gate on a real save. */
  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const thumbnail = captureThumbnail(stageRef);
      await saveDesign(id, { designJSON: { version: 2, items }, thumbnail });
      toast.success('Design saved!');
      return true;
    } catch {
      toast.error('Failed to save design');
      return false;
    } finally {
      setSaving(false);
    }
  }, [id, items, saveDesign]);

  const handleValidate = () => {
    const warnings = getDesignWarnings(items, currentProject);
    if (!warnings.length) { toast.success('Design looks good — no issues found.'); return true; }
    warnings.forEach((w) => (w.level === 'error' ? toast.error : toast)(w.message));
    return !warnings.some((w) => w.level === 'error');
  };

  const handleFit = () => resetView(computeFitScale(currentProject?.dimensions));

  /* Finalize Design: validate -> save (server recalculates authoritative cost)
     -> ask availability -> generate the maintenance schedule. The project only
     moves to In Progress once that schedule has actually been generated
     (handled in handleScheduleGenerated below) — never before. */
  const handleFinalize = async () => {
    if (!handleValidate()) return;
    const saved = await handleSave();
    if (!saved) return;
    setShowAvailability(true);
  };

  const handleScheduleGenerated = async () => {
    try {
      await updateProject(id, { status: 'in-progress' });
      toast.success('Project is now In Progress');
    } catch {
      toast.error('Schedule created, but could not update project status — try Finalize again.');
    }
  };

  const toggleMeasure = () => {
    setTool(measureMode ? 'select' : 'measure');
    setMeasurePoints([]);
  };

  const handleMeasurePoint = (pos) => {
    setMeasurePoints((prev) => (prev.length >= 2 ? [pos] : [...prev, pos]));
  };

  const applyAILayout = (aiElements) => {
    useDesignStore.getState().addItems(aiElements.map((el) => { const rest = { ...el }; delete rest.id; return rest; }));
    toast.success(`AI placed ${aiElements.length} elements`);
  };

  // Keyboard shortcuts that already work in Step 1 — the full set arrives in Step 5.
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { if (selectedIds.length) { e.preventDefault(); removeItems(selectedIds); } }
      else if (e.key === 'Escape') { clearSelection(); setContextMenu(null); }
      else if (e.key === '?') { setShowShortcuts(true); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, selectedIds, removeItems, clearSelection]);

  return (
    <div className="flex flex-col h-screen bg-gray-950 font-sans">
      <TopBar
        projectId={id}
        projectName={currentProject?.name}
        dimensions={currentProject?.dimensions}
        itemCount={items.length}
        status={currentProject?.status}
        saving={saving}
        onSave={handleSave}
        view3D={view3D}
        onToggleView={setView3D}
        measureMode={measureMode}
        onToggleMeasure={toggleMeasure}
        onExport={() => exportStagePNG(stageRef, currentProject?.name || 'lawn')}
        onOpenAI={() => setShowAI(true)}
        onFinalize={handleFinalize}
        onValidate={handleValidate}
        onFit={handleFit}
        onOpenShortcuts={() => setShowShortcuts(true)}
      />

      <div className="flex flex-1 overflow-hidden">
        <LeftPanel dimensions={currentProject?.dimensions} />

        {view3D ? (
          <div className="flex-1 bg-gray-950 relative">
            <Designer3DView
              elements={items}
              lawnW={currentProject?.dimensions?.width || 10}
              lawnH={currentProject?.dimensions?.height || 10}
            />
          </div>
        ) : (
          <CanvasStage
            stageRef={stageRef}
            dimensions={currentProject?.dimensions}
            measureMode={measureMode}
            measurePoints={measurePoints}
            onMeasurePoint={handleMeasurePoint}
            onContextMenu={(itemId, evt) => setContextMenu({ itemId, x: evt.clientX, y: evt.clientY })}
          />
        )}

        <RightPanel zoom={zoom} snap={snap} measureMode={measureMode} dimensions={currentProject?.dimensions} plants={plants} />
      </div>

      <BottomBar />

      {showAI && (
        <AIDesignModal
          projectId={id}
          project={currentProject}
          onClose={() => setShowAI(false)}
          onApply={applyAILayout}
        />
      )}

      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}

      {showAvailability && (
        <AvailabilityModal
          projectId={id}
          onClose={() => setShowAvailability(false)}
          onGenerated={handleScheduleGenerated}
        />
      )}

      {contextMenu && (
        <ContextMenu
          itemId={contextMenu.itemId}
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
        />
      )}

      <OnboardingTour />
    </div>
  );
}
