"use client";

import { useState } from "react";
import { autoAnnotate } from "@/lib/api";
import { useAnnotationStore } from "@/store/useAnnotationStore";
import type { Box } from "@/lib/types";

interface Props {
  imageId: string;
  open: boolean;
  onClose: () => void;
}

export default function AutoAnnotateModal({ imageId, open, onClose }: Props) {
  const { classes, setBoxes, boxes } = useAnnotationStore();
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replace, setReplace] = useState(true);

  if (!open) return null;

  const defaultPrompt = classes.map((c) => c.name).join(", ");

  const run = async () => {
    const phrases = (prompt.trim() || defaultPrompt)
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    if (phrases.length === 0) {
      setError("Enter at least one class phrase.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await autoAnnotate(imageId, { classes: phrases });
      const detected: Box[] = res.boxes;
      setBoxes(replace ? detected : [...boxes, ...detected]);
      onClose();
    } catch (e: any) {
      setError(
        e?.response?.data?.detail ||
          e?.message ||
          "Auto-annotate failed. Ensure the model dependencies are installed."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-xl border border-panel-border bg-panel-surface p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Auto Annotate</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-300"
          >
            ×
          </button>
        </div>

        <p className="mb-3 text-sm text-gray-400">
          Enter comma-separated objects to detect. Each phrase maps to a class
          id by position.
        </p>

        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={defaultPrompt || "dog, person, car"}
          className="w-full rounded-md border border-panel-border bg-panel-bg px-3 py-2 text-sm text-gray-200 outline-none focus:border-brand-600"
        />

        <label className="mt-3 flex items-center gap-2 text-sm text-gray-400">
          <input
            type="checkbox"
            checked={replace}
            onChange={(e) => setReplace(e.target.checked)}
            className="accent-brand-600"
          />
          Replace existing boxes
        </label>

        {error && (
          <p className="mt-3 rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-md border border-panel-border px-3 py-2 text-sm text-gray-300 hover:bg-panel-hover"
          >
            Cancel
          </button>
          <button
            onClick={run}
            disabled={busy}
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? "Detecting…" : "Run detection"}
          </button>
        </div>
      </div>
    </div>
  );
}
