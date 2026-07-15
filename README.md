# Annotate Studio — Roboflow-style Image Annotation Tool

A full-stack image annotation application with manual bounding-box drawing,
AI-assisted auto-annotation (Grounding DINO), and YOLO-format export.

- **Frontend:** Next.js 14 (App Router) · React · TypeScript · Tailwind CSS · Konva.js · Zustand
- **Backend:** FastAPI · Pillow · PyTorch + Transformers (Grounding DINO)

## Features

- Upload multiple images (drag-and-drop)
- Gallery of uploaded images
- Select an image to annotate
- Draw / move / resize / delete bounding boxes on a Konva canvas
- Auto-annotate with an open-vocabulary detector (Grounding DINO by default)
- Manage annotation classes with colors
- Save annotations as YOLO `.txt` (server-side) and export/download locally
- Previous / Next navigation with keyboard shortcuts

---

## Project Structure

```
.
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app, CORS, static images, routers
│   │   ├── config.py          # Settings (paths, CORS, model config)
│   │   ├── routers/           # images · annotations · autoannotate
│   │   ├── services/          # storage · yolo_format · detector
│   │   ├── models/schemas.py  # Pydantic contracts
│   │   └── data/              # images/ and labels/ (created at runtime)
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── app/                   # layout, gallery page, annotate/[imageId] page
    ├── components/            # canvas, boxes, panels, modal, nav
    ├── lib/                   # api client, types, yolo + color helpers
    ├── store/                 # Zustand annotation store
    └── package.json
```

---

## Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # adjust if needed
uvicorn app.main:app --reload --port 8000
```

- API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health

> The auto-annotate model (torch + transformers) is heavy. To run the rest of
> the API without it, comment out the ML deps in `requirements.txt`; the
> `/autoannotate` endpoint will return a clear 503 until they're installed.
> The Grounding DINO weights download automatically on first use.

## Frontend Setup

```bash
cd frontend
npm install
cp .env.local.example .env.local  # points at http://localhost:8000
npm run dev
```

Open http://localhost:3000

---

## Usage

1. On the gallery page, drag images into the dropzone (or click to browse).
2. Click an image to open the annotation workspace.
3. Add classes in the left panel; the active class is used for new boxes.
4. Click-drag on the image to draw a box. Select a box to move/resize it.
5. Click **Auto Annotate**, enter comma-separated objects (e.g. `dog, person`),
   and run detection.
6. Click **Save** to persist YOLO labels on the server, or **Export .txt** to
   download the label file locally.
7. Use **Prev / Next** (or ← / →) to move between images.

### Keyboard Shortcuts

| Action              | Shortcut              |
| ------------------- | --------------------- |
| Delete selected box | `Delete` / `Backspace`|
| Save annotations    | `Ctrl/⌘ + S`          |
| Previous image      | `←`                   |
| Next image          | `→`                   |
| Zoom canvas         | `Ctrl/⌘ + scroll`     |

---

## YOLO Format

Each image's labels are stored as `backend/app/data/labels/<image_id>.txt`,
one box per line:

```
<class_id> <x_center> <y_center> <width> <height>
```

All values normalized to `0..1`. Class ids follow the order of the class list
(and the phrase order in the auto-annotate prompt).

---

## Swapping the Detection Model

The detector lives behind a single `detect()` interface in
`backend/app/services/detector.py`. To use Florence-2 or YOLO-World, implement a
new class following `BaseDetector`, register it in the `_DETECTORS` map, and set
`DETECTOR_BACKEND` in `.env`. No router or frontend changes required.

---

## Notes & Next Steps

- Storage is local filesystem. Swap in SQLite/Postgres for multi-user setups.
- Add a dataset export (zip of images + labels + `data.yaml`) for training.
- Add polygon / segmentation tools alongside bounding boxes.
```
