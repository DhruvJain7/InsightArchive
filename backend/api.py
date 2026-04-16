"""
InsightArchive — FastAPI Backend
Supports three scan input modes:
  1. Python scanner (POST /api/scan)        — original local webcam script
  2. Browser camera (POST /api/scan-image)  — base64 image from browser
  3. File upload    (POST /api/scan-file)   — multipart image file upload

Run:
    export GROQ_API_KEY="gsk_..."
    uvicorn api:app --host 0.0.0.0 --port 8000 --reload
"""

import base64
import io
import os
import uuid
from datetime import datetime, timezone

import chromadb
import cv2
import easyocr
import groq
import numpy as np
from deep_translator import GoogleTranslator
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel
from sqlalchemy import Column, DateTime, Integer, Text, create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()
# ──────────────────────────────────────────────────────────────────────────────
# Configuration
# ──────────────────────────────────────────────────────────────────────────────
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("DB_NAME", "insightarchive")
DB_USER = os.getenv("DB_USER", "iauser")
DB_PASS = os.getenv("DB_PASS", "iapassword")
CHROMA_PATH = os.getenv("CHROMA_PATH", "./chroma_db")
TARGET_LANG = "en"

DATABASE_URL = (
    f"postgresql+psycopg2://{DB_USER}:{DB_PASS}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
)

# ──────────────────────────────────────────────────────────────────────────────
# SQLAlchemy
# ──────────────────────────────────────────────────────────────────────────────
engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()


class ArScan(Base):
    __tablename__ = "ar_scans"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    original_text = Column(Text, nullable=False)
    translated_text = Column(Text, nullable=False)
    source = Column(Text, default="scanner")  # scanner | browser | upload
    created_at = Column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


def init_db():
    Base.metadata.create_all(bind=engine)
    print("[DB] PostgreSQL tables verified / created.")


# ──────────────────────────────────────────────────────────────────────────────
# ChromaDB
# ──────────────────────────────────────────────────────────────────────────────
chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)
scans_collection = chroma_client.get_or_create_collection(
    name="scans_collection",
    metadata={"hnsw:space": "cosine"},
)
print(f"[ChromaDB] '{CHROMA_PATH}' — {scans_collection.count()} docs.")

# ──────────────────────────────────────────────────────────────────────────────
# EasyOCR  (loaded once at startup — takes ~5 s)
# ──────────────────────────────────────────────────────────────────────────────
print("[OCR] Loading EasyOCR…")
ocr_reader = easyocr.Reader(["en"], gpu=False, verbose=False)
print("[OCR] EasyOCR ready.")

# ──────────────────────────────────────────────────────────────────────────────
# Groq
# ──────────────────────────────────────────────────────────────────────────────
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = "llama-3.1-8b-instant"
groq_client = groq.Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None
print(f"[Groq] {'Ready — ' + GROQ_MODEL if groq_client else 'No API key — mock mode'}")


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────
def run_ocr(image_np: np.ndarray) -> str:
    results = ocr_reader.readtext(image_np, detail=0, paragraph=True)
    return " ".join(results).strip()


def translate(text: str) -> str:
    if not text:
        return text
    try:
        return (
            GoogleTranslator(source="auto", target=TARGET_LANG).translate(text) or text
        )
    except Exception:
        return text


def persist(original: str, translated: str, source: str) -> ArScan:
    """Save to Postgres + ChromaDB. Returns the saved ArScan row."""
    db = SessionLocal()
    scan = None
    try:
        scan = ArScan(original_text=original, translated_text=translated, source=source)
        db.add(scan)
        db.commit()
        db.refresh(scan)
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"DB error: {exc}") from exc
    finally:
        db.close()

    try:
        scans_collection.add(
            ids=[str(uuid.uuid4())],
            documents=[translated],
            metadatas=[
                {
                    "pg_id": scan.id,
                    "original_text": original,
                    "source": source,
                    "created_at": scan.created_at.isoformat(),
                }
            ],
        )
    except Exception as exc:
        print(f"[WARN] ChromaDB insert failed: {exc}")

    print(f"[SCAN] id={scan.id} source={source} chroma={scans_collection.count()}")
    return scan


def pil_to_np(pil_img: Image.Image) -> np.ndarray:
    return cv2.cvtColor(np.array(pil_img.convert("RGB")), cv2.COLOR_RGB2BGR)


# ──────────────────────────────────────────────────────────────────────────────
# FastAPI
# ──────────────────────────────────────────────────────────────────────────────
app = FastAPI(title="InsightArchive API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


# ── Pydantic models ───────────────────────────────────────────────────────────
class ScanPayload(BaseModel):
    original_text: str
    translated_text: str


class ImagePayload(BaseModel):
    image: str  # base64-encoded image (data URI or raw base64)


class AskPayload(BaseModel):
    question: str


class ScanResponse(BaseModel):
    id: int
    original_text: str
    translated_text: str
    source: str
    message: str


class AskResponse(BaseModel):
    question: str
    retrieved_docs: list[str]
    answer: str


# ── Routes ────────────────────────────────────────────────────────────────────


@app.get("/health")
def health_check():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        pg_ok = True
    except Exception:
        pg_ok = False
    return {
        "status": "ok",
        "postgres": "connected" if pg_ok else "error",
        "chroma_docs": scans_collection.count(),
        "llm": f"groq/{GROQ_MODEL}" if groq_client else "mock",
    }


# ── Mode 1: Python local scanner ─────────────────────────────────────────────
@app.post("/api/scan", response_model=ScanResponse, status_code=201)
def create_scan(payload: ScanPayload):
    """Receives pre-extracted text from the local Python scanner script."""
    original = payload.original_text.strip()
    translated = payload.translated_text.strip()
    if not original or not translated:
        raise HTTPException(
            status_code=422, detail="Both text fields must be non-empty."
        )
    scan = persist(original, translated, source="scanner")
    return ScanResponse(
        id=scan.id,
        original_text=scan.original_text,
        translated_text=scan.translated_text,
        source=scan.source,
        message="Saved via local scanner.",
    )


# ── Mode 2: Browser camera (base64) ──────────────────────────────────────────
@app.post("/api/scan-image", response_model=ScanResponse, status_code=201)
def scan_image(payload: ImagePayload):
    """Receives a base64 image from the browser, runs OCR on the server."""
    # Strip data URI prefix if present  (data:image/jpeg;base64,...)
    b64 = payload.image
    if "," in b64:
        b64 = b64.split(",", 1)[1]

    try:
        img_bytes = base64.b64decode(b64)
        pil_img = Image.open(io.BytesIO(img_bytes))
        img_np = pil_to_np(pil_img)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Invalid image data: {exc}")

    original = run_ocr(img_np)
    if not original:
        raise HTTPException(status_code=422, detail="No text detected in image.")

    translated = translate(original)
    scan = persist(original, translated, source="browser")
    return ScanResponse(
        id=scan.id,
        original_text=scan.original_text,
        translated_text=scan.translated_text,
        source=scan.source,
        message="Saved via browser camera.",
    )


# ── Mode 3: File upload ───────────────────────────────────────────────────────
@app.post("/api/scan-file", response_model=ScanResponse, status_code=201)
async def scan_file(file: UploadFile = File(...)):
    """Receives an uploaded image file, runs OCR on the server."""
    allowed = {"image/jpeg", "image/png", "image/webp", "image/bmp", "image/tiff"}
    if file.content_type not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"Unsupported file type: {file.content_type}. Use JPEG/PNG/WEBP.",
        )
    try:
        contents = await file.read()
        pil_img = Image.open(io.BytesIO(contents))
        img_np = pil_to_np(pil_img)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not read image: {exc}")

    original = run_ocr(img_np)
    if not original:
        raise HTTPException(
            status_code=422, detail="No text detected in uploaded image."
        )

    translated = translate(original)
    scan = persist(original, translated, source="upload")
    return ScanResponse(
        id=scan.id,
        original_text=scan.original_text,
        translated_text=scan.translated_text,
        source=scan.source,
        message="Saved via file upload.",
    )


# ── Ask ───────────────────────────────────────────────────────────────────────
@app.post("/api/ask", response_model=AskResponse)
def ask_question(payload: AskPayload):
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=422, detail="Question must not be empty.")

    n_results = min(3, scans_collection.count())
    retrieved_docs: list[str] = []
    if n_results > 0:
        results = scans_collection.query(query_texts=[question], n_results=n_results)
        retrieved_docs = results.get("documents", [[]])[0]

    if not retrieved_docs:
        answer = (
            "Your archive is empty — scan some documents first using "
            "the Scanner page or the local Python script."
        )
    elif groq_client:
        context_block = "\n\n".join(
            f"[Source {i + 1}]:\n{doc}" for i, doc in enumerate(retrieved_docs)
        )
        prompt = (
            prompt
        ) = f"""You are InsightArchive, a personal knowledge assistant. The user has physically scanned documents, menus, books, and screens using their camera. Your job is to answer questions about what they have scanned.

        RULES:
        - Answer using ONLY the context below
        - If OCR text looks garbled or noisy, intelligently interpret it (e.g. "Jaste" = "Taste", "undaram" = part of "Sundaram")
        - For menus: list dishes by category if possible
        - For books: mention titles and authors if visible
        - If multiple scans exist, synthesize across all of them
        - If truly insufficient, say exactly what fragments you DID find, don't just say "insufficient context"
        - Never say "I don't know" without first telling the user what partial information you found

        SCANNED DOCUMENTS (most relevant first):
        {context_block}

        USER QUESTION: {question}

        ANSWER:"""
        try:
            completion = groq_client.chat.completions.create(
                model=GROQ_MODEL,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=512,
            )
            answer = completion.choices[0].message.content.strip()
        except Exception as exc:
            answer = f"Groq error: {exc}\n\n" + "\n---\n".join(retrieved_docs)
    else:
        answer = "Set GROQ_API_KEY for real answers.\n\n" + "\n---\n".join(
            f"[Source {i + 1}]: {d}" for i, d in enumerate(retrieved_docs)
        )

    print(
        f'[ASK] "{question[:60]}" → {len(retrieved_docs)} docs, llm={"groq" if groq_client else "mock"}'
    )
    return AskResponse(question=question, retrieved_docs=retrieved_docs, answer=answer)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("api:app", host="0.0.0.0", port=8000, reload=True)
