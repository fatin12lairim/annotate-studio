// Distinct, high-contrast colors for annotation classes.
export const CLASS_PALETTE = [
  "#ef4444", // red
  "#3b82f6", // blue
  "#22c55e", // green
  "#f59e0b", // amber
  "#a855f7", // purple
  "#ec4899", // pink
  "#14b8a6", // teal
  "#f97316", // orange
  "#84cc16", // lime
  "#06b6d4", // cyan
];

export function colorForClass(classId: number): string {
  return CLASS_PALETTE[classId % CLASS_PALETTE.length];
}
