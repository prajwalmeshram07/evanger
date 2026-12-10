# Evanger Local AI Matching Service (OpenCLIP ViT-B/32)

100% local PyTorch + OpenCLIP ViT-B/32 microservice for the Evanger Lost & Found Department.
- **No external APIs or keys**
- **Automatic CUDA (RTX 2050 FP16) with CPU fallback**
- **Memory-optimized** (resized inputs, `torch.no_grad()`, `half()` on CUDA, `torch.cuda.empty_cache()`)

## Run Locally

```powershell
cd "c:\event managment\ai-service"
python -m uvicorn main:app --host 127.0.0.1 --port 8001
```

## Endpoints
- `GET /health` — Check loaded model, device (`cuda` or `cpu`), and configurable weights
- `POST /embed` — Multipart image upload returning a normalized 512-dim float32 embedding
- `POST /embed-paths` — Local file paths returning a normalized 512-dim float32 embedding
- `POST /rank` — Cosine similarity + weighted metadata ranking returning Top-K candidates
