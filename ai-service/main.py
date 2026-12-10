import gc
import io
import os
import re
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

import numpy as np
import open_clip
import torch
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel, Field

# Strictly local configuration - no external APIs or keys
MODEL_NAME = os.getenv("CLIP_MODEL_NAME", "ViT-B-32")
PRETRAINED_TAG = os.getenv("CLIP_PRETRAINED", "laion2b_s34b_b79k")
MAX_IMAGE_SIDE = int(os.getenv("CLIP_MAX_IMAGE_SIDE", "512"))

DEFAULT_WEIGHTS = {
    "visual": float(os.getenv("WEIGHT_VISUAL", "0.75")),
    "category": float(os.getenv("WEIGHT_CATEGORY", "0.10")),
    "color": float(os.getenv("WEIGHT_COLOR", "0.05")),
    "description": float(os.getenv("WEIGHT_DESCRIPTION", "0.05")),
    "context": float(os.getenv("WEIGHT_CONTEXT", "0.05")),
}


class ModelHolder:
    model: Any = None
    preprocess: Any = None
    device: str = "cpu"
    use_fp16: bool = False
    embedding_dim: int = 512


holder = ModelHolder()


def load_clip_model() -> None:
    if holder.model is not None:
        return

    device = "cuda" if torch.cuda.is_available() else "cpu"
    holder.device = device
    # Use fp16 on CUDA (RTX 2050 4GB VRAM) to keep memory footprint ~350-450 MB
    holder.use_fp16 = device == "cuda"

    model, _, preprocess = open_clip.create_model_and_transforms(
        MODEL_NAME,
        pretrained=PRETRAINED_TAG,
        device=device,
    )
    model.eval()
    # We only run image encoding; remove text tower weights from memory if desired,
    # or keep lightweight eval mode in fp16 on CUDA.
    if holder.use_fp16:
        model = model.half()

    holder.model = model
    holder.preprocess = preprocess

    # Warmup / verify dimension with a tiny dummy tensor
    with torch.no_grad():
        dummy = torch.zeros((1, 3, 224, 224), device=device)
        if holder.use_fp16:
            dummy = dummy.half()
        feat = model.encode_image(dummy)
        holder.embedding_dim = int(feat.shape[-1])
        del dummy, feat
    if device == "cuda":
        torch.cuda.empty_cache()


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_clip_model()
    yield
    holder.model = None
    holder.preprocess = None
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


app = FastAPI(
    title="Evanger Local OpenCLIP Lost & Found AI Service",
    description="100% local PyTorch + OpenCLIP ViT-B/32 visual embedding and ranking engine",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def _preprocess_pil(image: Image.Image) -> Image.Image:
    if image.mode != "RGB":
        image = image.convert("RGB")
    # Downscale oversized photos before tensor conversion to save RAM/VRAM
    if max(image.size) > MAX_IMAGE_SIDE:
        image.thumbnail((MAX_IMAGE_SIDE, MAX_IMAGE_SIDE), Image.Resampling.LANCZOS)
    return image


def compute_normalized_embedding(images: List[Image.Image]) -> List[float]:
    if holder.model is None or holder.preprocess is None:
        load_clip_model()

    if not images:
        raise ValueError("At least one image is required")

    tensors = [holder.preprocess(_preprocess_pil(img)) for img in images]
    batch = torch.stack(tensors).to(holder.device)
    if holder.use_fp16:
        batch = batch.half()

    with torch.no_grad():
        features = holder.model.encode_image(batch)
        features = features.float()
        features = features / features.norm(dim=-1, keepdim=True).clamp(min=1e-12)
        # Aggregate multiple images of the same item by averaging normalized vectors, then re-normalizing
        mean_feat = features.mean(dim=0, keepdim=True)
        mean_feat = mean_feat / mean_feat.norm(dim=-1, keepdim=True).clamp(min=1e-12)
        vec = mean_feat.squeeze(0).cpu().numpy().astype(np.float32)

    del batch, features, mean_feat
    if holder.device == "cuda":
        torch.cuda.empty_cache()

    return vec.tolist()


class EmbedPathsRequest(BaseModel):
    image_paths: List[str] = Field(..., min_length=1)


class CandidateItem(BaseModel):
    id: str
    embedding: List[float]
    category: Optional[str] = ""
    color: Optional[str] = ""
    brand: Optional[str] = ""
    title: Optional[str] = ""
    description: Optional[str] = ""
    foundLocation: Optional[str] = ""
    eventId: Optional[str] = None


class QueryMeta(BaseModel):
    embedding: List[float]
    category: Optional[str] = ""
    color: Optional[str] = ""
    brand: Optional[str] = ""
    title: Optional[str] = ""
    description: Optional[str] = ""
    location: Optional[str] = ""
    eventId: Optional[str] = None


class RankWeights(BaseModel):
    visual: float = DEFAULT_WEIGHTS["visual"]
    category: float = DEFAULT_WEIGHTS["category"]
    color: float = DEFAULT_WEIGHTS["color"]
    description: float = DEFAULT_WEIGHTS["description"]
    context: float = DEFAULT_WEIGHTS["context"]


class RankRequest(BaseModel):
    query: QueryMeta
    candidates: List[CandidateItem]
    weights: Optional[RankWeights] = None
    top_k: int = Field(default=5, ge=1, le=20)


def _tokenize(text: Optional[str]) -> set:
    if not text:
        return set()
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def _jaccard_or_overlap(a: Optional[str], b: Optional[str]) -> float:
    ta = _tokenize(a)
    tb = _tokenize(b)
    if not ta or not tb:
        return 0.0
    inter = len(ta & tb)
    union = len(ta | tb)
    return inter / union if union > 0 else 0.0


def _exact_or_partial(a: Optional[str], b: Optional[str]) -> float:
    sa = (a or "").strip().lower()
    sb = (b or "").strip().lower()
    if not sa or not sb:
        return 0.0
    if sa == sb:
        return 1.0
    if sa in sb or sb in sa:
        return 0.75
    return _jaccard_or_overlap(sa, sb)


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "model": MODEL_NAME,
        "pretrained": PRETRAINED_TAG,
        "device": holder.device,
        "fp16": holder.use_fp16,
        "cuda_available": torch.cuda.is_available(),
        "embedding_dim": holder.embedding_dim,
        "weights": DEFAULT_WEIGHTS,
    }


@app.post("/embed")
async def embed_uploads(files: List[UploadFile] = File(...)) -> Dict[str, Any]:
    if not files:
        raise HTTPException(status_code=400, detail="No image files uploaded")

    images: List[Image.Image] = []
    for file in files[:6]:
        raw = await file.read()
        if not raw:
            continue
        try:
            img = Image.open(io.BytesIO(raw))
            img.load()
            images.append(img)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid image file {file.filename}: {exc}")

    if not images:
        raise HTTPException(status_code=400, detail="Could not decode any valid image")

    vec = compute_normalized_embedding(images)
    return {
        "embedding": vec,
        "dim": len(vec),
        "images_processed": len(images),
        "device": holder.device,
    }


@app.post("/embed-paths")
def embed_paths(payload: EmbedPathsRequest) -> Dict[str, Any]:
    images: List[Image.Image] = []
    for path in payload.image_paths[:6]:
        if not os.path.isfile(path):
            raise HTTPException(status_code=404, detail=f"Image file not found: {path}")
        try:
            with Image.open(path) as img:
                img.load()
                images.append(img.copy())
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid image at {path}: {exc}")

    vec = compute_normalized_embedding(images)
    return {
        "embedding": vec,
        "dim": len(vec),
        "images_processed": len(images),
        "device": holder.device,
    }


@app.post("/rank")
def rank_candidates(payload: RankRequest) -> Dict[str, Any]:
    if not payload.candidates:
        return {"matches": [], "weights": (payload.weights or RankWeights()).model_dump()}

    weights = payload.weights or RankWeights()
    w_sum = weights.visual + weights.category + weights.color + weights.description + weights.context
    if w_sum <= 0:
        raise HTTPException(status_code=400, detail="Sum of ranking weights must be positive")

    w_vis = weights.visual / w_sum
    w_cat = weights.category / w_sum
    w_col = weights.color / w_sum
    w_desc = weights.description / w_sum
    w_ctx = weights.context / w_sum

    q_vec = np.asarray(payload.query.embedding, dtype=np.float32)
    q_norm = float(np.linalg.norm(q_vec))
    if q_norm <= 1e-12:
        raise HTTPException(status_code=400, detail="Query embedding has zero norm")
    q_vec = q_vec / q_norm

    q_text = f"{payload.query.title or ''} {payload.query.brand or ''} {payload.query.description or ''}"

    scored: List[Dict[str, Any]] = []
    for cand in payload.candidates:
        if not cand.embedding or len(cand.embedding) != len(q_vec):
            continue
        c_vec = np.asarray(cand.embedding, dtype=np.float32)
        c_norm = float(np.linalg.norm(c_vec))
        if c_norm <= 1e-12:
            continue
        c_vec = c_vec / c_norm

        # Cosine similarity clamped to [0, 1] for ranking combination
        raw_cosine = float(np.dot(q_vec, c_vec))
        visual_score = max(0.0, min(1.0, (raw_cosine + 1.0) / 2.0 if raw_cosine < 0 else raw_cosine))

        category_score = _exact_or_partial(payload.query.category, cand.category)
        color_score = _exact_or_partial(payload.query.color, cand.color)

        c_text = f"{cand.title or ''} {cand.brand or ''} {cand.description or ''}"
        desc_score = _jaccard_or_overlap(q_text, c_text)

        event_match = (
            1.0
            if (payload.query.eventId and cand.eventId and str(payload.query.eventId) == str(cand.eventId))
            else 0.0
        )
        loc_score = _exact_or_partial(payload.query.location, cand.foundLocation)
        if payload.query.eventId and cand.eventId:
            context_score = 0.6 * event_match + 0.4 * loc_score
        else:
            context_score = loc_score

        total_score = (
            w_vis * visual_score
            + w_cat * category_score
            + w_col * color_score
            + w_desc * desc_score
            + w_ctx * context_score
        )

        scored.append(
            {
                "foundItemId": cand.id,
                "score": round(total_score * 100, 2),
                "rawCosine": round(raw_cosine, 4),
                "breakdown": {
                    "visual": round(visual_score * 100, 2),
                    "category": round(category_score * 100, 2),
                    "color": round(color_score * 100, 2),
                    "description": round(desc_score * 100, 2),
                    "context": round(context_score * 100, 2),
                },
            }
        )

    scored.sort(key=lambda item: item["score"], reverse=True)
    return {
        "matches": scored[: payload.top_k],
        "weights": {
            "visual": w_vis,
            "category": w_cat,
            "color": w_col,
            "description": w_desc,
            "context": w_ctx,
        },
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=int(os.getenv("AI_PORT", "8001")), reload=False)
