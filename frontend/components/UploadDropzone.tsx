"use client";

import { useCallback, useRef, useState } from "react";
import { uploadImages } from "@/lib/api";
import type { ImageMeta } from "@/lib/types";

interface Props {
  onUploaded: (images: ImageMeta[]) => void;
}

export default function UploadDropzone({ onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      setBusy(true);
      setError(null);
      try {
        const uploaded = await uploadImages(Array.from(files));
        onUploaded(uploaded);
      } catch (e: any) {
        setError(
          e?.response?.data?.detail?.message ||
            e?.message ||
            "Upload failed. Is the backend running?"
        );
      } finally {
        setBusy(false);
      }
    },
    [onUploaded]
  );

  return (
    <div className="w-full">
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition
          ${
            dragging
              ? "border-brand-500 bg-brand-500/10"
              : "border-panel-border bg-panel-surface hover:border-brand-600 hover:bg-panel-hover"
          }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-600/20 text-brand-500">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <p className="text-sm font-medium text-gray-200">
          {busy ? "Uploading…" : "Drop images here or click to browse"}
        </p>
        <p className="mt-1 text-xs text-gray-500">
          JPG, PNG, BMP, WEBP · multiple files supported
        </p>
      </div>
      {error && (
        <p className="mt-3 rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
