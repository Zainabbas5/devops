import { X } from 'lucide-react';

/* Lists the shortcuts that already work. The full set (arrow-key nudge,
   group/ungroup, copy/paste, etc.) is added in Step 5. */
const SHORTCUTS = [
  { keys: 'Ctrl + Z', desc: 'Undo' },
  { keys: 'Ctrl + Y', desc: 'Redo' },
  { keys: 'Delete', desc: 'Delete selected element(s)' },
  { keys: 'Esc', desc: 'Deselect' },
  { keys: 'Shift + Click', desc: 'Add/remove an element from selection' },
  { keys: 'Right-click', desc: 'Open the element context menu' },
  { keys: '?', desc: 'Open this shortcuts list' },
];

export default function ShortcutsModal({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <h2 className="text-white font-bold text-sm">Keyboard Shortcuts</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white p-1.5 rounded-lg hover:bg-gray-800" aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="p-4 space-y-2">
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="flex items-center justify-between text-xs">
              <span className="text-gray-400">{s.desc}</span>
              <kbd className="bg-gray-800 border border-gray-700 text-gray-200 px-2 py-1 rounded-md font-mono">{s.keys}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
