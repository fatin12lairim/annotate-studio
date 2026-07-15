"use client";

import { useState } from "react";
import { useAnnotationStore } from "@/store/useAnnotationStore";

export default function ClassPanel() {
  const { classes, activeClassId, addClass, removeClass, setActiveClass } =
    useAnnotationStore();
  const [name, setName] = useState("");

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    addClass(trimmed);
    setName("");
  };

  return (
    <div className="flex flex-col">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
        Classes
      </h3>

      <div className="space-y-1">
        {classes.map((c) => (
          <div
            key={c.id}
            onClick={() => setActiveClass(c.id)}
            className={`flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-sm transition
              ${
                activeClassId === c.id
                  ? "bg-panel-hover ring-1 ring-brand-600"
                  : "hover:bg-panel-hover"
              }`}
          >
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-sm"
                style={{ backgroundColor: c.color }}
              />
              <span className="text-gray-200">{c.name}</span>
              <span className="text-[10px] text-gray-600">#{c.id}</span>
            </div>
            {classes.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeClass(c.id);
                }}
                className="text-gray-600 hover:text-red-400"
                title="Remove class"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="New class…"
          className="min-w-0 flex-1 rounded-md border border-panel-border bg-panel-bg px-2 py-1.5 text-sm text-gray-200 outline-none focus:border-brand-600"
        />
        <button
          onClick={submit}
          className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          Add
        </button>
      </div>
    </div>
  );
}
