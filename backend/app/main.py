from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings

app = FastAPI(
    title="Annotation API",
    description="Backend for a Roboflow-style image annotation tool",
    version="0.1.0",
)

# ---- CORS ----
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- Ensure data dirs exist, then serve uploaded images statically ----
settings.IMAGES_DIR.mkdir(parents=True, exist_ok=True)
settings.LABELS_DIR.mkdir(parents=True, exist_ok=True)

app.mount(
    "/static/images",
    StaticFiles(directory=str(settings.IMAGES_DIR)),
    name="images",
)


# ---- Health check ----
@app.get("/health", tags=["system"])
def health_check():
    return {"status": "ok", "service": "annotation-api"}


# ---- Routers ----
from app.routers import images, annotations, autoannotate  # noqa: E402

app.include_router(images.router)
app.include_router(annotations.router)
app.include_router(autoannotate.router)
