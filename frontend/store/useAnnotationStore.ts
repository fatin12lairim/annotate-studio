import { create } from "zustand";
import type { AnnotationClass, Box } from "@/lib/types";
import { colorForClass } from "@/lib/colors";

let boxCounter = 0;
const nextBoxId = () => `box_${Date.now()}_${boxCounter++}`;

interface AnnotationState {
  // Classes
  classes: AnnotationClass[];
  activeClassId: number;
  addClass: (name: string) => void;
  removeClass: (id: number) => void;
  setActiveClass: (id: number) => void;

  // Boxes for the currently open image
  boxes: Box[];
  selectedBoxId: string | null;
  dirty: boolean;

  setBoxes: (boxes: Box[]) => void;
  addBox: (box: Omit<Box, "id">) => string;
  updateBox: (id: string, patch: Partial<Box>) => void;
  deleteBox: (id: string) => void;
  selectBox: (id: string | null) => void;
  clearBoxes: () => void;
  markSaved: () => void;
}

const DEFAULT_CLASSES: AnnotationClass[] = [
  { id: 0, name: "object", color: colorForClass(0) },
];

export const useAnnotationStore = create<AnnotationState>((set, get) => ({
  classes: DEFAULT_CLASSES,
  activeClassId: 0,

  addClass: (name) =>
    set((s) => {
      const id = s.classes.length;
      return {
        classes: [...s.classes, { id, name, color: colorForClass(id) }],
        activeClassId: id,
      };
    }),

  removeClass: (id) =>
    set((s) => {
      if (s.classes.length <= 1) return s; // keep at least one
      const classes = s.classes.filter((c) => c.id !== id);
      return {
        classes,
        activeClassId:
          s.activeClassId === id ? classes[0].id : s.activeClassId,
      };
    }),

  setActiveClass: (id) => set({ activeClassId: id }),

  boxes: [],
  selectedBoxId: null,
  dirty: false,

  setBoxes: (boxes) =>
    set({
      boxes: boxes.map((b) => ({ ...b, id: b.id ?? nextBoxId() })),
      selectedBoxId: null,
      dirty: false,
    }),

  addBox: (box) => {
    const id = nextBoxId();
    set((s) => ({
      boxes: [...s.boxes, { ...box, id }],
      selectedBoxId: id,
      dirty: true,
    }));
    return id;
  },

  updateBox: (id, patch) =>
    set((s) => ({
      boxes: s.boxes.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      dirty: true,
    })),

  deleteBox: (id) =>
    set((s) => ({
      boxes: s.boxes.filter((b) => b.id !== id),
      selectedBoxId: s.selectedBoxId === id ? null : s.selectedBoxId,
      dirty: true,
    })),

  selectBox: (id) => set({ selectedBoxId: id }),

  clearBoxes: () => set({ boxes: [], selectedBoxId: null, dirty: true }),

  markSaved: () => set({ dirty: false }),
}));
