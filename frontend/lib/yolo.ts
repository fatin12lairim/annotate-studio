import type { Box } from "./types";

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** Convert one pixel-space box to a YOLO line string. */
export function boxToYoloLine(box: Box, imgW: number, imgH: number): string {
  const xc = clamp((box.x + box.w / 2) / imgW);
  const yc = clamp((box.y + box.h / 2) / imgH);
  const w = clamp(box.w / imgW);
  const h = clamp(box.h / imgH);
  return `${box.class_id} ${xc.toFixed(6)} ${yc.toFixed(6)} ${w.toFixed(
    6
  )} ${h.toFixed(6)}`;
}

/** Build the full YOLO .txt contents for an image's boxes. */
export function boxesToYoloText(
  boxes: Box[],
  imgW: number,
  imgH: number
): string {
  if (boxes.length === 0) return "";
  return boxes.map((b) => boxToYoloLine(b, imgW, imgH)).join("\n") + "\n";
}

/** Trigger a browser download of a YOLO .txt file. */
export function downloadYoloTxt(
  filename: string,
  boxes: Box[],
  imgW: number,
  imgH: number
): void {
  const text = boxesToYoloText(boxes, imgW, imgH);
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.replace(/\.[^.]+$/, "") + ".txt";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
