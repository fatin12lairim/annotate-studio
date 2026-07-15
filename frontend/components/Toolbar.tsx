"use client";

import { useAnnotationStore } from "@/store/useAnnotationStore";
import { colorForClass } from "@/lib/colors";

interface Props {
  onSave: () => void;
  onExport: () => void;
  onAutoAnnotate: () => void;
  saving: boolean;
}

export default function Toolbar({
  onSave,
  onExport,
  onAutoAnnotate,
  saving,
}: Props) {
  const { boxes, classes, selectedBoxId, selectBox, deleteBox, clearBoxes } =
    useAnnotationStore();

  const nameFor = (id: number) =>
    classes.find((c) => c.id === id)?.name ?? `class ${id}`;

  return (
    <div className="flex h-full flex-col">
      {/* Actions */}
      <div className="space-y-2">
        <button
          onClick={onAutoAnnotate}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8" />
          </svg>
          Auto Annotate
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onSave}
            disabled={saving}
            className="rounded-md bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            onClick={onExport}
            className="rounded-md border border-panel-border bg-panel-surface px-3 py-2 text-sm font-medium text-gray-200 hover:bg-panel-hover"
          >
            Export .txt
          </button>
        </div>
      </div>

      {/* Box list */}
      <div className="mt-5 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          Annotations ({boxes.length})
        </h3>
        {boxes.length > 0 && (
          <button
            onClick={clearBoxes}
            className="text-xs text-gray-500 hover:text-red-400"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="mt-2 flex-1 space-y-1 overflow-y-auto">
        {boxes.length === 0 && (
          <p className="rounded-md border border-dashed border-panel-border px-3 py-4 text-center text-xs text-gray-600">
            Draw a box on the image to begin.
          </p>
        )}
        {boxes.map((b, i) => (
          <div
            key={b.id}
            onClick={() => selectBox(b.id ?? null)}
            className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-sm transition
              ${
                selectedBoxId === b.id
                  ? "bg-panel-hover ring-1 ring-brand-600"
                  : "hover:bg-panel-hover"
              }`}
          >
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-sm"
                style={{ backgroundColor: colorForClass(b.class_id) }}
              />
              <span className="text-gray-200">{nameFor(b.class_id)}</span>
              {b.confidence != null && (
                <span className="text-[10px] text-gray-500">
                  {Math.round(b.confidence * 100)}%
                </span>
              )}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                b.id && deleteBox(b.id);
              }}
              className="text-gray-600 hover:text-red-400"
              title="Delete box"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      <p className="mt-3 border-t border-panel-border pt-3 text-[11px] leading-relaxed text-gray-600">
        Draw: click-drag on image · Zoom: Ctrl/⌘ + scroll · Delete: select box +
        Del/Backspace
      </p>
    </div>
  );
}
