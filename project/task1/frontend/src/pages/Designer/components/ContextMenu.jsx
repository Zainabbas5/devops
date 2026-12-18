import { useEffect, useRef } from 'react';
import { Copy, Trash2, ArrowUpToLine, ArrowDownToLine } from 'lucide-react';
import useDesignStore from '../store/designStore';

/* Right-click menu for a canvas item. Bring-to-front/send-to-back here just
   reorders the items array (last = drawn on top); full layer reordering
   from the Layers tab arrives in Step 5. */
export default function ContextMenu({ itemId, x, y, onClose }) {
  const ref = useRef(null);
  const duplicateItems = useDesignStore((s) => s.duplicateItems);
  const removeItems = useDesignStore((s) => s.removeItems);
  const pushHistory = useDesignStore((s) => s.pushHistory);

  useEffect(() => {
    const onDocClick = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const onEsc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [onClose]);

  const reorder = (toFront) => {
    pushHistory();
    useDesignStore.setState((s) => {
      const item = s.items.find((it) => it.id === itemId);
      if (!item) return s;
      const rest = s.items.filter((it) => it.id !== itemId);
      return { items: toFront ? [...rest, item] : [item, ...rest] };
    });
    onClose();
  };

  const actions = [
    { label: 'Duplicate', icon: Copy, run: () => { duplicateItems([itemId]); onClose(); } },
    { label: 'Bring to front', icon: ArrowUpToLine, run: () => reorder(true) },
    { label: 'Send to back', icon: ArrowDownToLine, run: () => reorder(false) },
    { label: 'Delete', icon: Trash2, run: () => { removeItems([itemId]); onClose(); }, danger: true },
  ];

  return (
    <div
      ref={ref}
      style={{ left: x, top: y }}
      className="fixed z-50 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl py-1 w-44"
    >
      {actions.map(({ label, icon: Icon, run, danger }) => (
        <button
          key={label}
          onClick={run}
          className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition-colors ${
            danger ? 'text-red-300 hover:bg-red-900/40' : 'text-gray-200 hover:bg-gray-700'
          }`}
        >
          <Icon size={13} /> {label}
        </button>
      ))}
    </div>
  );
}
