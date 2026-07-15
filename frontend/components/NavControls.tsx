"use client";

interface Props {
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}

export default function NavControls({ index, total, onPrev, onNext }: Props) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={onPrev}
        disabled={index <= 0}
        className="rounded-md border border-panel-border bg-panel-surface px-3 py-1.5 text-sm text-gray-200 hover:bg-panel-hover disabled:opacity-40"
        title="Previous image"
      >
        ← Prev
      </button>
      <span className="text-xs text-gray-500">
        {total === 0 ? "0 / 0" : `${index + 1} / ${total}`}
      </span>
      <button
        onClick={onNext}
        disabled={index >= total - 1}
        className="rounded-md border border-panel-border bg-panel-surface px-3 py-1.5 text-sm text-gray-200 hover:bg-panel-hover disabled:opacity-40"
        title="Next image"
      >
        Next →
      </button>
    </div>
  );
}
