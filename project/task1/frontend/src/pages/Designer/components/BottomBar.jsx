import { Grid3X3, Magnet } from 'lucide-react';
import useDesignStore from '../store/designStore';

export default function BottomBar() {
  const { zoom, cursor, grid, snap, toggleGrid, toggleSnap } = useDesignStore();

  return (
    <div className="flex items-center justify-between px-4 py-1.5 bg-gray-900 border-t border-gray-800 flex-shrink-0 text-xs text-gray-500">
      <div className="flex items-center gap-4">
        <span>Zoom: <span className="text-gray-300 font-semibold">{Math.round(zoom * 100)}%</span></span>
        <span>
          Cursor: <span className="text-gray-300 font-semibold">
            {cursor ? `${cursor.x}m, ${cursor.y}m` : '—'}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-gray-600">1 square = 1 m</span>
        <button
          onClick={toggleGrid}
          className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors ${grid ? 'text-green-400' : 'text-gray-600 hover:text-gray-400'}`}
        >
          <Grid3X3 size={12} /> Grid
        </button>
        <button
          onClick={toggleSnap}
          className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors ${snap ? 'text-green-400' : 'text-gray-600 hover:text-gray-400'}`}
        >
          <Magnet size={12} /> Snap
        </button>
      </div>
    </div>
  );
}
