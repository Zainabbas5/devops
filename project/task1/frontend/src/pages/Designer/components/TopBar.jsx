import { Link } from 'react-router-dom';
import {
  ArrowLeft, Save, Undo2, Redo2, Grid3X3, Ruler, Download,
  ZoomIn, ZoomOut, Maximize, ShieldCheck, Box, Sparkles, CheckCircle2, HelpCircle,
} from 'lucide-react';
import useDesignStore from '../store/designStore';

export default function TopBar({
  projectId, projectName, dimensions, itemCount, status,
  saving, onSave, view3D, onToggleView, measureMode, onToggleMeasure,
  onExport, onOpenAI, onFinalize, onValidate, onFit, onOpenShortcuts,
}) {
  const { past, future, undo, redo, zoom, setZoom, grid, toggleGrid } = useDesignStore();

  return (
    <div className="flex items-center justify-between px-4 py-2.5 bg-gray-900 border-b border-gray-800 flex-shrink-0">
      <div className="flex items-center gap-3">
        <Link to={`/projects/${projectId}`} className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-800 transition-colors" aria-label="Back to project">
          <ArrowLeft size={17} />
        </Link>
        <div>
          <p className="text-white font-semibold text-sm leading-tight">{projectName || 'Lawn Designer'}</p>
          <p className="text-gray-500 text-xs">
            {dimensions?.width}m × {dimensions?.height}m &nbsp;·&nbsp;{itemCount} element{itemCount !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <ToolBtn onClick={undo} disabled={!past.length} title="Undo (Ctrl+Z)"><Undo2 size={15} /></ToolBtn>
        <ToolBtn onClick={redo} disabled={!future.length} title="Redo (Ctrl+Y)"><Redo2 size={15} /></ToolBtn>

        <ToolBtn onClick={toggleGrid} title={grid ? 'Grid ON' : 'Grid OFF'} active={grid} activeClass="text-green-400 bg-green-900/40">
          <Grid3X3 size={15} />
        </ToolBtn>

        <ToolBtn onClick={onToggleMeasure} title="Measure tool" active={measureMode} activeClass="text-yellow-400 bg-yellow-900/30">
          <Ruler size={15} />
        </ToolBtn>

        <ToolBtn onClick={onExport} title="Export canvas as PNG"><Download size={15} /></ToolBtn>

        <ToolBtn onClick={() => setZoom(zoom + 0.15)} title="Zoom In"><ZoomIn size={15} /></ToolBtn>
        <ToolBtn onClick={() => setZoom(zoom - 0.15)} title="Zoom Out"><ZoomOut size={15} /></ToolBtn>
        <span className="text-gray-600 text-xs w-10 text-center">{Math.round(zoom * 100)}%</span>
        <ToolBtn onClick={onFit} title="Fit to Canvas"><Maximize size={15} /></ToolBtn>

        <div className="w-px h-5 bg-gray-700 mx-1" />

        <ToolBtn onClick={onValidate} title="Validate Design"><ShieldCheck size={15} /></ToolBtn>
        <ToolBtn onClick={onOpenShortcuts} title="Keyboard shortcuts (?)"><HelpCircle size={15} /></ToolBtn>

        <div className="flex items-center bg-gray-800 rounded-lg p-0.5 gap-0.5">
          <button onClick={() => onToggleView(false)}
            className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors ${!view3D ? 'bg-gray-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
            2D
          </button>
          <button onClick={() => onToggleView(true)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors ${view3D ? 'bg-violet-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
            <Box size={11} /> 3D
          </button>
        </div>

        <div className="w-px h-5 bg-gray-700 mx-1" />

        <button onClick={onOpenAI}
          className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-colors">
          <Sparkles size={13} /> AI Design
        </button>

        {status === 'planning' && (
          <button onClick={onFinalize}
            className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-500 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
            title="Validate, save, build the maintenance schedule, then move this project to In Progress">
            <CheckCircle2 size={13} /> Finalize Design
          </button>
        )}

        <button onClick={onSave} disabled={saving}
          className="flex items-center gap-1.5 bg-green-600 hover:bg-green-500 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60">
          <Save size={13} /> {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

function ToolBtn({ children, onClick, disabled, title, active, activeClass, hoverClass = 'hover:text-white hover:bg-gray-800' }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={`p-2 rounded-lg transition-colors disabled:opacity-25 focus:outline-none focus:ring-2 focus:ring-green-500 ${active ? activeClass : `text-gray-400 ${hoverClass}`}`}
    >
      {children}
    </button>
  );
}
